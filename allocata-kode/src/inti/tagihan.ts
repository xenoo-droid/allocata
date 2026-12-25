import { geser, tanggalBulan } from './tanggal';
import { type Data, type Tagihan, type Ulang, idKategori } from './tipe';

export const jatuhBerikut = (tgl: string, u: Ulang): string => (u.jenis === 'hari' ? geser(tgl, u.panjang) : tanggalBulan(tgl, 1, u.tanggal));

export interface DrafTagihan {
  tagihan: Tagihan;
  jumlah: number;
  bunga: number;
}

/** Yang harus dibayar pada jatuh tempo berikutnya. */
export function pembayaran(t: Tagihan): DrafTagihan {
  const akhir = t.sisaKali === 1 ? t.terakhir : undefined;
  return { tagihan: t, jumlah: akhir?.jumlah ?? t.jumlah, bunga: akhir?.bunga ?? t.bunga };
}

export const tagihanAktif = (data: Data): Tagihan[] => data.tagihan.filter((t) => !t.arsip && t.sisaKali !== 0).sort((a, b) => a.berikutnya.localeCompare(b.berikutnya) || a.nama.localeCompare(b.nama));

/** Tagihan yang sudah jatuh tempo. Yang menunggak beberapa kali muncul satu per satu, mulai dari yang paling lama. */
export const drafTagihan = (data: Data, kini: string): DrafTagihan[] =>
  tagihanAktif(data)
    .filter((t) => t.berikutnya <= kini)
    .map(pembayaran);

/** Tagihan setelah satu pembayaran selesai atau dilewati. Cicilan yang dilewati tetap harus dibayar sejumlah kali yang sama. */
export function majukan(t: Tagihan, dibayar: boolean): Tagihan {
  const sisaKali = t.sisaKali === null || !dibayar ? t.sisaKali : t.sisaKali - 1;
  return { ...t, sisaKali, berikutnya: jatuhBerikut(t.berikutnya, t.ulang), arsip: sisaKali === 0 };
}

/** Total tagihan yang masih harus dibayar sampai tanggal itu. `keluar` hanya yang dihitung pengeluaran. */
export function tagihanSampai(data: Data, akhir: string): { uang: number; keluar: number } {
  const n = { uang: 0, keluar: 0 };
  for (let t of tagihanAktif(data)) {
    while (t.berikutnya <= akhir && t.sisaKali !== 0) {
      const p = pembayaran(t);
      n.uang += p.jumlah + p.bunga;
      n.keluar += p.bunga + (idKategori(t.ke) === undefined ? 0 : p.jumlah);
      t = majukan(t, true);
    }
  }
  return n;
}

/**
 * Membagi utang cicilan jadi pokok dan bunga tiap bulan, dengan pembayaran yang selalu sama besar.
 * Selisih di bawah satu rupiah per bulan dianggap pembulatan, bukan bunga.
 */
export function bagiCicilan(pokok: number, kali: number, perBulan: number): Pick<Tagihan, 'jumlah' | 'bunga' | 'terakhir'> | null {
  const bunga = perBulan * kali - pokok;
  if (bunga < 0) return null;
  if (bunga < kali) return { jumlah: perBulan, bunga: 0, terakhir: { jumlah: pokok - perBulan * (kali - 1), bunga: 0 } };
  const rata = Math.round(pokok / kali);
  const akhir = pokok - rata * (kali - 1);
  return { jumlah: rata, bunga: perBulan - rata, terakhir: { jumlah: akhir, bunga: perBulan - akhir } };
}
