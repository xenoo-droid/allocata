import { ChevronLeft, ChevronRight, FileSpreadsheet } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import { hitungBudget } from '../inti/budget';
import { selisihPeriksa } from '../inti/buku';
import { type Pos, catatanPertama, catatanSusulan, labaRugi, neraca, tren } from '../inti/laporan';
import { type Rentang, labelPeriode, periodeDi, periodeSebelum, periodeSesudah } from '../inti/periode';
import { labelTanggal } from '../inti/tanggal';
import type { Akun } from '../inti/tipe';
import { unduhExcel } from './berkas';
import { DaftarJatah } from './budget';
import { Donat, GrafikTren } from './grafik';
import { kabarkanGagal } from './kabar';
import { infoKategori, namaAkun, useHariIni, useToko } from './kait';
import { Kosong, Nominal } from './komponen';
import { nav } from './nav';

export function Laporan() {
  const { data, buku } = useToko();
  const kini = useHariIni();
  const [tanggal, setTanggal] = useState(kini);
  const r = periodeDi(tanggal, data.periode);
  const berjalan = kini <= r.akhir;
  const awal = catatanPertama(data, buku) ?? kini;
  const { rugi, n, t, budget, susulan } = useMemo(
    () => ({ rugi: labaRugi(buku, r), n: neraca(data, buku, r.akhir), t: tren(data, buku, r), budget: hitungBudget(data, buku, r), susulan: catatanSusulan(buku, r).length }),
    [data, buku, r.mulai, r.akhir],
  );
  const tutup = data.tutup.find((x) => x.mulai === r.mulai);
  const beda = tutup && tutup.keluar !== rugi.totalKeluar;
  const sisa = rugi.totalMasuk - rugi.totalKeluar;
  const pindah = (x: Rentang) => setTanggal(x.mulai);

  return (
    <div class="laporan">
      <header class="judul-layar">
        <h1>Laporan</h1>
        <button type="button" class="tautan" onClick={() => void unduhExcel(r).catch(kabarkanGagal)}>
          <FileSpreadsheet size={16} /> Ekspor Excel
        </button>
      </header>
      <div class="ganti-periode">
        <button type="button" class="ikon" aria-label="Periode sebelumnya" disabled={r.mulai <= awal} onClick={() => pindah(periodeSebelum(r, data.periode))}>
          <ChevronLeft size={20} />
        </button>
        <strong>{labelPeriode(r)}</strong>
        <button type="button" class="ikon" aria-label="Periode berikutnya" disabled={berjalan} onClick={() => pindah(periodeSesudah(r, data.periode))}>
          <ChevronRight size={20} />
        </button>
      </div>
      {!berjalan && susulan > 0 && (
        <p class="ingat">
          {susulan} catatan ditambah atau diubah setelah periode ini berakhir.
          {beda && (
            <>
              {' '}
              Pengeluarannya <Nominal n={tutup.keluar} /> saat sisa budget disetor, sekarang <Nominal n={rugi.totalKeluar} />.
            </>
          )}
        </p>
      )}
      <div class="laporan-isi">
        <section class="kartu">
          <header class="kartu-kepala">
            <h2>Laba rugi</h2>
          </header>
          <dl class="tiga">
            <div>
              <dt>Masuk</dt>
              <dd>
                <Nominal n={rugi.totalMasuk} />
              </dd>
            </div>
            <div>
              <dt>Keluar</dt>
              <dd>
                <Nominal n={rugi.totalKeluar} />
              </dd>
            </div>
            <div>
              <dt>{sisa < 0 ? 'Tekor' : 'Sisa'}</dt>
              <dd class={sisa < 0 ? 'minus' : 'masuk'}>
                <Nominal n={Math.abs(sisa)} />
              </dd>
            </div>
          </dl>
          {rugi.keluar.length > 0 && <Donat pos={rugi.keluar} />}
          <DaftarPos judul="Pemasukan" pos={rugi.masuk} />
          <DaftarPos judul="Pengeluaran" pos={rugi.keluar} />
          {!rugi.masuk.length && !rugi.keluar.length && <Kosong emoji="📖">Belum ada uang masuk atau keluar di periode ini.</Kosong>}
        </section>
        <div>
          {budget.jatah > 0 && (
            <section class="kartu">
              <header class="kartu-kepala">
                <h2>Budget dan kenyataan</h2>
              </header>
              <DaftarJatah b={budget} tetap />
              <p class="jumlah-baris">
                <span>{budget.sisa < 0 ? 'Lebih dari budget' : 'Sisa budget'}</span>
                <b class={budget.sisa < 0 ? 'minus' : ''}>
                  <Nominal n={Math.abs(budget.sisa)} />
                </b>
              </p>
            </section>
          )}
          <section class="kartu">
            <header class="kartu-kepala">
              <h2>Neraca</h2>
              <small>{berjalan ? 'Hari ini' : labelTanggal(r.akhir, kini)}</small>
            </header>
            <DaftarSaldo judul="Aset" isi={n.aset} total={n.totalAset} />
            {n.utang.length > 0 && <DaftarSaldo judul="Utang" isi={n.utang} total={n.totalUtang} />}
            <p class="jumlah-baris besar">
              <span>Kekayaan bersih</span>
              <b>
                <Nominal n={n.bersih} />
              </b>
            </p>
            {selisihPeriksa(data, buku) === 0 ? (
              <p class="petunjuk">
                Cocok dengan hitungan dari saldo awal: <Nominal n={n.modalAwal} /> ditambah masuk <Nominal n={n.masuk} />, dikurangi keluar <Nominal n={n.keluar} />.
              </p>
            ) : (
              <p class="salah" role="alert">
                Tidak sama dengan hitungan dari saldo awal, jadi ada catatan yang rusak. Unduh cadangan di Atur, lalu minta diperiksa.
              </p>
            )}
          </section>
          {t.length > 1 && (
            <section class="kartu">
              <header class="kartu-kepala">
                <h2>Tren</h2>
              </header>
              <GrafikTren key={r.mulai} titik={t} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function DaftarPos({ judul, pos }: { judul: string; pos: Pos[] }) {
  if (!pos.length) return null;
  return (
    <div class="kelompok">
      <h3>{judul}</h3>
      {pos.map((p) => {
        const k = infoKategori(p.kategori);
        return (
          <button key={p.kategori} type="button" class="baris rapat" onClick={() => nav.ke('catatan', { kategori: p.kategori })}>
            <span aria-hidden="true">{k.emoji}</span>
            <span class="baris-isi">{k.nama}</span>
            <span class="baris-nominal">
              <Nominal n={p.jumlah} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

function DaftarSaldo({ judul, isi, total }: { judul: string; isi: { akun: Akun; saldo: number }[]; total: number }) {
  return (
    <div class="kelompok">
      <h3>{judul}</h3>
      {isi.map(({ akun, saldo }) => (
        <button key={akun.id} type="button" class="baris rapat" onClick={() => nav.buka({ jenis: 'akun', id: akun.id })}>
          <span aria-hidden="true">{akun.emoji}</span>
          <span class="baris-isi">{namaAkun(akun)}</span>
          <span class={saldo < 0 ? 'baris-nominal minus' : 'baris-nominal'}>
            <Nominal n={saldo} />
          </span>
        </button>
      ))}
      <p class="jumlah-baris">
        <span>Total {judul.toLowerCase()}</span>
        <b>
          <Nominal n={total} />
        </b>
      </p>
    </div>
  );
}
