# Fasa 3 — Invois, Resit & Notis Bayaran (Firebase Spark)

Tiada gerbang pembayaran automatik (perlu pelayan / Blaze). Sebaliknya: **invois → klinik bayar → klinik maklumkan dalam sistem → anda sahkan → langganan dilanjut + resit automatik.**

## Persediaan (sekali)
1. Firebase Console → Firestore → **Rules** → tampal semula `saas/firestore.rules` → *Publish*
   (menambah `publicConfig`, `clinics/{kod}/invoices`, `clinics/{kod}/paymentNotices`).
2. Konsol Pemilik → **🏢 Perniagaan** → isi nama syarikat, alamat, akaun bank, DuitNow ID / QR, logo (pilihan) → **👁 Pratonton invois** → **Simpan**.
   - Maklumat bank, DuitNow, QR dan arahan disalin ke `publicConfig/payment` supaya admin klinik boleh melihatnya.

## Aliran bulanan
| Langkah | Siapa | Di mana |
|---|---|---|
| 1. **+ Invois baharu** (klinik, tempoh, jumlah dikira daripada harga; pautan ToyyibPay/Billplz pilihan) | Anda | Konsol → 🧾 Invois |
| 2. Lihat invois, bayar (bank / DuitNow QR / pautan dalam talian) | Admin klinik | Sistem klinik → **Langganan** |
| 3. **Saya telah bayar** → pilih invois, jumlah, tarikh, no. rujukan | Admin klinik | Sistem klinik → Langganan |
| 4. Notis muncul (lencana merah pada 🧾 Invois + kotak di Dashboard) → semak akaun bank → **✔ Sahkan** atau **Tolak** (dengan sebab) | Anda | Konsol → 🧾 Invois |
| 5. Sahkan = bayaran direkod, tarikh tamat dilanjut, invois → *Dibayar*, **resit dijana** & dibuka untuk dicetak | Automatik | — |
| 6. Admin klinik melihat status *Disahkan* dan memuat turun resit | Admin klinik | Langganan |

Bayaran yang diterima di luar sistem: Konsol → 🧾 Invois → **Tanda dibayar** (pada invois), atau Klinik & Langganan → **Lanjut** (tanpa invois). Kedua-duanya boleh menjana resit.

## Dokumen
- Nombor berturutan setiap tahun: `INV-2026-0001`, `RES-2026-0001` (awalan boleh diubah di Perniagaan).
- **👁 Lihat / PDF** membuka dokumen dalam tab baharu → **Cetak / Simpan PDF** (pilih *Save as PDF*). Benarkan pop-up untuk laman ini jika disekat.
- Maklumat syarikat disalin ke dalam setiap dokumen semasa ia dikeluarkan — mengubah maklumat perniagaan kemudian tidak mengubah invois lama.

## Nota penting
- Admin klinik **masih boleh menghantar notis bayaran walaupun langganan sudah tamat** (mod baca sahaja) — supaya klinik boleh memulihkan akses sendiri.
- Hanya **admin** klinik melihat halaman Langganan; MO biasa tidak.
- Klinik yang **digantung** tidak boleh log masuk, jadi tidak boleh menghantar notis — urus secara terus.
- Sentiasa semak akaun bank / DuitNow sebelum menekan **Sahkan**; notis hanyalah maklumat daripada klinik.
