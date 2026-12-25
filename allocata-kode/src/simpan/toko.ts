import { type Buku, susunBuku } from '../inti/buku';
import { akunTerputus, perbaiki } from '../inti/perbaikan';
import { type Akun, type Data, KOLEKSI, type Rekaman, dataKosong } from '../inti/tipe';
import { type Gudang, type Isi, type MetaSinkron, type Nisan, type Operasi, gudangPerangkat, gudangSementara, kunciRekaman } from './gudang';

function terapkan(data: Data, ops: Operasi[]): Data {
  const baru = { ...data } as Record<string, Rekaman[]>;
  // Memulihkan cadangan bisa mengubah ribuan rekaman, jadi satu bagian cukup disaring sekali.
  const perKoleksi = new Map<string, Operasi[]>();
  for (const op of ops) perKoleksi.set(op.koleksi, [...(perKoleksi.get(op.koleksi) ?? []), op]);
  for (const [k, isi] of perKoleksi) {
    const kena = new Set(isi.map(idOperasi));
    baru[k] = [...baru[k].filter((r) => !kena.has(r.id)), ...isi.flatMap((op) => ('hapus' in op ? [] : [op.simpan]))];
  }
  return baru as unknown as Data;
}

const idOperasi = (op: Operasi) => ('hapus' in op ? op.hapus : op.simpan.id);
const cari = (data: Data, op: Operasi) => (data[op.koleksi] as Rekaman[]).find((r) => r.id === idOperasi(op));

const kebalikan = (op: Operasi, data: Data): Operasi => {
  const lama = cari(data, op);
  return (lama ? { koleksi: op.koleksi, simpan: lama } : { koleksi: op.koleksi, hapus: idOperasi(op) }) as Operasi;
};

class Toko {
  data: Data = dataKosong();
  buku: Buku = susunBuku(this.data);
  siap = false;
  /** Tab lain masih memakai versi sebelumnya, jadi datanya belum bisa dibuka. */
  terhalang = false;
  tetap = true;
  cadanganTerakhir: number | undefined;
  /** Pengingat cadangan disembunyikan sampai waktu ini. */
  tundaCadangan = 0;
  sinkron: MetaSinkron | undefined;
  gudang: Gudang = gudangSementara();
  /** Dipanggil setelah ada perubahan yang tertulis di perangkat ini. */
  sesudahTulis: () => void = () => {};
  #nisan = new Map<string, Nisan>();
  #versi = 0;
  #pendengar = new Set<() => void>();
  #saluran: BroadcastChannel | undefined;

