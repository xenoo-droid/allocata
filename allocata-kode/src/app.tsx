import { BookOpen, Eye, EyeOff, House, Plus, Settings } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { Atur } from './ui/atur';
import { Beranda } from './ui/beranda';
import { Catatan } from './ui/catatan';
import { TempatKabar } from './ui/kabar';
import { useToko } from './ui/kait';
import { Tersembunyi } from './ui/komponen';
import { LembarAkun, LembarAkunUbah, LembarCocok, LembarCocokkan } from './ui/lembar-akun';
import { LembarCatat, LembarFavorit } from './ui/lembar-catat';
import { LembarKategori } from './ui/lembar-kategori';
import { Logo } from './ui/logo';
import { Mulai } from './ui/mulai';
import { type Lembar, nav, useNav } from './ui/nav';

export function App() {
  const { siap, tetap, data } = useToko();
  const { layar, lembar, akun } = useNav();
  const [sembunyi, setSembunyi] = useState(true);
  if (!siap) return null;
  if (!data.akun.length) {
    return (
      <>
        <Mulai />
        <TempatKabar />
      </>
    );
  }
  const Tab = ({ ke, nama, ikon: Ikon }: { ke: typeof layar; nama: string; ikon: typeof House }) => (
    <button type="button" aria-current={layar === ke ? 'page' : undefined} onClick={() => nav.ke(ke)}>
      <Ikon size={21} />
      <span>{nama}</span>
    </button>
  );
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
          {layar === 'beranda' ? <Beranda /> : layar === 'catatan' ? <Catatan key={akun ?? ''} akunAwal={akun} /> : <Atur />}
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
      return <LembarAkunUbah id={l.id} jenisAkun={l.jenisAkun} />;
    case 'cocokkan':
      return <LembarCocokkan akunId={l.akunId} />;
    case 'cocok':
      return <LembarCocok id={l.id} />;
    case 'kategori':
      return <LembarKategori id={l.id} arah={l.arah} />;
  }
}
