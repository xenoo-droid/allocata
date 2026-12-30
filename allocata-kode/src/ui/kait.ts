import { useEffect, useRef, useState } from 'preact/hooks';
import { TT_KELUAR, TT_MASUK } from '../inti/buku';
import { namaLengkap, urutAkun } from '../inti/kantong';
import { hariIni } from '../inti/tanggal';
import type { Akun, Kategori, Ujung } from '../inti/tipe';
import { toko } from '../simpan/toko';
import { useLangganan } from './langganan';

export function useToko() {
  useLangganan((f) => toko.langgan(f));
  return toko;
}

/** Tanggal hari ini yang ikut berganti walau aplikasi dibiarkan terbuka semalaman. */
export function useHariIni(): string {
  const [tgl, setTgl] = useState(hariIni);
  useEffect(() => {
    const cek = () => setTgl(hariIni());
    const jam = setInterval(cek, 30_000);
    document.addEventListener('visibilitychange', cek);
    return () => {
      clearInterval(jam);
      document.removeEventListener('visibilitychange', cek);
    };
  }, []);
  return tgl;
}

const TIDAK_TERCATAT = { nama: 'Tidak tercatat', emoji: '❔', warna: '#94a3b8' };
const HILANG = { nama: 'Sudah dihapus', emoji: '❔', warna: '#94a3b8' };

export const akunDari = (id: string | undefined): Akun | undefined => toko.data.akun.find((a) => a.id === id);
export const infoKategori = (id: string | undefined): Pick<Kategori, 'nama' | 'emoji' | 'warna'> =>
  id === TT_KELUAR || id === TT_MASUK ? TIDAK_TERCATAT : (toko.data.kategori.find((k) => k.id === id) ?? HILANG);
export const namaAkun = (a: Akun): string => namaLengkap(a, toko.data.akun);
const namaAkunId = (id: string): string => {
  const a = akunDari(id);
  return a ? namaAkun(a) : HILANG.nama;
};
export const namaUjung = (u: Ujung): string => ('akun' in u ? namaAkunId(u.akun) : infoKategori(u.kategori).nama);

export const akunAktif = () => urutAkun(toko.data.akun.filter((a) => !a.arsip));
export const kategoriAktif = (arah: Kategori['arah']) => toko.data.kategori.filter((k) => k.arah === arah && !k.arsip).sort((a, b) => a.urutan - b.urutan);
export const favoritUrut = () => [...toko.data.favorit].sort((a, b) => a.urutan - b.urutan);
/** Favorit yang akun atau kategorinya diarsipkan tidak ditawarkan, supaya tidak mencatat ke tempat yang sudah ditutup. */
const masihDipakai = (u: Ujung) => ('akun' in u ? akunDari(u.akun)?.arsip === false : toko.data.kategori.some((k) => k.id === u.kategori && !k.arsip));
export const favoritAktif = () => favoritUrut().filter((f) => masihDipakai(f.dari) && masihDipakai(f.ke));

/**
 * Mencegah ketukan ganda menyimpan dua kali. Kalau `f` mengembalikan true, tombolnya tetap terkunci
 * karena lembarnya sedang ditutup.
 */
export function useSekali<A extends unknown[]>(f: (...a: A) => Promise<boolean | void>): (...a: A) => Promise<void> {
  const sibuk = useRef(false);
  return async (...a) => {
    if (sibuk.current) return;
    sibuk.current = true;
    let selesai: boolean | void = false;
    try {
      selesai = await f(...a);
    } finally {
      if (selesai !== true) sibuk.current = false;
    }
  };
}
