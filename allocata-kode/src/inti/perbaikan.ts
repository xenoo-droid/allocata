import { KODE_LAIN } from './bawaan';
import { type Akun, type Arah, type Data, type Favorit, type Transaksi, type Ujung, idAkun } from './tipe';

const kosong = (u: Ujung) => ('akun' in u ? u.akun : u.kategori) === '';

/**
 * Versi 0.1.0 bisa menyimpan catatan tanpa kategori atau tanpa akun tujuan. Uangnya sudah keluar atau masuk,
 * jadi catatannya dipindah ke kategori "Lainnya" supaya saldo tetap dan jumlahnya ikut terhitung.
 */
export function perbaiki(data: Data, waktu: () => number): { data: Data; transaksi: Transaksi[]; favorit: Favorit[] } {
  const lain = (arah: Arah): Ujung | undefined => {
    const k = data.kategori.find((x) => x.arah === arah && x.kode === KODE_LAIN[arah]) ?? data.kategori.find((x) => x.arah === arah);
    return k && { kategori: k.id };
  };
  const betulkan = <T extends Transaksi | Favorit>(r: T): T => {
    if (kosong(r.dari) === kosong(r.ke)) return r;
    const isi = kosong(r.ke) ? { ke: lain('keluar') } : { dari: lain('masuk') };
    return isi.ke || isi.dari ? { ...r, ...isi, diubah: waktu() } : r;
  };
  const transaksi = data.transaksi.map(betulkan);
  const favorit = data.favorit.map(betulkan);
  return {
    data: { ...data, transaksi, favorit },
    transaksi: transaksi.filter((t, i) => t !== data.transaksi[i]),
    favorit: favorit.filter((f, i) => f !== data.favorit[i]),
  };
}

/**
 * Akun yang dihapus di satu perangkat, padahal di perangkat lain baru saja dipakai mencatat, dihidupkan lagi.
 * Kalau tidak, uang di catatan itu tidak masuk ke saldo mana pun.
 */
export function akunTerputus(data: Data, terhapus: Akun[]): Akun[] {
  const ada = new Set(data.akun.map((a) => a.id));
  const dipakai = new Set([...[...data.transaksi, ...data.favorit, ...data.tagihan].flatMap((t) => [idAkun(t.dari), idAkun(t.ke)]), ...data.cocok.map((c) => c.akunId), ...data.akun.map((a) => a.induk)]);
  return terhapus.filter((a) => !ada.has(a.id) && dipakai.has(a.id));
}
