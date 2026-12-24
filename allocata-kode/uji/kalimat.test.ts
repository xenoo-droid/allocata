import { describe, expect, it } from 'vitest';
import { kategoriBawaan } from '../src/inti/bawaan';
import { bacaKalimat } from '../src/inti/kalimat';
import { type Data, type JenisAkun, dataKosong } from '../src/inti/tipe';

const KINI = '2026-12-24'; // Kamis
function buku(): Data {
  const d = dataKosong();
  d.kategori = kategoriBawaan(1);
  const a: [string, string, JenisAkun][] = [['tunai', 'Dompet', 'tunai'], ['bca', 'BCA', 'bank'], ['gopay', 'GoPay', 'ewallet'], ['dana', 'DANA', 'ewallet'], ['darurat', 'Dana Darurat', 'darurat'], ['emas', 'Emas', 'investasi'], ['spl', 'SPayLater', 'utang']];
  d.akun = a.map(([id, nama, jenis], urutan) => ({ id, nama, jenis, urutan, emoji: '', saldoAwal: 0, tanggalAwal: '2026-01-01', arsip: false, dibuat: 1, diubah: 1 }));
  return d;
}
const baca = (t: string, d = buku()) => {
  const b = bacaKalimat(t, d, KINI)!;
  const u = (x: typeof b.dari) => (x ? ('akun' in x ? x.akun : x.kategori.replace('kat-', '')) : null);
  return [b.jenis, b.jumlah, u(b.dari), u(b.ke), b.catatan, b.tanggal === KINI ? '' : b.tanggal.slice(5)];
};

