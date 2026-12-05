import { loadApp, fb, store, ok, section, summary, reset } from "./harness.mjs";
const calls=[];
Object.assign(fb,{signInWithEmailAndPassword:async(a,e,p)=>{calls.push(["signin",e,p]);if(p!=="482916")throw Object.assign(new Error("x"),{code:"auth/invalid-credential"})},
 updatePassword:async(u,p)=>calls.push(["update",p]),sendPasswordResetEmail:async(a,e)=>calls.push(["reset",e]),
 EmailAuthProvider:{credential:(e,p)=>({e,p})},reauthenticateWithCredential:async(u,c)=>{calls.push(["reauth",c.e,c.p]);if(c.p!=="482916")throw Object.assign(new Error("x"),{code:"auth/wrong-password"})},
 initializeApp:()=>({}),getAuth:()=>({}),createUserWithEmailAndPassword:async(a,e,p)=>{calls.push(["create",e,p]);return {user:{uid:"newmo",delete:async()=>{}}}},signOut:async()=>{}});
reset();globalThis.__auth={get currentUser(){return globalThis.__T?.state?.user}};
store["users/admin"]={nama:"Admin KK",role:"admin",aktif:true,emel:"admin@x.my"};
store["users/m1"]={uid:"m1",nama:"Dr. Aina",role:"mo",aktif:true,urutan:1,emel:"aina@x.my"};
store["users/m2"]={uid:"m2",nama:"Dr. Badrul",role:"mo",aktif:false,urutan:2,emel:"b@x.my"};
store["users/m3"]={uid:"m3",nama:"Dr. Chong",role:"mo",aktif:true,urutan:3};
store["loginDirectory/m2"]={nama:"Dr. Badrul",emel:"b@x.my",role:"mo",aktif:true};
store["loginDirectory/ghost"]={nama:"Dr. Lama",emel:"lama@x.my",role:"mo",aktif:true};
const T=await loadApp();const S=T.state;const $=s=>document.querySelector(s);

section("PIN: peraturan");
for(const [p,good] of [["482916",true],["123456",false],["654321",false],["000000",false],["12345",false],["12a456",false],["901234",true],["098765",false],["135790",true]])ok(!T.pinProblem(p)===good,`pinProblem("${p}") ${good?"diterima":"ditolak"}`,T.pinProblem(p)||"");
for(let i=0;i<50;i++){const r=T.randomPin();if(T.pinProblem(r)){ok(false,"randomPin lemah "+r);break}}ok(true,"randomPin: 50 PIN rawak semuanya sah");

section("Skrin log masuk");
await T.loadLoginDirectory();
ok(S.loginDir.map(x=>x.uid).join()==="m2,ghost","direktori dimuat dari Firestore (sebelum segerak)",S.loginDir.map(x=>x.uid).join());
store["loginDirectory/admin"]={nama:"Admin KK",emel:"admin@x.my",role:"admin",urutan:0,aktif:true};store["loginDirectory/m1"]={nama:"Dr. Aina",emel:"aina@x.my",role:"mo",urutan:1,aktif:true};delete store["loginDirectory/ghost"];delete store["loginDirectory/m2"];
await T.loadLoginDirectory();const opts=$("#loginUser").innerHTML;
ok(S.loginDir[0].uid==="admin"&&opts.includes("(Pentadbir)"),"Pentadbir di atas senarai");
ok(!opts.includes("aina@x.my"),"emel TIDAK dipaparkan dalam senarai nama");
// submit

const submit=async(uid,pin)=>{$("#loginUser").value=uid;$("#loginPin").value=pin;calls.length=0;await $("#loginForm").__l.submit({preventDefault(){}})};
await submit("","482916");ok(!calls.length&&/pilih nama/i.test($("#loginMessage").textContent),"tanpa nama → mesej pilih nama");
await submit("m1","1234");ok(!calls.length&&/6 digit/.test($("#loginMessage").textContent),"PIN 4 digit → ditolak sebelum hantar");
await submit("m1","111111");ok(calls[0]?.[1]==="aina@x.my"&&calls[0]?.[2]==="111111"&&/PIN.*tidak tepat/.test($("#loginMessage").textContent),"PIN salah → signIn dengan emel Aina, mesej 'PIN tidak tepat'",$("#loginMessage").textContent);
ok($("#loginPin").value==="","medan PIN dikosongkan selepas salah");
await submit("m1","482916");ok(calls[0]?.[0]==="signin"&&calls[0][1]==="aina@x.my","PIN betul → signIn(aina@x.my, PIN)");
ok(localStorage.getItem("kkg-lastUser")==="m1","nama terakhir diingati pada peranti");
const pinIn={target:{value:"12ab34567"}};$("#loginPin").__l.input(pinIn);ok(pinIn.target.value==="123456","input PIN: huruf dibuang, maks 6 digit");
// lupa PIN
$("#emailLoginForm").classList.add("hidden");$("#loginUser").value="m1";calls.length=0;await document.getElementById("forgotBtn").onclick();ok(calls.some(c=>c[0]==="reset"&&c[1]==="aina@x.my"),"Lupa PIN → pautan dihantar ke emel MO dipilih");
$("#loginUser").value="";calls.length=0;await document.getElementById("forgotBtn").onclick();ok(!calls.length&&/Pilih nama/.test($("#loginMessage").textContent),"Lupa PIN tanpa nama → minta pilih nama");
// mod emel
document.getElementById("emailToggle").onclick();ok(!$("#emailLoginForm").classList.contains("hidden")&&$("#loginForm").classList.contains("hidden"),"togol ke log masuk emel");
$("#loginEmail").value="admin@x.my";$("#loginPassword").value="482916";calls.length=0;await $("#emailLoginForm").__l.submit({preventDefault(){}});ok(calls[0]?.[1]==="admin@x.my","log masuk emel berfungsi");
document.getElementById("emailToggle").onclick();ok($("#emailLoginForm").classList.contains("hidden"),"togol kembali ke PIN");

