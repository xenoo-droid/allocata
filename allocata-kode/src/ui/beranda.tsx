import { ChevronRight, Plus } from 'lucide-preact';
import { useRef } from 'preact/hooks';
import { kekayaan } from '../inti/buku';
import { bungaHarian } from '../inti/bunga';
import { JENIS_AKUN } from '../inti/bawaan';
import { susunAkun } from '../inti/kantong';
import { angka } from '../inti/rupiah';
import { geser, tanggalKalimat } from '../inti/tanggal';
import { type Akun, type Favorit as TipeFavorit, idKategori } from '../inti/tipe';
import { catat } from './aksi';
import { Draf } from './draf';
import { BarisCatatan } from './baris';
import { akunAktif, favoritAktif, infoKategori, namaAkun, useHariIni, useToko } from './kait';
import { KalimatCepat } from './kalimat-cepat';
import { Kosong, Nominal } from './komponen';
import { nav } from './nav';
import { IngatCadangan, Ringkasan } from './ringkasan';

export function Beranda() {
  const { data, buku } = useToko();
  const kini = useHariIni();
  const k = kekayaan(data, buku);
  const terbaru = buku.baris.filter((b) => b.tanggal <= kini && !bungaHarian(b.id)).slice(0, 6);
  const akhir = data.transaksi.reduce((m, t) => (t.tanggal > m && t.tanggal <= kini && !bungaHarian(t.id) ? t.tanggal : m), '');
  const bolong = akhir && akhir < geser(kini, -1);
  return (
    <div class="beranda">
      <section class="total" aria-label="Total uang">
        <p>Total uang</p>
        <h1>
          <Nominal n={k.uang} />
        </h1>
        <small>Tunai, bank, e-wallet, dan dana darurat</small>
        {(k.investasi !== 0 || k.utang !== 0) && (
          <dl>
            {k.investasi !== 0 && <Angka nama="Investasi" n={k.investasi} />}
            {k.utang !== 0 && <Angka nama="Utang" n={k.utang} />}
            <Angka nama="Kekayaan bersih" n={k.bersih} />
          </dl>
        )}
      </section>
      <DaftarAkun />
      <Draf />
      <KalimatCepat />
      <Favorit />
      <IngatCadangan />
      <Ringkasan />
      <section class="kartu terbaru">
        <header class="kartu-kepala">
          <h2>Terbaru</h2>
          {terbaru.length > 0 && (
            <button type="button" class="tautan" onClick={() => nav.ke('catatan')}>
              Semua catatan <ChevronRight size={15} />
            </button>
          )}
        </header>
        {bolong && <p class="ingat">Catatan terakhirmu {tanggalKalimat(akhir, kini)}. Ada yang terlewat?</p>}
        {terbaru.length ? terbaru.map((b) => <BarisCatatan key={b.id} b={b} />) : <Kosong emoji="📖">Belum ada catatan. Coba tulis satu kalimat di atas.</Kosong>}
      </section>
    </div>
  );
}

const Angka = ({ nama, n }: { nama: string; n: number }) => (
  <div>
    <dt>{nama}</dt>
    <dd>
      <Nominal n={n} />
    </dd>
  </div>
);

const pendek = (n: number) => (n >= 1_000_000 && n % 100_000 === 0 ? `${String(n / 1_000_000).replace('.', ',')}jt` : n % 1000 === 0 ? `${angka(n / 1000)}rb` : angka(n));

