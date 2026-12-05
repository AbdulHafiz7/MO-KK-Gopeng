# Ditangguhkan: Cloud Functions (perlu pelan Blaze)

Kod ini **tidak digunakan** semasa projek kekal pada pelan **Spark** (Spark tidak menyokong Cloud Functions).
Simpan untuk masa depan jika projek dinaik taraf ke Blaze.

- `functions/index.js` — statistik Firestore (Cloud Monitoring), Cloudinary, Fonnte; peringatan WhatsApp automatik setiap hari 9 pagi melalui Fonnte.
- `functions/lib.js` — logik teras (diuji oleh `ujian/t_fasa2.mjs`).

Untuk mengaktifkan kemudian: naik taraf ke Blaze, salin `functions/` ke akar repo, tambah `firebase.json`
(`"functions": [{"source": "functions", "runtime": "nodejs20"}]`), tetapkan rahsia `FONNTE_TOKEN` dan
`CLOUDINARY_URL` (`firebase functions:secrets:set ...`, guna `none` jika tidak digunakan), kemudian `firebase deploy --only functions`.
