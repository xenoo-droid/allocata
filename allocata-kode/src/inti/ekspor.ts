import { type Buku, tidakTercatat } from './buku';
import { hitungBudget } from './budget';
import { namaLengkap, urutAkun } from './kantong';
import { labaRugi, neraca, tren } from './laporan';
import { type Rentang, labelPeriode } from './periode';
import { type Data, type Ujung, idAkun, idKategori, jenisCatatan } from './tipe';
import { type LembarKerja, type Sel, buatXlsx } from './xlsx';

const JENIS = { keluar: 'Keluar', masuk: 'Masuk', transfer: 'Transfer' };
const judul = (...s: string[]): Sel[] => s.map((tebal) => ({ tebal }));

/** Semua catatan, ditambah laporan 12 periode terakhir sampai `r`. */
export function lembarExcel(data: Data, buku: Buku, r: Rentang): LembarKerja[] {
  const namaAkun = new Map(data.akun.map((a) => [a.id, namaLengkap(a, data.akun)]));
  const namaKategori = new Map(data.kategori.map((k) => [k.id, k.nama]));
  const kategori = (id: string) => (tidakTercatat(id) ? 'Tidak tercatat' : (namaKategori.get(id) ?? 'Sudah dihapus'));
  const akun = (u: Ujung) => (idAkun(u) === undefined ? '' : (namaAkun.get(idAkun(u)!) ?? 'Sudah dihapus'));
  const periode = tren(data, buku, r, 12);
  const label = periode.map(labelPeriode);
  const lebarPeriode = periode.map((_, i) => Math.max(16, label[i].length + 2));

  const catatan: LembarKerja = {
    nama: 'Catatan',
    lebar: [12, 10, 18, 18, 20, 34, 16],
    beku: 1,
    baris: [
      judul('Tanggal', 'Jenis', 'Dari akun', 'Ke akun', 'Kategori', 'Catatan', 'Jumlah'),
      ...[...buku.baris].reverse().map((b): Sel[] => {
        const k = idKategori(b.dari) ?? idKategori(b.ke);
        return [{ tanggal: b.tanggal }, JENIS[jenisCatatan(b)], akun(b.dari), akun(b.ke), k === undefined ? '' : kategori(k), b.catatan, b.jumlah];
      }),
    ],
  };

  const rugi = periode.map((p) => labaRugi(buku, p));
  const barisPos = (arah: 'masuk' | 'keluar'): Sel[][] => {
    const total = new Map<string, number>();
    for (const l of rugi) for (const p of l[arah]) total.set(p.kategori, (total.get(p.kategori) ?? 0) + p.jumlah);
    return [...total].sort((a, b) => b[1] - a[1]).map(([id]) => [kategori(id), ...rugi.map((l) => l[arah].find((p) => p.kategori === id)?.jumlah ?? 0)]);
  };
  const total = (nama: string, f: (i: number) => number): Sel[] => [{ tebal: nama }, ...periode.map((_, i) => ({ tebal: f(i) }))];
  const labaRugiLembar: LembarKerja = {
    nama: 'Laba rugi',
    lebar: [26, ...lebarPeriode],
    beku: 1,
    baris: [
      judul('', ...label),
      judul('Pemasukan'),
      ...barisPos('masuk'),
      total('Total pemasukan', (i) => rugi[i].totalMasuk),
      [],
      judul('Pengeluaran'),
      ...barisPos('keluar'),
      total('Total pengeluaran', (i) => rugi[i].totalKeluar),
      [],
      total('Sisa', (i) => rugi[i].totalMasuk - rugi[i].totalKeluar),
    ],
  };

  const n = periode.map((p) => neraca(data, buku, p.akhir));
  const barisAkun = (bagian: 'aset' | 'utang'): Sel[][] =>
    urutAkun(data.akun)
      .filter((a) => n.some((x) => x[bagian].some((y) => y.akun.id === a.id)))
      .map((a) => [namaAkun.get(a.id)!, ...n.map((x) => x[bagian].find((y) => y.akun.id === a.id)?.saldo ?? 0)]);
  const neracaLembar: LembarKerja = {
    nama: 'Neraca',
    lebar: [26, ...lebarPeriode],
    beku: 1,
    baris: [
      judul('Di akhir periode', ...label),
      judul('Aset'),
      ...barisAkun('aset'),
      total('Total aset', (i) => n[i].totalAset),
      [],
      judul('Utang'),
      ...barisAkun('utang'),
      total('Total utang', (i) => n[i].totalUtang),
      [],
      total('Kekayaan bersih', (i) => n[i].bersih),
    ],
  };

  const budget: Sel[][] = periode.toReversed().flatMap((p) => {
    const b = hitungBudget(data, buku, p);
    if (!b.jatah) return [];
    return [
      ...b.baris.map((x): Sel[] => [labelPeriode(p), kategori(x.kategori), x.jatah, x.terpakai, x.jatah - x.terpakai]),
      ...b.tanpaJatah.map((x): Sel[] => [labelPeriode(p), kategori(x.kategori), 0, x.terpakai, -x.terpakai]),
      [{ tebal: labelPeriode(p) }, { tebal: 'Total' }, { tebal: b.jatah }, { tebal: b.terpakai }, { tebal: b.sisa }],
      [],
    ];
  });
  return [catatan, labaRugiLembar, neracaLembar, ...(budget.length ? [{ nama: 'Budget', lebar: [28, 24, 16, 16, 16], beku: 1, baris: [judul('Periode', 'Kategori', 'Jatah', 'Terpakai', 'Sisa'), ...budget] }] : [])];
}

export const excel = (data: Data, buku: Buku, r: Rentang) => buatXlsx(lembarExcel(data, buku, r));
