import { cocokSesudah, susunBuku } from '../inti/buku';
import { rp } from '../inti/rupiah';
import { labelTanggal } from '../inti/tanggal';
import { type Akun, type Favorit, type Transaksi, idAkun, jenisCatatan } from '../inti/tipe';
import type { Operasi } from '../simpan/gudang';
import { rekamanBaru, toko, waktuBaru } from '../simpan/toko';
import { kabarkan, kabarkanGagal } from './kabar';
import { akunDari, namaUjung } from './kait';

type IsiTransaksi = Pick<Transaksi, 'tanggal' | 'jumlah' | 'dari' | 'ke' | 'catatan'>;

/** Menjalankan perubahan, memberi kabar, dan menyediakan tombol Urungkan. Kalau ternyata gagal ditulis, kabarnya menyusul. */
async function kerjakan(ops: Operasi[], pesan: string): Promise<boolean> {
  try {
    const { tersimpan, urungkan } = toko.jalankan(ops);
    kabarkan(pesan, urungkan);
    tersimpan.catch(kabarkanGagal);
    return true;
  } catch (e) {
    kabarkanGagal(e);
    return false;
  }
}

function pesanCatat(t: Transaksi): string {
  const nama = t.catatan || (jenisCatatan(t) === 'masuk' ? namaUjung(t.dari) : namaUjung(t.ke));
  const jenis = jenisCatatan(t);
  const inti = jenis === 'transfer' ? `${rp(t.jumlah)} dipindah dari ${namaUjung(t.dari)} ke ${namaUjung(t.ke)}.` : `${nama} ${rp(t.jumlah)} tercatat.`;
  // Catatan susulan sebelum saldo dicocokkan tidak mengubah saldo. Tanpa penjelasan ini kelihatannya seperti rusak.
  for (const id of [idAkun(t.dari), idAkun(t.ke)]) {
    const a = akunDari(id);
    if (!a) continue;
    if (t.tanggal < a.tanggalAwal) return `${inti} Saldo ${a.nama} tetap, karena saldo awalnya diisi ${labelTanggal(a.tanggalAwal).toLowerCase()}.`;
    const c = cocokSesudah(t, a.id, toko.data);
    if (c) return `${inti} Saldo ${a.nama} tetap, karena sudah dicocokkan ${labelTanggal(c.tanggal).toLowerCase()}.`;
  }
  return inti;
}

export function catat(isi: IsiTransaksi, tambahan: Operasi[] = []): Promise<boolean> {
  const t: Transaksi = { ...rekamanBaru(), ...isi, catatan: isi.catatan.trim() };
  return kerjakan([{ koleksi: 'transaksi', simpan: t }, ...tambahan], pesanCatat(t));
}

export function ubahTransaksi(lama: Transaksi, isi: IsiTransaksi, tambahan: Operasi[] = []): Promise<boolean> {
  return kerjakan([{ koleksi: 'transaksi', simpan: { ...lama, ...isi, catatan: isi.catatan.trim(), diubah: waktuBaru() } }, ...tambahan], 'Perubahan disimpan.');
}

export const hapusTransaksi = (t: Transaksi) => kerjakan([{ koleksi: 'transaksi', hapus: t.id }], 'Catatan dihapus.');

export const operasiFavorit = (isi: Pick<Favorit, 'nama' | 'jumlah' | 'dari' | 'ke'>): Operasi => ({
  koleksi: 'favorit',
  simpan: { ...rekamanBaru(), ...isi, urutan: Math.max(0, ...toko.data.favorit.map((f) => f.urutan)) + 1 },
});

export function simpanRekaman(op: Operasi, pesan: string): Promise<boolean> {
  return kerjakan([op], pesan);
}

export function cocokkanSaldo(akun: Akun, saldo: number, tanggal: string): Promise<boolean> {
  const c = { ...rekamanBaru(), akunId: akun.id, tanggal, saldo };
  const buku = susunBuku({ ...toko.data, cocok: [...toko.data.cocok, c] });
  const selisih = buku.baris.find((b) => b.id === c.id)?.jumlah ?? 0;
  return kerjakan([{ koleksi: 'cocok', simpan: c }], selisih ? `Saldo ${akun.nama} dicocokkan. ${rp(selisih)} masuk Tidak tercatat.` : `Saldo ${akun.nama} sudah cocok.`);
}

/** Akun yang pernah dipakai tidak bisa dihapus, hanya diarsipkan, supaya riwayatnya tetap utuh. */
export const akunTerpakai = (id: string) =>
  [...toko.data.transaksi, ...toko.data.favorit].some((t) => idAkun(t.dari) === id || idAkun(t.ke) === id) || toko.data.cocok.some((c) => c.akunId === id);
