import { Trash2 } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { salahTransaksi } from '../inti/buku';
import { JENIS_AKUN } from '../inti/bawaan';
import { akunBiasa, tebakKategori } from '../inti/kalimat';
import { rp } from '../inti/rupiah';
import { bagiCicilan, pembayaran } from '../inti/tagihan';
import { hariIni, keDate, tanggalBulan, tanggalSah, tanggalKalimat } from '../inti/tanggal';
import { type Akun, type Tagihan, type Ujung, type Ulang, idAkun, idKategori } from '../inti/tipe';
import type { Operasi } from '../simpan/gudang';
import { rekamanBaru, waktuBaru } from '../simpan/toko';
import { bayarTagihan, kategoriBiaya, lewatiTagihan, simpanRekaman } from './aksi';
import { akunAktif, akunDari, infoKategori, kategoriAktif, namaAkun, useSekali, useToko } from './kait';
import { InputRupiah, Lembar, Pilihan } from './komponen';
import { nav } from './nav';

const tutup = (beres: boolean): boolean => {
  if (beres) nav.mundur();
  return beres;
};
const opsiAkun = (a: Akun[]) => a.map((x) => ({ id: x.id, label: namaAkun(x), emoji: x.emoji || JENIS_AKUN[x.jenis].emoji }));
const pembayar = (terpakai?: string) => akunAktif().filter((a) => (a.jenis !== 'utang' && a.jenis !== 'investasi') || a.id === terpakai);
const bilangan = (s: string) => (/^\d{1,3}$/.test(s) ? Number(s) : 0);

/** Tanggal jatuh tempo dan jaraknya. Tanggal 31 tetap diingat walau bulan pertamanya lebih pendek. */
function ulangDari(jenis: string, berikutnya: string, panjang: string): Ulang {
  return jenis === 'bulan' ? { jenis: 'bulan', tanggal: keDate(berikutnya).getDate() } : { jenis: 'hari', panjang: jenis === 'minggu' ? 7 : bilangan(panjang) };
}

