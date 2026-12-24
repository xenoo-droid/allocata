import type { Arah, JenisAkun, JenisCatatan } from '../inti/tipe';
import { hapusKabar } from './kabar';
import { buatPendengar, useLangganan } from './langganan';

export type Layar = 'beranda' | 'catatan' | 'atur';

export interface Isian {
  jenis: JenisCatatan;
  jumlah: number | null;
  akunDari?: string;
  akunKe?: string;
  kategori?: string;
  catatan?: string;
  tanggal?: string;
}

export type Lembar =
  | { jenis: 'catat'; isi?: Isian; id?: string }
  | { jenis: 'favorit'; id?: string }
  | { jenis: 'akun'; id: string }
  | { jenis: 'akun-ubah'; id?: string; jenisAkun?: JenisAkun }
  | { jenis: 'cocokkan'; akunId: string }
  | { jenis: 'cocok'; id: string }
  | { jenis: 'kategori'; id?: string; arah: Arah };

interface Keadaan {
  layar: Layar;
  lembar?: Lembar;
  /** Layar Catatan langsung disaring untuk akun ini. */
  akun?: string;
}

const tumpuk: Keadaan[] = [{ layar: 'beranda' }];
const { langgan, kabari } = buatPendengar();

// Tombol kembali di HP menutup lembar dulu, baru pindah layar.
let riwayat = true;
try {
  history.replaceState({ n: 1 }, '');
} catch {
  riwayat = false;
}
addEventListener('popstate', (e) => {
  const n = (e.state as { n?: number } | null)?.n ?? 1;
  if (n < tumpuk.length) {
    tumpuk.length = Math.max(1, n);
    kabari();
  }
});

function dorong(k: Keadaan) {
  tumpuk.push(k);
  if (riwayat) history.pushState({ n: tumpuk.length }, '');
  kabari();
}

export const nav = {
  buka(lembar: Lembar) {
    // Kabar lama bisa menutupi tombol Simpan di lembar yang baru dibuka.
    hapusKabar();
    dorong({ ...tumpuk.at(-1)!, lembar });
  },
  ke(layar: Layar, akun?: string) {
    const kini = tumpuk.at(-1)!;
    if (kini.layar === layar && !kini.lembar && kini.akun === akun) scrollTo({ top: 0, behavior: 'smooth' });
    else {
      dorong({ layar, akun });
      scrollTo(0, 0);
    }
  },
  mundur() {
    if (tumpuk.length === 1) return;
    if (riwayat) history.back();
    else {
      tumpuk.pop();
      kabari();
    }
  },
};

export function useNav(): Keadaan {
  useLangganan(langgan);
  return tumpuk.at(-1)!;
}
