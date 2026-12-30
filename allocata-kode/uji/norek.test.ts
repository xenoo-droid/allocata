import { describe, expect, it } from 'vitest';
import { bacaCadangan, buatCadangan } from '../src/inti/cadangan';
import { norekSah, rapikanNorek, samarkanNorek, tampilNorek } from '../src/inti/norek';
import { akun, buat } from './alat';

describe('nomor rekening', () => {
  it('menerima tempelan dengan spasi, titik, atau strip dan menjaga nol di depan', () => expect(rapikanNorek(' 0012-3456.7890 ')).toBe('001234567890'));
  it('boleh kosong, tapi menolak huruf dan angka yang terlalu pendek', () => {
    for (const s of ['', '1234567890', '1234 5678 9012']) expect(norekSah(s)).toBe(true);
    for (const s of ['123', 'abc1234567', '1'.repeat(21)]) expect(norekSah(s)).toBe(false);
  });
  it('mudah dibaca, dan tersamar saat disembunyikan', () => {
    expect(tampilNorek('123456789012')).toBe('1234 5678 9012');
    expect(tampilNorek('1234567890')).toBe('1234 5678 90');
    expect(samarkanNorek('123456789012')).toBe('•••• 9012');
  });
  it('utuh di cadangan, dan menolak yang bukan teks', () => {
    const d = buat({ ...akun('Bank Jago', 'bank', 0), norek: '001234567890' });
    expect(bacaCadangan(buatCadangan(d, 1)).data).toEqual(d);
    (d.akun[0] as unknown as Record<string, unknown>).norek = 123;
    expect(() => bacaCadangan(buatCadangan(d, 1))).toThrow(/rusak di bagian akun/);
  });
});
