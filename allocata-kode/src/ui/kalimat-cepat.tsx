import { ArrowRight, CornerDownLeft } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import { salahTransaksi } from '../inti/buku';
import { type Bacaan, bacaKalimat } from '../inti/kalimat';
import { rp } from '../inti/rupiah';
import { labelTanggal } from '../inti/tanggal';
import { idAkun, idKategori } from '../inti/tipe';
import { catat } from './aksi';
import { infoKategori, namaUjung, useHariIni, useSekali, useToko } from './kait';
import { nav } from './nav';

const LABEL = { keluar: 'Keluar', masuk: 'Masuk', transfer: 'Transfer' };

export function KalimatCepat() {
  const { data } = useToko();
  const kini = useHariIni();
  const [teks, setTeks] = useState('');
  const b = useMemo(() => bacaKalimat(teks, data, kini), [teks, data, kini]);
  const siap = !!b?.jumlah && !!b.dari && !!b.ke && !salahTransaksi({ jumlah: b.jumlah, dari: b.dari, ke: b.ke, tanggal: b.tanggal }, data);

  const lengkapi = (x: Bacaan | null) =>
    nav.buka({
      jenis: 'catat',
      isi: x
        ? { jenis: x.jenis, jumlah: x.jumlah, tanggal: x.tanggal, catatan: x.catatan, akunDari: x.dari ? idAkun(x.dari) : undefined, akunKe: x.ke ? idAkun(x.ke) : undefined, kategori: (x.dari && idKategori(x.dari)) || (x.ke && idKategori(x.ke)) || undefined }
        : undefined,
    });
  const simpan = useSekali(async () => {
    if (!siap) return lengkapi(b);
    if (await catat({ jumlah: b.jumlah!, dari: b.dari!, ke: b.ke!, tanggal: b.tanggal, catatan: b.catatan })) setTeks('');
  });

  return (
    <section class="kartu cepat" aria-label="Catat dengan satu kalimat">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void simpan();
        }}
      >
        <input type="text" aria-label="Tulis satu kalimat" placeholder="kopi 15rb gopay" enterkeyhint="done" autoComplete="off" autoCapitalize="none" value={teks} onInput={(e) => setTeks(e.currentTarget.value)} />
        <button type="submit" class="utama kotak" aria-label={siap ? 'Simpan' : 'Lengkapi di form'} disabled={!b}>
          {siap ? <CornerDownLeft size={18} /> : <ArrowRight size={18} />}
        </button>
      </form>
      {b ? (
        <div class="terbaca">
          <p>
            <span class={`jenis ${b.jenis}`}>{LABEL[b.jenis]}</span>
            <strong class={b.jumlah ? '' : 'kurang'}>{b.jumlah ? rp(b.jumlah) : 'jumlahnya berapa?'}</strong>
            <span>{rincian(b)}</span>
            {b.tanggal !== kini && <span class="tanggal">{labelTanggal(b.tanggal, kini)}</span>}
          </p>
          <button type="button" class="tautan" onClick={() => lengkapi(b)}>
            Ubah
          </button>
        </div>
      ) : (
        <p class="petunjuk">Contoh lain: "kemarin makan 20rb", "pindah 100rb bca ke gopay", "masuk 2jt uang saku".</p>
      )}
    </section>
  );
}

function rincian(b: Bacaan): string {
  const [asal, tujuan] = [b.dari && 'akun' in b.dari ? namaUjung(b.dari) : undefined, b.ke && 'akun' in b.ke ? namaUjung(b.ke) : undefined];
  if (b.jenis === 'transfer') return `${asal} ke ${tujuan}`;
  const kat = infoKategori(idKategori((b.jenis === 'keluar' ? b.ke : b.dari) ?? { akun: '' })).nama;
  return `${kat}, ${b.jenis === 'keluar' ? 'dari' : 'ke'} ${asal ?? tujuan ?? 'akun apa?'}`;
}
