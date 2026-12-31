import { bungaHarianBaru, idBunga } from '../inti/bunga';
import { hariIni, keDate } from '../inti/tanggal';
import { toko, waktuBaru } from '../simpan/toko';
import { sinkron } from '../sinkron/sinkron';
import type { Operasi } from '../simpan/gudang';
import { siapkanKategoriBunga } from './aksi';

/**
 * Mencatat bunga harian SeaBank yang sudah waktunya masuk.
 * Kalau sinkron aktif, tunggu sampai perubahan dari perangkat lain masuk dulu. Tanpa itu, bunganya dihitung dari saldo lama
 * dan bisa menimpa hitungan perangkat lain yang lebih benar.
 */
export function catatBungaHarian() {
  if (!toko.siap || (toko.sinkron && sinkron.status !== 'beres')) return;
  const baru = bungaHarianBaru(toko.data, hariIni());
  if (!baru.length) return;
  const { id: kategori, ops } = siapkanKategoriBunga();
  const catatan = baru.map((b): Operasi => ({
    koleksi: 'transaksi',
    // Bank membayarnya di awal hari, jadi letaknya sebelum catatan dan pencocokan saldo di hari yang sama.
    simpan: { id: idBunga(b.akunId, b.tanggal, true), dibuat: keDate(b.tanggal).getTime(), diubah: waktuBaru(), tanggal: b.tanggal, jumlah: b.jumlah, dari: { kategori }, ke: { akun: b.akunId }, catatan: 'Bunga harian' },
  }));
  toko.jalankan([...ops, ...catatan]).tersimpan.catch((e) => console.warn('Bunga harian belum tersimpan:', e));
}

export function mulaiBungaOtomatis() {
  sinkron.langgan(catatBungaHarian);
  document.addEventListener('visibilitychange', catatBungaHarian);
  setInterval(catatBungaHarian, 60_000);
  catatBungaHarian();
}
