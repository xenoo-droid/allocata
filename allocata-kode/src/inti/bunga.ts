import { type Buku, saldoAkhirHari } from './buku';
import { kantongDari } from './kantong';
import { geser, tanggalBulan, tanggalSah } from './tanggal';
import { type Akun, type Data, type Transaksi } from './tipe';

/**
 * Bunga tabungan, dihitung sendiri dari saldo yang tercatat. Tidak ada data yang diambil dari bank.
 * Suku bunganya dibaca dari halaman resmi tiap bank pada 31 Desember 2026 dan bisa diganti per akun:
 * - SeaBank: https://www.seabank.co.id/pusat-bantuan/artikel/10012-bagaimana-bunga-tabungan-seabank-saya-dihitung
 * - Bank Jago: https://www.jago.com/id/jago/rates/6 dan RIPLAY Kantong Jago
 * - bluSaving: https://blubybcadigital.id/info/faq/blusaving
 */
export type BankBunga = 'seabank' | 'jago' | 'blu';

/** Tiap tingkat berlaku untuk seluruh saldo, bukan hanya untuk bagian di atas batasnya. */
interface Aturan {
  nama: string;
  /** Tanggal masuk tiap bulan, 31 berarti hari terakhir. Kosong berarti tiap hari. */
  cair?: number;
  persen(saldo: number, a: Akun): number;
}
export const ATURAN: Record<BankBunga, Aturan> = {
  seabank: { nama: 'SeaBank', persen: (s) => (s >= 150_000_000 ? 3.5 : 2.5) },
  jago: { nama: 'Bank Jago', cair: 28, persen: (_s, a) => (a.kantong === 'nabung' ? 3.25 : 0.5) },
  blu: { nama: 'bluSaving', cair: 31, persen: (s) => (s >= 500_000_000 ? 3.25 : s > 10_000_000 ? 3 : 2.75) },
};
const NAMA: [BankBunga, RegExp][] = [
  ['seabank', /(?<![\p{L}\p{N}])sea\s?bank(?![\p{L}\p{N}])/iu],
  ['jago', /(?<![\p{L}\p{N}])jago(?![\p{L}\p{N}])/iu],
  ['blu', /(?<![\p{L}\p{N}])blu(?:\s?saving)?(?![\p{L}\p{N}])/iu],
];
const BATAS_PAJAK = 7_500_000;
const PAJAK = 0.2;

/** Dikenali dari nama akunnya. Kantong Jago mengikuti rekeningnya, jadi tidak punya bank sendiri. */
export const bankBunga = (a: Pick<Akun, 'nama' | 'jenis' | 'induk'>): BankBunga | undefined => (a.jenis === 'bank' && !a.induk ? NAMA.find(([, pola]) => pola.test(a.nama))?.[0] : undefined);
export const bungaAktif = (a: Akun): boolean => !!a.bungaSejak && !a.arsip && !!bankBunga(a);

const HARIAN = 'bunga-harian:';
const BULANAN = 'bunga:';
export const idBunga = (akunId: string, tanggal: string, harian: boolean): string => `${harian ? HARIAN : BULANAN}${akunId}:${tanggal}`;
/** Bunga harian dicatat aplikasi sendiri, jadi bukan tanda bahwa Seno sudah mencatat hari itu. */
export const bungaHarian = (id: string): boolean => id.startsWith(HARIAN);
export const catatanBunga = (id: string): boolean => bungaHarian(id) || id.startsWith(BULANAN);
/** Akun dan tanggal dari id bunga harian. Tanggal catatannya sendiri bisa saja sudah diedit. */
export function asalBungaHarian(id: string): { akunId: string; tanggal: string } | undefined {
  const tanggal = id.slice(-10);
  return bungaHarian(id) && tanggalSah(tanggal) ? { akunId: id.slice(HARIAN.length, -11), tanggal } : undefined;
}

