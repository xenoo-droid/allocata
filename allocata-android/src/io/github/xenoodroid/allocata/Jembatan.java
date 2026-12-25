package io.github.xenoodroid.allocata;

import android.app.NotificationManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.IOException;
import java.io.OutputStream;

/** Yang bisa dipanggil halaman web lewat window.AllocataHP. Pasangannya ada di allocata-kode/src/ui/hp.ts. */
class Jembatan {
    private final Utama utama;

    Jembatan(Utama utama) {
        this.utama = utama;
    }

    /** Menyimpan ke folder Download. Kalau gagal, galatnya diteruskan ke web. */
    @JavascriptInterface
    public void simpanFile(String nama, String tipe, String base64) throws IOException {
        ContentResolver r = utama.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.Downloads.DISPLAY_NAME, nama);
        v.put(MediaStore.Downloads.MIME_TYPE, tipe);
        v.put(MediaStore.Downloads.IS_PENDING, 1);
        Uri u = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (u == null) throw new IOException("Folder Download tidak bisa dipakai");
        try (OutputStream o = r.openOutputStream(u)) {
            o.write(Base64.decode(base64, Base64.DEFAULT));
        } catch (IOException | RuntimeException e) {
            r.delete(u, null, null);
            throw e;
        }
        v.clear();
        v.put(MediaStore.Downloads.IS_PENDING, 0);
        r.update(u, v, null, null);
        utama.runOnUiThread(() -> Toast.makeText(utama, "Tersimpan di folder Download: " + nama, Toast.LENGTH_LONG).show());
    }

    @JavascriptInterface
    public void salin(String teks) {
        utama.getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Allocata", teks));
    }

    @JavascriptInterface
    public String pengingat() {
        return "{\"aktif\":" + Pengingat.aktif(utama) + ",\"jam\":\"" + Pengingat.jam(utama) + "\",\"izin\":" + bolehKabar() + "}";
    }

    @JavascriptInterface
    public void aturPengingat(boolean aktif, String jam) {
        Pengingat.atur(utama, aktif, jam);
        if (aktif && !bolehKabar()) utama.runOnUiThread(utama::mintaIzinKabar);
    }

    @JavascriptInterface
    public void catatanTerakhir(String tanggal) {
        Pengingat.catatanTerakhir(utama, tanggal);
    }

    private boolean bolehKabar() {
        return utama.getSystemService(NotificationManager.class).areNotificationsEnabled();
    }
}
