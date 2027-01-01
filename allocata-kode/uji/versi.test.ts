import { expect, it } from 'vitest';
import paket from '../package.json';
import { tanggalSah } from '../src/inti/tanggal';
import { RIWAYAT } from '../src/inti/versi';

it('riwayat versi naik satu-satu sejak 1.0 dan sama dengan package.json', () => {
  const urut = [...RIWAYAT].reverse();
  expect(urut.map((v) => v.versi)).toEqual(urut.map((_, i) => `1.${i}`));
  expect(urut.every((v, i) => tanggalSah(v.tanggal) && (!i || v.tanggal >= urut[i - 1].tanggal))).toBe(true);
  expect(paket.version).toBe(`${RIWAYAT[0].versi}.0`);
});
