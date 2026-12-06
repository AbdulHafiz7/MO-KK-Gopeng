// Ujian Fasa 5 (saas/app.html): had MO ikut pakej & kad pakej di halaman Langganan
import fs from "fs";
import { fb, store, ok, summary, reset, section } from "./harness.mjs";
const DIR = decodeURIComponent(new URL(".", import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1");
const APP = DIR + "../saas/app.html";
let auto = 0;
const join = segs => segs.join("/");
fb.doc = (base, ...segs) => { if (base && base.col) return { path: base.col + "/" + (segs[0] ?? "auto" + (++auto)) }; const p = join(segs); return { path: p.split("/").length % 2 ? p + "/auto" + (++auto) : p }; };
fb.collection = (base, ...segs) => ({ col: join(segs) });
fb.getDocs = async q => { const depth = q.col.split("/").length + 1; const d = Object.keys(store).filter(p => p.startsWith(q.col + "/") && p.split("/").length === depth).map(p => ({ id: p.split("/").pop(), exists: () => true, data: () => JSON.parse(JSON.stringify(store[p])), ref: { path: p } })); return { docs: d, size: d.length, empty: !d.length, forEach: f => d.forEach(f) }; };
fb.getFirestore = () => ({ __db: true });
fb.addDoc = async (ref, data) => { const id = "rq" + (++auto); store[ref.col + "/" + id] = JSON.parse(JSON.stringify(data)); return { id }; };
fb.updateDoc = async (ref, data) => { store[ref.path] = { ...(store[ref.path] || {}), ...data }; };
const created = [];
Object.assign(fb, { initializeApp: () => ({}), getAuth: () => ({}), signOut: async () => {}, deleteApp: async () => {},
  createUserWithEmailAndPassword: async (a, e) => { created.push(e); return { user: { uid: "u_" + e.split("@")[0], delete: async () => {} } }; } });
globalThis.__toasts = [];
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
  src += `\n;globalThis.__T={state,loadCore,renderPage,bindPageEvents,parseImportRows,moActive,moRoom,moMax,moLimitCheck,lgPlanCard,createMOAccount,loadLangganan,renderLangganan,renewModal,upgradeModal};`;
  const out = DIR + "app_saas_test.mjs"; fs.writeFileSync(out, src);
  await import("file:///" + out + "?v=" + Date.now() + Math.random());
  return globalThis.__T;
}
globalThis.__fbFresh = () => ({ ...fb });
globalThis.__confirm = async () => true;
const future = { seconds: Math.floor(Date.now() / 1000) + 40 * 86400, nanoseconds: 0 };
const cid = "kk-alpha";
reset();
store["clinics/" + cid] = { nama: "Klinik Kesihatan Alpha", singkatan: "KK Alpha", status: "aktif", tamat: future, pakej: "p1", maxMO: 3 };
store[`clinics/${cid}/users/adm`] = { nama: "Admin X", role: "admin", aktif: true, emel: "adm@x.my" };
store[`clinics/${cid}/users/m1`] = { nama: "Dr Satu", role: "mo", aktif: true, emel: "m1@x.my", urutan: 1 };
store[`clinics/${cid}/users/m2`] = { nama: "Dr Dua", role: "mo", aktif: true, emel: "m2@x.my", urutan: 2 };
store[`clinics/${cid}/users/m9`] = { nama: "Dr Bersara", role: "mo", aktif: false, emel: "m9@x.my", urutan: 9 };
const T = await load("?k=" + cid); const S = T.state;
S.user = { uid: "adm", email: "adm@x.my" }; S.role = "admin"; S.profile = { ...store[`clinics/${cid}/users/adm`], uid: "adm" }; await T.loadCore();

section("Kiraan had MO");
ok(T.moMax() === 3, "maxMO dibaca daripada dokumen klinik", String(T.moMax()));
ok(T.moActive() === 2, "MO aktif = 2 (admin & MO tidak aktif tidak dikira)", String(T.moActive()));
ok(T.moRoom() === 1, "baki ruang = 1");
let thrown = null; try { T.moLimitCheck(2); } catch (e) { thrown = e; }
ok(thrown && /Had pakej dicapai: 2\/3/.test(thrown.message), "tambah 2 → ditolak dengan mesej jelas", thrown?.message);
thrown = null; try { T.moLimitCheck(1); } catch (e) { thrown = e; }
ok(!thrown, "tambah 1 → dibenarkan");

section("Import MO melebihi had");
document.body.innerHTML += '<div id="modalRoot"></div>';
S.route = "hr"; T.renderPage(); T.bindPageEvents();
document.getElementById("importMO").onclick();
const $ = s => document.querySelector(s);
$("#importText").value = "Dr A\ta@y.my\nDr B\tb@y.my"; $("#importText").oninput();
__toasts.length = 0; created.length = 0;
await document.getElementById("runImport").onclick();
ok(created.length === 0, "tiada akaun dicipta apabila import melebihi baki", created.join());
ok(__toasts.some(t => t.type === "error" && /hanya 1 lagi MO/.test(t.msg)), "toast: hanya 1 lagi MO boleh ditambah", JSON.stringify(__toasts));
$("#importText").value = "Dr A\ta@y.my"; $("#importText").oninput();
await document.getElementById("runImport").onclick();
ok(created.length === 1 && created[0] === "a@y.my", "import 1 MO (dalam had) berjaya", created.join());
ok(T.moActive() === 3 && T.moRoom() === 0, "akaun baharu dikira serta-merta (3/3)", T.moActive() + "/" + T.moMax());
thrown = null; try { T.moLimitCheck(1); } catch (e) { thrown = e; }
ok(!!thrown, "selepas penuh, tambah MO seorang lagi ditolak");

section("Kad pakej (halaman Langganan)");
const cfg = { pakej: [{ id: "p1", nama: "Pakej 1", maxMO: 10, harga: { 1: 33, 3: 89, 6: 165 } }, { id: "p2", nama: "Pakej 2", maxMO: 20, harga: { 1: 49, 3: 129, 6: 245 } }] };
const card = T.lgPlanCard(cfg);
ok(/Pakej semasa/.test(card) && /Pakej 1/.test(card) && /3 \/ 3/.test(card), "pakej semasa & penggunaan 3/3 dipaparkan");
ok(/Had pakej dicapai/.test(card), "amaran had dicapai dipaparkan");
ok(/RM\s?89/.test(card.replace(/&nbsp;| /g, " ")) && /Semasa/.test(card), "jadual harga & tanda Semasa");
ok(/3.30/.test(card), "kos se-MO (RM3.30) dipaparkan");

section("Fasa 6: pembaharuan oleh admin klinik");
store["publicConfig/plans"] = { pakej: [{ id: "p1", nama: "Pakej 1", maxMO: 10, harga: { 1: 33, 3: 89, 6: 165 } }, { id: "p2", nama: "Pakej 2", maxMO: 20, harga: { 1: 49, 3: 129, 6: 245 } }, { id: "p3", nama: "Pakej 3", maxMO: 30, harga: { 1: 65, 3: 175, 6: 325 } }], hariPercubaan: 5 };
document.getElementById("pageContent").innerHTML = T.renderLangganan(); await T.loadLangganan();
ok(document.getElementById("lgRenew"), "butang Perbaharui / tukar pakej ada");
ok(Array.isArray(S.lgPlans?.pakej) && S.lgPlans.pakej.length === 3, "senarai pakej dimuatkan");
ok(typeof T.renewModal === "function" && typeof T.upgradeModal === "function", "fungsi pembaharuan & naik taraf tersedia (UI diuji dalam pelayar)");
process.exit(summary() ? 1 : 0);
