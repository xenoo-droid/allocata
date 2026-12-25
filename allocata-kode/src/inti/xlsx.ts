/** Penulis .xlsx sekecil mungkin: beberapa lembar berisi teks, rupiah, dan tanggal. Excel dan Google Sheets sama-sama bisa membukanya. */

export type Sel = string | number | { tanggal: string } | { tebal: string | number } | null;
export interface LembarKerja {
  nama: string;
  /** Lebar kolom dalam jumlah huruf. */
  lebar: number[];
  baris: Sel[][];
  /** Banyaknya baris judul yang tetap kelihatan saat digulung. */
  beku?: number;
}

const teks = (s: string) => new TextEncoder().encode(s);
// Karakter kendali tidak boleh ada di XML, dan Excel menolak seluruh filenya kalau ada satu saja.
const aman = (s: string) =>
  s
    // biome-ignore lint: memang mencari karakter kendali
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function namaKolom(i: number): string {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Excel menghitung hari sejak 30 Desember 1899. */
const nomorHari = (tgl: string): number => {
  const [t, b, h] = tgl.split('-').map(Number);
  return Math.round((Date.UTC(t, b - 1, h) - Date.UTC(1899, 11, 30)) / 86_400_000);
};

const GAYA = { rupiah: 1, tanggal: 2, tebal: 3, tebalRupiah: 4 };

function sel(alamat: string, isi: Sel): string {
  if (isi === null) return '';
  if (typeof isi === 'object' && 'tanggal' in isi) return `<c r="${alamat}" s="${GAYA.tanggal}"><v>${nomorHari(isi.tanggal)}</v></c>`;
  const tebal = typeof isi === 'object';
  const nilai = typeof isi === 'object' ? isi.tebal : isi;
  if (typeof nilai === 'number') return `<c r="${alamat}" s="${tebal ? GAYA.tebalRupiah : GAYA.rupiah}"><v>${nilai}</v></c>`;
  return `<c r="${alamat}" t="inlineStr"${tebal ? ` s="${GAYA.tebal}"` : ''}><is><t xml:space="preserve">${aman(nilai)}</t></is></c>`;
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const UTAMA = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const HUBUNGAN = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PAKET = 'http://schemas.openxmlformats.org/package/2006';

function lembarXml(l: LembarKerja): string {
  const beku = l.beku ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${l.beku}" topLeftCell="A${l.beku + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : '';
  const kolom = l.lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
  const baris = l.baris.map((b, i) => `<row r="${i + 1}">${b.map((x, j) => sel(`${namaKolom(j)}${i + 1}`, x)).join('')}</row>`).join('');
  return `${XML}<worksheet xmlns="${UTAMA}">${beku}<cols>${kolom}</cols><sheetData>${baris}</sheetData></worksheet>`;
}

const GAYA_XML = `${XML}<styleSheet xmlns="${UTAMA}"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;\\ #,##0;[Red]\\-&quot;Rp&quot;\\ #,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf numFmtId="164" xfId="0" applyNumberFormat="1"/><xf numFmtId="14" xfId="0" applyNumberFormat="1"/><xf fontId="1" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="1" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

export function buatXlsx(lembar: LembarKerja[]): Uint8Array<ArrayBuffer> {
  const jenis = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return zip([
    [
      '[Content_Types].xml',
      `${XML}<Types xmlns="${PAKET}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${jenis}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${jenis}.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${jenis}.worksheet+xml"/>`).join('')}</Types>`,
    ],
    ['_rels/.rels', `${XML}<Relationships xmlns="${PAKET}/relationships"><Relationship Id="rId1" Type="${HUBUNGAN}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${UTAMA}" xmlns:r="${HUBUNGAN}"><sheets>${lembar.map((l, i) => `<sheet name="${aman(l.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    [
      'xl/_rels/workbook.xml.rels',
      `${XML}<Relationships xmlns="${PAKET}/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${HUBUNGAN}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${lembar.length + 1}" Type="${HUBUNGAN}/styles" Target="styles.xml"/></Relationships>`,
    ],
    ['xl/styles.xml', GAYA_XML],
    ...lembar.map((l, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, lembarXml(l)]),
  ]);
}

const TABEL = Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = (b: Uint8Array) => {
  let c = 0xffffffff;
  for (const x of b) c = TABEL[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** ZIP tanpa kompresi. */
function zip(isi: [nama: string, isi: string][]): Uint8Array<ArrayBuffer> {
  const bagian: Uint8Array[] = [];
  const daftar: Uint8Array[] = [];
  let letak = 0;
  const kepala = (tanda: number, awal: number[], b: Uint8Array, nama: Uint8Array, ekor: [ukuran: 2 | 4, n: number][]) => {
    const kolom: [2 | 4, number][] = [[4, tanda], ...awal.map((n): [2, number] => [2, n]), [2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21], [4, crc32(b)], [4, b.length], [4, b.length], [2, nama.length], [2, 0], ...ekor];
    const hasil = new Uint8Array(kolom.reduce((n, [u]) => n + u, 0) + nama.length);
    const dv = new DataView(hasil.buffer);
    let i = 0;
    for (const [u, n] of kolom) {
      if (u === 2) dv.setUint16(i, n, true);
      else dv.setUint32(i, n, true);
      i += u;
    }
    hasil.set(nama, i);
    return hasil;
  };
  for (const [n, s] of isi) {
    const [nama, b] = [teks(n), teks(s)];
    const lokal = kepala(0x04034b50, [], b, nama, []);
    bagian.push(lokal, b);
    daftar.push(kepala(0x02014b50, [20], b, nama, [[2, 0], [2, 0], [2, 0], [4, 0], [4, letak]]));
    letak += lokal.length + b.length;
  }
  const panjangDaftar = daftar.reduce((n, b) => n + b.length, 0);
  const akhir = new Uint8Array(22);
  const dv = new DataView(akhir.buffer);
  dv.setUint32(0, 0x06054b50, true);
  dv.setUint16(8, isi.length, true);
  dv.setUint16(10, isi.length, true);
  dv.setUint32(12, panjangDaftar, true);
  dv.setUint32(16, letak, true);
  const hasil = new Uint8Array(letak + panjangDaftar + 22);
  let i = 0;
  for (const b of [...bagian, ...daftar, akhir]) {
    hasil.set(b, i);
    i += b.length;
  }
  return hasil;
}
