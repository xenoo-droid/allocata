import { useState } from 'preact/hooks';
import { drafBunga } from '../inti/bunga';
import { rp } from '../inti/rupiah';
import { tanggalKalimat } from '../inti/tanggal';
import { catatBungaBulanan, lewatiBunga } from './aksi';
import { namaAkun, useHariIni, useSekali, useToko } from './kait';
import { InputRupiah, Lembar } from './komponen';
import { nav } from './nav';

/** Membetulkan perkiraan bunga bulanan sesuai yang benar-benar masuk di aplikasi banknya. */
export function LembarBunga({ id, tanggal }: { id: string; tanggal: string }) {
  const { data } = useToko();
  const kini = useHariIni();
  const [draf] = useState(() => drafBunga(data, kini).find((d) => d.akun.id === id && d.tanggal === tanggal));
  const [isi, setIsi] = useState<Record<string, number | null>>(() => Object.fromEntries((draf?.isi ?? []).map((x) => [x.akun.id, x.jumlah || null])));
  const simpan = useSekali(async (lewati: boolean) => {
    const beres = await (lewati ? lewatiBunga(draf!) : catatBungaBulanan(draf!, draf!.isi.map((x) => ({ ...x, jumlah: isi[x.akun.id] ?? 0 }))));
    if (beres) nav.mundur();
    return beres;
  });
  if (!draf) return null;
  const total = Object.values(isi).reduce<number>((n, x) => n + (x ?? 0), 0);
  return (
    <Lembar
      judul={`Bunga ${draf.akun.nama}`}
      tutup={nav.mundur}
      kaki={
        <>
          <button type="button" class="kedua" onClick={() => void simpan(true)}>
            Lewati
          </button>
          <button type="submit" form="form-bunga" class="utama" disabled={!total}>
            Catat {rp(total)}
          </button>
        </>
      }
    >
      <form
        id="form-bunga"
        onSubmit={(e) => {
          e.preventDefault();
          void simpan(false);
        }}
      >
        <p class="petunjuk">Masuk {tanggalKalimat(draf.tanggal, kini)}. Angkanya perkiraan setelah pajak, jadi samakan dengan yang tertulis di aplikasi banknya.</p>
        {draf.isi.map((x) => (
          <div key={x.akun.id} class="bidang">
            <label for={`bunga-${x.akun.id}`}>{namaAkun(x.akun)}</label>
            <InputRupiah id={`bunga-${x.akun.id}`} nilai={isi[x.akun.id]} ubah={(n) => setIsi((s) => ({ ...s, [x.akun.id]: n }))} />
          </div>
        ))}
      </form>
    </Lembar>
  );
}
