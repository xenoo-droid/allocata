import { describe, expect, it } from 'vitest';
import { kategoriBawaan } from '../src/inti/bawaan';
import { bacaCadangan, buatCadangan } from '../src/inti/cadangan';
import { fileKalender, tautanKalender } from '../src/inti/pengingat';
import { type Data, dataKosong } from '../src/inti/tipe';

const isi = (): Data => ({
  ...dataKosong(),
  kategori: kategoriBawaan(1),
  akun: [{ id: 'a', nama: 'Dompet', jenis: 'tunai', emoji: '', saldoAwal: 1000, tanggalAwal: '2026-12-24', urutan: 0, arsip: false, dibuat: 1, diubah: 1 }],
  transaksi: [{ id: 't', tanggal: '2026-12-24', jumlah: 500, dari: { akun: 'a' }, ke: { kategori: 'kat-makan' }, catatan: 'Nasi', dibuat: 2, diubah: 2 }],
});

describe('cadangan', () => {
  it('kembali utuh', () => expect(bacaCadangan(buatCadangan(isi(), 9))).toEqual({ aplikasi: 'allocata', versi: 1, dibuat: 9, data: isi() }));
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
});

describe('pengingat', () => {
  it('membuat acara harian', () => {
    const u = new URL(tautanKalender('2026-12-24', '21:00', 'https://contoh.id/', 'Asia/Jakarta'));
    expect(u.searchParams.get('dates')).toBe('20261224T210000/20261224T211500');
    expect(u.searchParams.get('recur')).toBe('RRULE:FREQ=DAILY');
    expect(fileKalender('2026-12-24', '23:50', 'x')).toContain('DTEND:20261224T235900');
  });
});
