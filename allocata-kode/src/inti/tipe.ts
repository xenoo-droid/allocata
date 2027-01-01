/** Bentuk data Allocata. Tiap rekaman berdiri sendiri supaya bisa disinkronkan satu per satu. */

export type JenisAkun = 'tunai' | 'bank' | 'ewallet' | 'darurat' | 'investasi' | 'utang';
export type JenisKantong = 'bayar' | 'nabung';
export type Arah = 'keluar' | 'masuk';
export type JenisCatatan = Arah | 'transfer';

export interface Rekaman {
  id: string;
  /** Waktu dibuat (ms). Menentukan urutan catatan di hari yang sama. */
  dibuat: number;
  diubah: number;
}

/** Kemajuannya tidak disimpan. Yang terkumpul adalah saldo akunnya, dihitung di `target.ts`. */
export interface TargetTabungan {
  nama: string;
  jumlah: number;
  tenggat?: string;
}

export interface Akun extends Rekaman {
  nama: string;
  jenis: JenisAkun;
  emoji: string;
  /** Saldo saat akun mulai dicatat. Untuk akun utang: besar utangnya, sebagai angka positif. */
  saldoAwal: number;
  tanggalAwal: string;
  urutan: number;
  arsip: boolean;
  /** Hanya untuk kantong Bank Jago: id akun Bank Jago-nya. */
  induk?: string;
  kantong?: JenisKantong;
  /** Hanya untuk akun bank dan kantongnya. Catatan saja, tidak menarik data dari bank. */
  norek?: string;
  /** Bunga tabungan mulai dihitung pada tanggal ini. Kosong berarti tidak dihitung. Kantong Jago mengikuti rekeningnya. */
  bungaSejak?: string;
  /** Persen per tahun. Kosong berarti memakai suku bunga bawaan di `bunga.ts`. */
  bungaPersen?: number;
  target?: TargetTabungan;
}

export interface Kategori extends Rekaman {
  /** Penanda kategori bawaan, supaya kata kunci tetap cocok walau namanya diganti. */
  kode?: string;
  nama: string;
  arah: Arah;
  emoji: string;
  warna: string;
  urutan: number;
  arsip: boolean;
}

/** Asal atau tujuan uang. */
export type Ujung = { akun: string } | { kategori: string };

export interface Transaksi extends Rekaman {
  /** YYYY-MM-DD, tanggal setempat. */
  tanggal: string;
  /** Rupiah bulat, selalu lebih dari nol. */
  jumlah: number;
  dari: Ujung;
  ke: Ujung;
  catatan: string;
}

/** "Pada hari ini, saldo asli akun ini sekian." Selisihnya dihitung, tidak disimpan. */
export interface Cocok extends Rekaman {
  akunId: string;
  tanggal: string;
  /** Untuk akun utang: sisa utang, sebagai angka positif. */
  saldo: number;
}

export interface Favorit extends Rekaman {
  nama: string;
  jumlah: number;
  dari: Ujung;
  ke: Ujung;
  urutan: number;
}

/** Jatah belanja satu kategori. Berlaku sejak periode yang memuat `mulai`, sampai ada jatah yang lebih baru. */
export interface Anggaran extends Rekaman {
  kategoriId: string;
  mulai: string;
  /** Nol berarti kategori ini tidak diberi jatah lagi. */
  jumlah: number;
  /** Hanya untuk periode yang memuat `mulai` itu saja. */
  khusus?: boolean;
}

export type Ulang = { jenis: 'bulan'; tanggal: number } | { jenis: 'hari'; panjang: number };

/** Cara membagi waktu sejak `mulai`. Periode sebelum itu tetap memakai pola lamanya. */
export interface Periode extends Rekaman {
  mulai: string;
  pola: Ulang;
}

/** Tagihan rutin dan cicilan. Muncul sebagai draf saat jatuh tempo, baru jadi catatan setelah dikonfirmasi. */
export interface Tagihan extends Rekaman {
  nama: string;
  /** Untuk cicilan: pokoknya saja. */
  jumlah: number;
  /** Bunga dan biaya tiap pembayaran, dicatat terpisah sebagai pengeluaran. */
  bunga: number;
  dari: Ujung;
  ke: Ujung;
  ulang: Ulang;
  /** Jatuh tempo yang belum dibayar. */
  berikutnya: string;
  /** Berapa kali lagi harus dibayar. null berarti terus-menerus. */
  sisaKali: number | null;
  /** Pembayaran terakhir cicilan bisa beda sedikit karena pembulatan. */
  terakhir?: { jumlah: number; bunga: number };
  arsip: boolean;
}

/** Tanda bahwa sisa budget satu periode sudah disetor atau dilewati. */
export interface Tutup extends Rekaman {
  mulai: string;
  akhir: string;
  setor: number;
  /** Total saat ditutup, untuk menandai laporan yang berubah sesudahnya. */
  keluar: number;
  masuk: number;
}

export interface Data {
  akun: Akun[];
  kategori: Kategori[];
  transaksi: Transaksi[];
  cocok: Cocok[];
  favorit: Favorit[];
  anggaran: Anggaran[];
  periode: Periode[];
  tagihan: Tagihan[];
  tutup: Tutup[];
}

export type Koleksi = keyof Data;
export const KOLEKSI: Koleksi[] = ['akun', 'kategori', 'transaksi', 'cocok', 'favorit', 'anggaran', 'periode', 'tagihan', 'tutup'];

export const dataKosong = (): Data => ({ akun: [], kategori: [], transaksi: [], cocok: [], favorit: [], anggaran: [], periode: [], tagihan: [], tutup: [] });

export const idAkun = (u: Ujung): string | undefined => ('akun' in u ? u.akun : undefined);
export const idKategori = (u: Ujung): string | undefined => ('kategori' in u ? u.kategori : undefined);

export function jenisCatatan(t: { dari: Ujung; ke: Ujung }): JenisCatatan {
  if ('kategori' in t.ke) return 'keluar';
  if ('kategori' in t.dari) return 'masuk';
  return 'transfer';
}
