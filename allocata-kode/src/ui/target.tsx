import { ArrowRightLeft, Plus } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { JENIS_AKUN } from '../inti/bawaan';
import { type KemajuanTarget, bisaDitarget, daftarTarget, kemajuanTarget } from '../inti/target';
import { hariIni, tanggalKalimat, tanggalSah } from '../inti/tanggal';
import type { Akun } from '../inti/tipe';
import { waktuBaru } from '../simpan/toko';
import { simpanRekaman } from './aksi';
import { akunAktif, akunDari, namaAkun, useHariIni, useSekali, useToko } from './kait';
import { InputRupiah, Kosong, Lembar, Nominal, Pilihan } from './komponen';
import { nav } from './nav';

const emojiAkun = (a: Akun) => a.emoji || JENIS_AKUN[a.jenis].emoji;

function Kemajuan({ k, kini }: { k: KemajuanTarget; kini: string }) {
  return (
    <>
      <div class={k.tercapai ? 'meter tercapai' : 'meter'} role="img" aria-label={`${k.target.nama}: ${k.persen}% terkumpul`}>
        <span style={{ width: `${k.persen}%` }} />
      </div>
      <small>
        <Nominal n={k.terkumpul} /> dari <Nominal n={k.target.jumlah} />
      </small>
      {k.target.tenggat && !k.tercapai && (
        <small class="tenggat">
          {k.lewat ? 'Lewat tenggat ' : 'Sampai '}
          {tanggalKalimat(k.target.tenggat, kini)}
          {k.perBulan && (
            <>
              , sisihkan <Nominal n={k.perBulan} /> per bulan
            </>
          )}
        </small>
      )}
    </>
  );
}

export function KartuTarget({ kini }: { kini: string }) {
  const { data, buku } = useToko();
  const daftar = daftarTarget(data, buku, kini);
  const bisaTambah = data.akun.some((a) => bisaDitarget(a) && !a.target);
  return (
    <section class="kartu">
      <header class="kartu-kepala">
        <h2>Target tabungan</h2>
        {bisaTambah && (
          <button type="button" class="tautan" onClick={() => nav.buka({ jenis: 'target' })}>
            <Plus size={15} /> Target
          </button>
        )}
      </header>
      {daftar.map((k) => (
        <button key={k.akun.id} type="button" class="baris jatah target" onClick={() => nav.buka({ jenis: 'target', akunId: k.akun.id })}>
          <span class="bulat" aria-hidden="true">
            {emojiAkun(k.akun)}
          </span>
          <span class="baris-isi">
            <strong>
              {k.target.nama}
              <small> · {k.target.nama === k.akun.nama && k.akun.induk ? akunDari(k.akun.induk)?.nama : namaAkun(k.akun)}</small>
            </strong>
            <Kemajuan k={k} kini={kini} />
          </span>
          <span class={k.tercapai ? 'baris-nominal masuk' : 'baris-nominal'}>
            {k.tercapai ? '🎉' : `${k.persen}%`}
          </span>
        </button>
      ))}
      {!daftar.length && <Kosong emoji="🐷">Pasang target di akun atau kantong tempat kamu menabung. Kemajuannya mengikuti saldonya sendiri.</Kosong>}
    </section>
  );
}

/** Kemajuan target di lembar akunnya. */
export function TargetAkun({ a }: { a: Akun }) {
  const { buku } = useToko();
  const kini = useHariIni();
  const k = kemajuanTarget(a, buku, kini);
  if (!k) return null;
  return (
    <button type="button" class="target-akun" onClick={() => nav.buka({ jenis: 'target', akunId: a.id })}>
      <strong>
        🎯 {k.target.nama} <span>{k.persen}%</span>
      </strong>
      <Kemajuan k={k} kini={kini} />
    </button>
  );
}

