import type { Arah, JenisAkun, JenisCatatan } from '../inti/tipe';
import { hapusKabar } from './kabar';
import { buatPendengar, useLangganan } from './langganan';

export type Layar = 'beranda' | 'catatan' | 'budget' | 'laporan' | 'atur';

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
  | { jenis: 'akun-ubah'; id?: string; jenisAkun?: JenisAkun; induk?: string }
  | { jenis: 'kantong'; id: string }
  | { jenis: 'cocokkan'; akunId: string }
  | { jenis: 'cocok'; id: string }
  | { jenis: 'kategori'; id?: string; arah: Arah }
  | { jenis: 'jatah'; kategori?: string }
  | { jenis: 'tabel-budget' }
  | { jenis: 'target'; akunId?: string }
  | { jenis: 'periode' }
  | { jenis: 'setoran'; mulai: string }
  | { jenis: 'tagihan'; id?: string }
  | { jenis: 'cicilan' }
  | { jenis: 'bayar'; id: string }
  | { jenis: 'bunga'; id: string; tanggal: string }
  | { jenis: 'sinkron'; kode?: string };

interface Keadaan {
  layar: Layar;
  lembar?: Lembar;
  /** Layar Catatan langsung disaring untuk akun atau kategori ini. */
  akun?: string;
  kategori?: string;
}

/** `n` adalah letak keadaan ini di riwayat browser. Kosong selama belum dimasukkan ke sana. */
const tumpuk: [Keadaan & { n: number }, ...(Keadaan & { n?: number })[]] = [{ layar: 'beranda', n: 1 }];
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
  if (berjalan) {
    berjalan = false;
    return selaraskan();
  }
  const lama = tumpuk.length;
  while (tumpuk.length > 1 && (tumpuk.at(-1)!.n ?? Infinity) > letak()) tumpuk.pop();
  tumpuk[0].n = Math.min(tumpuk[0].n, letak());
  if (tumpuk.length < lama) kabari();
});

/** true selama browser masih berpindah di riwayat. Di HP perpindahannya bisa terlambat, jadi layar tidak menunggunya. */
let berjalan = false;

/** Menyamakan riwayat browser dengan `tumpuk`: mundur dulu kalau kelebihan, lalu memasukkan yang belum tercatat. */
function selaraskan() {
  if (!riwayat || berjalan) return;
  const akhir = tumpuk.findLast((k) => k.n !== undefined)!.n!;
  if (letak() > akhir) {
    berjalan = true;
    history.go(akhir - letak());
    return;
  }
  for (const k of tumpuk) {
    if (k.n !== undefined) continue;
    k.n = letak() + 1;
    history.pushState({ n: k.n }, '');
  }
}

function dorong(k: Keadaan) {
  tumpuk.push({ ...k, n: undefined });
  selaraskan();
  kabari();
}

/** Ketukan beruntun di Simpan tidak boleh mengenai tombol di belakang lembar yang baru saja tertutup. */
let lindungiSampai = 0;
const lindungi = () => (lindungiSampai = performance.now() + 400);
addEventListener(
  'click',
  (e) => {
    // `detail` nol berarti dari papan ketik.
    if (!e.detail || performance.now() > lindungiSampai) return;
    lindungi();
    e.preventDefault();
    e.stopPropagation();
  },
  true,
);

function kembaliKe(i: number) {
  if (i < 0 || i >= tumpuk.length - 1) return;
  lindungi();
  tumpuk.splice(i + 1);
  selaraskan();
  kabari();
}

export const nav = {
  buka(lembar: Lembar) {
    // Kabar lama bisa menutupi tombol Simpan di lembar yang baru dibuka.
    hapusKabar();
    dorong({ ...tumpuk.at(-1)!, lembar });
  },
  ke(layar: Layar, saring: { akun?: string; kategori?: string } = {}) {
    const kini = tumpuk.at(-1)!;
    if (kini.layar === layar && !kini.lembar && kini.akun === saring.akun && kini.kategori === saring.kategori) scrollTo({ top: 0, behavior: 'smooth' });
    else {
      dorong({ layar, ...saring });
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
