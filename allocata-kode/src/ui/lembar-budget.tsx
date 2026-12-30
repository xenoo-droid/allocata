import { useState } from 'preact/hooks';
import { drafSetoran, jatahKategori, keluarPerKategori } from '../inti/budget';
import { labelPeriode, periodeDi, periodeSebelum, polaDi, awalPola } from '../inti/periode';
import { rp } from '../inti/rupiah';
import { HARI, geser, hariIni, keDate, tanggalSah } from '../inti/tanggal';
import type { Ulang } from '../inti/tipe';
import { lewatiSetoran, setorSisa, simpanJatah, simpanPola } from './aksi';
import { akunAktif, infoKategori, kategoriAktif, namaAkun, useSekali, useToko } from './kait';
import { InputRupiah, Lembar, Pilihan } from './komponen';
import { nav } from './nav';

const tutup = (beres: boolean): boolean => {
  if (beres) nav.mundur();
  return beres;
};

export function LembarJatah({ kategori }: { kategori?: string }) {
  const { data, buku } = useToko();
  const r = periodeDi(hariIni(), data.periode);
  const [id, setId] = useState(kategori);
  const punya = id ? jatahKategori(data, id, r) : undefined;
  const [jumlah, setJumlah] = useState<number | null>(punya?.jatah || null);
  const [khusus, setKhusus] = useState(punya?.khusus ?? false);
  const [salah, setSalah] = useState<string | null>(null);
  const lalu = periodeSebelum(r, data.periode);
  const terpakaiLalu = id ? (keluarPerKategori(buku, lalu).get(id) ?? 0) : 0;
  const simpan = useSekali(async () => {
    const masalah = !id ? 'Pilih kategorinya dulu.' : !jumlah ? 'Isi jumlahnya dulu.' : null;
    setSalah(masalah);
    return masalah ? false : tutup(await simpanJatah(id!, r, jumlah!, khusus));
  });
  const buang = useSekali(async () => tutup(await simpanJatah(id!, r, 0, khusus)));
  const pilihan = kategoriAktif('keluar').filter((k) => !jatahKategori(data, k.id, r).jatah);
  const nama = infoKategori(id).nama;
  return (
    <Lembar
      judul={kategori ? `Jatah ${nama}` : 'Jatah baru'}
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <>
          {!!punya?.jatah && kategori && (
            <button type="button" class="kedua bahaya" onClick={buang}>
              Hapus jatah
            </button>
          )}
          <button type="submit" form="form-jatah" class="utama">
            Simpan
          </button>
        </>
      }
    >
      <form
        id="form-jatah"
        onSubmit={(e) => {
          e.preventDefault();
          void simpan();
        }}
      >
        {!kategori && <Pilihan nama="kategori-jatah" label="Kategori" bentuk="petak" opsi={pilihan.map((k) => ({ id: k.id, label: k.nama, emoji: k.emoji }))} nilai={id} ubah={setId} />}
        <div class="bidang">
          <label for="jatah">Paling banyak untuk {labelPeriode(r)}</label>
          <InputRupiah id="jatah" nilai={jumlah} ubah={setJumlah} besar autofocus={!!kategori} />
          {terpakaiLalu > 0 && (
            <small>
              Periode lalu kamu mengeluarkan {rp(terpakaiLalu)} untuk {nama}.
            </small>
          )}
        </div>
        <label class="centang">
          <input type="checkbox" checked={khusus} onChange={(e) => setKhusus(e.currentTarget.checked)} />
          <span>Hanya untuk periode ini{punya?.tetap ? `, setelah itu kembali ke ${rp(punya.tetap)}` : ''}</span>
        </label>
        <p class="petunjuk">Periode yang sudah lewat tidak ikut berubah.</p>
      </form>
    </Lembar>
  );
}

type Jenis = 'bulan' | 'minggu' | 'hari';