export function LembarTagihan({ id }: { id?: string }) {
  const { data } = useToko();
  const lama = data.tagihan.find((t) => t.id === id);
  const keUtang = lama && idAkun(lama.ke) !== undefined;
  const [nama, setNama] = useState(lama?.nama ?? '');
  const [jumlah, setJumlah] = useState<number | null>(lama?.jumlah ?? null);
  const [bunga, setBunga] = useState<number | null>(lama?.bunga || null);
  const [dari, setDari] = useState((lama && idAkun(lama.dari)) ?? akunBiasa(data, 'keluar'));
  const [ke, setKe] = useState<string | undefined>(lama && !keUtang ? idKategori(lama.ke) : undefined);
  const [dipilih, setDipilih] = useState(!!lama);
  const [jenis, setJenis] = useState(!lama || lama.ulang.jenis === 'bulan' ? 'bulan' : lama.ulang.panjang === 7 ? 'minggu' : 'hari');
  const [panjang, setPanjang] = useState(lama?.ulang.jenis === 'hari' ? String(lama.ulang.panjang) : '30');
  const [berikutnya, setBerikutnya] = useState(lama?.berikutnya ?? hariIni());
  const [kali, setKali] = useState(lama?.sisaKali ? String(lama.sisaKali) : '');
  const [salah, setSalah] = useState<string | null>(null);

  const gantiNama = (n: string) => {
    setNama(n);
    if (dipilih) return;
    const t = tebakKategori(n, 'keluar', data);
    setKe(t.yakin ? t.id : undefined);
  };
  const simpan = useSekali(async () => {
    const n = nama.trim();
    const tujuan: Ujung = keUtang ? lama.ke : { kategori: ke ?? '' };
    const masalah = !n
      ? 'Beri nama tagihannya dulu.'
      : !tanggalSah(berikutnya)
        ? 'Pilih tanggal jatuh temponya dulu.'
        : jenis === 'hari' && !bilangan(panjang)
          ? 'Isi berapa hari sekali.'
          : kali.trim() && !bilangan(kali.trim())
            ? 'Isi berapa kali lagi dengan angka, atau kosongkan.'
            : salahTransaksi({ jumlah: jumlah ?? 0, dari: { akun: dari ?? '' }, ke: tujuan, tanggal: berikutnya }, data);
    setSalah(masalah);
    if (masalah) return false;
    // Tanggal 31 yang sedang jatuh di tanggal 28 tidak boleh berubah jadi 28 hanya karena namanya diedit.
    const ulang = lama && berikutnya === lama.berikutnya && jenis === 'bulan' && lama.ulang.jenis === 'bulan' ? lama.ulang : ulangDari(jenis, berikutnya, panjang);
    const { terakhir, ...sisanya } = lama ?? ({ ...rekamanBaru(), arsip: false } as Partial<Tagihan> & ReturnType<typeof rekamanBaru>);
    const tetapSama = lama && lama.jumlah === jumlah && lama.bunga === (bunga ?? 0) && String(lama.sisaKali ?? '') === kali.trim();
    const t: Tagihan = { ...sisanya, arsip: false, nama: n, jumlah: jumlah!, bunga: bunga ?? 0, dari: { akun: dari! }, ke: tujuan, ulang, berikutnya, sisaKali: kali.trim() ? bilangan(kali.trim()) : null, diubah: waktuBaru(), ...(tetapSama && terakhir && { terakhir }) };
    return tutup(await simpanRekaman({ koleksi: 'tagihan', simpan: t }, `${n} disimpan. Drafnya muncul ${tanggalKalimat(berikutnya)}.`));
  });
  const hapus = useSekali(async () => tutup(await simpanRekaman({ koleksi: 'tagihan', hapus: lama!.id }, `${lama!.nama} dihapus. Catatan pembayarannya tetap ada.`)));
  if (id && !lama) return null;
  return (
    <Lembar
      judul={lama ? 'Ubah tagihan' : 'Tagihan rutin baru'}
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <>
          {lama && (
            <button type="button" class="kedua bahaya" onClick={hapus}>
              <Trash2 size={17} /> Hapus
            </button>
          )}
          <button type="submit" form="form-tagihan" class="utama">
            Simpan
          </button>
        </>
      }
    >
      <form
        id="form-tagihan"
        onSubmit={(e) => {
          e.preventDefault();
          void simpan();
        }}
      >
        <div class="bidang">
          <label for="nama-tagihan">Nama</label>
          <input id="nama-tagihan" type="text" maxLength={60} autoComplete="off" autofocus={!lama} placeholder="Kos" value={nama} onInput={(e) => gantiNama(e.currentTarget.value)} />
        </div>
        <div class="bidang">
          <label for="jumlah-tagihan">{keUtang ? 'Pokok tiap pembayaran' : 'Jumlah'}</label>
          <InputRupiah id="jumlah-tagihan" nilai={jumlah} ubah={setJumlah} besar />
        </div>
        {keUtang && (
          <div class="bidang">
            <label for="bunga-tagihan">Bunga dan biaya tiap pembayaran</label>
            <InputRupiah id="bunga-tagihan" nilai={bunga} ubah={setBunga} />
          </div>
        )}
        <Pilihan nama="ulang" label="Berulang" bentuk="keping" nilai={jenis} ubah={setJenis} opsi={[{ id: 'bulan', label: 'Tiap bulan' }, { id: 'minggu', label: 'Tiap minggu' }, { id: 'hari', label: 'Tiap sekian hari' }]} />
        {jenis === 'hari' && (
          <div class="bidang">
            <label for="panjang-tagihan">Berapa hari sekali</label>
            <input id="panjang-tagihan" type="number" inputMode="numeric" min={1} max={366} value={panjang} onInput={(e) => setPanjang(e.currentTarget.value)} />
          </div>
        )}
        <div class="dua-bidang">
          <div class="bidang">
            <label for="berikutnya">Jatuh tempo berikutnya</label>
            <input id="berikutnya" type="date" value={berikutnya} onInput={(e) => setBerikutnya(e.currentTarget.value)} />
          </div>
          <div class="bidang">
            <label for="kali">Berapa kali lagi</label>
            <input id="kali" type="text" inputMode="numeric" autoComplete="off" placeholder="Terus" value={kali} onInput={(e) => setKali(e.currentTarget.value)} />
          </div>
        </div>
        <Pilihan nama="dari-tagihan" label="Dibayar dari" opsi={opsiAkun(akunAktif().filter((a) => a.jenis !== 'investasi' && a.id !== (keUtang ? idAkun(lama.ke) : undefined)))} nilai={dari} ubah={setDari} />
        {keUtang ? (
          <p class="petunjuk">Pokoknya mengurangi utang {akunDari(idAkun(lama.ke))?.nama}. Yang dihitung pengeluaran saat membayar hanya bunga dan biayanya.</p>
        ) : (
          <Pilihan
            nama="kategori-tagihan"
            label="Kategori"
            bentuk="petak"
            opsi={kategoriAktif('keluar').map((k) => ({ id: k.id, label: k.nama, emoji: k.emoji }))}
            nilai={ke}
            ubah={(x) => {
              setKe(x);
              setDipilih(true);
            }}
          />
        )}
      </form>
    </Lembar>
  );
}

