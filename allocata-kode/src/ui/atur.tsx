import { CalendarPlus, Download, Plus, Upload } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { JENIS_AKUN } from '../inti/bawaan';
import type { Cadangan } from '../inti/cadangan';
import { JENIS_KANTONG, urutAkun } from '../inti/kantong';
import { fileKalender, tautanKalender } from '../inti/pengingat';
import { rp } from '../inti/rupiah';
import { hariIni, keTanggal, tanggalKalimat, tanggalPendek } from '../inti/tanggal';
import { type Arah, type Data, dataKosong } from '../inti/tipe';
import { RIWAYAT } from '../inti/versi';
import { sinkron } from '../sinkron/sinkron';
import { toko } from '../simpan/toko';
import { bukaCadangan, unduh, unduhCadangan } from './berkas';
import { hp, iniAndroid } from './hp';
import { kabarkan, kabarkanGagal } from './kabar';
import { favoritUrut, namaAkun, namaUjung, useToko } from './kait';
import { IsiSinkron } from './lembar-sinkron';
import { nav } from './nav';

export function Atur() {
  const { data } = useToko();
  const urut = <T extends { urutan: number; arsip?: boolean }>(x: T[]) => [...x].sort((a, b) => Number(a.arsip ?? false) - Number(b.arsip ?? false) || a.urutan - b.urutan);
  return (
    <div class="atur">
      <h1>Atur</h1>
      <Bagian judul="Sinkron antar perangkat">
        <IsiSinkron />
      </Bagian>
      <Bagian judul="Favorit" tambah={() => nav.buka({ jenis: 'favorit' })}>
        {favoritUrut().map((f) => (
          <Butir key={f.id} nama={f.nama} sub={`${rp(f.jumlah)} · ${namaUjung(f.dari)} ke ${namaUjung(f.ke)}`} buka={() => nav.buka({ jenis: 'favorit', id: f.id })} />
        ))}
        {data.favorit.length === 0 && <p class="petunjuk">Belum ada favorit.</p>}
      </Bagian>
      <Bagian judul="Akun" tambah={() => nav.buka({ jenis: 'akun-ubah' })}>
        {urutAkun(data.akun).sort((a, b) => Number(a.arsip) - Number(b.arsip)).map((a) => (
          <Butir key={a.id} emoji={a.emoji} nama={namaAkun(a)} sub={a.arsip ? 'Diarsipkan' : a.kantong ? JENIS_KANTONG[a.kantong].label : JENIS_AKUN[a.jenis].label} buka={() => nav.buka({ jenis: 'akun-ubah', id: a.id })} />
        ))}
      </Bagian>
      {(['keluar', 'masuk'] as Arah[]).map((arah) => (
        <Bagian key={arah} judul={arah === 'keluar' ? 'Kategori pengeluaran' : 'Kategori pemasukan'} tambah={() => nav.buka({ jenis: 'kategori', arah })}>
          <div class="keping-kategori">
            {urut(data.kategori.filter((k) => k.arah === arah)).map((k) => (
              <button key={k.id} type="button" class={k.arsip ? 'arsip' : ''} onClick={() => nav.buka({ jenis: 'kategori', id: k.id, arah })}>
                <span aria-hidden="true">{k.emoji}</span> {k.nama}
                {k.arsip && ' (arsip)'}
              </button>
            ))}
          </div>
        </Bagian>
      ))}
      {hp ? <PengingatHP /> : <Pengingat />}
      <CadanganData />
      <Versi />
    </div>
  );
}

const tanggalVersi = (tgl: string) => `${tanggalPendek(tgl)} ${tgl.slice(0, 4)}`;

/** Supaya kelihatan apakah perangkat ini sudah memuat Allocata yang terbaru. */
const Versi = () => (
  <details class="versi">
    <summary>
      Versi {RIWAYAT[0].versi}, {tanggalVersi(RIWAYAT[0].tanggal)}
    </summary>
    <dl>
      {RIWAYAT.map((v) => (
        <div key={v.versi}>
          <dt>{v.versi}</dt>
          <dd>
            {v.isi}
            <small>{tanggalVersi(v.tanggal)}</small>
          </dd>
        </div>
      ))}
    </dl>
  </details>
);

