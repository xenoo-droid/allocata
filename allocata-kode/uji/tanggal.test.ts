import { describe, expect, it } from 'vitest';
import { bacaRupiah, rp } from '../src/inti/rupiah';
import { geser, hariIni, labelTanggal, tanggalSah } from '../src/inti/tanggal';

describe('tanggal', () => {
  it('pukul 00.30 dan 06.30 WIB tetap hari itu, bukan kemarin', () => {
    expect(process.env.TZ).toBe('Asia/Jakarta');
    expect(hariIni(new Date('2027-01-01T00:30:00+07:00'))).toBe('2027-01-01');
    expect(hariIni(new Date('2027-01-01T06:30:00+07:00'))).toBe('2027-01-01');
  });
  it('menggeser melewati bulan dan tahun', () => {
    expect(geser('2027-01-01', -1)).toBe('2026-12-31');
    expect(geser('2028-02-28', 1)).toBe('2028-02-29');
  });
  it('memberi label yang enak dibaca', () => {
    expect(labelTanggal('2026-12-24', '2026-12-24')).toBe('Hari ini');
    expect(labelTanggal('2026-12-23', '2026-12-24')).toBe('Kemarin');
    expect(labelTanggal('2026-12-21', '2026-12-24')).toBe('Senin, 21 Des');
    expect(labelTanggal('2025-12-31', '2026-12-24')).toBe('Rabu, 31 Des 2025');
  });
  it('mengenali tanggal yang tidak ada', () => {
    expect(tanggalSah('2026-02-30')).toBe(false);
    expect(tanggalSah('2026-02-28')).toBe(true);
  });
});

describe('rupiah', () => {
  it('menulis', () => {
    expect([rp(0), rp(15000), rp(-1725000)]).toEqual(['Rp 0', 'Rp 15.000', '−Rp 1.725.000']);
  });
  it('membaca', () => {
    const c: [string, number | null][] = [['15000', 15000], ['15.000', 15000], ['Rp 1.500.000', 1500000], ['15rb', 15000], ['12,5rb', 12500], ['1,5jt', 1500000], ['1.25 juta', 1250000], ['1.250jt', 1250000], ['1.500rb', 1500000], ['20k', 20000], ['abc', null], ['', null]];
    for (const [t, n] of c) expect([t, bacaRupiah(t)]).toEqual([t, n]);
  });
});
