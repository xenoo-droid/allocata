import type { Perubahan } from '../simpan/gudang';
import { type Kunci, acak, bukaAcak, kunciServer } from './sandi';

/**
 * Firebase Realtime Database milik Seno, dipakai langsung lewat alamat REST-nya. Alamat ini memang boleh diketahui orang:
 * aturan di `aturan-database.json` hanya membuka satu buku bagi yang tahu alamat acaknya, dan isinya terenkripsi.
 */
const SERVER = 'https://capita-app-3e07d-default-rtdb.asia-southeast1.firebasedatabase.app';
const SEKALI_KIRIM = 250;

export class GalatServer extends Error {
  constructor(
    readonly jenis: 'internet' | 'ditolak' | 'lain',
    pesan: string,
  ) {
    super(pesan);
  }
}

async function minta(alamat: string, cari = '', pilihan: RequestInit = {}): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch(`${SERVER}/allocata/${alamat}.json${cari}`, { ...pilihan, cache: 'no-store', signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new GalatServer('internet', 'Tidak ada internet.');
  }
  if (r.status === 401 || r.status === 403) throw new GalatServer('ditolak', 'Server menolak. Aturan database di Firebase belum dipasang.');
  if (!r.ok) throw new GalatServer('lain', `Server sedang bermasalah (${r.status}).`);
  // Kiriman yang berhasil dijawab 204 tanpa isi.
  return r.status === 204 ? null : r.json();
}

/** Semua perubahan sejak waktu server itu. `sejak` di hasilnya dipakai untuk pengambilan berikutnya. */
export async function ambil(k: Kunci, sejak: number): Promise<{ masuk: Perubahan[]; sejak: number; terlewat: number }> {
  const isi = (await minta(k.alamat, `?orderBy="u"&startAt=${sejak}`)) as Record<string, { d: string; u: number }> | null;
  const baris = Object.values(isi ?? {});
  const terbuka = await Promise.all(baris.map((b) => bukaAcak(k, b.d)));
  const masuk = terbuka.filter((p) => p !== null);
  return { masuk, sejak: baris.reduce((m, b) => Math.max(m, b.u), sejak), terlewat: baris.length - masuk.length };
}

export async function kirim(k: Kunci, ubah: Perubahan[]): Promise<void> {
  const isi = Object.fromEntries(await Promise.all(ubah.map(async (p) => [await kunciServer(k, p), { d: await acak(k, p), u: { '.sv': 'timestamp' } }])));
  await minta(k.alamat, '?print=silent', { method: 'PATCH', body: JSON.stringify(isi) });
}

export const perBagian = <T,>(x: T[]): T[][] => Array.from({ length: Math.ceil(x.length / SEKALI_KIRIM) }, (_, i) => x.slice(i * SEKALI_KIRIM, (i + 1) * SEKALI_KIRIM));
