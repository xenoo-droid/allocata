const pisah = (n: number) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const angka = (n: number): string => `${n < 0 ? '−' : ''}${pisah(n)}`;
export const rp = (n: number): string => `${n < 0 ? '−' : ''}Rp ${pisah(n)}`;

/** Membaca isian rupiah: "15.000", "15rb", "1,5jt". Mengembalikan null kalau bukan angka. */
export function bacaRupiah(teks: string): number | null {
  const m = teks.trim().toLowerCase().replace(/^rp\.?\s*/, '').match(/^(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?$/);
  return m ? nilai(m[1], m[2]) : null;
}

/** "1.500" + undefined = 1500, "1,5" + "jt" = 1500000, "1.500" + "rb" = 1500000. */
export function nilai(digit: string, satuan?: string): number {
  const berkelompok = /^\d{1,3}(?:[.,]\d{3})+$/.test(digit);
  const kali = !satuan ? 1 : /^(jt|juta)$/.test(satuan) ? 1_000_000 : 1_000;
  const desimal = kali === 1_000_000 ? /^\d+[.,]\d+$/.test(digit) : !berkelompok;
  const n = desimal ? Number(digit.replace(',', '.')) : Number(digit.replace(/[.,]/g, ''));
  return Math.round(n * kali);
}
