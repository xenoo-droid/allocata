import { bungaHarian } from './bunga';
import { perbaiki } from './perbaikan';
import { tanggalSah } from './tanggal';
import { type Data, KOLEKSI, type Koleksi, type Rekaman, type Ujung, dataKosong } from './tipe';

const VERSI = 2;
/** Versi 1 belum punya bagian-bagian ini. */
const SEJAK_2: Koleksi[] = ['anggaran', 'periode', 'tagihan', 'tutup'];

export interface Cadangan {
  aplikasi: 'allocata';
  versi: number;
  dibuat: number;
  data: Data;
}

export const buatCadangan = (data: Data, kini: number): string => JSON.stringify({ aplikasi: 'allocata', versi: VERSI, dibuat: kini, data } satisfies Cadangan, null, 1);

const teks = (x: unknown) => typeof x === 'string';
const bulat = (x: unknown) => Number.isSafeInteger(x);
const ujung = (x: unknown): x is Ujung => !!x && typeof x === 'object' && Object.keys(x).length === 1 && Object.entries(x).every(([k, v]) => (k === 'akun' || k === 'kategori') && teks(v));
// biome-ignore lint: sama seperti di bawah
const ulang = (x: any) => (x?.jenis === 'bulan' && bulat(x.tanggal) && x.tanggal >= 1 && x.tanggal <= 31) || (x?.jenis === 'hari' && bulat(x.panjang) && x.panjang >= 1);
const JENIS = ['tunai', 'bank', 'ewallet', 'darurat', 'investasi', 'utang'];

// biome-ignore lint: isi file dari luar memang belum dikenal bentuknya
const SAH: Record<Koleksi, (r: any) => boolean> = {
  akun: (r) => teks(r.nama) && JENIS.includes(r.jenis) && bulat(r.saldoAwal) && tanggalSah(r.tanggalAwal) && (r.induk === undefined || teks(r.induk)) && (r.norek === undefined || teks(r.norek)) &&
    (r.bungaSejak === undefined || (teks(r.bungaSejak) && tanggalSah(r.bungaSejak))) && (r.bungaPersen === undefined || (Number.isFinite(r.bungaPersen) && r.bungaPersen >= 0)) &&
    (r.target === undefined || (teks(r.target?.nama) && bulat(r.target.jumlah) && r.target.jumlah > 0 && (r.target.tenggat === undefined || (teks(r.target.tenggat) && tanggalSah(r.target.tenggat))))),
  kategori: (r) => teks(r.nama) && ['keluar', 'masuk'].includes(r.arah),
  transaksi: (r) => bulat(r.jumlah) && r.jumlah > 0 && tanggalSah(r.tanggal) && ujung(r.dari) && ujung(r.ke) && ('akun' in r.dari || 'akun' in r.ke),
  cocok: (r) => teks(r.akunId) && bulat(r.saldo) && tanggalSah(r.tanggal),
  favorit: (r) => teks(r.nama) && bulat(r.jumlah) && ujung(r.dari) && ujung(r.ke),
  anggaran: (r) => teks(r.kategoriId) && bulat(r.jumlah) && r.jumlah >= 0 && tanggalSah(r.mulai),
  periode: (r) => tanggalSah(r.mulai) && ulang(r.pola),
  tagihan: (r) => teks(r.nama) && bulat(r.jumlah) && bulat(r.bunga) && ujung(r.dari) && ujung(r.ke) && ulang(r.ulang) && tanggalSah(r.berikutnya) && (r.sisaKali === null || bulat(r.sisaKali)),
  tutup: (r) => tanggalSah(r.mulai) && tanggalSah(r.akhir) && bulat(r.setor),
};

/** Rekaman dari luar, baik dari file cadangan maupun dari perangkat lain. */
export const rekamanSah = (k: Koleksi, r: Partial<Rekaman> | null | undefined): boolean => !!r && teks(r.id) && bulat(r.dibuat) && bulat(r.diubah) && SAH[k](r);

/** Membaca file cadangan. Melempar Error dengan pesan yang bisa langsung ditampilkan. */
export function bacaCadangan(isi: string): Cadangan {
  let x: Partial<Cadangan>;
  try {
    x = JSON.parse(isi);
  } catch {
    throw new Error('File ini bukan cadangan Allocata.');
  }
  if (x?.aplikasi !== 'allocata' || !x.data) throw new Error('File ini bukan cadangan Allocata.');
  if (!bulat(x.versi) || x.versi! > VERSI) throw new Error('Cadangan ini dibuat oleh versi Allocata yang lebih baru.');
  let data = dataKosong();
  for (const k of KOLEKSI) {
    const daftar: unknown = (x.data as Data)[k] ?? (x.versi === 1 && SEJAK_2.includes(k) ? [] : undefined);
    if (!Array.isArray(daftar)) throw new Error('Cadangan ini tidak lengkap.');
    const rusak = daftar.findIndex((r: Rekaman) => !rekamanSah(k, r));
    if (rusak >= 0) throw new Error(`Cadangan ini rusak di bagian ${k}, nomor ${rusak + 1}.`);
    (data as unknown as Record<string, unknown>)[k] = daftar;
  }
  data = perbaiki(data, Date.now).data;
  const id = { akun: new Set(data.akun.map((a) => a.id)), kategori: new Set(data.kategori.map((a) => a.id)) };
  const dikenal = (u: Ujung) => ('akun' in u ? id.akun.has(u.akun) : id.kategori.has(u.kategori));
  const yatim =
    [...data.transaksi, ...data.favorit, ...data.tagihan].some((t) => !dikenal(t.dari) || !dikenal(t.ke)) ||
    data.cocok.some((c) => !id.akun.has(c.akunId)) ||
    data.anggaran.some((a) => !id.kategori.has(a.kategoriId));
  if (yatim) throw new Error('Cadangan ini menyebut akun atau kategori yang tidak ada di dalamnya.');
  return { aplikasi: 'allocata', versi: VERSI, dibuat: bulat(x.dibuat) ? x.dibuat! : 0, data };
}

/** Sudah berapa hari ada perubahan yang belum dicadangkan. */
export function hariTanpaCadangan(data: Data, terakhir: number | undefined, kini: number): number {
  const semua: Rekaman[] = [...data.transaksi.filter((t) => !bungaHarian(t.id)), ...data.cocok, ...data.akun];
  if (!data.transaksi.length || (terakhir !== undefined && semua.every((r) => r.diubah <= terakhir))) return 0;
  return Math.floor((kini - (terakhir ?? semua.reduce((m, r) => Math.min(m, r.dibuat), kini))) / 86_400_000);
}