section("Segerak direktori (admin)");
store["loginDirectory/ghost"]={nama:"Dr. Lama",emel:"lama@x.my"};store["loginDirectory/m2"]={nama:"Dr. Badrul",emel:"b@x.my"};delete store["loginDirectory/m1"];
S.user={uid:"admin",email:"admin@x.my"};S.role="admin";S.profile={...store["users/admin"],uid:"admin"};await T.loadCore();
const r=await T.syncLoginDirectory();
ok(store["loginDirectory/m1"]?.emel==="aina@x.my","MO aktif ditambah");
ok(!store["loginDirectory/m2"],"MO tidak aktif dibuang");ok(!store["loginDirectory/ghost"],"pengguna yang dipadam dibuang");
ok(!store["loginDirectory/m3"]&&r.skipped.includes("Dr. Chong"),"MO tanpa emel dilangkau & dilaporkan",JSON.stringify(r));
ok(Object.keys(store["loginDirectory/m1"]).sort().join()==="aktif,emel,nama,role,urutan","direktori simpan nama/emel/role/urutan sahaja (tiada telefon/baki)");
const r2=await T.syncLoginDirectory();ok(r2.added===0&&r2.removed===0,"segerak kali kedua: tiada tulisan berulang");
S.role="mo";const r3=await T.syncLoginDirectory();ok(r3.added===0,"MO tidak boleh segerak");S.role="admin";

section("Tetapkan / tukar PIN");
S.user={uid:"m1",email:"aina@x.my"};S.role="mo";S.profile={...store["users/m1"],uid:"m1"};await T.loadCore();
T.pinSetupModal();ok(/Tetapkan PIN/.test($("#modalRoot").innerHTML),"modal tetapkan PIN dipaparkan");
const f=$("#pinSetupForm");f.next={value:"123456"};f.confirm={value:"123456"};calls.length=0;await document.getElementById("pinSave").onclick();ok(!calls.length&&__toasts.at(-1).msg.includes("berturutan"),"PIN 123456 ditolak");
f.next={value:"735190"};f.confirm={value:"735191"};await document.getElementById("pinSave").onclick();ok(!calls.length&&/tidak sepadan/.test(__toasts.at(-1).msg),"pengesahan tidak sepadan ditolak");
f.confirm={value:"735190"};await document.getElementById("pinSave").onclick();ok(calls.some(c=>c[0]==="update"&&c[1]==="735190")&&store["users/m1"].pinSet===true,"PIN disimpan (updatePassword) & pinSet=true");
// profil
S.route="profil";T.renderPage();const ph=$("#pageContent").innerHTML;ok(ph.includes("Tukar PIN")&&!ph.includes("Tukar Kata Laluan"),"Profil: kad 'Tukar PIN'");
T.bindPageEvents();const pw=$("#passwordForm");pw.current={value:"482916"};pw.next={value:"482916"};pw.confirm={value:"482916"};pw.reset=()=>{};calls.length=0;await pw.onsubmit({preventDefault(){}});ok(!calls.some(c=>c[0]==="update")&&/berbeza/.test(__toasts.at(-1).msg),"PIN baharu sama dengan lama → ditolak");
pw.current={value:"000001"};pw.next={value:"591736"};pw.confirm={value:"591736"};calls.length=0;await pw.onsubmit({preventDefault(){}});ok(!calls.some(c=>c[0]==="update")&&/tidak tepat/.test(__toasts.at(-1).msg),"PIN semasa salah → ditolak");
pw.current={value:"482916"};calls.length=0;await pw.onsubmit({preventDefault(){}});ok(calls.some(c=>c[0]==="reauth")&&calls.some(c=>c[0]==="update"&&c[1]==="591736"),"PIN semasa betul → reauth + tukar PIN");

section("Admin cipta MO dengan PIN awal");
S.user={uid:"admin",email:"admin@x.my"};S.role="admin";S.profile={...store["users/admin"],uid:"admin"};await T.loadCore();
const form={emel:{value:"new@x.my"},password:{value:"111111"},CRK:{value:"10"},CTR:{value:"5"}};const data={nama:"Dr. Baru",telefon:"60123456789",urutan:7,aktif:true};
let e=null;try{await T.createMOAccount(form,data)}catch(x){e=x}ok(e&&/sama/.test(e.message),"PIN awal lemah ditolak",e?.message);
form.password.value="802731";calls.length=0;await T.createMOAccount(form,data);
ok(calls.some(c=>c[0]==="create"&&c[2]==="802731"),"akaun Auth dicipta dengan PIN awal");
ok(store["users/newmo"].pinSet===false&&store["loginDirectory/newmo"]?.nama==="Dr. Baru","pinSet=false & terus masuk senarai log masuk");
S.route="hr";T.renderPage();ok($("#pageContent").innerHTML.includes('id="syncDir"'),"butang 'Segerak senarai log masuk' di Senarai MO");
const rules=T.renderHelp().replace(/&#39;/g,"'").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,"\"");ok(rules.includes("match /loginDirectory/{uid} { allow read: if true; allow write: if isAdmin(); }")&&rules.includes("'pinSet'"),"Rules: loginDirectory + pinSet");
process.exit(summary()?1:0);
