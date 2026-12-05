// Harness: muat seluruh modul aplikasi dalam Node dengan DOM + Firestore tiruan
import fs from "fs";
const DIR = decodeURIComponent(new URL(".", import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1");
export const errors = [];

/* ---------- DOM tiruan ---------- */
const els = new Map();
function mkEl(key) {
  const store = { innerHTML: "", textContent: "", value: "", dataset: {}, style: {}, children: [] };
  const classes = new Set();
  const el = new Proxy(store, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === "classList") return { add: (...c) => c.forEach(x => classes.add(x)), remove: (...c) => c.forEach(x => classes.delete(x)), toggle: (c, f) => { const on = f ?? !classes.has(c); on ? classes.add(c) : classes.delete(c); return on }, contains: c => classes.has(c) };
      if (p === "querySelector") return s => mkEl(key + " " + s);
      if (p === "querySelectorAll") return () => [];
      if (p === "closest") return () => null;
      if (p === "getAttribute") return a => t["attr_" + a] ?? null;
      if (p === "hasAttribute") return () => false;
      if (p === "matches") return () => false;
      if (p === "getBoundingClientRect") return () => ({ top: 0, left: 0, width: 0, height: 0 });
      if (p === "addEventListener") return (type, fn) => { (t.__l ??= {})[type] = fn };
      if (["removeEventListener", "append", "appendChild", "remove", "setAttribute", "focus", "click", "scrollIntoView", "select", "reset", "prepend", "insertAdjacentHTML", "scrollTo", "showModal", "close"].includes(p)) return () => {};
      if (p === "elements") return new Proxy({}, { get: (_, n) => mkEl(key + "#el-" + String(n)) });
      if (p === Symbol.iterator) return undefined;
      return undefined;
    },
    set(t, p, v) { t[p] = v; return true; }
  });
  return el;
}
const getEl = sel => { if (!els.has(sel)) els.set(sel, mkEl(sel)); return els.get(sel); };
const docEl = mkEl("html");
globalThis.document = {
  querySelector: s => getEl(s), querySelectorAll: () => [], getElementById: id => getEl("#" + id),
  createElement: t => mkEl("new-" + t), addEventListener() {}, removeEventListener() {},
  documentElement: docEl, body: mkEl("body"), activeElement: null, fullscreenElement: null, fonts: null
};
globalThis.window = globalThis;
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.scrollTo = () => {}; globalThis.scrollY = 0; globalThis.print = () => {};
globalThis.open = (u) => { (globalThis.__opened ??= []).push(u); return null };
globalThis.location = { hash: "", origin: "https://kk-gopeng.web.app", pathname: "/" };
Object.defineProperty(globalThis, "navigator", { value: { onLine: true, clipboard: { writeText: async () => {} } }, configurable: true });
const ls = {}; globalThis.localStorage = { getItem: k => ls[k] ?? null, setItem: (k, v) => ls[k] = String(v) };
globalThis.MutationObserver = class { observe() {} disconnect() {} };
globalThis.URL.createObjectURL = (b) => { globalThis.__blob = b; return "blob:x" }; globalThis.URL.revokeObjectURL = () => {};
globalThis.HTMLElement = class {};

