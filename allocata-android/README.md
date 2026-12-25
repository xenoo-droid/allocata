# Allocata untuk Android

Bingkai tipis di sekitar https://xenoo-droid.github.io/allocata/. Tampilan dan datanya milik versi web di `../allocata-kode`, jadi APK tidak perlu dirakit ulang setiap kali web berubah.

Yang ditambahkan bingkai ini:

- `Pengingat.java`: notifikasi malam, hanya kalau hari itu belum ada catatan.
- `Jembatan.java`: menyimpan cadangan dan Excel ke folder Download, serta menyalin kode sinkron.
- `Utama.java`: halamannya, tombol kembali, pemilih berkas, dan tautan `allocata://sinkron/KODE`.

Datanya terpisah dari Chrome di HP yang sama. Sambungkan keduanya dengan kode sinkron.

## Merakit

`rakit.sh` membuat `../allocata.apk`. Alat yang dibutuhkan tertulis di awal skripnya. Naikkan `VERSI_KODE` setiap kali APK baru dibagikan.

Kunci tanda tangannya tidak ada di repo ini dan tidak boleh dimasukkan. Tanpa kunci yang sama, APK baru tidak bisa dipasang di atas yang lama.
