import { X } from 'lucide-preact';
import { type ComponentChildren, createContext } from 'preact';
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { angka, bacaRupiah, rp } from '../inti/rupiah';
import { TempatKabar } from './kabar';

/** true selama nominal disembunyikan. */
export const Tersembunyi = createContext(true);

export function Nominal({ n, tanda = '' }: { n: number; tanda?: '+' | '−' | '' }) {
  if (useContext(Tersembunyi)) {
    return (
      <span class="nominal">
        <span aria-hidden="true">Rp ••••</span>
        <span class="hanya-baca">nominal disembunyikan</span>
      </span>
    );
  }
  return <span class="nominal">{tanda + rp(n)}</span>;
}

/** `salah` tampil tepat di atas tombolnya. Di dalam badan lembar, pesannya bisa tersembunyi di bawah gulungan. */
export function Lembar({ judul, tutup, kaki, salah, children }: { judul: string; tutup: () => void; kaki?: ComponentChildren; salah?: string | null; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      class="lembar"
      aria-label={judul}
      onCancel={(e) => {
        e.preventDefault();
        tutup();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) tutup();
      }}
    >
      <div class="lembar-isi">
        <header class="lembar-kepala">
          <h2>{judul}</h2>
          <button type="button" class="ikon" aria-label="Tutup" onClick={tutup}>
            <X size={20} />
          </button>
        </header>
        <div class="lembar-badan">{children}</div>
        {salah && (
          <p class="salah" role="alert">
            {salah}
          </p>
        )}
        {kaki && <footer class="lembar-kaki">{kaki}</footer>}
      </div>
      <TempatKabar />
    </dialog>
  );
}

export interface Opsi {
  id: string;
  label: string;
  emoji?: string;
}

export function Pilihan({ nama, label, opsi, nilai, ubah, bentuk = 'keping' }: { nama: string; label: string; opsi: Opsi[]; nilai: string | undefined; ubah: (id: string) => void; bentuk?: 'keping' | 'ruas' | 'petak' }) {
  return (
    <fieldset class={`pilihan ${bentuk}`}>
      <legend class={bentuk === 'ruas' ? 'hanya-baca' : ''}>{label}</legend>
      <div class="pilihan-isi">
        {opsi.map((o) => (
          <label key={o.id}>
            <input type="radio" name={nama} checked={o.id === nilai} onChange={() => ubah(o.id)} />
            <span>
              {o.emoji && <i aria-hidden="true">{o.emoji}</i>}
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Isian rupiah: "15000" jadi 15.000 saat diketik, dan "15rb" atau "1,5jt" juga dimengerti. */
export function InputRupiah({ id, nilai, ubah, besar, autofocus, placeholder = '0' }: { id: string; nilai: number | null; ubah: (n: number | null) => void; besar?: boolean; autofocus?: boolean; placeholder?: string }) {
  const [teks, setTeks] = useState(nilai === null ? '' : angka(nilai));
  const terkirim = useRef(nilai);
  // Harus useLayoutEffect. useEffect berjalan belakangan dan bisa menimpa angka yang baru saja diketik.
  useLayoutEffect(() => {
    if (nilai !== terkirim.current) {
      terkirim.current = nilai;
      setTeks(nilai === null ? '' : angka(nilai));
    }
  }, [nilai]);
  const kirim = (t: string, n: number | null) => {
    setTeks(t);
    terkirim.current = n;
    ubah(n);
  };
  const ketik = (el: HTMLInputElement) => {
    const isi = el.value;
    const menghapus = isi.length < teks.length;
    // Koma atau titik yang baru diketik bisa jadi awal dari "1,5jt", jadi jangan langsung dirapikan.
    const desimal = /^\d+[.,]\d{0,2}$/.test(isi) && !menghapus;
    if (!/^[\d.,\s]*$/.test(isi) || desimal) return kirim(isi, desimal ? null : bacaRupiah(isi));
    const digit = isi.replace(/\D/g, '').slice(0, 12);
    let sisa = isi.slice(el.selectionStart ?? isi.length).replace(/\D/g, '').length;
    const rapi = digit ? angka(Number(digit)) : '';
    // Titik bisa bertambah atau berkurang, jadi kursor dihitung dari jumlah angka di kanannya.
    let kursor = rapi.length;
    for (; sisa > 0 && kursor > 0; kursor--) if (/\d/.test(rapi[kursor - 1])) sisa--;
    el.value = rapi;
    el.setSelectionRange(kursor, kursor);
    kirim(rapi, digit ? Number(digit) : null);
  };
  return (
    <div class={besar ? 'rupiah besar' : 'rupiah'}>
      <span aria-hidden="true">Rp</span>
      <input id={id} type="text" inputMode="numeric" autoComplete="off" autofocus={autofocus} placeholder={placeholder} value={teks} onInput={(e) => ketik(e.currentTarget)} onBlur={() => nilai !== null && setTeks(angka(nilai))} />
    </div>
  );
}

export function Kosong({ emoji, children }: { emoji: string; children: ComponentChildren }) {
  return (
    <div class="kosong">
      <span aria-hidden="true">{emoji}</span>
      <p>{children}</p>
    </div>
  );
}
