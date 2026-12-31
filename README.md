# Allocata

Aplikasi catatan keuangan pribadi yang berfokus pada tiga jenis transaksi utama: uang keluar, uang masuk, dan transfer. Berjalan offline-first di HP maupun laptop dengan sinkronisasi terenkripsi antar perangkat.

Aplikasi web tayang langsung lewat GitHub Pages di [xenoo-droid.github.io/allocata](https://xenoo-droid.github.io/allocata/).

## Struktur Repositori

| Path | Isi |
| --- | --- |
| `allocata/` | Hasil build produksi PWA yang ditayangkan langsung oleh GitHub Pages |
| `allocata-kode/` | Kode sumber web berbasis TypeScript, Preact, Vite, IndexedDB, dan Vitest |
| `allocata-android/` | Bingkai tipis Android WebView untuk notifikasi pengingat, ekspor file, dan tautan sinkron |
| `index.html` | Pengalih otomatis dari alamat root menuju folder `allocata/` |
| `allocata.apk` | Berkas instalasi Android |
| `aturan-database.json` | Aturan validasi Firebase Realtime Database untuk sinkronisasi terenkripsi |

## Dokumentasi Lengkap

- Panduan pengembangan, pengujian, dan aturan arsitektur web: [`allocata-kode/README.md`](allocata-kode/README.md)
- Panduan perakitan dan fitur bingkai Android: [`allocata-android/README.md`](allocata-android/README.md)

## Menjalankan Secara Lokal

```bash
cd allocata-kode
npm install
npm run dev
npm test
npm run build
```

Perintah `npm run build` memperbarui isi folder `../allocata`, sehingga setiap perubahan yang masuk ke branch `main` langsung terbit di GitHub Pages.

## Lisensi

Dirilis di bawah lisensi [MIT](LICENSE).
