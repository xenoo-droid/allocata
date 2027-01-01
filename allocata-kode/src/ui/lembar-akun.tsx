import { Archive, ArchiveRestore, ArrowRightLeft, Copy, Pencil, Plus, Scale, Sprout, Trash2 } from 'lucide-preact';
import { useContext, useState } from 'preact/hooks';
import { JENIS_AKUN, URUTAN_JENIS } from '../inti/bawaan';
import { type BankBunga, bacaPersen, bankBunga, bungaAktif, infoBunga, tulisPersen } from '../inti/bunga';
import { JENIS_KANTONG, bankJago, kantongDari } from '../inti/kantong';
import { norekSah, rapikanNorek, samarkanNorek, tampilNorek } from '../inti/norek';
import { rp } from '../inti/rupiah';
import { geser, hariIni, labelTanggal, tanggalKalimat } from '../inti/tanggal';
import { type Akun, type JenisAkun, type JenisKantong, idAkun } from '../inti/tipe';
import type { Operasi } from '../simpan/gudang';
import { rekamanBaru, waktuBaru } from '../simpan/toko';
import { akunTerpakai, cocokkanSaldo, simpanRekaman } from './aksi';
import { BarisCatatan } from './baris';
import { salinTeks } from './hp';
import { type CalonKantong, IsianKantong, PILIHAN_KANTONG, kantongTerisi, operasiKantong } from './isian-kantong';
import { kabarkan } from './kabar';
import { namaAkun, useHariIni, useSekali, useToko } from './kait';
import { InputRupiah, Kosong, Lembar, Nominal, Pilihan, Tersembunyi } from './komponen';
import { nav } from './nav';
import { TargetAkun } from './target';

function Norek({ norek }: { norek: string }) {
  const sembunyi = useContext(Tersembunyi);
  const salin = () =>
    salinTeks(norek).then(
      () => kabarkan('Nomor rekening disalin.'),
      () => kabarkan('Tidak bisa menyalin. Tekan lama nomornya untuk menyalin sendiri.'),
    );
  return (
    <div class="norek">
      <span>
        <small>Nomor rekening</small>
        <b>{sembunyi ? samarkanNorek(norek) : tampilNorek(norek)}</b>
      </span>
      <button type="button" class="tautan" aria-label="Salin nomor rekening" onClick={salin}>
        <Copy size={15} /> Salin
      </button>
    </div>
  );
}

const KET_BUNGA: Record<BankBunga, string> = {
  seabank: 'Bunga masuk otomatis tiap hari mulai besok, dihitung dari saldo akhir hari sebelumnya.',
  jago: 'Perkiraan bunganya muncul di Beranda tiap tanggal 28 untuk dicek dulu. Berlaku juga untuk semua kantongnya.',
  blu: 'Khusus saldo bluSaving. Perkiraan bunganya muncul di Beranda tiap akhir bulan untuk dicek dulu.',
};
const KET_PERSEN: Record<BankBunga, string> = {
  seabank: 'Kosongkan untuk mengikuti SeaBank: 2,5%, atau 3,5% mulai saldo Rp 150 juta.',
  jago: 'Kosongkan untuk 0,5%. Isi 1,5 kalau Jago-mu terhubung ke GoPay atau Bibit.',
  blu: 'Kosongkan untuk mengikuti bluSaving: 2,75%, 3% di atas Rp 10 juta, atau 3,25% mulai Rp 500 juta.',
};

/** Suku bunga dan perkiraan yang sudah terkumpul, atau tombol untuk menyalakannya di bank yang didukung. */
function InfoBunga({ a }: { a: Akun }) {
  const { data, buku } = useToko();
  const kini = useHariIni();
  const info = infoBunga(data, buku, a, kini);
  if (info) {
    return (
      <p class="petunjuk">
        Bunga {tulisPersen(info.persen)}% per tahun{info.cair ? <>, terkumpul sekitar <Nominal n={info.terkumpul ?? 0} />. Masuk {tanggalKalimat(info.cair, kini)}.</> : ', masuk otomatis tiap hari.'}
      </p>
    );
  }
  if (a.arsip || !bankBunga(a)) return null;
  return (
    <button type="button" class="tautan" onClick={() => nav.buka({ jenis: 'akun-ubah', id: a.id })}>
      <Sprout size={15} /> Hitung bunga otomatis
    </button>
  );
}

