import type { Akun, JenisKantong } from './tipe';

/**
 * Kantong Bank Jago. Tiap kantong adalah akun biasa yang menunjuk rekening Jago-nya lewat `induk`, jadi saldo, transfer,
 * dan pencocokan memakai hitungan yang sama. Rekening Jago itu sendiri berperan sebagai Kantong Utama.
 */
export const JENIS_KANTONG: Record<JenisKantong, { label: string; emoji: string; contoh: string }> = {
  bayar: { label: 'Kantong Bayar', emoji: '👛', contoh: 'Makan' },
  nabung: { label: 'Kantong Nabung', emoji: '🐷', contoh: 'Beli laptop' },
};
export const URUTAN_KANTONG: JenisKantong[] = ['bayar', 'nabung'];

/** Hanya Bank Jago yang punya kantong. Dikenali dari namanya, misalnya "Bank Jago" atau "Jago Syariah". */
export const bankJago = (a: Pick<Akun, 'nama' | 'jenis' | 'induk'>): boolean => a.jenis === 'bank' && !a.induk && /(?<![\p{L}\p{N}])jago(?![\p{L}\p{N}])/iu.test(a.nama);

export const kantongDari = (induk: string, akun: Akun[]): Akun[] => akun.filter((a) => a.induk === induk && !a.arsip).sort((a, b) => a.urutan - b.urutan);

/** Akun beserta kantongnya. Kantong yang rekeningnya tidak ada di daftar berdiri sendiri, supaya uangnya tetap kelihatan. */
export function susunAkun(akun: Akun[]): { akun: Akun; kantong: Akun[] }[] {
  const urut = [...akun].sort((a, b) => a.urutan - b.urutan);
  const ada = new Set(akun.filter((a) => !a.induk).map((a) => a.id));
  return urut.filter((a) => !a.induk || !ada.has(a.induk)).map((a) => ({ akun: a, kantong: a.induk ? [] : urut.filter((k) => k.induk === a.id) }));
}

/** Urutan tampil: tiap kantong tepat di bawah rekeningnya. */
export const urutAkun = (akun: Akun[]): Akun[] => susunAkun(akun).flatMap((x) => [x.akun, ...x.kantong]);

/** Nama yang jelas di luar kelompoknya, misalnya "Makan · Bank Jago" dan "Utama · Bank Jago". */
export function namaLengkap(a: Akun, akun: Akun[]): string {
  const induk = a.induk && akun.find((x) => x.id === a.induk);
  if (induk) return `${a.nama} · ${induk.nama}`;
  return kantongDari(a.id, akun).length ? `Utama · ${a.nama}` : a.nama;
}
