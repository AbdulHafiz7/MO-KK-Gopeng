// Jana saas/app.html (versi multi-tenant) daripada index.html. index.html TIDAK diubah.
// Guna: node saas/build_app.js
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
let s = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error(`jumpa ${c} (jangka ${n}): ${a.slice(0, 80)}`); s = s.split(a).join(b); };

/* ---- 1. Jenama statik → diisi semasa runtime ---- */
rep('content="Sistem Pengurusan Jadual Kerja Pegawai Perubatan Klinik Kesihatan Gopeng"', 'content="Sistem Pengurusan Jadual Kerja Pegawai Perubatan"');
rep('<title>Sistem Pengurusan Jadual MO | Klinik Kesihatan Gopeng</title>', '<title>MOnitor — Sistem Pengurusan Jadual MO</title>');
rep('%22name%22%3A%22Jadual%20MO%20KK%20Gopeng%22', '%22name%22%3A%22MOnitor%22');
rep('<strong>KLINIK KESIHATAN GOPENG</strong>', '<strong data-cl="up">KLINIK</strong>');
rep('Sistem dalaman • Klinik Kesihatan Gopeng', 'Sistem dalaman • <span data-cl="nama">Klinik</span>');
rep('<strong>KK GOPENG</strong>', '<strong data-cl="sup">KLINIK</strong>');
rep('<div class="sidebar-bottom">Klinik Kesihatan Gopeng<br>', '<div class="sidebar-bottom"><span data-cl="nama">Klinik</span><br>');
rep('<span class="t-long">Klinik Kesihatan Gopeng</span><span class="t-short">KK Gopeng</span>', '<span class="t-long" data-cl="nama">Klinik</span><span class="t-short" data-cl="short">Klinik</span>');
/* ---- 1b. Nama rasmi sistem: MOnitor ---- */
rep('%22short_name%22%3A%22Jadual%20MO%22', '%22short_name%22%3A%22MOnitor%22');
rep('<span>Sistem Pengurusan Jadual MO</span>', '<span>MOnitor · Sistem Pengurusan Jadual MO</span>');
rep('<span>Pengurusan Jadual MO</span>', '<span>MOnitor · Jadual MO</span>');
rep('melalui sistem Jadual MO', 'melalui sistem MOnitor');
/* ---- 2. Jenama dalam JS ---- */
rep('<div class="eyebrow">KLINIK KESIHATAN GOPENG</div>', '<div class="eyebrow">${esc(CL.up)}</div>');
rep('KEMENTERIAN KESIHATAN MALAYSIA · KLINIK KESIHATAN GOPENG', 'KEMENTERIAN KESIHATAN MALAYSIA · ${esc(CL.up)}');
rep('sistem:"Jadual MO KK Gopeng"', 'sistem:"Jadual MO",klinik:CID');
rep('Sandaran-JadualMO-KKGopeng-', 'Sandaran-JadualMO-${CID}-');
rep('klinik:"KK Gopeng"', 'klinik:CL.short', 2);
rep('Makluman daripada Admin KK Gopeng:', 'Makluman daripada Admin ${CL.short}:');
if (/Gopeng/i.test(s.replace(/kk-gopeng---jadual-mo/g, ""))) throw new Error("Masih ada 'Gopeng' dalam fail");

/* ---- 3. Pautan & storan ikut klinik ---- */
rep('function appLink(){return location.origin&&location.origin!=="null"?location.origin+location.pathname:"(pautan sistem)"}',
    'function appLink(){return location.origin&&location.origin!=="null"?location.origin+location.pathname+"?k="+encodeURIComponent(CID||""):"(pautan sistem)"}');
rep('localStorage.getItem("kkg-lastUser"', 'localStorage.getItem("kkg-lastUser-"+CID');
rep('localStorage.setItem("kkg-lastUser"', 'localStorage.setItem("kkg-lastUser-"+CID');

/* ---- 4. Penyewa (tenant): semua laluan Firestore → clinics/{CID}/... ---- */
rep('let fb = {}, db = null, auth = null, secondaryApp = null;',
`let fb = {}, db = null, auth = null, secondaryApp = null;
/* ===== MULTI-KLINIK: kenal pasti klinik daripada pautan ?k=kod ===== */
let CID = null, CLINIC = null, CLOCK = null;
const CL = {get nama(){return CLINIC?.nama||"Klinik"},get short(){return CLINIC?.singkatan||CLINIC?.nama||"Klinik"},get up(){return this.nama.toUpperCase()},get sup(){return this.short.toUpperCase()}};
{const q=new URLSearchParams(location.search).get("k");const v=(q||localStorage.getItem("jmo-clinic")||"").trim().toLowerCase();if(/^[a-z0-9][a-z0-9-]{1,39}$/.test(v)){CID=v;localStorage.setItem("jmo-clinic",v);if(!q)history.replaceState(null,"",location.pathname+"?k="+v+location.hash)}}
const LOCK_MSG={tiada:"Pautan klinik tidak sah atau klinik belum didaftarkan. Sila semak pautan daripada pentadbir klinik.",digantung:"Akaun klinik ini telah digantung. Sila hubungi pembekal sistem.",tamat:"Langganan klinik telah tamat. Sistem dalam mod baca sahaja — data tidak boleh diubah. Sila hubungi pembekal sistem untuk memperbaharui."};
function tsDate(v){return v?.toDate?v.toDate():(v&&typeof v.seconds==="number"?new Date(v.seconds*1000):(v?new Date(v):null))}
function clinicLock(c){if(!c)return "tiada";if(c.status==="digantung")return "digantung";const t=tsDate(c.tamat);if(!t)return null;const g=Number(c.tangguhHari??3);if(Date.now()>t.getTime()+g*864e5)return "tamat";if(Date.now()>t.getTime())return "tangguh";return null}
function daysLeft(){const t=tsDate(CLINIC?.tamat);return t?Math.ceil((t.getTime()-Date.now())/864e5):null}`);