  /** Mengembalikan jumlah catatan rusak dari versi lama yang dibetulkan. */
  async mulai(): Promise<number> {
    let dibetulkan = 0;
    try {
      this.gudang = await gudangPerangkat(() => {
        this.terhalang = true;
        this.#kabari();
      });
      this.#pasangIsi(await this.gudang.muat());
      const p = perbaiki(this.data, () => waktuBaru());
      const ops: Operasi[] = [...p.transaksi.map((simpan): Operasi => ({ koleksi: 'transaksi', simpan })), ...p.favorit.map((simpan): Operasi => ({ koleksi: 'favorit', simpan }))];
      if (ops.length) await this.jalankan(ops).tersimpan;
      dibetulkan = p.transaksi.length;
    } catch (e) {
      console.warn('Penyimpanan perangkat tidak tersedia:', e);
      this.gudang = gudangSementara();
      this.#pasang(dataKosong());
    }
    this.tetap = this.gudang.tetap;
    this.cadanganTerakhir = await this.gudang.bacaMeta<number>('cadanganTerakhir');
    this.tundaCadangan = (await this.gudang.bacaMeta<number>('tundaCadangan')) ?? 0;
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
  jalankan(mentah: Operasi[]): { tersimpan: Promise<void>; urungkan: () => Promise<void> } {
    const balik = mentah.map((op) => kebalikan(op, this.data)).reverse();
    const ops = mentah.map((op) => this.#bubuhiWaktu(op));
    for (const op of ops) {
      const kunci = kunciRekaman(op.koleksi, idOperasi(op));
      if ('hapus' in op) this.#nisan.set(kunci, { kunci, koleksi: op.koleksi, id: op.hapus, diubah: op.waktu!, lama: op.lama });
      else this.#nisan.delete(kunci);
    }
    this.#versi++;
    this.#pasang(terapkan(this.data, ops));
    return { tersimpan: this.#tulis(ops), urungkan: () => this.jalankan(balik).tersimpan };
  }

  /** Antar perangkat, yang terbaru menang. Jadi tiap perubahan, termasuk Urungkan, harus lebih baru dari yang digantikannya. */
  #bubuhiWaktu(op: Operasi): Operasi {
    const lama = cari(this.data, op);
    const akhir = Math.max(lama?.diubah ?? 0, this.#nisan.get(kunciRekaman(op.koleksi, idOperasi(op)))?.diubah ?? 0);
    if ('hapus' in op) return { ...op, waktu: waktuBaru(akhir), lama } as Operasi;
    return op.simpan.diubah > akhir ? op : ({ ...op, simpan: { ...op.simpan, diubah: waktuBaru(akhir) } } as Operasi);
  }

  async #tulis(ops: Operasi[]) {
    try {
      await this.gudang.tulis(ops);
    } catch (e) {
      if (this.tetap) await this.#muat();
      throw e;
    }
    this.#saluran?.postMessage('ubah');
    this.sesudahTulis();
  }

  async gantiSemua(data: Data) {
    const ops = KOLEKSI.flatMap((koleksi) => {
      const baru = new Set((data[koleksi] as Rekaman[]).map((r) => r.id));
      const buang = (this.data[koleksi] as Rekaman[]).filter((r) => !baru.has(r.id)).map((r) => ({ koleksi, hapus: r.id }));
      return [...buang, ...(data[koleksi] as Rekaman[]).map((simpan) => ({ koleksi, simpan }))] as Operasi[];
    });
    await this.jalankan(ops).tersimpan;
  }

  async tandaiCadangan() {
    this.cadanganTerakhir = Date.now();
    this.#kabari();
    await this.gudang.tulisMeta('cadanganTerakhir', this.cadanganTerakhir);
  }

  async tundaIngatkanCadangan(sampai: number) {
    this.tundaCadangan = sampai;
    this.#kabari();
    await this.gudang.tulisMeta('tundaCadangan', sampai);
  }

  /** Setelah isi penyimpanan diubah oleh sinkron. */
  async muatUlang() {
    await this.#muat();
    this.#saluran?.postMessage('ubah');
    const hidup = akunTerputus(this.data, [...this.#nisan.values()].flatMap((n) => (n.koleksi === 'akun' && n.lama ? [n.lama as Akun] : [])));
    if (hidup.length) await this.jalankan(hidup.map((simpan) => ({ koleksi: 'akun', simpan }))).tersimpan;
  }

  async #muat() {
    // Perubahan yang dibuat selagi memuat belum tentu ikut terbaca, jadi dibaca sekali lagi.
    for (;;) {
      const versi = this.#versi;
      const isi = await this.gudang.muat();
      if (versi === this.#versi) return this.#pasangIsi(isi);
    }
  }
  #pasangIsi(isi: Isi) {
    this.#nisan = new Map(isi.nisan.map((n) => [n.kunci, n]));
    this.sinkron = isi.sinkron;
    this.#pasang(isi.data);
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
/** Waktu sekarang, selalu lebih besar dari panggilan sebelumnya dan dari `sesudah`, supaya urutan catatan tidak pernah seri. */
export const waktuBaru = (sesudah = 0): number => (waktuAkhir = Math.max(Date.now(), waktuAkhir + 1, sesudah + 1));
export const rekamanBaru = (id = idBaru()): Rekaman => {
  const w = waktuBaru();
  return { id, dibuat: w, diubah: w };
};
