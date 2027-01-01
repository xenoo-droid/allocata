import { describe, expect, it } from 'vitest';
import { susunBuku } from '../src/inti/buku';
import { bacaCadangan, buatCadangan } from '../src/inti/cadangan';
import { daftarTarget, kemajuanTarget } from '../src/inti/target';
import type { TargetTabungan } from '../src/inti/tipe';
import { A, akun, buat, catat } from './alat';

const kini = '2027-01-01';
const hitung = (saldo: number, target: TargetTabungan) => {
  const d = buat({ ...akun('laptop', 'bank', saldo), target });
  return kemajuanTarget(d.akun[0], susunBuku(d), kini)!;
};

describe('target tabungan', () => {
  it('mengikuti saldo akunnya, termasuk setelah ditransfer', () => {
    const d = buat(akun('utama', 'bank', 5_000_000), { ...akun('laptop', 'bank', 1_000_000), target: { nama: 'Laptop', jumlah: 8_000_000 } });
    catat(d, kini, 1_000_000, A('utama'), A('laptop'));
    expect(daftarTarget(d, susunBuku(d), kini)).toMatchObject([{ terkumpul: 2_000_000, kurang: 6_000_000, persen: 25, tercapai: false, lewat: false }]);
  });
  it('menghitung sisihan per bulan dari tenggatnya', () => {
    expect(hitung(2_000_000, { nama: 'x', jumlah: 8_000_000, tenggat: '2027-07-03' }).perBulan).toBe(1_000_000);
    expect(hitung(0, { nama: 'x', jumlah: 100_000, tenggat: '2027-01-20' }).perBulan).toBeUndefined();
    expect(hitung(0, { nama: 'x', jumlah: 100_000 }).perBulan).toBeUndefined();
    expect(hitung(0, { nama: 'x', jumlah: 100_000, tenggat: '2026-12-31' })).toMatchObject({ lewat: true });
  });
  it('100% hanya kalau benar-benar tercapai', () => {
    expect(hitung(999_999, { nama: 'x', jumlah: 1_000_000 })).toMatchObject({ persen: 99, tercapai: false });
    expect(hitung(1_500_000, { nama: 'x', jumlah: 1_000_000, tenggat: '2026-12-31' })).toMatchObject({ persen: 100, tercapai: true, kurang: 0, lewat: false });
    expect(hitung(-5000, { nama: 'x', jumlah: 1_000_000 })).toMatchObject({ terkumpul: 0, persen: 0 });
  });
  it('ikut di cadangan, dan yang rusak ditolak', () => {
    const d = buat({ ...akun('a', 'bank', 0), target: { nama: 'Laptop', jumlah: 5, tenggat: '2027-06-01' } });
    expect(bacaCadangan(buatCadangan(d, 1)).data.akun).toEqual(d.akun);
    d.akun[0].target!.jumlah = 0;
    expect(() => bacaCadangan(buatCadangan(d, 1))).toThrow(/rusak di bagian akun/);
  });
});
