import { type Akun, type Data, type JenisAkun, type Ujung, dataKosong } from '../src/inti/tipe';

let jam = 1000;
let no = 0;
export const lagi = () => ({ dibuat: ++jam, diubah: jam });
export const akun = (id: string, jenis: JenisAkun, saldoAwal: number, tanggalAwal = '2026-12-01'): Akun => ({ id, nama: id, jenis, emoji: '', saldoAwal, tanggalAwal, urutan: 0, arsip: false, ...lagi() });
export const A = (id: string): Ujung => ({ akun: id });
export const K = (id: string): Ujung => ({ kategori: id });
export function buat(...a: Akun[]): Data {
  const d = dataKosong();
  d.akun = a;
  for (const [id, arah] of [['makan', 'keluar'], ['jajan', 'keluar'], ['kos', 'keluar'], ['bunga', 'keluar'], ['saku', 'masuk']] as const)
    d.kategori.push({ id, nama: id, arah, emoji: '', warna: '', urutan: d.kategori.length, arsip: false, ...lagi() });
  return d;
}
export const catat = (d: Data, tanggal: string, jumlah: number, dari: Ujung, ke: Ujung, catatan = '') => {
  const t = { id: `t${++no}`, tanggal, jumlah, dari, ke, catatan, ...lagi() };
  d.transaksi.push(t);
  return t;
};
export const jatah = (d: Data, kategoriId: string, mulai: string, jumlah: number, khusus = false) => d.anggaran.push({ id: `j${++no}`, kategoriId, mulai, jumlah, khusus, ...lagi() });
