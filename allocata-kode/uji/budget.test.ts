import { describe, expect, it } from 'vitest';
import { batasHarian, drafSetoran, hitungBudget } from '../src/inti/budget';
import { susunBuku } from '../src/inti/buku';
import { labelPeriode, periodeDi, periodeSebelum, periodeSesudah } from '../src/inti/periode';
import { bagiCicilan, drafTagihan, jatuhBerikut, majukan, pembayaran, tagihanSampai } from '../src/inti/tagihan';
import { tanggalBulan } from '../src/inti/tanggal';
import type { Periode, Tagihan, Ulang } from '../src/inti/tipe';
import { A, K, akun, buat, catat, jatah, lagi } from './alat';

const P = (mulai: string, pola: Ulang): Periode => ({ id: mulai, mulai, pola, ...lagi() });
const bulan = (tanggal: number): Ulang => ({ jenis: 'bulan', tanggal });
const hari = (panjang: number): Ulang => ({ jenis: 'hari', panjang });

describe('periode', () => {
  it('bawaannya bulan kalender', () => {
    expect(periodeDi('2026-12-25', [])).toEqual({ mulai: '2026-12-01', akhir: '2026-12-31' });
    expect(labelPeriode(periodeDi('2027-02-10', []))).toBe('Februari 2027');
  });
  it('bulanan dari tanggal kiriman, termasuk tanggal yang tidak ada di semua bulan', () => {
    const p = [P('2026-12-25', bulan(25))];
    expect(periodeDi('2026-12-25', p)).toEqual({ mulai: '2026-12-25', akhir: '2027-01-24' });
    expect(periodeDi('2026-12-24', p)).toEqual({ mulai: '2026-11-25', akhir: '2026-12-24' });
    expect(labelPeriode(periodeDi('2026-12-25', p))).toBe('25 Des sampai 24 Jan 2027');
    const akhir = [P('2026-12-31', bulan(31))];
    expect(periodeDi('2027-02-28', akhir)).toEqual({ mulai: '2027-02-28', akhir: '2027-03-30' });
    expect(periodeDi('2027-02-27', akhir)).toEqual({ mulai: '2027-01-31', akhir: '2027-02-27' });
  });
  it('mingguan dan per sekian hari dihitung dari hari pertamanya, maju maupun mundur', () => {
    const p = [P('2026-12-21', hari(7))];
    expect(periodeDi('2026-12-27', p)).toEqual({ mulai: '2026-12-21', akhir: '2026-12-27' });
    expect(periodeDi('2026-12-28', p)).toEqual({ mulai: '2026-12-28', akhir: '2027-01-03' });
    expect(periodeDi('2026-12-20', p)).toEqual({ mulai: '2026-12-14', akhir: '2026-12-20' });
  });
  it('mengganti pola tidak mengubah periode lama, dan tidak ada hari yang terlewat atau dobel', () => {
    const p = [P('2026-11-01', bulan(1)), P('2026-12-09', hari(10)), P('2026-12-25', bulan(25))];
    let r = periodeDi('2027-02-01', p);
    for (let i = 0; i < 12; i++) {
      const s = periodeSebelum(r, p);
      expect(periodeSesudah(s, p)).toEqual(r);
      r = s;
    }
    expect(periodeDi('2026-11-20', p)).toEqual({ mulai: '2026-11-01', akhir: '2026-11-30' });
    expect(periodeDi('2026-12-03', p)).toEqual({ mulai: '2026-12-01', akhir: '2026-12-08' });
    expect(periodeDi('2026-12-24', p)).toEqual({ mulai: '2026-12-19', akhir: '2026-12-24' });
  });
});