export function LembarAkun({ id }: { id: string }) {
  const { data, buku } = useToko();
  const a = data.akun.find((x) => x.id === id);
  if (!a) return null;
  const s = buku.saldo.get(id) ?? 0;
  const baris = buku.baris.filter((b) => idAkun(b.dari) === id || idAkun(b.ke) === id);
  return (
    <Lembar judul={namaAkun(a)} tutup={nav.mundur}>
      <div class="saldo-akun">
        <p>{a.jenis === 'utang' ? 'Sisa utang' : a.jenis === 'investasi' ? 'Modal yang disetor' : 'Saldo'}</p>
        <strong>
          <Nominal n={a.jenis === 'utang' ? -s : s} />
        </strong>
        {a.norek && <Norek norek={a.norek} />}
        <InfoBunga a={a} />
        <TargetAkun a={a} />
        <div class="tombol-baris">
          {a.jenis !== 'investasi' && (
            <button type="button" class="utama" onClick={() => nav.buka({ jenis: 'cocokkan', akunId: id })}>
              <Scale size={17} /> Cocokkan saldo
            </button>
          )}
          <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'akun-ubah', id })}>
            <Pencil size={16} /> Ubah
          </button>
          {bankJago(a) && !a.arsip && (
            <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'akun-ubah', induk: id })}>
              <Plus size={16} /> Tambah kantong
            </button>
          )}
        </div>
      </div>
      {baris.length ? baris.slice(0, 15).map((b) => <BarisCatatan key={b.id} b={b} akun={id} />) : <Kosong emoji="📖">Belum ada catatan di akun ini.</Kosong>}
      {baris.length > 15 && (
        <button type="button" class="kedua penuh" onClick={() => nav.ke('catatan', { akun: id })}>
          Lihat semua {baris.length} catatan
        </button>
      )}
    </Lembar>
  );
}

/** Isi satu rekening Bank Jago: totalnya, lalu Kantong Utama dan kantong lainnya. */
export function LembarKantong({ id }: { id: string }) {
  const { data, buku } = useToko();
  const a = data.akun.find((x) => x.id === id);
  if (!a) return null;
  const isi = [a, ...kantongDari(id, data.akun)];
  const saldo = (x: Akun) => buku.saldo.get(x.id) ?? 0;
  return (
    <Lembar judul={a.nama} tutup={nav.mundur}>
      <div class="saldo-akun">
        <p>Total semua kantong</p>
        <strong>
          <Nominal n={isi.reduce((n, x) => n + saldo(x), 0)} />
        </strong>
        {!bungaAktif(a) && <InfoBunga a={a} />}
        <div class="tombol-baris">
          {isi.length > 1 && (
            <button type="button" class="utama" onClick={() => nav.buka({ jenis: 'catat', isi: { jenis: 'transfer', jumlah: null, akunDari: id } })}>
              <ArrowRightLeft size={17} /> Pindahkan uang
            </button>
          )}
          <button type="button" class="kedua" onClick={() => nav.buka({ jenis: 'akun-ubah', induk: id })}>
            <Plus size={16} /> Tambah kantong
          </button>
        </div>
      </div>
      {isi.map((x) => (
        <button key={x.id} type="button" class="baris" onClick={() => nav.buka({ jenis: 'akun', id: x.id })}>
          <span class="bulat" aria-hidden="true">
            {x === a ? '⭐' : x.emoji}
          </span>
          <span class="baris-isi">
            <strong>{x === a ? 'Kantong Utama' : x.nama}</strong>
            {x.kantong && <small>{JENIS_KANTONG[x.kantong].label}</small>}
          </span>
          <span class={saldo(x) < 0 ? 'baris-nominal minus' : 'baris-nominal'}>
            <Nominal n={saldo(x)} />
          </span>
        </button>
      ))}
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
      judul={`Cocokkan ${namaAkun(a)}`}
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
        <dd>{namaAkun(a)}</dd>
        <dt>Tanggal</dt>
        <dd>{labelTanggal(c.tanggal)}</dd>
        <dt>Menurut catatan</dt>
        <dd>{rp(hitungan)}</dd>
        <dt>Sebenarnya</dt>
        <dd>{rp(c.saldo)}</dd>
        <dt>Tidak tercatat</dt>
        <dd>{rp(Math.abs(hitungan - c.saldo))}</dd>
      </dl>
      <p class="petunjuk">Kalau pencocokan ini dihapus, saldo {namaAkun(a)} kembali ke hitungan dari catatan.</p>
    </Lembar>
  );
}

