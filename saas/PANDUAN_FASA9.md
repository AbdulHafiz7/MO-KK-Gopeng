# Fasa 9: Bayar semasa mendaftar (resit di Cloudinary, Firebase Spark)

## Persediaan (sekali)
1. **Cloudinary** (akaun percuma): Settings → Upload → *Upload presets* → **Add upload preset**
   - Signing mode: **Unsigned**
   - Folder (pilihan): `resit-jadualmo`
   - Kawal fail: *Allowed formats* `jpg,png,webp,heic,pdf`, dan *Max file size* 10 MB (disyorkan)
   - Simpan, kemudian salin **Cloud name** (Dashboard) dan **nama preset**.
   - **Jangan** masukkan API Key/Secret di mana-mana fail.
2. Konsol → 🏢 **Perniagaan**:
   - Isi bank, no. akaun, nama akaun, DuitNow, QR dan **Telefon**. No. telefon ini digunakan untuk butang WhatsApp pemohon.
   - Isi **Cloud name** dan **Upload preset** dalam bahagian *Muat naik resit (Cloudinary)*, kemudian tekan **Simpan**.
3. Firebase Console → Firestore → **Rules**: tampal semula `saas/firestore.rules`, kemudian tekan *Publish*. Rules ini:
   - membenarkan maklumat bayaran (`publicConfig/payment`) dibaca di halaman awam;
   - menerima medan `noPesanan`, `bukti`, `buktiJenis`, `rujukan` dan `tarikhBayar`. Permohonan berbayar **mesti** ada pautan resit `res.cloudinary.com`.

## Aliran pemohon (daftar.html)
1. Isi borang, pilih pakej dan tempoh, kemudian tekan **Teruskan ke pembayaran — RMxx →**.
2. **Langkah 5 Pembayaran**:
   - ringkasan dan jumlah;
   - bank, no. akaun dan DuitNow, dengan butang **Salin**;
   - QR DuitNow.
3. Muat naik resit (gambar atau PDF). Gambar besar dikecilkan secara automatik sebelum dimuat naik. Isi no. rujukan (pilihan) dan tarikh bayaran, kemudian tekan **Hantar permohonan & resit**.
4. Skrin selesai memaparkan **No. pesanan** (cth. `ORD-261206-HEJL`) dan butang **💬 Maklumkan kami melalui WhatsApp**. Mesej siap mengandungi no. pesanan, klinik, pakej, jumlah dan rujukan.
5. Jika memilih **percubaan percuma**, langkah bayaran dilangkau dan pemohon terus mendapat no. pesanan.

## Aliran anda (Konsol → Permohonan)
1. Lajur Status menunjukkan **💳 Dibayar RMxx**. Butang **📎 Resit** membuka resit.
2. Tekan **Lihat** untuk melihat butiran bayaran dan pratonton resit. **Semak akaun bank anda dahulu.**
3. Tekan **Luluskan**. Kotak *"Bayaran telah disemak & diterima — sahkan bayaran & jana resit"* sudah ditanda. Kemudian tekan **Cipta klinik**:
   - klinik dan admin dicipta;
   - invois dijana dan ditanda **dibayar**;
   - **resit dijana** serta-merta;
   - langganan **aktif** bermula hari ini selama tempoh yang dibayar.
4. Mesej WhatsApp kepada admin mengandungi pautan, PIN sementara dan pengesahan bayaran berserta no. resit.
5. Jika resit tidak sah, nyahtanda kotak itu. Invois kekal *belum dibayar* dan klinik mendapat 7 hari untuk membayar seperti biasa. Untuk permohonan yang ditolak, pulangkan bayaran secara manual.

## Nota
- Cloudinary pelan percuma: 25 kredit sebulan, jauh mencukupi untuk resit.
- Preset *Unsigned* membolehkan sesiapa memuat naik ke akaun anda melalui preset itu. Sebab itu, hadkan format dan saiz fail dalam tetapan preset.
