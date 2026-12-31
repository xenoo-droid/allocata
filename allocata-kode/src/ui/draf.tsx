import { CalendarClock, PiggyBank, Sprout } from 'lucide-preact';
import { type Setoran, drafSetoran } from '../inti/budget';
import { type DrafBunga, drafBunga } from '../inti/bunga';
import { labelPeriode } from '../inti/periode';
import { type DrafTagihan, drafTagihan, pembayaran } from '../inti/tagihan';
import { tanggalKalimat } from '../inti/tanggal';
import { bayarTagihan, catatBungaBulanan } from './aksi';
import { akunDari, namaUjung, useHariIni, useSekali, useToko } from './kait';
import { Nominal } from './komponen';
import { nav } from './nav';

/** Tagihan yang jatuh tempo, bunga bulanan, dan sisa budget periode lalu. Belum tercatat sampai dikonfirmasi. */
export function Draf() {
  const { data, buku } = useToko();
  const kini = useHariIni();
  const tagihan = drafTagihan(data, kini);
  const setoran = drafSetoran(data, buku, kini);
  const bunga = drafBunga(data, kini);
  if (!tagihan.length && !setoran.length && !bunga.length) return null;
  return (
    <section class="kartu draf" aria-label="Menunggu konfirmasi">
      <header class="kartu-kepala">
        <h2>Menunggu konfirmasi</h2>
      </header>
      {tagihan.map((d) => (
        <BarisTagihan key={d.tagihan.id} d={d} kini={kini} />
      ))}
      {bunga.map((d) => (
        <BarisBunga key={`${d.akun.id}:${d.tanggal}`} d={d} kini={kini} />
      ))}
      {setoran.map((s) => (
        <BarisSetoran key={s.rentang.mulai} s={s} />
      ))}
    </section>
  );
}

function BarisTagihan({ d, kini }: { d: DrafTagihan; kini: string }) {
  const { tagihan: t } = d;
  const bisa = 'akun' in t.dari && akunDari(t.dari.akun)?.arsip === false;
  const catat = useSekali(() => {
    // Draf yang sama bisa sudah dibayar di perangkat lain sejak tombol ini digambar.
    const p = pembayaran(t);
    return bayarTagihan(t, { tanggal: kini, jumlah: p.jumlah, bunga: p.bunga, dari: t.dari }).then(() => {});
  });
  return (
    <div class="draf-baris">
      <span class="bulat" aria-hidden="true">
        <CalendarClock size={18} />
      </span>
      <span class="baris-isi">
        <strong>{t.nama}</strong>
        <small>
          {t.berikutnya === kini ? 'Jatuh tempo hari ini' : `Jatuh tempo ${tanggalKalimat(t.berikutnya, kini)}`} · {namaUjung(t.dari)}
        </small>
      </span>
      <span class="baris-nominal">
        <Nominal n={d.jumlah + d.bunga} />
      </span>
      <div class="tombol-baris">
        {bisa && (
          <button type="button" class="utama" onClick={() => void catat()}>
            Sudah dibayar
          </button>
        )}
        <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'bayar', id: t.id })}>
          Ubah atau lewati
        </button>
      </div>
    </div>
  );
}

function BarisBunga({ d, kini }: { d: DrafBunga; kini: string }) {
  const catat = useSekali(() => catatBungaBulanan(d).then(() => {}));
  const kantong = d.isi.filter((x) => x.jumlah > 0).length;
  return (
    <div class="draf-baris">
      <span class="bulat" aria-hidden="true">
        <Sprout size={18} />
      </span>
      <span class="baris-isi">
        <strong>Bunga {d.akun.nama}</strong>
        <small>
          Perkiraan, masuk {tanggalKalimat(d.tanggal, kini)}
          {kantong > 1 && ` di ${kantong} kantong`}
        </small>
      </span>
      <span class="baris-nominal">
        <Nominal n={d.jumlah} />
      </span>
      <div class="tombol-baris">
        <button type="button" class="utama" onClick={() => void catat()}>
          Sudah sesuai
        </button>
        <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'bunga', id: d.akun.id, tanggal: d.tanggal })}>
          Ubah atau lewati
        </button>
      </div>
    </div>
  );
}

function BarisSetoran({ s }: { s: Setoran }) {
  return (
    <div class="draf-baris">
      <span class="bulat" aria-hidden="true">
        <PiggyBank size={18} />
      </span>
      <span class="baris-isi">
        <strong>Setor ke Dana Darurat</strong>
        <small>Sisa budget {labelPeriode(s.rentang)}</small>
      </span>
      <span class="baris-nominal">
        <Nominal n={s.jumlah} />
      </span>
      <div class="tombol-baris">
        <button type="button" class="utama" onClick={() => nav.buka({ jenis: 'setoran', mulai: s.rentang.mulai })}>
          Setor
        </button>
      </div>
    </div>
  );
}
