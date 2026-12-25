/** Tanpa I, L, O, dan U supaya tidak tertukar saat disalin dengan tangan. */
const ABJAD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const PANJANG = 28;

/** Dua huruf terakhir adalah pemeriksa, supaya salah ketik langsung ketahuan. */
function periksa(isi: string): string {
  let n = 0;
  for (let i = 0; i < isi.length; i++) n = (n + (i + 1) * (ABJAD.indexOf(isi[i]) + 1)) % 1021;
  return ABJAD[n >> 5] + ABJAD[n & 31];
}

const kelompokkan = (s: string) => s.match(/.{4}/g)!.join('-');

/** 130 bit acak. Kode ini satu-satunya kunci ke data di server, jadi tidak boleh bisa ditebak. */
export function buatKode(): string {
  const isi = Array.from(crypto.getRandomValues(new Uint8Array(PANJANG - 2)), (b) => ABJAD[b & 31]).join('');
  return kelompokkan(isi + periksa(isi));
}

/** Menerima kode dengan atau tanpa tanda hubung, huruf kecil, atau tautan lengkapnya. null kalau salah. */
export function bacaKode(teks: string): string | null {
  const isi = (teks.split('sinkron=').at(-1) ?? '').toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (isi.length !== PANJANG || [...isi].some((c) => !ABJAD.includes(c))) return null;
  return periksa(isi.slice(0, -2)) === isi.slice(-2) ? kelompokkan(isi) : null;
}