rep('auth = fb.getAuth(app); db = fb.getFirestore(app);',
`auth = fb.getAuth(app); db = fb.getFirestore(app);
  const _doc=fb.doc,_col=fb.collection;
  if(CID){try{const cs=await fb.getDoc(_doc(db,"clinics",CID));CLINIC=cs.exists()?cs.data():null}catch(e){console.warn("clinic",e);CLINIC=null}}
  CLOCK=clinicLock(CLINIC);
  fb.rootDoc=_doc;
  fb.doc=(b,...p)=>b===db?_doc(db,"clinics",CID||"_tiada",...p):_doc(b,...p);
  fb.collection=(b,...p)=>b===db?_col(db,"clinics",CID||"_tiada",...p):_col(b,...p);
  if(CLOCK==="tamat"||CLOCK==="digantung"||CLOCK==="tiada"){const no=()=>{throw new Error(LOCK_MSG[CLOCK])};
   for(const k of ["setDoc","updateDoc","addDoc","deleteDoc","runTransaction","createUserWithEmailAndPassword"]){const f=fb[k];fb[k]=(...a)=>{const p=String(a[0]?.path||a[0]?.col||"");if(CLOCK==="tamat"&&(k==="addDoc"||k==="setDoc")&&p.split("/").includes("paymentNotices"))return f(...a);return Promise.reject(new Error(LOCK_MSG[CLOCK]))}}
   const wb=fb.writeBatch;fb.writeBatch=(...a)=>{const b=wb(...a);b.commit=()=>Promise.reject(new Error(LOCK_MSG[CLOCK]));return b}}`);

/* ---- 4b. Sesi tamat semasa tukar PIN: elak ralat "auth of null" ---- */
rep('try{await fb.updatePassword(state.user,a);await markPinSet();closeModal();',
    'try{const cu=auth&&auth.currentUser;if(!cu){closeModal();toast(SESI_TAMAT,"error");return}await fb.updatePassword(cu,a);await markPinSet();closeModal();');
rep('await fb.reauthenticateWithCredential(state.user,cred);await fb.updatePassword(state.user,pw.next.value);',
    'const cu=auth&&auth.currentUser;if(!cu){toast(SESI_TAMAT,"error");return}await fb.reauthenticateWithCredential(cu,cred);await fb.updatePassword(cu,pw.next.value);');
rep('const LOCK_MSG={', 'const SESI_TAMAT="Sesi log masuk anda telah tamat (mungkin akaun lain log masuk dalam tab lain). Sila log masuk semula, kemudian tetapkan PIN di Profil.";const LOCK_MSG={');

/* ---- 4c. Fasa 3: halaman Langganan untuk admin klinik ---- */
rep('data-route="audit"><span class="ico"><i class=fi-audit></i></span>Rekod Aktiviti</button>', 'data-route="audit"><span class="ico"><i class=fi-audit></i></span>Rekod Aktiviti</button><button class="admin-only" data-route="langganan"><span class="ico"><i class=fi-check></i></span>Langganan</button>');
rep('const allowed=["dashboard","jadual","saya","cuti","swap","hr","tetapan","audit","profil","bantuan","makluman"];', 'const allowed=["dashboard","jadual","saya","cuti","swap","hr","tetapan","audit","profil","bantuan","makluman","langganan"];');
rep('if(!isAdmin()&&["hr","tetapan","audit","bantuan","makluman"].includes(r))', 'if(!isAdmin()&&["hr","tetapan","audit","bantuan","makluman","langganan"].includes(r))');
rep('audit:renderAudit,profil:renderProfile,', 'audit:renderAudit,langganan:renderLangganan,profil:renderProfile,');
rep('state.route==="audit")loadAudit();', 'state.route==="audit")loadAudit();if(state.route==="langganan"){loadLangganan();on("lgPaid",paidNoticeModal);on("lgRenew",renewModal)}');
{ const own = fs.readFileSync(path.join(__dirname, "owner.html"), "utf8"); const a = own.indexOf("/*DOC-START*/"), b = own.indexOf("/*DOC-END*/"); if (a < 0 || b < 0) throw new Error("DOCX tiada dalam owner.html");
  const lg = fs.readFileSync(path.join(__dirname, "app_langganan.js"), "utf8");
  rep('/* ===== Log masuk PIN: nama + PIN 6 digit; PIN = kata laluan Firebase Auth ===== */', own.slice(a, b + 11) + "\n" + lg + "\n/* ===== Log masuk PIN: nama + PIN 6 digit; PIN = kata laluan Firebase Auth ===== */"); }

