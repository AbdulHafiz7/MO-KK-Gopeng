import { loadApp, fb, store, ok, section, summary, reset } from "./harness.mjs";
const T = await loadApp(); const S = T.state;
const C = (c, extra = {}) => ({ codes: [c], locked: false, lockSource: "system", note: "", ...extra });
const MOS = ["Dr. Aina binti Ali", "Dr. Badrul bin Hassan", "Dr. Chong Wei Ming", "Dr. Devi a/p Raman", "Dr. Elisa binti Omar", "Dr. Farid bin Zain"];
async function seed({ month = "2026-12", status = "draf", role = "admin", uid = "admin" } = {}) {
  reset();
  store["users/admin"] = { nama: "Admin KK", role: "admin", aktif: true, emel: "admin@x" };
  MOS.forEach((n, i) => { store["users/m" + i] = { uid: "m" + i, nama: n, role: "mo", aktif: true, urutan: i + 1, telefon: "6012345678" + i, emel: `m${i}@x` }; store["userPrivate/m" + i] = { bakiCuti: { CRK: 10, CTR: 5 } } });
  store["userPrivate/admin"] = {};
  [["OPD", "Rawatan Pesakit Luar", "OPD", "#2563EB", 3], ["FEV", "Klinik Fever", "FEVER", "#DC2626", 1], ["KIA", "Kesihatan Ibu & Anak", "KIA", "#DB2777", 2], ["MTG", "Mesyuarat", "LAIN", "#7C3AED", null], ["CUTI", "Cuti", "CUTI", "#FDE68A", null], ["OFF", "Off", "OFF", "#E5E7EB", null]]
    .forEach(([kod, nama, kategori, warna, minStaff]) => store["dutyTypes/" + kod] = { kod, nama, kategori, warna, warnaTeks: "#fff", minStaff, aktif: true });
  store["holidays/h1"] = { tarikh: "2026-12-25", nama: "Hari Krismas" };
  store["settings/rotation"] = {};
  S.user = { uid, email: uid + "@x" }; S.role = role; S.profile = { ...store["users/" + uid], uid }; S.month = month;
  await T.loadCore();
  const [y, m] = month.split("-").map(Number);
  const r = T.generateSchedule({ year: y, month: m, mos: S.mos, dutyTypes: S.dutyTypes, holidays: S.holidays });
  store["schedules/" + month] = { status, days: r.days, rotationEnd: r.endPointers };
  await T.loadSchedule(month);
  return r;
}
const cell = (mk, d, u) => store["schedules/" + mk].days[String(d)][u];
const whoHas = (mk, d, ss, code) => Object.entries(store["schedules/" + mk].days[String(d)]).filter(([u, a]) => (a[ss]?.codes || []).includes(code)).map(([u]) => u);
const swallow = async f => { try { await f(); return null } catch (e) { return e } };

