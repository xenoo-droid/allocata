import { CalendarRange, CreditCard, Plus, Repeat, Table } from 'lucide-preact';
import { type Budget as TipeBudget, batasHarian, hitungBudget } from '../inti/budget';
import { labelPeriode, periodeDi } from '../inti/periode';
import { pembayaran, tagihanAktif } from '../inti/tagihan';
import { tanggalKalimat } from '../inti/tanggal';
import { idKategori } from '../inti/tipe';
import { Draf } from './draf';
import { Meter } from './grafik';
import { infoKategori, kategoriAktif, namaUjung, useHariIni, useToko } from './kait';
import { Kosong, Nominal } from './komponen';
import { nav } from './nav';
import { KartuTarget } from './target';

export function Budget() {
  const { data, buku } = useToko();
  const kini = useHariIni();
  const r = periodeDi(kini, data.periode);
  const b = hitungBudget(data, buku, r);
  return (
    <div class="budget">
      <header class="judul-layar">
        <div>
          <h1>Budget</h1>
          <p>{labelPeriode(r)}</p>
        </div>
        <button type="button" class="tautan" onClick={() => nav.buka({ jenis: 'periode' })}>
          <CalendarRange size={16} /> Atur periode
        </button>
      </header>
      {b.jatah > 0 && <Batas b={b} kini={kini} />}
      <Draf />
      <section class="kartu">
        <header class="kartu-kepala">
          <h2>Jatah per kategori</h2>
          {kategoriAktif('keluar').length > b.baris.length && (
            <button type="button" class="tautan" onClick={() => nav.buka({ jenis: 'jatah' })}>
              <Plus size={15} /> Jatah
            </button>
          )}
        </header>
        {b.baris.length ? (
          <>
            <DaftarJatah b={b} />
            <p class="petunjuk">Jatah ini terbawa sendiri ke periode berikutnya.</p>
          </>
        ) : (
          <Kosong emoji="🎯">Beri jatah ke kategori yang mau dijaga, misalnya makan dan jajan. Batas belanja harianmu dihitung dari sana.</Kosong>
        )}
        <button type="button" class="tautan" onClick={() => nav.buka({ jenis: 'tabel-budget' })}>
          <Table size={15} /> Isi dari tabel markdown
        </button>
      </section>
      <KartuTarget kini={kini} />
      <DaftarTagihan kini={kini} />
    </div>
  );
}

function Batas({ b, kini }: { b: TipeBudget; kini: string }) {
  const { data, buku } = useToko();
  const h = batasHarian(data, buku, b, kini);
  const sisa = h.batas - h.terpakai;
  return (
    <section class="kartu batas" aria-label="Batas belanja harian">
      <p>{b.sisa < 0 ? 'Budget periode ini sudah lewat' : sisa >= 0 ? 'Hari ini masih bisa keluar' : 'Hari ini sudah lewat batas'}</p>
      <strong class={sisa < 0 || b.sisa < 0 ? 'minus' : ''}>
        <Nominal n={Math.abs(b.sisa < 0 ? b.sisa : sisa)} />
      </strong>
      {b.sisa < 0 ? (
        <small>Kalau penyebabnya pembelian besar yang disengaja, naikkan jatah kategorinya khusus untuk periode ini.</small>
      ) : (
        <small>
          Batasnya <Nominal n={h.batas} /> per hari untuk {h.hariTersisa} hari lagi
          {h.disisihkan > 0 && (
            <>
              , setelah menyisihkan <Nominal n={h.disisihkan} /> untuk tagihan
            </>
          )}
          .{h.olehUang && ' Dihitung dari uang yang ada, karena jatahmu lebih besar dari uangmu.'}
        </small>
      )}
      <Meter nama="Budget" terpakai={b.terpakai} jatah={b.jatah} />
      <p class="batas-total">
        <span>
          Terpakai <Nominal n={b.terpakai} />
        </span>
        <span>
          dari <Nominal n={b.jatah} />
        </span>
      </p>
    </section>
  );
}

/** `tetap` untuk laporan: jatahnya tidak bisa diubah dari sana. */
export function DaftarJatah({ b, tetap }: { b: TipeBudget; tetap?: boolean }) {
  return (
    <>
      {b.baris.map((x) => {
        const k = infoKategori(x.kategori);
        const sisa = x.jatah - x.terpakai;
        return (
          <button key={x.kategori} type="button" class="baris jatah" onClick={() => (tetap ? nav.ke('catatan', { kategori: x.kategori }) : nav.buka({ jenis: 'jatah', kategori: x.kategori }))}>
            <span class="bulat" style={{ '--warna': k.warna }} aria-hidden="true">
              {k.emoji}
            </span>
            <span class="baris-isi">
              <strong>
                {k.nama}
                {x.khusus && <small> · khusus periode ini</small>}
              </strong>
              <Meter nama={k.nama} terpakai={x.terpakai} jatah={x.jatah} />
              <small>
                <Nominal n={x.terpakai} /> dari <Nominal n={x.jatah} />
              </small>
            </span>
            <span class={sisa < 0 ? 'baris-nominal minus' : 'baris-nominal'}>
              <small>{sisa < 0 ? 'Lebih' : 'Sisa'}</small>
              <Nominal n={Math.abs(sisa)} />
            </span>
          </button>
        );
      })}
      {b.jatah > 0 && b.tanpaJatah.length > 0 && (
        <div class="kelompok">
          <h3>Tanpa jatah, tetap mengurangi sisa total</h3>
          {b.tanpaJatah.map((x) => {
            const k = infoKategori(x.kategori);
            return (
              <button key={x.kategori} type="button" class="baris" onClick={() => nav.ke('catatan', { kategori: x.kategori })}>
                <span class="bulat" style={{ '--warna': k.warna }} aria-hidden="true">
                  {k.emoji}
                </span>
                <span class="baris-isi">
                  <strong>{k.nama}</strong>
                </span>
                <span class="baris-nominal">
                  <Nominal n={x.terpakai} />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

function DaftarTagihan({ kini }: { kini: string }) {
  const { data } = useToko();
  const daftar = tagihanAktif(data);
  return (
    <section class="kartu">
      <header class="kartu-kepala">
        <h2>Tagihan dan cicilan</h2>
      </header>
      {daftar.map((t) => {
        const p = pembayaran(t);
        const k = 'kategori' in t.ke ? infoKategori(idKategori(t.ke)) : { emoji: '💳', warna: '#f8c471' };
        return (
          <button key={t.id} type="button" class="baris" onClick={() => nav.buka({ jenis: 'tagihan', id: t.id })}>
            <span class="bulat" style={{ '--warna': k.warna }} aria-hidden="true">
              {k.emoji}
            </span>
            <span class="baris-isi">
              <strong>{t.nama}</strong>
              <small>
                {t.berikutnya < kini ? 'Lewat tempo sejak ' : ''}
                {tanggalKalimat(t.berikutnya, kini)} · {t.sisaKali === null ? namaUjung(t.dari) : `${t.sisaKali} kali lagi`}
              </small>
            </span>
            <span class="baris-nominal">
              <Nominal n={p.jumlah + p.bunga} />
            </span>
          </button>
        );
      })}
      {!daftar.length && <p class="petunjuk">Kos, kuota, langganan, dan cicilan muncul sebagai draf saat jatuh tempo. Kamu tinggal mengonfirmasi.</p>}
      <div class="tombol-baris dua">
        <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'tagihan' })}>
          <Repeat size={16} /> Tagihan rutin
        </button>
        <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'cicilan' })}>
          <CreditCard size={16} /> Beli cicilan
        </button>
      </div>
    </section>
  );
}

