import { bacaCadangan, buatCadangan, type Cadangan } from '../inti/cadangan';
import { excel } from '../inti/ekspor';
import type { Rentang } from '../inti/periode';
import { hariIni } from '../inti/tanggal';
import { toko } from '../simpan/toko';
import { hp } from './hp';

export async function unduh(nama: string, isi: string | Uint8Array<ArrayBuffer>, tipe: string) {
  const blob = new Blob([isi], { type: tipe });
  // Aplikasi Android tidak bisa mengunduh alamat blob, jadi isinya dititipkan langsung.
  if (hp) {
    const baca = new FileReader();
    const alamat = await new Promise<string>((beres, gagal) => {
      baca.onload = () => beres(baca.result as string);
      baca.onerror = () => gagal(baca.error);
      baca.readAsDataURL(blob);
    });
    try {
      return hp.simpanFile(nama, tipe, alamat.slice(alamat.indexOf(',') + 1));
    } catch {
      throw new Error('Folder Download tidak bisa dipakai.');
    }
  }
  const alamat = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: alamat, download: nama });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(alamat), 10_000);
}

export async function unduhCadangan() {
  await unduh(`allocata-cadangan-${hariIni()}.json`, buatCadangan(toko.data, Date.now()), 'application/json');
  await toko.tandaiCadangan();
}

export const unduhExcel = (r: Rentang) => unduh(`allocata-${r.mulai}-${r.akhir}.xlsx`, excel(toko.data, toko.buku, r), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

export const bukaCadangan = async (berkas: File): Promise<Cadangan> => bacaCadangan(await berkas.text());
