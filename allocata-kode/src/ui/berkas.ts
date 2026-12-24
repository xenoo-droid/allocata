import { bacaCadangan, buatCadangan, type Cadangan } from '../inti/cadangan';
import { hariIni } from '../inti/tanggal';
import { toko } from '../simpan/toko';

export function unduh(nama: string, isi: string, tipe: string) {
  const alamat = URL.createObjectURL(new Blob([isi], { type: tipe }));
  const a = Object.assign(document.createElement('a'), { href: alamat, download: nama });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(alamat), 10_000);
}

export async function unduhCadangan() {
  unduh(`allocata-cadangan-${hariIni()}.json`, buatCadangan(toko.data, Date.now()), 'application/json');
  await toko.tandaiCadangan();
}

export const bukaCadangan = async (berkas: File): Promise<Cadangan> => bacaCadangan(await berkas.text());