function Bagian({ judul, tambah, children }: { judul: string; tambah?: () => void; children: preact.ComponentChildren }) {
  return (
    <section class="kartu">
      <header class="kartu-kepala">
        <h2>{judul}</h2>
        {tambah && (
          <button type="button" class="tautan" onClick={tambah} aria-label={`Tambah ${judul.toLowerCase()}`}>
            <Plus size={15} /> Tambah
          </button>
        )}
      </header>
      {children}
    </section>
  );
}

const Butir = ({ emoji, nama, sub, buka }: { emoji?: string; nama: string; sub: string; buka: () => void }) => (
  <button type="button" class="baris" onClick={buka}>
    {emoji && (
      <span class="bulat" aria-hidden="true">
        {emoji}
      </span>
    )}
    <span class="baris-isi">
      <strong>{nama}</strong>
      <small>{sub}</small>
    </span>
  </button>
);

function Pengingat() {
  const [jam, setJam] = useState('21:00');
  const alamat = location.href.split(/[?#]/)[0];
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <Bagian judul="Pengingat harian">
      <p class="petunjuk">Pasang acara harian di kalender HP supaya tidak lupa mencatat.</p>
      <div class="bidang sebaris">
        <label for="jam">Jam</label>
        <input id="jam" type="time" value={jam} onInput={(e) => e.currentTarget.value && setJam(e.currentTarget.value)} />
      </div>
      <div class="tombol-baris">
        <a class="utama" href={tautanKalender(hariIni(), jam, alamat, zona)} target="_blank" rel="noreferrer">
          <CalendarPlus size={17} /> Google Kalender
        </a>
        <button type="button" class="kedua" onClick={() => void unduh('pengingat-allocata.ics', fileKalender(hariIni(), jam, alamat), 'text/calendar')}>
          Kalender lain (.ics)
        </button>
      </div>
      {iniAndroid && (
        <p class="petunjuk">
          Mau notifikasi yang hanya berbunyi kalau hari itu belum ada catatan? <a href="../allocata.apk">Pasang aplikasi Android-nya</a>. Isinya mulai dari kosong, jadi sambungkan dengan kode sinkron dari sini.
        </p>
      )}
    </Bagian>
  );
}

/** Di aplikasi Android, notifikasinya dijadwalkan di HP sendiri. */
function PengingatHP() {
  const [isi, setIsi] = useState(() => JSON.parse(hp!.pengingat()) as { aktif: boolean; jam: string; izin: boolean });
  const atur = (baru: Partial<typeof isi>) => {
    const x = { ...isi, ...baru };
    hp!.aturPengingat(x.aktif, x.jam);
    setIsi(x);
  };
  // Izinnya bisa berubah lewat pertanyaan dari Android atau setelan HP, dan setelah itu halaman ini kembali mendapat fokus.
  useEffect(() => {
    const baca = () => setIsi(JSON.parse(hp!.pengingat()));
    addEventListener('focus', baca);
    return () => removeEventListener('focus', baca);
  }, []);
  return (
    <Bagian judul="Pengingat malam">
      <label class="centang">
        <input type="checkbox" checked={isi.aktif} onChange={(e) => atur({ aktif: e.currentTarget.checked })} />
        <span>Ingatkan kalau hari itu belum ada catatan</span>
      </label>
      {isi.aktif && (
        <div class="bidang sebaris">
          <label for="jam-hp">Jam</label>
          <input id="jam-hp" type="time" value={isi.jam} onChange={(e) => e.currentTarget.value && atur({ jam: e.currentTarget.value })} />
        </div>
      )}
      {isi.aktif && !isi.izin && <p class="salah">Notifikasi Allocata dimatikan di setelan HP. Nyalakan dulu supaya pengingatnya muncul.</p>}
    </Bagian>
  );
}

const jumlahIsi = (d: Data) => `${d.akun.length} akun dan ${d.transaksi.length} catatan`;

function CadanganData() {
  const { data, tetap, cadanganTerakhir, sinkron: tersinkron } = useToko();
  const pilih = useRef<HTMLInputElement>(null);
  const [calon, setCalon] = useState<Cadangan | null>(null);
  const [salah, setSalah] = useState<string | null>(null);
  const [hapus, setHapus] = useState(false);

  const buka = async (f: File | undefined) => {
    if (!f) return;
    setSalah(null);
    try {
      setCalon(await bukaCadangan(f));
    } catch (e) {
      setCalon(null);
      setSalah((e as Error).message);
    }
  };
  const ganti = async (baru: Data, pesan: string, putus = false) => {
    const lama = toko.data;
    try {
      // Menghapus di sini tidak boleh ikut menghapus buku di perangkat lain.
      if (putus) await sinkron.putus();
      await toko.gantiSemua(baru);
      kabarkan(pesan, () => toko.gantiSemua(lama));
      setCalon(null);
      setHapus(false);
    } catch (e) {
      kabarkanGagal(e);
    }
  };

  return (
    <Bagian judul="Data dan cadangan">
      <p class="petunjuk">
        {tetap ? (tersinkron ? 'Data tersimpan di perangkat ini dan di perangkat lain yang tersambung.' : 'Semua data tersimpan di perangkat ini saja, belum disinkronkan. Kalau ' + (hp ? 'aplikasinya' : 'data browser') + ' dihapus, catatanmu ikut hilang.') : 'Browser ini tidak mengizinkan penyimpanan. Data hilang saat halaman ditutup.'}{' '}
        {cadanganTerakhir ? `Cadangan terakhir ${tanggalKalimat(keTanggal(new Date(cadanganTerakhir)))}.` : 'Belum pernah dicadangkan.'}
      </p>
      <div class="tombol-baris">
        <button type="button" class="utama" onClick={() => void unduhCadangan().catch(kabarkanGagal)}>
          <Download size={17} /> Unduh cadangan
        </button>
        <button type="button" class="kedua" onClick={() => pilih.current!.click()}>
          <Upload size={17} /> Pulihkan
        </button>
        <input
          ref={pilih}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            void buka(e.currentTarget.files?.[0]);
            e.currentTarget.value = '';
          }}
        />
      </div>
      {salah && (
        <p class="salah" role="alert">
          {salah}
        </p>
      )}
      {calon && (
        <div class="tanya">
          <p>
            Cadangan ini berisi {jumlahIsi(calon.data)}
            {calon.dibuat ? `, dibuat ${tanggalKalimat(keTanggal(new Date(calon.dibuat)))}` : ''}. Data di perangkat ini ({jumlahIsi(data)}) akan diganti{tersinkron ? ', begitu juga di perangkat lain yang tersambung' : ''}.
          </p>
          <div class="tombol-baris">
            <button type="button" class="utama" onClick={() => void ganti(calon.data, 'Cadangan dipulihkan.')}>
              Ganti data
            </button>
            <button type="button" class="kedua" onClick={() => setCalon(null)}>
              Batal
            </button>
          </div>
        </div>
      )}
      {hapus ? (
        <div class="tanya">
          <p>Hapus {jumlahIsi(data)} dari perangkat ini? {tersinkron ? 'Sinkron ikut diputus, jadi data di perangkat lain tetap ada.' : 'Unduh cadangan dulu kalau masih ragu.'}</p>
          <div class="tombol-baris">
            <button type="button" class="kedua bahaya" onClick={() => void ganti(dataKosong(), 'Semua data dihapus.', true)}>
              Hapus semua
            </button>
            <button type="button" class="kedua" onClick={() => setHapus(false)}>
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button type="button" class="tautan bahaya" onClick={() => setHapus(true)}>
          Hapus semua data
        </button>
      )}
    </Bagian>
  );
}
