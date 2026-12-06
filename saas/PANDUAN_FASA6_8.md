# Fasa 6–8 — Pembaharuan sendiri, WhatsApp invois/resit, Naik taraf (Firebase Spark)

## Persediaan (sekali)
Firebase Console → Firestore → **Rules** → tampal semula `saas/firestore.rules` → *Publish*.
Ini menambah `clinics/{kod}/requests`: admin klinik boleh menghantar permintaan walaupun langganan sudah tamat, dan hanya pemilik boleh memprosesnya.

## Fasa 6 — Pembaharuan oleh admin klinik
| Langkah | Siapa | Di mana |
|---|---|---|
| 1. **🔄 Perbaharui / tukar pakej** → pilih pakej & tempoh (1/3/6 bulan) → semak **Ringkasan** (harga biasa, diskaun, purata sebulan, kos/MO, **Jumlah perlu dibayar**) → **Minta invois — RMxx** | Admin klinik | Sistem klinik → Langganan |
| 2. Permintaan muncul (lencana 🧾 Invois + kotak Dashboard) → **Jana invois** (jumlah boleh diubah) | Anda | Konsol → 🧾 Invois |
| 3. Invois dijana (tempoh bermula selepas tarikh tamat semasa) → **💬 Hantar invois melalui WhatsApp** | Anda | — |
| 4. Bayar → **Saya telah bayar** → anda **Sahkan** seperti biasa | Admin klinik / Anda | — |

- Pakej yang lebih kecil daripada bilangan MO aktif tidak boleh dipilih.
- Jika pakej ditukar, pakej dan had MO baharu berkuat kuasa **selepas bayaran invois itu disahkan**.
- Hanya satu permintaan *Menunggu* dibenarkan pada satu masa. Admin boleh **Batal** permintaannya.

## Fasa 7 — WhatsApp di senarai Invois
Konsol → 🧾 Invois → Dokumen. Setiap dokumen ada butang:
- **💬 Invois**: invois belum dibayar, dengan jumlah, tarikh akhir, akaun bank / DuitNow dan pautan sistem.
- **💬 Peringatan**: muncul secara automatik jika tarikh akhir bayaran sudah lepas. Mesej dimulakan dengan ⚠️ *Peringatan*.
- **💬 Resit**: ucapan terima kasih, no. resit, rujukan dan "langganan sah hingga".

Selepas anda menekan **✔ Sahkan** pada notis bayaran, tetingkap *Bayaran disahkan ✅* memaparkan **💬 Hantar resit melalui WhatsApp**.
Mesej dihantar ke *Telefon (WhatsApp)* dalam maklumat klinik. Setiap penghantaran direkod dalam Log Pemilik.

## Fasa 8 — Minta naik taraf
| Langkah | Siapa | Di mana |
|---|---|---|
| 1. Kad **Pakej langganan** → **⬆ Minta naik taraf** (ditonjolkan apabila had MO dicapai) → pilih pakej lebih besar → lihat **anggaran beza harga** | Admin klinik | Sistem klinik → Langganan |
| 2. **Luluskan & jana invois** → semak jumlah → **Luluskan** | Anda | Konsol → 🧾 Invois |
| 3. Pakej & had MO **ditukar serta-merta**. Invois beza harga dijana → hantar melalui WhatsApp | Automatik / Anda | — |
| 4. Bayaran disahkan seperti biasa ("Tiada lanjutan (naik taraf)": tarikh tamat tidak berubah) | Anda | — |

**Kiraan beza harga** = (harga sebulan pakej baharu − pakej lama) ÷ 30 × baki hari hingga tarikh tamat.
Contoh: Pakej 1 → Pakej 2 dengan baki 18 hari = (RM49 − RM33) ÷ 30 × 18 = **RM9.60**. Isi 0 untuk naik taraf tanpa caj.

Mesej had MO dalam sistem klinik (Tambah MO / Import MO) kini mengarahkan admin ke **Langganan → Minta naik taraf**.
