import { useState } from 'preact/hooks';
import type { Pos, TitikTren } from '../inti/laporan';
import { labelPeriode } from '../inti/periode';
import { tanggalPendek } from '../inti/tanggal';
import { infoKategori } from './kait';
import { Nominal } from './komponen';
import { nav } from './nav';

const POTONG = 5;
const KELILING = 2 * Math.PI * 50;
const persen = (n: number, total: number) => (n && n / total < 0.01 ? '<1%' : `${Math.round((n / total) * 100)}%`);

/** Donat dengan daftarnya. Kategori ke-6 dan seterusnya digabung, kecuali kalau `lengkap`. */
export function Donat({ pos, lengkap }: { pos: Pos[]; lengkap?: boolean }) {
  const [pilih, setPilih] = useState<string | null>(null);
  const total = pos.reduce((n, p) => n + p.jumlah, 0);
  const depan = pos.length > POTONG + 1 ? pos.slice(0, POTONG) : pos;
  const sisa = pos.slice(depan.length);
  const irisan = [
    ...depan.map((p) => ({ id: p.kategori, jumlah: p.jumlah, ...infoKategori(p.kategori) })),
    ...(sisa.length ? [{ id: 'sisa', jumlah: sisa.reduce((n, p) => n + p.jumlah, 0), nama: `${sisa.length} kategori lain`, emoji: '⋯', warna: '#756a92' }] : []),
  ];
  const tampil = irisan.find((x) => x.id === pilih);
  let letak = 0;
  return (
    <div class="donat">
      <div class="donat-lingkar" onMouseLeave={() => setPilih(null)}>
        <svg viewBox="0 0 120 120" role="img" aria-label={`Pengeluaran per kategori: ${irisan.map((x) => `${x.nama} ${persen(x.jumlah, total)}`).join(', ')}`}>
          {irisan.map((x) => {
            const panjang = (x.jumlah / total) * KELILING;
            const awal = letak;
            letak += panjang;
            return (
              <circle
                key={x.id}
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={x.warna}
                stroke-width={tampil === x ? 19 : 15}
                stroke-dasharray={`${irisan.length > 1 ? Math.max(1, panjang - 2) : panjang} ${KELILING}`}
                stroke-dashoffset={-awal}
                onMouseEnter={() => setPilih(x.id)}
                onClick={() => setPilih(pilih === x.id ? null : x.id)}
              />
            );
          })}
        </svg>
        <p>
          <small>{tampil ? tampil.nama : 'Total'}</small>
          <strong>
            <Nominal n={tampil?.jumlah ?? total} />
          </strong>
        </p>
      </div>
      <ul>
        {irisan.map((x) => (
          <li key={x.id}>
            <button type="button" disabled={x.id === 'sisa'} onClick={() => nav.ke('catatan', { kategori: x.id })}>
              <i style={{ background: x.warna }} aria-hidden="true" />
              <span>{x.nama}</span>
              <small>{persen(x.jumlah, total)}</small>
              {lengkap && (
                <b>
                  <Nominal n={x.jumlah} />
                </b>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TINGGI = 130;

/** Masuk dan keluar berdampingan tiap periode. Angkanya dibaca di bawah grafik untuk periode yang dipilih. */
export function GrafikTren({ titik }: { titik: TitikTren[] }) {
  const [pilih, setPilih] = useState(titik.length - 1);
  const t = titik[Math.min(pilih, titik.length - 1)];
  const puncak = Math.max(1, ...titik.flatMap((x) => [x.masuk, x.keluar]));
  const tinggi = (n: number) => (n ? Math.max(3, Math.round((n / puncak) * TINGGI)) : 0);
  const satuBulan = titik.every((x) => x.mulai.endsWith('-01'));
  return (
    <div class="tren">
      <p class="legenda">
        <span>
          <i class="masuk" /> Masuk
        </span>
        <span>
          <i class="keluar" /> Keluar
        </span>
      </p>
      <div class="tren-batang" role="group" aria-label="Pilih periode">
        {titik.map((x, i) => (
          <button key={x.mulai} type="button" aria-pressed={x === t} aria-label={`${labelPeriode(x)}`} onClick={() => setPilih(i)} onMouseEnter={() => setPilih(i)}>
            <span style={{ height: `${TINGGI}px` }}>
              <i class="masuk" style={{ height: `${tinggi(x.masuk)}px` }} />
              <i class="keluar" style={{ height: `${tinggi(x.keluar)}px` }} />
            </span>
            <small>{satuBulan ? tanggalPendek(x.mulai).slice(2) : tanggalPendek(x.mulai)}</small>
          </button>
        ))}
      </div>
      <dl class="rincian" aria-live="polite">
        <dt>Periode</dt>
        <dd>{labelPeriode(t)}</dd>
        <dt>Masuk</dt>
        <dd>
          <Nominal n={t.masuk} />
        </dd>
        <dt>Keluar</dt>
        <dd>
          <Nominal n={t.keluar} />
        </dd>
        <dt>Kekayaan bersih di akhir</dt>
        <dd>
          <Nominal n={t.bersih} />
        </dd>
      </dl>
    </div>
  );
}

/** Batang satu warna untuk jatah yang terpakai. Yang jebol dibedakan juga lewat tulisannya, bukan hanya warnanya. */
export function Meter({ nama, terpakai, jatah }: { nama: string; terpakai: number; jatah: number }) {
  const bagian = jatah ? terpakai / jatah : 1;
  return (
    <div class={bagian > 1 ? 'meter jebol' : 'meter'} role="img" aria-label={`${nama}: ${persen(terpakai, jatah || 1)} terpakai`}>
      <span style={{ width: `${Math.min(100, bagian * 100)}%` }} />
    </div>
  );
}

