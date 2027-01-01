import { describe, expect, it } from 'vitest';
import { kategoriBawaan } from '../src/inti/bawaan';
import { bacaTabelBudget, cocokkanKategori, contohTabel } from '../src/inti/tabel-budget';
import { dataKosong } from '../src/inti/tipe';
import { jatah } from './alat';

const r = { mulai: '2027-01-01', akhir: '2027-01-31' };
const ringkas = (t: string) => bacaTabelBudget(t).baris.map((b) => [b.nama, b.jumlah]);

describe('tabel budget', () => {
  it('contohnya selalu terbaca dan cocok dengan kategorinya', () => {
    const d = { ...dataKosong(), kategori: kategoriBawaan(1) };
    d.kategori[0].nama = 'Makan | minum';
    for (const isi of [false, true]) {
      if (isi) jatah(d, 'kat-makan', '2027-01-01', 1_234_567);
      const h = bacaTabelBudget(contohTabel(d, r));
      expect(h.masalah).toEqual([]);
      expect(h.baris).toHaveLength(isi ? 1 : 4);
      expect(cocokkanKategori(h.baris[0].nama, d.kategori)).toBe('kat-makan');
    }
    expect(ringkas(contohTabel(d, r))).toEqual([['Makan | minum', 1_234_567]]);
  });
  it('membaca tabel dari AI: kalimat pembuka, kolom tambahan, tebal, emoji, dan total', () => {
    const h = bacaTabelBudget('Ini budgetmu:\n\n```\n| No | Kategori | Persen | Budget |\n|:--|---|:-:|--:|\n| 1 | 🍜 **Makan** | 45% | Rp 900.000,00 |\n| 2 | Kopi | 10% | 200rb/bulan |\n| 3 | Kos | 45% | 1,5jt |\n| | **Total** | 100% | 2.600.000 |\n```\nSemoga membantu!');
    expect(h).toEqual({ masalah: [], total: 1, baris: [{ no: 6, nama: 'Makan', emoji: '🍜', jumlah: 900_000 }, { no: 7, nama: 'Kopi', emoji: undefined, jumlah: 200_000 }, { no: 8, nama: 'Kos', emoji: undefined, jumlah: 1_500_000 }] });
  });
  it('garis tepi dan judul boleh tidak ada', () => {
    expect(ringkas('Kategori | Jatah\n--- | ---\nMakan | 900.000')).toEqual([['Makan', 900_000]]);
    expect(ringkas('| Makan | 900.000 |\r\n| Jajan | 50rb |')).toEqual([['Makan', 900_000], ['Jajan', 50_000]]);
  });
  it('menyebut baris yang salah', () => {
    expect(bacaTabelBudget('| Kategori | Jatah |\n|---|---|\n| Makan | banyak |\n| Jajan | |\n| Kos | 0 |\n| | 5rb |\n| Kuliah | 10rb |\n| kuliah | 20rb |').masalah).toEqual([
      expect.stringMatching(/^Baris 3: "banyak" bukan nominal/),
      'Baris 4: jatah Jajan belum diisi.',
      expect.stringMatching(/^Baris 5: jatah Kos nol/),
      'Baris 6: nama kategorinya kosong.',
      'Baris 8: kuliah tertulis dua kali.',
    ]);
    expect(bacaTabelBudget('makan 900rb').masalah).toHaveLength(1);
    expect(bacaTabelBudget('| Kategori | Jatah |\n|---|---|').masalah).toEqual(['Tabelnya belum punya isi.']);
    expect(bacaTabelBudget('| A | B | C |\n|---|---|---|\n| x | y | 5rb |').masalah[0]).toMatch(/Judul kolom/);
    expect(bacaTabelBudget('')).toEqual({ baris: [], masalah: [], total: 0 });
  });
  it('mencocokkan kategori, tapi tidak menebak kalau ragu', () => {
    const k = kategoriBawaan(1);
    expect(cocokkanKategori('makan', k)).toBe('kat-makan');
    expect(cocokkanKategori('Jajan & Kopi', k)).toBe('kat-jajan');
    expect(cocokkanKategori('Kopi', k)).toBe('kat-jajan');
    expect(cocokkanKategori('dan', k)).toBeUndefined();
    expect(cocokkanKategori('Badminton', k)).toBeUndefined();
    expect(cocokkanKategori('Gaji dan proyek', k)).toBeUndefined();
  });
});
