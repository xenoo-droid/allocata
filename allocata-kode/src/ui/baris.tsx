import { ArrowRightLeft } from 'lucide-preact';
import type { Baris } from '../inti/buku';
import { idAkun, idKategori, jenisCatatan } from '../inti/tipe';
import { akunDari, infoKategori, namaAkun } from './kait';
import { Nominal } from './komponen';
import { nav } from './nav';

/** `akun` diisi kalau baris dilihat dari sisi satu akun, supaya transfer kelihatan masuk atau keluar. */
export function BarisCatatan({ b, akun }: { b: Baris; akun?: string }) {
  const jenis = jenisCatatan(b);
  const kat = infoKategori(idKategori(jenis === 'masuk' ? b.dari : b.ke));
  const [asal, tujuan] = [akunDari(idAkun(b.dari)), akunDari(idAkun(b.ke))].map((a) => a && namaAkun(a));
  const jenisTujuan = akunDari(idAkun(b.ke))?.jenis;
  const rekening = (id: string | undefined) => akunDari(id)?.induk ?? id;
  const namaKantong = (id: string | undefined) => (akunDari(id)?.induk ? akunDari(id)!.nama : 'Kantong Utama');
  const antarKantong = jenis === 'transfer' && rekening(idAkun(b.dari)) === rekening(idAkun(b.ke));
  const transfer = jenisTujuan === 'utang' ? `Bayar ${tujuan}` : jenisTujuan === 'darurat' || jenisTujuan === 'investasi' ? `Setor ${tujuan}` : antarKantong ? 'Pindah kantong' : 'Transfer';
  const judul = b.catatan || (jenis === 'transfer' ? transfer : kat.nama);
  const sub = antarKantong ? `${namaKantong(idAkun(b.dari))} ke ${namaKantong(idAkun(b.ke))}` : jenis === 'transfer' ? `${asal} ke ${tujuan}` : [judul === kat.nama ? null : kat.nama, asal ?? tujuan].filter(Boolean).join(' · ');
  const arah = jenis === 'transfer' && akun ? (idAkun(b.ke) === akun ? 'masuk' : 'keluar') : jenis;
  return (
    <button type="button" class="baris" onClick={() => nav.buka(b.cocok ? { jenis: 'cocok', id: b.cocok.id } : { jenis: 'catat', id: b.id })}>
      <span class="bulat" style={{ '--warna': jenis === 'transfer' ? '#9f96b5' : kat.warna }} aria-hidden="true">
        {jenis === 'transfer' ? <ArrowRightLeft size={17} /> : kat.emoji}
      </span>
      <span class="baris-isi">
        <strong>{judul}</strong>
        <small>{b.cocok ? `Saldo ${asal ?? tujuan} dicocokkan` : sub}</small>
      </span>
      <span class={`baris-nominal ${arah}`}>
        <Nominal n={b.jumlah} tanda={arah === 'masuk' ? '+' : arah === 'keluar' ? '−' : ''} />
      </span>
    </button>
  );
}