export function LembarBayar({ id }: { id: string }) {
  const { data } = useToko();
  const t = data.tagihan.find((x) => x.id === id);
  const p = t && pembayaran(t);
  const kini = hariIni();
  const [jumlah, setJumlah] = useState<number | null>(p?.jumlah ?? null);
  const [bunga, setBunga] = useState<number | null>(p?.bunga ?? null);
  const [dari, setDari] = useState(t && idAkun(t.dari));
  const [tanggal, setTanggal] = useState(kini);
  const [salah, setSalah] = useState<string | null>(null);
  const bayar = useSekali(async () => {
    const isi = { tanggal, jumlah: jumlah ?? 0, bunga: bunga ?? 0, dari: { akun: dari ?? '' } };
    const masalah = !tanggalSah(tanggal) || tanggal > kini ? 'Pilih tanggal bayarnya, hari ini atau sebelumnya.' : akunDari(dari)?.arsip !== false ? 'Pilih akunnya dulu.' : salahTransaksi({ ...isi, ke: t!.ke }, data);
    setSalah(masalah);
    return masalah ? false : tutup(await bayarTagihan(t!, isi));
  });
  const lewati = useSekali(async () => tutup(await lewatiTagihan(t!)));
  if (!t) return null;
  const cicilan = idAkun(t.ke) !== undefined;
  return (
    <Lembar
      judul={t.nama}
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <>
          <button type="button" class="kedua" onClick={lewati}>
            Lewati
          </button>
          <button type="submit" form="form-bayar" class="utama">
            Sudah dibayar
          </button>
        </>
      }
    >
      <form
        id="form-bayar"
        onSubmit={(e) => {
          e.preventDefault();
          void bayar();
        }}
      >
        <p class="petunjuk">Jatuh tempo {tanggalKalimat(t.berikutnya, kini)}. Perubahan di sini hanya untuk pembayaran kali ini.</p>
        <div class="bidang">
          <label for="jumlah-bayar">{cicilan ? 'Pokok' : 'Jumlah'}</label>
          <InputRupiah id="jumlah-bayar" nilai={jumlah} ubah={setJumlah} besar />
        </div>
        {(cicilan || t.bunga > 0) && (
          <div class="bidang">
            <label for="bunga-bayar">Bunga, biaya, atau denda</label>
            <InputRupiah id="bunga-bayar" nilai={bunga} ubah={setBunga} />
            {kategoriBiaya() && <small>Tercatat sebagai pengeluaran {infoKategori(kategoriBiaya()).nama}.</small>}
          </div>
        )}
        <Pilihan nama="dari-bayar" label="Dari akun" opsi={opsiAkun(pembayar(dari).filter((a) => a.id !== idAkun(t.ke)))} nilai={dari} ubah={setDari} />
        <div class="bidang">
          <label for="tanggal-bayar">Tanggal bayar</label>
          <input id="tanggal-bayar" type="date" max={kini} value={tanggal} onInput={(e) => setTanggal(e.currentTarget.value)} />
        </div>
      </form>
    </Lembar>
  );
}

