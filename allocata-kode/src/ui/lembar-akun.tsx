import { Archive, ArchiveRestore, Pencil, Scale, Trash2 } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { JENIS_AKUN, URUTAN_JENIS } from '../inti/bawaan';
import { rp } from '../inti/rupiah';
import { hariIni, labelTanggal } from '../inti/tanggal';
import { type Akun, type JenisAkun, idAkun } from '../inti/tipe';
import { rekamanBaru, waktuBaru } from '../simpan/toko';
import { akunTerpakai, cocokkanSaldo, simpanRekaman } from './aksi';
import { BarisCatatan } from './baris';
import { useSekali, useToko } from './kait';
import { InputRupiah, Kosong, Lembar, Nominal, Pilihan } from './komponen';
import { nav } from './nav';

export function LembarAkun({ id }: { id: string }) {
  const { data, buku } = useToko();
  const a = data.akun.find((x) => x.id === id);
  if (!a) return null;
  const s = buku.saldo.get(id) ?? 0;
  const baris = buku.baris.filter((b) => idAkun(b.dari) === id || idAkun(b.ke) === id);
  return (
    <Lembar judul={a.nama} tutup={nav.mundur}>
      <div class="saldo-akun">
        <p>{a.jenis === 'utang' ? 'Sisa utang' : a.jenis === 'investasi' ? 'Modal yang disetor' : 'Saldo'}</p>
        <strong>
          <Nominal n={a.jenis === 'utang' ? -s : s} />
        </strong>
        <div class="tombol-baris">
          {a.jenis !== 'investasi' && (
            <button type="button" class="utama" onClick={() => nav.buka({ jenis: 'cocokkan', akunId: id })}>
              <Scale size={17} /> Cocokkan saldo
            </button>
          )}
          <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'akun-ubah', id })}>
            <Pencil size={16} /> Ubah
          </button>
        </div>
      </div>
      {baris.length ? baris.slice(0, 15).map((b) => <BarisCatatan key={b.id} b={b} akun={id} />) : <Kosong emoji="📖">Belum ada catatan di akun ini.</Kosong>}
      {baris.length > 15 && (
        <button type="button" class="kedua penuh" onClick={() => nav.ke('catatan', id)}>
          Lihat semua {baris.length} catatan
        </button>
      )}
    </Lembar>
  );
}

export function LembarCocokkan({ akunId }: { akunId: string }) {
  const { data, buku } = useToko();
  const a = data.akun.find((x) => x.id === akunId);
  const [asli, setAsli] = useState<number | null>(null);
  const [nol, setNol] = useState(false);
  const sekali = useSekali((f: () => Promise<boolean>) => f());
  if (!a) return null;
  const s = buku.saldo.get(akunId) ?? 0;
  const tampil = a.jenis === 'utang' ? -s : s;
  const isi = nol ? 0 : asli;
  // Untuk utang, sisa yang lebih besar berarti ada pengeluaran yang belum tercatat.
  const kurang = isi === null ? 0 : a.jenis === 'utang' ? isi - tampil : tampil - isi;
  const simpan = async () => {
    if (isi === null || !(await cocokkanSaldo(a, isi, hariIni()))) return false;
    nav.mundur();
    return true;
  };
  return (
    <Lembar
      judul={`Cocokkan ${a.nama}`}
      tutup={nav.mundur}
      kaki={
        <button type="submit" form="form-cocok" class="utama" disabled={isi === null}>
          Cocokkan
        </button>
      }
    >
      <form
        id="form-cocok"
        onSubmit={(e) => {
          e.preventDefault();
          void sekali(simpan);
        }}
      >
        <p class="banding">
          Di aplikasi <b>{rp(tampil)}</b>
        </p>
        <div class="bidang">
          <label for="asli">{a.jenis === 'utang' ? 'Sisa utang yang sebenarnya' : 'Uang yang sebenarnya ada'}</label>
          <InputRupiah
            id="asli"
            nilai={isi}
            ubah={(n) => {
              setNol(false);
              setAsli(n);
            }}
            besar
            autofocus
          />
          <div class="tambah">
            <button type="button" onClick={() => setNol(true)}>
              Kosong, Rp 0
            </button>
          </div>
        </div>
        {isi !== null && (
          <p class="petunjuk" role="status">
            {kurang === 0 ? 'Sudah cocok.' : kurang > 0 ? `Ada ${rp(kurang)} yang belum tercatat. Jumlah ini masuk pengeluaran "Tidak tercatat".` : `Ada kelebihan ${rp(-kurang)}. Jumlah ini masuk pemasukan "Tidak tercatat".`}
          </p>
        )}
        <p class="petunjuk">Kalau nanti kamu ingat pengeluarannya, catat saja dengan tanggal aslinya. "Tidak tercatat" berkurang sendiri dan saldonya tetap.</p>
      </form>
    </Lembar>
  );
}

