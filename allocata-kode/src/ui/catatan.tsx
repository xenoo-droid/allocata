import { Search } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import { type Baris, ringkas } from '../inti/buku';
import { urutAkun } from '../inti/kantong';
import { angka } from '../inti/rupiah';
import { labelBulan, labelTanggal } from '../inti/tanggal';
import { type JenisCatatan, idAkun, idKategori, jenisCatatan } from '../inti/tipe';
import { BarisCatatan } from './baris';
import { namaAkun, namaUjung, useHariIni, useToko } from './kait';
import { Kosong, Nominal, Pilihan } from './komponen';

const SEKALI = 150;

export function Catatan({ akunAwal, kategoriAwal }: { akunAwal?: string; kategoriAwal?: string }) {
  const { data, buku } = useToko();
  const kini = useHariIni();
  const [cari, setCari] = useState('');
  const [jenis, setJenis] = useState<JenisCatatan | 'semua'>('semua');
  const [akun, setAkun] = useState(akunAwal ?? '');
  const [kategori, setKategori] = useState(kategoriAwal ?? '');
  const [batas, setBatas] = useState(SEKALI);

  const hasil = useMemo(() => {
    const q = cari.toLowerCase().trim();
    const digit = q.replace(/\D/g, '');
    return buku.baris.filter((b) => {
      if (jenis !== 'semua' && jenisCatatan(b) !== jenis) return false;
      if (akun && idAkun(b.dari) !== akun && idAkun(b.ke) !== akun) return false;
      if (kategori && idKategori(b.dari) !== kategori && idKategori(b.ke) !== kategori) return false;
      if (!q) return true;
      return `${b.catatan} ${namaUjung(b.dari)} ${namaUjung(b.ke)}`.toLowerCase().includes(q) || (/^[\d.]+$/.test(q) && String(b.jumlah).startsWith(digit)) || angka(b.jumlah) === q;
    });
  }, [buku, cari, jenis, akun, kategori]);

  const saring = <T,>(f: (x: T) => void) => (x: T) => {
    f(x);
    setBatas(SEKALI);
  };
  const urut = <T extends { urutan: number }>(x: T[]) => [...x].sort((a, b) => a.urutan - b.urutan);

  return (
    <div class="catatan">
      <h1>Catatan</h1>
      <div class="saring">
        <label class="cari">
          <Search size={17} aria-hidden="true" />
          <input type="search" aria-label="Cari catatan" placeholder="Cari catatan, akun, atau jumlah" value={cari} onInput={(e) => saring(setCari)(e.currentTarget.value)} />
        </label>
        <div class="saring-baris">
          <select aria-label="Akun" value={akun} onChange={(e) => saring(setAkun)(e.currentTarget.value)}>
            <option value="">Semua akun</option>
            {urutAkun(data.akun).map((a) => (
              <option key={a.id} value={a.id}>
                {namaAkun(a)}
              </option>
            ))}
          </select>
          <select aria-label="Kategori" value={kategori} onChange={(e) => saring(setKategori)(e.currentTarget.value)}>
            <option value="">Semua kategori</option>
            {(['keluar', 'masuk'] as const).map((arah) => (
              <optgroup key={arah} label={arah === 'keluar' ? 'Pengeluaran' : 'Pemasukan'}>
                {urut(data.kategori.filter((k) => k.arah === arah)).map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <Pilihan nama="jenis-saring" label="Jenis" bentuk="ruas" nilai={jenis} ubah={(x) => saring(setJenis)(x as typeof jenis)} opsi={[{ id: 'semua', label: 'Semua' }, { id: 'keluar', label: 'Keluar' }, { id: 'masuk', label: 'Masuk' }, { id: 'transfer', label: 'Transfer' }]} />
      </div>
      {hasil.length === 0 && <Kosong emoji="🔎">{buku.baris.length ? 'Tidak ada catatan yang cocok.' : 'Belum ada catatan.'}</Kosong>}
      <PerBulan baris={hasil} batas={batas} kini={kini} akun={akun} />
      {hasil.length > batas && (
        <button type="button" class="kedua penuh" onClick={() => setBatas(batas + SEKALI)}>
          Tampilkan yang lebih lama
        </button>
      )}
    </div>
  );
}

const kelompokkan = (baris: Baris[], kunci: (b: Baris) => string): [string, Baris[]][] => {
  const m = new Map<string, Baris[]>();
  for (const b of baris) {
    const k = kunci(b);
    const isi = m.get(k);
    if (isi) isi.push(b);
    else m.set(k, [b]);
  }
  return [...m];
};

function PerBulan({ baris, batas, kini, akun }: { baris: Baris[]; batas: number; kini: string; akun: string }) {
  let sisa = batas;
  return (
    <>
      {kelompokkan(baris, (b) => b.tanggal.slice(0, 7)).map(([bulan, isi]) => {
        if (sisa <= 0) return null;
        const tampil = isi.slice(0, sisa);
        sisa -= tampil.length;
        const r = ringkas(isi);
        return (
          <section key={bulan} class="kartu bulan">
            <header>
              <h2>{labelBulan(bulan)}</h2>
              <p>
                <span>
                  Keluar <Nominal n={r.keluar} />
                </span>
                <span class="masuk">
                  Masuk <Nominal n={r.masuk} />
                </span>
              </p>
            </header>
            {kelompokkan(tampil, (b) => b.tanggal).map(([tgl, harian]) => (
              <div key={tgl} class="kelompok">
                <h3>{labelTanggal(tgl, kini)}</h3>
                {harian.map((b) => (
                  <BarisCatatan key={b.id} b={b} akun={akun || undefined} />
                ))}
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}
