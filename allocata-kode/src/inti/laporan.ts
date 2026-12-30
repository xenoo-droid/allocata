import type { Baris, Buku } from './buku';
import { urutAkun } from './kantong';
import { type Rentang, dalam, periodeDi, periodeSebelum } from './periode';
import { geser, jarakHari, keTanggal } from './tanggal';
import { type Akun, type Arah, type Data, idAkun, idKategori, jenisCatatan } from './tipe';

export interface Pos {
  kategori: string;
  jumlah: number;
}

export interface LabaRugi {
  masuk: Pos[];
  keluar: Pos[];
  totalMasuk: number;
  totalKeluar: number;
}

const jumlahkan = (p: Pos[]) => p.reduce((n, x) => n + x.jumlah, 0);

export function labaRugi(buku: Buku, r: Rentang): LabaRugi {
  const pos: Record<Arah, Map<string, number>> = { masuk: new Map(), keluar: new Map() };
  for (const b of buku.baris) {
    const j = jenisCatatan(b);
    if (j === 'transfer' || !dalam(b.tanggal, r)) continue;
    const k = idKategori(j === 'masuk' ? b.dari : b.ke)!;
    pos[j].set(k, (pos[j].get(k) ?? 0) + b.jumlah);
  }
  const urut = (m: Map<string, number>) => [...m].map(([kategori, jumlah]) => ({ kategori, jumlah })).sort((a, b) => b.jumlah - a.jumlah);
  const [masuk, keluar] = [urut(pos.masuk), urut(pos.keluar)];
  return { masuk, keluar, totalMasuk: jumlahkan(masuk), totalKeluar: jumlahkan(keluar) };
}

export interface Neraca {
  aset: { akun: Akun; saldo: number }[];
  /** Angka positif. */
  utang: { akun: Akun; saldo: number }[];
  totalAset: number;
  totalUtang: number;
  /** Aset dikurangi utang. */
  bersih: number;
  /** Jalan kedua: saldo awal ditambah semua pemasukan, dikurangi semua pengeluaran. Harus sama dengan `bersih`. */
  modalAwal: number;
  masuk: number;
  keluar: number;
}

/** Keadaan di akhir hari itu, dihitung mundur dari saldo sekarang. */
export function neraca(data: Data, buku: Buku, tgl: string): Neraca {
  const saldo = new Map(buku.saldo);
  const n = { masuk: 0, keluar: 0 };
  const batalkan = (id: string | undefined, jumlah: number) => id !== undefined && saldo.has(id) && saldo.set(id, saldo.get(id)! + jumlah);
  for (const b of buku.baris) {
    if (b.tanggal > tgl) {
      batalkan(idAkun(b.dari), b.jumlah);
      batalkan(idAkun(b.ke), -b.jumlah);
    } else {
      const j = jenisCatatan(b);
      if (j !== 'transfer') n[j] += b.jumlah;
    }
  }
  const isi = urutAkun(data.akun)
    .map((akun) => ({ akun, saldo: saldo.get(akun.id) ?? 0 }))
    .filter((x) => x.saldo !== 0 || !x.akun.arsip);
  const aset = isi.filter((x) => x.akun.jenis !== 'utang');
  const utang = isi.filter((x) => x.akun.jenis === 'utang').map((x) => ({ ...x, saldo: -x.saldo }));
  const [totalAset, totalUtang] = [aset, utang].map((d) => d.reduce((t, x) => t + x.saldo, 0));
  return { aset, utang, totalAset, totalUtang, bersih: totalAset - totalUtang, modalAwal: buku.modalAwal, ...n };
}

/** Tanggal catatan paling lama. Laporan tidak perlu mundur lebih jauh dari ini. */
export const catatanPertama = (data: Data, buku: Buku): string | undefined => [buku.baris.at(-1)?.tanggal, ...data.akun.map((a) => a.tanggalAwal)].filter((x) => x !== undefined).sort()[0];

export interface TitikTren extends Rentang {
  masuk: number;
  keluar: number;
  bersih: number;
}

/** Beberapa periode terakhir sampai `r`, dari yang paling lama. Berhenti di catatan pertama. */
export function tren(data: Data, buku: Buku, r: Rentang, banyak = 6): TitikTren[] {
  const awal = catatanPertama(data, buku) ?? r.mulai;
  const hasil: TitikTren[] = [];
  for (let p = r; hasil.length < banyak && (p === r || p.akhir >= awal); p = periodeSebelum(p, data.periode)) {
    const l = labaRugi(buku, p);
    hasil.unshift({ ...p, masuk: l.totalMasuk, keluar: l.totalKeluar, bersih: neraca(data, buku, p.akhir).bersih });
  }
  return hasil;
}

/** Pengeluaran periode ini dibanding periode lalu sampai hari ke berapa yang sama. null kalau periode lalu belum dicatat. */
export function banding(data: Data, buku: Buku, kini: string): { kini: number; lalu: number } | null {
  const r = periodeDi(kini, data.periode);
  const p = periodeSebelum(r, data.periode);
  if (!buku.baris.some((b) => dalam(b.tanggal, p))) return null;
  const sampai = geser(p.mulai, jarakHari(r.mulai, kini));
  const keluar = (x: Rentang) => labaRugi(buku, x).totalKeluar;
  return { kini: keluar({ mulai: r.mulai, akhir: kini }), lalu: keluar({ mulai: p.mulai, akhir: sampai < p.akhir ? sampai : p.akhir }) };
}

/** Catatan di periode ini yang dibuat atau diubah setelah periodenya berakhir. */
export const catatanSusulan = (buku: Buku, r: Rentang): Baris[] => buku.baris.filter((b) => dalam(b.tanggal, r) && keTanggal(new Date((b.transaksi ?? b.cocok)!.diubah)) > r.akhir);
