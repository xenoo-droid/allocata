import '@fontsource-variable/plus-jakarta-sans';
import { render } from 'preact';
import { App } from './app';
import './gaya.css';
import { toko } from './simpan/toko';
import { kabarkan } from './ui/kabar';

render(<App />, document.getElementById('app')!);
void toko.mulai().then((n) => n && kabarkan(`${n} catatan tanpa kategori dipindah ke Lainnya. Buka catatannya untuk mengganti.`));

// Menyimpan aplikasinya di perangkat supaya bisa dibuka tanpa internet. Hanya bisa lewat https atau localhost.
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((e) => console.warn('Mode tanpa internet tidak aktif:', e));
}
