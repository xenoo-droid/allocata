import { KODE_LAIN } from '../inti/bawaan';
import type { Setoran } from '../inti/budget';
import { cocokSesudah, ringkas, susunBuku } from '../inti/buku';
import { type Rentang, awalPola, dalam, labelPeriode, periodeDi } from '../inti/periode';
import { rp } from '../inti/rupiah';
import { majukan } from '../inti/tagihan';
import { hariIni, tanggalKalimat } from '../inti/tanggal';
import { type Akun, type Anggaran, type Favorit, type Tagihan, type Transaksi, type Ujung, type Ulang, idAkun, jenisCatatan } from '../inti/tipe';
import type { Operasi } from '../simpan/gudang';
import { rekamanBaru, toko, waktuBaru } from '../simpan/toko';
import { kabarkan, kabarkanGagal } from './kabar';
import { akunDari, namaAkun, namaUjung } from './kait';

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
    if (t.tanggal < a.tanggalAwal) return `${inti} Saldo ${namaAkun(a)} tetap, karena saldo awalnya diisi ${tanggalKalimat(a.tanggalAwal)}.`;
    const c = cocokSesudah(t, a.id, toko.data);
    if (c) return `${inti} Saldo ${namaAkun(a)} tetap, karena sudah dicocokkan ${tanggalKalimat(c.tanggal)}.`;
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

export function simpanRekaman(op: Operasi | Operasi[], pesan: string): Promise<boolean> {
  return kerjakan([op].flat(), pesan);
}

export function cocokkanSaldo(akun: Akun, saldo: number, tanggal: string): Promise<boolean> {
  const c = { ...rekamanBaru(), akunId: akun.id, tanggal, saldo };
  const buku = susunBuku({ ...toko.data, cocok: [...toko.data.cocok, c] });
  const selisih = buku.baris.find((b) => b.id === c.id)?.jumlah ?? 0;
  return kerjakan([{ koleksi: 'cocok', simpan: c }], selisih ? `Saldo ${namaAkun(akun)} dicocokkan. ${rp(selisih)} masuk Tidak tercatat.` : `Saldo ${namaAkun(akun)} sudah cocok.`);
}

/** Akun yang pernah dipakai tidak bisa dihapus, hanya diarsipkan, supaya riwayatnya tetap utuh. */
export const akunTerpakai = (id: string) =>
  [...toko.data.transaksi, ...toko.data.favorit, ...toko.data.tagihan].some((t) => idAkun(t.dari) === id || idAkun(t.ke) === id) || toko.data.cocok.some((c) => c.akunId === id) || toko.data.akun.some((a) => a.induk === id);

/** Rekaman yang id-nya ditentukan isinya, supaya dua perangkat yang melakukan hal yang sama tidak menghasilkan dua rekaman. */
const rekamanTetap = (id: string, lama: { dibuat: number } | undefined) => ({ ...rekamanBaru(id), ...(lama && { dibuat: lama.dibuat }) });

/** `khusus` hanya berlaku di periode itu. Tanpa `khusus`, jatahnya terbawa ke periode berikutnya. */
export function simpanJatah(kategoriId: string, r: Rentang, jumlah: number, khusus: boolean): Promise<boolean> {
  const id = `${kategoriId}:${r.mulai}${khusus ? ':khusus' : ''}`;
  const punya = toko.data.anggaran.filter((a) => a.kategoriId === kategoriId && dalam(a.mulai, r));
  const simpan: Anggaran = { ...rekamanTetap(id, punya.find((a) => a.id === id)), kategoriId, mulai: r.mulai, jumlah, ...(khusus && { khusus }) };
  const usang = punya.filter((a) => a.id !== id && (a.khusus || !khusus));
  const nama = toko.data.kategori.find((k) => k.id === kategoriId)?.nama ?? '';
  return kerjakan([{ koleksi: 'anggaran', simpan }, ...usang.map((a): Operasi => ({ koleksi: 'anggaran', hapus: a.id }))], jumlah ? `Jatah ${nama} ${rp(jumlah)}${khusus ? ' untuk periode ini saja' : ''}.` : `Jatah ${nama} dihapus.`);
}

