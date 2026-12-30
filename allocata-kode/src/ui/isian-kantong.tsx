import { Plus, X } from 'lucide-preact';
import { JENIS_KANTONG, URUTAN_KANTONG } from '../inti/kantong';
import { hariIni } from '../inti/tanggal';
import type { JenisKantong } from '../inti/tipe';
import type { Operasi } from '../simpan/gudang';
import { rekamanBaru } from '../simpan/toko';
import { InputRupiah, Pilihan } from './komponen';

export interface CalonKantong {
  kunci: number;
  nama: string;
  jenis: JenisKantong;
  saldo: number | null;
}

export const PILIHAN_KANTONG = URUTAN_KANTONG.map((j) => ({ id: j, label: JENIS_KANTONG[j].label, emoji: JENIS_KANTONG[j].emoji }));

/** Baris yang dibiarkan kosong diabaikan. */
export const kantongTerisi = (k: CalonKantong[]) => k.map((x) => ({ ...x, nama: x.nama.trim() })).filter((x) => x.nama || x.saldo);

export const operasiKantong = (induk: string, isi: CalonKantong[], urutan: number): Operasi[] =>
  isi.map((k, i) => ({
    koleksi: 'akun',
    simpan: { ...rekamanBaru(), nama: k.nama, jenis: 'bank', emoji: JENIS_KANTONG[k.jenis].emoji, saldoAwal: k.saldo ?? 0, tanggalAwal: hariIni(), urutan: urutan + i, arsip: false, induk, kantong: k.jenis },
  }));

/** Daftar kantong saat akun Bank Jago baru diisi. */
export function IsianKantong({ awalan, isi, ubah }: { awalan: string; isi: CalonKantong[]; ubah: (k: CalonKantong[]) => void }) {
  const ganti = (kunci: number, x: Partial<CalonKantong>) => ubah(isi.map((k) => (k.kunci === kunci ? { ...k, ...x } : k)));
  return (
    <div class="isian-kantong">
      <h3>Kantong lain di Bank Jago</h3>
      {isi.map((k, i) => {
        const id = `${awalan}-${k.kunci}`;
        return (
          <fieldset key={k.kunci} class="calon-kantong">
            <legend class="hanya-baca">Kantong {i + 1}</legend>
            <div class="calon-kepala">
              <Pilihan nama={`jenis-${id}`} label="Jenis kantong" bentuk="ruas" opsi={PILIHAN_KANTONG.map((o) => ({ ...o, label: o.label.replace('Kantong ', '') }))} nilai={k.jenis} ubah={(j) => ganti(k.kunci, { jenis: j as JenisKantong })} />
              <button type="button" class="ikon" aria-label={`Buang kantong ${k.nama || i + 1}`} onClick={() => ubah(isi.filter((x) => x.kunci !== k.kunci))}>
                <X size={17} />
              </button>
            </div>
            <div class="calon-isi">
              <div class="bidang">
                <label for={`nama-${id}`}>Nama kantong</label>
                <input id={`nama-${id}`} type="text" maxLength={40} autoComplete="off" placeholder={JENIS_KANTONG[k.jenis].contoh} value={k.nama} onInput={(e) => ganti(k.kunci, { nama: e.currentTarget.value })} />
              </div>
              <div class="bidang">
                <label for={`saldo-${id}`}>Saldo sekarang</label>
                <InputRupiah id={`saldo-${id}`} nilai={k.saldo} ubah={(saldo) => ganti(k.kunci, { saldo })} />
              </div>
            </div>
          </fieldset>
        );
      })}
      <div class="tambah-jenis">
        <button type="button" onClick={() => ubah([...isi, { kunci: Math.max(0, ...isi.map((x) => x.kunci)) + 1, nama: '', jenis: 'bayar', saldo: null }])}>
          <Plus size={14} /> Tambah kantong
        </button>
      </div>
    </div>
  );
}