describe('budget', () => {
  const siap = () => {
    const d = buat(akun('bank', 'bank', 2_000_000, '2026-11-01'), akun('darurat', 'darurat', 5_000_000, '2026-11-01'));
    jatah(d, 'makan', '2026-11-01', 600_000);
    jatah(d, 'jajan', '2026-11-01', 200_000);
    return d;
  };
  it('jatah berlaku terus, perubahan tidak menyentuh periode lalu, dan jatah khusus hanya sekali', () => {
    const d = siap();
    jatah(d, 'makan', '2026-12-01', 700_000);
    jatah(d, 'jajan', '2026-12-01', 500_000, true);
    const b = susunBuku(d);
    const di = (t: string) => hitungBudget(d, b, periodeDi(t, [])).baris.map((x) => x.jatah);
    expect(di('2026-11-10')).toEqual([600_000, 200_000]);
    expect(di('2026-12-10')).toEqual([700_000, 500_000]);
    expect(di('2027-01-10')).toEqual([700_000, 200_000]);
    expect(di('2026-10-10')).toEqual([]);
    jatah(d, 'jajan', '2027-01-01', 0);
    expect(di('2027-01-10')).toEqual([700_000]);
  });
  it('kategori yang jebol dan yang tanpa jatah mengurangi sisa total', () => {
    const d = siap();
    catat(d, '2026-11-05', 250_000, A('bank'), K('jajan'));
    catat(d, '2026-11-06', 100_000, A('bank'), K('kos'));
    catat(d, '2026-11-07', 90_000, A('bank'), A('darurat'));
    const b = hitungBudget(d, susunBuku(d), periodeDi('2026-11-10', []));
    expect(b).toMatchObject({ jatah: 800_000, terpakai: 350_000, sisa: 450_000, tanpaJatah: [{ kategori: 'kos', terpakai: 100_000 }] });
  });
  it('batas harian menyisihkan tagihan, tidak memakai Dana Darurat, dan tidak berubah saat belanja hari ini', () => {
    const d = siap();
    const hitung = () => batasHarian(d, susunBuku(d), hitungBudget(d, susunBuku(d), periodeDi('2026-11-21', [])), '2026-11-21');
    expect(hitung()).toMatchObject({ batas: 80_000, hariTersisa: 10, terpakai: 0, disisihkan: 0, olehUang: false });
    catat(d, '2026-11-21', 50_000, A('bank'), K('makan'));
    expect(hitung()).toMatchObject({ batas: 80_000, terpakai: 50_000 });
    d.tagihan.push(tagihan({ jumlah: 300_000, berikutnya: '2026-11-25' }));
    expect(hitung()).toMatchObject({ batas: 50_000, disisihkan: 300_000 });
    catat(d, '2026-11-20', 1_500_000, A('bank'), A('darurat'));
    expect(hitung()).toMatchObject({ batas: Math.floor((2_000_000 - 1_500_000 - 300_000) / 1000) * 100, olehUang: true });
  });
  it('sisa periode lalu jadi draf setoran, tidak melebihi uang yang ada, dan hilang setelah ditutup', () => {
    const d = siap();
    catat(d, '2026-11-05', 100_000, A('bank'), K('makan'));
    const draf = () => drafSetoran(d, susunBuku(d), '2026-12-02');
    expect(draf()).toEqual([{ rentang: { mulai: '2026-11-01', akhir: '2026-11-30' }, sisa: 700_000, jumlah: 700_000 }]);
    catat(d, '2026-12-01', 1_600_000, A('bank'), K('kos'));
    expect(draf()[0]).toMatchObject({ sisa: 700_000, jumlah: 300_000 });
    d.tutup.push({ id: 'x', mulai: '2026-11-01', akhir: '2026-11-30', setor: 300_000, keluar: 0, masuk: 0, ...lagi() });
    expect(draf()).toEqual([]);
  });
});

const tagihan = (isi: Partial<Tagihan>): Tagihan => ({ id: 'x', nama: 'Kos', jumlah: 600_000, bunga: 0, dari: A('bank'), ke: K('kos'), ulang: bulan(31), berikutnya: '2026-12-31', sisaKali: null, arsip: false, ...lagi(), ...isi });

describe('tagihan', () => {
  it('tanggal 31 kembali ke 31 setelah bulan pendek', () => {
    let t = tagihan({});
    const tgl = [t.berikutnya];
    for (let i = 0; i < 4; i++) tgl.push((t = majukan(t, true)).berikutnya);
    expect(tgl).toEqual(['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
    expect(jatuhBerikut('2026-12-25', hari(14))).toBe('2027-01-08');
    expect(tanggalBulan('2027-01-15', -1, 31)).toBe('2026-12-31');
  });
  it('muncul saat jatuh tempo, bukan sebelumnya', () => {
    const d = buat();
    d.tagihan.push(tagihan({}));
    expect(drafTagihan(d, '2026-12-30')).toEqual([]);
    expect(drafTagihan(d, '2027-02-15').map((x) => x.tagihan.berikutnya)).toEqual(['2026-12-31']);
  });
  it('cicilan habis tepat sebesar pokok dan bunganya', () => {
    for (const [pokok, kali, perBulan] of [[3_000_000, 6, 525_000], [1_000_000, 3, 333_334], [1_000_000, 7, 160_000], [500_000, 1, 510_000]]) {
      const bagi = bagiCicilan(pokok, kali, perBulan)!;
      let t = tagihan({ ...bagi, ke: A('paylater'), sisaKali: kali });
      const total = { jumlah: 0, bunga: 0, n: 0 };
      while (!t.arsip) {
        const p = pembayaran(t);
        expect(p.jumlah).toBeGreaterThan(0);
        expect(p.bunga).toBeGreaterThanOrEqual(0);
        total.jumlah += p.jumlah;
        total.bunga += p.bunga;
        total.n++;
        t = majukan(t, true);
      }
      const bunga = perBulan * kali - pokok;
      expect(total).toEqual({ jumlah: pokok, bunga: bunga < kali ? 0 : bunga, n: kali });
    }
    expect(bagiCicilan(1_000_000, 3, 300_000)).toBeNull();
  });
  it('cicilan yang dilewati tetap harus dibayar', () => expect(majukan(tagihan({ sisaKali: 3 }), false)).toMatchObject({ sisaKali: 3, berikutnya: '2027-01-31', arsip: false }));
  it('pokok cicilan memakan uang, tapi bukan pengeluaran', () => {
    const d = buat();
    d.tagihan.push(tagihan({ jumlah: 500_000, bunga: 25_000, ke: A('paylater'), sisaKali: 2 }), tagihan({ id: 'y', ulang: hari(7), jumlah: 10_000, berikutnya: '2026-12-20' }));
    expect(tagihanSampai(d, '2026-12-31')).toEqual({ uang: 525_000 + 20_000, keluar: 25_000 + 20_000 });
    expect(tagihanSampai(d, '2027-06-30').keluar).toBe(50_000 + 10_000 * 28);
  });
});
