import { Archive, ArchiveRestore } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { WARNA } from '../inti/bawaan';
import type { Arah, Kategori } from '../inti/tipe';
import { rekamanBaru, waktuBaru } from '../simpan/toko';
import { simpanRekaman } from './aksi';
import { useSekali, useToko } from './kait';
import { Lembar } from './komponen';
import { nav } from './nav';

const EMOJI: Record<Arah, string[]> = {
  keluar: ['🍜', '☕', '🏠', '🛵', '📚', '📱', '🛒', '🎮', '💊', '🏷️', '👕', '✈️', '🎁', '🐱', '💇', '🔧', '🤲', '📦'],
  masuk: ['🎓', '💼', '🎁', '✨', '💻', '🏆', '🛍️', '💰'],
};

export function LembarKategori({ id, arah }: { id?: string; arah: Arah }) {
  const { data } = useToko();
  const lama = data.kategori.find((k) => k.id === id);
  const [nama, setNama] = useState(lama?.nama ?? '');
  const [emoji, setEmoji] = useState(lama?.emoji ?? EMOJI[arah][0]);
  const [warna, setWarna] = useState(lama?.warna ?? WARNA[data.kategori.length % WARNA.length]);
  const [salah, setSalah] = useState<string | null>(null);
  const sekali = useSekali((f: () => Promise<boolean>) => f());
  if (id && !lama) return null;
  const aktifLain = data.kategori.some((k) => k.arah === arah && !k.arsip && k.id !== id);

  const simpan = async () => {
    const n = nama.trim();
    const kembar = data.kategori.some((k) => k.id !== id && k.arah === arah && k.nama.toLowerCase() === n.toLowerCase());
    const masalah = !n ? 'Beri nama kategorinya dulu.' : kembar ? 'Sudah ada kategori dengan nama itu.' : null;
    setSalah(masalah);
    if (masalah) return false;
    const isi = { nama: n, emoji: emoji.trim() || EMOJI[arah][0], warna };
    const k: Kategori = lama ? { ...lama, ...isi, diubah: waktuBaru() } : { ...rekamanBaru(), ...isi, arah, urutan: Math.max(0, ...data.kategori.map((x) => x.urutan)) + 1, arsip: false };
    if (await simpanRekaman({ koleksi: 'kategori', simpan: k }, `Kategori ${n} disimpan.`)) {
      nav.mundur();
      return true;
    }
    return false;
  };
  const arsip = async () => {
    if (lama && (await simpanRekaman({ koleksi: 'kategori', simpan: { ...lama, arsip: !lama.arsip, diubah: waktuBaru() } }, lama.arsip ? `Kategori ${lama.nama} dipakai lagi.` : `Kategori ${lama.nama} diarsipkan.`))) nav.mundur();
  };

  return (
    <Lembar
      judul={lama ? 'Ubah kategori' : arah === 'keluar' ? 'Kategori pengeluaran baru' : 'Kategori pemasukan baru'}
      tutup={nav.mundur}
      kaki={
        <>
          {lama && (aktifLain || lama.arsip) && (
            <button type="button" class="kedua" onClick={arsip}>
              {lama.arsip ? <ArchiveRestore size={17} /> : <Archive size={17} />} {lama.arsip ? 'Pakai lagi' : 'Arsipkan'}
            </button>
          )}
          <button type="submit" form="form-kategori" class="utama">
            Simpan
          </button>
        </>
      }
    >
      <form
        id="form-kategori"
        onSubmit={(e) => {
          e.preventDefault();
          void sekali(simpan);
        }}
      >
        <div class="bidang">
          <label for="nama-kategori">Nama</label>
          <div class="dengan-emoji">
            <input type="text" class="emoji" aria-label="Emoji" maxLength={8} value={emoji} onInput={(e) => setEmoji(e.currentTarget.value)} />
            <input id="nama-kategori" type="text" maxLength={40} autoComplete="off" autofocus={!lama} value={nama} onInput={(e) => setNama(e.currentTarget.value)} />
          </div>
        </div>
        <div class="petak-emoji" role="group" aria-label="Pilih emoji">
          {EMOJI[arah].map((x) => (
            <button key={x} type="button" aria-pressed={x === emoji} onClick={() => setEmoji(x)}>
              {x}
            </button>
          ))}
        </div>
        <div class="petak-warna" role="group" aria-label="Pilih warna">
          {WARNA.map((w) => (
            <button key={w} type="button" aria-label={`Warna ${w}`} aria-pressed={w === warna} style={{ background: w }} onClick={() => setWarna(w)} />
          ))}
        </div>
        {lama && <p class="petunjuk">Kategori yang diarsipkan tidak muncul di form, tapi catatan lamanya tetap memakai kategori ini.</p>}
        {salah && (
          <p class="salah" role="alert">
            {salah}
          </p>
        )}
      </form>
    </Lembar>
  );
}
