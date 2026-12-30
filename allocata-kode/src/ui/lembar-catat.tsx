import { Trash2 } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { salahTransaksi } from '../inti/buku';
import { JENIS_AKUN } from '../inti/bawaan';
import { akunBiasa, tebakKategori } from '../inti/kalimat';
import { rp } from '../inti/rupiah';
import { geser, hariIni, tanggalSah } from '../inti/tanggal';
import { type Akun, type Arah, type Favorit, type JenisCatatan, type Transaksi, type Ujung, idAkun, idKategori, jenisCatatan } from '../inti/tipe';
import { waktuBaru } from '../simpan/toko';
import { catat, hapusTransaksi, operasiFavorit, simpanRekaman, ubahTransaksi } from './aksi';
import { akunAktif, akunDari, kategoriAktif, namaAkun, useSekali, useToko } from './kait';
import { InputRupiah, Lembar, Pilihan } from './komponen';
import { type Isian, nav } from './nav';

const tutup = (): true => {
  nav.mundur();
  return true;
};

const isianDari = (t: Pick<Transaksi, 'dari' | 'ke' | 'jumlah'>, catatan: string, tanggal?: string): Isian => ({
  jenis: jenisCatatan(t), jumlah: t.jumlah, akunDari: idAkun(t.dari), akunKe: idAkun(t.ke), kategori: idKategori(t.dari) ?? idKategori(t.ke), catatan, tanggal,
});

export function LembarCatat({ id, isi }: { id?: string; isi?: Isian }) {
  const { data } = useToko();
  const lama = data.transaksi.find((t) => t.id === id);
  if (id && !lama) return null;
  return <Form key={id ?? 'baru'} transaksi={lama} awal={lama ? isianDari(lama, lama.catatan, lama.tanggal) : isi} />;
}

export function LembarFavorit({ id }: { id?: string }) {
  const { data } = useToko();
  const lama = data.favorit.find((f) => f.id === id);
  if (id && !lama) return null;
  return <Form key={id ?? 'baru'} sebagaiFavorit favorit={lama} awal={lama && isianDari(lama, lama.nama)} />;
}