function Favorit() {
  const kini = useHariIni();
  const daftar = favoritAktif();
  // Ketukan kedua di favorit yang sama dalam sekejap hampir pasti tidak sengaja.
  const terakhir = useRef({ id: '', waktu: 0 });
  const ketuk = (f: TipeFavorit) => {
    const waktu = Date.now();
    if (terakhir.current.id === f.id && waktu - terakhir.current.waktu < 800) return;
    terakhir.current = { id: f.id, waktu };
    void catat({ tanggal: kini, jumlah: f.jumlah, dari: f.dari, ke: f.ke, catatan: f.nama });
  };
  return (
    <section class="favorit" aria-label="Favorit">
      <header class="kartu-kepala">
        <h2>Favorit</h2>
        {daftar.length > 0 && (
          <button type="button" class="tautan" onClick={() => nav.ke('atur')}>
            Atur
          </button>
        )}
      </header>
      <div class="favorit-isi">
        {daftar.map((f) => (
          <button key={f.id} type="button" class="keping-favorit" onClick={() => ketuk(f)}>
            <span aria-hidden="true">{'kategori' in f.ke || 'kategori' in f.dari ? infoKategori(idKategori(f.ke) ?? idKategori(f.dari)).emoji : '🔁'}</span>
            {f.nama} <b>{pendek(f.jumlah)}</b>
          </button>
        ))}
        <button type="button" class="keping-favorit baru" onClick={() => nav.buka({ jenis: 'favorit' })}>
          <Plus size={15} /> {daftar.length ? 'Baru' : 'Tambah favorit'}
        </button>
      </div>
      {daftar.length === 0 && <p class="petunjuk">Transaksi yang sering berulang tercatat dengan sekali ketuk.</p>}
    </section>
  );
}

/** `ket` menggantikan judul kelompok di HP, karena di sana akun tampil sebagai petak tanpa judul. */
const KELOMPOK: { nama: string; ket?: string; jenis: Akun['jenis'][] }[] = [
  { nama: 'Uang harian', jenis: ['tunai', 'bank', 'ewallet'] },
  { nama: 'Dana darurat', jenis: ['darurat'] },
  { nama: 'Investasi, sebesar modal', ket: 'modal', jenis: ['investasi'] },
  { nama: 'Utang', ket: 'utang', jenis: ['utang'] },
];

function DaftarAkun() {
  const { buku } = useToko();
  const susunan = susunAkun(akunAktif());
  const petak = susunan.filter((x) => !x.kantong.length).length;
  const saldo = (a: Akun) => buku.saldo.get(a.id) ?? 0;
  const baris = (a: Akun, s: number, { nama = a.nama, ket, buka = 'akun' }: { nama?: string; ket?: string; buka?: 'akun' | 'kantong' } = {}) => (
    <button key={`${buka}-${a.id}`} type="button" class="baris" onClick={() => nav.buka({ jenis: buka, id: a.id })}>
      <span class="bulat" aria-hidden="true">
        {a.emoji || JENIS_AKUN[a.jenis].emoji}
      </span>
      <span class="baris-isi">
        <strong>
          {nama}
          {ket && <small> {ket}</small>}
        </strong>
      </span>
      <span class={`baris-nominal ${a.jenis !== 'utang' && s < 0 ? 'minus' : ''}`}>
        <Nominal n={a.jenis === 'utang' ? -s : s} />
      </span>
    </button>
  );
  return (
    <section class="kartu akun" aria-label="Akun">
      <header class="kartu-kepala">
        <h2>Akun</h2>
        <button type="button" class="tautan" onClick={() => nav.buka({ jenis: 'akun-ubah' })}>
          <Plus size={15} /> Akun
        </button>
      </header>
      {KELOMPOK.map((g) => {
        const isi = susunan.filter((x) => g.jenis.includes(x.akun.jenis));
        if (!isi.length) return null;
        return (
          <div key={g.nama} class="kelompok">
            <h3>{g.nama}</h3>
            {isi.map(({ akun: a, kantong }) =>
              kantong.length ? (
                <div key={a.id} class="rekening" role="group" aria-label={`${a.nama} dan kantongnya`}>
                  {baris(a, [a, ...kantong].reduce((n, x) => n + saldo(x), 0), { buka: 'kantong' })}
                  <div class="daftar-kantong">
                    {baris({ ...a, emoji: '⭐' }, saldo(a), { nama: 'Kantong Utama' })}
                    {kantong.map((k) => baris(k, saldo(k)))}
                  </div>
                </div>
              ) : (
                baris(a, saldo(a), { nama: namaAkun(a), ket: g.ket })
              ),
            )}
          </div>
        );
      })}
      <button type="button" class={petak % 2 ? 'petak-baru' : 'petak-baru tipis'} onClick={() => nav.buka({ jenis: 'akun-ubah' })}>
        <Plus size={15} /> Akun
      </button>
    </section>
  );
}
