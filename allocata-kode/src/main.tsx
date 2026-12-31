import '@fontsource-variable/plus-jakarta-sans';
import { render } from 'preact';
import { App } from './app';
import './gaya.css';
import { toko } from './simpan/toko';
import { bacaKode } from './sinkron/kode';
import { sinkron } from './sinkron/sinkron';
import { mulaiBungaOtomatis } from './ui/bunga-otomatis';
import { kabariHP } from './ui/hp';
import { kabarkan } from './ui/kabar';
import { nav } from './ui/nav';

render(<App />, document.getElementById('app')!);
void toko.mulai().then((n) => {
  if (n) kabarkan(`${n} catatan tanpa kategori dipindah ke Lainnya. Buka catatannya untuk mengganti.`);
  sinkron.mulai();
  mulaiBungaOtomatis();
});
kabariHP();

/** Tautan dari kode QR. Kodenya langsung dibuang dari alamat supaya tidak tertinggal di riwayat browser. */
function bukaTautanSinkron() {
  const kode = location.hash.startsWith('#sinkron=') && bacaKode(location.hash);
  if (!kode) return;
  history.replaceState(history.state, '', location.pathname + location.search);
  nav.buka({ jenis: 'sinkron', kode });
}
bukaTautanSinkron();
addEventListener('hashchange', bukaTautanSinkron);

// Menyimpan aplikasinya di perangkat supaya bisa dibuka tanpa internet. Hanya bisa lewat https atau localhost.
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((e) => console.warn('Mode tanpa internet tidak aktif:', e));
}