export function LembarPeriode() {
  const { data } = useToko();
  const kini = hariIni();
  const pola = polaDi(kini, data.periode);
  const berjalan = periodeDi(kini, data.periode);
  const [jenis, setJenis] = useState<Jenis>(pola.jenis === 'bulan' ? 'bulan' : pola.panjang === 7 ? 'minggu' : 'hari');
  const [tanggal, setTanggal] = useState(pola.jenis === 'bulan' ? pola.tanggal : 1);
  const [hari, setHari] = useState(jenis === 'minggu' ? keDate(berjalan.mulai).getDay() : 1);
  const [panjang, setPanjang] = useState(pola.jenis === 'hari' && pola.panjang !== 7 ? String(pola.panjang) : '14');
  const [sejak, setSejak] = useState(pola.jenis === 'hari' ? berjalan.mulai : kini);
  const [salah, setSalah] = useState<string | null>(null);

  const n = Number(panjang);
  const baru: Ulang = jenis === 'bulan' ? { jenis: 'bulan', tanggal } : { jenis: 'hari', panjang: jenis === 'minggu' ? 7 : n };
  const awal = jenis === 'minggu' ? geser(kini, -((keDate(kini).getDay() - hari + 7) % 7)) : sejak;
  const masalah = jenis !== 'hari' ? null : !Number.isInteger(n) || n < 1 || n > 366 ? 'Isi panjang periodenya, 1 sampai 366 hari.' : !tanggalSah(sejak) || sejak > kini ? 'Pilih hari pertamanya, hari ini atau sebelumnya.' : null;
  const contoh = masalah ? null : periodeDi(kini, [{ id: '', dibuat: 0, diubah: 0, mulai: awalPola(baru, kini, awal), pola: baru }]);
  const simpan = useSekali(async () => {
    setSalah(masalah);
    return masalah ? false : tutup(await simpanPola(baru, awal));
  });
  return (
    <Lembar
      judul="Atur periode"
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <button type="submit" form="form-periode" class="utama">
          Simpan
        </button>
      }
    >
      <form
        id="form-periode"
        onSubmit={(e) => {
          e.preventDefault();
          void simpan();
        }}
      >
        <Pilihan nama="jenis-periode" label="Jenis periode" bentuk="ruas" nilai={jenis} ubah={(x) => setJenis(x as Jenis)} opsi={[{ id: 'bulan', label: 'Bulanan' }, { id: 'minggu', label: 'Mingguan' }, { id: 'hari', label: 'Sekian hari' }]} />
        {jenis === 'bulan' && (
          <div class="bidang">
            <label for="tanggal-mulai">Mulai tiap tanggal</label>
            <select id="tanggal-mulai" value={tanggal} onChange={(e) => setTanggal(Number(e.currentTarget.value))}>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
            <small>Isi dengan tanggal uang kiriman atau gajimu masuk.</small>
          </div>
        )}
        {jenis === 'minggu' && (
          <div class="bidang">
            <label for="hari-mulai">Mulai tiap hari</label>
            <select id="hari-mulai" value={hari} onChange={(e) => setHari(Number(e.currentTarget.value))}>
              {[1, 2, 3, 4, 5, 6, 0].map((h) => (
                <option key={h} value={h}>
                  {HARI[h]}
                </option>
              ))}
            </select>
          </div>
        )}
        {jenis === 'hari' && (
          <>
            <div class="bidang">
              <label for="panjang">Panjangnya, dalam hari</label>
              <input id="panjang" type="number" inputMode="numeric" min={1} max={366} value={panjang} onInput={(e) => setPanjang(e.currentTarget.value)} />
            </div>
            <div class="bidang">
              <label for="sejak">Hari pertama</label>
              <input id="sejak" type="date" max={kini} value={sejak} onInput={(e) => setSejak(e.currentTarget.value)} />
            </div>
          </>
        )}
        {contoh && (
          <p class="petunjuk" role="status">
            Periode berjalan jadi {labelPeriode(contoh)}. Jatah per kategori tetap memakai angka yang sekarang.
          </p>
        )}
      </form>
    </Lembar>
  );
}

export function LembarSetoran({ mulai }: { mulai: string }) {
  const { data, buku } = useToko();
  const s = drafSetoran(data, buku, hariIni()).find((x) => x.rentang.mulai === mulai);
  const asal = akunAktif().filter((a) => ['tunai', 'bank', 'ewallet'].includes(a.jenis) && (buku.saldo.get(a.id) ?? 0) > 0);
  const tujuan = akunAktif().filter((a) => a.jenis === 'darurat');
  const terbesar = [...asal].sort((a, b) => (buku.saldo.get(b.id) ?? 0) - (buku.saldo.get(a.id) ?? 0))[0];
  const [dari, setDari] = useState(terbesar?.id);
  const [ke, setKe] = useState(tujuan[0]?.id);
  const saldo = buku.saldo.get(dari ?? '') ?? 0;
  const [jumlah, setJumlah] = useState<number | null>(s ? Math.min(s.jumlah, saldo) : null);
  const [salah, setSalah] = useState<string | null>(null);
  const setor = useSekali(async () => {
    const masalah = !dari ? 'Pilih akun asalnya dulu.' : !jumlah ? 'Isi jumlahnya dulu.' : jumlah > saldo ? `Saldo akun asalnya hanya ${rp(saldo)}.` : null;
    setSalah(masalah);
    return masalah ? false : tutup(await setorSisa(s!, jumlah!, dari!, ke));
  });
  const lewati = useSekali(async () => tutup(await lewatiSetoran(s!)));
  if (!s) return null;
  return (
    <Lembar
      judul="Setor ke Dana Darurat"
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <>
          <button type="button" class="kedua" onClick={lewati}>
            Lewati
          </button>
          <button type="submit" form="form-setoran" class="utama">
            Sudah kupindahkan
          </button>
        </>
      }
    >
      <form
        id="form-setoran"
        onSubmit={(e) => {
          e.preventDefault();
          void setor();
        }}
      >
        <p>
          Sisa budget {labelPeriode(s.rentang)} <b>{rp(s.sisa)}</b>.
        </p>
        <p class="petunjuk">Pindahkan uangnya di aplikasi bank atau dompetmu dulu, lalu konfirmasi di sini.</p>
        <div class="bidang">
          <label for="jumlah-setor">Jumlah</label>
          <InputRupiah id="jumlah-setor" nilai={jumlah} ubah={setJumlah} besar />
        </div>
        <Pilihan nama="dari-setor" label="Dari akun" opsi={asal.map((a) => ({ id: a.id, label: namaAkun(a), emoji: a.emoji }))} nilai={dari} ubah={setDari} />
        {tujuan.length > 1 && <Pilihan nama="ke-setor" label="Ke akun" opsi={tujuan.map((a) => ({ id: a.id, label: namaAkun(a), emoji: a.emoji }))} nilai={ke} ubah={setKe} />}
        {!tujuan.length && <p class="petunjuk">Akun Dana Darurat belum ada, jadi akan dibuatkan sekalian.</p>}
      </form>
    </Lembar>
  );
}