/* ================= 3. Batal cuti lulus ================= */
section("3. Batal cuti yang telah diluluskan (revokeLeave)");
{
  await seed();
  const d = 8, fevUid = whoHas("2026-12", d, "am", "FEV")[0];
  store["leaves/L1"] = { uid: fevUid, namaMO: T.nameOf(fevUid), jenis: "CRK", mula: "2026-12-08", tamat: "2026-12-09", sesi: "penuh", jumlahHari: 2, hariDitolak: 0, status: "menunggu" };
  await T.loadCore();
  await T.decideLeave("L1", "approve");
  ok(store["leaves/L1"].status === "lulus" && store["userPrivate/" + fevUid].bakiCuti.CRK === 8, "lulus: status lulus & baki 10→8", "baki=" + store["userPrivate/" + fevUid].bakiCuti.CRK);
  ok(cell("2026-12", 8, fevUid).am.codes[0] === "CUTI", "lulus: petak 8 Dis jadi CUTI");
  const rep = whoHas("2026-12", 8, "am", "FEV").filter(u => u !== fevUid);
  ok(rep.length === 1, "lulus: FEV 8 Dis diisi pengganti", rep.join());
  await T.loadCore();
  T.__promptAns = undefined; globalThis.__promptAns = null;
  await T.decideLeave("L1", "revoke");
  ok(store["leaves/L1"].status === "lulus", "batal tanpa sebab (dialog dibatal) → tiada perubahan");
  globalThis.__promptAns = "MO hadir semula";
  await T.decideLeave("L1", "revoke");
  ok(store["leaves/L1"].status === "dibatal", "batal: status → dibatal");
  ok(store["userPrivate/" + fevUid].bakiCuti.CRK === 10, "batal: baki dipulangkan 8→10", "baki=" + store["userPrivate/" + fevUid].bakiCuti.CRK);
  ok(store["leaves/L1"].hariDitolak === 0 && /MO hadir semula/.test(store["leaves/L1"].catatanAdmin), "batal: hariDitolak=0, sebab dicatat");
  ok(cell("2026-12", 8, fevUid).am.codes[0] === "OPD" && cell("2026-12", 9, fevUid).pm.codes[0] === "OPD", "batal: CUTI 8–9 Dis → OPD");
  ok(store["leaveSlots/L1"]?.status === "dibatal", "batal: leaveSlots → dibatal");
  ok(Object.values(store).some(v => v?.tindakan === "Batal cuti diluluskan"), "batal: Rekod Aktiviti dicatat");
  await T.loadCore(); const e = await swallow(() => T.revokeLeave(S.leaves.find(l => l.id === "L1")));
  ok(e && /bukan berstatus lulus/.test(e.message), "batal dua kali ditolak", e?.message);
  const html = T.leaveRows([{ ...store["leaves/L1"], id: "L1", status: "lulus" }]);
  ok(html.includes('data-leave-action="revoke"'), "butang 'Batal cuti' muncul untuk admin bagi cuti lulus");
  S.role = "mo"; ok(!T.leaveRows([{ ...store["leaves/L1"], id: "L1", status: "lulus" }]).includes("revoke"), "butang tiada untuk MO"); S.role = "admin";
}

/* ================= 4. Aliran lain ================= */
section("4a. Tukar sesi");
{
  await seed({ status: "diterbitkan" });
  const d = 10, a0 = cell("2026-12", d, "m0").pm.codes, a1 = cell("2026-12", d, "m1").pm.codes;
  store["swaps/S1"] = { dariUid: "m0", kepadaUid: "m1", tarikh: "2026-12-10", sesi: "pm", kodAsal: a0, kodPertukaran: a1, status: "menunggu_rakan" };
  S.user = { uid: "m1" }; S.role = "mo"; S.profile = { ...store["users/m1"], uid: "m1" }; await T.loadCore();
  await T.decideSwap("S1", "accept");
  ok(store["swaps/S1"].status === "menunggu_admin", "rakan setuju → menunggu_admin");
  S.user = { uid: "admin" }; S.role = "admin"; S.profile = { ...store["users/admin"], uid: "admin" }; await T.loadCore();
  await T.decideSwap("S1", "approve");
  ok(store["swaps/S1"].status === "diluluskan", "admin lulus → diluluskan");
  ok(JSON.stringify(cell("2026-12", d, "m0").pm.codes) === JSON.stringify(a1) && JSON.stringify(cell("2026-12", d, "m1").pm.codes) === JSON.stringify(a0), "kod petang m0↔m1 bertukar", `m0 ${a0}→${cell("2026-12", d, "m0").pm.codes}, m1 ${a1}→${cell("2026-12", d, "m1").pm.codes}`);
  ok(cell("2026-12", d, "m0").pm.locked && cell("2026-12", d, "m0").pm.lockSource === "swap", "sel tukar dikunci (lockSource swap)");
  ok(JSON.stringify(cell("2026-12", d, "m0").am) !== undefined && cell("2026-12", d, "m0").am.lockSource !== "swap", "sesi pagi tidak terjejas");
  ok(Object.keys(store).filter(k => k.startsWith("waOutbox/")).length >= 2, "WA swap_lulus dihantar ke kedua-dua MO");
  store["swaps/S2"] = { dariUid: "m2", kepadaUid: "m3", tarikh: "2027-03-10", sesi: "am", status: "menunggu_admin" }; await T.loadCore();
  await T.decideSwap("S2", "approve");
  ok(store["swaps/S2"].status === "menunggu_admin" && __toasts.some(t => /belum wujud/.test(t.msg)), "tukar sesi bulan tiada jadual → ralat, status tidak berubah", __toasts.at(-1)?.msg);
}

