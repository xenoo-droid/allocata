import { type Perubahan, SKEMA } from '../simpan/gudang';
import { toko } from '../simpan/toko';
import { buatPendengar } from '../ui/langganan';
import { GalatServer, ambil, kirim, perBagian } from './awan';
import { bacaKode, buatKode } from './kode';
import { type Kunci, turunkanKunci } from './sandi';

export type Status = 'jalan' | 'beres' | 'internet' | 'ditolak' | 'lain';
const JEDA = 20_000;

/** Buku yang ditemukan di server, belum dipasang di perangkat ini. */
export interface Temuan {
  kode: string;
  masuk: Perubahan[];
  sejak: number;
}

class Sinkron {
  status: Status = 'jalan';
  pesan = '';
  /** Terakhir kali berhasil sejak aplikasi dibuka. */
  terakhir: number | undefined;
  /** Perubahan yang belum sampai di server. */
  menunggu = 0;
  #kunci: { kode: string; isi: Kunci } | undefined;
  #sedang: Promise<void> | undefined;
  #ulang = false;
  #jam: ReturnType<typeof setTimeout> | undefined;
  #pendengar = buatPendengar();
  langgan = this.#pendengar.langgan;

  /** Pembuatan kunci hanya tersedia di alamat https atau localhost. */
  bisa = () => toko.tetap && !!globalThis.crypto?.subtle;

  mulai() {
    toko.sesudahTulis = () => this.#nanti(600);
    addEventListener('online', () => this.#nanti(0));
    document.addEventListener('visibilitychange', () => this.#nanti(0));
    this.#nanti(0);
  }

  /** Perangkat pertama. Data di sini jadi isi awal bukunya. */
  async buat(): Promise<string> {
    const kode = buatKode();
    await toko.gudang.nyalakanSinkron(kode);
    await toko.muatUlang();
    void this.sekarang();
    return kode;
  }

  /** Perangkat berikutnya, langkah pertama: memastikan kodenya benar sebelum data di sini diganti. */
  async cari(teks: string): Promise<Temuan> {
    const kode = bacaKode(teks);
    if (!kode) throw new Error('Kodenya belum lengkap atau ada yang salah ketik.');
    const { masuk, sejak } = await ambil(await turunkanKunci(kode), 0);
    if (!masuk.some((p) => p.isi)) throw new Error('Kode ini belum punya data. Pastikan perangkat pertama sudah tersinkron.');
    return { kode, masuk, sejak };
  }

  async pasang(t: Temuan): Promise<void> {
    await toko.gudang.gabung(t.masuk, t.sejak, t.kode);
    await toko.muatUlang();
    void this.sekarang();
  }

  async putus(): Promise<void> {
    await toko.gudang.matikanSinkron();
    this.#kunci = undefined;
    this.terakhir = undefined;
    this.menunggu = 0;
    await toko.muatUlang();
    this.#pendengar.kabari();
  }

  /** Satu putaran ambil lalu kirim. Kalau dipanggil selagi berjalan, satu putaran lagi menyusul. */
  sekarang(): Promise<void> {
    if (this.#sedang) {
      this.#ulang = true;
      return this.#sedang;
    }
    this.#sedang = (async () => {
      do {
        this.#ulang = false;
        await this.#putaran();
      } while (this.#ulang);
    })().finally(() => {
      this.#sedang = undefined;
      this.#nanti(JEDA);
    });
    return this.#sedang;
  }

  #nanti(ms: number) {
    clearTimeout(this.#jam);
    if (document.visibilityState === 'hidden' && ms === JEDA) return;
    this.#jam = setTimeout(() => void this.sekarang(), ms);
  }

  async #putaran() {
    if (!toko.sinkron || !this.bisa()) return;
    try {
      // Dua tab sekaligus akan mengirim hal yang sama dua kali.
      await (navigator.locks ? navigator.locks.request('allocata-sinkron', () => this.#tukar()) : this.#tukar());
      this.terakhir = Date.now();
      this.#pasangStatus('beres');
    } catch (e) {
      if (!(e instanceof GalatServer)) console.error(e);
      this.#pasangStatus(e instanceof GalatServer ? e.jenis : 'lain', e instanceof Error ? e.message : '');
    }
  }

  async #tukar() {
    const { gudang } = toko;
    const meta = await gudang.bacaMeta<NonNullable<typeof toko.sinkron>>('sinkron');
    if (!meta) return;
    if (this.#kunci?.kode !== meta.kode) this.#kunci = { kode: meta.kode, isi: await turunkanKunci(meta.kode) };
    const kunci = this.#kunci.isi;
    this.menunggu = (await gudang.antrean()).length;
    // Mengambil dulu, supaya perubahan lama di sini tidak menimpa yang lebih baru di server.
    const { masuk, sejak, terlewat } = await ambil(kunci, meta.skema === SKEMA ? meta.sejak : 0);
    if (terlewat) console.warn(`${terlewat} perubahan dari server tidak bisa dibaca.`);
    if ((masuk.length || sejak !== meta.sejak || meta.skema !== SKEMA) && (await gudang.gabung(masuk, sejak))) await toko.muatUlang();
    const antre = await gudang.antrean();
    this.menunggu = antre.length;
    for (const bagian of perBagian(antre)) {
      this.#pasangStatus('jalan');
      await kirim(kunci, bagian.map((x) => x.ubah));
      await gudang.terkirim(bagian.map((x) => x.antre));
      this.menunggu -= bagian.length;
    }
  }

  #pasangStatus(status: Status, pesan = '') {
    this.status = status;
    this.pesan = pesan;
    this.#pendengar.kabari();
  }
}

export const sinkron = new Sinkron();
