import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { susunBuku } from '../src/inti/buku';
import { lembarExcel } from '../src/inti/ekspor';
import { banding, labaRugi, neraca, tren } from '../src/inti/laporan';
import { periodeDi } from '../src/inti/periode';
import { buatXlsx, namaKolom } from '../src/inti/xlsx';
import { A, K, akun, buat, catat, jatah, lagi } from './alat';

const siap = () => {
  const d = buat(akun('bank', 'bank', 1_000_000, '2026-11-10'), akun('paylater', 'utang', 200_000, '2026-11-10'), akun('emas', 'investasi', 500_000, '2026-12-05'));
  catat(d, '2026-11-15', 2_000_000, K('saku'), A('bank'));
  catat(d, '2026-11-20', 300_000, A('bank'), K('makan'));
  catat(d, '2026-12-02', 400_000, A('paylater'), K('jajan'), 'Beli "A" & <B>');
  catat(d, '2026-12-03', 150_000, A('bank'), A('paylater'));
  catat(d, '2026-12-04', 50_000, A('bank'), K('makan'));
  d.cocok.push({ id: 'c', akunId: 'bank', tanggal: '2026-12-10', saldo: 2_480_000, ...lagi() });
  return d;
};

describe('laporan', () => {
  it('laba rugi per periode, termasuk Tidak tercatat', () => {
    const d = siap();
    const l = labaRugi(susunBuku(d), periodeDi('2026-12-25', []));
    expect([l.totalMasuk, l.totalKeluar, l.keluar.map((x) => x.jumlah)]).toEqual([0, 470_000, [400_000, 50_000, 20_000]]);
  });
  it('neraca di tanggal mana pun sama dengan saldo awal + masuk - keluar', () => {
    const d = siap();
    const b = susunBuku(d);
    for (const t of ['2026-11-01', '2026-11-15', '2026-11-30', '2026-12-02', '2026-12-10', '2026-12-31']) {
      const n = neraca(d, b, t);
      expect(n.bersih).toBe(n.modalAwal + n.masuk - n.keluar);
    }
    expect(neraca(d, b, '2026-11-30')).toMatchObject({ totalAset: 3_200_000, totalUtang: 200_000, bersih: 3_000_000 });
    expect(neraca(d, b, '2026-12-31')).toMatchObject({ totalAset: 2_980_000, totalUtang: 450_000, bersih: 2_530_000 });
  });
  it('tren berhenti di catatan pertama', () => {
    const d = siap();
    expect(tren(d, susunBuku(d), periodeDi('2026-12-25', [])).map((x) => [x.mulai, x.masuk, x.keluar, x.bersih])).toEqual([['2026-11-01', 2_000_000, 300_000, 3_000_000], ['2026-12-01', 0, 470_000, 2_530_000]]);
  });
  it('perbandingan memakai hari yang sama di periode lalu', () => {
    const d = siap();
    expect(banding(d, susunBuku(d), '2026-12-10')).toEqual({ kini: 470_000, lalu: 0 });
    expect(banding(d, susunBuku(d), '2026-12-31')).toEqual({ kini: 470_000, lalu: 300_000 });
    expect(banding(d, susunBuku(d), '2026-11-30')).toBeNull();
  });
  it('Excel berisi semua catatan dan laporan', () => {
    const d = siap();
    jatah(d, 'makan', '2026-12-01', 100_000);
    const l = lembarExcel(d, susunBuku(d), periodeDi('2026-12-25', []));
    expect(l.map((x) => [x.nama, x.baris.length])).toEqual([['Catatan', 7], ['Laba rugi', 12], ['Neraca', 11], ['Budget', 6]]);
    expect([namaKolom(0), namaKolom(25), namaKolom(26), namaKolom(701), namaKolom(702)]).toEqual(['A', 'Z', 'AA', 'ZZ', 'AAA']);
    if (process.env.XLSX) writeFileSync(process.env.XLSX, buatXlsx(l));
  });
});
