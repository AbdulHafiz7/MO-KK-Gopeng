# Panduan Reset Data Firestore — Jadual MO KK Gopeng

Dibuat oleh admin di **Firebase Console → projek kk-gopeng---jadual-mo → Firestore Database → tab Data**.

> ⚠️ **Tidak boleh diundur.** Lakukan Langkah 0 dahulu.

## Langkah 0 — Sandaran
1. Log masuk aplikasi sebagai admin → **Tetapan Sistem → Sandaran → Eksport sandaran (JSON)**. Simpan fail itu.
2. (Pilihan) Firebase Console → Firestore → **Import/Export** untuk sandaran penuh (perlu pelan Blaze).

## Langkah 1 — Padam koleksi data operasi/ujian
Untuk setiap koleksi di bawah: klik nama koleksi → ikon **⋮** di atas senarai dokumen → **Delete collection** → taip nama koleksi → **Delete**.

| ☐ | Koleksi | Kandungan |
|---|---|---|
| ☐ | `schedules` | Semua jadual bulanan (termasuk jadual dummy Okt 2026) |
| ☐ | `scheduleBackups` | Sandaran jadual automatik |
| ☐ | `leaves` | Permohonan & rekod cuti |
| ☐ | `leaveSlots` | Slot had cuti serentak |
| ☐ | `swaps` | Permohonan tukar sesi |
| ☐ | `waOutbox` | Barisan & sejarah makluman WhatsApp |
| ☐ | `auditLog` | Rekod Aktiviti |
| ☐ | `announcements` | Pengumuman (padam jika semuanya ujian) |

## Langkah 2 — Padam dokumen tertentu sahaja
| ☐ | Dokumen | Sebab |
|---|---|---|
| ☐ | `settings/rotation` | Penunjuk giliran FEV/KIA — supaya giliran bermula dari MO pertama |
| ☐ | `settings/backup` | Tarikh sandaran terakhir |
| ☐ | `users/dummy-01` … `users/dummy-09` | 9 MO dummy (jika pernah tekan "Isi Jadual Dummy") |
| ☐ | Akaun MO ujian (jika ada) | Padam di **3 tempat**: `users/{uid}`, `userPrivate/{uid}`, `loginDirectory/{uid}` — dan di **Authentication → Users → ⋮ → Delete account** |

## Langkah 3 — KEKALKAN (jangan padam)
| Koleksi / dokumen | Sebab |
|---|---|
| `users`, `userPrivate` (MO sebenar & admin) | Profil, telefon, peranan |
| Akaun **Authentication** (MO sebenar & admin) | Log masuk / PIN |
| `loginDirectory` | Senarai nama skrin log masuk (akan disegerak semula) |
| `dutyTypes` | Jenis kerja, warna, minimum staf |
| `holidays` | Cuti umum (termasuk Perak 2027). Padam hanya tarikh ujian lama jika ada |
| `settings/waTemplates` | Template mesej WhatsApp |
| `settings/leavePolicy` | Had cuti serentak |

## Langkah 4 — Selepas reset (dalam aplikasi, sebagai admin)
1. **Senarai MO** → semak senarai MO; untuk setiap MO tekan edit dan **tetapkan baki cuti CRK/CTR sebenar** untuk tahun semasa (baki lama masih tersimpan dalam `userPrivate`).
2. **Senarai MO → Segerak senarai log masuk** — buang nama ujian/dummy dari skrin log masuk.
3. **Tetapan → Penunjuk giliran** — pilih MO pertama FEVER & KIA (jika mahu bukan MO urutan 1).
4. **Jadual Bulanan** → pilih bulan pertama → **Jana Jadual** → semak → **Terbitkan**.
5. Minta setiap MO log masuk sekali dan tetapkan PIN (jika belum).

## Pada setiap peranti (pilihan)
Pelayar mengingati nama terakhir, tema dan paparan. Tidak menjejaskan data; abaikan atau kosongkan data laman jika mahu benar-benar bersih.