export function LembarTarget({ akunId }: { akunId?: string }) {
  const { data, buku } = useToko();
  const kini = useHariIni();
  const lama = akunDari(akunId);
  const pilihan = akunAktif().filter((a) => bisaDitarget(a) && !a.target);
  const [id, setId] = useState(akunId ?? (pilihan.find((a) => a.kantong === 'nabung') ?? pilihan[0])?.id);
  const [nama, setNama] = useState(lama?.target?.nama ?? '');
  const [jumlah, setJumlah] = useState<number | null>(lama?.target?.jumlah ?? null);
  const [tenggat, setTenggat] = useState(lama?.target?.tenggat ?? '');
  const [salah, setSalah] = useState<string | null>(null);
  const a = data.akun.find((x) => x.id === id);

  const simpan = useSekali(async () => {
    // Nama kosong mengikuti nama kantongnya, karena kantong biasanya sudah dinamai sesuai tujuannya.
    const n = nama.trim() || a?.nama || '';
    const masalah = !a ? 'Pilih tempat menabungnya dulu.' : !jumlah ? 'Isi jumlah targetnya dulu.' : tenggat && !tanggalSah(tenggat) ? 'Tanggal tenggatnya belum benar.' : tenggat && tenggat !== lama?.target?.tenggat && tenggat <= hariIni() ? 'Tenggatnya harus setelah hari ini.' : null;
    setSalah(masalah);
    if (masalah || !(await simpanRekaman({ koleksi: 'akun', simpan: { ...a!, target: { nama: n, jumlah: jumlah!, ...(tenggat && { tenggat }) }, diubah: waktuBaru() } }, `Target ${n} disimpan.`))) return false;
    nav.mundur();
    return true;
  });
  const hapus = useSekali(async () => {
    if (!a?.target) return false;
    const { target, ...sisa } = a;
    if (!(await simpanRekaman({ koleksi: 'akun', simpan: { ...sisa, diubah: waktuBaru() } }, `Target ${target.nama} dihapus. Uangnya tetap di ${namaAkun(a)}.`))) return false;
    nav.mundur();
    return true;
  });
  const k = lama && kemajuanTarget(lama, buku, kini);

  return (
    <Lembar
      judul={lama ? `Target ${lama.target?.nama ?? ''}` : 'Target baru'}
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <>
          {lama?.target && (
            <button type="button" class="kedua bahaya" onClick={hapus}>
              Hapus target
            </button>
          )}
          <button type="submit" form="form-target" class="utama">
            Simpan
          </button>
        </>
      }
    >
      <form
        id="form-target"
        onSubmit={(e) => {
          e.preventDefault();
          void simpan();
        }}
      >
        {k && (
          <div class="target-akun">
            <strong>
              {emojiAkun(k.akun)} {namaAkun(k.akun)} <span>{k.persen}%</span>
            </strong>
            <Kemajuan k={k} kini={kini} />
          </div>
        )}
        {k && !k.tercapai && (
          <button type="button" class="kedua penuh" onClick={() => nav.buka({ jenis: 'catat', isi: { jenis: 'transfer', jumlah: null, akunKe: k.akun.id } })}>
            <ArrowRightLeft size={16} /> Setor ke target ini
          </button>
        )}
        {!lama && <Pilihan nama="akun-target" label="Menabung di" opsi={pilihan.map((x) => ({ id: x.id, label: namaAkun(x), emoji: emojiAkun(x) }))} nilai={id} ubah={setId} />}
        <div class="bidang">
          <label for="nama-target">Nama target</label>
          <input id="nama-target" type="text" maxLength={40} autoComplete="off" placeholder={a?.nama ?? 'Beli laptop'} value={nama} onInput={(e) => setNama(e.currentTarget.value)} />
        </div>
        <div class="bidang">
          <label for="jumlah-target">Uang yang mau dikumpulkan</label>
          <InputRupiah id="jumlah-target" nilai={jumlah} ubah={setJumlah} besar />
        </div>
        <div class="bidang">
          <label for="tenggat">Tenggat, boleh kosong</label>
          <input id="tenggat" type="date" value={tenggat} onInput={(e) => setTenggat(e.currentTarget.value)} />
        </div>
        {!lama && <p class="petunjuk">Seluruh saldo di tempat itu dihitung sebagai tabungannya, jadi satu akun atau kantong hanya untuk satu target.</p>}
      </form>
    </Lembar>
  );
}
