import { expect, test } from 'vitest';
import type { Transaksi } from '../src/inti/tipe';
import type { Perubahan } from '../src/simpan/gudang';
import { bacaKode, buatKode } from '../src/sinkron/kode';
import { acak, bukaAcak, kunciServer, turunkanKunci } from '../src/sinkron/sandi';

const isi: Transaksi = { id: 't1', tanggal: '2026-12-25', jumlah: 15000, dari: { akun: 'a' }, ke: { kategori: 'k' }, catatan: 'Rahasia', dibuat: 1, diubah: 1 };
const p: Perubahan = { koleksi: 'transaksi', id: 't1', diubah: 1, isi };

test('kode dibaca dalam berbagai cara tulis', () => {
  const kode = buatKode();
  expect(kode).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){6}[0-9A-HJKMNP-TV-Z]{4}$/);
  for (const tulis of [kode, kode.toLowerCase(), kode.replace(/-/g, ''), ` ${kode.replace(/-/g, ' ')} `, `https://contoh.id/#sinkron=${kode}`, kode.replace(/0/g, 'O').replace(/1/g, 'l')]) expect(bacaKode(tulis)).toBe(kode);
});

test('salah ketik satu huruf atau dua huruf tertukar selalu ketahuan', () => {
  const kode = buatKode().replace(/-/g, '');
  for (let i = 0; i < 28; i++) {
    for (const c of '0123456789ABCDEFGHJKMNPQRSTVWXYZ') if (c !== kode[i]) expect(bacaKode(kode.slice(0, i) + c + kode.slice(i + 1))).toBeNull();
    if (i < 27 && kode[i] !== kode[i + 1]) expect(bacaKode(kode.slice(0, i) + kode[i + 1] + kode[i] + kode.slice(i + 2))).toBeNull();
  }
  expect(bacaKode(kode.slice(1))).toBeNull();
});

test('isi hanya terbuka dengan kode yang sama, dan nama rekaman di server tetap', async () => {
  const kode = buatKode();
  const [a, b, lain] = await Promise.all([turunkanKunci(kode), turunkanKunci(kode), turunkanKunci(buatKode())]);
  expect(a.alamat).toBe(b.alamat);
  expect(a.alamat).toMatch(/^[\w-]{43}$/);
  expect(a.alamat).not.toBe(lain.alamat);
  const d = await acak(a, p);
  expect(atob(d)).not.toContain('Rahasia');
  expect(await acak(a, p)).not.toBe(d);
  expect(await bukaAcak(b, d)).toEqual(p);
  expect(await bukaAcak(lain, d)).toBeNull();
  expect(await bukaAcak(b, `${d.slice(0, 40)}${d[40] === 'A' ? 'B' : 'A'}${d.slice(41)}`)).toBeNull();
  expect(await kunciServer(a, p)).toBe(await kunciServer(b, p));
  expect(await kunciServer(a, p)).toMatch(/^[\w-]{22}$/);
  expect(await kunciServer(a, p)).not.toBe(await kunciServer(a, { ...p, id: 't2' }));
});

test('rekaman yang bentuknya tidak sah ditolak, penghapusan diterima', async () => {
  const k = await turunkanKunci(buatKode());
  expect(await bukaAcak(k, await acak(k, { ...p, isi: { ...isi, jumlah: -5 } as Transaksi }))).toBeNull();
  expect(await bukaAcak(k, await acak(k, { ...p, id: 'beda' }))).toBeNull();
  const hapus: Perubahan = { koleksi: 'transaksi', id: 't1', diubah: 2 };
  expect(await bukaAcak(k, await acak(k, hapus))).toEqual(hapus);
});
