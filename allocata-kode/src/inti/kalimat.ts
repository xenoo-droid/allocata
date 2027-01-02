import { catatanBunga } from './bunga';
import { KODE_LAIN } from './bawaan';
import { FRASA_TERPANJANG, KATA_SAMBUNG, KATA_UMUM, PETA_KAMUS } from './kamus';
import { nilai } from './rupiah';
import { geser, keDate, tanggalSah } from './tanggal';
import { kantongDari } from './kantong';
import { type Akun, type Arah, type Data, type JenisCatatan, type Kategori, type Ujung, idAkun, idKategori, jenisCatatan } from './tipe';

export interface Bacaan {
  jenis: JenisCatatan;
  jumlah: number | null;
  tanggal: string;
  dari: Ujung | null;
  ke: Ujung | null;
  catatan: string;
  /** Bagian yang tidak tertulis di kalimat dan diisi dengan tebakan. */
  ditebak: Set<'jumlah' | 'akun' | 'kategori'>;
}

const HARI = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
const SATUAN_BARANG = /^\s*(?:x|kg|gr|gram|ons|liter|l|ml|gb|bungkus|porsi|gelas|botol|buah|biji|pcs|orang|lembar|hari|bulan|minggu|tahun|jam|kali)(?![a-z0-9])/i;
const BULAN = ['jan(?:uari)?', 'feb(?:ruari)?', 'mar(?:et)?', 'apr(?:il)?', 'mei', 'juni?', 'juli?', 'agu(?:stus)?|agt', 'sep(?:t|tember)?', 'okt(?:ober)?', 'nov(?:ember)?', 'des(?:ember)?'];
const POLA_BULAN = new RegExp(`\\b((?:tgl|tanggal) )?(\\d{1,2}) (?:${BULAN.map((b) => `(${b})`).join('|')})(?: (20\\d{2}))?\\b`, 'i');
const kecil = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const lolos = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Teks yang makin pendek setiap kali ada bagian yang berhasil dibaca. */
class Sisa {
  constructor(public teks: string) {}
  ambil(pola: RegExp): RegExpMatchArray | null {
    const m = this.teks.match(pola);
    if (m) this.teks = `${this.teks.slice(0, m.index)} ${this.teks.slice(m.index! + m[0].length)}`.replace(/\s+/g, ' ');
    return m;
  }
}

