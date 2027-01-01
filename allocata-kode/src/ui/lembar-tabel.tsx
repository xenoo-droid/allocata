import { Copy } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import { jatahKategori } from '../inti/budget';
import { labelPeriode, periodeDi } from '../inti/periode';
import { rp } from '../inti/rupiah';
import { bacaTabelBudget, cocokkanKategori, contohTabel } from '../inti/tabel-budget';
import { hariIni } from '../inti/tanggal';
import { imporJatah } from './aksi';
import { salinTeks } from './hp';
import { kabarkan } from './kabar';
import { infoKategori, kategoriAktif, useSekali, useToko } from './kait';
import { Lembar } from './komponen';
import { nav } from './nav';

const BARU = 'baru';

/** Mengisi banyak jatah sekaligus dari tabel markdown. */
export function LembarTabelBudget() {
  const { data } = useToko();
  const r = periodeDi(hariIni(), data.periode);
  const [teks, setTeks] = useState('');
  const [khusus, setKhusus] = useState(false);
  /** Pilihan kategori yang diganti sendiri, per nama di tabel. */
  const [ganti, setGanti] = useState<Record<string, string>>({});
  const [salah, setSalah] = useState<string | null>(null);
  const contoh = useMemo(() => contohTabel(data, r), [data, r.mulai]);
  const hasil = useMemo(() => bacaTabelBudget(teks), [teks]);
  const baris = hasil.baris.map((b) => ({ ...b, tujuan: ganti[b.nama] ?? cocokkanKategori(b.nama, data.kategori) ?? BARU }));
  const total = baris.reduce((n, b) => n + b.jumlah, 0);

  const simpan = useSekali(async () => {
    const dipakai = baris.filter((b) => b.tujuan !== BARU).map((b) => b.tujuan);
    const ganda = dipakai.find((id, i) => dipakai.indexOf(id) !== i);
    const masalah = !teks.trim() ? 'Tempel tabelnya dulu.' : hasil.masalah.length ? 'Perbaiki dulu baris yang ditandai di atas.' : ganda ? `Ada dua baris yang masuk ke ${infoKategori(ganda).nama}. Pilih kategori lain untuk salah satunya.` : null;
    setSalah(masalah);
    if (masalah || !(await imporJatah(baris.map((b) => ({ nama: b.nama, emoji: b.emoji, jumlah: b.jumlah, kategoriId: b.tujuan === BARU ? undefined : b.tujuan })), r, khusus))) return false;
    nav.mundur();
    return true;
  });
  const salin = () =>
    salinTeks(contoh).then(
      () => kabarkan('Contoh tabel disalin.'),
      () => kabarkan('Tidak bisa menyalin. Tekan lama contohnya untuk menyalin sendiri.'),
    );

  return (
    <Lembar
      judul="Isi jatah dari tabel"
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <button type="submit" form="form-tabel" class="utama">
          {baris.length ? `Simpan ${baris.length} jatah` : 'Simpan'}
        </button>
      }
    >
      <form
        id="form-tabel"
        onSubmit={(e) => {
          e.preventDefault();
          void simpan();
        }}
      >
        <div class="contoh-tabel">
          <header>
            <h3>Contoh format</h3>
            <button type="button" class="tautan" onClick={salin}>
              <Copy size={15} /> Salin
            </button>
          </header>
          <pre>{contoh}</pre>
          <small>Nominalnya boleh 900.000, 900rb, atau 1,5jt. Kolom lain dan baris total dilewati.</small>
        </div>
        <div class="bidang">
          <label for="tabel">Tabel markdown</label>
          <textarea
            id="tabel"
            rows={7}
            spellcheck={false}
            autoComplete="off"
            placeholder="Tempel tabelnya di sini"
            value={teks}
            onInput={(e) => {
              setTeks(e.currentTarget.value);
              setSalah(null);
            }}
          />
          {!teks.trim() && (
            <button type="button" class="tautan" onClick={() => setTeks(contoh)}>
              Mulai dari contoh
            </button>
          )}
        </div>
        {hasil.masalah.length > 0 && (
          <ul class="masalah-tabel" role="alert">
            {hasil.masalah.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}
        {baris.length > 0 && (
          <div class="pratinjau">
            <h3>Yang akan disimpan, total {rp(total)}</h3>
            {baris.map((b) => {
              const lama = b.tujuan === BARU ? 0 : jatahKategori(data, b.tujuan, r).jatah;
              const k = data.kategori.find((x) => x.id === b.tujuan);
              return (
                <div key={b.nama}>
                  <span>
                    <strong>{b.nama}</strong>
                    <small>{b.tujuan === BARU ? 'Kategori baru' : lama && lama !== b.jumlah ? `Sebelumnya ${rp(lama)}` : lama ? 'Tidak berubah' : k?.arsip ? 'Dipakai lagi dari arsip' : 'Jatah baru'}</small>
                  </span>
                  <b>{rp(b.jumlah)}</b>
                  <select aria-label={`Kategori untuk ${b.nama}`} value={b.tujuan} onChange={(e) => setGanti({ ...ganti, [b.nama]: e.currentTarget.value })}>
                    <option value={BARU}>
                      + Buat kategori {b.nama}
                    </option>
                    {[...kategoriAktif('keluar'), ...(k?.arsip ? [k] : [])].map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.emoji} {x.nama}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        )}
        <label class="centang">
          <input type="checkbox" checked={khusus} onChange={(e) => setKhusus(e.currentTarget.checked)} />
          <span>Hanya untuk {labelPeriode(r)}</span>
        </label>
        <p class="petunjuk">Jatah kategori yang tidak ada di tabel tetap seperti sekarang.</p>
      </form>
    </Lembar>
  );
}
