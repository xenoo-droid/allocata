import { bungaHarian } from '../inti/bunga';
import { hariIni } from '../inti/tanggal';
import { toko } from '../simpan/toko';

/** Disediakan oleh aplikasi Android (`allocata-android/src/…/Jembatan.java`). Kosong kalau dibuka di browser biasa. */
interface JembatanHP {
  simpanFile(nama: string, tipe: string, base64: string): void;
  salin(teks: string): void;
  /** JSON { aktif, jam: "21:00", izin }. */
  pengingat(): string;
  aturPengingat(aktif: boolean, jam: string): void;
  catatanTerakhir(tanggal: string): void;
}

export const hp = (globalThis as { AllocataHP?: JembatanHP }).AllocataHP;

/** Browser biasa di HP Android, jadi aplikasinya mungkin ada di HP yang sama. */
export const iniAndroid = !hp && /Android/.test(navigator.userAgent);

/** Notifikasi malam hanya berbunyi kalau hari itu belum ada catatan, jadi aplikasi HP perlu tahu tanggal catatan terakhir. */
export function kabariHP() {
  if (!hp) return;
  let akhir = '';
  toko.langgan(() => {
    const t = toko.buku.baris.find((b) => b.tanggal <= hariIni() && !bungaHarian(b.id))?.tanggal ?? '';
    if (toko.siap && t !== akhir) hp!.catatanTerakhir((akhir = t));
  });
}

/** Ditolak kalau browser tidak mengizinkan, misalnya saat dibuka lewat alamat WiFi (http). */
export const salinTeks = async (teks: string): Promise<void> => (hp ? hp.salin(teks) : navigator.clipboard.writeText(teks));
