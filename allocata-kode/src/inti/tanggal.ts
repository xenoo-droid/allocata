/** Semua tanggal memakai waktu setempat. Jangan pakai toISOString(): di WIB, sebelum pukul 07.00 hasilnya kemarin. */

const dua = (n: number) => String(n).padStart(2, '0');

export const keTanggal = (d: Date): string => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
export const hariIni = (kini: Date = new Date()): string => keTanggal(kini);

export function keDate(tgl: string): Date {
  const [t, b, h] = tgl.split('-').map(Number);
  return new Date(t, b - 1, h);
}

export function geser(tgl: string, hari: number): string {
  const d = keDate(tgl);
  d.setDate(d.getDate() + hari);
  return keTanggal(d);
}

export function tanggalSah(tgl: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(tgl) && keTanggal(keDate(tgl)) === tgl;
}

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function labelTanggal(tgl: string, kini: string = hariIni()): string {
  if (tgl === kini) return 'Hari ini';
  if (tgl === geser(kini, -1)) return 'Kemarin';
  const d = keDate(tgl);
  const tahun = tgl.slice(0, 4) === kini.slice(0, 4) ? '' : ` ${d.getFullYear()}`;
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}${tahun}`;
}

export function labelBulan(bulan: string): string {
  const [t, b] = bulan.split('-').map(Number);
  return `${BULAN[b - 1]} ${t}`;
}