section("4b. Edit sel (writeCells) & cadangan pengganti");
{
  await seed();
  const d = 14, u = whoHas("2026-12", d, "am", "KIA")[0];
  await T.writeCells("2026-12", d, { [u]: { am: C("MTG", { locked: true, lockSource: "manual" }), pm: C("MTG", { locked: true, lockSource: "manual" }) } }, [{ uid: u, nama: T.nameOf(u), jenis: "edit", dari: "KIA / KIA", ke: "MTG / MTG", sebab: "ujian" }]);
  ok(cell("2026-12", d, u).am.codes[0] === "MTG", "petak dikemas kini → MTG");
  ok(Object.keys(store["schedules/2026-12"].days[String(d)]).length === 6, "MO lain pada hari sama tidak terjejas (6 MO)");
  ok((store["schedules/2026-12"].perubahan || []).length === 1 && store["schedules/2026-12"].perubahan[0].tarikh === "2026-12-14", "rekod perubahan ditambah (tarikh 2026-12-14)");
  ok(cell("2026-12", 15, u) && cell("2026-12", 15, u).am.codes[0] !== "MTG", "hari lain tidak terjejas");
  await T.loadSchedule("2026-12");
  const e = await swallow(() => T.replacementModal(d, u, "KIA", ["am", "pm"]));
  const modal = document.querySelector("#modalRoot").innerHTML;
  ok(!e && /KIA/.test(modal), "modal cadangan pengganti dipaparkan", e?.message);
  ok(!/undefined|NaN/.test(modal), "modal pengganti tiada 'undefined'/'NaN'");
  ok(T.monthCount("m0", "FEV") >= 0, "monthCount berfungsi", String(T.monthCount("m0", "FEV")));
}

section("4c. Salin bulan lepas, terbit, tarik balik");
{
  await seed({ month: "2026-11" });
  store["schedules/2026-11"].days["3"]["m2"] = { am: C("MTG", { locked: true, lockSource: "manual" }), pm: C("OPD") }; // Selasa pertama Nov
  store["schedules/2026-11"].days["5"]["m3"] = { am: C("CUTI", { locked: true, lockSource: "leave" }), pm: C("CUTI", { locked: true, lockSource: "leave" }) };
  const nov = store["schedules/2026-11"];
  await seed({ month: "2026-12" }); store["schedules/2026-11"] = nov; delete store["schedules/2026-12"]; await T.loadSchedule("2026-12");
  document.querySelector("#pageContent").innerHTML = T.renderSchedule ? "" : ""; S.route = "jadual";
  T.renderPage(); T.bindPageEvents();
  const btn = document.getElementById("copyPrev");
  ok(typeof btn.onclick === "function", "butang Salin Bulan Lepas terikat");
  await btn.onclick();
  const dec = store["schedules/2026-12"];
  ok(dec && dec.days?.["1"]?.m2?.am?.codes?.[0] === "MTG", "MTG Selasa pertama Nov (3hb) → Selasa pertama Dis (1hb)", JSON.stringify(dec?.days?.["1"]?.m2?.am));
  ok(!Object.values(dec?.days || {}).some(dd => Object.values(dd).some(a => a.am?.lockSource === "leave")), "CUTI tidak disalin");
  await T.loadSchedule("2026-12");
  await T.publishSchedule();
  ok(store["schedules/2026-12"].status === "diterbitkan", "terbit → diterbitkan");
  ok(Object.values(store).some(v => v?.jenis === "terbit"), "WA 'terbit' masuk barisan");
  await T.loadSchedule("2026-12"); T.renderPage(); T.bindPageEvents();
  await document.getElementById("copyPrev").onclick();
  ok(__toasts.some(t => /Tarik balik penerbitan dahulu/.test(t.msg)), "salin disekat bila diterbitkan");
  await T.generateMonth(false);
  ok(__toasts.some(t => /Tarik balik penerbitan sebelum menjana/.test(t.msg)), "jana disekat bila diterbitkan");
  await document.getElementById("unpublishBtn").onclick();
  ok(store["schedules/2026-12"].status === "draf", "tarik balik → draf");
}

