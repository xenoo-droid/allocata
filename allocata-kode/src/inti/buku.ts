import { type Akun, type Cocok, type Data, type Transaksi, type Ujung, idAkun, idKategori, jenisCatatan } from './tipe';
import { geser } from './tanggal';

/** Kategori semu untuk selisih saat mencocokkan saldo. Tidak tersimpan, selalu dihitung ulang. */
export const TT_KELUAR = 'tidak-tercatat-keluar';
export const TT_MASUK = 'tidak-tercatat-masuk';
export const tidakTercatat = (id: string | undefined) => id === TT_KELUAR || id === TT_MASUK;

/** Satu baris di daftar catatan: transaksi asli, atau selisih dari pencocokan saldo. */
export interface Baris {
  id: string;
  tanggal: string;
  waktu: number;
  jumlah: number;
  dari: Ujung;
  ke: Ujung;
  catatan: string;
  transaksi?: Transaksi;
  cocok?: Cocok;
}

export interface Buku {
  /** Saldo tiap akun. Akun utang bernilai negatif. */
  saldo: Map<string, number>;
  /** Saldo hasil hitungan tepat sebelum tiap pencocokan, dalam tanda yang sama dengan `saldo`. */
  sebelumCocok: Map<string, number>;
  /** Terbaru di depan. */
  baris: Baris[];
  /** Jumlah saldo awal semua akun. */
  modalAwal: number;
}

/** Utang disimpan positif supaya enak dibaca, tapi dihitung negatif. */
const tanda = (a: Akun, n: number) => (a.jenis === 'utang' ? -n : n);

type Langkah =
  | { tanggal: string; waktu: number; id: string; urut: 0; awal: number }
  | { tanggal: string; waktu: number; id: string; urut: 1; delta: number }
  | { tanggal: string; waktu: number; id: string; urut: 2; cocok: Cocok };

const bandingLangkah = (a: Langkah, b: Langkah) =>
  a.tanggal.localeCompare(b.tanggal) || a.waktu - b.waktu || a.urut - b.urut || a.id.localeCompare(b.id);

/** Semua yang mengubah saldo tiap akun, belum diurutkan. */
function susunLangkah(data: Data): Map<string, Langkah[]> {
  const langkah = new Map<string, Langkah[]>();
  for (const a of data.akun) {
    langkah.set(a.id, [{ tanggal: a.tanggalAwal, waktu: a.dibuat, id: a.id, urut: 0, awal: tanda(a, a.saldoAwal) }]);
  }
  for (const t of data.transaksi) {
    const dasar = { tanggal: t.tanggal, waktu: t.dibuat, id: t.id, urut: 1 as const };
    langkah.get(idAkun(t.dari) ?? '')?.push({ ...dasar, delta: -t.jumlah });
    langkah.get(idAkun(t.ke) ?? '')?.push({ ...dasar, delta: t.jumlah });
  }
  for (const c of data.cocok) langkah.get(c.akunId)?.push({ tanggal: c.tanggal, waktu: c.dibuat, id: c.id, urut: 2, cocok: c });
  return langkah;
}

/** Saldo tiap akun di akhir hari, dari tanggal `mulai` sampai `akhir`. Sebelum akunnya mulai dicatat, saldonya dianggap nol. */
export function saldoAkhirHari(data: Data, mulai: string, akhir: string): Map<string, number[]> {
  const hasil = new Map<string, number[]>();
  const akun = new Map(data.akun.map((a) => [a.id, a]));
  for (const [id, daftar] of susunLangkah(data)) {
    const a = akun.get(id)!;
    daftar.sort(bandingLangkah);
    const harian: number[] = [];
    let jalan = 0;
    let i = 0;
    for (let tgl = mulai; tgl <= akhir; tgl = geser(tgl, 1)) {
      for (; i < daftar.length && daftar[i].tanggal <= tgl; i++) {
        const l = daftar[i];
        jalan = l.urut === 0 ? l.awal : l.urut === 1 ? jalan + l.delta : tanda(a, l.cocok.saldo);
      }
      harian.push(tgl < a.tanggalAwal ? 0 : jalan);
    }
    hasil.set(id, harian);
  }
  return hasil;
}

/**
 * Menghitung seluruh buku dari nol.
 *
 * Saldo awal dan pencocokan sama-sama berarti "saat itu saldonya sekian", jadi catatan susulan
 * bertanggal sebelumnya tidak mengubah saldo sekarang. Untuk pencocokan, catatan susulan
 * mengurangi "Tidak tercatat", sehingga uang yang sama tidak terpotong dua kali.
 */
