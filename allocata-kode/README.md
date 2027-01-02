# Allocata

Buku keuangan pribadi untuk HP dan laptop. Yang dicatat hanya uang keluar, uang masuk, dan transfer.

Folder ini berisi kodenya. Aplikasi siap pakai ada di folder `../allocata`, dan bingkai Android-nya di `../allocata-android`.

## Perintah

```
npm install      sekali saja di awal
npm run dev      menjalankan sambil mengubah kode
npm test         uji otomatis
npm run build    memperbarui folder ../allocata
```

Alamatnya https://xenoo-droid.github.io/allocata/, lewat GitHub Pages. Setiap push ke `main` langsung menayangkan isi `../allocata`, dan aplikasi Android ikut terbarui karena memuat alamat yang sama.

Skrip di `package.json` sengaja memanggil `node` langsung. Folder induknya mengandung tanda `&`, dan pintasan npm di Windows rusak oleh tanda itu.

## Susunan

| Folder | Isi |
| --- | --- |
| `src/inti` | Hitungan saldo, pembaca kalimat, tanggal, dan cadangan. Tidak menyentuh layar, jadi mudah diuji |
| `src/simpan` | Penyimpanan di perangkat (IndexedDB), termasuk antrean perubahan yang belum terkirim |
| `src/sinkron` | Sinkron antar perangkat: kode, enkripsi, dan server |
| `src/ui` | Layar dan form |
| `uji` | Uji otomatis untuk `src/inti` dan enkripsi sinkron |

## Sinkron

Tidak ada akun dan login. Semua perangkat yang memegang kode sinkron yang sama memakai buku yang sama.

- Kodenya 130 bit acak. Alamat buku di server dan kunci enkripsinya diturunkan dari kode itu, jadi server hanya menyimpan data teracak dan tidak tahu kodenya.
- Kalau kodenya hilang dan tidak ada perangkat yang masih tersambung, data di server tidak bisa dibuka lagi.
- Data di perangkat tetap yang utama. Tanpa internet semuanya jalan, lalu perubahannya dikirim saat tersambung.
- Kalau satu catatan diubah di dua perangkat, yang diubah terakhir yang dipakai.
- Servernya Firebase Realtime Database di proyek `capita-app-3e07d`. Jangan hapus proyek itu. Aturannya ada di `../aturan-database.json` dan ditempel manual di Firebase Console.

## Aturan yang tidak boleh dilanggar

- Saldo tidak pernah disimpan. Saldo selalu dihitung ulang dari catatan di `src/inti/buku.ts`.
- Setiap catatan punya asal dan tujuan. Bayar utang dan setor Dana Darurat adalah transfer, bukan pengeluaran.
- Mencocokkan saldo menyimpan saldo aslinya. Selisihnya dihitung, jadi berkurang sendiri kalau ada catatan susulan.
- Tanggal memakai waktu setempat. `toISOString()` memberi tanggal kemarin sebelum pukul 07.00 WIB.
- Akun dan kategori yang sudah dipakai diarsipkan, tidak dihapus.
- Rekaman yang bisa dibuat dua perangkat sekaligus (jatah budget, pembayaran tagihan, setoran) memakai id yang diturunkan dari isinya, supaya tidak tercatat dua kali.
- Field baru di rekaman harus boleh kosong, karena perangkat lain mungkin masih memakai versi lama.
- Kantong Bank Jago adalah akun biasa dengan `induk` berisi id akun Bank Jago-nya, dan akun Bank Jago itu sendiri menjadi Kantong Utama. Memindahkan uang antar kantong adalah transfer. Kantong Nabung tetap dihitung sebagai uang harian.
- Bunga SeaBank, Bank Jago, dan bluSaving dihitung sendiri dari saldo yang tercatat di `src/inti/bunga.ts`, tanpa data dari bank. Bunga harian SeaBank dicatat otomatis, sedangkan yang bulanan menunggu dikonfirmasi di Beranda. Kalau sinkron aktif, bunga harian baru dicatat setelah perubahan dari perangkat lain masuk.
- Suku bunga bawaan di `bunga.ts` berasal dari halaman resmi bank per 31 Desember 2026. Kalau bank mengubahnya, ganti di sana atau isi persennya di akun.
- Setiap kali menayangkan fitur baru, tambahkan satu baris di `src/inti/versi.ts` dan samakan `version` di `package.json`. Perbaikan bug tidak menaikkan versi. APK memakai nomor yang sama saat dirakit.
- Target tabungan menempel di satu akun atau kantong lewat `target`, dan kemajuannya adalah saldo akun itu. Satu akun hanya untuk satu target, supaya uang yang sama tidak terhitung dua kali.
- Impor jatah dari tabel markdown dibaca di `src/inti/tabel-budget.ts`. Kalau ada baris yang salah, tidak ada yang disimpan. Jatah kategori yang tidak disebut di tabel tidak berubah.
- Tebakan kategori ada di `tebakKategori` di `src/inti/kalimat.ts`. Urutannya catatan lama yang memuat semua katanya, kategori buatan sendiri, kamus, catatan lama yang mirip sebagian, lalu nama kategori. Yang tidak ketemu masuk Lainnya. Catatan lama yang ada di Lainnya tidak dianggap pilihan, karena aplikasinya sendiri yang menaruhnya di sana.
- Kata baru ditambahkan di `src/inti/kamus.ts`. Kata yang artinya ikut kata di sebelahnya, seperti "paket", ditulis juga di `KATA_UMUM`.
- Nomor rekening hanya catatan dan tidak menarik data dari bank. Isinya ikut di file cadangan, tapi tidak di ekspor Excel.