/** Rekening yang bunganya masuk bersama: akun itu sendiri, ditambah kantongnya untuk Bank Jago. */
const isiRekening = (data: Data, a: Akun): Akun[] => [a, ...kantongDari(a.id, data.akun)];
/** Semua simpanan di bank yang sama. Tingkat bunga dan batas pajak dihitung dari gabungannya. */
const sebank = (data: Data, a: Akun): Akun[] => data.akun.filter((x) => bungaAktif(x) && bankBunga(x) === bankBunga(a)).flatMap((x) => isiRekening(data, x));

/** Suku bunga per tahun, dalam persen. */
export const persenBunga = (a: Akun, bank: BankBunga, saldoBank: number): number => a.bungaPersen ?? ATURAN[bank].persen(saldoBank, a);

/** Bunga harian SeaBank yang belum tercatat sampai `kini`. Bunga hari ini dihitung dari saldo akhir hari kemarin. */
export function bungaHarianBaru(data: Data, kini: string): { akunId: string; tanggal: string; jumlah: number }[] {
  const akun = data.akun.filter((a) => bungaAktif(a) && !ATURAN[bankBunga(a)!].cair);
  if (!akun.length) return [];
  const mulai = new Map(akun.map((a) => [a.id, a.bungaSejak!]));
  for (const t of data.transaksi) {
    const asal = asalBungaHarian(t.id);
    const punya = asal && mulai.get(asal.akunId);
    if (punya && asal.tanggal >= punya) mulai.set(asal.akunId, geser(asal.tanggal, 1));
  }
  const id = new Set(akun.map((a) => a.id));
  const terkait = (t: Transaksi) => ('akun' in t.dari && id.has(t.dari.akun)) || ('akun' in t.ke && id.has(t.ke.akun));
  // Hanya catatan akun ini yang dihitung ulang, karena bunga kemarin ikut menentukan bunga hari ini.
  const kerja: Data = { ...data, akun, transaksi: data.transaksi.filter(terkait), cocok: data.cocok.filter((c) => id.has(c.akunId)) };
  const hasil: { akunId: string; tanggal: string; jumlah: number }[] = [];
  let tgl = [...mulai.values()].reduce((m, x) => (x < m ? x : m));
  const terjauh = geser(kini, -366);
  if (tgl < terjauh) tgl = terjauh;
  for (; tgl <= kini; tgl = geser(tgl, 1)) {
    const saldo = saldoAkhirHari(kerja, geser(tgl, -1), geser(tgl, -1));
    const total = akun.reduce((n, a) => n + Math.max(0, saldo.get(a.id)![0]), 0);
    for (const a of akun) {
      if (tgl < mulai.get(a.id)!) continue;
      const kotor = (Math.max(0, saldo.get(a.id)![0]) * persenBunga(a, bankBunga(a)!, total)) / 36_500;
      const jumlah = Math.floor(kotor * (total > BATAS_PAJAK ? 1 - PAJAK : 1) + 1e-6);
      if (jumlah <= 0) continue;
      hasil.push({ akunId: a.id, tanggal: tgl, jumlah });
      kerja.transaksi.push({ id: idBunga(a.id, tgl, true), tanggal: tgl, jumlah, dari: { kategori: '' }, ke: { akun: a.id }, catatan: '', dibuat: 0, diubah: 0 });
    }
  }
  return hasil;
}

/** Tanggal masuk pertama pada atau sesudah `tgl`. */
export function cairBerikut(tgl: string, cair: number): string {
  const ini = tanggalBulan(tgl, 0, cair);
  return ini >= tgl ? ini : tanggalBulan(tgl, 1, cair);
}

export interface PosBunga {
  akun: Akun;
  jumlah: number;
}

/**
 * Perkiraan bunga satu rekening yang masuk pada tanggal `cair`, dari saldo akhir tiap hari sejak tanggal masuk sebelumnya.
 * `sampai` memotong hitungannya, untuk melihat bunga yang sudah terkumpul di tengah jalan.
 */
