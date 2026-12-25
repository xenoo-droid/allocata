import { type Perubahan, kunciRekaman } from '../simpan/gudang';
import { KOLEKSI } from '../inti/tipe';
import { rekamanSah } from '../inti/cadangan';

/** Semuanya diturunkan dari kode sinkron. Server hanya melihat `alamat` dan isi yang sudah teracak. */
export interface Kunci {
  alamat: string;
  isi: CryptoKey;
  nama: CryptoKey;
}

const teks = (s: string) => new TextEncoder().encode(s);
const keBase64 = (b: Uint8Array): string => {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
};
const dariBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const untukAlamat = (b: ArrayBuffer) => keBase64(new Uint8Array(b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function turunkanKunci(kode: string): Promise<Kunci> {
  const bahan = await crypto.subtle.importKey('raw', teks(kode), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const cara = (untuk: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: teks('allocata'), info: teks(untuk) });
  return {
    alamat: untukAlamat(await crypto.subtle.deriveBits(cara('alamat'), bahan, 256)),
    isi: await crypto.subtle.deriveKey(cara('isi'), bahan, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
    nama: await crypto.subtle.deriveKey(cara('nama'), bahan, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']),
  };
}

export async function kunciServer(k: Kunci, p: Perubahan): Promise<string> {
  return untukAlamat((await crypto.subtle.sign('HMAC', k.nama, teks(kunciRekaman(p.koleksi, p.id)))).slice(0, 16));
}

export async function acak(k: Kunci, p: Perubahan): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const isi = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.isi, teks(JSON.stringify(p))));
  const semua = new Uint8Array(12 + isi.length);
  semua.set(iv);
  semua.set(isi, 12);
  return keBase64(semua);
}

/** null kalau bukan dari kode ini, rusak, atau berasal dari versi Allocata yang belum dikenal. */
export async function bukaAcak(k: Kunci, d: string): Promise<Perubahan | null> {
  try {
    const semua = dariBase64(d);
    const p: Perubahan = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: semua.slice(0, 12) }, k.isi, semua.slice(12))));
    if (!KOLEKSI.includes(p.koleksi) || typeof p.id !== 'string' || !Number.isSafeInteger(p.diubah)) return null;
    return !p.isi || (rekamanSah(p.koleksi, p.isi) && p.isi.id === p.id) ? p : null;
  } catch {
    return null;
  }
}