describe('satu kalimat', () => {
  const contoh: [string, unknown[]][] = [
    ['kopi 15rb gopay', ['keluar', 15000, 'gopay', 'jajan', 'Kopi', '']],
    ['Makan siang warteg 18.000 cash', ['keluar', 18000, 'tunai', 'makan', 'Makan siang warteg', '']],
    ['kemarin makan 20k', ['keluar', 20000, 'tunai', 'makan', 'Makan', '12-23']],
    ['bensin 30 dana', ['keluar', 30000, 'dana', 'transport', 'Bensin', '']],
    ['isi bensin 30rb', ['keluar', 30000, 'tunai', 'transport', 'Isi bensin', '']],
    ['2 kopi 30rb pakai bca', ['keluar', 30000, 'bca', 'jajan', '2 kopi', '']],
    ['beras 5 kg 72000 bca', ['keluar', 72000, 'bca', 'makan', 'Beras 5 kg', '']],
    ['nasi 2 bungkus 25', ['keluar', 25000, 'tunai', 'makan', 'Nasi 2 bungkus', '']],
    ['beli iphone 13 3,5jt bca', ['keluar', 3500000, 'bca', 'lain-keluar', 'Iphone 13', '']],
    ['bayar kos 600rb bca tgl 2', ['keluar', 600000, 'bca', 'tinggal', 'Bayar kos', '12-02']],
    ['parkir 2rb senin', ['keluar', 2000, 'tunai', 'transport', 'Parkir', '12-21']],
    ['print 5000 21/12', ['keluar', 5000, 'tunai', 'kuliah', 'Print', '12-21']],
    ['pulsa 50rb 3 hari lalu via gopay', ['keluar', 50000, 'gopay', 'internet', 'Pulsa', '12-21']],
    ['tiket masuk 20rb', ['keluar', 20000, 'tunai', 'lain-keluar', 'Tiket masuk', '']],
    ['beli hp 3jt paylater', ['keluar', 3000000, 'spl', 'lain-keluar', 'Hp', '']],
    ['tf budi 50rb bca', ['keluar', 50000, 'bca', 'lain-keluar', 'Tf budi', '']],
    ['masuk 2jt bca uang saku', ['masuk', 2000000, 'saku', 'bca', 'Uang saku', '']],
    ['gaji magang 1.5 juta bca', ['masuk', 1500000, 'gaji', 'bca', 'Gaji magang', '']],
    ['+ 50rb cash jual buku', ['masuk', 50000, 'lain-masuk', 'tunai', 'Jual buku', '']],
    ['dapat hadiah lomba 500rb', ['masuk', 500000, 'hadiah', 'bca', 'Dapat hadiah lomba', '']],
    ['pindah 100rb bca ke gopay', ['transfer', 100000, 'bca', 'gopay', '', '']],
    ['pindah 100rb ke gopay dari bca', ['transfer', 100000, 'bca', 'gopay', '', '']],
    ['topup gopay 50rb bca', ['transfer', 50000, 'bca', 'gopay', '', '']],
    ['isi gopay 50rb', ['transfer', 50000, 'bca', 'gopay', '', '']],
    ['tarik tunai 200rb bca', ['transfer', 200000, 'bca', 'tunai', '', '']],
    ['nabung 100rb', ['transfer', 100000, 'bca', 'darurat', '', '']],
    ['setor dana darurat 240rb dari bca', ['transfer', 240000, 'bca', 'darurat', '', '']],
    ['nabung emas 100rb gopay', ['transfer', 100000, 'gopay', 'emas', '', '']],
    ['bayar paylater 500rb bca', ['transfer', 500000, 'bca', 'spl', '', '']],
    ['ayam 1/2 kg 20rb', ['keluar', 20000, 'tunai', 'makan', 'Ayam 1/2 kg', '']],
    ['makan 15rb tgl 5 nov', ['keluar', 15000, 'tunai', 'makan', 'Makan', '11-05']],
    ['kos 600rb 5 november bca', ['keluar', 600000, 'bca', 'tinggal', 'Kos', '11-05']],
    ['iuran 17 agustus 20rb', ['keluar', 20000, 'tunai', 'lain-keluar', 'Iuran 17 agustus', '']],
    ['beli saldo gopay 50rb bca', ['transfer', 50000, 'bca', 'gopay', '', '']],
    ['beli emas 500rb bca', ['transfer', 500000, 'bca', 'emas', '', '']],
    ['beli emas 500rb', ['transfer', 500000, 'bca', 'emas', '', '']],
    ['jual emas 700rb ke bca', ['transfer', 700000, 'emas', 'bca', 'Jual', '']],
    ['jual emas 700rb', ['transfer', 700000, 'emas', 'bca', 'Jual', '']],
    ['pindah saldo bca ke gopay 50rb', ['transfer', 50000, 'bca', 'gopay', '', '']],
    ['simpan 50rb ke gopay', ['transfer', 50000, 'bca', 'gopay', '', '']],
    ['kopi', ['keluar', null, 'tunai', 'jajan', 'Kopi', '']],
  ];
  for (const [teks, hasil] of contoh) it(teks, () => expect(baca(teks)).toEqual(hasil));

  it('menandai bagian yang ditebak', () => {
    const t = (x: string) => [...bacaKalimat(x, buku(), KINI)!.ditebak].sort();
    expect(t('kopi 15rb gopay')).toEqual([]);
    expect(t('kopi 15')).toEqual(['akun', 'jumlah']);
    expect(t('kado budi 50rb bca')).toEqual(['kategori']);
  });
  it('belajar dari catatan lama dan akun terakhir', () => {
    const d = buku();
    d.transaksi.push({ id: 't', tanggal: KINI, jumlah: 1, dari: { akun: 'dana' }, ke: { kategori: 'kat-kuliah' }, catatan: 'Kopi begadang tugas', dibuat: 5, diubah: 5 });
    expect(baca('kopi 15rb', d)).toEqual(['keluar', 15000, 'dana', 'kuliah', 'Kopi', '']);
  });
  it('tidak memakai akun yang diarsipkan', () => {
    const d = buku();
    d.akun.find((a) => a.id === 'gopay')!.arsip = true;
    expect(baca('kopi 15rb gopay', d)).toEqual(['keluar', 15000, 'tunai', 'jajan', 'Kopi gopay', '']);
  });
  it('kalimat kosong tidak dibaca', () => expect(bacaKalimat('   ', buku(), KINI)).toBeNull());
});
