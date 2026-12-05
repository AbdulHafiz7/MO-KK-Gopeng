// ================================================================
//  Jadual MO — Cloud Functions (Fasa 2)
//   ownerStats        : statistik Firebase / Cloudinary / Fonnte untuk Konsol Pemilik (callable)
//   ownerSendTestWa   : hantar WhatsApp ujian ke telefon pemilik (callable)
//   ownerRunReminders : jalankan semakan peringatan sekarang (callable, untuk ujian)
//   dailyReminders    : setiap hari 9:00 pagi (MYT) — peringatan langganan automatik
//  Rahsia (Secret Manager): FONNTE_TOKEN, CLOUDINARY_URL  — tetapkan "none" jika tidak digunakan
// ================================================================
"use strict";
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret } = require("firebase-functions/params");
const { setGlobalOptions, logger } = require("firebase-functions/v2");
const admin = require("firebase-admin");
const L = require("./lib");

admin.initializeApp();
const db = admin.firestore();
setGlobalOptions({ region: "asia-southeast1", maxInstances: 3 });

const FONNTE_TOKEN = defineSecret("FONNTE_TOKEN");
const CLOUDINARY_URL = defineSecret("CLOUDINARY_URL");
const SECRETS = [FONNTE_TOKEN, CLOUDINARY_URL];

/* ---------------- pembantu ---------------- */
async function assertOwner(req) {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sila log masuk.");
  const o = await db.doc(`owners/${uid}`).get();
  if (!o.exists) throw new HttpsError("permission-denied", "Hanya pemilik sistem.");
  return uid;
}
async function getConfig() {
  const s = await db.doc("ownerConfig/main").get();
  const c = s.exists ? s.data() : {};
  return {
    autoReminder: c.autoReminder !== false,
    milestones: Array.isArray(c.hariPeringatan) && c.hariPeringatan.length ? c.hariPeringatan.map(Number) : L.DEFAULT_MILESTONES,
    ownerPhone: L.normPhone(c.telefonPemilik),
    digest: c.ringkasanHarian !== false
  };
}
async function fetchJson(url, opts = {}, ms = 12000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { ...opts, signal: ctl.signal }); const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch { j = { raw: txt.slice(0, 300) }; } if (!r.ok) throw new Error(`HTTP ${r.status}: ${j.error?.message || j.reason || txt.slice(0, 120)}`); return j; }
  finally { clearTimeout(t); }
}
async function fonnteSend(token, target, message) {
  const body = new URLSearchParams({ target, message, countryCode: "60" });
  const j = await fetchJson("https://api.fonnte.com/send", { method: "POST", headers: { Authorization: token }, body });
  if (j.status === false) throw new Error(j.reason || "Fonnte menolak mesej");
  return j;
}

/* ---------------- Firestore usage (Cloud Monitoring) ---------------- */
async function firestoreUsage() {
  const { MetricServiceClient } = require("@google-cloud/monitoring");
  const client = new MetricServiceClient();
  const projectId = await client.getProjectId();
  const now = Date.now();
  const startMonth = new Date(); startMonth.setUTCDate(1); startMonth.setUTCHours(-8, 0, 0, 0); // awal bulan MYT
  const windows = { "24j": now - L.DAY, bulanIni: startMonth.getTime() };
  const metrics = { reads: "document/read_count", writes: "document/write_count", deletes: "document/delete_count" };
  const out = {};
  for (const [w, from] of Object.entries(windows)) {
    out[w] = {};
    for (const [k, m] of Object.entries(metrics)) {
      const [series] = await client.listTimeSeries({
        name: client.projectPath(projectId),
        filter: `metric.type="firestore.googleapis.com/${m}"`,
        interval: { startTime: { seconds: Math.floor(from / 1000) }, endTime: { seconds: Math.floor(now / 1000) } },
        aggregation: { alignmentPeriod: { seconds: Math.max(60, Math.floor((now - from) / 1000)) }, perSeriesAligner: "ALIGN_SUM", crossSeriesReducer: "REDUCE_SUM" }
      });
      out[w][k] = series.reduce((a, s) => a + s.points.reduce((b, p) => b + Number(p.value.int64Value || p.value.doubleValue || 0), 0), 0);
    }
  }
  return out;
}

