// Logik teras Fasa 2 — tiada kebergantungan luar supaya boleh diuji terus dengan Node.
"use strict";

const DAY = 864e5;
const DEFAULT_MILESTONES = [14, 7, 3, 1, 0, -3];

/** Tukar Timestamp Firestore / Date / nombor ms kepada Date. */
function toDate(v) {
  if (!v) return null;
  if (typeof v.toDate === "function") return v.toDate();
  if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
  const d = new Date(v);
  return isNaN(d) ? null : d;
}

/** Tarikh (YYYY-MM-DD) mengikut waktu Malaysia (UTC+8). */
function myDateKey(d) {
  const x = new Date(d.getTime() + 8 * 3600e3);
  return x.toISOString().slice(0, 10);
}

/** Bilangan hari kalendar (waktu Malaysia) dari `now` hingga `tamat`. Negatif = sudah lepas. */
function daysUntil(tamat, now = new Date()) {
  const a = Date.parse(myDateKey(now)), b = Date.parse(myDateKey(tamat));
  return Math.round((b - a) / DAY);
}

/** Status berkesan klinik (sama seperti app.html / owner.html). */
function effStatus(c, now = new Date()) {
  if (c.status === "digantung") return "digantung";
  const t = toDate(c.tamat);
  if (!t) return c.status || "percubaan";
  const g = Number(c.tangguhHari ?? 7);
  if (now.getTime() > t.getTime() + g * DAY) return "tamat";
  if (now.getTime() > t.getTime()) return "tangguh";
  return c.status || "aktif";
}

/** Nombor telefon Malaysia → format antarabangsa tanpa '+' (cth 60123456789). null jika tidak sah. */
function normPhone(t) {
  let d = String(t || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("0")) d = "6" + d;
  if (!d.startsWith("60")) d = "60" + d;
  return d.length >= 10 && d.length <= 13 ? d : null;
}

function fmtDate(d) {
  const B = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
  const k = myDateKey(d).split("-");
  return `${Number(k[2])} ${B[Number(k[1]) - 1]} ${k[0]}`;
}
const RM = n => "RM " + Number(n || 0).toFixed(2);

/**
 * Tentukan peringatan yang perlu dihantar hari ini bagi satu klinik.
 * Pulangkan null jika tiada; jika ada → { milestone, key, days }.
 * `key` unik bagi (klinik, tarikh tamat, milestone) supaya mesej sama tidak dihantar dua kali.
 */
function reminderDue(clinicId, clinic, milestones = DEFAULT_MILESTONES, now = new Date()) {
  if (!clinic || clinic.status === "digantung") return null;
  const t = toDate(clinic.tamat);
  if (!t) return null;
  const days = daysUntil(t, now);
  if (!milestones.map(Number).includes(days)) return null;
  return { milestone: days, days, key: `${clinicId}_${myDateKey(t)}_${days}` };
}

/** Mesej WhatsApp peringatan kepada admin klinik. */
function reminderMessage(clinic, billing, days) {
  const nama = billing?.namaAdmin || "Tuan/Puan";
  const tamat = fmtDate(toDate(clinic.tamat));
  const g = Number(clinic.tangguhHari ?? 7);
  let status;
  if (days > 1) status = `akan tamat pada *${tamat}* (${days} hari lagi)`;
  else if (days === 1) status = `akan tamat *esok, ${tamat}*`;
  else if (days === 0) status = `tamat *hari ini, ${tamat}*`;
  else status = `telah tamat pada *${tamat}*. Sistem akan bertukar ke *mod baca sahaja* dalam ${Math.max(0, g + days)} hari`;
  return [
    `Salam ${nama},`,
    ``,
    `Langganan *Sistem Jadual MO* untuk *${clinic.nama}* ${status}.`,
    billing?.harga ? `Yuran: ${RM(billing.harga)} sebulan.` : null,
    ``,
    `Sila hubungi kami untuk pembaharuan supaya sistem terus berfungsi tanpa gangguan.`,
    ``,
    `Terima kasih.`,
    `_(Mesej automatik)_`
  ].filter(x => x !== null).join("\n");
}

/** Ringkasan harian untuk pemilik. */
function ownerDigest(rows, now = new Date()) {
  if (!rows.length) return null;
  const lines = rows.map(r => `• ${r.nama} — ${r.days < 0 ? `tamat ${-r.days} hari lalu` : r.days === 0 ? "tamat hari ini" : `${r.days} hari lagi`}${r.sent ? " ✅ peringatan dihantar" : r.error ? ` ⚠️ ${r.error}` : ""}`);
  return `*Ringkasan langganan ${fmtDate(now)}*\n\n${lines.join("\n")}`;
}

/** Hurai CLOUDINARY_URL: cloudinary://KEY:SECRET@CLOUD → {key,secret,cloud} atau null. */
function parseCloudinaryUrl(u) {
  const m = String(u || "").trim().match(/^cloudinary:\/\/([^:]+):([^@]+)@([\w-]+)$/);
  return m ? { key: m[1], secret: m[2], cloud: m[3] } : null;
}

/** Ringkaskan jawapan API usage Cloudinary. */
function summarizeCloudinary(j) {
  const pct = (u, l) => (l ? Math.round((1000 * u) / l) / 10 : null);
  const c = j.credits || {};
  return {
    plan: j.plan || null,
    credits: { used: c.usage ?? null, limit: c.limit ?? null, pct: c.used_percent ?? pct(c.usage, c.limit) },
    storageBytes: j.storage?.usage ?? null,
    bandwidthBytes: j.bandwidth?.usage ?? null,
    transformations: j.transformations?.usage ?? null,
    resources: j.resources ?? null,
    lastUpdated: j.last_updated || null
  };
}

/** Ringkaskan jawapan API device Fonnte. */
function summarizeFonnte(j) {
  return {
    ok: j.status !== false,
    device: j.device ?? null,
    name: j.name ?? null,
    connected: String(j.device_status || "").toLowerCase() === "connect",
    deviceStatus: j.device_status ?? null,
    quota: j.quota ?? null,
    package: j.package ?? null,
    expired: j.expired ?? null,
    reason: j.reason ?? null
  };
}

/** Rahsia dianggap tidak ditetapkan jika kosong atau "none". */
const isSet = v => !!v && String(v).trim() !== "" && String(v).trim().toLowerCase() !== "none";

/** Had pelan percuma Spark (sehari). */
const SPARK = { reads: 50000, writes: 20000, deletes: 20000 };

module.exports = { DAY, DEFAULT_MILESTONES, SPARK, toDate, myDateKey, daysUntil, effStatus, normPhone, fmtDate, reminderDue, reminderMessage, ownerDigest, parseCloudinaryUrl, summarizeCloudinary, summarizeFonnte, isSet };
