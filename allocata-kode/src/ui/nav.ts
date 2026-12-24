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

/** `n` adalah letak keadaan ini di riwayat browser. */
const tumpuk: (Keadaan & { n: number })[] = [{ layar: 'beranda', n: 1 }];
const { langgan, kabari } = buatPendengar();

// Tombol kembali di HP menutup lembar dulu, baru pindah layar.
let riwayat = true;
const letak = (): number => (history.state as { n?: number } | null)?.n ?? 1;
try {
  // Setelah dimuat ulang, letaknya di riwayat masih yang tadi dan tidak boleh diulang dari 1.
  tumpuk[0].n = letak();
  history.replaceState({ n: letak() }, '');
} catch {
  riwayat = false;
}
addEventListener('popstate', () => {
  const lama = tumpuk.length;
  while (tumpuk.length > 1 && tumpuk.at(-1)!.n > letak()) tumpuk.pop();
  tumpuk[0].n = Math.min(tumpuk[0].n, letak());
  if (tumpuk.length < lama) kabari();
});

function dorong(k: Keadaan) {
  const n = letak() + 1;
  tumpuk.push({ ...k, n });
  if (riwayat) history.pushState({ n }, '');
  kabari();
}

function kembaliKe(i: number) {
  if (i < 0 || i >= tumpuk.length - 1) return;
  if (riwayat) history.go(tumpuk[i].n - letak());
  else {
    tumpuk.length = i + 1;
    kabari();
  }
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
    kembaliKe(tumpuk.length - 2);
  },
  /** Menutup semua lembar yang bertumpuk, kembali ke layarnya. */
  tutupLembar() {
    kembaliKe(tumpuk.findLastIndex((k) => !k.lembar));
  },
};

export function useNav(): Keadaan {
  useLangganan(langgan);
  return tumpuk.at(-1)!;
}