async function clinicCounts() {
  const cs = await db.collection("clinics").get();
  const rows = [];
  for (const c of cs.docs) {
    const base = db.collection("clinics").doc(c.id);
    const cnt = async col => (await base.collection(col).count().get()).data().count;
    const [users, leaves, schedules, auditLog, waOutbox] = await Promise.all(["users", "leaves", "schedules", "auditLog", "waOutbox"].map(cnt));
    rows.push({ id: c.id, nama: c.data().nama, status: L.effStatus(c.data()), users, leaves, schedules, auditLog, waOutbox, total: users + leaves + schedules + auditLog + waOutbox });
  }
  return rows;
}
async function authUserCount() {
  let n = 0, token;
  do { const r = await admin.auth().listUsers(1000, token); n += r.users.length; token = r.pageToken; } while (token);
  return n;
}
async function cloudinaryUsage() {
  if (!L.isSet(CLOUDINARY_URL.value())) return { enabled: false };
  const c = L.parseCloudinaryUrl(CLOUDINARY_URL.value());
  if (!c) return { enabled: true, error: "CLOUDINARY_URL tidak sah (format: cloudinary://KEY:SECRET@CLOUD)" };
  const j = await fetchJson(`https://api.cloudinary.com/v1_1/${c.cloud}/usage`, { headers: { Authorization: "Basic " + Buffer.from(`${c.key}:${c.secret}`).toString("base64") } });
  return { enabled: true, cloud: c.cloud, ...L.summarizeCloudinary(j) };
}
async function fonnteDevice() {
  if (!L.isSet(FONNTE_TOKEN.value())) return { enabled: false };
  const j = await fetchJson("https://api.fonnte.com/device", { method: "POST", headers: { Authorization: FONNTE_TOKEN.value() } });
  return { enabled: true, ...L.summarizeFonnte(j) };
}
const safe = async (fn) => { try { return await fn(); } catch (e) { logger.warn(e); return { error: String(e.message || e) }; } };

/* ---------------- callable: statistik ---------------- */
exports.ownerStats = onCall({ secrets: SECRETS, timeoutSeconds: 120 }, async (req) => {
  await assertOwner(req);
  const cacheRef = db.doc("ownerStats/latest");
  if (!req.data?.refresh) {
    const c = await cacheRef.get();
    if (c.exists && Date.now() - c.data().dijana.toMillis() < 15 * 60e3) return { ...c.data(), dijana: c.data().dijana.toMillis(), cache: true };
  }
  const [firestore, clinics, authUsers, cloudinary, fonnte] = await Promise.all([safe(firestoreUsage), safe(clinicCounts), safe(authUserCount), safe(cloudinaryUsage), safe(fonnteDevice)]);
  const out = { firestore, clinics, authUsers, cloudinary, fonnte, spark: L.SPARK, dijana: admin.firestore.Timestamp.now() };
  await cacheRef.set(out);
  return { ...out, dijana: out.dijana.toMillis(), cache: false };
});

/* ---------------- callable: WA ujian ---------------- */
exports.ownerSendTestWa = onCall({ secrets: [FONNTE_TOKEN] }, async (req) => {
  const uid = await assertOwner(req);
  if (!L.isSet(FONNTE_TOKEN.value())) throw new HttpsError("failed-precondition", "FONNTE_TOKEN belum ditetapkan.");
  const cfg = await getConfig();
  const target = L.normPhone(req.data?.telefon) || cfg.ownerPhone;
  if (!target) throw new HttpsError("invalid-argument", "Tetapkan nombor telefon pemilik dahulu.");
  try { await fonnteSend(FONNTE_TOKEN.value(), target, `✅ Ujian Fonnte dari Konsol Pemilik Jadual MO\n${new Date().toLocaleString("ms-MY", { timeZone: "Asia/Kuala_Lumpur" })}`); }
  catch (e) { throw new HttpsError("internal", "Gagal hantar: " + e.message); }
  await db.collection("ownerLog").add({ uid, emel: req.auth.token.email || "", tindakan: "WA ujian (Fonnte)", butiran: target.replace(/\d(?=\d{4})/g, "•"), masa: admin.firestore.FieldValue.serverTimestamp() });
  return { ok: true };
});