/* ---------- Firestore tiruan ---------- */
export const store = {};
let auto = 0;
const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const TS = () => ({ __ts: true, seconds: 1764547200, nanoseconds: 0 });
class FieldPath { constructor(...p) { this.p = p } }
class Timestamp { constructor(s, n) { this.seconds = s; this.nanoseconds = n } toDate() { return new Date(this.seconds * 1000) } }
const deepMerge = (a, b) => { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b)) o[k] = v && typeof v === "object" && !Array.isArray(v) && !v.__union && o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? deepMerge(o[k], v) : v; return o };
const setPath = (obj, path, v) => { let o = obj; for (let i = 0; i < path.length - 1; i++) { o[path[i]] = o[path[i]] && typeof o[path[i]] === "object" ? { ...o[path[i]] } : {}; o = o[path[i]] } const last = path[path.length - 1]; if (v && v.__union) o[last] = [...(o[last] || []), ...v.items]; else o[last] = v; };
const applyUpdate = (path, data) => { const cur = clone(store[path]); if (cur === undefined) throw Object.assign(new Error("No document to update: " + path), { code: "not-found" }); let o = cur; for (const [k, v] of Object.entries(data)) { const ks = k.split("."); let tgt = o, i = 0; for (; i < ks.length - 1; i++) tgt = tgt[ks[i]] = { ...(tgt[ks[i]] || {}) }; if (v && v.__union) tgt[ks[i]] = [...(tgt[ks[i]] || []), ...v.items]; else tgt[ks[i]] = v } store[path] = o };
const snapOf = (path) => ({ id: path.split("/").pop(), exists: () => store[path] !== undefined, data: () => clone(store[path]), metadata: { fromCache: false }, ref: { path } });
const resolve = r => typeof r === "string" ? r : r.path;
export const fb = {
  doc: (db, col, id) => { if (db && db.col && col === undefined) return { path: db.col + "/auto" + (++auto) }; if (typeof db === "object" && db.col) return { path: db.col + "/" + col }; return { path: col + "/" + (id ?? "auto" + (++auto)) } },
  collection: (db, col) => ({ col }),
  query: (ref, ...cons) => ({ col: ref.col, cons }),
  where: (f, op, v) => ({ f, op, v }), orderBy: (f, d) => ({ order: f, d }), limit: n => ({ limit: n }),
  getDoc: async r => snapOf(resolve(r)),
  getDocs: async q => { const col = q.col; let docs = Object.keys(store).filter(p => p.startsWith(col + "/") && p.split("/").length === 2).map(snapOf); for (const c of q.cons || []) if (c.f) docs = docs.filter(d => { const x = d.data()[c.f]; return c.op === "==" ? x === c.v : c.op === "in" ? c.v.includes(x) : c.op === ">=" ? x >= c.v : c.op === "<=" ? x <= c.v : true }); for (const c of q.cons || []) if (c.limit) docs = docs.slice(0, c.limit); return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) } },
  setDoc: async (r, data, opt) => { const p = resolve(r); store[p] = opt?.merge ? deepMerge(store[p], clone(data)) : clone(data) },
  addDoc: async (ref, data) => { const id = "auto" + (++auto); store[ref.col + "/" + id] = clone(data); return { id } },
  updateDoc: async (r, ...args) => { const p = resolve(r); if (args.length === 1) return applyUpdate(p, clone(args[0])); const cur = clone(store[p]); if (cur === undefined) throw new Error("not-found"); for (let i = 0; i < args.length; i += 2) { const k = args[i], v = args[i + 1]; const path = k instanceof FieldPath ? k.p : k.split("."); setPath(cur, path, v && v.__union ? v : clone(v)) } store[p] = cur },
  deleteDoc: async r => { delete store[resolve(r)] },
  writeBatch: () => { const ops = []; return { set: (r, d, o) => ops.push(() => fb.setDoc(r, d, o)), update: (r, d) => ops.push(() => fb.updateDoc(r, d)), delete: r => ops.push(() => fb.deleteDoc(r)), commit: async () => { for (const o of ops) await o() } } },
  runTransaction: async (db, f) => { const writes = []; const tx = { get: async r => snapOf(resolve(r)), set: (r, d, o) => { writes.push(() => fb.setDoc(r, d, o)); return tx }, update: (r, d) => { writes.push(() => fb.updateDoc(r, d)); return tx }, delete: r => { writes.push(() => fb.deleteDoc(r)); return tx } }; const res = await f(tx); for (const w of writes) await w(); return res },
  serverTimestamp: TS, arrayUnion: (...items) => ({ __union: true, items: clone(items) }), FieldPath, Timestamp,
  onSnapshot: (r, o, cb) => { cb = typeof o === "function" ? o : cb; try { cb(snapOf(resolve(r))) } catch (e) {} return () => {} },
  getApps: () => [], getApp: () => ({}), initializeApp: () => ({}), getAuth: () => ({}), deleteApp: async () => {},
  signOut: async () => {}, onAuthStateChanged: () => {},
};

/* ---------- Dialog tiruan ---------- */
globalThis.__dialogs = [];
globalThis.__confirmAns = true; globalThis.__promptAns = "Ujian";
globalThis.__confirm = async (msg, opts) => { __dialogs.push({ type: "confirm", msg, opts }); return typeof __confirmAns === "function" ? __confirmAns(msg) : __confirmAns };
globalThis.__prompt = async (o) => { __dialogs.push({ type: "prompt", ...o }); return __promptAns };
globalThis.__toasts = [];

/* ---------- Muat modul ---------- */
export async function loadApp() {
  const html = fs.readFileSync(process.env.APP_HTML, "utf8");
  const a = html.indexOf('<script type="module">') + 22, b = html.indexOf("</script>", a);
  let src = html.slice(a, b);
  const R = (x, y) => { if (!src.includes(x)) throw new Error("harness: tiada '" + x.slice(0, 60) + "'"); src = src.replace(x, y) };
  R("let fb = {}, db = null, auth = null, secondaryApp = null;", "let fb = globalThis.__fb, db = {}, auth = globalThis.__auth ?? null, secondaryApp = null;");
  R("if (FIREBASE_READY) {", "if (false) {");
  R("function confirmDialog(", "const confirmDialog=(...a)=>globalThis.__confirm(...a);function _confirmDialog(");
  R("function promptDialog(", "const promptDialog=(...a)=>globalThis.__prompt(...a);function _promptDialog(");
  R("function toast(msg,type=\"\"){", "function toast(msg,type=\"\"){globalThis.__toasts.push({msg,type});return;");
  const names = [...new Set([...src.matchAll(/(?:^|[;}\n])\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]))];
  src += `\n;globalThis.__T={state,confirmDialog,promptDialog};try{globalThis.__T.HOLIDAYS_PERAK_2027=HOLIDAYS_PERAK_2027}catch(e){};for(const [k,f] of [${names.filter(n => !n.startsWith("_")).map(n => `["${n}",()=>${n}]`).join(",")}]){try{globalThis.__T[k]=f()}catch(e){}}`;
  globalThis.__fb = fb;
  const out = DIR + "app_test.mjs"; fs.writeFileSync(out, src);
  await import("file:///" + out + "?v=" + Date.now());
  return globalThis.__T;
}

/* ---------- Pembantu ujian ---------- */
let pass = 0, fail = 0; export const results = [];
export function ok(c, m, extra = "") { results.push({ ok: !!c, m }); if (c) pass++; else fail++; console.log((c ? "  PASS " : "  FAIL ") + m + (extra ? "  → " + extra : "")) }
export function section(t) { console.log("\n## " + t) }
export function summary() { console.log(`\nJUMLAH: ${pass} lulus, ${fail} gagal`); return fail }
export function reset() { for (const k of Object.keys(store)) delete store[k]; __dialogs.length = 0; __toasts.length = 0; globalThis.__confirmAns = true; globalThis.__promptAns = "Ujian"; }
