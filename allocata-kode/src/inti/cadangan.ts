import { perbaiki } from './perbaikan';
import { tanggalSah } from './tanggal';
import { type Data, KOLEKSI, type Koleksi, type Rekaman, type Ujung, dataKosong } from './tipe';

export interface Cadangan {
  aplikasi: 'allocata';
  versi: 1;
  dibuat: number;
  data: Data;
}

export const buatCadangan = (data: Data, kini: number): string => JSON.stringify({ aplikasi: 'allocata', versi: 1, dibuat: kini, data } satisfies Cadangan, null, 1);

const teks = (x: unknown) => typeof x === 'string';
const bulat = (x: unknown) => Number.isSafeInteger(x);
const ujung = (x: unknown): x is Ujung => !!x && typeof x === 'object' && Object.keys(x).length === 1 && Object.entries(x).every(([k, v]) => (k === 'akun' || k === 'kategori') && teks(v));
const JENIS = ['tunai', 'bank', 'ewallet', 'darurat', 'investasi', 'utang'];

// biome-ignore lint: isi file dari luar memang belum dikenal bentuknya
const SAH: Record<Koleksi, (r: any) => boolean> = {
  akun: (r) => teks(r.nama) && JENIS.includes(r.jenis) && bulat(r.saldoAwal) && tanggalSah(r.tanggalAwal),
  kategori: (r) => teks(r.nama) && ['keluar', 'masuk'].includes(r.arah),
  transaksi: (r) => bulat(r.jumlah) && r.jumlah > 0 && tanggalSah(r.tanggal) && ujung(r.dari) && ujung(r.ke) && ('akun' in r.dari || 'akun' in r.ke),
  cocok: (r) => teks(r.akunId) && bulat(r.saldo) && tanggalSah(r.tanggal),
  favorit: (r) => teks(r.nama) && bulat(r.jumlah) && ujung(r.dari) && ujung(r.ke),
};

/** Membaca file cadangan. Melempar Error dengan pesan yang bisa langsung ditampilkan. */
export function bacaCadangan(isi: string): Cadangan {
  let x: Partial<Cadangan>;
  try {
    x = JSON.parse(isi);
  } catch {
    throw new Error('File ini bukan cadangan Allocata.');
  }
  if (x?.aplikasi !== 'allocata' || !x.data) throw new Error('File ini bukan cadangan Allocata.');
  if (x.versi !== 1) throw new Error('Cadangan ini dibuat oleh versi Allocata yang lebih baru.');
  let data = dataKosong();
  for (const k of KOLEKSI) {
    const daftar = (x.data as Data)[k] as unknown;
    if (!Array.isArray(daftar)) throw new Error('Cadangan ini tidak lengkap.');
    const rusak = daftar.findIndex((r: Rekaman) => !r || !teks(r.id) || !bulat(r.dibuat) || !bulat(r.diubah) || !SAH[k](r));
    if (rusak >= 0) throw new Error(`Cadangan ini rusak di bagian ${k}, nomor ${rusak + 1}.`);
    (data as unknown as Record<string, unknown>)[k] = daftar;
  }
  data = perbaiki(data, Date.now).data;
  const id = { akun: new Set(data.akun.map((a) => a.id)), kategori: new Set(data.kategori.map((a) => a.id)) };
  const dikenal = (u: Ujung) => ('akun' in u ? id.akun.has(u.akun) : id.kategori.has(u.kategori));
  const yatim = [...data.transaksi, ...data.favorit].some((t) => !dikenal(t.dari) || !dikenal(t.ke)) || data.cocok.some((c) => !id.akun.has(c.akunId));
  if (yatim) throw new Error('Cadangan ini menyebut akun atau kategori yang tidak ada di dalamnya.');
  return { aplikasi: 'allocata', versi: 1, dibuat: bulat(x.dibuat) ? x.dibuat! : 0, data };
}
