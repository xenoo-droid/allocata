package io.github.xenoodroid.allocata;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * Bingkai untuk Allocata versi web. Isinya diambil dari alamat yang sama dengan di browser, jadi pembaruan web
 * langsung ikut terpakai tanpa memasang APK baru. Tanpa internet, halamannya dilayani service worker.
 */
public class Utama extends Activity {
    static final String ALAMAT = "https://xenoo-droid.github.io/allocata/allocata/";
    private static final int PILIH_BERKAS = 1;

    private WebView web;
    private ValueCallback<Uri[]> menungguBerkas;
    private boolean gagalMuat;

    @Override
    protected void onCreate(Bundle simpanan) {
        super.onCreate(simpanan);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.latar));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.addJavascriptInterface(new Jembatan(this), "AllocataHP");
        web.setWebViewClient(new Halaman());
        web.setWebChromeClient(new PemilihBerkas());
        setContentView(web);
        // Kalau hanya dibuat ulang, tautan yang dulu membukanya jangan dijalankan lagi.
        web.loadUrl(simpanan == null ? alamatDari(getIntent()) : ALAMAT);

        Pengingat.pasang(this);
        if (Pengingat.aktif(this) && Pengingat.pertamaKali(this)) mintaIzinKabar();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (i.getData() != null) web.loadUrl(alamatDari(i));
    }

    /** Alamat Allocata, ditambah kode sinkron kalau aplikasinya dibuka lewat allocata://sinkron/KODE. */
    static String alamatDari(Intent i) {
        boolean dariRiwayat = (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        String kode = i.getData() == null || dariRiwayat ? null : i.getData().getLastPathSegment();
        return kode != null && kode.matches("[0-9A-Za-z-]{28,40}") ? ALAMAT + "#sinkron=" + kode : ALAMAT;
    }

    void mintaIzinKabar() {
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 0);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int kode, int hasil, Intent data) {
        if (kode != PILIH_BERKAS || menungguBerkas == null) return;
        Uri u = hasil == RESULT_OK && data != null ? data.getData() : null;
        menungguBerkas.onReceiveValue(u == null ? null : new Uri[] {u});
        menungguBerkas = null;
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private class Halaman extends WebViewClient {
        /** Hanya Allocata yang boleh tampil di sini, karena halaman di dalam bingkai ini bisa memanggil Jembatan. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
            if (r.getUrl().toString().startsWith(ALAMAT)) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
            } catch (ActivityNotFoundException e) {
                // Tidak ada aplikasi yang bisa membukanya, jadi biarkan halamannya tetap di tempat.
            }
            return true;
        }

        @Override
        public void onReceivedError(WebView w, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            gagalMuat = true;
            w.loadDataWithBaseURL(null, HALAMAN_GAGAL, "text/html", "utf-8", null);
        }

        @Override
        public void onPageFinished(WebView w, String url) {
            // Halaman gagal tidak boleh bisa didatangi lagi lewat tombol kembali.
            if (gagalMuat && url.startsWith(ALAMAT)) {
                gagalMuat = false;
                w.clearHistory();
            }
        }

        /** Android kadang mematikan mesin webnya saat memori habis. Tanpa ini seluruh aplikasi ikut tertutup. */
        @Override
        public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    private class PemilihBerkas extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> hasil, FileChooserParams p) {
            if (menungguBerkas != null) menungguBerkas.onReceiveValue(null);
            menungguBerkas = hasil;
            // Banyak aplikasi berkas tidak mengenali .json, jadi semua jenis ditampilkan. Isinya diperiksa di web.
            startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PILIH_BERKAS);
            return true;
        }
    }

    private static final String HALAMAN_GAGAL =
            "<!doctype html><html lang=id><meta charset=utf-8><meta name=viewport content='width=device-width'>"
                    + "<body style='margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;box-sizing:border-box;"
                    + "background:#0e081c;color:#f3eefc;font:16px/1.5 sans-serif;text-align:center'>"
                    + "<p style='margin:0'>Allocata belum bisa dimuat. Pembukaan pertama perlu internet, sesudah itu bisa dipakai tanpa internet.</p>"
                    + "<a href='" + ALAMAT + "' style='justify-self:center;padding:12px 24px;border-radius:12px;background:#7c4df5;color:#fff;"
                    + "text-decoration:none;font-weight:700'>Coba lagi</a>";
}
