import { expect, test } from 'vitest';
import { bacaPersen, bankBunga, bungaHarianBaru, cairBerikut, drafBunga, hitungBulanan, idBunga } from '../src/inti/bunga';
import { saldoAkhirHari, susunBuku } from '../src/inti/buku';
import { buatCadangan, bacaCadangan, hariTanpaCadangan } from '../src/inti/cadangan';
import { akunBiasa } from '../src/inti/kalimat';
import type { Akun, Data } from '../src/inti/tipe';
import { A, K, akun, buat, catat, lagi } from './alat';

const bank = (nama: string, saldo: number, awal: string, isi: Partial<Akun> = {}): Akun => ({ ...akun(nama, 'bank', saldo, awal), bungaSejak: awal, ...isi });
const catatHarian = (d: Data, kini: string) => {
  const baru = bungaHarianBaru(d, kini);
  for (const b of baru) d.transaksi.push({ id: idBunga(b.akunId, b.tanggal, true), tanggal: b.tanggal, jumlah: b.jumlah, dari: K('saku'), ke: A(b.akunId), catatan: '', ...lagi(), dibuat: 0 });
  return baru;
};

test('hanya SeaBank, Jago, dan blu yang dikenali', () => {
  const kenal = (nama: string) => bankBunga({ nama, jenis: 'bank' });
  expect(['SeaBank', 'sea bank', 'Bank Jago', 'Blu', 'blu by BCA', 'bluSaving', 'blu saving'].map(kenal)).toEqual(['seabank', 'seabank', 'jago', 'blu', 'blu', 'blu', 'blu']);
  expect(['BCA', 'bluInvest', 'Blueprint', 'Bibit', 'Jagoan'].map(kenal)).toEqual(Array(5).fill(undefined));
  expect(bankBunga({ nama: 'SeaBank', jenis: 'ewallet' })).toBeUndefined();
  expect(bankBunga({ nama: 'Jago makan', jenis: 'bank', induk: 'x' })).toBeUndefined();
});

test('bunga harian sama dengan contoh resmi SeaBank', () => {
  expect(bungaHarianBaru(buat(bank('SeaBank', 100_000_000, '2026-12-01', { bungaSejak: '2026-12-02' })), '2026-12-02').map((x) => x.jumlah)).toEqual([5479]);
  expect(bungaHarianBaru(buat(bank('SeaBank', 150_000_000, '2026-12-01', { bungaSejak: '2026-12-02' })), '2026-12-02').map((x) => x.jumlah)).toEqual([11506]);
});

test('saldo sampai 7,5 juta tidak kena pajak', () => {
  const satu = (n: number) => bungaHarianBaru(buat(bank('SeaBank', n, '2026-12-01', { bungaSejak: '2026-12-02' })), '2026-12-02')[0].jumlah;
  expect(satu(7_500_000)).toBe(513);
  expect(satu(7_500_001)).toBe(410);
});

test('bunga harian menyusul hari yang terlewat, berbunga lagi, dan tidak tercatat dua kali', () => {
  const d = buat(bank('SeaBank', 100_000_000, '2026-12-01', { bungaSejak: '2026-12-02' }));
  catat(d, '2026-12-03', 50_000_000, A('SeaBank'), K('makan'));
  const baru = catatHarian(d, '2026-12-05');
  expect(baru.map((x) => [x.tanggal, x.jumlah])).toEqual([['2026-12-02', 5479], ['2026-12-03', 5479], ['2026-12-04', 2740], ['2026-12-05', 2740]]);
  expect(bungaHarianBaru(d, '2026-12-05')).toEqual([]);
  expect(bungaHarianBaru(d, '2026-12-06')).toHaveLength(1);
  expect(susunBuku(d).saldo.get('SeaBank')).toBe(50_000_000 + 5479 * 2 + 2740 * 2);
});

test('mencocokkan saldo menghapus selisih bunga dan hitungan lanjut dari saldo asli', () => {
  const d = buat(bank('SeaBank', 1_000_000, '2026-12-01', { bungaSejak: '2026-12-02' }));
  catatHarian(d, '2026-12-03');
  d.cocok.push({ id: 'c', akunId: 'SeaBank', tanggal: '2026-12-03', saldo: 7_300_000, ...lagi() });
  expect(catatHarian(d, '2026-12-04')).toEqual([{ akunId: 'SeaBank', tanggal: '2026-12-04', jumlah: 500 }]);
  expect(susunBuku(d).saldo.get('SeaBank')).toBe(7_300_500);
});

test('saldo kosong, akun arsip, dan bunga yang dimatikan tidak menghasilkan apa-apa', () => {
  const d = buat(bank('SeaBank', 0, '2026-12-01'), bank('SeaBank 2', 9_000_000, '2026-12-01', { arsip: true }), bank('SeaBank 3', 9_000_000, '2026-12-01', { bungaSejak: undefined }), bank('BCA', 9_000_000, '2026-12-01'));
  expect(bungaHarianBaru(d, '2026-12-20')).toEqual([]);
  expect(drafBunga(d, '2026-12-31')).toEqual([]);
});