section("4d. Sandaran & pemulihan");
{
  await seed();
  const before = JSON.stringify(store["schedules/2026-12"].days);
  const id = await T.backupSchedule("2026-12", "Ujian");
  ok(!!id && store["scheduleBackups/" + id]?.bulan === "2026-12", "sandaran dicipta");
  store["schedules/2026-12"].days["1"].m0.am = C("MTG");
  await T.loadBackups();
  ok((S.backups || []).length === 1, "senarai sandaran dimuat", String(S.backups?.length));
  const bk = S.backups[0]; bk.masa = { toDate: () => new Date() };
  await T.restoreBackup(bk.id);
  ok(JSON.stringify(store["schedules/2026-12"].days) === before, "pulih → jadual sama seperti sandaran");
  ok(Object.keys(store).filter(k => k.startsWith("scheduleBackups/")).length === 2, "jadual semasa disandar dahulu sebelum pulih");
  ok(T.reviveTS({ a: { seconds: 5, nanoseconds: 0 } }).a instanceof fb.Timestamp, "reviveTS memulihkan Timestamp");
}

section("4e. Eksport CSV");
{
  await seed(); globalThis.__blob = null;
  T.exportCSV();
  const raw = globalThis.__blob ? new Uint8Array(await globalThis.__blob.arrayBuffer()) : new Uint8Array();const txt = new TextDecoder("utf-8",{ignoreBOM:true}).decode(raw);
  const lines = txt.split("\r\n");
  ok(txt.startsWith("﻿"), "ada BOM UTF-8 (Excel baca aksara Melayu)");
  ok(lines.length === 7, "1 baris tajuk + 6 MO", String(lines.length));
  ok(lines[0].split(",").length === 32, "31 lajur hari + nama", String(lines[0].split(",").length));
  ok(lines[1].includes("Dr. Aina binti Ali"), "nama MO betul");
  store["users/m0"].nama = "=HYPERLINK(\"x\")"; await T.loadCore(); T.exportCSV();
  const t2 = await globalThis.__blob.text();
  ok(t2.includes("\"'=HYPERLINK"), "suntikan formula Excel dineutralkan");
}

