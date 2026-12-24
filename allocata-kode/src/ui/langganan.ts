import { useLayoutEffect, useState } from 'preact/hooks';

/**
 * Menggambar ulang komponen tiap kali sumbernya berubah.
 * Harus useLayoutEffect: dengan useEffect, data yang selesai dimuat sebelum layar dilukis terlewat dan halaman tetap kosong.
 */
export function useLangganan(langgan: (f: () => void) => () => void) {
  const [, segarkan] = useState(0);
  useLayoutEffect(() => langgan(() => segarkan((x) => x + 1)), []);
}

export function buatPendengar() {
  const semua = new Set<() => void>();
  return {
    langgan: (f: () => void) => {
      semua.add(f);
      return () => void semua.delete(f);
    },
    kabari: () => {
      for (const f of semua) f();
    },
  };
}
