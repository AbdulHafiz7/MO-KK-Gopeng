// Ujian versi multi-klinik (saas/app.html): laluan penyewa, jenama, kunci langganan
import fs from "fs";
import { fb, store, ok, summary, reset, section } from "./harness.mjs";
const DIR = decodeURIComponent(new URL(".", import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1");
const APP = DIR + "../saas/app.html";

// Mock Firestore: sokong laluan bersarang (clinics/x/col/id)
let auto = 0;
const join = segs => segs.join("/");
fb.doc = (base, ...segs) => { if (base && base.col) return { path: base.col + "/" + (segs[0] ?? "auto" + (++auto)) }; const p = join(segs); return { path: p.split("/").length % 2 ? p + "/auto" + (++auto) : p }; };
fb.collection = (base, ...segs) => ({ col: join(segs) });
const _getDocs = fb.getDocs;
fb.getDocs = async q => { const depth = q.col.split("/").length + 1; const docs = Object.keys(store).filter(p => p.startsWith(q.col + "/") && p.split("/").length === depth).map(p => ({ id: p.split("/").pop(), exists: () => true, data: () => JSON.parse(JSON.stringify(store[p])), ref: { path: p } })); let d = docs; for (const c of q.cons || []) if (c.f) d = d.filter(x => { const v = x.data()[c.f]; return c.op === "==" ? v === c.v : c.op === "in" ? c.v.includes(v) : true }); return { docs: d, size: d.length, empty: !d.length, forEach: f => d.forEach(f) }; };
fb.addDoc = async (ref, data) => { const id = "auto" + (++auto); store[ref.col + "/" + id] = JSON.parse(JSON.stringify(data)); return { id }; };
fb.getFirestore = () => ({ __db: true });
fb.createUserWithEmailAndPassword = async () => ({ user: { uid: "newuid" + (++auto) } });

async function load(search) {
  globalThis.location = { hash: "", origin: "https://contoh.github.io", pathname: "/saas/app.html", search };
  globalThis.history = { replaceState() {} };
  const html = fs.readFileSync(APP, "utf8");
  const a = html.indexOf('<script type="module">') + 22, b = html.indexOf("</script>", a);
  let src = html.slice(a, b);
  const R = (x, y) => { if (!src.includes(x)) throw new Error("tiada: " + x.slice(0, 60)); src = src.replace(x, y); };
  R(`import(SDK+"firebase-app.js"), import(SDK+"firebase-auth.js"), import(SDK+"firebase-firestore.js")`, `globalThis.__fbFresh(),{},{}`);
  R("function confirmDialog(", "const confirmDialog=(...a)=>globalThis.__confirm(...a);function _confirmDialog(");
  R("function toast(msg,type=\"\"){", "function toast(msg,type=\"\"){globalThis.__toasts.push({msg,type});return;");
  src += `\n;globalThis.__T={state,get CID(){return CID},get CLOCK(){return CLOCK},CL,appLink,loadCore,saveDoc:typeof saveDoc!=="undefined"?saveDoc:null,syncLoginDirectory,addRecord:typeof addRecord!=="undefined"?addRecord:null,fb,get db(){return db},renderLangganan,loadLangganan,DOCX,route};`;
  const out = DIR + "app_saas_test.mjs"; fs.writeFileSync(out, src);
  await import("file:///" + out + "?v=" + Date.now() + Math.random());
  return globalThis.__T;
}
globalThis.__fbFresh = () => ({ ...fb });
const future = { seconds: Math.floor(Date.now() / 1000) + 40 * 86400, nanoseconds: 0 };
const past = d => ({ seconds: Math.floor(Date.now() / 1000) - d * 86400, nanoseconds: 0 });
function seed(cid, clinic) {
  reset(); if (clinic) store["clinics/" + cid] = clinic;
  store[`clinics/${cid}/users/adm`] = { nama: "Admin X", role: "admin", aktif: true, emel: "adm@x.my" };
  store[`clinics/${cid}/users/m1`] = { nama: "Dr Satu", role: "mo", aktif: true, emel: "m1@x.my", urutan: 1 };
  store["users/lama"] = { nama: "Data root lama", role: "mo", aktif: true, emel: "lama@x.my" };
}
const asAdmin = async (T, cid) => { const S = T.state; S.user = { uid: "adm", email: "adm@x.my" }; S.role = "admin"; S.profile = { ...store[`clinics/${cid}/users/adm`], uid: "adm" }; await T.loadCore(); };

section("Fail");
const html = fs.readFileSync(APP, "utf8");
ok(!/Gopeng/i.test(html.replace(/kk-gopeng---jadual-mo/g, "")), "tiada jenama 'Gopeng' dalam app.html");
ok(/data-cl="nama"/.test(html) && /\[data-route="bantuan"\]\{display:none/.test(html), "jenama dinamik & Panduan Firebase disembunyikan");

section("Klinik aktif (?k=kk-alpha)");
seed("kk-alpha", { nama: "Klinik Kesihatan Alpha", singkatan: "KK Alpha", status: "aktif", tamat: future, tangguhHari: 7 });
let T = await load("?k=kk-alpha");
ok(T.CID === "kk-alpha" && T.CLOCK === null, "CID dikesan, tiada kunci", `CID=${T.CID} CLOCK=${T.CLOCK}`);
ok(T.CL.nama === "Klinik Kesihatan Alpha" && T.CL.sup === "KK ALPHA", "jenama daripada dokumen klinik");
ok(T.appLink().endsWith("/saas/app.html?k=kk-alpha"), "appLink termasuk ?k=", T.appLink());
await asAdmin(T, "kk-alpha");
ok(T.state.mos.length === 1 && T.state.mos[0].nama === "Dr Satu", "loadCore membaca users klinik sahaja (bukan root)", JSON.stringify(T.state.mos.map(m => m.nama)));
await T.syncLoginDirectory();
ok(store["clinics/kk-alpha/loginDirectory/m1"] && !store["loginDirectory/m1"], "loginDirectory ditulis di bawah clinics/kk-alpha");
await T.fb.setDoc(T.fb.doc(T.db, "holidays", "2027-01-01"), { nama: "x" });
ok(!!store["clinics/kk-alpha/holidays/2027-01-01"], "setDoc biasa → clinics/kk-alpha/holidays");
const before = Object.keys(store).filter(k => !k.startsWith("clinics/") && k !== "users/lama");
ok(before.length === 0, "tiada data ditulis ke root", before.join(","));

section("Klinik lain terasing (?k=kk-beta)");
seed("kk-beta", { nama: "Klinik Beta", singkatan: "KK Beta", status: "percubaan", tamat: future });
store["clinics/kk-alpha/users/zz"] = { nama: "Orang Alpha", role: "mo", aktif: true, emel: "zz@x.my" };
T = await load("?k=kk-beta"); await asAdmin(T, "kk-beta");
ok(!T.state.mos.some(m => m.nama === "Orang Alpha"), "MO klinik Alpha tidak kelihatan di Beta");

section("Tempoh tangguh");
seed("kk-g", { nama: "Klinik G", status: "aktif", tamat: past(3), tangguhHari: 7 });
T = await load("?k=kk-g");
ok(T.CLOCK === "tangguh", "tamat 3 hari lalu, tangguh 7 → 'tangguh'", T.CLOCK);
let err = null; try { await T.fb.setDoc(T.fb.doc(T.db, "holidays", "a"), { a: 1 }); } catch (e) { err = e; }
ok(!err && store["clinics/kk-g/holidays/a"], "masih boleh menulis semasa tangguh");

section("Tamat (mod baca sahaja)");
seed("kk-t", { nama: "Klinik T", status: "aktif", tamat: past(10), tangguhHari: 7 });
T = await load("?k=kk-t");
ok(T.CLOCK === "tamat", "tamat 10 hari lalu → 'tamat'", T.CLOCK);
for (const [n, f] of [["setDoc", () => T.fb.setDoc(T.fb.doc(T.db, "holidays", "b"), {})], ["updateDoc", () => T.fb.updateDoc(T.fb.doc(T.db, "users", "m1"), { a: 1 })], ["addDoc", () => T.fb.addDoc(T.fb.collection(T.db, "leaves"), {})], ["writeBatch.commit", () => { const b = T.fb.writeBatch(T.db); b.set(T.fb.doc(T.db, "x", "y"), {}); return b.commit(); }], ["createUser", () => T.fb.createUserWithEmailAndPassword({}, "a@b.c", "123")]]) {
  let e = null; try { await f(); } catch (x) { e = x; } ok(e && /Langganan klinik telah tamat/.test(e.message), n + " ditolak dengan mesej langganan tamat");
}
ok(!store["clinics/kk-t/holidays/b"], "tiada data ditulis");
await asAdmin(T, "kk-t"); ok(T.state.mos.length === 1, "masih boleh membaca data (baca sahaja)");

section("Digantung / tiada / pautan tanpa kod");
seed("kk-s", { nama: "S", status: "digantung", tamat: future }); T = await load("?k=kk-s"); ok(T.CLOCK === "digantung", "status digantung → 'digantung'");
seed("kk-x", null); T = await load("?k=kk-x"); ok(T.CLOCK === "tiada", "klinik tidak wujud → 'tiada'");
seed("kk-x", null); globalThis.localStorage.setItem("jmo-clinic", ""); T = await load(""); ok(T.CID === null && T.CLOCK === "tiada", "tiada ?k= dan tiada simpanan → 'tiada'");
seed("kk-x", null); T = await load("?k=../../users"); ok(T.CID === null, "kod tidak sah (laluan) ditolak");
globalThis.localStorage.setItem("jmo-clinic", "kk-alpha"); seed("kk-alpha", { nama: "A", status: "aktif", tamat: future }); T = await load(""); ok(T.CID === "kk-alpha", "kod klinik diingati daripada lawatan lepas");


section("Fasa 3: notis bayaran semasa tamat");
seed("kk-t3", { nama: "Klinik T3", status: "aktif", tamat: past(10), tangguhHari: 7 });
T = await load("?k=kk-t3");
let e3 = null; try { await T.fb.addDoc(T.fb.collection(T.db, "paymentNotices"), { jumlah: 150, status: "menunggu" }); } catch (x) { e3 = x; }
ok(!e3 && Object.keys(store).some(k => k.startsWith("clinics/kk-t3/paymentNotices/")), "mod baca sahaja: notis bayaran MASIH boleh dihantar", e3?.message);
e3 = null; try { await T.fb.addDoc(T.fb.collection(T.db, "leaves"), {}); } catch (x) { e3 = x; } ok(!!e3, "mod baca sahaja: koleksi lain masih ditolak");

section("Fasa 3: halaman Langganan");
seed("kk-l", { nama: "Klinik L", singkatan: "KK L", status: "aktif", tamat: future, tangguhHari: 7 });
store["publicConfig/payment"] = { syarikat: "Syarikat Contoh", bank: "Maybank", noAkaun: "5123", namaAkaun: "Syarikat Contoh", duitnowId: "0123456789" };
store["clinics/kk-l/invoices/i1"] = { jenis: "invois", no: "INV-2026-0001", status: "belum_bayar", jumlah: 150, dikeluarkan: { seconds: 1764900000 }, tempohMula: { seconds: 1764900000 }, tempohTamat: { seconds: 1767500000 }, item: [{ perihal: "Langganan", kuantiti: 1, harga: 150 }], penjual: { syarikat: "Syarikat Contoh" }, pembeli: { nama: "Klinik L" } };
store["clinics/kk-l/invoices/r1"] = { jenis: "resit", no: "RES-2026-0001", status: "dibayar", jumlah: 150, dikeluarkan: { seconds: 1764000000 } };
T = await load("?k=kk-l"); await asAdmin(T, "kk-l");
const lh = T.renderLangganan();
ok(/Langganan/.test(lh) && /Aktif/.test(lh) && /id="lgPaid"/.test(lh), "halaman Langganan: status & butang Saya telah bayar");
await T.loadLangganan(); const box = document.querySelector("#langBox").innerHTML;
ok(/INV-2026-0001/.test(box) && /RES-2026-0001/.test(box) && /Belum bayar/.test(box), "senarai invois & resit klinik dipaparkan");
ok(/Maybank/.test(box) && /5123/.test(box) && /0123456789/.test(box), "cara pembayaran daripada publicConfig/payment");
ok(/1 invois belum dibayar/.test(box), "amaran invois belum dibayar");
T.state.role = "mo"; T.route("langganan"); ok(T.state.route === "dashboard", "MO biasa tidak boleh buka halaman Langganan");
const dh = T.DOCX.html(store["clinics/kk-l/invoices/i1"]);
ok(/INVOIS/.test(dh) && /INV-2026-0001/.test(dh) && /RM 150.00/.test(dh) && /Klinik L/.test(dh) && !/<script/i.test(dh), "dokumen invois boleh cetak dijana");
ok(/RESIT/.test(T.DOCX.html({ ...store["clinics/kk-l/invoices/r1"], kaedah: "DuitNow", rujukan: "X1" })), "dokumen resit dijana");
ok(!/<img src="javascript/.test(T.DOCX.html({ jenis: "invois", no: "<b>x</b>", penjual: { syarikat: "<script>alert(1)</script>" }, pembeli: { nama: "\"><img>" } })) && /&lt;script&gt;/.test(T.DOCX.html({ jenis: "invois", no: "n", penjual: { syarikat: "<script>" }, pembeli: {} })), "teks dalam dokumen di-escape");

process.exit(summary() ? 1 : 0);