section("4f. WhatsApp & nombor telefon");
{
  await seed();
  const P = T.normalizePhone;
  const cases = [["012-345 6789", true], ["+60 12-345 6789", true], ["0123456789", true], ["011-2345 6789", true], ["05-123 4567", true], ["012345", false], ["abc", false], ["012-3456789 / 019-1234567", false], ["", true]];
  for (const [v, exp] of cases) { const r = P(v); ok(!!r.ok === exp, `normalizePhone("${v}") ${exp ? "sah" : "ditolak"}`, JSON.stringify(r)) }
  const r = P("012-345 6789"); ok(r.digits === "60123456789" && r.intl === "+60123456789", "format standard 60…", JSON.stringify(r));
  const link = T.waLink("60123456789", "Salam Dr & rakan?");
  ok(/^https:\/\/wa\.me\/60123456789\?text=/.test(link) && link.includes(encodeURIComponent("&")), "pautan wa.me + teks dikodkan", link);
  ok(T.waUrl("", "x").startsWith("https://wa.me/?text="), "tiada telefon → pautan tanpa nombor");
  ok(T.fillTpl("Salam {nama}, {tiada}!", { nama: "Aina" }) === "Salam Aina, !", "fillTpl isi & kosongkan pembolehubah tidak wujud");
  await T.queueWA("pengganti", "m1", { tugas: "Klinik Fever (FEV)", sesi: "Petang", tarikh: "8 Dis 2026", rakan: "Dr. Aina" }, { ringkas: "x" });
  const wa = Object.entries(store).find(([k]) => k.startsWith("waOutbox/"))?.[1];
  ok(wa && wa.kepadaUid === "m1" && /Fever|FEV/.test(wa.mesej) && !/\{\w+\}/.test(wa.mesej), "queueWA: mesej lengkap tanpa {placeholder}", wa?.mesej?.slice(0, 120));
  for (const k of ["cuti_lulus", "cuti_tolak", "swap_lulus", "swap_tolak", "pengganti", "terbit"]) ok(T.waTpl(k) && T.waTpl(k).length > 10, `template '${k}' wujud`);
  S.role = "mo"; const n0 = Object.keys(store).length; await T.queueWA("terbit", null, {}); ok(Object.keys(store).length === n0, "MO tidak boleh queue WA"); S.role = "admin";
}

section("4g. Status sambungan & pengesahan borang MO");
{
  T.setConn("online"); ok(S.conn === "online" && /Online/.test(T.connBadgeHTML()), "lencana Online");
  T.noteSnapshot({ metadata: { fromCache: true } }); ok(S.conn === "reconnecting", "snapshot dari cache + talian ada → Menyambung semula");
  navigator.onLine = false; T.noteSnapshot({ metadata: { fromCache: true } }); ok(S.conn === "offline" && /Luar talian/.test(T.connBadgeHTML()), "tiada talian → Offline"); navigator.onLine = true;
  T.noteSnapshot({ metadata: { fromCache: false } }); ok(S.conn === "online" && S.lastSync instanceof Date, "data pelayan → Online + masa segerak");
  ok(T.authError({ code: "auth/invalid-credential" }).includes("tidak tepat"), "mesej ralat log masuk BM");
  ok(T.authError({ code: "auth/xyz", message: "zz" }).length > 0, "ralat tidak dikenali ada mesej");
}

