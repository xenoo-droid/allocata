import { jarakHari } from './tanggal';
import type { Akun, Data, TargetTabungan } from './tipe';
import type { Buku } from './buku';

/**
 * Target tabungan menempel di satu akun atau kantong, dan saldonya adalah kemajuannya. Jadi tidak ada angka kedua yang
 * harus diperbarui sendiri, dan uang yang sama tidak terhitung untuk dua target.
 */
export interface KemajuanTarget {
  akun: Akun;
  target: TargetTabungan;
  terkumpul: number;
  kurang: number;
  /** Nol sampai seratus, dibulatkan ke bawah supaya 100% berarti benar-benar tercapai. */
  persen: number;
  tercapai: boolean;
  lewat: boolean;
  /** Yang perlu disisihkan per bulan supaya tercapai sebelum tenggat. Kosong kalau tanpa tenggat atau sisanya kurang dari sebulan. */
  perBulan?: number;
}

const HARI_SEBULAN = 365.25 / 12;

export const bisaDitarget = (a: Akun): boolean => !a.arsip && a.jenis !== 'utang';

export function kemajuanTarget(a: Akun, buku: Buku, kini: string): KemajuanTarget | undefined {
  const t = a.target;
  if (!t || !bisaDitarget(a)) return undefined;
  const terkumpul = Math.max(0, buku.saldo.get(a.id) ?? 0);
  const kurang = Math.max(0, t.jumlah - terkumpul);
  const hari = t.tenggat ? jarakHari(kini, t.tenggat) : undefined;
  const bulan = hari === undefined ? 0 : Math.floor(hari / HARI_SEBULAN);
  return {
    akun: a,
    target: t,
    terkumpul,
    kurang,
    persen: Math.min(100, Math.floor((terkumpul / t.jumlah) * 100)),
    tercapai: !kurang,
    lewat: !!kurang && hari !== undefined && hari < 0,
    ...(kurang && bulan >= 1 && { perBulan: Math.ceil(kurang / bulan / 1000) * 1000 }),
  };
}

/** Yang belum tercapai di atas, diurutkan dari tenggat terdekat. */
export const daftarTarget = (data: Data, buku: Buku, kini: string): KemajuanTarget[] =>
  data.akun
    .flatMap((a) => kemajuanTarget(a, buku, kini) ?? [])
    .sort((a, b) => Number(a.tercapai) - Number(b.tercapai) || (a.target.tenggat ?? '9999').localeCompare(b.target.tenggat ?? '9999') || a.akun.urutan - b.akun.urutan);
