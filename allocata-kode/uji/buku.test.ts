import { describe, expect, it } from 'vitest';
import { TT_KELUAR, TT_MASUK, cocokSesudah, kekayaan, ringkas, salahTransaksi, selisihPeriksa, susunBuku } from '../src/inti/buku';
import { type Akun, type Data, type JenisAkun, type Ujung, dataKosong } from '../src/inti/tipe';

let jam = 1000;
const lagi = () => ({ dibuat: ++jam, diubah: jam });
const akun = (id: string, jenis: JenisAkun, saldoAwal: number, tanggalAwal = '2026-12-01'): Akun => ({ id, nama: id, jenis, emoji: '', saldoAwal, tanggalAwal, urutan: 0, arsip: false, ...lagi() });
const A = (id: string): Ujung => ({ akun: id });
const K = (id: string): Ujung => ({ kategori: id });
function buat(...a: Akun[]): Data {
  const d = dataKosong();
  d.akun = a;
  for (const [id, arah] of [['makan', 'keluar'], ['elektronik', 'keluar'], ['bunga', 'keluar'], ['saku', 'masuk']] as const)
    d.kategori.push({ id, nama: id, arah, emoji: '', warna: '', urutan: 0, arsip: false, ...lagi() });
  return d;
}
let no = 0;
const catat = (d: Data, tanggal: string, jumlah: number, dari: Ujung, ke: Ujung) => {
  const t = { id: `t${++no}`, tanggal, jumlah, dari, ke, catatan: '', ...lagi() };
  d.transaksi.push(t);
  return t;
};
const cocokkan = (d: Data, akunId: string, tanggal: string, saldo: number) => {
  const c = { id: `c${++no}`, akunId, tanggal, saldo, ...lagi() };
  d.cocok.push(c);
  return c;
};