export function LembarCicilan() {
  const { data } = useToko();
  const kini = hariIni();
  const utang = akunAktif().filter((a) => a.jenis === 'utang');
  const [nama, setNama] = useState('');
  const [harga, setHarga] = useState<number | null>(null);
  const [muka, setMuka] = useState<number | null>(null);
  const [kali, setKali] = useState('');
  const [perBulan, setPerBulan] = useState<number | null>(null);
  const [kategori, setKategori] = useState<string | undefined>();
  const [dipilih, setDipilih] = useState(false);
  const [paylater, setPaylater] = useState(utang[0]?.id ?? 'baru');
  const [namaUtang, setNamaUtang] = useState('');
  const [dari, setDari] = useState(akunBiasa(data, 'transfer'));
  const [tempo, setTempo] = useState(tanggalBulan(kini, 1, keDate(kini).getDate()));
  const [salah, setSalah] = useState<string | null>(null);

  const pokok = (harga ?? 0) - (muka ?? 0);
  const n = bilangan(kali.trim());
  const rata = n && pokok > 0 ? Math.ceil(pokok / n) : null;
  const bayar = perBulan ?? rata;
  const bagi = n && bayar && pokok > 0 ? bagiCicilan(pokok, n, bayar) : null;
  const bunga = bagi ? bagi.bunga * (n - 1) + bagi.terakhir!.bunga : 0;

  const gantiNama = (x: string) => {
    setNama(x);
    if (dipilih) return;
    const t = tebakKategori(x, 'keluar', data);
    setKategori(t.yakin ? t.id : undefined);
  };
  const simpan = useSekali(async () => {
    const barang = nama.trim();
    const baru = namaUtang.trim();
    const masalah = !barang
      ? 'Tulis barangnya dulu.'
      : !harga
        ? 'Isi harganya dulu.'
        : pokok <= 0
          ? 'Uang mukanya harus lebih kecil dari harganya.'
          : !n
            ? 'Isi berapa kali cicilannya.'
            : !bagi
              ? `Cicilannya belum menutup harga. Paling sedikit ${rp(rata!)} per bulan.`
              : !kategori
                ? 'Pilih kategorinya dulu.'
                : paylater === 'baru' && !baru
                  ? 'Beri nama paylater atau tempat cicilannya dulu.'
                  : paylater === 'baru' && data.akun.some((a) => a.nama.toLowerCase() === baru.toLowerCase())
                    ? 'Sudah ada akun dengan nama itu.'
                    : !dari
                      ? 'Pilih akun pembayarnya dulu.'
                      : !tanggalSah(tempo) || tempo < kini
                        ? 'Pilih jatuh tempo pertamanya, hari ini atau sesudahnya.'
                        : null;
    setSalah(masalah);
    if (masalah) return false;
    const ops: Operasi[] = [];
    let idUtang = paylater;
    if (paylater === 'baru') {
      const akun: Akun = { ...rekamanBaru(), nama: baru, jenis: 'utang', emoji: JENIS_AKUN.utang.emoji, saldoAwal: 0, tanggalAwal: kini, urutan: Math.max(0, ...data.akun.map((a) => a.urutan)) + 1, arsip: false };
      ops.push({ koleksi: 'akun', simpan: akun });
      idUtang = akun.id;
    }
    const beli = { tanggal: kini, ke: { kategori: kategori! } };
    ops.push({ koleksi: 'transaksi', simpan: { ...rekamanBaru(), ...beli, jumlah: pokok, dari: { akun: idUtang }, catatan: barang } });
    if (muka) ops.push({ koleksi: 'transaksi', simpan: { ...rekamanBaru(), ...beli, jumlah: muka, dari: { akun: dari! }, catatan: `Uang muka ${barang}` } });
    const t: Tagihan = { ...rekamanBaru(), nama: `Cicilan ${barang}`, ...bagi!, dari: { akun: dari! }, ke: { akun: idUtang }, ulang: ulangDari('bulan', tempo, ''), berikutnya: tempo, sisaKali: n, arsip: false };
    if (n === 1) Object.assign(t, bagi!.terakhir);
    ops.push({ koleksi: 'tagihan', simpan: t });
    return tutup(await simpanRekaman(ops, `${barang} ${rp(harga!)} tercatat. Cicilan pertama ${tanggalKalimat(tempo)}.`));
  });
  return (
    <Lembar
      judul="Beli dengan cicilan"
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <button type="submit" form="form-cicilan" class="utama">
          Simpan
        </button>
      }
    >
      <form
        id="form-cicilan"
        onSubmit={(e) => {
          e.preventDefault();
          void simpan();
        }}
      >
        <div class="bidang">
          <label for="barang">Barang</label>
          <input id="barang" type="text" maxLength={50} autoComplete="off" autofocus placeholder="HP baru" value={nama} onInput={(e) => gantiNama(e.currentTarget.value)} />
        </div>
        <div class="bidang">
          <label for="harga">Harga tanpa bunga</label>
          <InputRupiah id="harga" nilai={harga} ubah={setHarga} besar />
        </div>
        <div class="dua-bidang">
          <div class="bidang">
            <label for="kali-cicilan">Berapa kali</label>
            <input id="kali-cicilan" type="text" inputMode="numeric" autoComplete="off" placeholder="6" value={kali} onInput={(e) => setKali(e.currentTarget.value)} />
          </div>
          <div class="bidang">
            <label for="per-bulan">Bayar per bulan</label>
            <InputRupiah id="per-bulan" nilai={perBulan} ubah={setPerBulan} placeholder={rata ? rp(rata).slice(3) : '0'} />
          </div>
        </div>
        {bagi && (
          <p class="petunjuk" role="status">
            {bunga > 0 ? `Totalnya ${rp(pokok + bunga)}, termasuk bunga dan biaya ${rp(bunga)}.` : 'Tanpa bunga.'}
          </p>
        )}
        <div class="dua-bidang">
          <div class="bidang">
            <label for="muka">Uang muka</label>
            <InputRupiah id="muka" nilai={muka} ubah={setMuka} placeholder="Tidak ada" />
          </div>
          <div class="bidang">
            <label for="tempo">Jatuh tempo pertama</label>
            <input id="tempo" type="date" min={kini} value={tempo} onInput={(e) => setTempo(e.currentTarget.value)} />
          </div>
        </div>
        <Pilihan nama="paylater" label="Dicicil lewat" opsi={[...opsiAkun(utang), { id: 'baru', label: 'Baru', emoji: '➕' }]} nilai={paylater} ubah={setPaylater} />
        {paylater === 'baru' && (
          <div class="bidang">
            <label for="nama-utang">Nama paylater atau tokonya</label>
            <input id="nama-utang" type="text" maxLength={40} autoComplete="off" placeholder="SPayLater" value={namaUtang} onInput={(e) => setNamaUtang(e.currentTarget.value)} />
          </div>
        )}
        <Pilihan nama="dari-cicilan" label="Nanti dibayar dari" opsi={opsiAkun(pembayar())} nilai={dari} ubah={setDari} />
        <Pilihan
          nama="kategori-cicilan"
          label="Kategori"
          bentuk="petak"
          opsi={kategoriAktif('keluar').map((k) => ({ id: k.id, label: k.nama, emoji: k.emoji }))}
          nilai={kategori}
          ubah={(x) => {
            setKategori(x);
            setDipilih(true);
          }}
        />
        <p class="petunjuk">Harga penuhnya dihitung sebagai pengeluaran hari ini, dan sisanya jadi utang. Tiap bulan muncul draf untuk membayarnya.</p>
      </form>
    </Lembar>
  );
}