/* ================= 5. Kes sempadan ================= */
section("5. Kes sempadan");
{
  await seed();
  const r1 = T.generateSchedule({ year: 2027, month: 1, mos: S.mos, dutyTypes: S.dutyTypes, holidays: [] });
  store["schedules/2027-01"] = { status: "draf", days: r1.days };
  store["leaves/LX"] = { uid: "m4", namaMO: T.nameOf("m4"), jenis: "CRK", mula: "2026-12-30", tamat: "2027-01-05", sesi: "penuh", jumlahHari: 5, hariDitolak: 0, status: "menunggu" };
  await T.loadCore(); await T.decideLeave("LX", "approve");
  ok(cell("2026-12", 30, "m4").am.codes[0] === "CUTI" && cell("2026-12", 31, "m4").pm.codes[0] === "CUTI", "cuti merentas bulan: 30–31 Dis CUTI");
  ok(cell("2027-01", 4, "m4").am.codes[0] === "CUTI" && cell("2027-01", 5, "m4").am.codes[0] === "CUTI", "cuti merentas bulan: 4–5 Jan CUTI");
  ok(!store["schedules/2027-01"].days["2"] && !store["schedules/2027-01"].days["3"] && cell("2027-01", 1, "m4").am.codes[0] === "CUTI", "hujung minggu 2–3 Jan dilangkau; 1 Jan (Jumaat) CUTI");
  ok(store["leaves/LX"].jumlahHari === T.businessDays("2026-12-30", "2027-01-05"), "jumlahHari = hari bekerja merentas bulan", String(store["leaves/LX"].jumlahHari));
  for (const mk of ["2026-12", "2027-01"]) for (const d of Object.keys(store["schedules/" + mk].days)) for (const ss of ["am", "pm"]) { const f = whoHas(mk, d, ss, "FEV").length; if (f < 1) { ok(false, `FEV kosong ${mk}-${d} ${ss}`); } }
  ok(true, "semua sesi Dis+Jan masih ada FEV selepas cuti merentas bulan");

  // cuti pada bulan yang tiada jadual lagi
  store["leaves/LY"] = { uid: "m5", namaMO: T.nameOf("m5"), jenis: "CTR", mula: "2027-02-02", tamat: "2027-02-02", sesi: "pagi", jumlahHari: .5, hariDitolak: 0, status: "menunggu" };
  await T.loadCore(); const e = await swallow(() => T.decideLeave("LY", "approve"));
  ok(!e && store["leaves/LY"].status === "lulus" && !store["schedules/2027-02"], "cuti bulan tanpa jadual: lulus tanpa ralat, tiada jadual dicipta");
  await T.loadCore();
  const feb = T.generateSchedule({ year: 2027, month: 2, mos: S.mos, dutyTypes: S.dutyTypes, holidays: [], approvedLeaves: S.leaves });
  ok(feb.days["2"].m5.am.codes[0] === "CUTI" && feb.days["2"].m5.pm.codes[0] !== "CUTI", "jana kemudian: cuti pagi diambil kira");

  // draf vs diterbitkan
  await seed({ status: "diterbitkan" });
  store["leaves/LZ"] = { uid: "m0", namaMO: T.nameOf("m0"), jenis: "CRK", mula: "2026-12-16", tamat: "2026-12-16", sesi: "penuh", jumlahHari: 1, hariDitolak: 0, status: "menunggu" };
  await T.loadCore(); await T.decideLeave("LZ", "approve");
  ok(cell("2026-12", 16, "m0").am.codes[0] === "CUTI" && store["schedules/2026-12"].status === "diterbitkan", "jadual diterbitkan: cuti dikemas kini, status kekal diterbitkan");

  // jana semula jadual yang ada sel pengganti
  await seed();
  const d = 9, u = whoHas("2026-12", d, "pm", "FEV")[0];
  store["leaves/LP"] = { uid: u, namaMO: T.nameOf(u), jenis: "CRK", mula: "2026-12-09", tamat: "2026-12-09", sesi: "petang", jumlahHari: .5, hariDitolak: 0, status: "menunggu" };
  await T.loadCore(); await T.decideLeave("LP", "approve");
  const repl = whoHas("2026-12", d, "pm", "FEV").filter(x => x !== u)[0];
  ok(!!repl && /Pengganti/.test(cell("2026-12", d, repl).pm.note), "pengganti ditetapkan semasa lulus");
  await T.loadCore(); await T.loadSchedule("2026-12");
  const regen = T.generateSchedule({ year: 2026, month: 12, mos: S.mos, dutyTypes: S.dutyTypes, holidays: S.holidays, approvedLeaves: S.leaves, existingDays: S.schedule.days });
  const pmF = Object.entries(regen.days[String(d)]).filter(([x, a]) => a.pm.codes.includes("FEV"));
  ok(pmF.length === 1 && pmF[0][0] !== u, "jana semula: FEV petang tetap 1 orang, bukan MO bercuti", pmF.map(x => x[0]).join());
  ok(regen.days[String(d)][u].pm.codes[0] === "CUTI", "jana semula: CUTI dikekalkan");
  ok(regen.warnings.length === 1 && regen.warnings[0].code === "OPD" && regen.warnings[0].actual === 2, "jana semula: hanya amaran OPD 2/3 (betul — 5 MO tinggal)");

  // minimum staf ditukar
  store["dutyTypes/KIA"].minStaff = 3; store["dutyTypes/OPD"].minStaff = 2; await T.loadCore();
  const r3 = T.generateSchedule({ year: 2026, month: 12, mos: S.mos, dutyTypes: S.dutyTypes, holidays: S.holidays });
  ok(Object.values(r3.days["1"]).filter(a => a.am.codes[0] === "KIA").length === 3, "KIA min=3 → 3 orang KIA");
  ok(r3.warnings.length === 0, "6 MO cukup untuk FEV1+KIA3+OPD2 → tiada amaran", String(r3.warnings.length));
  store["dutyTypes/KIA"].minStaff = 5; await T.loadCore();
  const r4 = T.generateSchedule({ year: 2026, month: 12, mos: S.mos, dutyTypes: S.dutyTypes, holidays: S.holidays });
  ok(r4.warnings.some(w => w.code === "OPD"), "KIA min=5 → amaran OPD tidak cukup", r4.warnings.slice(0, 1).map(w => w.code + " " + w.actual + "/" + w.minimum).join());
  store["dutyTypes/FEV"].aktif = false; await T.loadCore();
  const r5 = T.generateSchedule({ year: 2026, month: 12, mos: S.mos, dutyTypes: S.dutyTypes, holidays: S.holidays });
  ok(!Object.values(r5.days["1"]).some(a => a.am.codes[0] === "FEV"), "FEV dinyahaktif → tiada FEV dijana");
}