describe('buku', () => {
  it('contoh di rancangan berakhir di Rp 1.025.000 dari dua arah', () => {
    const d = buat(akun('bank', 'bank', 2_000_000), akun('gopay', 'ewallet', 150_000), akun('tunai', 'tunai', 100_000), akun('emas', 'investasi', 500_000), akun('darurat', 'darurat', 0), akun('paylater', 'utang', 0));
    catat(d, '2026-12-02', 2_000_000, K('saku'), A('bank'));
    catat(d, '2026-12-02', 600_000, A('bank'), K('makan'));
    catat(d, '2026-12-03', 15_000, A('gopay'), K('makan'));
    catat(d, '2026-12-04', 3_000_000, A('paylater'), K('elektronik'));
    catat(d, '2026-12-05', 500_000, A('bank'), A('paylater'));
    catat(d, '2026-12-05', 25_000, A('bank'), K('bunga'));
    catat(d, '2026-12-06', 240_000, A('bank'), A('darurat'));
    cocokkan(d, 'tunai', '2026-12-07', 15_000);
    const b = susunBuku(d);
    expect(ringkas(b.baris)).toEqual({ masuk: 2_000_000, keluar: 3_725_000 });
    expect(kekayaan(d, b)).toEqual({ uang: 2_635_000 + 135_000 + 15_000 + 240_000, investasi: 500_000, utang: 2_500_000, bersih: 1_025_000 });
    expect(b.modalAwal).toBe(2_750_000);
    expect(selisihPeriksa(d, b)).toBe(0);
  });

  it('transfer tidak dihitung sebagai pengeluaran atau pemasukan', () => {
    const d = buat(akun('bank', 'bank', 100_000), akun('gopay', 'ewallet', 0));
    catat(d, '2026-12-02', 40_000, A('bank'), A('gopay'));
    const b = susunBuku(d);
    expect(ringkas(b.baris)).toEqual({ masuk: 0, keluar: 0 });
    expect([b.saldo.get('bank'), b.saldo.get('gopay')]).toEqual([60_000, 40_000]);
  });

  it('mencocokkan saldo mencatat kekurangan dan kelebihan sebagai Tidak tercatat', () => {
    const d = buat(akun('tunai', 'tunai', 100_000), akun('gopay', 'ewallet', 10_000));
    cocokkan(d, 'tunai', '2026-12-05', 15_000);
    cocokkan(d, 'gopay', '2026-12-05', 12_000);
    const b = susunBuku(d);
    expect(b.baris.map((x) => [x.jumlah, x.dari, x.ke])).toEqual([[2_000, K(TT_MASUK), A('gopay')], [85_000, A('tunai'), K(TT_KELUAR)]]);
    expect(b.saldo.get('tunai')).toBe(15_000);
    expect(selisihPeriksa(d, b)).toBe(0);
  });

  it('catatan susulan mengurangi Tidak tercatat, saldo tidak terpotong dua kali', () => {
    const d = buat(akun('tunai', 'tunai', 100_000));
    const c = cocokkan(d, 'tunai', '2026-12-05', 15_000);
    const t = catat(d, '2026-12-03', 30_000, A('tunai'), K('makan'));
    const b = susunBuku(d);
    expect(b.saldo.get('tunai')).toBe(15_000);
    expect(b.baris.find((x) => x.id === c.id)?.jumlah).toBe(55_000);
    expect(ringkas(b.baris).keluar).toBe(85_000);
    expect(cocokSesudah(t, 'tunai', d)?.id).toBe(c.id);
  });

  it('belanja di hari yang sama setelah mencocokkan tetap memotong saldo', () => {
    const d = buat(akun('tunai', 'tunai', 100_000));
    cocokkan(d, 'tunai', '2026-12-05', 80_000);
    const t = catat(d, '2026-12-05', 10_000, A('tunai'), K('makan'));
    expect(susunBuku(d).saldo.get('tunai')).toBe(70_000);
    expect(cocokSesudah(t, 'tunai', d)).toBeUndefined();
  });

  it('catatan sebelum akun dibuat tidak mengubah saldo awal yang diisi', () => {
    const d = buat(akun('tunai', 'tunai', 100_000, '2026-12-24'));
    catat(d, '2026-12-20', 30_000, A('tunai'), K('makan'));
    const b = susunBuku(d);
    expect(b.saldo.get('tunai')).toBe(100_000);
    expect(b.modalAwal).toBe(130_000);
    expect(selisihPeriksa(d, b)).toBe(0);
  });

  it('utang dicocokkan dengan angka positif', () => {
    const d = buat(akun('paylater', 'utang', 200_000));
    cocokkan(d, 'paylater', '2026-12-05', 210_000);
    const b = susunBuku(d);
    expect(b.saldo.get('paylater')).toBe(-210_000);
    expect(ringkas(b.baris).keluar).toBe(10_000);
    expect(kekayaan(d, b).utang).toBe(210_000);
  });

  it('identitas tetap benar untuk 2.000 kejadian acak', () => {
    let benih = 7;
    const acak = (n: number) => (benih = (benih * 48271) % 2147483647) % n;
    const id = ['a', 'b', 'c', 'u'];
    const d = buat(akun('a', 'tunai', 500_000), akun('b', 'bank', 900_000), akun('c', 'ewallet', 0), akun('u', 'utang', 100_000));
    for (let i = 0; i < 2000; i++) {
      const tgl = `2026-${String(1 + acak(12)).padStart(2, '0')}-${String(1 + acak(28)).padStart(2, '0')}`;
      const x = acak(10), p = id[acak(4)], q = id[(id.indexOf(p) + 1 + acak(3)) % 4], n = 1000 * (1 + acak(300));
      if (x < 6) catat(d, tgl, n, A(p), K('makan'));
      else if (x < 7) catat(d, tgl, n, K('saku'), A(p));
      else if (x < 9) catat(d, tgl, n, A(p), A(q));
      else cocokkan(d, p, tgl, n);
    }
    expect(selisihPeriksa(d, susunBuku(d))).toBe(0);
  });

  it('menolak transaksi yang tidak masuk akal', () => {
    const d = buat(akun('bank', 'bank', 0), akun('gopay', 'ewallet', 0));
    const dasar = { tanggal: '2026-12-01', jumlah: 1000 };
    expect(salahTransaksi({ ...dasar, dari: A('bank'), ke: K('makan') }, d)).toBeNull();
    expect(salahTransaksi({ ...dasar, jumlah: 0, dari: A('bank'), ke: K('makan') }, d)).toMatch(/jumlah/);
    expect(salahTransaksi({ ...dasar, dari: A('bank'), ke: A('bank') }, d)).toMatch(/tidak boleh sama/);
    expect(salahTransaksi({ ...dasar, dari: A('bank'), ke: K('saku') }, d)).toMatch(/kategori/);
    expect(salahTransaksi({ ...dasar, dari: A('hilang'), ke: K('makan') }, d)).toMatch(/akun/);
  });

  it('menolak kategori atau akun yang belum dipilih', () => {
    const d = buat(akun('bank', 'bank', 0));
    const dasar = { tanggal: '2026-12-01', jumlah: 1000 };
    expect(salahTransaksi({ ...dasar, dari: A('bank'), ke: K('') }, d)).toMatch(/kategori/);
    expect(salahTransaksi({ ...dasar, dari: K(''), ke: A('bank') }, d)).toMatch(/kategori/);
    expect(salahTransaksi({ ...dasar, dari: A('bank'), ke: A('') }, d)).toMatch(/akun/);
    expect(salahTransaksi({ ...dasar, dari: A(''), ke: K('makan') }, d)).toMatch(/akun/);
  });
});