function bacaTanggal(s: Sisa, kini: string): string {
  const terakhir = (cocok: (d: Date) => boolean, mulai: number) => {
    for (let i = mulai; i < 366 * 4; i++) if (cocok(keDate(geser(kini, -i)))) return geser(kini, -i);
    return kini;
  };
  if (s.ambil(/\b(?:kemarin lusa|lusa kemarin)\b/i)) return geser(kini, -2);
  const m = s.ambil(/\b(\d{1,2}) hari (?:yang )?lalu\b/i);
  if (m) return geser(kini, -Number(m[1]));
  if (s.ambil(/\bminggu (?:lalu|kemarin)\b/i)) return geser(kini, -7);
  const h = s.ambil(/\b(?:hari )?(senin|selasa|rabu|kamis|jumat|sabtu)(?: (?:kemarin|lalu))?\b/i) ?? s.ambil(/\bhari (minggu)\b/i);
  if (h) return terakhir((d) => HARI[d.getDay()] === h[1].toLowerCase(), 1);
  if (s.ambil(/\b(?:semalam|(?:tadi|kemarin) malam|kemarin|kemaren|kmrn)\b/i)) return geser(kini, -1);
  if (s.ambil(/\b(?:hari ini|tadi(?: pagi| siang| sore)?|barusan)\b/i)) return kini;
  const pakai = (tulisan: string, hari: number, bulan: number, th?: string): string | null => {
    const tulis = (x: number) => `${x}-${String(bulan).padStart(2, '0')}-${String(hari).padStart(2, '0')}`;
    let tahun = th ? Number(th) + (th.length === 2 ? 2000 : 0) : Number(kini.slice(0, 4));
    if (!th && tulis(tahun) > kini) tahun--;
    if (!tanggalSah(tulis(tahun))) return null;
    s.ambil(new RegExp(lolos(tulisan)));
    return tulis(tahun);
  };
  const t = s.teks.match(/(?<![\d/.-])(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?(?![\d/.-])/);
  // "1/2 kg" itu setengah kilo, bukan 1 Februari.
  if (t && !SATUAN_BARANG.test(s.teks.slice(t.index! + t[0].length))) {
    const tgl = pakai(t[0], Number(t[1]), Number(t[2]), t[3]);
    if (tgl) return tgl;
  }
  const n = s.teks.match(POLA_BULAN);
  if (n) {
    const bulan = n.slice(3, 15).findIndex(Boolean) + 1;
    // "Iuran 17 agustus" biasanya nama acaranya, bukan tanggal bayarnya.
    const tgl = !n[1] && n[2] === '17' && bulan === 8 ? null : pakai(n[0], Number(n[2]), bulan, n[15]);
    if (tgl) return tgl;
  }
  const g = s.ambil(/\b(?:tgl|tanggal) (\d{1,2})\b/i);
  if (g && Number(g[1]) >= 1 && Number(g[1]) <= 31) return terakhir((d) => d.getDate() === Number(g[1]), 0);
  return kini;
}

function bacaJumlah(s: Sisa): { jumlah: number | null; ditebak: boolean } {
  const pola = /(?<=^|[\s+(])(rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)(?:\s?(rb|ribu|k|jt|juta)(?![a-z0-9]))?(?![a-z0-9])/gi;
  const calon = [...s.teks.matchAll(pola)].map((m) => {
    const n = nilai(m[2], m[3]?.toLowerCase());
    const barang = !m[1] && !m[3] && SATUAN_BARANG.test(s.teks.slice(m.index + m[0].length));
    return { m, n, barang, jelas: !barang && n > 0 && (!!m[1] || !!m[3] || n >= 1000) };
  });
  const jelas = calon.find((c) => c.jelas);
  const samar = calon.filter((c) => !c.barang && c.n > 0).sort((a, b) => b.n - a.n)[0];
  const p = jelas ?? samar;
  if (!p) return { jumlah: null, ditebak: false };
  s.teks = `${s.teks.slice(0, p.m.index)} ${s.teks.slice(p.m.index + p.m[0].length)}`.replace(/\s+/g, ' ');
  return jelas ? { jumlah: p.n, ditebak: false } : { jumlah: p.n * 1000, ditebak: true };
}

/** Sebutan yang dikenali untuk tiap akun, terpanjang di depan. */
function sebutanAkun(akun: Akun[]): [string, Akun][] {
  const peta = new Map<string, Akun>();
  const tambah = (s: string, a: Akun | undefined) => {
    if (a && s.length >= 2 && !peta.has(s)) peta.set(s, a);
  };
  // Nama kantong sering sama dengan kategori, jadi "makan 15rb" bukan kantong Makan. Kantong harus disebut "kantong makan".
  for (const a of akun) {
    if (a.induk) tambah(`kantong ${kecil(a.nama).replace(/^kantong /, '')}`, a);
    else if (kantongDari(a.id, akun).length) tambah('kantong utama', a);
  }
  akun = akun.filter((a) => !a.induk);
  for (const a of akun) tambah(kecil(a.nama), a);
  const pemilik = new Map<string, Set<Akun>>();
  for (const a of akun) for (const k of kecil(a.nama).split(/[^\p{L}\p{N}]+/u)) pemilik.set(k, (pemilik.get(k) ?? new Set()).add(a));
  for (const [k, p] of pemilik) if (k.length >= 3 && p.size === 1 && !/^(uang|dana|saldo|akun|rekening|bank)$/.test(k)) tambah(k, [...p][0]);
  const satu = (j: Akun['jenis']) => akun.find((a) => a.jenis === j);
  for (const s of ['tunai', 'cash', 'dompet', 'kas']) tambah(s, satu('tunai'));
  for (const s of ['dana darurat', 'darurat']) tambah(s, satu('darurat'));
  for (const s of ['paylater', 'pay later']) tambah(s, satu('utang'));
  if (akun.filter((a) => a.jenis === 'bank').length === 1) tambah('bank', satu('bank'));
  const lain: Record<string, string[]> = { gopay: ['go pay'], shopeepay: ['shopee pay', 'spay'], linkaja: ['link aja'], seabank: ['sea bank'] };
  for (const a of akun) for (const s of lain[kecil(a.nama).replace(/\s/g, '')] ?? []) tambah(s, a);
  return [...peta].sort((a, b) => b[0].length - a[0].length);
}

const kataKunci = (s: string) => kecil(s).split(/[^\p{L}\p{N}]+/u).filter((k) => k.length >= 2);

const kataInti = (kata: string[]) => kata.filter((k) => !KATA_SAMBUNG.has(k) && !/^\d+$/.test(k));

/** Frasa terpanjang menang, lalu kata yang jelas, lalu kata umum seperti "paket". Kalau sama kuat, yang ditulis lebih dulu. */
function cariKamus(kata: string[], arah: Arah, aktif: Kategori[]): string | undefined {
  let hasil: string | undefined;
  let kuat = -1;
  for (let i = 0; i < kata.length; i++) {
    for (let n = 1; n <= FRASA_TERPANJANG && i + n <= kata.length; n++) {
      const kode = PETA_KAMUS[arah].get(kata.slice(i, i + n).join(' '));
      const nilaiKata = n === 1 && KATA_UMUM.has(kata[i]) ? 0 : n;
      const kat = kode && nilaiKata > kuat ? aktif.find((k) => k.kode === kode) : undefined;
      if (kat) [hasil, kuat] = [kat.id, nilaiKata];
    }
  }
  return hasil;
}

/**
 * Urutannya: catatan lama yang memuat semua katanya, kategori buatan sendiri, kamus, catatan lama yang mirip sebagian, lalu nama kategori.
 * Catatan lama di Lainnya baru dipakai kalau semua itu gagal, karena aplikasi sendiri yang menaruhnya di sana saat katanya belum dikenal.
 */
export function tebakKategori(catatan: string, arah: Arah, data: Data): { id: string | undefined; yakin: boolean } {
  const aktif = data.kategori.filter((k) => k.arah === arah && !k.arsip);
  const lain = aktif.find((k) => k.kode === KODE_LAIN[arah]);
  const kata = kataKunci(catatan);
  const inti = kataInti(kata);
  const cari = new Set(inti.length ? inti : kata);
  const penuh = new Map<string, number>();
  const sebagian = new Map<string, number>();
  if (cari.size) {
    for (const t of data.transaksi) {
      if (jenisCatatan(t) !== arah || catatanBunga(t.id)) continue;
      const id = (arah === 'keluar' ? idKategori(t.ke) : idKategori(t.dari))!;
      const kena = new Set(kataKunci(t.catatan).filter((k) => cari.has(k))).size;
      const skor = kena === cari.size ? penuh : sebagian;
      if (kena) skor.set(id, (skor.get(id) ?? 0) + kena);
    }
  }
  const terbanyak = (skor: Map<string, number>) => [...skor].sort((a, b) => b[1] - a[1]).find(([id]) => id !== lain?.id && aktif.some((k) => k.id === id))?.[0];
  const kataNama = (k: Kategori) => kataInti(kataKunci(k.nama)).filter((x) => x.length >= 4);
  const namaBawaan = new Set(aktif.filter((k) => k.kode).flatMap(kataNama));
  const id =
    terbanyak(penuh) ??
    aktif.find((k) => !k.kode && kataNama(k).some((x) => cari.has(x) && !namaBawaan.has(x)))?.id ??
    cariKamus(kata, arah, aktif) ??
    terbanyak(sebagian) ??
    aktif.find((k) => kataNama(k).some((x) => cari.has(x)))?.id ??
    (lain && penuh.has(lain.id) ? lain.id : undefined);
  return id ? { id, yakin: true } : { id: (lain ?? aktif.at(-1))?.id, yakin: false };
}

/** Akun yang terakhir dipakai untuk jenis catatan ini, supaya tidak perlu ditulis terus. */
export function akunBiasa(data: Data, jenis: JenisCatatan, kecuali?: string): string | undefined {
  const aktif = data.akun.filter((a) => !a.arsip && a.id !== kecuali && (jenis !== 'keluar' || a.jenis !== 'investasi')).sort((a, b) => a.urutan - b.urutan);
  const boleh = new Set(aktif.map((a) => a.id));
  let akhir: { dibuat: number; id: string } | undefined;
  for (const t of data.transaksi) {
    const id = jenis === 'masuk' ? idAkun(t.ke) : idAkun(t.dari);
    if (jenisCatatan(t) === jenis && !catatanBunga(t.id) && id && boleh.has(id) && (!akhir || t.dibuat > akhir.dibuat)) akhir = { dibuat: t.dibuat, id };
  }
  const urut: Akun['jenis'][] = jenis === 'keluar' ? ['tunai', 'ewallet', 'bank'] : ['bank', 'ewallet', 'tunai'];
  return akhir?.id ?? urut.map((j) => aktif.find((a) => a.jenis === j)).find(Boolean)?.id ?? aktif.find((a) => a.jenis !== 'investasi' && a.jenis !== 'utang')?.id;
}

const TANDA = '\u0001';
const SAMBUNG = '(?:dari|dr|ke|pakai|pake|pk|via|lewat|dengan|dgn|di)';

/** Membaca satu kalimat seperti "kopi 15rb gopay" atau "pindah 100rb bca ke gopay". */
export function bacaKalimat(teks: string, data: Data, kini: string): Bacaan | null {
  const s = new Sisa(` ${teks.replace(/\s+/g, ' ').trim()} `);
  if (!s.teks.trim()) return null;
  const ditebak: Bacaan['ditebak'] = new Set();

  const tanggal = bacaTanggal(s, kini);
  const { jumlah, ditebak: jumlahDitebak } = bacaJumlah(s);
  if (jumlahDitebak) ditebak.add('jumlah');

  const aktif = data.akun.filter((a) => !a.arsip).sort((a, b) => a.urutan - b.urutan);
  const temu: Akun[] = [];
  for (const [sebut, a] of sebutanAkun(aktif)) {
    if (temu.length === 2) break;
    if (temu.includes(a)) continue;
    const m = s.teks.match(new RegExp(`(?<![\\p{L}\\p{N}])${lolos(sebut)}(?![\\p{L}\\p{N}])`, 'iu'));
    if (!m) continue;
    s.teks = `${s.teks.slice(0, m.index)}${TANDA}${temu.length}${TANDA}${s.teks.slice(m.index! + m[0].length)}`;
    temu.push(a);
  }
  const urut = temu.map((a, i) => ({ a, di: s.teks.indexOf(`${TANDA}${i}${TANDA}`) })).sort((x, y) => x.di - y.di);
  const sebelum = (i: number) => s.teks.slice(0, urut[i].di).trimEnd();
  const jadiTujuan = (i: number) =>
    /(?<![a-z])(?:ke|isi|(?:beli|isi|top ?up) saldo|top ?up|topup|setor|nabung|tabung|simpan)$/i.test(sebelum(i)) ||
    (urut[i].a.jenis === 'utang' && /(?<![a-z])(?:bayar|lunas|lunasi|lunasin|cicil|cicilan|nyicil)(?![a-z])/i.test(s.teks)) ||
    (urut[i].a.jenis === 'investasi' && /(?<![a-z])beli(?![a-z])/i.test(s.teks)) ||
    (urut[i].a.jenis === 'tunai' && /(?<![a-z])tarik$/i.test(sebelum(i)));
  const jadiAsal = (i: number) => /(?<![a-z])(?:dari|dr|pakai|pake|pk|via|lewat)$/i.test(sebelum(i));

  const ada = (pola: string) => new RegExp(`(?<![a-z])(?:${pola})(?![a-z])`, 'i').test(s.teks);
  const pertama = (j: Akun['jenis']) => aktif.find((a) => a.jenis === j);
  let asal: Akun | undefined;
  let tujuan: Akun | undefined;
  if (urut.length === 2) {
    const [x, y] = [urut[0].a, urut[1].a];
    const ke = jadiTujuan(0) || jadiAsal(1) ? 0 : jadiTujuan(1) || jadiAsal(0) ? 1 : ada('top ?up|topup|isi|setor|nabung') ? 0 : 1;
    [asal, tujuan] = ke === 0 ? [y, x] : [x, y];
  } else {
    const x = urut[0]?.a;
    const cari = (id: string | undefined) => aktif.find((a) => a.id === id);
    const keX = !!x && /(?<![a-z])ke$/i.test(sebelum(0));
    if (ada('nabung|tabung|sisihkan|simpan') && !keX && (!x || !['darurat', 'investasi'].includes(x.jenis))) {
      tujuan = pertama('darurat');
      asal = x ?? cari(akunBiasa(data, 'transfer', tujuan?.id));
    } else if (ada('tarik') && (x || pertama('bank'))) {
      tujuan = x?.jenis === 'tunai' ? x : pertama('tunai');
      asal = x && x !== tujuan ? x : pertama('bank');
    } else if (x?.jenis === 'investasi' && ada('jual')) {
      asal = x;
      tujuan = cari(akunBiasa(data, 'masuk', x.id));
    } else if (x && (jadiTujuan(0) || ada('setor|nabung|tabung|simpan'))) {
      const keAkun = keX && !ada('pindah|pindahin|pindahkan|transfer|tf|trf|setor|geser|nabung|tabung|sisihkan|simpan');
      if (!keAkun) {
        tujuan = x;
        asal = ada('setor') && x.jenis === 'bank' ? pertama('tunai') : cari(akunBiasa(data, 'transfer', x.id));
      }
    }
    if (!asal || !tujuan || asal === tujuan) asal = tujuan = undefined;
    else ditebak.add('akun');
  }

  const bersih = (buang?: RegExp) => {
    let c = s.teks.replace(new RegExp(`(?:(?<![a-z])${SAMBUNG}\\s+)?${TANDA}\\d${TANDA}`, 'gi'), ' ');
    if (buang) c = c.replace(buang, ' ');
    c = c.replace(/^[\s+,.;:-]+|[\s,.;:+-]+$/g, '').replace(/\s+/g, ' ').replace(/^beli /i, '');
    return c ? c[0].toUpperCase() + c.slice(1) : '';
  };

  if (asal && tujuan) {
    const catatan = bersih(/(?<![a-z])(?:beli|pindah|pindahin|pindahkan|geser|transfer|tf|trf|top ?up|topup|isi|saldo|tarik|setor|nabung|tabung|simpan|sisihkan|bayar|lunasi|lunasin|cicil|cicilan|nyicil|ke|dari)(?![a-z])/gi);
    return { jenis: 'transfer', jumlah, tanggal, dari: { akun: asal.id }, ke: { akun: tujuan.id }, catatan, ditebak };
  }

  const polaMasuk = /^\s*(?:\+|masuk(?=\s*(?:$|\u0001|uang|duit|gaji|dari))|(?:dapat|dapet|dpt|terima|jual)(?![a-z]))|(?<![a-z])(?:uang masuk|uang saku|gaji|gajian|kiriman|honor|refund|cashback|thr|angpao|bonus|menang)(?![a-z])/i;
  const arah: Arah = polaMasuk.test(s.teks) && !/^\s*(?:beli|bayar)(?![a-z])/i.test(s.teks) ? 'masuk' : 'keluar';
  const catatan = bersih(arah === 'masuk' ? /^\s*(?:\+|uang masuk|masuk)(?![a-z])/i : undefined);
  const akun = urut[0]?.a.id ?? akunBiasa(data, arah);
  if (!urut.length) ditebak.add('akun');
  const kat = tebakKategori(catatan, arah, data);
  if (!kat.yakin) ditebak.add('kategori');
  const uAkun = akun ? { akun } : null;
  const uKat = kat.id ? { kategori: kat.id } : null;
  return arah === 'keluar'
    ? { jenis: arah, jumlah, tanggal, dari: uAkun, ke: uKat, catatan, ditebak }
    : { jenis: arah, jumlah, tanggal, dari: uKat, ke: uAkun, catatan, ditebak };
}
