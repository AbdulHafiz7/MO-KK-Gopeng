// Ujian logik teras Fasa 2 (functions/lib.js)
import { createRequire } from "module";
import { ok, summary, section } from "./harness.mjs";
const require = createRequire(import.meta.url);
const L = require("../saas/tangguh/functions/lib.js");

const at = s => new Date(s + "T02:00:00Z"); // 10 pagi waktu Malaysia
const ts = s => ({ seconds: Math.floor(new Date(s + "T15:59:59Z").getTime() / 1000) }); // 23:59:59 MYT

section("Tarikh & hari");
ok(L.myDateKey(new Date("2026-12-05T17:00:00Z")) === "2026-12-06", "tarikh mengikut waktu Malaysia (UTC+8)");
ok(L.daysUntil(L.toDate(ts("2026-12-12")), at("2026-12-05")) === 7, "7 hari lagi");
ok(L.daysUntil(L.toDate(ts("2026-12-05")), at("2026-12-05")) === 0, "tamat hari ini = 0");
ok(L.daysUntil(L.toDate(ts("2026-12-02")), at("2026-12-05")) === -3, "tamat 3 hari lalu = -3");

section("Status berkesan");
ok(L.effStatus({ status: "aktif", tamat: ts("2026-12-20") }, at("2026-12-05")) === "aktif", "aktif");
ok(L.effStatus({ status: "aktif", tamat: ts("2026-12-02"), tangguhHari: 7 }, at("2026-12-05")) === "tangguh", "tangguh");
ok(L.effStatus({ status: "aktif", tamat: ts("2026-11-20"), tangguhHari: 7 }, at("2026-12-05")) === "tamat", "tamat");
ok(L.effStatus({ status: "digantung", tamat: ts("2027-12-20") }, at("2026-12-05")) === "digantung", "digantung");

section("Telefon");
ok(L.normPhone("012-345 6789") === "60123456789", "012-345 6789 → 60123456789");
ok(L.normPhone("+60 19-876 5432") === "60198765432", "+60 → kekal");
ok(L.normPhone("") === null && L.normPhone("123") === null, "kosong / terlalu pendek → null");

section("Peringatan");
const c = { nama: "Klinik Kesihatan Alpha", status: "aktif", tamat: ts("2026-12-12"), tangguhHari: 7 };
const r = L.reminderDue("kk-alpha", c, L.DEFAULT_MILESTONES, at("2026-12-05"));
ok(r && r.days === 7 && r.key === "kk-alpha_2026-12-12_7", "7 hari → perlu dihantar, kunci unik", JSON.stringify(r));
ok(L.reminderDue("kk-alpha", c, L.DEFAULT_MILESTONES, at("2026-12-04")) === null, "8 hari → bukan milestone");
ok(L.reminderDue("kk-alpha", { ...c, status: "digantung" }, L.DEFAULT_MILESTONES, at("2026-12-05")) === null, "digantung → tiada peringatan");
ok(L.reminderDue("kk-alpha", { ...c, tamat: null }, L.DEFAULT_MILESTONES, at("2026-12-05")) === null, "tiada tarikh tamat → tiada");
ok(L.reminderDue("kk-alpha", { ...c, tamat: ts("2026-12-02") }, [14, 7, 3, 1, 0, -3], at("2026-12-05"))?.days === -3, "3 hari selepas tamat → peringatan tangguh");
const m7 = L.reminderMessage(c, { namaAdmin: "Dr. Ali", harga: 150 }, 7);
ok(/Salam Dr\. Ali/.test(m7) && /12 Dis 2026/.test(m7) && /7 hari lagi/.test(m7) && /RM 150\.00/.test(m7), "mesej 7 hari: nama, tarikh, hari, harga");
ok(/esok/.test(L.reminderMessage(c, {}, 1)) && /hari ini/.test(L.reminderMessage(c, {}, 0)), "mesej esok / hari ini");
const mNeg = L.reminderMessage({ ...c, tamat: ts("2026-12-02") }, {}, -3);
ok(/telah tamat/.test(mNeg) && /mod baca sahaja\* dalam 4 hari/.test(mNeg) && /Tuan\/Puan/.test(mNeg), "mesej selepas tamat: baki tangguh 4 hari");
const dg = L.ownerDigest([{ nama: "A", days: 7, sent: true }, { nama: "B", days: -3, error: "tiada telefon" }], at("2026-12-05"));
ok(/5 Dis 2026/.test(dg) && /A — 7 hari lagi ✅/.test(dg) && /B — tamat 3 hari lalu ⚠️ tiada telefon/.test(dg), "ringkasan pemilik");
ok(L.ownerDigest([]) === null, "ringkasan kosong → null");

section("Cloudinary / Fonnte");
ok(JSON.stringify(L.parseCloudinaryUrl("cloudinary://123:abcXYZ@my-cloud")) === JSON.stringify({ key: "123", secret: "abcXYZ", cloud: "my-cloud" }), "hurai CLOUDINARY_URL");
ok(L.parseCloudinaryUrl("none") === null && L.parseCloudinaryUrl("") === null, "nilai tidak sah → null");
const cs = L.summarizeCloudinary({ plan: "Free", credits: { usage: 3.2, limit: 25 }, storage: { usage: 1048576 }, bandwidth: { usage: 5 }, resources: 42 });
ok(cs.plan === "Free" && cs.credits.pct === 12.8 && cs.storageBytes === 1048576 && cs.resources === 42, "ringkasan Cloudinary + peratus kredit", JSON.stringify(cs));
const fs1 = L.summarizeFonnte({ status: true, device: "60123", device_status: "connect", quota: "998", package: "Free", expired: "2027-01-01" });
ok(fs1.connected && fs1.quota === "998" && fs1.expired === "2027-01-01", "ringkasan Fonnte: bersambung");
ok(!L.summarizeFonnte({ status: true, device_status: "disconnect" }).connected, "Fonnte terputus dikesan");
ok(!L.isSet("none") && !L.isSet(" ") && !L.isSet(undefined) && L.isSet("abc"), "rahsia 'none'/kosong = tidak ditetapkan");

process.exit(summary() ? 1 : 0);