export function LembarCocok({ id }: { id: string }) {
  const { data, buku } = useToko();
  const c = data.cocok.find((x) => x.id === id);
  const a = data.akun.find((x) => x.id === c?.akunId);
  if (!c || !a) return null;
  const hitungan = (buku.sebelumCocok.get(id) ?? 0) * (a.jenis === 'utang' ? -1 : 1);
  return (
    <Lembar
      judul="Saldo dicocokkan"
      tutup={nav.mundur}
      kaki={
        <button type="button" class="kedua bahaya" onClick={async () => (await simpanRekaman({ koleksi: 'cocok', hapus: id }, 'Pencocokan dihapus.')) && nav.mundur()}>
          <Trash2 size={17} /> Hapus pencocokan
        </button>
      }
    >
      <dl class="rincian">
        <dt>Akun</dt>
        <dd>{a.nama}</dd>
        <dt>Tanggal</dt>
        <dd>{labelTanggal(c.tanggal)}</dd>
        <dt>Menurut catatan</dt>
        <dd>{rp(hitungan)}</dd>
        <dt>Sebenarnya</dt>
        <dd>{rp(c.saldo)}</dd>
        <dt>Tidak tercatat</dt>
        <dd>{rp(Math.abs(hitungan - c.saldo))}</dd>
      </dl>
      <p class="petunjuk">Kalau pencocokan ini dihapus, saldo {a.nama} kembali ke hitungan dari catatan.</p>
    </Lembar>
  );
}

export function LembarAkunUbah({ id, jenisAkun }: { id?: string; jenisAkun?: JenisAkun }) {
  const { data, buku } = useToko();
  const lama = data.akun.find((x) => x.id === id);
  // Akun berisi tidak boleh hilang dari Beranda, nanti totalnya tidak sama dengan jumlah akun yang kelihatan.
  const masihIsi = !!lama && !lama.arsip && (buku.saldo.get(lama.id) ?? 0) !== 0;
  const [jenis, setJenis] = useState<JenisAkun>(lama?.jenis ?? jenisAkun ?? 'bank');
  const [nama, setNama] = useState(lama?.nama ?? '');
  const [saldo, setSaldo] = useState<number | null>(lama ? lama.saldoAwal : null);
  const [salah, setSalah] = useState<string | null>(null);
  const sekali = useSekali((f: () => Promise<boolean>) => f());
  if (id && !lama) return null;
  const info = JENIS_AKUN[jenis];

  const simpan = async () => {
    const n = nama.trim();
    const masalah = !n ? 'Beri nama akunnya dulu.' : data.akun.some((a) => a.id !== id && a.nama.toLowerCase() === n.toLowerCase()) ? 'Sudah ada akun dengan nama itu.' : null;
    setSalah(masalah);
    if (masalah) return false;
    const isi = { nama: n, jenis, emoji: info.emoji, saldoAwal: saldo ?? 0 };
    const akun: Akun = lama ? { ...lama, ...isi, diubah: waktuBaru() } : { ...rekamanBaru(), ...isi, tanggalAwal: hariIni(), urutan: Math.max(0, ...data.akun.map((a) => a.urutan)) + 1, arsip: false };
    if (await simpanRekaman({ koleksi: 'akun', simpan: akun }, lama ? `Akun ${n} diubah.` : `Akun ${n} ditambahkan.`)) {
      nav.mundur();
      return true;
    }
    return false;
  };
  const arsip = async () => {
    if (lama && (await simpanRekaman({ koleksi: 'akun', simpan: { ...lama, arsip: !lama.arsip, diubah: waktuBaru() } }, lama.arsip ? `Akun ${lama.nama} dipakai lagi.` : `Akun ${lama.nama} diarsipkan.`))) nav.mundur();
  };
  const hapus = async () => {
    if (lama && (await simpanRekaman({ koleksi: 'akun', hapus: lama.id }, `Akun ${lama.nama} dihapus.`))) nav.mundur();
  };

  return (
    <Lembar
      judul={lama ? 'Ubah akun' : 'Akun baru'}
      tutup={nav.mundur}
      kaki={
        <>
          {lama &&
            (akunTerpakai(lama.id) ? (
              <button type="button" class="kedua" onClick={arsip} disabled={masihIsi}>
                {lama.arsip ? <ArchiveRestore size={17} /> : <Archive size={17} />} {lama.arsip ? 'Pakai lagi' : 'Arsipkan'}
              </button>
            ) : (
              <button type="button" class="kedua bahaya" onClick={hapus}>
                <Trash2 size={17} /> Hapus
              </button>
            ))}
          <button type="submit" form="form-akun" class="utama">
            Simpan
          </button>
        </>
      }
    >
      <form
        id="form-akun"
        onSubmit={(e) => {
          e.preventDefault();
          void sekali(simpan);
        }}
      >
        <Pilihan nama="jenis-akun" label="Jenis" opsi={URUTAN_JENIS.map((j) => ({ id: j, label: JENIS_AKUN[j].label, emoji: JENIS_AKUN[j].emoji }))} nilai={jenis} ubah={(j) => setJenis(j as JenisAkun)} />
        <div class="bidang">
          <label for="nama-akun">Nama</label>
          <input id="nama-akun" type="text" maxLength={40} autoComplete="off" autofocus={!lama} placeholder={info.contoh} value={nama} onInput={(e) => setNama(e.currentTarget.value)} />
        </div>
        <div class="bidang">
          <label for="saldo-awal">{lama ? `Saldo awal, ${labelTanggal(lama.tanggalAwal).toLowerCase()}` : info.saldoAwal}</label>
          <InputRupiah id="saldo-awal" nilai={saldo} ubah={setSaldo} />
          {lama && <small>Untuk membetulkan saldo sekarang, pakai Cocokkan saldo.</small>}
        </div>
        {lama && akunTerpakai(lama.id) && !lama.arsip && (
          <p class="petunjuk">{masihIsi ? 'Akun bisa diarsipkan setelah saldonya nol. Pindahkan dulu lewat transfer.' : 'Akun yang diarsipkan hilang dari Beranda, tapi semua catatannya tetap ada.'}</p>
        )}
        {salah && (
          <p class="salah" role="alert">
            {salah}
          </p>
        )}
      </form>
    </Lembar>
  );
}