/** `induk` diisi kalau yang dibuat adalah kantong baru di rekening Bank Jago itu. */
export function LembarAkunUbah({ id, jenisAkun, induk: indukBaru }: { id?: string; jenisAkun?: JenisAkun; induk?: string }) {
  const { data, buku } = useToko();
  const lama = data.akun.find((x) => x.id === id);
  // Akun berisi tidak boleh hilang dari Beranda, nanti totalnya tidak sama dengan jumlah akun yang kelihatan.
  const masihIsi = !!lama && !lama.arsip && (buku.saldo.get(lama.id) ?? 0) !== 0;
  const [jenis, setJenis] = useState<JenisAkun>(lama?.jenis ?? jenisAkun ?? 'bank');
  const [nama, setNama] = useState(lama?.nama ?? '');
  const [saldo, setSaldo] = useState<number | null>(lama ? lama.saldoAwal : null);
  const [norek, setNorek] = useState(tampilNorek(lama?.norek ?? ''));
  const [bunga, setBunga] = useState(!!lama?.bungaSejak);
  const [persen, setPersen] = useState(lama?.bungaPersen === undefined ? '' : tulisPersen(lama.bungaPersen));
  const [kantong, setKantong] = useState<JenisKantong>(lama?.kantong ?? 'bayar');
  const [daftarKantong, setDaftarKantong] = useState<CalonKantong[]>([]);
  const [sumber, setSumber] = useState<'utama' | 'baru'>('utama');
  const [salah, setSalah] = useState<string | null>(null);
  const sekali = useSekali((f: () => Promise<boolean>) => f());
  const idInduk = lama?.induk ?? indukBaru;
  const induk = data.akun.find((x) => x.id === idInduk);
  if ((id && !lama) || (indukBaru && !induk)) return null;
  const sebutan = idInduk ? 'Kantong' : 'Akun';
  const info = idInduk ? { ...JENIS_AKUN.bank, ...JENIS_KANTONG[kantong] } : JENIS_AKUN[jenis];
  const pakaiNorek = !!idInduk || jenis === 'bank';
  const jagoBaru = !lama && !idInduk && bankJago({ nama, jenis });
  const punyaKantong = !!lama && data.akun.some((x) => x.induk === lama.id);
  const kantongAktif = !!lama && kantongDari(lama.id, data.akun).length > 0;
  const bank = idInduk ? undefined : bankBunga({ nama, jenis });
  const pakaiPersen = idInduk ? !!induk && bungaAktif(induk) : !!bank && bunga;
  const saldoUtama = buku.saldo.get(idInduk ?? '') ?? 0;

  const simpan = async () => {
    const n = nama.trim();
    const tambahan = jagoBaru ? kantongTerisi(daftarKantong) : [];
    const namaBaru = [n, ...tambahan.map((k) => k.nama)].map((x) => x.toLowerCase());
    const dariUtama = !lama && !!induk && sumber === 'utama' ? (saldo ?? 0) : 0;
    const masalah = !n
      ? `Beri nama ${sebutan.toLowerCase()}nya dulu.`
      : namaBaru.includes('')
        ? 'Ada kantong yang belum diberi nama.'
        : data.akun.some((a) => a.id !== id && namaBaru.includes(a.nama.toLowerCase())) || new Set(namaBaru).size < namaBaru.length
          ? 'Sudah ada akun atau kantong dengan nama itu.'
          : dariUtama > Math.max(0, saldoUtama)
            ? `Saldo Kantong Utama hanya ${rp(saldoUtama)}.`
            : pakaiNorek && !norekSah(norek)
              ? 'Nomor rekening hanya berisi 6 sampai 20 angka.'
              : pakaiPersen && bacaPersen(persen) === null
                ? 'Isi bunganya dengan angka 0 sampai 20, misalnya 3,25.'
                : null;
    setSalah(masalah);
    if (masalah) return false;
    const isi = { nama: n, jenis: idInduk ? ('bank' as const) : jenis, emoji: info.emoji, saldoAwal: dariUtama ? 0 : (saldo ?? 0), ...(idInduk && { induk: idInduk, kantong }), norek: (pakaiNorek && rapikanNorek(norek)) || undefined, bungaSejak: bank && bunga ? (lama?.bungaSejak ?? geser(hariIni(), 1)) : undefined, ...(pakaiPersen && { bungaPersen: bacaPersen(persen) ?? undefined }) };
    const urutan = Math.max(0, ...data.akun.map((a) => a.urutan)) + 1;
    const akun: Akun = lama ? { ...lama, ...isi, diubah: waktuBaru() } : { ...rekamanBaru(), ...isi, tanggalAwal: hariIni(), urutan, arsip: false };
    const ops: Operasi[] = [{ koleksi: 'akun', simpan: akun }, ...operasiKantong(akun.id, tambahan, urutan + 1)];
    // Uangnya sudah ada di saldo Bank Jago, jadi dipindah supaya totalnya tidak terhitung dua kali.
    if (dariUtama) ops.push({ koleksi: 'transaksi', simpan: { ...rekamanBaru(), tanggal: hariIni(), jumlah: dariUtama, dari: { akun: idInduk! }, ke: { akun: akun.id }, catatan: '' } });
    if (await simpanRekaman(ops, `${sebutan} ${n} ${lama ? 'diubah' : 'ditambahkan'}.`)) {
      nav.mundur();
      return true;
    }
    return false;
  };
  const arsip = async () => {
    if (lama && (await simpanRekaman({ koleksi: 'akun', simpan: { ...lama, arsip: !lama.arsip, diubah: waktuBaru() } }, `${sebutan} ${lama.nama} ${lama.arsip ? 'dipakai lagi' : 'diarsipkan'}.`))) nav.mundur();
  };
  const hapus = async () => {
    if (lama && (await simpanRekaman({ koleksi: 'akun', hapus: lama.id }, `${sebutan} ${lama.nama} dihapus.`))) nav.tutupLembar();
  };

  return (
    <Lembar
      judul={idInduk ? (lama ? 'Ubah kantong' : `Kantong baru di ${induk?.nama}`) : lama ? 'Ubah akun' : 'Akun baru'}
      salah={salah}
      tutup={nav.mundur}
      kaki={
        <>
          {lama &&
            (akunTerpakai(lama.id) ? (
              <button type="button" class="kedua" onClick={arsip} disabled={masihIsi || kantongAktif}>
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
        {idInduk && <Pilihan nama="jenis-kantong" label="Jenis" opsi={PILIHAN_KANTONG} nilai={kantong} ubah={(j) => setKantong(j as JenisKantong)} />}
        {!idInduk && !punyaKantong && <Pilihan nama="jenis-akun" label="Jenis" opsi={URUTAN_JENIS.map((j) => ({ id: j, label: JENIS_AKUN[j].label, emoji: JENIS_AKUN[j].emoji }))} nilai={jenis} ubah={(j) => setJenis(j as JenisAkun)} />}
        <div class="bidang">
          <label for="nama-akun">Nama</label>
          <input id="nama-akun" type="text" maxLength={40} autoComplete="off" autofocus={!lama} placeholder={info.contoh} value={nama} onInput={(e) => setNama(e.currentTarget.value)} />
        </div>
        <div class="bidang">
          <label for="saldo-awal">{lama ? `Saldo awal, ${tanggalKalimat(lama.tanggalAwal)}` : jagoBaru ? 'Saldo Kantong Utama' : induk ? 'Isi kantong sekarang' : info.saldoAwal}</label>
          <InputRupiah id="saldo-awal" nilai={saldo} ubah={setSaldo} />
          {lama && <small>Untuk membetulkan saldo sekarang, pakai Cocokkan saldo.</small>}
        </div>
        {!lama && induk && (
          <>
            <Pilihan
              nama="sumber-kantong"
              label="Uang ini"
              opsi={[
                { id: 'utama', label: 'Sudah termasuk saldo Kantong Utama' },
                { id: 'baru', label: 'Belum tercatat di Allocata' },
              ]}
              nilai={sumber}
              ubah={(x) => setSumber(x as typeof sumber)}
            />
            <p class="petunjuk">
              {sumber === 'utama' ? (
                <>
                  Dipindah dari Kantong Utama, saldonya sekarang <Nominal n={saldoUtama} />. Total {induk.nama} tetap.
                </>
              ) : (
                `Total ${induk.nama} bertambah sebesar isi kantong ini.`
              )}
            </p>
          </>
        )}
        {pakaiNorek && (
          <div class="bidang">
            <label for="norek">Nomor rekening{jagoBaru && ' Kantong Utama'}</label>
            <input id="norek" type="text" inputMode="numeric" maxLength={30} autoComplete="off" placeholder="Boleh kosong" value={norek} onInput={(e) => setNorek(e.currentTarget.value)} />
          </div>
        )}
        {bank && (
          <>
            <Pilihan
              nama="bunga"
              label="Hitung bunga otomatis"
              opsi={[
                { id: 'tidak', label: 'Tidak' },
                { id: 'ya', label: 'Ya' },
              ]}
              nilai={bunga ? 'ya' : 'tidak'}
              ubah={(x) => setBunga(x === 'ya')}
            />
            {bunga && <p class="petunjuk">{KET_BUNGA[bank]}</p>}
          </>
        )}
        {pakaiPersen && (
          <div class="bidang">
            <label for="persen-bunga">Bunga per tahun{bank === 'jago' && ' Kantong Utama'}, dalam persen</label>
            <input id="persen-bunga" type="text" inputMode="decimal" maxLength={7} autoComplete="off" placeholder="Bawaan" value={persen} onInput={(e) => setPersen(e.currentTarget.value)} />
            <small>{bank ? KET_PERSEN[bank] : kantong === 'nabung' ? 'Kosongkan untuk 3,25%. Isi 4 untuk Kantong Terkunci.' : KET_PERSEN.jago}</small>
          </div>
        )}
        {jagoBaru && <IsianKantong awalan="baru" isi={daftarKantong} ubah={setDaftarKantong} />}
        {lama && akunTerpakai(lama.id) && !lama.arsip && (
          <p class="petunjuk">{kantongAktif ? 'Akun ini bisa diarsipkan setelah semua kantongnya diarsipkan.' : masihIsi ? 'Akun bisa diarsipkan setelah saldonya nol. Pindahkan dulu lewat transfer.' : 'Akun yang diarsipkan hilang dari Beranda, tapi semua catatannya tetap ada.'}</p>
        )}
      </form>
    </Lembar>
  );
}
