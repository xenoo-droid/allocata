import { Plus, X } from 'lucide-preact';
import { useRef, useState } from 'preact/hooks';
import { JENIS_AKUN, URUTAN_JENIS, kategoriBawaan } from '../inti/bawaan';
import { bankJago } from '../inti/kantong';
import { hariIni } from '../inti/tanggal';
import type { JenisAkun } from '../inti/tipe';
import type { Operasi } from '../simpan/gudang';
import { rekamanBaru, toko } from '../simpan/toko';
import { bukaCadangan } from './berkas';
import { type CalonKantong, IsianKantong, kantongTerisi, operasiKantong } from './isian-kantong';
import { kabarkanGagal } from './kabar';
import { InputRupiah } from './komponen';
import { Logo } from './logo';
import { nav } from './nav';

interface Calon {
  kunci: number;
  jenis: JenisAkun;
  nama: string;
  saldo: number | null;
  kantong?: CalonKantong[];
}

/** Kantong yang sudah diisi tidak ikut tersimpan kalau nama banknya diganti jadi bank lain. */
const kantongCalon = (a: Calon) => (bankJago(a) ? kantongTerisi(a.kantong ?? []) : []);

const SARAN: Partial<Record<JenisAkun, string[]>> = {
  bank: ['BCA', 'BRI', 'Mandiri', 'BNI', 'BSI', 'SeaBank', 'Bank Jago', 'blu'],
  ewallet: ['GoPay', 'DANA', 'OVO', 'ShopeePay', 'LinkAja'],
  utang: ['SPayLater', 'GoPay Later', 'Kredivo', 'Akulaku'],
};

export function Mulai() {
  const [akun, setAkun] = useState<Calon[]>([
    { kunci: 1, jenis: 'tunai', nama: 'Dompet', saldo: null },
    { kunci: 2, jenis: 'bank', nama: '', saldo: null },
    { kunci: 3, jenis: 'ewallet', nama: '', saldo: null },
  ]);
  const [salah, setSalah] = useState<string | null>(null);
  const pilih = useRef<HTMLInputElement>(null);
  const ubah = (kunci: number, isi: Partial<Calon>) => setAkun((semua) => semua.map((a) => (a.kunci === kunci ? { ...a, ...isi } : a)));

  const mulai = async () => {
    // Baris yang dibiarkan kosong diabaikan, tapi saldo tanpa nama pasti ada yang terlewat.
    const isi = akun.map((a) => ({ ...a, nama: a.nama.trim() })).filter((a) => a.nama || a.saldo);
    const semuaNama = isi.flatMap((a) => [a.nama, ...kantongCalon(a).map((k) => k.nama)]).map((n) => n.toLowerCase());
    const tanpaNama = isi.find((a) => !a.nama);
    if (!isi.length) return setSalah('Isi minimal satu akun.');
    if (tanpaNama) return setSalah(`Akun ${JENIS_AKUN[tanpaNama.jenis].label.toLowerCase()} belum diberi nama.`);
    if (semuaNama.includes('')) return setSalah('Ada kantong yang belum diberi nama.');
    if (new Set(semuaNama).size < semuaNama.length) return setSalah('Ada dua akun atau kantong dengan nama yang sama.');
    const kini = hariIni();
    const ops: Operasi[] = [
      ...(toko.data.kategori.length ? [] : kategoriBawaan(Date.now()).map((k): Operasi => ({ koleksi: 'kategori', simpan: k }))),
      ...isi.flatMap((a, i): Operasi[] => {
        const akun = { ...rekamanBaru(), nama: a.nama, jenis: a.jenis, emoji: JENIS_AKUN[a.jenis].emoji, saldoAwal: a.saldo ?? 0, tanggalAwal: kini, urutan: i, arsip: false };
        return [{ koleksi: 'akun', simpan: akun }, ...operasiKantong(akun.id, kantongCalon(a), isi.length)];
      }),
    ];
    try {
      const { tersimpan } = toko.jalankan(ops);
      nav.ke('beranda');
      await tersimpan;
      void navigator.storage?.persist?.();
    } catch (e) {
      kabarkanGagal(e);
    }
  };
  const pulihkan = async (f: File | undefined) => {
    if (!f) return;
    try {
      await toko.gantiSemua((await bukaCadangan(f)).data);
      nav.ke('beranda');
    } catch (e) {
      setSalah((e as Error).message);
    }
  };

  return (
    <main class="mulai">
      <Logo />
      <h1>Mulai dari uangmu sekarang</h1>
      <p>Isi tempat uangmu dan saldonya hari ini. Semuanya bisa ditambah dan diubah nanti.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void mulai();
        }}
      >
        {akun.map((a) => (
          <fieldset key={a.kunci} class="kartu calon">
            <legend class="hanya-baca">{JENIS_AKUN[a.jenis].label}</legend>
            <div class="calon-kepala">
              <span class="bulat" aria-hidden="true">
                {JENIS_AKUN[a.jenis].emoji}
              </span>
              <strong>{JENIS_AKUN[a.jenis].label}</strong>
              <button type="button" class="ikon" aria-label={`Buang ${JENIS_AKUN[a.jenis].label}`} onClick={() => setAkun(akun.filter((x) => x.kunci !== a.kunci))}>
                <X size={17} />
              </button>
            </div>
            <div class="calon-isi">
              <div class="bidang">
                <label for={`nama-${a.kunci}`}>Nama</label>
                <input id={`nama-${a.kunci}`} type="text" maxLength={40} autoComplete="off" list={SARAN[a.jenis] && `saran-${a.jenis}`} placeholder={JENIS_AKUN[a.jenis].contoh} value={a.nama} onInput={(e) => ubah(a.kunci, { nama: e.currentTarget.value })} />
              </div>
              <div class="bidang">
                <label for={`saldo-${a.kunci}`}>{bankJago(a) ? 'Saldo Kantong Utama' : JENIS_AKUN[a.jenis].saldoAwal}</label>
                <InputRupiah id={`saldo-${a.kunci}`} nilai={a.saldo} ubah={(saldo) => ubah(a.kunci, { saldo })} />
              </div>
            </div>
            {bankJago(a) && <IsianKantong awalan={`k${a.kunci}`} isi={a.kantong ?? []} ubah={(kantong) => ubah(a.kunci, { kantong })} />}
          </fieldset>
        ))}
        {Object.entries(SARAN).map(([j, isi]) => (
          <datalist key={j} id={`saran-${j}`}>
            {isi.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        ))}
        <div class="tambah-jenis" role="group" aria-label="Tambah akun">
          {URUTAN_JENIS.map((j) => (
            <button key={j} type="button" onClick={() => setAkun([...akun, { kunci: Math.max(0, ...akun.map((x) => x.kunci)) + 1, jenis: j, nama: '', saldo: null }])}>
              <Plus size={14} /> {JENIS_AKUN[j].label}
            </button>
          ))}
        </div>
        {salah && (
          <p class="salah" role="alert">
            {salah}
          </p>
        )}
        <button type="submit" class="utama penuh">
          Mulai mencatat
        </button>
      </form>
      <p class="jalan-lain">
        <button type="button" class="tautan" onClick={() => nav.buka({ jenis: 'sinkron' })}>
          Sudah ada di perangkat lain? Masukkan kode sinkron
        </button>
        <button type="button" class="tautan" onClick={() => pilih.current!.click()}>
          Punya file cadangan? Pulihkan
        </button>
      </p>
      <input
        ref={pilih}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          void pulihkan(e.currentTarget.files?.[0]);
          e.currentTarget.value = '';
        }}
      />
    </main>
  );
}
