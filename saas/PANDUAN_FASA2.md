# Fasa 2 — Versi Firebase Spark (percuma)

Pelan **Spark tidak menyokong Cloud Functions**, jadi Fasa 2 dibina sepenuhnya dalam Konsol Pemilik (`saas/owner.html`) tanpa pelayan.

## Yang baharu dalam Konsol Pemilik

### 🔔 Peringatan (separa automatik)
- Konsol mengira klinik yang tiba pada **hari peringatan** (lalai: 14, 7, 3, 1, 0 hari sebelum tamat dan 3 hari selepas tamat).
- Lencana merah pada menu dan kotak di Dashboard menunjukkan berapa peringatan perlu dihantar hari ini.
- **💬 Hantar WA** → WhatsApp dibuka dengan mesej siap ditulis kepada admin klinik → tekan hantar di WhatsApp → sahkan di konsol.
- Peringatan direkod (`reminders/{klinik}_{tarikhTamat}_{hari}`) supaya tidak muncul lagi. **Langkau** jika tidak perlu.
- Senarai **Akan datang (30 hari)** dan **Sejarah peringatan**.
- Hari peringatan boleh diubah di kad **Tetapan** (disimpan dalam `ownerConfig/main`).
- Syarat: isi **Telefon (WhatsApp)** admin dalam Edit klinik.

### 📈 Penggunaan
- **↻ Kira sekarang** mengira dokumen setiap klinik (pengguna, jadual, cuti, tukar sesi, log aktiviti, WA outbox, sandaran) dengan `count()` — kos ≈ 1 bacaan setiap 1,000 dokumen.
- Setiap kiraan disimpan (`ownerStats/usage-YYYY-MM-DD`); jadual menunjukkan **pertambahan** berbanding kiraan sebelumnya.
- Anggaran storan berbanding had 1 GiB, had harian Spark, dan pautan ke Firebase Console → Usage untuk bacaan/tulisan sebenar.
- Cadangan: kira **sekali seminggu**.

## Persediaan
1. Firebase Console → Firestore → **Rules** → tampal semula isi `saas/firestore.rules` → *Publish*
   (menambah `ownerConfig`, `reminders`, `ownerStats` — pemilik sahaja).
2. Push ke GitHub (sudah termasuk `saas/owner.html` baharu) → buka Konsol Pemilik → Ctrl+F5.

## Ditangguhkan (perlu pelan Blaze)
Kod sedia ada dalam `saas/tangguh/functions/` (lihat `saas/tangguh/README.md`):
- WhatsApp automatik melalui **Fonnte** (tanpa klik) setiap pagi + ringkasan harian kepada pemilik.
- Pemantauan **Cloudinary** (kredit/storan) dan peranti/kuota **Fonnte**.
- Bacaan/tulisan Firestore sebenar dari Cloud Monitoring terus dalam konsol.
