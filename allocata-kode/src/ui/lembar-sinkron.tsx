import { Copy, QrCode, RefreshCw, Unplug } from 'lucide-preact';
import { useMemo, useState } from 'preact/hooks';
import { encode } from 'uqr';
import { bacaKode } from '../sinkron/kode';
import { type Temuan, sinkron } from '../sinkron/sinkron';
import { toko } from '../simpan/toko';
import { unduhCadangan } from './berkas';
import { hp, iniAndroid } from './hp';
import { kabarkan, kabarkanGagal } from './kabar';
import { useSekali, useToko } from './kait';
import { Lembar } from './komponen';
import { useLangganan } from './langganan';
import { nav } from './nav';

const useSinkron = () => {
  useLangganan(sinkron.langgan);
  return sinkron;
};

const STATUS = { jalan: 'Sedang menyinkronkan…', beres: 'Tersinkron', internet: 'Menunggu internet' };

/** Isi bagian Sinkron di layar Atur. */
export function IsiSinkron() {
  const { sinkron: meta } = useToko();
  const s = useSinkron();
  const [qr, setQr] = useState(false);
  const [putus, setPutus] = useState(false);
  const buat = useSekali(async () => {
    try {
      await s.buat();
    } catch (e) {
      kabarkanGagal(e);
    }
  });
  if (!s.bisa()) return <p class="petunjuk">Sinkron hanya bisa dipakai dari alamat https, di browser yang mengizinkan penyimpanan.</p>;
  if (!meta) {
    return (
      <>
        <p class="petunjuk">HP dan laptop memakai buku yang sama, tanpa akun dan tanpa login. Buat kodenya di perangkat yang datanya paling lengkap, lalu masukkan di perangkat lain.</p>
        <div class="tombol-baris">
          <button type="button" class="utama" onClick={() => void buat()}>
            Buat kode sinkron
          </button>
          <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'sinkron' })}>
            Masukkan kode
          </button>
        </div>
      </>
    );
  }
  const status = s.status in STATUS ? STATUS[s.status as keyof typeof STATUS] : s.pesan;
  const salin = () =>
    (hp ? Promise.resolve(hp.salin(meta.kode)) : navigator.clipboard.writeText(meta.kode)).then(
      () => kabarkan('Kode disalin.'),
      () => kabarkan('Tidak bisa menyalin. Tekan lama kodenya untuk menyalin sendiri.'),
    );
  return (
    <>
      <p class={s.status === 'ditolak' || s.status === 'lain' ? 'status gagal' : 'status'} role="status">
        <span>
          {status}
          {s.menunggu > 0 && s.status !== 'jalan' && `, ${s.menunggu} perubahan belum terkirim`}
        </span>
        <button type="button" class="tautan" onClick={() => void s.sekarang()}>
          <RefreshCw size={14} /> Cek sekarang
        </button>
      </p>
      <p class="kode" aria-label="Kode sinkron">
        {meta.kode}
      </p>
      {qr && <GambarQr isi={`${location.href.split(/[?#]/)[0]}#sinkron=${meta.kode}`} />}
      <p class="petunjuk">Di perangkat lain, buka Atur, pilih Masukkan kode, lalu ketik kode ini. Siapa pun yang punya kode ini bisa membaca keuanganmu, jadi jangan dibagikan.</p>
      <div class="tombol-baris">
        <button type="button" class="kedua" onClick={salin}>
          <Copy size={16} /> Salin
        </button>
        <button type="button" class="kedua" aria-expanded={qr} onClick={() => setQr(!qr)}>
          <QrCode size={16} /> {qr ? 'Tutup QR' : 'Tampilkan QR'}
        </button>
      </div>
      {putus ? (
        <div class="tanya">
          <p>Perangkat ini berhenti menyinkronkan. Datanya tetap ada di sini dan di perangkat lain. Simpan kodenya kalau nanti mau menyambung lagi.</p>
          <div class="tombol-baris">
            <button
              type="button"
              class="kedua bahaya"
              onClick={() => {
                setPutus(false);
                s.putus().then(() => kabarkan('Sinkron diputus di perangkat ini.'), kabarkanGagal);
              }}
            >
              Putuskan
            </button>
            <button type="button" class="kedua" onClick={() => setPutus(false)}>
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button type="button" class="tautan bahaya" onClick={() => setPutus(true)}>
          <Unplug size={15} /> Putuskan di perangkat ini
        </button>
      )}
    </>
  );
}

