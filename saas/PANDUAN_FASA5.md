# Fasa 5 — Pakej & Had MO (Firebase Spark)

## Pakej lalai
| Pakej | Had MO | 1 bulan | 3 bulan (~10%) | 6 bulan (bayar 5, percuma 1) | Serendah / MO sebulan |
|---|---|---|---|---|---|
| Pakej 1 | 1–10 | RM33 | RM89 | RM165 | RM3.30 |
| Pakej 2 | 11–20 | RM49 | RM129 | RM245 | RM2.45 |
| Pakej 3 | 21–30 | RM65 | RM175 | RM325 | RM2.17 |

*Kos / MO = harga 1 bulan ÷ had MO pakej (pada had penuh). Dipaparkan secara automatik di halaman pendaftaran, halaman Langganan klinik dan kad Pakej di Konsol.*

Tempoh percubaan percuma lalai: **5 hari**.

## Persediaan (sekali)
1. Firebase Console → Firestore → **Rules** → tampal semula `saas/firestore.rules` → *Publish*.
   - `publicConfig/plans` boleh dibaca tanpa log masuk (untuk halaman pendaftaran).
   - Permohonan kini mesti mengandungi `pakej` (p1 / p2 / p3).
2. Konsol Pemilik → **🏢 Perniagaan** → kad **📦 Pakej & harga** → semak nama, had MO, harga dan hari percubaan → **Simpan pakej**.
   Sebelum disimpan sekali, halaman pendaftaran dan konsol menggunakan nilai lalai di atas. Selepas disimpan, perubahan harga atau had terus digunakan di semua tempat.
3. **Klinik sedia ada:** Klinik & Langganan → **Edit** setiap klinik → pilih **Pakej** → Simpan. Had MO hanya dikuatkuasakan selepas pakej dipilih.

## Di mana pakej digunakan
| Tempat | Apa berlaku |
|---|---|
| Halaman pendaftaran (`daftar.html`) | Pemohon memilih **pakej** dan **tempoh** (percubaan / 1 / 3 / 6 bulan). Kotak **Ringkasan permohonan** memaparkan harga biasa, diskaun, purata sebulan, kos se-MO dan **Jumlah perlu dibayar**. Butang menunjukkan jumlah (cth. *Hantar permohonan — RM89.00*). |
| Permohonan → **Luluskan** | Pakej pemohon diisi dalam borang. Percubaan: tarikh tamat = hari ini + hari percubaan. Berbayar: tarikh tamat = hari ini + 7 hari (tempoh membayar), dan **invois dijana automatik** (kotak boleh dinyahtanda) dengan jumlah ikut pakej & tempoh. Admin klinik terus nampak invois di halaman Langganan. |
| Borang klinik | Pilih pakej → *Harga sebulan* diisi automatik. Had MO disimpan dalam dokumen klinik. |
| **Invois baharu** / **Lanjut** | Tempoh 1, 3 atau 6 bulan → jumlah diambil terus daripada harga pakej (12 bulan = 6 + 6). Perihal invois menyebut nama pakej. |
| Klinik & Langganan | Lajur Pengguna menunjukkan cth. `14 / 20 MO`. |
| Sistem klinik → Senarai MO | Tambah MO atau Import MO ditolak jika melebihi had. Mesej meminta admin naik taraf pakej atau menyahaktifkan MO. |
| Sistem klinik → Langganan | Kad **Pakej langganan**: pakej semasa, MO aktif (bar kemajuan) dan jadual harga semua pakej. |

## Naik taraf / tukar pakej
Klinik & Langganan → **Edit** → tukar Pakej → Simpan. Had baharu berkuat kuasa serta-merta. Keluarkan invois mengikut pakej baharu bagi tempoh seterusnya.

## Had yang perlu anda tahu
- Had MO dikira daripada **MO aktif** sahaja. Admin dan MO yang dinyahaktifkan tidak dikira.
- Semakan had dibuat dalam aplikasi, bukan dalam rules (rules Spark tidak boleh mengira bilangan dokumen). Pengguna biasa tidak dapat memintasnya melalui antara muka sistem.
- Mengaktifkan semula MO yang tidak aktif (Edit → Aktif) tidak disekat oleh had. Semak lajur Pengguna di konsol dari semasa ke semasa.
