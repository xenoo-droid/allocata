# Allocata

Buku keuangan pribadi untuk HP dan laptop. Yang dicatat hanya uang keluar, uang masuk, dan transfer.

Folder ini berisi kodenya. Aplikasi siap pakai ada di folder `../allocata`.

## Perintah

```
npm install      sekali saja di awal
npm run dev      menjalankan sambil mengubah kode
npm test         uji otomatis
npm run build    memperbarui folder ../allocata
```

Untuk menayangkan hasil build ke https://capita-app-3e07d.web.app, klik dua kali `../tayang.bat`.

Skrip di `package.json` sengaja memanggil `node` langsung. Folder induknya mengandung tanda `&`, dan pintasan npm di Windows rusak oleh tanda itu.

## Susunan

| Folder | Isi |
| --- | --- |
| `src/inti` | Hitungan saldo, pembaca kalimat, tanggal, dan cadangan. Tidak menyentuh layar, jadi mudah diuji |
| `src/simpan` | Penyimpanan di perangkat. Untuk tahap 2, `gudang.ts` diganti dengan Firestore |
| `src/ui` | Layar dan form |
| `uji` | Uji otomatis untuk `src/inti` |

## Aturan yang tidak boleh dilanggar

- Saldo tidak pernah disimpan. Saldo selalu dihitung ulang dari catatan di `src/inti/buku.ts`.
- Setiap catatan punya asal dan tujuan. Bayar utang dan setor Dana Darurat adalah transfer, bukan pengeluaran.
- Mencocokkan saldo menyimpan saldo aslinya. Selisihnya dihitung, jadi berkurang sendiri kalau ada catatan susulan.
- Tanggal memakai waktu setempat. `toISOString()` memberi tanggal kemarin sebelum pukul 07.00 WIB.
- Akun dan kategori yang sudah dipakai diarsipkan, tidak dihapus.
