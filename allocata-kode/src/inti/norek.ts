/** Nomor rekening disimpan angkanya saja, sebagai teks supaya nol di depan tidak hilang. */
export const rapikanNorek = (s: string): string => s.replace(/[\s.-]/g, '');

/** Boleh kosong. Panjangnya dilonggarkan karena tiap bank berbeda. */
export const norekSah = (s: string): boolean => /^(?:\d{6,20})?$/.test(rapikanNorek(s));

/** Dikelompokkan empat-empat supaya gampang dicocokkan dengan aplikasi banknya. */
export const tampilNorek = (s: string): string => s.replace(/(.{4})(?=.)/g, '$1 ');

/** Selama nominal disembunyikan, hanya empat angka terakhir yang kelihatan. */
export const samarkanNorek = (s: string): string => `•••• ${s.slice(-4)}`;
