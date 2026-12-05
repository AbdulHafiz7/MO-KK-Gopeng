# Senarai Semakan Ujian Manual — MO_Gopeng_FA_8.html

**Persediaan**
- [ ] Buat sandaran: Tetapan → Eksport sandaran (atau salin data Firestore) sebelum mula.
- [ ] Sediakan 2 akaun: **Admin** dan **MO ujian** (cth. "MO Ujian A"). Jika boleh, 1 lagi MO ujian (B) untuk Tukar Sesi.
- [ ] Gunakan **bulan yang belum diterbitkan** (cth. bulan depan) supaya jadual sebenar tidak terjejas.
- [ ] Buka fail dalam Chrome; tekan **F12 → Console** dan biarkan terbuka. Catat sebarang ralat merah.
- [ ] Tampal Security Rules baharu (Panduan Firebase → Salin) ke Firebase Console → Firestore → Rules → **Publish**.

Tanda: ✅ lulus · ❌ gagal (catat apa berlaku + tangkap skrin)

---

## A. Log masuk & paparan umum
- [ ] A1. Log masuk Admin dengan kata laluan salah → mesej "Emel atau kata laluan tidak tepat."
- [ ] A2. Log masuk Admin betul → Dashboard admin dipaparkan, tiada ralat Console.
- [ ] A3. Lencana sambungan menunjukkan **Online**.
- [ ] A4. Tukar tema gelap/cerah dan UI Asal/Moden → paparan berubah, kekal selepas muat semula (F5).
- [ ] A5. Paparan penuh → masuk & keluar berfungsi.
- [ ] A6. Buka di telefon (atau F12 → ikon telefon) → menu ☰ berfungsi, jadual boleh dibaca.
- [ ] A7. Lupa kata laluan (emel ujian) → mesej pautan reset dihantar.

## B. Jana jadual (Pembetulan 1 & 3)
- [ ] B1. Jadual Bulanan → bulan ujian → **Pratonton** → tiada data disimpan.
- [ ] B2. **Jana** → simpan draf → setiap hari bekerja: FEV=1, KIA=2 pagi & petang; hujung minggu/cuti umum kosong.
- [ ] B3. Sebelum jana, luluskan cuti **petang** untuk MO yang sepatutnya FEV hari itu → selepas jana, FEV petang diisi MO lain dengan nota "Pengganti auto FEV (petang)".
- [ ] B4. Kunci (lock) satu sel manual (cth. MTG) → jana semula → sel kekal MTG.
- [ ] B5. Catat "Penunjuk Fever akhir". Nyahaktifkan MO itu di Senarai MO → jana bulan berikutnya → FEV pertama ialah **MO selepasnya dalam urutan**, bukan MO pertama. (Aktifkan semula selepas ujian.)
- [ ] B6. Salin Bulan Lepas berfungsi.
- [ ] B7. Terbit jadual → status "Diterbitkan"; cuba jana semula → disekat dengan mesej "Tarik balik penerbitan…".

## C. Permohonan cuti oleh MO (Pembetulan 4, 6, 7)
Log masuk sebagai **MO Ujian A**:
- [ ] C1. Mohon CRK 2 hari bekerja (penuh) → status "Menunggu".
- [ ] C2. Mohon cuti separuh hari (pagi) 1 hari → jumlah 0.5 hari.
- [ ] C3. Mohon cuti julat **Sabtu–Ahad sahaja** → dijangka ditolak (mesej ralat/kebenaran). Catat mesej yang keluar.
- [ ] C4. Batal permohonan C2 → status "Dibatalkan".
- [ ] C5. MO tidak nampak cuti MO lain; tiada menu Senarai MO/Tetapan/Rekod Aktiviti.

## D. Kelulusan cuti oleh Admin (Pembetulan 2 & 4)
- [ ] D1. Pilih permohonan C1 di mana MO itu **bertugas FEV atau KIA** pada tarikh tersebut → Lulus.
- [ ] D2. Toast "X slot FEV/KIA diisi pengganti automatik" muncul.
- [ ] D3. Jadual: MO A = CUTI; MO pengganti = FEV/KIA dengan nota "Pengganti … (cuti MO A)"; **orang sama pagi & petang**.
- [ ] D4. Makluman WA → ada mesej "pengganti" untuk MO pengganti + "cuti_lulus" untuk MO A.
- [ ] D5. Rekod Aktiviti → ada "Pengganti auto (lulus cuti)".
- [ ] D6. Baki CRK MO A berkurang **tepat** = hari bekerja (cuti umum tidak dikira).
- [ ] D7. Tetapkan baki CRK MO A = 1 (Senarai MO) → MO mohon 3 hari → Admin lulus → dialog **"Baki cuti tidak mencukupi"** muncul.
  - [ ] D7a. Tekan Batal → cuti kekal Menunggu, baki tidak berubah.
  - [ ] D7b. Ulang, tekan "Luluskan walaupun negatif" → baki jadi −2; Rekod Aktiviti ada "Lulus cuti melebihi baki".
