import { jatahKategori } from './budget';
import type { Rentang } from './periode';
import { angka, bacaRupiah } from './rupiah';
import type { Data, Kategori } from './tipe';

/** Membaca jatah budget dari tabel markdown, misalnya hasil menyusun budget bareng AI. */

export interface BarisTabel {
  /** Nomor baris di teks yang ditempel. */
  no: number;
  nama: string;
  emoji?: string;
  jumlah: number;
}
export interface HasilTabel {
  baris: BarisTabel[];
  masalah: string[];
  /** Baris total. Jumlahnya dihitung sendiri oleh aplikasi. */
  total: number;
}

const EMOJI = /(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/u;
const KOLOM_NAMA = /^(nama )?(kategori|category|pos|keperluan|kebutuhan)\b/i;
const KOLOM_JUMLAH = /^(jatah|budget|bujet|anggaran|nominal|jumlah|limit|batas|alokasi|amount)\b/i;
const TOTAL = /^(sub ?|grand )?total\b|^jumlah$/i;

const sel = (baris: string): string[] =>
  baris
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((s) => s.replace(/\\\|/g, '|').replace(/<br\s*\/?>/gi, ' ').replace(/\*\*|__|[*`~]/g, '').trim());

const pemisah = (s: string[]) => s.every((x) => /^:?-+:?$/.test(x));

/** "Rp 900.000,00", "900rb/bulan", dan "IDR 900.000" juga dimengerti. */
const nominal = (s: string) => bacaRupiah(s.replace(/\/\s*(bulan|bln|periode)$/i, '').replace(/^idr\s*/i, '').replace(/,(-|00)$/, '').trim());

export function bacaTabelBudget(teks: string): HasilTabel {
  const hasil: HasilTabel = { baris: [], masalah: [], total: 0 };
  const isi = teks
    .split(/\r?\n/)
    .map((t, i) => ({ no: i + 1, teks: t }))
    .filter((b) => b.teks.includes('|'))
    .map((b) => ({ no: b.no, sel: sel(b.teks) }));
  if (!isi.length) {
    if (teks.trim()) hasil.masalah.push('Tabelnya belum ketemu. Tiap baris butuh garis tegak, misalnya | Makan | 900.000 |.');
    return hasil;
  }
  let [kNama, kJumlah] = [0, 1];
  const kepala = isi[0].sel;
  const adaPemisah = !!isi[1] && pemisah(isi[1].sel);
  const [n, j] = [kepala.findIndex((s) => KOLOM_NAMA.test(s)), kepala.findIndex((s) => KOLOM_JUMLAH.test(s))];
  const berkepala = adaPemisah || (n >= 0 && j >= 0);
  if (berkepala) {
    if (n >= 0 && j >= 0) [kNama, kJumlah] = [n, j];
    else if (kepala.length !== 2) {
      hasil.masalah.push('Judul kolomnya belum dikenali. Pakai "Kategori" dan "Jatah".');
      return hasil;
    }
  }
  const sudah = new Set<string>();
  for (const b of berkepala ? isi.slice(1) : isi) {
    if (pemisah(b.sel) || b.sel.every((s) => !s)) continue;
    const mentah = b.sel[kNama] ?? '';
    const nama = mentah.replace(new RegExp(EMOJI, 'gu'), '').replace(/\s+/g, ' ').trim();
    const tulis = b.sel[kJumlah] ?? '';
    if (TOTAL.test(nama)) {
      hasil.total++;
      continue;
    }
    const jumlah = nominal(tulis);
    const kunci = ratakan(nama);
    const salah = !nama
      ? 'nama kategorinya kosong.'
      : nama.length > 40
        ? 'nama kategorinya lebih dari 40 huruf.'
        : !tulis
          ? `jatah ${nama} belum diisi.`
          : jumlah === null || !Number.isSafeInteger(jumlah)
            ? `"${tulis}" bukan nominal. Contoh yang benar: 900.000, 900rb, atau 1,5jt.`
            : jumlah === 0
              ? `jatah ${nama} nol. Hapus barisnya kalau tidak perlu.`
              : sudah.has(kunci)
                ? `${nama} tertulis dua kali.`
                : null;
    if (salah) hasil.masalah.push(`Baris ${b.no}: ${salah}`);
    else {
      sudah.add(kunci);
      hasil.baris.push({ no: b.no, nama, emoji: mentah.match(EMOJI)?.[0], jumlah: jumlah! });
    }
  }
  if (!hasil.baris.length && !hasil.masalah.length) hasil.masalah.push('Tabelnya belum punya isi.');
  return hasil;
}

const ratakan = (s: string) => s.toLowerCase().replace(/&/g, ' dan ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Kategori yang namanya sama, atau satu-satunya yang memuat semua katanya ("Kopi" cocok dengan "Jajan dan kopi"). */
export function cocokkanKategori(nama: string, kategori: Kategori[]): string | undefined {
  const keluar = kategori.filter((k) => k.arah === 'keluar');
  const dicari = ratakan(nama);
  const sama = keluar.filter((k) => ratakan(k.nama) === dicari);
  if (sama.length) return (sama.find((k) => !k.arsip) ?? sama[0]).id;
  const kata = dicari.split(' ');
  const mirip = keluar.filter((k) => !k.arsip && kata.every((x) => ratakan(k.nama).split(' ').includes(x)));
  return mirip.length === 1 ? mirip[0].id : undefined;
}

const CONTOH = [900_000, 300_000, 750_000, 200_000];

/** Contoh memakai kategori dan jatah yang sudah ada, jadi namanya pasti cocok. Yang belum berjatah diberi angka contoh. */
export function contohTabel(data: Data, r: Rentang): string {
  const aktif = data.kategori.filter((k) => k.arah === 'keluar' && !k.arsip).sort((a, b) => a.urutan - b.urutan);
  const berjatah = aktif.map((k) => ({ nama: k.nama, jumlah: jatahKategori(data, k.id, r).jatah })).filter((x) => x.jumlah);
  const isi = berjatah.length ? berjatah : aktif.slice(0, 4).map((k, i) => ({ nama: k.nama, jumlah: CONTOH[i] }));
  return ['| Kategori | Jatah |', '| --- | --- |', ...isi.map((x) => `| ${x.nama.replace(/\|/g, '\\|')} | ${angka(x.jumlah)} |`)].join('\n');
}
