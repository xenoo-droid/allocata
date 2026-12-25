import { describe, expect, it } from 'vitest';
import { kategoriBawaan } from '../src/inti/bawaan';
import { bacaCadangan, buatCadangan, hariTanpaCadangan } from '../src/inti/cadangan';
import { selisihPeriksa, susunBuku } from '../src/inti/buku';
import { perbaiki } from '../src/inti/perbaikan';
import { fileKalender, tautanKalender } from '../src/inti/pengingat';
import { type Data, dataKosong } from '../src/inti/tipe';

const isi = (): Data => ({
  ...dataKosong(),
  kategori: kategoriBawaan(1),
  akun: [{ id: 'a', nama: 'Dompet', jenis: 'tunai', emoji: '', saldoAwal: 1000, tanggalAwal: '2026-12-24', urutan: 0, arsip: false, dibuat: 1, diubah: 1 }],
  transaksi: [{ id: 't', tanggal: '2026-12-24', jumlah: 500, dari: { akun: 'a' }, ke: { kategori: 'kat-makan' }, catatan: 'Nasi', dibuat: 2, diubah: 2 }],
});

describe('cadangan', () => {
  it('kembali utuh', () => expect(bacaCadangan(buatCadangan(isi(), 9))).toEqual({ aplikasi: 'allocata', versi: 2, dibuat: 9, data: isi() }));
  it('cadangan versi 1 tetap bisa dipulihkan', () => {
    const { akun, kategori, transaksi, cocok, favorit } = isi();
    expect(bacaCadangan(JSON.stringify({ aplikasi: 'allocata', versi: 1, dibuat: 9, data: { akun, kategori, transaksi, cocok, favorit } })).data).toEqual(isi());
    expect(() => bacaCadangan(JSON.stringify({ aplikasi: 'allocata', versi: 3, dibuat: 9, data: isi() }))).toThrow(/lebih baru/);
    expect(() => bacaCadangan(JSON.stringify({ aplikasi: 'allocata', versi: 2, dibuat: 9, data: { akun, kategori, transaksi, cocok, favorit } }))).toThrow(/tidak lengkap/);
  });
  it('mengingatkan setelah seminggu, kecuali tidak ada yang berubah', () => {
    const hari = 86_400_000;
    expect(hariTanpaCadangan(isi(), undefined, 6 * hari)).toBe(5);
    expect(hariTanpaCadangan(isi(), 1 * hari, 9 * hari)).toBe(0);
    const d = isi();
    d.transaksi[0].diubah = 2 * hari;
    expect(hariTanpaCadangan(d, 1 * hari, 9 * hari)).toBe(8);
    expect(hariTanpaCadangan(dataKosong(), undefined, 9 * hari)).toBe(0);
  });
  it('menolak file lain dan file rusak', () => {
    expect(() => bacaCadangan('halo')).toThrow(/bukan cadangan/);
    expect(() => bacaCadangan('{"profiles":[]}')).toThrow(/bukan cadangan/);
    expect(() => bacaCadangan('null')).toThrow(/bukan cadangan/);
    const d = isi();
    d.transaksi[0].jumlah = -5;
    expect(() => bacaCadangan(buatCadangan(d, 1))).toThrow(/rusak di bagian transaksi, nomor 1/);
    const y = isi();
    y.transaksi[0].dari = { akun: 'hilang' };
    expect(() => bacaCadangan(buatCadangan(y, 1))).toThrow(/tidak ada di dalamnya/);
  });
  it('membetulkan catatan tanpa kategori dari versi 0.1.0, saldonya tetap', () => {
    const d = isi();
    d.transaksi = [
      { ...d.transaksi[0], id: 'keluar', ke: { kategori: '' } },
      { ...d.transaksi[0], id: 'masuk', dari: { kategori: '' }, ke: { akun: 'a' } },
      { ...d.transaksi[0], id: 'transfer', ke: { akun: '' } },
      { ...d.transaksi[0], id: 'benar' },
    ];
    const p = perbaiki(d, () => 99);
    expect(p.transaksi.map((t) => [t.id, t.dari, t.ke, t.diubah])).toEqual([
      ['keluar', { akun: 'a' }, { kategori: 'kat-lain-keluar' }, 99],
      ['masuk', { kategori: 'kat-lain-masuk' }, { akun: 'a' }, 99],
      ['transfer', { akun: 'a' }, { kategori: 'kat-lain-keluar' }, 99],
    ]);
    expect(susunBuku(p.data).saldo).toEqual(susunBuku(d).saldo);
    expect(selisihPeriksa(p.data, susunBuku(p.data))).toBe(0);
    expect(perbaiki(p.data, () => 100).transaksi).toEqual([]);
    expect(bacaCadangan(buatCadangan(d, 1)).data.transaksi).toHaveLength(4);
  });
});

describe('pengingat', () => {
  it('membuat acara harian', () => {
    const u = new URL(tautanKalender('2026-12-24', '21:00', 'https://contoh.id/', 'Asia/Jakarta'));
    expect(u.searchParams.get('dates')).toBe('20261224T210000/20261224T211500');
    expect(u.searchParams.get('recur')).toBe('RRULE:FREQ=DAILY');
    expect(fileKalender('2026-12-24', '23:50', 'x')).toContain('DTEND:20261224T235900');
  });
});
