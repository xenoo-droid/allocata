package io.github.xenoodroid.allocata;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;

/** Notifikasi malam yang hanya muncul kalau hari itu belum ada catatan. */
public class Pengingat extends BroadcastReceiver {
    static final String BUNYI = "io.github.xenoodroid.allocata.BUNYI";
    private static final String SALURAN = "pengingat";
    private static final int NOMOR = 1;

    /** Dipanggil alarm, dan juga setelah HP menyala atau jamnya berubah, karena saat itu alarm perlu dipasang ulang. */
    @Override
    public void onReceive(Context c, Intent i) {
        if (BUNYI.equals(i.getAction()) && aktif(c) && !LocalDate.now().toString().equals(simpanan(c).getString("terakhir", ""))) kabari(c);
        pasang(c);
    }

    static boolean aktif(Context c) {
        return simpanan(c).getBoolean("aktif", true);
    }

    static String jam(Context c) {
        return simpanan(c).getString("jam", "21:00");
    }

    static void atur(Context c, boolean aktif, String jam) {
        LocalTime.parse(jam); // Jam yang tidak sah ditolak sebelum sempat tersimpan.
        simpanan(c).edit().putBoolean("aktif", aktif).putString("jam", jam).apply();
        pasang(c);
    }

    static void catatanTerakhir(Context c, String tanggal) {
        simpanan(c).edit().putString("terakhir", tanggal).apply();
        if (LocalDate.now().toString().equals(tanggal)) c.getSystemService(NotificationManager.class).cancel(NOMOR);
    }

    /** Benar sekali saja, supaya izin notifikasi tidak ditanyakan setiap kali aplikasi dibuka. */
    static boolean pertamaKali(Context c) {
        if (simpanan(c).getBoolean("ditanya", false)) return false;
        simpanan(c).edit().putBoolean("ditanya", true).apply();
        return true;
    }

    static void pasang(Context c) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Pengingat.class).setAction(BUNYI), PendingIntent.FLAG_IMMUTABLE);
        if (!aktif(c)) {
            a.cancel(p);
            return;
        }
        ZonedDateTime kini = ZonedDateTime.now();
        ZonedDateTime nanti = kini.with(LocalTime.parse(jam(c)));
        if (!nanti.isAfter(kini)) nanti = nanti.plusDays(1);
        long ms = nanti.toInstant().toEpochMilli();
        // Tanpa izin alarm tepat waktu (bisa dicabut di Android 12), pengingatnya tetap jalan tapi bisa telat.
        if (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p);
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p);
    }

    private static void kabari(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel(SALURAN, "Pengingat malam", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent buka = PendingIntent.getActivity(c, 0, new Intent(c, Utama.class), PendingIntent.FLAG_IMMUTABLE);
        n.notify(NOMOR, new Notification.Builder(c, SALURAN)
                .setSmallIcon(R.drawable.ikon_kabar)
                .setColor(0xffa878ff)
                .setContentTitle("Belum ada catatan hari ini")
                .setContentText("Ada yang keluar hari ini? Catat sebelum lupa.")
                .setContentIntent(buka)
                .setAutoCancel(true)
                .build());
    }

    private static SharedPreferences simpanan(Context c) {
        return c.getSharedPreferences("pengingat", Context.MODE_PRIVATE);
    }
}