- [ ] D8. Tolak satu permohonan dengan sebab → status Ditolak, baki tidak berubah.
- [ ] D9. Had cuti serentak: lulus cuti 2+ MO pada tarikh sama melebihi had → dialog "Melebihi had cuti serentak".

## E. Batal cuti yang telah lulus (Pembetulan 5)
- [ ] E1. Senarai cuti → cuti D1 (Lulus) → butang **"Batal cuti"** kelihatan (Admin sahaja).
- [ ] E2. Tekan tanpa isi sebab → tidak boleh teruskan.
- [ ] E3. Isi sebab → status "Dibatalkan"; baki MO A **dipulangkan penuh**.
- [ ] E4. Jadual: petak CUTI MO A → OPD (nota "Cuti dibatalkan").
- [ ] E5. Semak: pengganti dari D3 **masih** FEV/KIA (dijangka) — betulkan manual jika perlu.
- [ ] E6. Rekod Aktiviti → "Batal cuti diluluskan".
- [ ] E7. Log masuk MO A → butang "Batal cuti" **tidak** kelihatan untuk cuti lulus.

## F. Edit sel & pengganti manual
- [ ] F1. Admin klik sel MO yang FEV → tukar kepada CUTI/MTG → modal cadangan pengganti muncul.
- [ ] F2. Pilih pengganti → sel dikemas kini; WA "pengganti" masuk barisan.
- [ ] F3. Rekod cuti kecemasan oleh Admin (makluman telefon) → baki ditolak, cuti status Lulus.

## G. Tukar Sesi
- [ ] G1. MO A mohon tukar sesi dengan MO B → "Menunggu persetujuan rakan".
- [ ] G2. MO B setuju → "Menunggu kelulusan"; (ulang dan uji MO B tolak → "Ditolak").
- [ ] G3. Admin lulus → kod dalam jadual bertukar antara A & B.

## H. Masa nyata
- [ ] H1. Buka Admin di Chrome & MO di tetingkap Incognito. Admin edit sel → paparan MO berubah sendiri dalam beberapa saat.
- [ ] H2. Matikan Wi-Fi → lencana "Offline"; hidupkan → "Online" semula.

## I. Pentadbiran lain
- [ ] I1. Senarai MO: tambah MO baharu (emel ujian) → akaun boleh log masuk.
- [ ] I2. Nombor telefon format salah → amaran; format betul disimpan sebagai 60…
- [ ] I3. Tetapan: tambah/ubah jenis kerja & warna; ubah minimum staf KIA → jana semula ikut nilai baru.
- [ ] I4. Tambah cuti umum → hari itu dilangkau semasa jana.
- [ ] I5. Pengumuman baharu → kelihatan di Dashboard MO.
- [ ] I6. Sandaran → pulihkan sandaran → jadual kembali seperti sebelum.
- [ ] I7. Eksport CSV → fail dibuka betul dalam Excel (nama Melayu tidak rosak).
- [ ] I8. Cetak jadual (Ctrl+P) → kepala & kaki cetakan betul, muat satu halaman landskap.
- [ ] I9. Makluman WA → "Buka WhatsApp" membuka mesej dengan teks template; "Tanda dihantar" berfungsi.

## J. Keselamatan (Rules)
Di Firebase Console → Firestore → Rules → **Rules Playground**, sebagai UID MO ujian:
- [ ] J1. `create /leaves/x` dengan `jumlahHari: 0` → **Denied**.
- [ ] J2. `create /leaves/x` sah (`status:'menunggu'`, `hariDitolak:0`, tarikh `YYYY-MM-DD`) → **Allowed**.
- [ ] J3. `update /leaveSlots/x` ubah `mula` + `status:'dibatal'` → **Denied**.
- [ ] J4. `update /schedules/2026-12` → **Denied**.
- [ ] J5. `read /userPrivate/{uid MO lain}` → **Denied**.

---

## Selepas ujian
- [ ] Padam/batal cuti & tukar sesi ujian; pulihkan baki MO ujian.
- [ ] Pulihkan jadual bulan ujian dari sandaran atau padam drafnya.
- [ ] Hantar kepada saya senarai item ❌ beserta mesej Console/tangkap skrin untuk dibaiki.