test('bunga bulanan sama dengan simulasi resmi Bank Jago', () => {
  const d = buat(bank('Bank Jago', 0, '2026-01-01'), { ...akun('Nabung', 'bank', 10_000_000, '2026-01-01'), induk: 'Bank Jago', kantong: 'nabung' });
  const resmi: [string, number][] = [['2026-01-28', 19_233], ['2026-02-28', 22_125], ['2026-03-28', 20_028]];
  for (const [tgl, jumlah] of resmi) {
    expect(hitungBulanan(d, d.akun[0], tgl).map((x) => x.jumlah)).toEqual([0, jumlah]);
    d.transaksi.push({ id: idBunga('Nabung', tgl, false), tanggal: tgl, jumlah, dari: K('saku'), ke: A('Nabung'), catatan: '', ...lagi() });
  }
});

test('tiap kantong Jago memakai bunganya sendiri', () => {
  const k = (id: string, kantong: 'bayar' | 'nabung', isi: Partial<Akun> = {}): Akun => ({ ...akun(id, 'bank', 1_000_000, '2026-11-01'), induk: 'Bank Jago', kantong, ...isi });
  const d = buat(bank('Bank Jago', 1_000_000, '2026-11-01', { bungaPersen: 1.5 }), k('Makan', 'bayar'), k('Laptop', 'nabung'), k('Kunci', 'nabung', { bungaPersen: 4 }), k('Haji', 'nabung', { bungaPersen: 0 }));
  // 30 hari, 28 November sampai 27 Desember, totalnya 5 juta jadi tanpa pajak.
  expect(hitungBulanan(d, d.akun[0], '2026-12-28').map((x) => x.jumlah)).toEqual([1233, 411, 2671, 3288, 0]);
});

test('draf bulanan muncul pada tanggalnya, satu per satu, dan hilang setelah dicatat', () => {
  const d = buat(bank('Blu', 5_000_000, '2026-10-01', { bungaSejak: '2026-11-15' }));
  expect(drafBunga(d, '2026-11-29')).toEqual([]);
  const [draf] = drafBunga(d, '2026-12-31');
  expect([draf.tanggal, draf.jumlah]).toEqual(['2026-11-30', Math.round((5_000_000 * 2.75 * 30) / 36_500)]);
  d.transaksi.push({ id: idBunga('Blu', '2026-11-30', false), tanggal: '2026-11-30', jumlah: 1, dari: K('saku'), ke: A('Blu'), catatan: '', ...lagi() });
  expect(drafBunga(d, '2026-12-30')).toEqual([]);
  expect(drafBunga(d, '2026-12-31')[0].tanggal).toBe('2026-12-31');
  d.akun[0].bungaSejak = '2027-01-01';
  expect(drafBunga(d, '2026-12-31')).toEqual([]);
});

test('tingkat bluSaving mengikuti gabungan saldonya', () => {
  const d = buat(bank('Blu liburan', 6_000_000, '2026-10-01'), bank('Blu motor', 6_000_000, '2026-10-01'));
  const kotor = Math.round((6_000_000 * 3 * 30) / 36_500);
  expect(hitungBulanan(d, d.akun[0], '2026-12-31', '2026-12-29')[0].jumlah).toBe(kotor - Math.round(kotor * 0.2));
});

test('tanggal masuk mengikuti panjang bulan', () => {
  expect(cairBerikut('2027-02-01', 31)).toBe('2027-02-28');
  expect(cairBerikut('2027-02-28', 31)).toBe('2027-02-28');
  expect(cairBerikut('2027-03-01', 31)).toBe('2027-03-31');
  expect(cairBerikut('2026-12-29', 28)).toBe('2027-01-28');
});

test('saldo akhir hari di hari terakhir sama dengan saldo buku', () => {
  const d = buat(bank('SeaBank', 500_000, '2026-12-05'), akun('Dompet', 'tunai', 100_000));
  catat(d, '2026-12-06', 200_000, A('SeaBank'), A('Dompet'));
  catat(d, '2026-12-02', 9_000, A('SeaBank'), K('makan'));
  d.cocok.push({ id: 'c', akunId: 'Dompet', tanggal: '2026-12-07', saldo: 250_000, ...lagi() });
  const harian = saldoAkhirHari(d, '2026-12-03', '2026-12-08');
  expect(harian.get('SeaBank')).toEqual([0, 0, 500_000, 300_000, 300_000, 300_000]);
  for (const [id, s] of susunBuku(d).saldo) expect(harian.get(id)!.at(-1)).toBe(s);
});

test('bunga harian tidak mengganggu tebakan akun dan pengingat cadangan', () => {
  const d = buat(bank('SeaBank', 5_000_000, '2026-12-01', { bungaSejak: '2026-12-02', diubah: 5 }), akun('BCA', 'bank', 0));
  catat(d, '2026-12-01', 1000, K('saku'), A('BCA'));
  const batas = Math.max(...d.transaksi.map((t) => t.diubah), ...d.akun.map((a) => a.diubah));
  catatHarian(d, '2026-12-10');
  expect(akunBiasa(d, 'masuk')).toBe('BCA');
  expect(hariTanpaCadangan(d, batas, batas + 9e9)).toBe(0);
});

test('persen dan cadangan', () => {
  expect(['', '3,25', '3.25 %', '0', 'abc', '21', '-1'].map(bacaPersen)).toEqual([undefined, 3.25, 3.25, 0, null, null, null]);
  const d = buat(bank('Blu', 1, '2026-12-01', { bungaPersen: 3.25 }));
  expect(bacaCadangan(buatCadangan(d, 1)).data.akun[0]).toMatchObject({ bungaSejak: '2026-12-01', bungaPersen: 3.25 });
  expect(() => bacaCadangan(buatCadangan(buat(bank('Blu', 1, '2026-12-01', { bungaSejak: 'besok' })), 1))).toThrow('rusak');
});