/** Pola yang belum sempat menyelesaikan satu periode pun dibuang, supaya coba-coba tidak meninggalkan periode pendek. */
export function simpanPola(pola: Ulang, sejak: string): Promise<boolean> {
  const kini = hariIni();
  const mulai = awalPola(pola, kini, sejak);
  const berjalan = periodeDi(kini, toko.data.periode);
  const buang = toko.data.periode.filter((p) => p.mulai >= mulai || p.mulai >= berjalan.mulai);
  const id = `periode:${mulai}`;
  return kerjakan([...buang.filter((p) => p.id !== id).map((p): Operasi => ({ koleksi: 'periode', hapus: p.id })), { koleksi: 'periode', simpan: { ...rekamanTetap(id, buang.find((p) => p.id === id)), mulai, pola } }], 'Periode diganti.');
}

export const kategoriBiaya = (): string | undefined => {
  const keluar = toko.data.kategori.filter((k) => k.arah === 'keluar');
  return (keluar.find((k) => k.kode === 'biaya') ?? keluar.find((k) => k.kode === KODE_LAIN.keluar) ?? keluar[0])?.id;
};

export function bayarTagihan(t: Tagihan, isi: { tanggal: string; jumlah: number; bunga: number; dari: Ujung }): Promise<boolean> {
  const id = `${t.id}:${t.berikutnya}`;
  const dasar = { tanggal: isi.tanggal, dari: isi.dari };
  const biaya = kategoriBiaya();
  const ops: Operasi[] = [{ koleksi: 'transaksi', simpan: { ...rekamanBaru(id), ...dasar, jumlah: isi.jumlah, ke: t.ke, catatan: t.nama } }];
  if (isi.bunga && biaya) ops.push({ koleksi: 'transaksi', simpan: { ...rekamanBaru(`${id}:bunga`), ...dasar, jumlah: isi.bunga, ke: { kategori: biaya }, catatan: `Bunga ${t.nama}` } });
  const baru = majukan(t, true);
  ops.push({ koleksi: 'tagihan', simpan: { ...baru, diubah: waktuBaru() } });
  return kerjakan(ops, `${t.nama} ${rp(isi.jumlah + isi.bunga)} tercatat.${baru.arsip ? ' Ini pembayaran terakhirnya.' : ''}`);
}

export const lewatiTagihan = (t: Tagihan) => kerjakan([{ koleksi: 'tagihan', simpan: { ...majukan(t, false), diubah: waktuBaru() } }], `${t.nama} dilewati. Berikutnya ${tanggalKalimat(majukan(t, false).berikutnya)}.`);

const tutupPeriode = (s: Setoran, setor: number): Operasi => {
  const r = ringkas(toko.buku.baris.filter((b) => dalam(b.tanggal, s.rentang)));
  return { koleksi: 'tutup', simpan: { ...rekamanBaru(`tutup:${s.rentang.mulai}`), ...s.rentang, setor, ...r } };
};

export function setorSisa(s: Setoran, jumlah: number, dari: string, darurat: string | undefined): Promise<boolean> {
  const ops: Operasi[] = [];
  let ke = darurat;
  if (!ke) {
    const akun: Akun = { ...rekamanBaru(), nama: 'Dana Darurat', jenis: 'darurat', emoji: '🛟', saldoAwal: 0, tanggalAwal: hariIni(), urutan: Math.max(0, ...toko.data.akun.map((a) => a.urutan)) + 1, arsip: false };
    ops.push({ koleksi: 'akun', simpan: akun });
    ke = akun.id;
  }
  ops.push({ koleksi: 'transaksi', simpan: { ...rekamanBaru(`setor:${s.rentang.mulai}`), tanggal: hariIni(), jumlah, dari: { akun: dari }, ke: { akun: ke }, catatan: `Sisa budget ${labelPeriode(s.rentang)}` } }, tutupPeriode(s, jumlah));
  return kerjakan(ops, `${rp(jumlah)} disetor ke Dana Darurat.`);
}

export const lewatiSetoran = (s: Setoran) => kerjakan([tutupPeriode(s, 0)], `Sisa budget ${labelPeriode(s.rentang)} dibiarkan.`);
