#!/bin/bash
# Merakit allocata.apk tanpa Gradle maupun Android Studio.
# Pemakaian: ANDROID_JAR=… R8_JAR=… KUNCI=… SANDI_KUNCI=… ./rakit.sh hasil.apk
# Perlu aapt2, apksigner, javac 17 ke atas, dan python3. ANDROID_JAR adalah android.jar dari SDK 33 ke atas.
set -euo pipefail
cd "$(dirname "$0")"
# Nomornya sama dengan yang tampil di Atur: 1.4 menjadi versionName 1.4 dan versionCode 104, 1.10 menjadi 110.
VERSI_NAMA=$(sed -nE "s/.*versi: '([0-9]+\.[0-9]+)'.*/\1/p" ../allocata-kode/src/inti/versi.ts | head -n 1)
[ -n "$VERSI_NAMA" ] || { echo "Nomor versi tidak ketemu di allocata-kode/src/inti/versi.ts" >&2; exit 1; }
VERSI_KODE=$((${VERSI_NAMA%.*} * 100 + ${VERSI_NAMA#*.}))
HASIL=$(realpath -m "$1")
KERJA=$(mktemp -d)
trap 'rm -rf "$KERJA"' EXIT
mkdir "$KERJA/java" "$KERJA/kelas" "$KERJA/dex"

aapt2 compile --dir res -o "$KERJA/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest AndroidManifest.xml --java "$KERJA/java" -o "$KERJA/res.apk" \
  --min-sdk-version 29 --target-sdk-version 34 --version-code $VERSI_KODE --version-name $VERSI_NAMA "$KERJA/res.zip"
javac -nowarn -encoding UTF-8 -source 17 -target 17 -cp "$ANDROID_JAR" -d "$KERJA/kelas" $(find src "$KERJA/java" -name '*.java')
java -cp "$R8_JAR" com.android.tools.r8.D8 --release --min-api 29 --lib "$ANDROID_JAR" --output "$KERJA/dex" $(find "$KERJA/kelas" -name '*.class')

# Pengganti zipalign: resources.arsc wajib tidak dikompres dan mulai di kelipatan 4 byte, kalau tidak Android 11 ke atas menolaknya.
python3 - "$KERJA/res.apk" "$KERJA/dex/classes.dex" "$KERJA/rata.apk" <<'PY'
import sys, zipfile
asal, dex, hasil = sys.argv[1:]
isi = [(i.filename, i.compress_type, zipfile.ZipFile(asal).read(i)) for i in zipfile.ZipFile(asal).infolist()]
isi.append(('classes.dex', zipfile.ZIP_DEFLATED, open(dex, 'rb').read()))
with zipfile.ZipFile(hasil, 'w') as z:
    for nama, cara, data in isi:
        i = zipfile.ZipInfo(nama)
        i.compress_type = zipfile.ZIP_STORED if nama == 'resources.arsc' else cara
        if i.compress_type == zipfile.ZIP_STORED:
            i.extra = b'\0' * (-(z.fp.tell() + 30 + len(nama.encode())) % 4)
        z.writestr(i, data)
PY
apksigner sign --ks "$KUNCI" --ks-pass env:SANDI_KUNCI --min-sdk-version 29 --out "$HASIL" "$KERJA/rata.apk"
rm -f "$HASIL.idsig"
apksigner verify --min-sdk-version 29 "$HASIL"
echo "$HASIL $(stat -c %s "$HASIL") byte"
