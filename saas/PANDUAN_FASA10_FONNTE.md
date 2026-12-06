# Fasa 10: WhatsApp automatik (Fonnte + Cloudflare Worker, Firebase kekal Spark)

## Kenapa Worker?
Halaman daftar ialah halaman awam. Token Fonnte tidak boleh diletakkan di situ kerana sesiapa boleh mencurinya.
Worker (percuma, sehingga 100,000 permintaan sehari) menyimpan token secara rahsia dan hanya menghantar **templat tetap** kepada permohonan yang sah.
Token **tidak** disimpan dalam GitHub, Firestore atau halaman awam.

## Persediaan (sekali, ±10 minit)
1. **Fonnte**: pastikan peranti WhatsApp anda *connected*. Salin **token** peranti (Dashboard → Device → Token).
2. **Cloudflare** (akaun percuma di dash.cloudflare.com):
   1. **Workers & Pages → Create → Create Worker**. Namakan `monitor-notify`, kemudian tekan **Deploy**.
   2. **Edit code**: padam semua kod, tampal isi fail `saas/worker/monitor-notify.js`, kemudian tekan **Deploy**.
   3. **Storage & Databases → KV → Create**, dan namakan `monitor-cfg`.
   4. Buka Worker → **Settings → Bindings → Add → KV namespace**. Isi *Variable name* `CFG` dan pilih `monitor-cfg`.
   5. **Settings → Variables and Secrets → Add** (jenis *Text*):

      | Nama | Nilai |
      |---|---|
      | `PROJECT_ID` | `kk-gopeng---jadual-mo` |
      | `API_KEY` | apiKey Firebase (sama seperti dalam `daftar.html`) |
      | `ALLOWED_ORIGINS` | alamat laman GitHub Pages anda, cth. `https://nama.github.io` (tanpa `/` di hujung) |
      | `DAILY_LIMIT` | `60` (had notis permohonan sehari) |

   6. Tekan **Deploy** semula. Salin URL Worker, cth. `https://monitor-notify.<akaun>.workers.dev`.
3. **Firestore Rules**: tampal semula `saas/firestore.rules`, kemudian tekan *Publish*.
   Rules baharu membenarkan Worker membaca permohonan **baharu** sahaja, iaitu dalam 15 minit pertama dan menggunakan ID rawak.
4. **Konsol → Perniagaan → WhatsApp automatik**:
   - Isi **URL Worker** dan tampal **Token Fonnte**, kemudian tekan **💾 Simpan sambungan WhatsApp**.
   - Status sepatutnya menunjukkan ✅ *Bersambung · token ••••xxxx*.
   - Tekan **📨 Hantar mesej ujian ke telefon saya**.
   - Pastikan **Telefon** syarikat diisi. Salinan notis tempahan baharu dihantar ke nombor ini.

## Apa yang automatik
| Bila | Kepada | Mesej |
|---|---|---|
| Pemohon tekan Hantar (borang + resit) | Pemohon | Tempahan diterima, no. pesanan, jumlah, *disahkan dalam masa 24 jam* |
| Pada masa yang sama | Anda | 🔔 Tempahan baharu: klinik, pemohon, pakej, pautan resit |
| Anda **Luluskan** (Cipta klinik) | Admin klinik | Pautan sistem, PIN sementara, pengesahan bayaran / resit |
| Anda **Tolak** (kotak ditanda) | Pemohon | Makluman dan sebab, serta pemulangan bayaran jika sudah dibayar |

- Skrin selesai pemohon memaparkan *"Notis penerimaan telah dihantar ke WhatsApp …"*. Butang WhatsApp manual disembunyikan.
- **Jika Worker atau Fonnte gagal**, butang WhatsApp manual dipaparkan semula secara automatik (di skrin pemohon dan di Konsol).

## Keselamatan
- `/config` dan `/send` hanya boleh digunakan oleh akaun pemilik yang log masuk ke Konsol. Firestore mengesahkan token log masuk.
- `/notify` (awam) hanya boleh dipanggil dari laman anda (`ALLOWED_ORIGINS`), sekali bagi setiap permohonan, dan dalam had harian.
  Pemanggil tidak boleh menentukan isi mesej atau nombor penerima.
- Untuk menukar token, tampal token baharu dan tekan Simpan sambungan.
