import { ChevronRight, HardDriveDownload } from 'lucide-preact';
import { hariTanpaCadangan } from '../inti/cadangan';
import { banding, labaRugi } from '../inti/laporan';
import { labelPeriode, periodeDi } from '../inti/periode';
import { unduhCadangan } from './berkas';
import { Donat } from './grafik';
import { kabarkanGagal } from './kabar';
import { useHariIni, useToko } from './kait';
import { Nominal } from './komponen';
import { nav } from './nav';

export function Ringkasan() {
  const { data, buku } = useToko();
  const kini = useHariIni();
  const r = periodeDi(kini, data.periode);
  const { keluar } = labaRugi(buku, r);
  if (!keluar.length) return null;
  const b = banding(data, buku, kini);
  const beda = b && b.kini - b.lalu;
  return (
    <section class="kartu ringkasan">
      <header class="kartu-kepala">
        <h2>Pengeluaran {labelPeriode(r)}</h2>
        <button type="button" class="tautan" onClick={() => nav.ke('laporan')}>
          Laporan <ChevronRight size={15} />
        </button>
      </header>
      <Donat pos={keluar} />
      {beda !== null && (
        <p class="petunjuk">
          {beda === 0 ? (
            'Sama dengan periode lalu di hari yang sama.'
          ) : (
            <>
              <Nominal n={Math.abs(beda)} /> {beda > 0 ? 'lebih banyak' : 'lebih hemat'} daripada periode lalu di hari yang sama.
            </>
          )}
        </p>
      )}
    </section>
  );
}

const SEHARI = 86_400_000;

/** Dengan sinkron, datanya sudah ada di dua tempat, jadi cukup diingatkan sebulan sekali. */
export function IngatCadangan() {
  const toko = useToko();
  useHariIni();
  const hari = hariTanpaCadangan(toko.data, toko.cadanganTerakhir, Date.now());
  if (hari < (toko.sinkron ? 30 : 7) || Date.now() < toko.tundaCadangan) return null;
  return (
    <section class="kartu ingat-cadangan" aria-label="Pengingat cadangan">
      <p>
        <HardDriveDownload size={18} aria-hidden="true" />
        <span>
          {toko.cadanganTerakhir ? `Sudah ${hari} hari sejak cadangan terakhir.` : 'Catatanmu belum pernah dicadangkan.'} {toko.sinkron ? '' : 'Datanya hanya ada di perangkat ini.'}
        </span>
      </p>
      <div class="tombol-baris">
        <button type="button" class="utama" onClick={() => void unduhCadangan().catch(kabarkanGagal)}>
          Unduh cadangan
        </button>
        <button type="button" class="kedua" onClick={() => void toko.tundaIngatkanCadangan(Date.now() + 2 * SEHARI)}>
          Nanti
        </button>
      </div>
    </section>
  );
}
