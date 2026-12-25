import type { Buku } from './buku';
import { type Rentang, dalam, periodeDi, periodeSebelum } from './periode';
import { tagihanSampai } from './tagihan';
import { jarakHari } from './tanggal';
import { type Data, type JenisAkun, idKategori, jenisCatatan } from './tipe';

export interface BarisBudget {
  kategori: string;
  jatah: number;
  terpakai: number;
  /** Jatahnya diubah untuk periode ini saja. */
  khusus: boolean;
}

export interface Budget {
  rentang: Rentang;
  /** Kategori yang diberi jatah. */
  baris: BarisBudget[];
  /** Pengeluaran di kategori yang tidak diberi jatah. Tetap mengurangi sisa, karena uangnya memang sudah keluar. */
  tanpaJatah: { kategori: string; terpakai: number }[];
  jatah: number;
  terpakai: number;
  sisa: number;
}

/** Jatah satu kategori di satu periode. `tetap` adalah jatah yang disalin ke periode berikutnya. */
export function jatahKategori(data: Data, kategori: string, r: Rentang): { tetap: number; jatah: number; khusus: boolean } {
  let tetap: { mulai: string; jumlah: number } | undefined;
  let khusus: number | undefined;
  for (const a of data.anggaran) {
    if (a.kategoriId !== kategori || a.mulai > r.akhir) continue;
    if (a.khusus) {
      if (a.mulai >= r.mulai) khusus = a.jumlah;
    } else if (!tetap || a.mulai > tetap.mulai) tetap = a;
  }
  return { tetap: tetap?.jumlah ?? 0, jatah: khusus ?? tetap?.jumlah ?? 0, khusus: khusus !== undefined };
}

export function keluarPerKategori(buku: Buku, r: Rentang): Map<string, number> {
  const m = new Map<string, number>();
  for (const b of buku.baris) {
    if (jenisCatatan(b) !== 'keluar' || !dalam(b.tanggal, r)) continue;
    const k = idKategori(b.ke)!;
    m.set(k, (m.get(k) ?? 0) + b.jumlah);
  }
  return m;
}

export function hitungBudget(data: Data, buku: Buku, rentang: Rentang): Budget {
  const pakai = keluarPerKategori(buku, rentang);
  const baris: BarisBudget[] = [];
  for (const k of [...data.kategori].sort((a, b) => a.urutan - b.urutan)) {
    if (k.arah !== 'keluar' || (k.arsip && !pakai.has(k.id))) continue;
    const j = jatahKategori(data, k.id, rentang);
    if (!j.jatah) continue;
    baris.push({ kategori: k.id, jatah: j.jatah, khusus: j.khusus, terpakai: pakai.get(k.id) ?? 0 });
    pakai.delete(k.id);
  }
  const tanpaJatah = [...pakai].map(([kategori, terpakai]) => ({ kategori, terpakai })).sort((a, b) => b.terpakai - a.terpakai);
  const jatah = baris.reduce((n, b) => n + b.jatah, 0);
  const terpakai = [...baris, ...tanpaJatah].reduce((n, b) => n + b.terpakai, 0);
  return { rentang, baris, tanpaJatah, jatah, terpakai, sisa: jatah - terpakai };
}

const HARIAN: JenisAkun[] = ['tunai', 'bank', 'ewallet'];
/** Uang yang boleh dibelanjakan. Dana Darurat dan investasi tidak ikut. */
export const uangHarian = (data: Data, buku: Buku): number => data.akun.reduce((n, a) => n + (HARIAN.includes(a.jenis) ? (buku.saldo.get(a.id) ?? 0) : 0), 0);

export interface BatasHarian {
  /** Boleh keluar hari ini, termasuk yang sudah keluar. */
  batas: number;
  terpakai: number;
  hariTersisa: number;
  /** Tagihan periode ini yang belum dibayar. Sudah dikurangkan dari batas. */
  disisihkan: number;
  /** Yang menahan batasnya: jatah budget, atau uang yang memang tinggal segitu. */
  olehUang: boolean;
}

export function batasHarian(data: Data, buku: Buku, b: Budget, kini: string): BatasHarian {
  const hariTersisa = jarakHari(kini, b.rentang.akhir) + 1;
  const terpakai = [...keluarPerKategori(buku, { mulai: kini, akhir: kini }).values()].reduce((n, x) => n + x, 0);
  const tagihan = tagihanSampai(data, b.rentang.akhir);
  const uang = uangHarian(data, buku) - tagihan.uang;
  const sisa = b.sisa - tagihan.keluar;
  const bebas = Math.max(0, Math.min(sisa, uang) + terpakai);
  return { batas: Math.floor(bebas / hariTersisa / 100) * 100, terpakai, hariTersisa, disisihkan: tagihan.keluar, olehUang: uang < sisa };
}

export interface Setoran {
  rentang: Rentang;
  sisa: number;
  /** Tidak melebihi uang yang benar-benar ada. */
  jumlah: number;
}

/** Sisa budget periode yang sudah lewat dan belum disetor ke Dana Darurat, dari yang paling lama. */
export function drafSetoran(data: Data, buku: Buku, kini: string): Setoran[] {
  const ditutup = data.tutup.reduce((m, t) => (t.akhir > m ? t.akhir : m), '');
  const uang = uangHarian(data, buku);
  const hasil: Setoran[] = [];
  let r = periodeDi(kini, data.periode);
  for (let i = 0; i < 6; i++) {
    r = periodeSebelum(r, data.periode);
    if (r.mulai <= ditutup) break;
    const { jatah, sisa } = hitungBudget(data, buku, r);
    if (jatah > 0 && sisa > 0 && uang > 0) hasil.unshift({ rentang: r, sisa, jumlah: Math.min(sisa, uang) });
  }
  return hasil;
}