export function hitungBulanan(data: Data, a: Akun, cair: string, sampai = geser(cair, -1)): PosBunga[] {
  const bank = bankBunga(a)!;
  const awal = tanggalBulan(cair, -1, ATURAN[bank].cair!);
  const isi = isiRekening(data, a);
  const semua = new Map([...sebank(data, a), ...isi].map((x) => [x.id, x]));
  if (sampai < awal) return isi.map((akun) => ({ akun, jumlah: 0 }));
  const saldo = saldoAkhirHari(data, awal, sampai);
  const hari = saldo.get(a.id)!.length;
  const total = Array.from({ length: hari }, (_, i) => [...semua.keys()].reduce((n, id) => n + Math.max(0, saldo.get(id)![i]), 0));
  const kenaPajak = total.reduce((n, x) => n + x, 0) / hari > BATAS_PAJAK;
  return isi.map((akun) => {
    const kotor = Math.round(saldo.get(akun.id)!.reduce((n, s, i) => n + Math.max(0, s) * persenBunga(akun, bank, total[i]), 0) / 36_500);
    return { akun, jumlah: kotor - (kenaPajak ? Math.round(kotor * PAJAK) : 0) };
  });
}

export interface DrafBunga {
  akun: Akun;
  tanggal: string;
  isi: PosBunga[];
  jumlah: number;
}

/** Bunga bulanan yang tanggal masuknya sudah lewat dan belum dikonfirmasi. Satu per rekening, dari yang paling lama. */
export function drafBunga(data: Data, kini: string): DrafBunga[] {
  const ada = new Set(data.transaksi.map((t) => t.id));
  return data.akun.flatMap((a) => {
    const cair = bungaAktif(a) ? ATURAN[bankBunga(a)!].cair : undefined;
    if (!cair) return [];
    for (let tgl = cairBerikut(a.bungaSejak!, cair); tgl <= kini; tgl = cairBerikut(geser(tgl, 1), cair)) {
      const isi = hitungBulanan(data, a, tgl);
      const jumlah = isi.reduce((n, x) => n + x.jumlah, 0);
      if (jumlah > 0 && !isi.some((x) => ada.has(idBunga(x.akun.id, tgl, false)))) return [{ akun: a, tanggal: tgl, isi, jumlah }];
    }
    return [];
  });
}

/** Ringkasan untuk lembar akun: suku bunganya sekarang, dan untuk yang bulanan juga perkiraan yang sudah terkumpul. */
export function infoBunga(data: Data, buku: Buku, a: Akun, kini: string): { persen: number; cair?: string; terkumpul?: number } | undefined {
  const induk = a.induk ? data.akun.find((x) => x.id === a.induk) : a;
  if (!induk || !bungaAktif(induk)) return undefined;
  const bank = bankBunga(induk)!;
  const persen = persenBunga(a, bank, sebank(data, induk).reduce((n, x) => n + Math.max(0, buku.saldo.get(x.id) ?? 0), 0));
  const tiap = ATURAN[bank].cair;
  if (!tiap) return { persen };
  const cair = cairBerikut(geser(kini, 1), tiap);
  return { persen, cair, terkumpul: hitungBulanan(data, induk, cair, geser(kini, -1)).find((x) => x.akun.id === a.id)?.jumlah ?? 0 };
}

/** Membaca "3,25" atau "3.25%". Kosong berarti memakai suku bunga bawaan, null berarti isiannya salah. */
export function bacaPersen(teks: string): number | undefined | null {
  const s = teks.trim().replace(/\s*%$/, '').replace(',', '.');
  if (!s) return undefined;
  return /^\d{1,2}(\.\d{1,3})?$/.test(s) && Number(s) <= 20 ? Number(s) : null;
}
export const tulisPersen = (n: number): string => String(n).replace('.', ',');
