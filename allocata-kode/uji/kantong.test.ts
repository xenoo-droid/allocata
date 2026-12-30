import { describe, expect, it } from 'vitest';
import { batasHarian, hitungBudget, uangHarian } from '../src/inti/budget';
import { kekayaan, selisihPeriksa, susunBuku } from '../src/inti/buku';
import { bacaCadangan, buatCadangan } from '../src/inti/cadangan';
import { lembarExcel } from '../src/inti/ekspor';
import { bacaKalimat } from '../src/inti/kalimat';
import { bankJago, namaLengkap, susunAkun, urutAkun } from '../src/inti/kantong';
import { akunTerputus } from '../src/inti/perbaikan';
import { periodeDi } from '../src/inti/periode';
import type { Akun, JenisKantong } from '../src/inti/tipe';
import { A, K, akun, buat, catat, jatah } from './alat';

const kantong = (id: string, jenis: JenisKantong, saldo = 0): Akun => ({ ...akun(id, 'bank', saldo), induk: 'Bank Jago', kantong: jenis, urutan: 9 });
const contoh = () => buat({ ...akun('BCA', 'bank', 50_000), urutan: 1 }, akun('Bank Jago', 'bank', 1_000_000), { ...akun('GoPay', 'ewallet', 20_000), urutan: 2 }, kantong('Makan', 'bayar'), { ...kantong('Laptop', 'nabung'), urutan: 10 });

describe('kantong', () => {
  it('hanya Bank Jago yang dikenali', () => {
    for (const n of ['Bank Jago', 'jago', 'Jago Syariah']) expect(bankJago({ nama: n, jenis: 'bank' })).toBe(true);
    for (const n of ['BCA', 'Jagoan', 'SeaBank']) expect(bankJago({ nama: n, jenis: 'bank' })).toBe(false);
    expect(bankJago({ nama: 'Jago', jenis: 'ewallet' })).toBe(false);
    expect(bankJago({ nama: 'Jago Makan', jenis: 'bank', induk: 'x' })).toBe(false);
  });
  it('tampil di bawah rekeningnya dengan nama yang jelas', () => {
    const d = contoh();
    expect(urutAkun(d.akun).map((a) => namaLengkap(a, d.akun))).toEqual(['Utama · Bank Jago', 'Makan · Bank Jago', 'Laptop · Bank Jago', 'BCA', 'GoPay']);
    expect(susunAkun(d.akun)[0].kantong).toHaveLength(2);
  });
  it('kantong tanpa rekening tetap kelihatan', () => expect(urutAkun([kantong('Makan', 'bayar')])).toHaveLength(1));
  it('pindah kantong tidak mengubah total dan bukan pengeluaran', () => {
    const d = contoh();
    const awal = kekayaan(d, susunBuku(d));
    catat(d, '2026-12-05', 300_000, A('Bank Jago'), A('Makan'));
    catat(d, '2026-12-05', 200_000, A('Bank Jago'), A('Laptop'));
    const b = susunBuku(d);
    expect([b.saldo.get('Bank Jago'), b.saldo.get('Makan'), b.saldo.get('Laptop')]).toEqual([500_000, 300_000, 200_000]);
    expect(kekayaan(d, b)).toEqual(awal);
    catat(d, '2026-12-06', 25_000, A('Makan'), K('makan'));
    expect(susunBuku(d).saldo.get('Makan')).toBe(275_000);
    expect(selisihPeriksa(d, susunBuku(d))).toBe(0);
  });
  it('Kantong Nabung ikut uang yang masih bisa keluar', () => {
    const d = contoh();
    const awal = uangHarian(d, susunBuku(d));
    catat(d, '2026-12-05', 1_000_000, A('Bank Jago'), A('Laptop'));
    jatah(d, 'makan', '2026-12-01', 5_000_000);
    const b = susunBuku(d);
    expect(uangHarian(d, b)).toBe(awal);
    const h = batasHarian(d, b, hitungBudget(d, b, periodeDi('2026-12-31', [])), '2026-12-31');
    expect(h.batas).toBe(1_070_000);
  });
  it('nama kantong tidak merebut kata biasa di kalimat', () => {
    const d = contoh();
    const baca = (s: string) => bacaKalimat(s, d, '2026-12-10');
    expect(baca('makan 15rb gopay')).toMatchObject({ jenis: 'keluar', dari: A('GoPay'), ke: K('makan'), catatan: 'Makan' });
    expect(baca('ayam 15rb kantong makan')).toMatchObject({ jenis: 'keluar', dari: A('Makan') });
    expect(baca('pindah 100rb jago ke kantong makan')).toMatchObject({ jenis: 'transfer', dari: A('Bank Jago'), ke: A('Makan') });
    expect(baca('pindah 50rb kantong makan ke kantong utama')).toMatchObject({ jenis: 'transfer', dari: A('Makan'), ke: A('Bank Jago') });
  });
  it('utuh di cadangan, dan menolak induk yang rusak', () => {
    const d = contoh();
    expect(bacaCadangan(buatCadangan(d, 1)).data).toEqual(d);
    (d.akun[3] as unknown as Record<string, unknown>).induk = 5;
    expect(() => bacaCadangan(buatCadangan(d, 1))).toThrow(/rusak di bagian akun/);
  });
  it('rekening yang terhapus di perangkat lain dihidupkan lagi kalau masih punya kantong', () => {
    const d = contoh();
    const jago = d.akun.find((a) => a.id === 'Bank Jago')!;
    d.akun = d.akun.filter((a) => a !== jago);
    expect(akunTerputus(d, [jago])).toEqual([jago]);
  });
  it('ekspor memakai nama lengkap', () => {
    const d = contoh();
    catat(d, '2026-12-05', 300_000, A('Bank Jago'), A('Makan'));
    const [c] = lembarExcel(d, susunBuku(d), periodeDi('2026-12-31', []));
    expect(c.baris[1].slice(2, 4)).toEqual(['Utama · Bank Jago', 'Makan · Bank Jago']);
  });
});
