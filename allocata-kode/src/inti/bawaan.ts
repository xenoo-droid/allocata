import type { Arah, JenisAkun, Kategori } from './tipe';

export const JENIS_AKUN: Record<JenisAkun, { label: string; emoji: string; contoh: string; saldoAwal: string }> = {
  tunai: { label: 'Tunai', emoji: '💵', contoh: 'Dompet', saldoAwal: 'Uang tunai sekarang' },
  bank: { label: 'Bank', emoji: '🏦', contoh: 'BCA', saldoAwal: 'Saldo sekarang' },
  ewallet: { label: 'E-wallet', emoji: '📲', contoh: 'GoPay', saldoAwal: 'Saldo sekarang' },
  darurat: { label: 'Dana darurat', emoji: '🛟', contoh: 'Dana Darurat', saldoAwal: 'Saldo sekarang' },
  investasi: { label: 'Investasi', emoji: '🪙', contoh: 'Emas', saldoAwal: 'Modal yang sudah disetor' },
  utang: { label: 'Utang atau paylater', emoji: '🧾', contoh: 'SPayLater', saldoAwal: 'Sisa utang sekarang' },
};
export const URUTAN_JENIS: JenisAkun[] = ['tunai', 'bank', 'ewallet', 'darurat', 'investasi', 'utang'];

type Bibit = [kode: string, nama: string, emoji: string, warna: string, arah: Arah];
const BIBIT: Bibit[] = [
  ['makan', 'Makan', '🍜', '#fbbf24', 'keluar'],
  ['jajan', 'Jajan dan kopi', '☕', '#a78bfa', 'keluar'],
  ['tinggal', 'Kos dan rumah', '🏠', '#f87171', 'keluar'],
  ['transport', 'Transport', '🛵', '#fb923c', 'keluar'],
  ['kuliah', 'Kuliah', '📚', '#38bdf8', 'keluar'],
  ['internet', 'Pulsa dan internet', '📱', '#2dd4bf', 'keluar'],
  ['belanja', 'Belanja', '🛒', '#4ade80', 'keluar'],
  ['hiburan', 'Hiburan', '🎮', '#e879f9', 'keluar'],
  ['kesehatan', 'Kesehatan', '💊', '#f472b6', 'keluar'],
  ['biaya', 'Bunga dan biaya', '🏷️', '#818cf8', 'keluar'],
  ['lain-keluar', 'Lainnya', '📦', '#94a3b8', 'keluar'],
  ['saku', 'Uang saku', '🎓', '#34d399', 'masuk'],
  ['gaji', 'Gaji dan proyek', '💼', '#38bdf8', 'masuk'],
  ['hadiah', 'Hadiah', '🎁', '#f472b6', 'masuk'],
  ['lain-masuk', 'Lainnya', '✨', '#94a3b8', 'masuk'],
  ['bunga', 'Bunga tabungan', '🌱', '#4ade80', 'masuk'],
];

export const WARNA = ['#fbbf24', '#fb923c', '#f87171', '#f472b6', '#e879f9', '#a78bfa', '#818cf8', '#38bdf8', '#2dd4bf', '#34d399', '#4ade80', '#94a3b8'];

/** Id kategori bawaan sama di semua perangkat, jadi tidak berganda saat nanti disinkronkan. */
export const kategoriBawaan = (kini: number): Kategori[] =>
  BIBIT.map(([kode, nama, emoji, warna, arah], urutan) => ({ id: `kat-${kode}`, kode, nama, emoji, warna, arah, urutan, arsip: false, dibuat: kini, diubah: kini }));

export const KODE_LAIN: Record<Arah, string> = { keluar: 'lain-keluar', masuk: 'lain-masuk' };