function Form({ transaksi, favorit, sebagaiFavorit, awal }: { transaksi?: Transaksi; favorit?: Favorit; sebagaiFavorit?: boolean; awal?: Isian }) {
  const { data } = useToko();
  const kini = hariIni();
  const [jenis, setJenis] = useState<JenisCatatan>(awal?.jenis ?? 'keluar');
  const [jumlah, setJumlah] = useState(awal?.jumlah ?? null);
  const [dari, setDari] = useState(awal?.akunDari ?? akunBiasa(data, awal?.jenis === 'transfer' ? 'transfer' : 'keluar'));
  const [ke, setKe] = useState(awal?.akunKe ?? (awal?.jenis === 'masuk' ? akunBiasa(data, 'masuk') : undefined));
  const [kategori, setKategori] = useState<Partial<Record<Arah, string>>>(awal?.kategori && awal.jenis !== 'transfer' ? { [awal.jenis]: awal.kategori } : {});
  const [dipilih, setDipilih] = useState(!!awal?.kategori);
  const [catatan, setCatatan] = useState(awal?.catatan ?? '');
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? kini);
  const [jadiFavorit, setJadiFavorit] = useState(false);
  const [salah, setSalah] = useState<string | null>(null);

  // Akun atau kategori yang sudah diarsipkan tetap tampil selama catatan ini memakainya.
  const opsiAkun = (terpakai?: string) => {
    // Emas dan reksa dana tidak bisa dipakai belanja langsung. Harus dijual dulu, lewat transfer.
    const aktif = akunAktif().filter((a) => jenis !== 'keluar' || a.jenis !== 'investasi' || a.id === terpakai);
    const x = akunDari(terpakai);
    return (x?.arsip ? [...aktif, x] : aktif).map((a: Akun) => ({ id: a.id, label: namaAkun(a), emoji: a.emoji || JENIS_AKUN[a.jenis].emoji }));
  };
  const opsiKategori = (arah: Arah) => {
    const aktif = kategoriAktif(arah);
    const x = data.kategori.find((k) => k.id === awal?.kategori && k.arsip && k.arah === arah);
    return (x ? [...aktif, x] : aktif).map((k) => ({ id: k.id, label: k.nama, emoji: k.emoji }));
  };
  const arah: Arah = jenis === 'masuk' ? 'masuk' : 'keluar';

  const gantiJenis = (j: JenisCatatan) => {
    setJenis(j);
    setSalah(null);
    if (j === 'masuk' && !ke) setKe(akunBiasa(data, 'masuk'));
    // Akun yang tidak ditawarkan untuk jenis ini tidak boleh ikut tersimpan diam-diam.
    const tidakBisa = j === 'keluar' && dari !== awal?.akunDari && akunDari(dari)?.jenis === 'investasi';
    if (j !== 'masuk' && (!dari || tidakBisa)) setDari(akunBiasa(data, j));
    if (j === 'transfer' && ke === dari) setKe(undefined);
  };
  const gantiDari = (id: string) => {
    setDari(id);
    if (jenis === 'transfer' && id === ke) setKe(undefined);
  };
  const gantiCatatan = (c: string) => {
    setCatatan(c);
    if (dipilih || jenis === 'transfer') return;
    const t = tebakKategori(c, arah, data);
    setKategori({ ...kategori, [arah]: t.yakin ? t.id : undefined });
  };

  const ujung = (): { dari: Ujung; ke: Ujung } => {
    const kat = { kategori: kategori[arah] ?? '' };
    return jenis === 'keluar' ? { dari: { akun: dari ?? '' }, ke: kat } : jenis === 'masuk' ? { dari: kat, ke: { akun: ke ?? '' } } : { dari: { akun: dari ?? '' }, ke: { akun: ke ?? '' } };
  };

  const simpan = useSekali(async () => {
    const isi = { jumlah: jumlah ?? 0, tanggal, catatan, ...ujung() };
    const masalahTanggal = !tanggalSah(tanggal) ? 'Pilih tanggalnya dulu.' : tanggal > hariIni() ? 'Tanggalnya tidak boleh setelah hari ini.' : null;
    const masalah = masalahTanggal ?? salahTransaksi(isi, data) ?? (sebagaiFavorit && !catatan.trim() ? 'Beri nama favoritnya dulu.' : null);
    setSalah(masalah);
    if (masalah) return false;
    const nama = catatan.trim();
    if (sebagaiFavorit) {
      const isiFavorit = { nama, jumlah: isi.jumlah, dari: isi.dari, ke: isi.ke };
      if (await simpanRekaman(favorit ? { koleksi: 'favorit', simpan: { ...favorit, ...isiFavorit, diubah: waktuBaru() } } : operasiFavorit(isiFavorit), `Favorit ${nama} disimpan.`)) return tutup();
      return false;
    }
    const tambahan = jadiFavorit ? [operasiFavorit({ nama: nama || (jenis === 'transfer' ? 'Transfer' : (data.kategori.find((k) => k.id === kategori[arah])?.nama ?? '')), jumlah: isi.jumlah, dari: isi.dari, ke: isi.ke })] : [];
    if (await (transaksi ? ubahTransaksi(transaksi, isi, tambahan) : catat(isi, tambahan))) return tutup();
    return false;
  });
  const hapus = useSekali(async () => {
    if (transaksi ? await hapusTransaksi(transaksi) : favorit && (await simpanRekaman({ koleksi: 'favorit', hapus: favorit.id }, `Favorit ${favorit.nama} dihapus.`))) return tutup();
    return false;
  });

  const asalUtang = jenis === 'keluar' && akunDari(dari)?.jenis === 'utang';
  // Untuk keluar dan masuk, catatan ditaruh di atas karena kategorinya terpilih sendiri dari sana.
  const bidangCatatan = (
    <div class="bidang">
      <label for="catatan">{sebagaiFavorit ? 'Nama favorit' : 'Catatan'}</label>
      <input id="catatan" type="text" maxLength={120} autoComplete="off" placeholder={sebagaiFavorit ? 'Warteg' : jenis === 'transfer' ? 'Boleh kosong' : 'Makan siang warteg'} value={catatan} onInput={(e) => gantiCatatan(e.currentTarget.value)} />
    </div>
  );
  const judul = sebagaiFavorit ? (favorit ? 'Ubah favorit' : 'Favorit baru') : transaksi ? 'Ubah catatan' : 'Catat';
  return (
    <Lembar
      judul={judul}
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <>
          {(transaksi || favorit) && (
            <button type="button" class="kedua bahaya" onClick={hapus}>
              <Trash2 size={17} /> Hapus
            </button>
          )}
          <button type="submit" form="form-catat" class="utama">
            Simpan
          </button>
        </>
      }
    >
      <form
        id="form-catat"
        onSubmit={(e) => {
          e.preventDefault();
          void simpan();
        }}
      >
        <Pilihan nama="jenis" label="Jenis" bentuk="ruas" nilai={jenis} ubah={(x) => gantiJenis(x as JenisCatatan)} opsi={[{ id: 'keluar', label: 'Keluar' }, { id: 'masuk', label: 'Masuk' }, { id: 'transfer', label: 'Transfer' }]} />
        <div class="bidang">
          <label for="jumlah">Jumlah</label>
          <InputRupiah id="jumlah" nilai={jumlah} ubah={setJumlah} besar autofocus={!transaksi} />
          <div class="tambah lima">
            {[5, 10, 20, 50, 100].map((r) => (
              <button key={r} type="button" onClick={() => setJumlah((j) => (j ?? 0) + r * 1000)}>
                +{r}rb
              </button>
            ))}
          </div>
        </div>
        {jenis !== 'transfer' && bidangCatatan}
        {jenis !== 'masuk' && <Pilihan nama="dari" label="Dari akun" opsi={opsiAkun(awal?.akunDari)} nilai={dari} ubah={gantiDari} />}
        {asalUtang && <p class="petunjuk">Tercatat penuh sebagai pengeluaran, dan utang {akunDari(dari)?.nama} bertambah.</p>}
        {jenis !== 'keluar' && <Pilihan nama="ke" label="Ke akun" opsi={opsiAkun(awal?.akunKe).filter((o) => jenis === 'masuk' || o.id !== dari)} nilai={ke} ubah={setKe} />}
        {jenis !== 'transfer' && (
          <Pilihan
            nama="kategori"
            label="Kategori"
            bentuk="petak"
            opsi={opsiKategori(arah)}
            nilai={kategori[arah]}
            ubah={(x) => {
              setKategori({ ...kategori, [arah]: x });
              setDipilih(true);
            }}
          />
        )}
        {jenis === 'transfer' && bidangCatatan}
        {!sebagaiFavorit && (
          <div class="bidang">
            <label for="tanggal">Tanggal</label>
            <div class="tanggal-baris">
              {[
                ['Hari ini', kini],
                ['Kemarin', geser(kini, -1)],
              ].map(([l, t]) => (
                <button key={t} type="button" aria-pressed={tanggal === t} onClick={() => setTanggal(t)}>
                  {l}
                </button>
              ))}
              <input id="tanggal" type="date" max={kini} value={tanggal} onInput={(e) => setTanggal(e.currentTarget.value)} />
            </div>
          </div>
        )}
        {!sebagaiFavorit && (
          <label class="centang">
            <input type="checkbox" checked={jadiFavorit} onChange={(e) => setJadiFavorit(e.currentTarget.checked)} />
            <span>Simpan juga sebagai favorit{jumlah ? `, ${rp(jumlah)}` : ''}</span>
          </label>
        )}
      </form>
    </Lembar>
  );
}
