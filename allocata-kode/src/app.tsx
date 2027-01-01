import { BookOpen, ChartPie, Eye, EyeOff, House, Plus, Settings, Target } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { Atur } from './ui/atur';
import { Beranda } from './ui/beranda';
import { Budget } from './ui/budget';
import { Catatan } from './ui/catatan';
import { TempatKabar } from './ui/kabar';
import { useToko } from './ui/kait';
import { Tersembunyi } from './ui/komponen';
import { LembarAkun, LembarAkunUbah, LembarCocok, LembarCocokkan, LembarKantong } from './ui/lembar-akun';
import { Laporan } from './ui/laporan';
import { LembarJatah, LembarPeriode, LembarSetoran } from './ui/lembar-budget';
import { LembarBunga } from './ui/lembar-bunga';
import { LembarCatat, LembarFavorit } from './ui/lembar-catat';
import { LembarKategori } from './ui/lembar-kategori';
import { LembarTabelBudget } from './ui/lembar-tabel';
import { LembarTarget } from './ui/target';
import { LembarSinkron } from './ui/lembar-sinkron';
import { LembarBayar, LembarCicilan, LembarTagihan } from './ui/lembar-tagihan';
import { Logo } from './ui/logo';
import { Mulai } from './ui/mulai';
import { type Lembar, nav, useNav } from './ui/nav';

export function App() {
  const { siap, terhalang, tetap, data } = useToko();
  const { layar, lembar, akun, kategori } = useNav();
  const [sembunyi, setSembunyi] = useState(true);
  if (!siap) return terhalang ? <p class="terhalang">Allocata baru saja diperbarui, tapi masih terbuka di tab lain. Tutup tab itu, nanti halaman ini lanjut sendiri.</p> : null;
  if (!data.akun.length) {
    return (
      <>
        <Mulai />
        {lembar?.jenis === 'sinkron' ? <LembarSinkron kode={lembar.kode} /> : <TempatKabar />}
      </>
    );
  }
  const Tab = ({ ke, nama, ikon: Ikon }: { ke: typeof layar; nama: string; ikon: typeof House }) => (
    <button type="button" aria-current={layar === ke ? 'page' : undefined} onClick={() => nav.ke(ke)}>
      <Ikon size={21} />
      <span>{nama}</span>
    </button>
  );
  const isi = () => {
    switch (layar) {
      case 'beranda':
        return <Beranda />;
      case 'catatan':
        return <Catatan key={`${akun}/${kategori}`} akunAwal={akun} kategoriAwal={kategori} />;
      case 'budget':
        return <Budget />;
      case 'laporan':
        return <Laporan />;
      case 'atur':
        return <Atur />;
    }
  };
  return (
    <Tersembunyi.Provider value={sembunyi}>
      <div class="kerangka">
        <header class="atas">
          <Logo />
          <button type="button" class="ikon" aria-pressed={!sembunyi} aria-label={sembunyi ? 'Tampilkan nominal' : 'Sembunyikan nominal'} onClick={() => setSembunyi(!sembunyi)}>
            {sembunyi ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
          <button type="button" class="ikon hanya-hp" aria-label="Atur" aria-current={layar === 'atur' ? 'page' : undefined} onClick={() => nav.ke('atur')}>
            <Settings size={20} />
          </button>
        </header>
        <nav class="navigasi" aria-label="Utama">
          <Tab ke="beranda" nama="Beranda" ikon={House} />
          <button type="button" class="catat" onClick={() => nav.buka({ jenis: 'catat' })}>
            <Plus size={24} />
            <span>Catat</span>
          </button>
          <Tab ke="catatan" nama="Catatan" ikon={BookOpen} />
          <Tab ke="budget" nama="Budget" ikon={Target} />
          <Tab ke="laporan" nama="Laporan" ikon={ChartPie} />
          <span class="hanya-lebar">
            <Tab ke="atur" nama="Atur" ikon={Settings} />
          </span>
        </nav>
        <main>
          {!tetap && (
            <p class="ingat" role="alert">
              Browser ini tidak mengizinkan penyimpanan. Data hilang saat halaman ditutup.
            </p>
          )}
          {isi()}
        </main>
      </div>
      {lembar ? <TempatLembar key={JSON.stringify(lembar)} l={lembar} /> : <TempatKabar />}
    </Tersembunyi.Provider>
  );
}

function TempatLembar({ l }: { l: Lembar }) {
  switch (l.jenis) {
    case 'catat':
      return <LembarCatat id={l.id} isi={l.isi} />;
    case 'favorit':
      return <LembarFavorit id={l.id} />;
    case 'akun':
      return <LembarAkun id={l.id} />;
    case 'akun-ubah':
      return <LembarAkunUbah id={l.id} jenisAkun={l.jenisAkun} induk={l.induk} />;
    case 'kantong':
      return <LembarKantong id={l.id} />;
    case 'cocokkan':
      return <LembarCocokkan akunId={l.akunId} />;
    case 'cocok':
      return <LembarCocok id={l.id} />;
    case 'kategori':
      return <LembarKategori id={l.id} arah={l.arah} />;
    case 'jatah':
      return <LembarJatah kategori={l.kategori} />;
    case 'tabel-budget':
      return <LembarTabelBudget />;
    case 'target':
      return <LembarTarget akunId={l.akunId} />;
    case 'periode':
      return <LembarPeriode />;
    case 'setoran':
      return <LembarSetoran mulai={l.mulai} />;
    case 'tagihan':
      return <LembarTagihan id={l.id} />;
    case 'cicilan':
      return <LembarCicilan />;
    case 'bayar':
      return <LembarBayar id={l.id} />;
    case 'bunga':
      return <LembarBunga id={l.id} tanggal={l.tanggal} />;
    case 'sinkron':
      return <LembarSinkron kode={l.kode} />;
  }
}
