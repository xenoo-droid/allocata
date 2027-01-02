import { describe, expect, it } from 'vitest';
import { kategoriBawaan } from '../src/inti/bawaan';
import { KAMUS, KATA_UMUM } from '../src/inti/kamus';
import { tebakKategori } from '../src/inti/kalimat';
import { type Arah, type Data, type Kategori, dataKosong } from '../src/inti/tipe';

/** Buku dengan catatan uang keluar berbentuk [catatan, kode kategori]. */
function buku(catatan: [string, string][] = [], tambahan: string[] = []): Data {
  const d = dataKosong();
  d.kategori = kategoriBawaan(1);
  for (const nama of tambahan) d.kategori.push({ ...(d.kategori[0] as Kategori), id: `kat-${nama}`, kode: undefined, nama, urutan: d.kategori.length });
  d.transaksi = catatan.map(([isi, kode], i) => ({ id: `t${i}`, tanggal: '2027-01-01', jumlah: 1, dari: { akun: 'a' }, ke: { kategori: `kat-${kode}` }, catatan: isi, dibuat: i, diubah: i }));
  return d;
}
/** Kode kategori, diberi tanda tanya kalau aplikasinya sendiri ragu. */
const tebak = (catatan: string, d = buku(), arah: Arah = 'keluar') => {
  const t = tebakKategori(catatan, arah, d);
  return `${t.id?.replace('kat-', '')}${t.yakin ? '' : '?'}`;
};

describe('isi kamus', () => {
  const kode = new Set(kategoriBawaan(1).map((k) => `${k.arah}/${k.kode}`));
  for (const arah of ['keluar', 'masuk'] as const) {
    const semua = Object.values(KAMUS[arah]).flat();
    it(`${arah}: tiap kata hanya ada di satu kategori`, () => expect(semua.filter((k, i) => semua.indexOf(k) !== i)).toEqual([]));
    it(`${arah}: tertulis seperti yang dibaca dari catatan`, () => expect(semua.filter((k) => !/^[\p{Ll}\p{N}]{2,}( [\p{Ll}\p{N}]{2,})*$/u.test(k))).toEqual([]));
    it(`${arah}: kategorinya memang ada`, () => expect(Object.keys(KAMUS[arah]).filter((k) => !kode.has(`${arah}/${k}`))).toEqual([]));
  }
  it('kata umum diambil dari kamus', () => expect([...KATA_UMUM].filter((k) => !Object.values(KAMUS.keluar).flat().includes(k))).toEqual([]));
});

describe('tebakan kategori', () => {
  const keluar: [string, string][] = [
    ['Americano', 'jajan'], ['Mixue', 'jajan'], ['Thai tea', 'jajan'], ['Gacoan', 'makan'], ['Panadol', 'kesehatan'], ['Hoodie', 'belanja'], ['CGV', 'hiburan'], ['Tambal ban', 'transport'], ['Flashdisk', 'kuliah'], ['Google One', 'internet'],
    // Kata yang artinya berubah karena kata di sebelahnya.
    ['Paket nasi padang', 'makan'], ['Paket data', 'internet'], ['Sewa motor', 'transport'], ['Sewa kos', 'tinggal'], ['Pulsa listrik', 'tinggal'], ['Minum obat', 'kesehatan'], ['Air Asia', 'transport'], ['2 gelas kopi', 'jajan'], ['Buku 2 buah', 'kuliah'], ['Bunga mawar', 'belanja'], ['Bunga pinjaman', 'biaya'], ['Biaya parkir', 'transport'], ['Biaya admin Shopee', 'biaya'], ['Aqua galon', 'tinggal'], ['Pendaftaran lomba', 'kuliah'], ['Warung', 'makan'], ['Sabun di warung', 'belanja'],
    ['Sedekah', 'lain-keluar?'], ['Kado Budi', 'lain-keluar?'],
  ];
  for (const [catatan, hasil] of keluar) it(catatan, () => expect(tebak(catatan)).toBe(hasil));
  it('uang masuk punya kamus sendiri', () => {
    expect(tebak('Dari nenek', buku(), 'masuk')).toBe('saku');
    expect(tebak('Ngajar les', buku(), 'masuk')).toBe('gaji');
    expect(tebak('Bunga SeaBank', buku(), 'masuk')).toBe('bunga');
    expect(tebak('Uang kembalian', buku(), 'masuk')).toBe('lain-masuk?');
  });
  it('kategori yang diarsipkan dilewati', () => {
    const d = buku();
    d.kategori.find((k) => k.kode === 'jajan')!.arsip = true;
    expect(tebak('Americano', d)).toBe('lain-keluar?');
  });
});

describe('belajar dari catatan lama', () => {
  it('catatan di Lainnya tidak mengunci kata yang dikenal kamus', () => {
    expect(tebak('Americano', buku([['Americano', 'lain-keluar'], ['Americano', 'lain-keluar']]))).toBe('jajan');
  });
  it('sekali dibetulkan langsung diingat, walau pernah masuk Lainnya', () => {
    expect(tebak('Zumbara', buku([['Zumbara', 'lain-keluar'], ['Zumbara', 'lain-keluar'], ['Zumbara', 'hiburan']]))).toBe('hiburan');
    expect(tebak('Zumbara', buku([['Zumbara', 'lain-keluar']]))).toBe('lain-keluar');
  });
  it('pilihan sendiri menang dari kamus', () => expect(tebak('Americano', buku([['Americano', 'makan']]))).toBe('makan'));
  it('kata umum seperti "bayar" dan "siang" bukan petunjuk', () => {
    expect(tebak('Bayar ukt', buku([['Bayar kos', 'tinggal']]))).toBe('kuliah');
    expect(tebak('Kopi siang', buku([['Makan siang', 'makan']]))).toBe('jajan');
  });
  it('catatan yang cuma mirip sebagian kalah dari kamus, tapi dipakai kalau kamus tidak tahu', () => {
    expect(tebak('Print kampus', buku([['Parkir kampus', 'transport']]))).toBe('kuliah');
    expect(tebak('Tiket masuk', buku([['Tiket konser', 'hiburan']]))).toBe('hiburan');
    expect(tebak('Zumbara merah', buku([['Zumbara biru', 'hiburan']]))).toBe('hiburan');
  });
  it('kategori buatan sendiri menang dari kamus', () => {
    expect(tebak('Skincare', buku([], ['Skincare']))).toBe('Skincare');
    expect(tebak('Makanan kucing', buku([], ['Makan kucing']))).toBe('Makan kucing');
    expect(tebak('Makan siang', buku([], ['Makan kucing']))).toBe('makan');
  });
});