/* ---- 4d. Fasa 5: had MO ikut pakej ---- */
rep('async function createMOAccount(form,data){if(!db||!auth)throw new Error("Firebase belum tersedia");', 'async function createMOAccount(form,data){if(!db||!auth)throw new Error("Firebase belum tersedia");if(data.aktif!==false)moLimitCheck(1);');
rep('const uid=cred.user.uid;try{const batch=fb.writeBatch(db);batch.set(fb.doc(db,"users",uid),{...data,emel:form.emel.value.trim(),role:"mo"', 'const uid=cred.user.uid;if(data.aktif!==false)__moNew.add(uid);try{const batch=fb.writeBatch(db);batch.set(fb.doc(db,"users",uid),{...data,emel:form.emel.value.trim(),role:"mo"');
rep('$("#runImport").onclick=async()=>{const todo=rows.filter(r=>!r.errors.length).slice(0,IMPORT_MAX);if(!todo.length)return;', '$("#runImport").onclick=async()=>{const todo=rows.filter(r=>!r.errors.length).slice(0,IMPORT_MAX);if(!todo.length)return;{const room=moRoom();if(todo.length>room){toast(room?`Had pakej: hanya ${room} lagi MO boleh ditambah (${moActive()}/${moMax()}). Kurangkan baris atau minta naik taraf di menu Langganan.`:`Had pakej dicapai (${moActive()}/${moMax()} MO). Minta naik taraf di menu Langganan untuk menambah MO.`,"error");return}}');

/* ---- 5. Paparan jenama, sepanduk langganan, sembunyi Panduan Firebase ---- */
s = s.replace('</style>', () => `[data-route="bantuan"]{display:none!important}
#subBanner{position:sticky;top:0;z-index:60;padding:9px 16px;font-size:13.5px;font-weight:600;text-align:center}
#subBanner.warn{background:#FEF3C7;color:#92400E;border-bottom:1px solid #FCD34D}
#subBanner.err{background:#FEE2E2;color:#991B1B;border-bottom:1px solid #FCA5A5}
</style>`);
// sisip selepas pendengar onAuthStateChanged
rep('/* ===== Log masuk PIN: nama + PIN 6 digit; PIN = kata laluan Firebase Auth ===== */',
`/* ===== MULTI-KLINIK: jenama & status langganan ===== */
function applyBrand(){$$("[data-cl]").forEach(e=>e.textContent=CL[e.dataset.cl]);document.title="MOnitor | "+CL.nama}
function subBanner(){let b=$("#subBanner");const app=!$("#appView").classList.contains("hidden");let msg="",cls="";
 if(CLOCK==="tamat"){msg="🔒 "+LOCK_MSG.tamat;cls="err"}
 else if(app&&isAdmin()){const d=daysLeft();if(CLOCK==="tangguh"){const g=Number(CLINIC.tangguhHari??3)+d;msg=\`⚠️ Langganan klinik telah tamat. Sistem akan bertukar ke mod baca sahaja dalam \${Math.max(0,g)} hari. Sila hubungi pembekal sistem.\`;cls="err"}else if(d!==null&&d<=14){msg=\`⏰ Langganan klinik akan tamat dalam \${d} hari (\${tsDate(CLINIC.tamat).toLocaleDateString("ms-MY",{day:"numeric",month:"long",year:"numeric"})}). Sila hubungi pembekal sistem untuk memperbaharui.\`;cls="warn"}}
 if(!msg){b&&b.remove();return}if(!b){b=document.createElement("div");b.id="subBanner";document.body.prepend(b)}b.className=cls;b.textContent=msg}
applyBrand();
if(FIREBASE_READY&&(CLOCK==="tiada"||CLOCK==="digantung")){const m=!CID?"Pautan tidak lengkap — gunakan pautan klinik anda (contoh …/app.html?k=kodklinik).":LOCK_MSG[CLOCK];setTimeout(()=>{showLoginMessage(m,true);$$("#loginView button, #loginView input, #loginView select").forEach(e=>e.disabled=true)},0);if(auth&&auth.currentUser)fb.signOut(auth)}
setInterval(subBanner,1500);subBanner();
/* ===== Log masuk PIN: nama + PIN 6 digit; PIN = kata laluan Firebase Auth ===== */`);

fs.writeFileSync(path.join(__dirname, "app.html"), s);
console.log("saas/app.html dijana:", (s.length / 1024).toFixed(0) + " KB");
