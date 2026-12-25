import { geser, jarakHari, keDate, labelBulan, tanggalBulan, tanggalPendek } from './tanggal';
import type { Periode, Ulang } from './tipe';

/** Kedua ujungnya ikut dihitung. */
export interface Rentang {
  mulai: string;
  akhir: string;
}

export const POLA_BAWAAN: Ulang = { jenis: 'bulan', tanggal: 1 };
export const dalam = (tgl: string, r: Rentang) => tgl >= r.mulai && tgl <= r.akhir;

function rentangPola(tgl: string, pola: Ulang, jangkar: string): Rentang {
  if (pola.jenis === 'hari') {
    const mulai = geser(tgl, -(((jarakHari(jangkar, tgl) % pola.panjang) + pola.panjang) % pola.panjang));
    return { mulai, akhir: geser(mulai, pola.panjang - 1) };
  }
  const bulanIni = tanggalBulan(tgl, 0, pola.tanggal);
  const mulai = tgl >= bulanIni ? bulanIni : tanggalBulan(tgl, -1, pola.tanggal);
  return { mulai, akhir: geser(tanggalBulan(mulai, 1, pola.tanggal), -1) };
}

const urut = (daftar: Periode[]) => [...daftar].sort((a, b) => a.mulai.localeCompare(b.mulai));

/** Pola yang berlaku pada tanggal itu. Pola pertama juga dipakai untuk masa sebelumnya. */
export function polaDi(tgl: string, daftar: Periode[]): Ulang {
  const p = urut(daftar);
  return (p.findLast((x) => x.mulai <= tgl) ?? p[0])?.pola ?? POLA_BAWAAN;
}

export function periodeDi(tgl: string, daftar: Periode[]): Rentang {
  const p = urut(daftar);
  if (!p.length) return rentangPola(tgl, POLA_BAWAAN, tgl);
  const i = Math.max(0, p.findLastIndex((x) => x.mulai <= tgl));
  const r = rentangPola(tgl, p[i].pola, p[i].mulai);
  // Periode yang terpotong pergantian pola jadi lebih pendek, tidak saling tumpang tindih.
  if (i > 0 && r.mulai < p[i].mulai) r.mulai = p[i].mulai;
  if (p[i + 1] && r.akhir >= p[i + 1].mulai) r.akhir = geser(p[i + 1].mulai, -1);
  return r;
}

export const periodeSebelum = (r: Rentang, daftar: Periode[]) => periodeDi(geser(r.mulai, -1), daftar);
export const periodeSesudah = (r: Rentang, daftar: Periode[]) => periodeDi(geser(r.akhir, 1), daftar);

/** Awal periode berjalan kalau polanya diganti hari ini. Untuk pola harian, `sejak` adalah hari pertamanya. */
export const awalPola = (pola: Ulang, kini: string, sejak: string) => rentangPola(kini, pola, sejak).mulai;

export function labelPeriode(r: Rentang): string {
  if (r.mulai.endsWith('-01') && r.akhir === geser(tanggalBulan(r.mulai, 1, 1), -1)) return labelBulan(r.mulai.slice(0, 7));
  const tahun = keDate(r.akhir).getFullYear();
  return r.mulai === r.akhir ? `${tanggalPendek(r.mulai)} ${tahun}` : `${tanggalPendek(r.mulai)} sampai ${tanggalPendek(r.akhir)} ${tahun}`;
}
