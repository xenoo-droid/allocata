import { type Buku, susunBuku } from '../inti/buku';
import { perbaiki } from '../inti/perbaikan';
import { type Data, type Rekaman, dataKosong } from '../inti/tipe';
import { type Gudang, type Operasi, gudangPerangkat, gudangSementara } from './gudang';

function terapkan(data: Data, ops: Operasi[]): Data {
  const baru = { ...data } as Record<string, Rekaman[]>;
  for (const op of ops) {
    const id = 'hapus' in op ? op.hapus : op.simpan.id;
    const lain = baru[op.koleksi].filter((r) => r.id !== id);
    baru[op.koleksi] = 'hapus' in op ? lain : [...lain, op.simpan];
  }
  return baru as unknown as Data;
}

const kebalikan = (op: Operasi, data: Data): Operasi => {
  const id = 'hapus' in op ? op.hapus : op.simpan.id;
  const lama = (data[op.koleksi] as Rekaman[]).find((r) => r.id === id);
  return (lama ? { koleksi: op.koleksi, simpan: lama } : { koleksi: op.koleksi, hapus: id }) as Operasi;
};

class Toko {
  data: Data = dataKosong();
  buku: Buku = susunBuku(this.data);
  siap = false;
  tetap = true;
  cadanganTerakhir: number | undefined;
  #gudang: Gudang = gudangSementara();
  #pendengar = new Set<() => void>();
  #saluran: BroadcastChannel | undefined;

  /** Mengembalikan jumlah catatan rusak dari versi lama yang dibetulkan. */
  async mulai(): Promise<number> {
    let dibetulkan = 0;
    try {
      this.#gudang = await gudangPerangkat();
      const p = perbaiki(await this.#gudang.muat(), waktuBaru);
      const ops: Operasi[] = [...p.transaksi.map((simpan): Operasi => ({ koleksi: 'transaksi', simpan })), ...p.favorit.map((simpan): Operasi => ({ koleksi: 'favorit', simpan }))];
      if (ops.length) await this.#gudang.tulis(ops);
      this.#pasang(p.data);
      dibetulkan = p.transaksi.length;
    } catch (e) {
      console.warn('Penyimpanan perangkat tidak tersedia:', e);
      this.#gudang = gudangSementara();
      this.#pasang(dataKosong());
    }
    this.tetap = this.#gudang.tetap;
    this.cadanganTerakhir = await this.#gudang.bacaMeta<number>('cadanganTerakhir');
    this.siap = true;
    this.#kabari();
    // Tab lain di perangkat yang sama ikut memuat ulang.
    if (this.tetap && 'BroadcastChannel' in globalThis) {
      this.#saluran = new BroadcastChannel('allocata');
      this.#saluran.onmessage = () => void this.#muat();
    }
    return dibetulkan;
  }

  langgan(f: () => void): () => void {
    this.#pendengar.add(f);
    return () => this.#pendengar.delete(f);
  }

  /**
   * Perubahan langsung tampil. Menulisnya ke penyimpanan HP bisa makan beberapa detik, jadi jangan membuat layar menunggu
   * `tersimpan`. Kalau gagal ditulis, data kembali seperti isi penyimpanan dan `tersimpan` ditolak.
   */
  jalankan(ops: Operasi[]): { tersimpan: Promise<void>; urungkan: () => Promise<void> } {
    const balik = ops.map((op) => kebalikan(op, this.data)).reverse();
    this.#pasang(terapkan(this.data, ops));
    return { tersimpan: this.#tulis(ops), urungkan: () => this.jalankan(balik).tersimpan };
  }

  async #tulis(ops: Operasi[]) {
    try {
      await this.#gudang.tulis(ops);
    } catch (e) {
      if (this.tetap) await this.#muat();
      throw e;
    }
    this.#saluran?.postMessage('ubah');
  }

  async gantiSemua(data: Data) {
    await this.#gudang.gantiSemua(data);
    this.#pasang(data);
    this.#saluran?.postMessage('ubah');
  }

  async tandaiCadangan() {
    this.cadanganTerakhir = Date.now();
    await this.#gudang.tulisMeta('cadanganTerakhir', this.cadanganTerakhir);
    this.#kabari();
  }

  async #muat() {
    this.#pasang(await this.#gudang.muat());
  }
  #pasang(data: Data) {
    this.data = data;
    this.buku = susunBuku(data);
    this.#kabari();
  }
  #kabari() {
    for (const f of this.#pendengar) f();
  }
}

export const toko = new Toko();

/** crypto.randomUUID() tidak ada saat dibuka lewat alamat WiFi (http), jadi dibuat sendiri. */
export const idBaru = (): string => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

let waktuAkhir = 0;
/** Waktu sekarang, selalu lebih besar dari panggilan sebelumnya supaya urutan catatan tidak pernah seri. */
export const waktuBaru = (): number => (waktuAkhir = Math.max(Date.now(), waktuAkhir + 1));
export const rekamanBaru = (): Rekaman => {
  const w = waktuBaru();
  return { id: idBaru(), dibuat: w, diubah: w };
};