/* ---------------- peringatan langganan ---------------- */
async function runReminders({ dryRun = false, by = "jadual" } = {}) {
  const cfg = await getConfig();
  const token = FONNTE_TOKEN.value();
  const canSend = L.isSet(token) && cfg.autoReminder && !dryRun;
  const [cs, bs] = await Promise.all([db.collection("clinics").get(), db.collection("billing").get()]);
  const billing = Object.fromEntries(bs.docs.map(d => [d.id, d.data()]));
  const rows = [];
  for (const d of cs.docs) {
    const c = d.data(), due = L.reminderDue(d.id, c, cfg.milestones);
    if (!due) continue;
    const row = { clinicId: d.id, nama: c.nama, days: due.days, key: due.key, sent: false, error: null };
    const ref = db.doc(`reminders/${due.key}`);
    if ((await ref.get()).exists) { row.error = "sudah dihantar"; row.skip = true; rows.push(row); continue; }
    const tel = L.normPhone(billing[d.id]?.telefonAdmin);
    if (!tel) row.error = "tiada telefon admin";
    else if (!L.isSet(token)) row.error = "FONNTE_TOKEN belum ditetapkan";
    else if (!cfg.autoReminder) row.error = "peringatan automatik dimatikan";
    else if (dryRun) row.error = "ujian kering (tidak dihantar)";
    else {
      try { await fonnteSend(token, tel, L.reminderMessage(c, billing[d.id], due.days)); row.sent = true; }
      catch (e) { row.error = e.message; }
    }
    if (row.sent || (!dryRun && row.error && row.error !== "FONNTE_TOKEN belum ditetapkan" && row.error !== "peringatan automatik dimatikan")) {
      await ref.set({ clinicId: d.id, nama: c.nama, hari: due.days, dihantar: row.sent, ralat: row.error, telefon: tel ? tel.replace(/\d(?=\d{4})/g, "•") : null, masa: admin.firestore.FieldValue.serverTimestamp(), oleh: by });
    }
    rows.push(row);
  }
  const fresh = rows.filter(r => !r.skip);
  if (canSend && cfg.digest && cfg.ownerPhone && fresh.length) {
    try { await fonnteSend(token, cfg.ownerPhone, L.ownerDigest(fresh)); } catch (e) { logger.warn("digest", e); }
  }
  await db.doc("ownerStats/reminderRun").set({ masa: admin.firestore.FieldValue.serverTimestamp(), oleh: by, dryRun, bil: fresh.length, dihantar: fresh.filter(r => r.sent).length, baris: rows.map(({ key, ...r }) => r) });
  return rows;
}

exports.dailyReminders = onSchedule({ schedule: "0 9 * * *", timeZone: "Asia/Kuala_Lumpur", secrets: [FONNTE_TOKEN], timeoutSeconds: 300 }, async () => {
  const rows = await runReminders({ by: "jadual" });
  logger.info("dailyReminders", { bil: rows.length, dihantar: rows.filter(r => r.sent).length });
});

exports.ownerRunReminders = onCall({ secrets: [FONNTE_TOKEN], timeoutSeconds: 300 }, async (req) => {
  const uid = await assertOwner(req);
  const rows = await runReminders({ dryRun: !!req.data?.dryRun, by: req.auth.token.email || uid });
  return { rows: rows.map(({ key, ...r }) => r) };
});