/* ================= 1. Render halaman ================= */
section("1. Render semua halaman (HTML)");
{
  const routes = { admin: ["dashboard", "jadual", "saya", "cuti", "swap", "hr", "tetapan", "audit", "profil", "bantuan", "makluman"], mo: ["dashboard", "jadual", "saya", "cuti", "swap", "profil"] };
  for (const role of ["admin", "mo"]) {
    await seed({ status: "diterbitkan", role, uid: role === "admin" ? "admin" : "m1" });
    store["leaves/R1"] = { uid: "m1", namaMO: T.nameOf("m1"), jenis: "CRK", mula: "2026-12-10", tamat: "2026-12-11", sesi: "penuh", jumlahHari: 2, status: "menunggu" };
    store["swaps/R2"] = { dariUid: "m1", kepadaUid: "m2", tarikh: "2026-12-10", sesi: "pm", kodAsal: ["OPD"], kodPertukaran: ["KIA"], status: "menunggu_rakan" };
    store["announcements/A1"] = { tajuk: "Ujian <b>", isi: "Isi & <script>", masa: null };
    await T.loadCore();
    for (const r of routes[role]) {
      S.route = r; let err = null, html = "";
      try { T.renderPage(); html = document.querySelector("#pageContent").innerHTML; try { T.bindPageEvents() } catch (e) { err = "bind: " + e.message } } catch (e) { err = e.message }
      const bad = (html.match(/undefined|NaN|\[object Object\]|Invalid Date/g) || []);
      ok(!err && html.length > 200 && !bad.length, `${role}/${r}`, err || (bad.length ? "mengandungi: " + [...new Set(bad)].join(",") + " @ " + html.slice(Math.max(0, html.search(/undefined|NaN|\[object Object\]|Invalid Date/) - 80), html.search(/undefined|NaN|\[object Object\]|Invalid Date/) + 30).replace(/\s+/g, " ") : (html.length <= 200 ? "HTML pendek: " + html.length : "")));
      if (r === "dashboard" || r === "cuti") ok(!html.includes("<script>") , `${role}/${r}: pengumuman di-escape`);
    }
    // route terhad
    if (role === "mo") { T.route("tetapan"); ok(S.route === "dashboard", "MO cuba buka Tetapan → dialih ke Dashboard") }
  }
  // tema
  S.theme = "dark"; T.setTheme(); ok(document.documentElement.dataset.theme === "dark", "tema gelap ditetapkan");
  T.setUI("modern"); ok(document.documentElement.dataset.ui === "modern", "UI Moden ditetapkan");
  T.setUI("xyz"); ok(document.documentElement.dataset.ui === undefined, "UI tidak sah → Asal");
}

process.exit(summary() ? 1 : 0);