export function susunBuku(data: Data): Buku {
  const langkah = susunLangkah(data);
  const akun = new Map(data.akun.map((a) => [a.id, a]));

  const saldo = new Map<string, number>();
  const sebelumCocok = new Map<string, number>();
  const baris: Baris[] = data.transaksi.map((t) => ({
    id: t.id, tanggal: t.tanggal, waktu: t.dibuat, jumlah: t.jumlah, dari: t.dari, ke: t.ke, catatan: t.catatan, transaksi: t,
  }));
  let modalAwal = 0;

  for (const [id, daftar] of langkah) {
    let jalan = 0;
    for (const l of daftar.sort(bandingLangkah)) {
      if (l.urut === 0) {
        modalAwal += l.awal - jalan;
        jalan = l.awal;
      } else if (l.urut === 1) {
        jalan += l.delta;
      } else {
        const tujuan = tanda(akun.get(id)!, l.cocok.saldo);
        const selisih = tujuan - jalan;
        sebelumCocok.set(l.cocok.id, jalan);
        if (selisih !== 0) {
          baris.push({
            id: l.cocok.id, tanggal: l.tanggal, waktu: l.waktu, jumlah: Math.abs(selisih), catatan: 'Tidak tercatat', cocok: l.cocok,
            dari: selisih < 0 ? { akun: id } : { kategori: TT_MASUK },
            ke: selisih < 0 ? { kategori: TT_KELUAR } : { akun: id },
          });
        }
        jalan = tujuan;
      }
    }
    saldo.set(id, jalan);
  }

  baris.sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.waktu - a.waktu || b.id.localeCompare(a.id));
  return { saldo, sebelumCocok, baris, modalAwal };
}

export interface Ringkasan {
  masuk: number;
  keluar: number;
}

export function ringkas(baris: Baris[]): Ringkasan {
  const r = { masuk: 0, keluar: 0 };
  for (const b of baris) {
    const j = jenisCatatan(b);
    if (j !== 'transfer') r[j] += b.jumlah;
  }
  return r;
}

export interface Kekayaan {
  /** Tunai, bank, e-wallet, dan dana darurat. */
  uang: number;
  investasi: number;
  /** Angka positif. */
  utang: number;
  bersih: number;
}

export function kekayaan(data: Data, buku: Buku): Kekayaan {
  const k = { uang: 0, investasi: 0, utang: 0, bersih: 0 };
  for (const a of data.akun) {
    const s = buku.saldo.get(a.id) ?? 0;
    if (a.jenis === 'utang') k.utang -= s;
    else if (a.jenis === 'investasi') k.investasi += s;
    else k.uang += s;
    k.bersih += s;
  }
  return k;
}

/** Dua jalan menuju kekayaan bersih harus bertemu. Kalau tidak, ada catatan yang rusak. */
export function selisihPeriksa(data: Data, buku: Buku): number {
  const r = ringkas(buku.baris);
  return kekayaan(data, buku).bersih - (buku.modalAwal + r.masuk - r.keluar);
}

/** Alasan sebuah transaksi belum bisa disimpan, atau null kalau sudah benar. */
export function salahTransaksi(t: Pick<Transaksi, 'jumlah' | 'dari' | 'ke' | 'tanggal'>, data: Data): string | null {
  if (!Number.isSafeInteger(t.jumlah) || t.jumlah <= 0) return 'Isi jumlahnya dulu.';
  const [ad, ak, kd, kk] = [idAkun(t.dari), idAkun(t.ke), idKategori(t.dari), idKategori(t.ke)];
  const adaAkun = (id: string) => data.akun.some((a) => a.id === id);
  const kategori = (id: string) => data.kategori.find((k) => k.id === id);
  // Isian yang belum dipilih berupa teks kosong, jadi harus dibandingkan dengan undefined, bukan sekadar "ada isinya".
  if (ad === undefined && ak === undefined) return 'Pilih akunnya dulu.';
  if ((ad !== undefined && !adaAkun(ad)) || (ak !== undefined && !adaAkun(ak))) return 'Pilih akunnya dulu.';
  if (ad === ak) return 'Akun asal dan tujuan tidak boleh sama.';
  if ((kd !== undefined && kategori(kd)?.arah !== 'masuk') || (kk !== undefined && kategori(kk)?.arah !== 'keluar')) return 'Pilih kategorinya dulu.';
  return null;
}

/** Pencocokan pertama yang membuat catatan ini tidak mengubah saldo sekarang, kalau ada. */
export function cocokSesudah(t: Pick<Transaksi, 'tanggal' | 'dibuat'>, akunId: string, data: Data): Cocok | undefined {
  return data.cocok
    .filter((c) => c.akunId === akunId && (c.tanggal > t.tanggal || (c.tanggal === t.tanggal && c.dibuat >= t.dibuat)))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.dibuat - b.dibuat)[0];
}