function GambarQr({ isi }: { isi: string }) {
  const { size, garis } = useMemo(() => {
    const { data, size } = encode(isi, { ecc: 'M', border: 3 });
    return { size, garis: data.flatMap((b, y) => b.map((x, i) => (x ? `M${i} ${y}h1v1h-1z` : ''))).join('') };
  }, [isi]);
  return (
    <svg class="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Kode QR untuk menyambungkan perangkat lain" shape-rendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={garis} fill="#0e081c" />
    </svg>
  );
}

const banyak = (t: Temuan, koleksi: string) => t.masuk.filter((p) => p.isi && p.koleksi === koleksi).length;

export function LembarSinkron({ kode = '' }: { kode?: string }) {
  const { data, sinkron: meta } = useToko();
  const [teks, setTeks] = useState(kode);
  const [temuan, setTemuan] = useState<Temuan | null>(null);
  const [salah, setSalah] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const kosong = !data.akun.length;
  const jalankan = async (f: () => Promise<void>) => {
    setSalah(null);
    setSibuk(true);
    try {
      await f();
    } catch (e) {
      setSalah((e as Error).message);
    } finally {
      setSibuk(false);
    }
  };
  const pasang = (t: Temuan) =>
    jalankan(async () => {
      if (toko.data.akun.length) await unduhCadangan();
      await sinkron.pasang(t);
      nav.tutupLembar();
      nav.ke('beranda');
      kabarkan('Perangkat ini sudah tersambung.');
    });
  const cari = () =>
    jalankan(async () => {
      if (meta && bacaKode(teks) === meta.kode) throw new Error('Perangkat ini sudah tersambung dengan kode itu.');
      const t = await sinkron.cari(teks);
      if (kosong) await pasang(t);
      else setTemuan(t);
    });
  return (
    <Lembar
      judul="Masukkan kode sinkron"
      salah={salah}
      tutup={nav.mundur}
      kaki={
        temuan ? (
          <>
            <button type="button" class="kedua" onClick={() => setTemuan(null)}>
              Batal
            </button>
            <button type="button" class="utama" disabled={sibuk} onClick={() => void pasang(temuan)}>
              {sibuk ? 'Menyambungkan…' : 'Ganti dan sambungkan'}
            </button>
          </>
        ) : (
          <button type="submit" form="form-sinkron" class="utama" disabled={sibuk}>
            {sibuk ? 'Mencari…' : 'Sambungkan'}
          </button>
        )
      }
    >
      {temuan ? (
        <>
          <p>
            Ditemukan {banyak(temuan, 'akun')} akun dan {banyak(temuan, 'transaksi')} catatan.
          </p>
          <p class="ingat">
            Isi perangkat ini sekarang, {data.akun.length} akun dan {data.transaksi.length} catatan, akan diganti seluruhnya. Cadangannya diunduh otomatis lebih dulu.
          </p>
        </>
      ) : (
        <form
          id="form-sinkron"
          onSubmit={(e) => {
            e.preventDefault();
            void cari();
          }}
        >
          <div class="bidang">
            <label for="kode">Kode dari perangkat pertama</label>
            <input id="kode" class="isi-kode" type="text" autoComplete="off" autocapitalize="characters" spellcheck={false} autofocus={!kode} placeholder="ABCD-EFGH-…" value={teks} onInput={(e) => setTeks(e.currentTarget.value)} />
            <small>Kodenya ada di Atur, bagian Sinkron. Tanda hubung dan huruf besar tidak wajib.</small>
          </div>
          {iniAndroid && kode && (
            <p class="petunjuk">
              Memakai aplikasi Allocata di HP ini? <a href={`allocata://sinkron/${kode}`}>Sambungkan di aplikasinya</a>.
            </p>
          )}
        </form>
      )}
    </Lembar>
  );
}
