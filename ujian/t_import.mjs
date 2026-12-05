import { loadApp, fb, store, ok, section, summary, reset } from "./harness.mjs";
const created=[];
Object.assign(fb,{initializeApp:()=>({}),getAuth:()=>({}),signOut:async()=>{},deleteApp:async()=>{},
 createUserWithEmailAndPassword:async(a,e,p)=>{if(e==="wujud@x.my")throw Object.assign(new Error("x"),{code:"auth/email-already-in-use"});created.push([e,p]);return {user:{uid:"u_"+e.split("@")[0],delete:async()=>{}}}}});
reset();globalThis.__auth={};
store["users/admin"]={nama:"Admin",role:"admin",aktif:true,emel:"admin@x.my"};
store["users/m1"]={uid:"m1",nama:"Dr. Lama",role:"mo",aktif:true,urutan:4,emel:"lama@x.my"};
const T=await loadApp();const S=T.state;const $=s=>document.querySelector(s);
S.user={uid:"admin",email:"admin@x.my"};S.role="admin";S.profile={...store["users/admin"],uid:"admin"};await T.loadCore();
section("Import MO: hurai & sahkan");
const txt=["Nama\tEmel\tTelefon\tTarikh mula\tCRK\tCTR",
"Dr. Aina binti Ali\tAINA@x.my\t012-345 6789\t01/01/2027\t10\t5",
"Dr. Badrul\tbadrul@x.my\t\t\t\t",
"Dr. Chong\tbukan-emel\t\t\t\t",
"Dr. Devi\tlama@x.my\t\t\t\t",
"Dr. Elisa\taina@x.my\t\t\t\t",
"\tkosong@x.my",
"Dr. Farid\tfarid@x.my\tabc",
"Dr. Gopal\tgopal@x.my\t\t31/02/2027",
"Dr. Hana\thana@x.my\t\t2027-03-15\t-2",
"Dr. Wujud\twujud@x.my"].join("\n");
const rows=T.parseImportRows(txt);
ok(rows.length===10,"baris tajuk dilangkau, 10 baris",String(rows.length));
const by=n=>rows.find(r=>r.nama===n)||rows.find(r=>r.emel===n);
ok(!by("Dr. Aina binti Ali").errors.length&&by("Dr. Aina binti Ali").emel==="aina@x.my"&&by("Dr. Aina binti Ali").telefon==="60123456789"&&by("Dr. Aina binti Ali").tarikhMula==="2027-01-01"&&by("Dr. Aina binti Ali").CRK===10,"baris lengkap: emel huruf kecil, telefon 60…, tarikh, baki");
ok(!by("Dr. Badrul").errors.length&&by("Dr. Badrul").tarikhMula===T.dateKey(new Date()),"lajur pilihan kosong → tarikh hari ini");
ok(by("Dr. Chong").errors.includes("Emel tidak sah"),"emel tidak sah ditolak");
ok(by("Dr. Devi").errors.includes("Emel sudah berdaftar"),"emel sedia ada ditolak");
ok(by("Dr. Elisa").errors.includes("Emel berulang dalam senarai"),"emel berulang ditolak");
ok(by("kosong@x.my").errors.includes("Nama kosong"),"nama kosong ditolak");
ok(by("Dr. Farid").errors.some(e=>/Telefon/.test(e)),"telefon tidak sah ditolak");
ok(by("Dr. Gopal").errors.includes("Tarikh mula tidak wujud"),"31/02 ditolak");
ok(by("Dr. Hana").errors.includes("CRK tidak sah")&&by("Dr. Hana").tarikhMula==="2027-03-15","baki negatif ditolak; tarikh ISO diterima");
ok(T.parseImportRows("Dr. A,a@x.my,0123456789\nDr. B,b@x.my").length===2,"format CSV (koma) diterima");
ok(T.parseImportRows("").length===0,"teks kosong → tiada baris");
section("Import MO: modal & cipta akaun");
S.route="hr";T.renderPage();ok($("#pageContent").innerHTML.includes('id="importMO"'),"butang Import MO di Senarai MO");T.bindPageEvents();
document.getElementById("importMO").onclick();ok(/Import MO/.test($("#modalRoot").innerHTML),"modal import dibuka");
$("#importText").value=txt;$("#importText").oninput();
const pv=$("#importPreview").innerHTML;ok(/<b>3<\/b> daripada 10/.test(pv),"pratonton: 3 sedia daripada 10",pv.match(/<b>\d+<\/b> daripada \d+/)?.[0]);
ok(!/undefined|NaN/.test(pv),"pratonton tiada undefined/NaN");
ok(document.getElementById("runImport").disabled===false,"butang Cipta aktif");
await document.getElementById("runImport").onclick();
const res=S.importResult;
ok(res.length===3&&res.filter(x=>x.ok).length===2,"2 dicipta, 1 gagal (emel wujud di Auth)",JSON.stringify(res.map(x=>[x.emel,x.ok])));
ok(res.find(x=>x.emel==="wujud@x.my").error.includes("sudah wujud"),"mesej emel wujud jelas");
ok(created.every(([e,p])=>!T.pinProblem(p))&&new Set(created.map(c=>c[1])).size===created.length,"PIN rawak sah & unik",created.map(c=>c[1]).join());
const a=store["users/u_aina"];ok(a&&a.pinSet===false&&a.urutan===5&&a.telefon==="60123456789"&&a.tarikhMula==="2027-01-01"&&a.aktif===true,"dokumen users betul (urutan 5, pinSet false)",JSON.stringify(a&&{u:a.urutan,p:a.pinSet}));
ok(store["users/u_badrul"].urutan===6,"urutan bertambah (6)");
ok(store["userPrivate/u_aina"].bakiCuti.CRK===10&&store["userPrivate/u_aina"].bakiCuti.CTR===5,"baki cuti disimpan");
ok(store["loginDirectory/u_aina"]&&store["loginDirectory/u_badrul"],"terus masuk senarai log masuk PIN");
const rm=$("#modalRoot").innerHTML;ok(/Keputusan Import MO/.test(rm)&&rm.includes(res[0].pin)&&/sekali sahaja/.test(rm),"keputusan: PIN dipaparkan + amaran sekali sahaja");
globalThis.__blob=null;document.getElementById("dlPins").onclick();const csv=new TextDecoder("utf-8",{ignoreBOM:true}).decode(new Uint8Array(await __blob.arrayBuffer()));
ok(csv.startsWith("\ufeff")&&csv.split("\r\n").length===3&&csv.includes(res[0].pin)&&!csv.includes("wujud@x.my"),"CSV: tajuk + 2 akaun berjaya sahaja");
globalThis.__confirmAns=false;await document.getElementById("closeImport").onclick();ok(S.importResult,"tutup dibatalkan → PIN masih ada");
globalThis.__confirmAns=true;await document.getElementById("closeImport").onclick();ok(S.importResult===null,"tutup disahkan → PIN dibuang dari memori");
ok(Object.values(store).some(v=>v?.tindakan==="Import MO"&&/2\/3/.test(v.butiran)),"Rekod Aktiviti: Import MO 2/3");
const many=Array.from({length:60},(_,i)=>`Dr ${i}\tm${i}@y.my`).join("\n");ok(/Had 50/.test(T.importPreviewHTML(T.parseImportRows(many))),"amaran had 50 akaun");
process.exit(summary()?1:0);
