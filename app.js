if(location.search.includes("demo"))localStorage.setItem("user",JSON.stringify({name:"أحمد",role:"student"}));
const $=s=>document.querySelector(s),app=$("#app");
const LS={g:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},s:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
const API="https://api.alquran.cloud/v1/";
let user=LS.g("user",null),surahs=null,audio=new Audio(),R={};

const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const noE=s=>String(s).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu,"").trim();
const pad=n=>String(n).padStart(3,"0"),toAr=n=>String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const strip=s=>s.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g,"").replace(/[إأآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
const IC={phone:'<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',wa:'<path d="M3 21l1.700-5A8.500 8.500 0 1 1 8 19.300zM9 9c0 3 3 6 6 6l1-1.500-2-1-1 .8c-1-.5-2-1.500-2.500-2.500l.8-1-1-2z"/>',home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',quran:'<path d="M4 4h7a3 3 0 0 1 1 .2A3 3 0 0 1 13 4h7v15h-7a2 2 0 0 0-2 1 2 2 0 0 0-2-1H4zM12 5v15"/>',tafsir:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',tajweed:'<path d="M12 4L2 9l10 5 10-5zM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6"/>',teacher:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',star:'<path d="M12 2l3 6.5 7 .8-5.200 4.800 1.500 7L12 17.500 5.700 21.100l1.500-7L2 9.300l7-.8z"/>',play:'<path d="M7 4l13 8-13 8z"/>',pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',next:'<path d="M5 4l10 8-10 8zM19 4v16"/>',prev:'<path d="M19 4L9 12l10 8zM5 4v16"/>',repeat:'<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>',video:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.300-4.300"/>',book:'<path d="M4 4h16v16H4zM8 4v16"/>',trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',check:'<path d="M4 12l5 5L20 6"/>'};
const svg=(n,s=24,f="none")=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${f}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
async function jget(u){const r=await fetch(API+u);return (await r.json()).data}
async function getSurahs(){if(!surahs)surahs=await jget("surah");return surahs}
const go=r=>{location.hash=r};
/* ---------- progress ---------- */
const PK=()=>"prog_"+(user?(user.uid||user.name):"x");
const P=()=>LS.g(PK(),{pts:0,last:null,done:{},letters:[],vids:[],badges:[],streak:{d:"",c:0},teacher:0});
let pushT=null;
const saveP=p=>{LS.s(PK(),p);if(user&&user.uid){clearTimeout(pushT);pushT=setTimeout(pushProg,1500)}};
async function pushProg(){if(!(user&&user.uid))return;try{await SB.q("/rest/v1/progress?on_conflict=user_id",{m:"POST",h:{Prefer:"resolution=merge-duplicates,return=minimal"},b:{user_id:user.uid,data:LS.g(PK(),{}),updated_at:new Date().toISOString()}})}catch(e){console.warn("sync",e.message)}}
async function pullProg(){try{const r=await SB.q("/rest/v1/progress?select=data&user_id=eq."+user.uid);const sv=r&&r[0]&&r[0].data;const lo=LS.g(PK(),null);if(sv&&sv.pts!=null&&(!lo||sv.pts>=lo.pts))LS.s(PK(),{...P0(),...sv});else if(lo)pushProg()}catch(e){console.warn("pull",e.message)}}
const P0=()=>({pts:0,last:null,done:{},letters:[],vids:[],badges:[],streak:{d:"",c:0},teacher:0});
async function loadContent(){try{const [a,l]=await Promise.all([SB.q("/rest/v1/ayah_videos?select=*&order=created_at"),SB.q("/rest/v1/letter_videos?select=*")]);const c={ayah:a.map(v=>({did:v.id,s:v.surah,a:v.ayah,id:v.yt_id,t:v.title,k:v.kind})),letters:{}};l.forEach(v=>c.letters[v.letter]={id:v.yt_id,t:v.title||"فيديو الحرف"});LS.s("content",c)}catch(e){console.warn("content",e.message)}}
const level=p=>Math.floor(p/50)+1;
const LVT=["نجم صغير","قارئ مجتهد","حافظ ناشئ","محب القرآن","قارئ ماهر","نور القرآن"],lvTitle=l=>LVT[Math.min(l-1,LVT.length-1)];
const GOAL=3,today=()=>new Date().toDateString();
function dayOf(p){if(!p.day||p.day.d!=today())p.day={d:today(),n:0,got:0};return p.day}
function bumpDay(p){const d=dayOf(p);d.n++;if(d.n==GOAL){p.pts+=5;p.goals=(p.goals||0)+1;setTimeout(()=>{toast("حققت هدف اليوم! +٥ نقاط",true)},1200)}}
const doneCount=p=>Object.values(p.done).reduce((a,b)=>a+b.length,0);
function addPts(n){const p=P();p.pts+=n;saveP(p);checkBadges();}
function touchStreak(p){const t=new Date().toDateString();if(p.streak.d!=t){const y=new Date(Date.now()-864e5).toDateString();p.streak.c=p.streak.d==y?p.streak.c+1:1;p.streak.d=t}}
function checkBadges(){const p=P();touchStreak(p);const lv=level(p.pts);if((p.lv||1)<lv){p.lv=lv;saveP(p);setTimeout(()=>toast("ارتفع مستواك! المستوى "+toAr(lv)+": "+lvTitle(lv),true),700)}else if(!p.lv){p.lv=lv}const has=b=>p.badges.includes(b),n=doneCount(p),got=[];
 const t={first:n>=1,ten:n>=10,fifty:n>=50,surah:!!(surahs&&surahs.some(s=>(p.done[s.number]||[]).length>=s.numberOfAyahs)),streak3:p.streak.c>=3,letters5:p.letters.length>=5,letters28:p.letters.length>=28,vids3:p.vids.length>=3,pts100:p.pts>=100,teacher:p.teacher>0,quiz1:!!(p.quiz&&p.quiz.played>=1),quizp:!!(p.quiz&&p.quiz.perfect>=1),goal3:(p.goals||0)>=3};
 for(const k in t)if(t[k]&&!has(k)){p.badges.push(k);got.push(k)}
 saveP(p);got.forEach(k=>{const b=BADGES.find(x=>x[0]==k);toast("شارة جديدة: "+b[1],true)})}
function toast(msg,big){let t=$("#toast");if(!t){t=document.createElement("div");t.id="toast";document.body.append(t)}
 t.className=big?"big show":"show";t.innerHTML=`<span class="st">${svg("star",big?30:22,"currentColor")}</span><b>${esc(msg)}</b>`;
 if(big)confetti();clearTimeout(t._t);t._t=setTimeout(()=>t.className="",big?2800:1800)}
function confetti(){const c=document.createElement("div");c.className="confetti";const cols=["#d4af5a","#2e7d32","#1565c0","#ad1457","#ef6c00","#8e24aa"];
 for(let i=0;i<40;i++){const s=document.createElement("i");s.style.cssText=`left:${Math.random()*100}%;background:${cols[i%6]};animation-delay:${Math.random()*.4}s;animation-duration:${1.4+Math.random()}s`;c.append(s)}
 document.body.append(c);setTimeout(()=>c.remove(),2600)}
const praise=()=>toast(PRAISE[Math.floor(Math.random()*PRAISE.length)].replace("{n}",user.name));
function markAyah(s,a,pts){const p=P();p.done[s]=p.done[s]||[];if(!p.done[s].includes(a)){p.done[s].push(a);bumpDay(p);p.pts+=pts;saveP(p);
 const si=surahs&&surahs.find(x=>x.number==s);if(si&&p.done[s].length>=si.numberOfAyahs){addPts(20);toast("ما شاء الله! ختمت سورة "+si.name.replace(/^سُورَةُ\s*/,""),true)}else{if(p.pts%5==0||pts>1)praise()}checkBadges();return true}return false}
function setLast(s,a){const p=P();p.last={s,a};saveP(p)}
/* ---------- content (admin-managed) ---------- */
const CT=()=>LS.g("content",{ayah:[],letters:{}});
const ytid=u=>{const m=String(u).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);return m?m[1]:(/^[A-Za-z0-9_-]{11}$/.test(u)?u:null)};
const ayahVids=(s,a)=>CT().ayah.filter(v=>v.s==s&&v.a==a);
const surahVids=s=>(SURAH_VIDEOS[s]||[]);
const letterVid=l=>CT().letters[l]||LETTER_VIDEOS[l];
/* ---------- layout ---------- */
const TABS=[["home","home","الرئيسية"],["quran","quran","القرآن"],["tafsir","tafsir","التفسير"],["tajweed","tajweed","التجويد"],["me","star","نجومي"]];
function view(title,html,tab){stopAudio(true);document.body.classList.remove("wachat");$("#title").textContent=title;app.innerHTML=html;$("#tabs").innerHTML=tab===null?"":TABS.map(t=>`<button class="${tab==t[0]?"on":""}" onclick="go('${t[0]}')"><i>${svg(t[1],24)}</i>${t[2]}</button>`).join("");window.scrollTo(0,0);hud()}
function hud(){const el=$("#hud");if(!user||user.role!="student"){if(el)el.remove();return}const p=P();let h=el;if(!h){h=document.createElement("div");h.id="hud";h.onclick=()=>go("me");$("header").after(h)}h.innerHTML=`<span>${svg("star",16,"currentColor")} ${toAr(p.pts)} نقطة</span><span>المستوى ${toAr(level(p.pts))}</span><span>${toAr(p.streak.c||0)} يوم متتالي</span>`}
$("#back").onclick=()=>history.back();
$("#logout").onclick=()=>{SB.signOut();user=null;LS.s("user",null);go("login")};
function sheet(html){let s=$("#sheet");if(!s){s=document.createElement("div");s.id="sheet";document.body.append(s)}s.innerHTML=`<div class="bk" onclick="closeSheet()"></div><div class="pn"><button class="x" onclick="closeSheet()">×</button>${html}</div>`;s.className="open"}
function closeSheet(){const s=$("#sheet");if(s){s.className="";s.innerHTML=""}}
function vframe(id){return `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1" allow="autoplay;encrypted-media;picture-in-picture;fullscreen" allowfullscreen></iframe></div>`}
function watched(id){const p=P();if(!p.vids.includes(id)){p.vids.push(id);p.pts+=2;saveP(p);checkBadges();hud()}}
function playVideo(id,title){watched(id);sheet(`<h3>${esc(title||"")}</h3>${vframe(id)}`)}
/* ---------- routing ---------- */
async function route(){
 const [r,a,b]=(location.hash.slice(1)||"home").split("/");
 $("#logout").style.visibility=user?"visible":"hidden";
 if(!user||r=="login"){if(r!="login"&&location.hash.length>1)LS.s("pend",location.hash.slice(1));return login()}
 if(!R.cl){R.cl=1;if(user.uid)loadContent().then(()=>{});}
 if(r!="chat")clearInterval(R.pt);bellPoll();
 if(user.role=="admin"&&!["admin","adminreq","chats","chat","notifs","cert","join","logout"].includes(r))return admin();
 if(user.role=="teacher"&&!["tchome","chats","chat","notifs","cert","join","logout"].includes(r))return tchome();
 if(user.role=="supervisor"&&!["chats","chat","notifs","join","logout"].includes(r))return chatsView();
 if(user.role=="student"&&r=="tchome")return home();
 await getSurahs().catch(()=>{});
 ({home,quran:()=>a=='list'?quranList():a=='mushaf'?mushaf(b?+b:(+LS.g('mpage',1)||1)):a?reader(+a,b?+b:null):quranChoose(),tafsir:()=>a?tafsirPage(+a):tafsirList(),tajweed:()=>a?lesson(a):tajList(),teacher,game,me:profile,admin,adminreq:()=>reqDetail(a),tchome,chats:chatsView,chat:()=>chatView(a),notifs:notifsView,cert:()=>certView(a),join:()=>joinRoute(a)}[r]||home)()}
window.onhashchange=()=>{closeSheet();route()};
/* ---------- login ---------- */
function nxt(d){const p=LS.g("pend",null);LS.s("pend",null);return p||d}
function login(mode){const adminMode=mode===true||mode==="admin";
 $("#tabs").innerHTML="";const h=$("#hud");if(h)h.remove();
 if(!mode)return view("نور القرآن",`<section class="hero"><div class="hello">أهلاً بك</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><p>منصة تعليم القرآن الكريم وعلومه للأطفال</p></section><h2 class="sec">من أنت؟ اختر دورك</h2><div class="grid"><div class="tile t1" id="r_stu"><div class="ic" style="font-size:34px">🎒</div><b>طالب</b><small>ابدأ التعلّم</small></div><div class="tile t2" id="r_tch"><div class="ic" style="font-size:34px">👨‍🏫</div><b>معلم</b><small>دخول أو تسجيل</small></div><div class="tile t3" id="r_sup"><div class="ic" style="font-size:34px">🛡️</div><b>مشرف</b><small>دخول المشرفين</small></div><div class="tile t4" id="r_adm"><div class="ic" style="font-size:34px">⚙️</div><b>مدير</b><small>لوحة الإدارة</small></div></div><small style="color:#888;display:block;text-align:center;margin:10px">${SNOTE}</small>`,null),
  $("#r_stu").onclick=()=>login("stu"),$("#r_tch").onclick=()=>loginT(),$("#r_sup").onclick=()=>loginT("sup"),$("#r_adm").onclick=()=>login("admin"),undefined;
 view("نور القرآن",`<section class="hero"><div class="hello">أهلاً بك</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><p>منصة تعليم القرآن الكريم وعلومه للأطفال</p></section>`+(adminMode?
 `<div class="card"><h2>دخول المدير</h2><input id="ae" type="text" autocapitalize="none" autocomplete="username" placeholder="اسم المستخدم أو البريد" dir="ltr"><input id="ap" type="password" placeholder="كلمة السر" dir="ltr"><button class="btn" id="ago">دخول</button><button class="btn alt" id="aback">رجوع</button><div id="lerr" style="color:#c62828"></div></div>`:
 `<div class="card">${segBar()}<input id="nm" placeholder="اكتب اسمك"><input id="pw" type="password" placeholder="كلمة السر (٦ أحرف أو أرقام على الأقل)" dir="ltr">
 <button class="btn" id="go">ابدأ رحلتي</button><button class="btn alt" id="bk0">رجوع</button><div id="lerr" style="color:#c62828"></div>
 <small style="color:#888;display:block">${SNOTE}</small><small style="color:#888">أول مرة؟ اضغط «حساب جديد» واكتب اسمك وكلمة سر تختارها. لديك حساب؟ اضغط «دخول». تقدّمك يُحفظ ويظهر على أي جهاز.</small></div>`),null);
 const err=m=>{$("#lerr").textContent=m};
 if(adminMode){$("#aback").onclick=()=>login();$("#ago").onclick=async()=>{err("");try{const j=await SB.signIn((v=>v.includes("@")?v:v.toLowerCase()+"@noorquran.app")($("#ae").value.trim()),$("#ap").value);const pr=await SB.q("/rest/v1/profiles?select=name,role&id=eq."+j.user.id);if(!pr[0]||pr[0].role!="admin"){SB.signOut();return err("هذا الحساب ليس مديراً")}user={name:"المدير",role:"admin",uid:j.user.id};LS.s("user",user);go(nxt("admin"))}catch(e){err("بيانات الدخول غير صحيحة")}};return}
 $("#bk0").onclick=()=>login();
 let up=false;const setM=u=>{up=u;$("#m_in").className=u?"":"on";$("#m_up").className=u?"on":"";$("#go").textContent=u?"إنشاء الحساب":"دخول";err("")};$("#m_in").onclick=()=>setM(false);$("#m_up").onclick=()=>setM(true);setM(false);
 $("#go").onclick=async()=>{err("");const n=$("#nm").value.trim(),p=$("#pw").value;if(!n)return err("اكتب اسمك");if(p.length<6)return err("كلمة السر لازم ٦ على الأقل");
  const em=SB.stuEmail(n),b=$("#go");b.disabled=true;err("جاري التحقق...");const ex=await nameExists(em);let j;
  try{
   if(up){if(ex===true){b.disabled=false;return err("هذا الاسم مسجّل بالفعل. اضغط «دخول» بدلاً من إنشاء حساب جديد.")}
    try{j=await SB.signUp(em,p,n)}catch(e2){b.disabled=false;return err(/registered|exists/i.test(e2.message)?"هذا الاسم مسجّل بالفعل. اضغط «دخول».":"تعذر إنشاء الحساب: "+e2.message)}}
   else{if(ex===false){b.disabled=false;return err("هذا المستخدم غير موجود. تأكد من كتابة الاسم، أو اضغط «حساب جديد» لإنشاء حساب.")}
    try{j=await SB.signIn(em,p)}catch(e){b.disabled=false;return err(e.status==400||e.status==401?"كلمة السر غير صحيحة":"تعذر الاتصال، حاول مرة أخرى")}}
  }catch(e){b.disabled=false;return err("تعذر الاتصال، حاول مرة أخرى")}
  err("");user={name:n,role:"student",uid:j.user.id};LS.s("user",user);await pullProg();await loadContent();const pp=P();touchStreak(pp);saveP(pp);go(nxt("home"))}}
/* ---------- home ---------- */
function home(){const p=P(),l=p.last,si=l&&surahs&&surahs.find(x=>x.number==l.s);
 view("نور القرآن",`<section class="hero"><div class="hello">السلام عليكم يا ${esc(user.name)}</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>
 ${si?`<button class="btn gold" onclick="go('quran/${l.s}/${l.a}')">أكمل من حيث توقفت: ${si.name.replace(/^سُورَةُ\s*/,"")} آية ${toAr(l.a)}</button>`:`<button class="btn gold" onclick="go('quran/1/1')">ابدأ القراءة الآن</button>`}</section>
 <h2 class="sec">ماذا تريد أن تتعلّم؟</h2><div class="grid">
 <div class="tile t1" onclick="go('quran')"><div class="ic">${svg("quran",34)}</div><b>القرآن الكريم</b><small>آية آية بالصوت والألوان</small></div>
 <div class="tile t2" onclick="go('tafsir')"><div class="ic">${svg("tafsir",34)}</div><b>التفسير واللطائف</b><small>تفسير وفيديوهات</small></div>
 <div class="tile t3" onclick="go('tajweed')"><div class="ic">${svg("tajweed",34)}</div><b>أحكام التجويد</b><small>المخارج حرفاً حرفاً</small></div>
 <div class="tile t4" onclick="go('teacher')"><div class="ic">${svg("teacher",34)}</div><b>اطلب معلماً</b><small>حلقة أونلاين</small></div>
 <div class="tile t1" onclick="go('chats')"><div class="ic">💬</div><b>محادثاتي</b><small>مع معلمك والحصص</small></div></div>
 <div class="card dgoal"><div class="row"><div class="gl">${svg("check",26)}</div><div style="flex:1"><b>هدف اليوم: ${toAr(Math.min(GOAL,(p.day&&p.day.d==today()?p.day.n:0)))} من ${toAr(GOAL)} آيات</b><div class="bar"><i style="width:${Math.min(100,(p.day&&p.day.d==today()?p.day.n:0)/GOAL*100)}%"></i></div><small>أكمل ${toAr(GOAL)} آيات اليوم وخذ ٥ نقاط هدية</small></div></div></div>
 <div class="card goal" onclick="go('game')"><div class="row"><div class="gl">${svg("star",26)}</div><div style="flex:1"><b>تحدّي الكلمات</b><small>أي كلمة ناقصة في الآية؟ العب واجمع النجوم</small></div></div></div>
 <div class="card goal" onclick="go('me')"><div class="row"><div class="gl">${svg("trophy",28)}</div><div style="flex:1"><b>إنجازاتي</b><div class="bar"><i style="width:${Math.min(100,doneCount(p)*2)}%"></i></div><small>${toAr(doneCount(p))} آية · ${toAr(p.badges.length)} شارة من ${toAr(BADGES.length)}</small></div></div></div>`,"home")}
/* ---------- quran list + ayah search ---------- */
async function quranList(){const p=P();
 view("القرآن الكريم",`<div class="card"><h2>ابحث عن آية</h2><div class="row"><input id="aq" placeholder="اكتب كلمات من الآية، أو رقم مثل ٢:٢٥٥" style="flex:1"><button class="btn" id="ab" style="width:auto;padding:13px 18px">${svg("search",20)}</button></div><div id="ar"></div></div>
 <input id="q" placeholder="ابحث عن سورة..."><div id="ls"></div>`,"quran");
 const s=surahs||[];const draw=()=>{const q=strip($("#q").value.trim());$("#ls").innerHTML=s.filter(x=>!q||strip(x.name).includes(q)||x.englishName.toLowerCase().includes(q.toLowerCase())||String(x.number)==q).map(x=>{const d=(p.done[x.number]||[]).length,pc=Math.round(d/x.numberOfAyahs*100);return `<div class="surah" onclick="go('quran/${x.number}')"><div class="n">${toAr(x.number)}</div><div style="flex:1"><div class="nm">${x.name}</div><div class="bar sm"><i style="width:${pc}%"></i></div></div><small>${d?toAr(d)+"/":""}${toAr(x.numberOfAyahs)} آية</small></div>`}).join("")};
 $("#q").oninput=draw;draw();
 const doSearch=async()=>{const raw=$("#aq").value.trim().replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d));const box=$("#ar");if(!raw)return;
  const m=raw.match(/^(\d{1,3})\s*[:\/\s]\s*(\d{1,3})$/);if(m){const si=s.find(x=>x.number==+m[1]);if(si&&+m[2]>=1&&+m[2]<=si.numberOfAyahs)return go(`quran/${m[1]}/${m[2]}`);box.innerHTML='<small>رقم غير صحيح</small>';return}
  box.innerHTML="<small>جاري البحث...</small>";
  try{const r=await jget("search/"+encodeURIComponent(strip(raw))+"/all/quran-simple-clean");
   if(!r||!r.matches)return box.innerHTML="<small>لا توجد نتائج</small>";
   box.innerHTML=`<small>${toAr(r.count)} نتيجة</small>`+r.matches.slice(0,25).map(x=>`<div class="hit" onclick="go('quran/${x.surah.number}/${x.numberInSurah}')"><b>${x.surah.name.replace(/^سُورَةُ\s*/,"")} · ${toAr(x.numberInSurah)}</b><div>${esc(x.text.replace(/^\uFEFF/,"")).slice(0,140)}</div></div>`).join("")}catch(e){box.innerHTML="<small>تعذر البحث الآن</small>"}};
 $("#ab").onclick=doSearch;$("#aq").onkeydown=e=>{if(e.key=="Enter")doSearch()}}

function quranChoose(){view("القرآن الكريم",`<div class="card center"><h2>إزاي تحب تقرأ؟</h2><small>اختر نوع المصحف</small></div>
 <div class="mode" onclick="go('quran/mushaf')"><i>${svg("play",34,"currentColor")}</i><div><b>مصحف سماعي</b><small>صفحة المصحف كاملة، تسمعها أو تقرأها على طول</small></div></div>
 <div class="mode" onclick="go('quran/list')"><i>${svg("star",34,"currentColor")}</i><div><b>مصحف تعليمي</b><small>آية آية مع التجويد والفيديوهات والنقاط</small></div></div>`,"quran")}
async function mushaf(pg){pg=Math.max(1,Math.min(604,pg||1));LS.s("mpage",pg);
 view("المصحف السماعي",`<div id="mb" class="center card">جاري التحميل...</div>`,"quran");
 let d;try{d=await jget(`page/${pg}/quran-uthmani`)}catch(e){$("#mb").textContent="تعذر التحميل، تأكد من الإنترنت";return}
 const ay=d.ayahs;let h="",last=0;
 ay.forEach((x,i)=>{if(x.surah.number!=last){last=x.surah.number;h+=`<div class="msur">${x.surah.name}</div>`;if(x.numberInSurah==1&&last!=1&&last!=9)h+=`<div class="bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`}
  let t=x.text;if(x.numberInSurah==1&&last!=1&&last!=9)t=t.replace(/^[^ ]+ [^ ]+ [^ ]+ [^ ]+ /,"");
  h+=`<span class="may" id="my${i}" onclick="mPlay(${i},true)">${esc(t)} <span class="mn">﴿${toAr(x.numberInSurah)}﴾</span></span> `});
 M={pg,ay,i:0,on:false};
 $("#mb").className="";$("#mb").innerHTML=`<div class="mnav"><button class="chip" onclick="go('quran/mushaf/${pg+1}')" ${pg>=604?"disabled":""}>‹ التالية</button><span>صفحة ${toAr(pg)} من ${toAr(604)}</span><button class="chip" onclick="go('quran/mushaf/${pg-1}')" ${pg<=1?"disabled":""}>السابقة ›</button></div>
 <div class="mpage">${h}</div>
 <div class="ctrl"><button class="cb big" id="mpp" onclick="mToggle()">${svg("play",34,"currentColor")}</button></div>
 <div class="card"><div class="row"><select id="rec" style="flex:1">${RECITERS.map(r=>`<option value="${r.id}" ${r.id==LS.g("rec",RECITERS[0].id)?"selected":""}>${r.n}</option>`).join("")}</select><input id="jp" type="number" min="1" max="604" placeholder="رقم الصفحة" style="width:110px" onchange="go('quran/mushaf/'+this.value)"></div></div>`;
 $("#rec").onchange=e=>LS.s("rec",e.target.value)}
let M={};
function mPlay(i,user){if(!M.ay||i>=M.ay.length){M.on=false;mPP(false);if(M.pg<604&&user!==2&&M.cont)go('quran/mushaf/'+(M.pg+1));return}
 M.i=i;M.on=true;document.querySelectorAll(".may.cur").forEach(e=>e.classList.remove("cur"));const el=$("#my"+i);if(el){el.classList.add("cur");el.scrollIntoView({block:"center",behavior:"smooth"})}
 const x=M.ay[i];audio.src=recSrc(x.surah.number,x.numberInSurah);audio.onended=()=>mPlay(M.i+1);audio.play().catch(()=>{});mPP(true)}
function mToggle(){if(M.on&&!audio.paused){audio.pause();mPP(false)}else if(M.on&&audio.src){audio.play();mPP(true)}else mPlay(M.i||0)}
function mPP(p){const b=$("#mpp");if(b)b.innerHTML=p?svg("pause",34,"currentColor"):svg("play",34,"currentColor")}
/* ---------- tajweed text ---------- */
function tj(t,on){if(!on)return esc(t.replace(/\[[a-z]+(?::\d+)?\[([^\]]*)\]/g,"$1"));
 return esc(t).replace(/\[([a-z])(?::\d+)?\[([^\]]*)\]/g,(m,c,x)=>TAJ[c]&&!"shl".includes(c)?`<span class="tj tj-${c}" onclick="ruleTip(event,'${c}')">${x}</span>`:`<span class="tj-${c}">${x}</span>`)}
function ruleStrip(t){const seen=[];(t.match(/\[([a-z])(?::\d+)?\[/g)||[]).forEach(m=>{const c=m[1];if(TAJ[c]&&!"shl".includes(c)&&!seen.includes(c))seen.push(c)});
 return seen.length?`<div class="rstrip"><small>أحكام التجويد في هذه الآية:</small>${seen.map(c=>`<span class="rchip" style="--c:${TAJ[c][1]}" onclick="flashRule('${c}')">${TAJ[c][0]}</span>`).join("")}</div>`:`<div class="rstrip"><small>لا توجد أحكام ملوّنة في هذه الآية</small></div>`}
function flashRule(c){document.querySelectorAll("#stage .tj-"+c).forEach(e=>{e.classList.remove("hl");void e.offsetWidth;e.classList.add("hl")})}
function ruleTip(e,c){e.stopPropagation();let t=$("#tip");if(!t){t=document.createElement("div");t.id="tip";document.body.append(t)}
 t.textContent=TAJ[c][0];t.style.background=TAJ[c][1];const r=e.target.getBoundingClientRect();t.style.top=(window.scrollY+r.top-44)+"px";t.style.left=Math.max(8,Math.min(innerWidth-170,r.left-60))+"px";t.className="show";clearTimeout(t._t);t._t=setTimeout(()=>t.className="",3500)}
/* ---------- reader: one ayah at a time ---------- */
const cache={};
async function loadSurah(n){if(!cache[n])cache[n]=await jget(`surah/${n}/quran-tajweed`);return cache[n]}
function stopAudio(silent){audio.pause();audio.onended=null;R.auto=false;const p=$("#player");if(p)p.remove()}
async function reader(n,a){
 const si=surahs.find(x=>x.number==n);view(si.name,`<div id="rb" class="center">جاري التحميل...</div>`,"quran");
 const d=await loadSurah(n);R={n,a:a||(P().done[n]?Math.min(si.numberOfAyahs,(P().done[n].length||0)+1):1),max:d.numberOfAyahs,auto:false,rep:false};
 if(R.a>R.max)R.a=R.max;drawAyah(d,"in")}
function ayahHTML(d){const n=R.n,a=R.a,x=d.ayahs[a-1],on=LS.g("tj",true),rec=LS.g("rec",RECITERS[0].id),p=P(),done=(p.done[n]||[]).includes(a);
 let t=x.text;if(a==1&&n!=1&&n!=9)t=t.replace(/^[^ ]+ [^ ]+ [^ ]+ [^ ]+ /,"");
 const sv=surahVids(n),av=ayahVids(n,a),nv=sv.length+av.length;
 return `<div class="prog"><div class="dots">${Array.from({length:Math.min(R.max,30)},(_,i)=>{const idx=R.max>30?Math.round(i*(R.max-1)/29)+1:i+1;return `<i class="${(p.done[n]||[]).includes(idx)?"d":""} ${idx<=a&&idx>a-1?"c":""}"></i>`}).join("")}</div><small>الآية ${toAr(a)} من ${toAr(R.max)}</small></div>
 ${a==1&&n!=1&&n!=9?`<div class="bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`:""}
 <div class="stage ${t.length>190?"xl":t.length>110?"lg":""}" id="stage"><div class="t">${tj(t,on)}</div><div class="num">﴿${toAr(a)}﴾</div>${on?ruleStrip(t):""}${done?`<div class="dn">${svg("check",18)} قرأتها</div>`:""}</div>
 <div class="ctrl"><button class="cb" onclick="step(-1)" ${a<=1?"disabled":""}>${svg("next",26)}</button><button class="cb big" id="pp" onclick="togglePlay()">${svg("play",34,"currentColor")}</button><button class="cb" onclick="step(1)" ${a>=R.max?"disabled":""}>${svg("prev",26)}</button></div>
 <div class="row chips"><button class="chip ${R.rep?"on":""}" onclick="R.rep=!R.rep;redraw()">${svg("repeat",16)} تكرار</button><button class="chip ${R.auto?"on":""}" onclick="toggleAuto()">قراءة متتابعة</button><button class="chip ${on?"on":""}" onclick="LS.s('tj',${!on});redraw()">ألوان التجويد</button>
 <button class="chip vid ${nv?"has":""}" onclick="ayahSheet()">${svg("video",16)} ${av.length?"فيديو لهذه الآية":nv?"فيديوهات السورة":"التفسير"}${nv?` <span class="cnt">${toAr(nv)}</span>`:""}</button></div>
  <button class="btn ${done?"alt":""}" onclick="iRead()">${done?"قرأتها من قبل":"أنا قرأتها وأتقنتها"}</button>
 <div class="card"><div class="row"><select id="rec" style="flex:1">${RECITERS.map(r=>`<option value="${r.id}" ${r.id==rec?"selected":""}>${r.n}</option>`).join("")}</select><input id="jmp" type="number" min="1" max="${R.max}" placeholder="اذهب لآية" style="width:110px" onchange="jump(this.value)"></div></div>`}
async function drawAyah(d,anim){d=d||await loadSurah(R.n);const rb=$("#rb");rb.className="";rb.innerHTML=ayahHTML(d);if(anim){const s=$("#stage");s.classList.add(anim)}
 $("#rec").onchange=e=>{LS.s("rec",e.target.value)};setLast(R.n,R.a);$("#title").textContent=surahs.find(x=>x.number==R.n).name}
async function redraw(){drawAyah(null)}
function step(dlt){const na=R.a+dlt;if(na<1||na>R.max)return false;R.a=na;audio.pause();drawAyah(null,dlt>0?"in":"inb").then(()=>{if(R.auto)playCur()});return true}
function jump(v){v=+v;if(v>=1&&v<=R.max){R.a=v;audio.pause();R.auto=false;drawAyah(null,"in")}}
function playCur(){audio.src=recSrc(R.n,R.a,1);audio.onended=onEnd;audio.play().catch(()=>{});setPP(true)}
function setPP(p){const b=$("#pp");if(b)b.innerHTML=svg(p?"pause":"play",34,"currentColor")}
function togglePlay(){if(!audio.paused&&audio.src.includes(pad(R.n)+pad(R.a))){audio.pause();setPP(false)}else playCur()}
function toggleAuto(){R.auto=!R.auto;if(R.auto)playCur();redraw()}
function onEnd(){markAyah(R.n,R.a,2);hud();if(R.rep){playCur();return}
 if(R.auto&&R.a<R.max){step(1)}else{setPP(false);if(R.a<R.max)setTimeout(()=>{const c=document.querySelector(".ctrl .cb:last-child");c&&c.classList.add("nudge")},100)}}
function iRead(){if(markAyah(R.n,R.a,1)){hud();redraw();}else{toast("ما شاء الله، قرأتها من قبل")}if(R.a<R.max)setTimeout(()=>step(1),900)}
function ayahSheet(){const n=R.n,a=R.a,av=ayahVids(n,a),sv=surahVids(n);
 jget(`ayah/${n}:${a}/ar.muyassar`).then(t=>{const el=$("#tf");if(el)el.textContent=t.text}).catch(()=>{});
 sheet(`<h3>${surahs.find(x=>x.number==n).name} · آية ${toAr(a)}</h3><div class="tafsir" id="tf">جاري تحميل التفسير...</div>
 ${av.length?`<h4>فيديوهات لهذه الآية</h4>`+av.map(v=>vitem(v)).join(""):""}
 ${sv.length?`<h4>فيديوهات هذه السورة (تفسير ولطائف)</h4>`+sv.map(v=>vitem(v)).join(""):(!av.length?`<small>لا توجد فيديوهات لهذه السورة بعد. المدير يقدر يضيف.</small>`:"")}
 <div id="vp"></div>`)}
const vitem=v=>`<div class="vcard" onclick="inl('${v.id}')"><span class="pl">${svg("play",14,"currentColor")}</span><span>${esc(v.t)}<small class="k">${v.k=="lataif"?"لطائف":v.k=="tafsir"?"تفسير":""}</small></span></div>`;
function inl(id){watched(id);const b=$("#vp");b.innerHTML=vframe(id);b.scrollIntoView({behavior:"smooth",block:"center"})}
/* ---------- tafsir ---------- */
function tafsirList(){view("التفسير واللطائف",`<div class="hero small"><div class="bism" style="font-size:24px">التفسير واللطائف</div><p>اقرأ تفسير كل آية وشاهد فيديوهات يوتيوب داخل المنصة</p></div><input id="q" placeholder="ابحث عن سورة..."><div id="ls"></div>`,"tafsir");
 const draw=()=>{const q=strip($("#q").value.trim());$("#ls").innerHTML=surahs.filter(x=>!q||strip(x.name).includes(q)).map(x=>{const c=surahVids(x.number).length+CT().ayah.filter(v=>v.s==x.number).length;return `<div class="surah" onclick="go('tafsir/${x.number}')"><div class="n">${toAr(x.number)}</div><div class="nm" style="flex:1">${x.name}</div>${c?`<span class="vb">${svg("video",16)} ${toAr(c)}</span>`:""}</div>`}).join("")};$("#q").oninput=draw;draw()}
async function tafsirPage(n){const si=surahs.find(x=>x.number==n);view("تفسير "+si.name.replace(/^سُورَةُ\s*/,""),"جاري التحميل...","tafsir");
 const id=LS.g("tf","ar.muyassar");const [t,tf]=await Promise.all([loadSurah(n),jget(`surah/${n}/${id}`)]);const sv=surahVids(n);
 app.innerHTML=`<div class="card"><h2>فيديوهات السورة (تفسير ولطائف)</h2>${sv.length?sv.map(vitem).join("")+'<div id="vp"></div>':"<small>لا توجد فيديوهات لهذه السورة بعد.</small>"}</div>
 <select id="tf">${TAFSIRS.map(x=>`<option value="${x[0]}" ${x[0]==id?"selected":""}>${x[1]}</option>`).join("")}</select>`+
 t.ayahs.map((x,i)=>{const av=ayahVids(n,x.numberInSurah);return `<div class="ayah"><div class="t sm">${tj(x.text,false)} ﴿${toAr(x.numberInSurah)}﴾</div><div class="tafsir">${esc(tf.ayahs[i].text)}</div><div class="row" style="margin-top:8px">${av.length?`<button class="chip vid has" onclick="playVideo('${av[0].id}','${esc(av[0].t).replace(/'/g,"")}')">${svg("video",16)} فيديو لهذه الآية <span class="cnt">${toAr(av.length)}</span></button>`:""}<button class="chip" onclick="go('quran/${n}/${x.numberInSurah}')">اقرأها</button></div></div>`}).join("");
 $("#tf").onchange=e=>{LS.s("tf",e.target.value);tafsirPage(n)}}
/* ---------- tajweed ---------- */
function tajList(){const p=P();view("أحكام التجويد",`<section class="hero small"><div class="bism" style="font-size:24px">أحكام التجويد</div><p>اضغط على أي حرف لتشاهد فيديو تعليمه</p></section>`+LESSONS.map(l=>`<div class="tile lt" onclick="go('tajweed/${l.k}')"><div class="gl">${l.ic}</div><div><b>${l.t}</b><small>${l.d}</small>${l.k=="makh"?`<div class="bar sm"><i style="width:${Math.round(p.letters.length/28*100)}%"></i></div>`:""}</div></div>`).join(""),"tajweed")}
function lesson(k){const l=LESSONS.find(x=>x.k==k);if(k=="makh")return makharij(l);
 view(l.t,`<div class="lesson"><div class="gl big">${l.ic}</div><h2>${l.t}</h2><p>${l.d}</p>${(l.pts||[]).map(p=>`<span class="pill">${noE(p)}</span>`).join("")}</div><h2 class="sec">فيديوهات الدرس</h2>${l.v.map(v=>`<div class="vcard" onclick="inl('${v.id}')"><span class="pl">${svg("play",14,"currentColor")}</span><span>${esc(v.t)}</span></div>`).join("")}<div id="vp"></div>`,"tajweed")}
function makharij(l){const p=P();
 view(l.t,`<div class="lesson"><div class="gl big">${l.ic}</div><h2>مخارج الحروف</h2><p>اضغط على الحرف لتشاهد فيديو خاص بهذا الحرف فقط. الحرف الذي شاهدته يتلوّن بالأخضر.</p><div class="bar"><i style="width:${Math.round(p.letters.length/28*100)}%"></i></div><small>${toAr(p.letters.length)} من ٢٨ حرفاً</small></div>`+
 AREAS.map(a=>`<div class="card"><b>${a[0]}</b> <small>${a[1]}</small><div class="lgrid">${a[2].map(c=>`<button class="lt ${p.letters.includes(c)?"seen":""}" onclick="letter('${c}')">${c}</button>`).join("")}</div></div>`).join(""),"tajweed")}
function letter(c){const v=letterVid(c);if(!v)return toast("لا يوجد فيديو لهذا الحرف بعد");const p=P();let first=false;if(!p.letters.includes(c)){p.letters.push(c);p.pts+=3;first=true;saveP(p)}
 watched(v.id);sheet(`<div class="lbig">${c}</div><h3>حرف ${LNAMES[c]}</h3>${vframe(v.id)}<small>${esc(v.t)}</small>`);
 if(first){checkBadges();hud();praise()}const btn=[...document.querySelectorAll(".lgrid .lt")].find(b=>b.textContent==c);if(btn)btn.classList.add("seen")}
/* ---------- teacher ---------- */
function teacher(){view("طلب معلم أونلاين",`<div class="card"><h2>املأ البيانات وعندما يقبل معلم طلبك تفتح لك محادثة داخل المنصة</h2>
 <input id="t_name" placeholder="اسم الطالب"><input id="t_age" type="number" placeholder="السن">
 <select id="t_g"><option value="">النوع</option><option>ذكر</option><option>أنثى</option></select>
 <select id="t_mem"><option value="">حافظ لحد فين؟</option><option>لا يحفظ شيئاً</option>${surahs.map(s=>`<option>${s.name.replace(/^سُورَةُ\s*/,"")}</option>`).join("")}<option>جزء عمّ كاملاً</option><option>أكثر من ٥ أجزاء</option><option>القرآن كاملاً</option></select>
 <select id="t_lv"><option value="">مستوى التمكن</option>${LEVELS.map(x=>`<option>${x}</option>`).join("")}</select>
 <input id="t_ph" type="tel" placeholder="رقم الهاتف (يراه المدير فقط)" dir="ltr"><b>الأوقات المناسبة للحصة (اختر وقتاً واحداً على الأقل)</b><input id="t_s1" type="datetime-local"><input id="t_s2" type="datetime-local"><input id="t_s3" type="datetime-local"><textarea id="t_nt" rows="2" placeholder="ملاحظات (اختياري)"></textarea>
 <button class="btn" id="t_go">إرسال الطلب</button></div>`,"home");
 $("#t_go").onclick=async()=>{const r={name:$("#t_name").value,age:$("#t_age").value,g:$("#t_g").value,mem:$("#t_mem").value,lv:$("#t_lv").value,ph:$("#t_ph").value,nt:$("#t_nt").value};
  const sl=["t_s1","t_s2","t_s3"].map(i=>$("#"+i).value).filter(Boolean).map(x=>new Date(x).toISOString());if(hasContact(r.nt))return alert(BLK);if(!r.name||!r.age||!r.g||!r.mem||!r.lv||!r.ph||!sl.length)return alert("من فضلك أكمل كل البيانات واختر وقتاً واحداً على الأقل");if(hasPast(sl))return alert(PASTMSG);
  if(!user.uid)return alert("سجّل دخولك بحسابك أولاً");
  $("#t_go").disabled=true;
  try{await SB.q("/rest/v1/requests",{m:"POST",h:{Prefer:"return=minimal"},b:{user_id:user.uid,name:r.name,age:+r.age,gender:r.g,memorized:r.mem,level:r.lv,phone:r.ph,student_note:r.nt,by_name:user.name,status:"جديد",slots:sl}})}catch(e){$("#t_go").disabled=false;return alert("تعذر إرسال الطلب: "+e.message)}
  const p=P();p.teacher++;saveP(p);checkBadges();
  app.innerHTML=`<div class="ok"><div class="gl big" style="margin:auto">${svg("check",40)}</div><h2>تم إرسال طلبك</h2>عندما يقبل معلم طلبك ستجد محادثة باسمك في «محادثاتي» وتختار فيها مواعيد الحصص.<button class="btn" onclick="go('chats')">محادثاتي</button></div>`}}
/* ---------- profile ---------- */
function profile(){const p=P();const lv=level(p.pts),nxt=lv*50;
 view("نجومي",`<section class="hero small"><div class="gl big" style="margin:0 auto 8px;background:#ffffff26">${esc(user.name[0])}</div><div class="bism" style="font-size:26px">${esc(user.name)}</div><p>المستوى ${toAr(lv)} · ${lvTitle(lv)}</p><div class="bar light"><i style="width:${(p.pts%50)/50*100}%"></i></div><small>${toAr(p.pts)} نقطة · باقي ${toAr(nxt-p.pts)} للمستوى التالي</small></section>
 <div class="stats"><div><b>${toAr(doneCount(p))}</b><small>آية</small></div><div><b>${toAr(p.letters.length)}</b><small>حرف</small></div><div><b>${toAr(p.vids.length)}</b><small>فيديو</small></div><div><b>${toAr(p.streak.c||0)}</b><small>يوم</small></div></div>
 <h2 class="sec">شاراتي</h2><div class="badges">${BADGES.map(b=>`<div class="bd ${p.badges.includes(b[0])?"on":""}"><div class="bi">${svg("star",30,p.badges.includes(b[0])?"currentColor":"none")}</div><b>${b[1]}</b><small>${b[2]}</small></div>`).join("")}</div>
 <h2 class="sec">تقدّمي في السور</h2>${surahs.filter(s=>(p.done[s.number]||[]).length).map(s=>{const d=p.done[s.number].length;return `<div class="surah" onclick="go('quran/${s.number}')"><div class="nm" style="flex:1">${s.name}<div class="bar sm"><i style="width:${Math.round(d/s.numberOfAyahs*100)}%"></i></div></div><small>${toAr(d)}/${toAr(s.numberOfAyahs)}</small></div>`}).join("")||"<div class='card'>ابدأ القراءة وستظهر سورك هنا.</div>"}`,"me")}

/* ---------- word challenge ---------- */
let G={};
const DEF=[[1,2],[1,3],[1,4],[1,5],[1,6],[112,2],[112,3],[112,4],[108,2],[108,3],[114,2],[114,3],[110,2],[110,3]];
function game(){const p=P();let pool=[];for(const s in p.done)(p.done[s]||[]).forEach(x=>{if(x>1||+s==1)pool.push([+s,x])});if(pool.length<5)pool=pool.concat(DEF);G={q:0,ok:0,n:5,pool,lock:false};nextQ()}
async function nextQ(){view("تحدّي الكلمات",`<div class="card center">جاري التحضير...</div>`,"home");
 for(let t=0;t<6;t++){const [s,a]=G.pool[Math.floor(Math.random()*G.pool.length)];let d;try{d=await loadSurah(s)}catch(e){return $("#app").innerHTML='<div class="card center">تعذر التحميل، تأكد من الإنترنت</div>'}
  const ay=d.ayahs[a-1];if(!ay)continue;const words=ay.text.replace(/\[[a-z]+(?::\d+)?\[([^\]]*)\]/g,"$1").split(/\s+/).filter(w=>strip(w).length>0);if(words.length<3)continue;
  const hi=Math.floor(Math.random()*words.length),right=words[hi],all=[];d.ayahs.forEach(y=>y.text.replace(/\[[a-z]+(?::\d+)?\[([^\]]*)\]/g,"$1").split(/\s+/).forEach(w=>{if(strip(w).length>1&&strip(w)!=strip(right)&&!all.some(z=>strip(z)==strip(w)))all.push(w)}));
  if(all.length<2)continue;all.sort(()=>Math.random()-.5);const opts=[right,all[0],all[1]].sort(()=>Math.random()-.5);
  G.cur={s,a,words,hi,right,opts};G.lock=false;return drawQ()}
 go("home")}
function drawQ(){const c=G.cur,si=surahs&&surahs.find(x=>x.number==c.s);
 view("تحدّي الكلمات",`<div class="card center"><small>السؤال ${toAr(G.q+1)} من ${toAr(G.n)} · ${si?si.name:""} آية ${toAr(c.a)}</small><div class="bar sm"><i style="width:${G.q/G.n*100}%"></i></div>
 <div class="qw">${c.words.map((w,i)=>i==c.hi?`<span class="blank" id="bl">؟؟؟</span>`:esc(w)).join(" ")}</div>
 <button class="btn alt" onclick="qListen()">${svg("play",20,"currentColor")} استمع للآية</button></div>
 <div class="opts">${c.opts.map((o,i)=>`<button class="btn opt" id="o${i}" onclick="pick(${i})">${esc(o)}</button>`).join("")}</div>`,"home")}
function qListen(){const c=G.cur;audio.pause();audio.src=recSrc(c.s,c.a);audio.onended=null;audio.play().catch(()=>{})}
function pick(i){if(G.lock)return;G.lock=true;const c=G.cur,ok=c.opts[i]==c.right,b=$("#o"+i);const bl=$("#bl");bl.textContent=c.right;bl.className="blank show";
 if(ok){G.ok++;b.classList.add("good");addPts(2);toast("أحسنت يا "+user.name+"!");praiseAudio()}else{b.classList.add("bad");c.opts.forEach((o,j)=>{if(o==c.right)$("#o"+j).classList.add("good")});toast("الكلمة الصحيحة: "+c.right)}
 setTimeout(()=>{G.q++;if(G.q>=G.n)endQ();else nextQ()},1500)}
function endQ(){const p=P();p.quiz=p.quiz||{played:0,perfect:0};p.quiz.played++;let bonus=0;if(G.ok==G.n){p.quiz.perfect++;bonus=5;p.pts+=5}saveP(p);checkBadges();hud();if(G.ok>=G.n-1)confetti();
 const stars=G.ok>=G.n?3:G.ok>=3?2:G.ok>=1?1:0;
 view("تحدّي الكلمات",`<div class="card center"><div class="stars">${[1,2,3].map(i=>`<span class="${i<=stars?"on":""}">${svg("star",44,i<=stars?"currentColor":"none")}</span>`).join("")}</div><h2>${G.ok==G.n?"ممتاز! كلها صح":G.ok>=3?"أحسنت!":"حاول مرة أخرى، ستنجح"}</h2><p>أجبت ${toAr(G.ok)} من ${toAr(G.n)} · +${toAr(G.ok*2+bonus)} نقطة</p><button class="btn" onclick="game()">العب مرة أخرى</button><button class="btn alt" onclick="go('home')">الرئيسية</button></div>`,"home")}
/* ---------- admin ---------- */
const mapReq=r=>({id:r.id,name:r.name||"",age:r.age,g:r.gender||"",mem:r.memorized||"",lv:r.level||"",ph:r.phone||"",nt:r.student_note||"",at:new Date(r.created_at).toLocaleString("ar"),st:r.status,note:r.note||"",by:r.by_name||"",uid:r.user_id,slots:r.slots||[],aslots:r.admin_slots||[]});
async function loadReqs(){try{const r=await SB.q("/rest/v1/requests?select=*&order=created_at.desc");R.reqs=r.map(mapReq);R.reqErr=null}catch(e){R.reqErr=e.message;R.reqs=R.reqs||[]}}
async function admin(){view("لوحة المدير",`<div class="card">جاري التحميل...</div>`,null);$("#tabs").innerHTML="";await loadReqs();await loadContent();adminView()}
function adminView(){const l=R.reqs||[],f=R.af||"الكل",tab=R.at||"req";
 const vis=l.filter(r=>f=="الكل"||r.st==f);
 view("لوحة المدير",`<button class="btn alt" onclick="go('chats')">كل المحادثات</button><div class="tabs2"><button class="${tab=="req"?"on":""}" onclick="R.at='req';adminView()">طلبات المعلمين (${toAr(l.length)})</button><button class="${tab=="ct"?"on":""}" onclick="R.at='ct';adminView()">إدارة المحتوى</button><button class="${tab=="tc"?"on":""}" onclick="R.at='us';adminView()">المستخدمون</button><button class="${tab=="rp"?"on":""}" onclick="R.at='rp';adminView()">التقارير</button></div>`+(R.reqErr?`<div class="card" style="color:#c62828">خطأ: ${esc(R.reqErr)}</div>`:"")+(tab=="req"?
 `<div class="row chips">${["الكل","جديد","تم التواصل","تم التعيين","مغلق"].map(s=>`<button class="chip ${f==s?"on":""}" onclick="R.af='${s}';adminView()">${s}</button>`).join("")}<button class="chip" onclick="admin()">تحديث</button></div>`+
 (vis.length?vis.map(r=>`<div class="req" onclick="go('adminreq/${r.id}')"><div class="gl">${esc(r.name[0]||"؟")}</div><div style="flex:1"><b>${esc(r.name)}</b><small>${esc(r.age)} سنة · ${esc(r.g)} · ${esc(r.lv)}</small><small>يحفظ: ${esc(r.mem)}</small><small dir="ltr" style="text-align:right">${esc(r.ph)}</small></div><span class="act" onclick="event.stopPropagation()"><a class="ic wa" href="${waLink(r.ph)}" target="_blank" rel="noopener">${svg("wa",20,"currentColor")}</a><a class="ic tel" href="tel:${telNum(r.ph)}">${svg("phone",20,"currentColor")}</a></span><span class="st st-${r.st=="جديد"?"n":r.st=="مغلق"?"c":"o"}">${r.st}</span></div>`).join(""):`<div class="card">لا توجد طلبات.</div>`):tab=="us"||tab=="rp"?`<div id="tcp" class="card">جاري التحميل...</div>`:contentAdmin()),null);$("#tabs").innerHTML="";if(tab=="us"||tab=="rp")(tab=="us"?usersPanel():reportsPanel()).then(h=>{const e=$("#tcp");if(e)e.outerHTML=h})}
function telNum(p){return String(p||"").replace(/[^\d+]/g,"")}
function waLink(p){let d=String(p||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);else if(d.length==8)d="968"+d;else if(d.startsWith("0"))d="968"+d.slice(1);return "https://wa.me/"+d}
async function reqDetail(id){if(!R.reqs)await loadReqs();const r=(R.reqs||[]).find(x=>x.id==id);if(!r)return admin();
 view("تفاصيل الطلب",`<div class="card"><h2>${esc(r.name)}</h2><table><tr><th>السن</th><td>${esc(r.age)}</td></tr><tr><th>النوع</th><td>${esc(r.g)}</td></tr><tr><th>حافظ لحد</th><td>${esc(r.mem)}</td></tr><tr><th>المستوى</th><td>${esc(r.lv)}</td></tr><tr><th>الهاتف</th><td><span dir="ltr">${esc(r.ph)}</span> <a class="ic wa" href="${waLink(r.ph)}" target="_blank" rel="noopener">${svg("wa",20,"currentColor")}</a> <a class="ic tel" href="tel:${telNum(r.ph)}">${svg("phone",20,"currentColor")}</a></td></tr><tr><th>ملاحظات الطالب</th><td>${esc(r.nt||"-")}</td></tr><tr><th>وقت الطلب</th><td>${esc(r.at)}</td></tr></table>
 <a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" href="${waLink(r.ph)}" target="_blank" rel="noopener">واتساب ${esc(r.name)}</a><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-top:8px" href="tel:${telNum(r.ph)}">اتصال</a></div>
 <div class="card"><h2>إدارة الطلب</h2><select id="st">${["جديد","تم التواصل","تم التعيين","مغلق"].map(s=>`<option ${r.st==s?"selected":""}>${s}</option>`).join("")}</select><textarea id="nt" rows="3" placeholder="ملاحظات المدير (المعلم المعيّن، موعد الحلقة...)">${esc(r.note||"")}</textarea>
 <button class="btn" onclick="saveReq('${r.id}')">حفظ</button><button class="btn alt" style="color:#c62828;border-color:#c62828" onclick="delReq('${r.id}')">حذف الطلب</button></div><div id="asg"></div>`,null);$("#tabs").innerHTML="";assignPanel(r)}
async function saveReq(id){try{await SB.q("/rest/v1/requests?id=eq."+id,{m:"PATCH",h:{Prefer:"return=minimal"},b:{status:$("#st").value,note:$("#nt").value}});toast("تم الحفظ");setTimeout(()=>go("admin"),700)}catch(e){alert("تعذر الحفظ: "+e.message)}}
async function delReq(id){if(confirm("حذف هذا الطلب؟")){try{await SB.q("/rest/v1/requests?id=eq."+id,{m:"DELETE",h:{Prefer:"return=minimal"}});go("admin");admin()}catch(e){alert("تعذر الحذف: "+e.message)}}}
function contentAdmin(){const c=CT();return `<div class="card"><h2>إضافة فيديو يوتيوب لآية محددة</h2><small>يظهر للطالب شارة فيديو على هذه الآية داخل المنصة.</small>
 <select id="cs">${surahs.map(s=>`<option value="${s.number}">${s.number}. ${s.name.replace(/^سُورَةُ\s*/,"")}</option>`).join("")}</select><input id="ca" type="number" min="1" placeholder="رقم الآية">
 <select id="ck"><option value="tafsir">تفسير</option><option value="lataif">لطائف</option></select><input id="ct" placeholder="عنوان الفيديو"><input id="cu" placeholder="رابط يوتيوب" dir="ltr">
 <button class="btn" onclick="addAyahVid()">إضافة</button></div>
 <div class="card"><h2>فيديوهات الآيات المضافة (${toAr(c.ayah.length)})</h2>${c.ayah.map((v,i)=>`<div class="vcard"><span style="flex:1">${v.s}:${v.a} · ${esc(v.t)}</span><button class="chip" onclick="delAyahVid(${i})">حذف</button></div>`).join("")||"<small>لا شيء بعد</small>"}</div>
 <div class="card"><h2>تغيير فيديو حرف</h2><select id="cl">${Object.keys(LNAMES).map(k=>`<option value="${k}">${k} - ${LNAMES[k]}</option>`).join("")}</select><input id="clu" placeholder="رابط يوتيوب جديد" dir="ltr"><input id="clt" placeholder="العنوان">
 <button class="btn" onclick="setLetterVid()">حفظ</button><button class="btn alt" onclick="resetLetterVid()">إرجاع الافتراضي</button></div>
 <div class="card"><small>ملاحظة: التغييرات تُحفظ على السيرفر ويراها كل الطلاب فوراً.</small></div>`}
async function addAyahVid(){const id=ytid($("#cu").value),a=+$("#ca").value;if(!id||!a||!$("#ct").value)return alert("أكمل الرقم والعنوان ورابط يوتيوب صحيح");try{await SB.q("/rest/v1/ayah_videos",{m:"POST",h:{Prefer:"return=minimal"},b:{surah:+$("#cs").value,ayah:a,yt_id:id,title:$("#ct").value,kind:$("#ck").value}});R.at="ct";await loadContent();adminView();toast("تمت الإضافة")}catch(e){alert("تعذرت الإضافة: "+e.message)}}
async function delAyahVid(i){const v=CT().ayah[i];if(!v||!v.did)return;try{await SB.q("/rest/v1/ayah_videos?id=eq."+v.did,{m:"DELETE",h:{Prefer:"return=minimal"}});await loadContent();adminView()}catch(e){alert("تعذر الحذف: "+e.message)}}
async function setLetterVid(){const id=ytid($("#clu").value);if(!id)return alert("رابط يوتيوب غير صحيح");try{await SB.q("/rest/v1/letter_videos?on_conflict=letter",{m:"POST",h:{Prefer:"resolution=merge-duplicates,return=minimal"},b:{letter:$("#cl").value,yt_id:id,title:$("#clt").value||"فيديو الحرف"}});await loadContent();toast("تم الحفظ")}catch(e){alert("تعذر الحفظ: "+e.message)}}
async function resetLetterVid(){try{await SB.q("/rest/v1/letter_videos?letter=eq."+encodeURIComponent($("#cl").value),{m:"DELETE",h:{Prefer:"return=minimal"}});await loadContent();toast("تم الإرجاع")}catch(e){alert("تعذر: "+e.message)}}

/* ---------- praise audio ---------- */
function praiseAudio(){try{const a=new Audio(PRAISE_AUDIO[Math.floor(Math.random()*PRAISE_AUDIO.length)]);a.volume=1;a.play().catch(()=>{try{speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance("أحسنت يا بطل"),{lang:"ar"}))}catch(e){}})}catch(e){}}
function recSrc(s,a,whole){const id=LS.g("rec",RECITERS[0].id),r=RECITERS.find(x=>x.id==id)||RECITERS[0];
 if(r.surah){if(whole)return "https://archive.org/download/quranCompleteAl-hussayniAl-azazywithChildren192kbps/"+pad(s)+".mp3";return `https://everyayah.com/data/Husary_128kbps/${pad(s)}${pad(a)}.mp3`}
 return `https://everyayah.com/data/${r.id}/${pad(s)}${pad(a)}.mp3`}
/* ---------- teachers, chats, live session ---------- */
const rpc=(n,b)=>SB.q("/rest/v1/rpc/"+n,{m:"POST",b:b||{}});
const nowMin=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);
const hasPast=a=>a.some(v=>new Date(v).getTime()<Date.now());
const PASTMSG="لا يمكن اختيار وقت قد مضى. اختر وقتاً بعد الآن.";
const nameExists=async em=>{try{return !!(await rpc("name_exists",{em}))}catch(e){return null}};
const segBar=()=>`<div class="tabs2"><button id="m_in" class="on" type="button">دخول</button><button id="m_up" type="button">حساب جديد</button></div>`;

const fdt=d=>new Date(d).toLocaleString("ar-EG",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});
function loginT(sup){sup=sup==="sup";
 $("#tabs").innerHTML="";const h=$("#hud");if(h)h.remove();
 view(sup?"دخول المشرف":"دخول المعلم",`<section class="hero"><div class="hello">${sup?"دخول المشرفين":"دخول المعلمين"}</div><p>${sup?"أدخل اسم المستخدم وكلمة السر التي أعطاك إياها المدير.":"لديك حساب؟ اضغط «دخول». معلم جديد؟ اضغط «حساب جديد» وسيصل طلبك للمدير للموافقة."}</p></section><div class="card">${sup?"":segBar()}<input id="nm" placeholder="اسم المستخدم"><input id="pw" type="password" placeholder="كلمة السر (٦ على الأقل)" dir="ltr"><button class="btn" id="go">دخول</button><button class="btn alt" id="bk">رجوع</button><div id="lerr" style="color:#c62828"></div></div>`,null);
 const err=m=>{$("#lerr").textContent=m};$("#bk").onclick=()=>login();
 let up=false;if(!sup){const setM=u=>{up=u;$("#m_in").className=u?"":"on";$("#m_up").className=u?"on":"";$("#go").textContent=u?"إنشاء حساب معلم":"دخول";err("")};$("#m_in").onclick=()=>setM(false);$("#m_up").onclick=()=>setM(true)}
 $("#go").onclick=async()=>{err("");const n=$("#nm").value.trim(),p=$("#pw").value;if(!n||p.length<6)return err("اكتب الاسم وكلمة سر ٦ على الأقل");
  const em="t"+SB.hex(n.toLowerCase())+"@noorquran.app",b=$("#go");b.disabled=true;err("جاري التحقق...");const ex=await nameExists(em);let j,pr;
  try{
   if(up){if(ex===true){b.disabled=false;return err("هذا الاسم مسجّل بالفعل. اضغط «دخول» بدلاً من إنشاء حساب جديد.")}
    try{j=await SB.signUp(em,p,n)}catch(e2){b.disabled=false;return err(/registered|exists/i.test(e2.message)?"هذا الاسم مسجّل بالفعل. اضغط «دخول».":"تعذر إنشاء الحساب: "+e2.message)}}
   else{if(ex===false){b.disabled=false;return err(sup?"هذا المستخدم غير موجود. اطلب من المدير إنشاء حسابك.":"هذا المستخدم غير موجود. تأكد من كتابة الاسم، أو اضغط «حساب جديد» لإنشاء حساب معلم.")}
    try{j=await SB.signIn(em,p)}catch(e){b.disabled=false;return err(e.status==400||e.status==401?"كلمة السر غير صحيحة":"تعذر الاتصال، حاول مرة أخرى")}}
   pr=await SB.q("/rest/v1/profiles?select=name,role,approved&id=eq."+j.user.id);
   if(pr[0]&&pr[0].role=="student"&&!sup){await rpc("register_teacher",{tname:n});pr=await SB.q("/rest/v1/profiles?select=name,role,approved&id=eq."+j.user.id)}
   if(!pr[0]||(sup?pr[0].role!="supervisor":(pr[0].role!="teacher"&&pr[0].role!="supervisor"))){SB.signOut();b.disabled=false;return err(sup?"هذا الحساب ليس حساب مشرف":"هذا الحساب ليس حساب معلم أو مشرف")}
  }catch(e){SB.signOut();b.disabled=false;return err("تعذر الدخول: "+(e&&e.message||"حاول مرة أخرى"))}
  err("");user={name:n,role:pr[0].role,uid:j.user.id};LS.s("user",user);go(nxt(user.role=="supervisor"?"chats":"tchome"))}}
function slotsTxt(a){return (a||[]).map(x=>`<small>🕒 ${fdt(x)}</small>`).join("")}
async function tchome(){view("المعلم",`<div class="card">جاري التحميل...</div>`,null);const tab=R.tt||"req";
 let ap=true;try{const p=await SB.q("/rest/v1/profiles?select=approved&id=eq."+user.uid);ap=!!(p[0]&&p[0].approved)}catch(e){}
 if(!ap)return view("المعلم",`<div class="card"><h2>حسابك بانتظار موافقة المدير</h2><p>سيظهر لك كل شيء هنا بمجرد اعتماد حسابك. جرّب التحديث بعد قليل.</p><button class="btn" onclick="tchome()">تحديث</button></div>`,null);
 const tabs=`<div class="tabs2"><button class="${tab=="req"?"on":""}" onclick="R.tt='req';tchome()">طلبات الطلاب</button><button class="${tab=="sch"?"on":""}" onclick="R.tt='sch';tchome()">جدولي</button></div><button class="btn gold" onclick="go('chats')">محادثاتي مع الطلاب</button>`;
 if(tab=="sch"){let sl=[],rp=[];try{sl=await SB.q("/rest/v1/chat_slots?select=id,chat_id,starts_at,chats(title)&status=eq.confirmed&order=starts_at.asc");rp=await SB.q("/rest/v1/session_reports?select=slot_id")}catch(e){}
  const done=new Set(rp.map(x=>x.slot_id)),now=Date.now(),miss=sl.filter(x=>new Date(x.starts_at).getTime()<now&&!done.has(x.id));
  return view("جدولي",tabs+(miss.length?`<div class="card" style="border:2px solid #c62828"><b>مطلوب منك ${toAr(miss.length)} تقرير حصة</b></div>`:"")+(sl.length?sl.map(x=>{const t=new Date(x.starts_at).getTime(),past=t<now;return `<div class="req"><div style="flex:1"><b>${esc(x.chats?x.chats.title:"")}</b><small>${fdt(x.starts_at)}</small></div>${past?(done.has(x.id)?`<span class="st st-c">تم التقرير ✓</span>`:`<button class="btn" style="width:auto;padding:8px 12px;background:#c62828" onclick="reportForm('${x.id}','${x.chat_id}')">اكتب التقرير</button>`):`<button class="btn alt" style="width:auto;padding:8px 12px" onclick="go('chat/${x.chat_id}')">المحادثة</button>`}</div>`}).join(""):`<div class="card">لا توجد حصص مؤكدة بعد.</div>`),null)}
 let l=[];try{l=await rpc("open_requests")}catch(e){return view("المعلم",`<div class="card" style="color:#c62828">${esc(e.message)}</div>`,null)}
 view("طلبات الطلاب",tabs+`<h2 class="sec">طلبات أرسلها لك المدير (${toAr(l.length)})</h2>`+(l.length?l.map(r=>`<div class="req"><div class="gl">${esc((r.name||"؟")[0])}</div><div style="flex:1"><b>${esc(r.name)}</b><small>${esc(r.age)} سنة · ${esc(r.gender)} · ${esc(r.level)}</small><small>يحفظ: ${esc(r.memorized)}</small>${r.note?`<small>${esc(r.note)}</small>`:""}${slotsTxt(r.slots)}</div><button class="btn" style="width:auto;padding:8px 14px" onclick="acceptReq('${r.id}',this)">قبول</button></div>`).join(""):`<div class="card">لا توجد طلبات الآن. عندما يرسل لك المدير طالباً سيظهر هنا، وأول معلم يقبل يصبح معلم الطالب.</div>`),null)}
async function acceptReq(id,b){b.disabled=true;try{const cid=await rpc("accept_request",{rid:id});go("chat/"+cid)}catch(e){alert(/taken/.test(e.message)?"سبقك معلم آخر لهذا الطالب":e.message);tchome()}}
function repText(r,tn,sn,dt){return `🌟 ${r.motivation}\n\n📋 تقرير حصة ${dt}\n👨‍🏫 المعلم: ${tn}\n\n⭐ الدرجات: ${r.grades}\n📖 الحفظ الجديد: ${r.new_memo||"-"}\n🔁 المراجعة: ${r.review||"-"}\n📝 ملاحظات المعلم: ${r.notes||"-"}\n\n➡️ السورة القادمة: ${r.next_surah}`}
function repCard(r,edit){const row=(i,l,v)=>`<div class="rw"><span>${i} ${l}</span><b>${esc(v||"-")}</b></div>`;return `<div class="rep"><div class="rh">🌟 ${esc(r.motivation)}</div><small>${fdt(r.created_at)}${r.chats?" · "+esc(r.chats.title):""}${r.edited_at?" · ✏️ معدَّل":""}</small>${row("⭐","الدرجات",r.grades)}${row("📖","الحفظ الجديد",r.new_memo)}${row("🔁","المراجعة",r.review)}${row("📝","ملاحظات المعلم",r.notes)}${row("➡️","السورة القادمة",r.next_surah)}${edit?`<button class="btn alt" style="width:auto;padding:6px 14px;margin-top:8px" onclick="reportForm('${r.slot_id}','${r.chat_id}','${r.id}')">✏️ تعديل التقرير</button>`:""}</div>`}
async function reportForm(sid,cid,eid){await getSurahs().catch(()=>{});let ex=null;if(eid){try{ex=(await SB.q("/rest/v1/session_reports?select=*&id=eq."+eid))[0]}catch(e){}}const c=(await SB.q("/rest/v1/chats?select=title&id=eq."+cid))[0],m=/والطالب (.*)$/.exec(c.title),sn=m?m[1]:"";
 view(eid?"تعديل التقرير":"تقرير الحصة",`<div class="card"><h2>${esc(c.title)}</h2><small>${eid?"عدّل ما تريد ثم احفظ. سيصل التعديل للطالب والمدير.":"ابدأ برسالة تشجيعية للطالب."} سيصل التقرير للطالب داخل المنصة وللمدير لإرساله واتساب.</small>
 <textarea id="r_m" rows="3" placeholder="رسالة تشجيعية">ما شاء الله عليك يا ${esc(sn)}! أحسنت اليوم وأنا فخور بك، واصل بنفس الهمة 🌟</textarea>
 <input id="r_g" placeholder="درجات الطالب في الحصة (مثال: ممتاز ٩/١٠)"><input id="r_n" placeholder="الحفظ الجديد (مثال: البقرة ١–٥)"><input id="r_r" placeholder="المراجعة"><textarea id="r_t" rows="2" placeholder="ملاحظات المعلم"></textarea>
 <select id="r_s"><option value="">السورة الجديدة (يحددها المعلم)</option>${(surahs||[]).map(s=>`<option>${s.name.replace(/^سُورَةُ\s*/,"")}</option>`).join("")}</select><select id="r_c"><option value="">هل أتمّ الطالب حفظ سورة كاملة؟ (اختياري، تصدر له شهادة تلقائياً)</option>${(surahs||[]).map(s=>`<option>${s.name.replace(/^سُورَةُ\s*/,"")}</option>`).join("")}</select><button class="btn" id="r_go">${eid?"حفظ التعديل":"إرسال التقرير"}</button></div>`,null);$("#tabs").innerHTML="";
 if(ex){$("#r_m").value=ex.motivation||"";$("#r_g").value=ex.grades||"";$("#r_n").value=ex.new_memo||"";$("#r_r").value=ex.review||"";$("#r_t").value=ex.notes||"";$("#r_s").value=ex.next_surah||"";$("#r_c").parentNode.removeChild($("#r_c"))}
 $("#r_go").onclick=async()=>{const r={motivation:$("#r_m").value.trim(),grades:$("#r_g").value.trim(),new_memo:$("#r_n").value.trim(),review:$("#r_r").value.trim(),notes:$("#r_t").value.trim(),next_surah:$("#r_s").value,completed_surah:$("#r_c")?($("#r_c").value||null):undefined};if(eid)delete r.completed_surah;if(!r.motivation||!r.grades||!r.next_surah)return alert("أكمل الرسالة التشجيعية والدرجات والسورة الجديدة");if(hasContact([r.motivation,r.grades,r.new_memo,r.review,r.notes].join(" ")))return alert(BLK);
  $("#r_go").disabled=true;try{if(eid){await SB.q("/rest/v1/session_reports?id=eq."+eid,{m:"PATCH",h:{Prefer:"return=minimal"},b:{...r,edited_at:new Date().toISOString()}});const tn0=/^المعلم (.*) والطالب/.exec(c.title);await SB.q("/rest/v1/chat_msgs",{m:"POST",h:{Prefer:"return=minimal"},b:{chat_id:cid,sender_id:user.uid,body:"✏️ تم تعديل تقرير الحصة\n\n"+repText(r,tn0?tn0[1]:user.name,sn,"")}});toast("تم حفظ التعديل");return go("chat/"+cid)}
  await SB.q("/rest/v1/session_reports",{m:"POST",h:{Prefer:"return=minimal"},b:{...r,chat_id:cid,slot_id:sid,teacher_id:user.uid,student_id:(await rpc("chat_people",{cid})).student}});
   const tn=/^المعلم (.*) والطالب/.exec(c.title);await SB.q("/rest/v1/chat_msgs",{m:"POST",h:{Prefer:"return=minimal"},b:{chat_id:cid,sender_id:user.uid,body:repText(r,tn?tn[1]:user.name,sn,"")}});toast("تم إرسال التقرير");go("chat/"+cid)}catch(e){$("#r_go").disabled=false;alert("تعذر الإرسال: "+e.message)}}}
async function studentExtras(){let h="";
 try{const rq=await SB.q("/rest/v1/requests?select=id,status,slots,admin_slots,created_at&order=created_at.desc&limit=5");
  const open=rq.filter(x=>x.status!="مغلق");
  if(open.length)h+=`<div class="card"><h2>طلباتي</h2>`+open.map(x=>`<div class="slot"><span>طلب ${new Date(x.created_at).toLocaleDateString("ar-EG")}</span><span>${x.status=="تم التعيين"?"تم تعيين معلم ✓":x.status=="تم التواصل"?"أُرسل للمعلمين، بانتظار القبول":"بانتظار المدير"}</span></div>`+((x.admin_slots||[]).length?`<div><b>المدير يقترح هذه الأوقات، اختر ما يناسبك:</b>${x.admin_slots.map(s=>`<button class="btn alt" onclick="pickSlot('${x.id}','${s}')">${fdt(s)}</button>`).join("")}</div>`:"")).join("")+`</div>`}catch(e){}
 try{const rp=await SB.q("/rest/v1/session_reports?select=*,chats(title)&order=created_at.desc&limit=20");
  if(rp.length)h+=`<div class="card"><h2>ملفي مع المعلم: تقارير الحصص</h2>`+rp.map(r=>repCard(r,false)).join("")+`</div>`}catch(e){}
 try{const ce=await SB.q("/rest/v1/certificates?select=id,surah,created_at&order=created_at.desc");if(ce.length)h=`<div class="card"><h2>شهاداتي 🎓</h2>`+ce.map(c=>`<div class="slot"><span>شهادة إتمام حفظ سورة ${esc(c.surah)}</span><button class="btn gold" style="width:auto;padding:6px 12px" onclick="go('cert/${c.id}')">عرض</button></div>`).join("")+`</div>`+h}catch(e){}
 return h}
async function pickSlot(id,s){if(hasPast([s]))return alert("هذا الوقت مضى. اطلب من المدير أوقاتاً جديدة.");try{await rpc("student_pick_slot",{rid:id,ts:s});toast("تم اختيار الوقت، سنرسله للمعلمين");chatsView()}catch(e){alert(e.message)}}
async function usersPanel(){let l=[];try{l=await SB.q("/rest/v1/profiles?select=id,name,role,approved,created_at&order=created_at.desc")}catch(e){return `<div class="card">${esc(e.message)}</div>`}
 const lab={student:"طالب",teacher:"معلم",admin:"مدير",supervisor:"مشرف"};
 return await academyCard()+pwCard()+`<div class="card"><h2>إضافة معلم</h2><input id="nt_n" placeholder="اسم المستخدم"><input id="nt_p" type="text" placeholder="كلمة السر (٦ على الأقل)" dir="ltr"><button class="btn" onclick="addTeacher()">إنشاء حساب معلم</button><small>المعلمون يمكنهم أيضاً التسجيل بأنفسهم من «دخول المعلم» وتعتمدهم هنا.</small></div><div class="card"><h2>إضافة مشرف</h2><input id="ns_n" placeholder="اسم المستخدم"><input id="ns_p" type="text" placeholder="كلمة السر (٦ على الأقل)" dir="ltr"><button class="btn" onclick="addSup()">إنشاء حساب مشرف</button><small>بعد الإنشاء عيّنه على مجموعة معلم وطالب من داخل المحادثة (زر 📅).</small></div>`+
 l.map(u=>`<div class="req"><div class="gl">${esc((u.name||"؟")[0])}</div><div style="flex:1"><b>${esc(u.name)}</b><small>${lab[u.role]||u.role}${u.role=="teacher"?(u.approved?" · معتمد":" · بانتظار الاعتماد"):""}</small></div>${u.role=="admin"?"":`<span class="act" style="gap:6px">${u.role=="teacher"?`<button class="btn ${u.approved?"alt":""}" style="width:auto;padding:6px 10px" onclick="setAp('${u.id}',${!u.approved})">${u.approved?"إيقاف":"اعتماد"}</button>`:""}<button class="btn alt" style="width:auto;padding:6px 10px" onclick="setPw('${u.id}')">كلمة السر</button></span>`}</div>`).join("")}
async function setPw(id){const p=prompt("كلمة السر الجديدة (٦ أحرف على الأقل)");if(!p)return;try{await rpc("admin_set_password",{uid:id,pw:p});toast("تم تغيير كلمة السر")}catch(e){alert(/short/.test(e.message)?"كلمة السر قصيرة":e.message)}}
async function setAp(id,ok){try{await rpc("admin_set_approved",{uid:id,ok});adminView()}catch(e){alert(e.message)}}
async function addTeacher(){const n=$("#nt_n").value.trim(),p=$("#nt_p").value;if(!n||p.length<6)return alert("اكتب الاسم وكلمة سر ٦ على الأقل");
 try{const em="t"+SB.hex(n.toLowerCase())+"@noorquran.app";const j=await (await fetch(SB_URL+"/auth/v1/signup",{method:"POST",headers:{apikey:SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({email:em,password:p,data:{name:n}})})).json();
  if(!j.access_token)throw new Error("الاسم مستخدم أو تعذر الإنشاء");
  const r=await fetch(SB_URL+"/rest/v1/rpc/register_teacher",{method:"POST",headers:{apikey:SB_KEY,"Content-Type":"application/json",Authorization:"Bearer "+j.access_token},body:JSON.stringify({tname:n})});if(!r.ok)throw new Error("تعذر تسجيله كمعلم");
  await rpc("admin_set_approved",{uid:j.user.id,ok:true});toast("تم إنشاء المعلم");adminView()}catch(e){alert(e.message)}}
async function reportsPanel(){if(!R.reqs)await loadReqs();let l=[];try{l=await SB.q("/rest/v1/session_reports?select=*,chats(title,request_id)&order=created_at.desc")}catch(e){return `<div class="card">${esc(e.message)}</div>`}
 return l.length?l.map(r=>{const t=r.chats?r.chats.title:"",m=/^المعلم (.*) والطالب (.*)$/.exec(t)||[],rq=(R.reqs||[]).find(x=>x.id==(r.chats&&r.chats.request_id)),txt=repText(r,m[1]||"",m[2]||"",fdt(r.created_at)),link=rq&&rq.ph?waLink(rq.ph)+"?text="+encodeURIComponent(txt):null;
  return `<div class="card"><b>${esc(t)}</b><small>${fdt(r.created_at)} ${r.wa_sent?"· أُرسل ✓":""}</small><pre style="white-space:pre-wrap;font-family:inherit;font-size:13px">${esc(txt)}</pre>${link?`<a class="btn" style="display:block;text-align:center;text-decoration:none;background:#0b6b4f;color:#fff;padding:12px;border-radius:12px" href="${link}" target="_blank" rel="noopener" onclick="markSent('${r.id}')">إرسال للطالب واتساب</a>`:"<small>لا يوجد رقم</small>"}</div>`}).join(""):`<div class="card">لا توجد تقارير بعد.</div>`}
async function markSent(id){try{await SB.q("/rest/v1/session_reports?id=eq."+id,{m:"PATCH",h:{Prefer:"return=minimal"},b:{wa_sent:true}})}catch(e){}}
async function assignPanel(r){const el=$("#asg");if(!el)return;let ch=[],tl=[],av=[],of=[];
 try{ch=await SB.q("/rest/v1/chats?select=id,title&request_id=eq."+r.id);tl=await SB.q("/rest/v1/profiles?select=id,name&role=eq.teacher&approved=eq.true");av=await rpc("admin_availability");of=await SB.q("/rest/v1/request_offers?select=teacher_id&request_id=eq."+r.id)}catch(e){el.innerHTML=`<div class="card">${esc(e.message)}</div>`;return}
 const slots=r.slots||[],ofs=new Set(of.map(x=>x.teacher_id));
 const busy=(t,s)=>av.some(x=>x.t==t&&Math.abs(new Date(x.at)-new Date(s))<1800000);
 let h=`<div class="card"><h2>المواعيد التي طلبها الطالب</h2>${slots.length?slots.map(s=>`<div>🕒 ${fdt(s)}</div>`).join(""):"<small>لم يحدد مواعيد</small>"}</div>`;
 if(ch.length)h+=`<div class="card"><h2>تم تعيين المعلم</h2><b>${esc(ch[0].title)}</b><button class="btn" onclick="go('chat/${ch[0].id}')">فتح المحادثة</button></div>`;
 else{const any=tl.some(t=>slots.some(s=>!busy(t.id,s)));
  h+=`<div class="card"><h2>إرسال الطلب للمعلمين</h2><small>أول معلم يقبل يصبح معلم الطالب ولا يستطيع غيره القبول بعدها.</small>${tl.length?tl.map(t=>`<label class="req" style="cursor:pointer"><input type="checkbox" class="tchk" value="${t.id}" ${ofs.has(t.id)?"disabled checked":""} style="width:auto"><div style="flex:1"><b>${esc(t.name)}</b>${ofs.has(t.id)?"<small>أُرسل له ✓</small>":""}<small>${slots.map((s,i)=>(busy(t.id,s)?"✗":"✓")+" موعد "+toAr(i+1)).join(" · ")}</small></div></label>`).join(""):"<small>لا يوجد معلمون معتمدون بعد.</small>"}<button class="btn" onclick="sendOffers('${r.id}')">أرسل للمعلمين المحددين</button></div>`+
  `<div class="card"><h2>اقتراح أوقات أخرى للطالب</h2>${tl.length&&slots.length&&!any?`<small style="color:#c62828">لا يوجد معلم متاح في كل الأوقات المطلوبة، اقترح أوقاتاً أخرى.</small>`:`<small>استخدمها إذا لم يتوفر معلم.</small>`}<input type="datetime-local" class="aps"><input type="datetime-local" class="aps"><input type="datetime-local" class="aps"><button class="btn alt" onclick="propose('${r.id}')">إرسال الأوقات للطالب</button>${(r.aslots||[]).length?`<small>أوقات مقترحة حالياً: ${r.aslots.map(fdt).join("، ")}</small>`:""}</div>`}
 el.innerHTML=h}
async function sendOffers(id){const t=[...document.querySelectorAll(".tchk:checked:not(:disabled)")].map(x=>x.value);if(!t.length)return alert("اختر معلماً واحداً على الأقل");try{await rpc("admin_send_offers",{rid:id,tids:t});toast("تم الإرسال");reqDetail(id)}catch(e){alert(/assigned/.test(e.message)?"تم تعيين معلم بالفعل":e.message)}}
async function propose(id){const v=[...document.querySelectorAll(".aps")].map(x=>x.value).filter(Boolean).map(x=>new Date(x).toISOString());if(!v.length)return alert("اختر وقتاً واحداً على الأقل");if(hasPast(v))return alert(PASTMSG);try{await SB.q("/rest/v1/requests?id=eq."+id,{m:"PATCH",h:{Prefer:"return=minimal"},b:{admin_slots:v}});toast("تم إرسال الأوقات للطالب");await loadReqs();reqDetail(id)}catch(e){alert(e.message)}}
async function chatsView(){view("المحادثات",`<div class="card">جاري التحميل...</div>`,user.role=="student"?"home":null);
 let l=[];try{l=await SB.q("/rest/v1/chats?select=id,title,created_at&order=created_at.desc")}catch(e){}
 const back=user.role=="supervisor"?"":user.role=="teacher"?`<button class="btn alt" onclick="go('tchome')">رجوع للطلبات</button>`:user.role=="admin"?`<button class="btn alt" onclick="go('admin')">رجوع للوحة المدير</button>`:"";
 const ex=user.role=="student"?await studentExtras():"";
 view(user.role=="admin"?"كل المحادثات":user.role=="supervisor"?"مجموعات الإشراف":"محادثاتي",back+ex+(l.length?l.map(c=>`<div class="req" onclick="go('chat/${c.id}')"><div class="gl">💬</div><div style="flex:1"><b>${esc(c.title)}</b></div></div>`).join(""):`<div class="card">لا توجد محادثات بعد. عندما يقبل معلم طلبك ستظهر هنا.</div>`),user.role=="student"?"home":null);if(user.role=="admin")$("#tabs").innerHTML=""}
let CH={};
const EMO=["👍","❤️","😂","😮","😢","🙏"],EGRID=["😀","😁","😂","🤣","😊","😍","🥰","😘","😎","🤩","🤔","😅","😇","🙂","😉","😢","😭","😮","😴","🤗","👍","👏","🙏","💪","❤️","🌙","⭐","🌟","📖","🕌","🤲","✅","🎉","🎓","🏆","🌹","☀️","🔥","💯","😋"];
const tm=d=>new Date(d).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"});
const dayLbl=d=>{const x=new Date(d),t=new Date(),sm=(a,b)=>a.toDateString()==b.toDateString();return sm(x,t)?"اليوم":sm(x,new Date(Date.now()-864e5))?"أمس":x.toLocaleDateString("ar-EG",{day:"numeric",month:"long"})};
async function chatView(id){CH={id,sig:"",slots:"",myRead:0};
 const c=(await SB.q("/rest/v1/chats?select=id,title,student_id,teacher_id&id=eq."+id).catch(()=>[]))[0];if(!c)return go("chats");CH.title=c.title;CH.c=c;
 view(c.title,`<div class="wa"><div id="cbanner"></div><div class="cact"><button type="button" id="ab1">💬 الرسائل</button><button type="button" id="ab2">📅 الحصص</button><button type="button" id="ab3">📝 التقارير</button></div><div id="msgs" class="wmsgs"></div><div id="epk" class="epk" hidden>${EGRID.map(e=>`<button type="button">${e}</button>`).join("")}</div>
 <div class="wcomp"><button class="wi" id="eb" type="button">😊</button><input id="mi" placeholder="اكتب رسالة" autocomplete="off"><button class="wi" id="pn" type="button">📅</button><button class="wsend" id="ms" type="button">➤</button></div>
 <div id="cpanel" class="cpanel" hidden><button class="btn alt" id="cx" type="button">إغلاق ✕</button><div class="card"><small>${SNOTE} التواصل بين المعلم والطالب داخل المنصة فقط (رسائل ومكالمة الفيديو)، ولا تُرسل أرقاماً أو روابط.</small></div><div id="svp"></div><div id="reps"></div><div class="card"><h2>مواعيد الحصص</h2><div id="slots"></div><small>اختر الأوقات التي تناسبك ثم يؤكد المعلم واحداً منها. تُفتح الحصة هنا داخل المنصة (٣٠ دقيقة).</small><div class="row"><input id="sd" type="datetime-local" style="flex:1"><button class="btn alt" id="sa" style="width:auto;padding:10px 14px">اقترح</button></div></div></div></div>`,null);
 document.body.classList.add("wachat");const hh=$("#hud");if(hh)hh.remove();$("#tabs").innerHTML="";
 const send=async()=>{const v=$("#mi").value.trim();if(!v)return;if(hasContact(v))return alert(BLK);$("#mi").value="";$("#epk").hidden=true;try{await SB.q("/rest/v1/chat_msgs",{m:"POST",h:{Prefer:"return=minimal"},b:{chat_id:id,sender_id:user.uid,body:v}});pollChat()}catch(e){alert(/contact_blocked/.test(e.message)?BLK:e.message)}};
 $("#ms").onclick=send;$("#mi").onkeydown=e=>{if(e.key=="Enter")send()};
 $("#eb").onclick=()=>{const p=$("#epk");p.hidden=!p.hidden};$("#epk").onclick=e=>{if(e.target.tagName=="BUTTON"){$("#mi").value+=e.target.textContent;$("#mi").focus()}};
 $("#pn").onclick=()=>{$("#cpanel").hidden=false};$("#ab1").onclick=()=>{$("#cpanel").hidden=true};$("#ab2").onclick=()=>{$("#cpanel").hidden=false;const e=$("#slots");if(e)e.scrollIntoView({block:"center"})};$("#ab3").onclick=()=>{$("#cpanel").hidden=false;const e=$("#reps");if(e)e.scrollIntoView({block:"start"})};$("#cx").onclick=()=>{$("#cpanel").hidden=true};
 $("#sa").onclick=async()=>{const v=$("#sd").value;if(!v)return alert("اختر التاريخ والوقت");if(hasPast([v]))return alert(PASTMSG);try{await SB.q("/rest/v1/chat_slots",{m:"POST",h:{Prefer:"return=minimal"},b:{chat_id:id,starts_at:new Date(v).toISOString(),created_by:user.uid,status:"proposed"}});$("#sd").value="";CH.slots="";pollChat()}catch(e){alert(/past_time/.test(e.message)?PASTMSG:e.message)}};
 const ms=$("#msgs");let lp;
 ms.addEventListener("touchstart",e=>{const b=e.target.closest(".wb");if(!b)return;lp=setTimeout(()=>pickEmo(b),450)},{passive:true});["touchend","touchmove","touchcancel"].forEach(ev=>ms.addEventListener(ev,()=>clearTimeout(lp),{passive:true}));
 ms.addEventListener("contextmenu",e=>{const b=e.target.closest(".wb");if(b){e.preventDefault();pickEmo(b)}});ms.addEventListener("dblclick",e=>{const b=e.target.closest(".wb");if(b)pickEmo(b)});
 if(user.role=="supervisor"){const cp=document.querySelector(".wcomp");if(cp)cp.hidden=true}
 if(user.role=="admin")svPanel();
 await pollChat();if(R.autoJoin){const a=R.autoJoin;R.autoJoin=null;const nw=Date.now();if(nw>=a.t-600000&&nw<=a.t+1800000)startCall(a.sid,a.t);else toast("الحصة تفتح قبل موعدها بعشر دقائق")}
 clearInterval(R.pt);R.pt=setInterval(()=>{if(!location.hash.startsWith("#chat/")){clearInterval(R.pt);return}pollChat()},3000)}
function pickEmo(b){const o=document.getElementById("emop");if(o)o.remove();const r=b.getBoundingClientRect(),d=document.createElement("div");d.id="emop";d.className="emop";d.innerHTML=EMO.map(e=>`<button type="button">${e}</button>`).join("");
 d.style.top=Math.max(80,r.top-52)+"px";d.style.left=Math.min(Math.max(8,r.left),window.innerWidth-260)+"px";document.body.append(d);
 d.onclick=async e=>{if(e.target.tagName!="BUTTON")return;const em=e.target.textContent;d.remove();try{await rpc("react",{mid:+b.dataset.id,e:em});CH.sig="";pollChat()}catch(x){alert(x.message)}};
 setTimeout(()=>document.addEventListener("click",function f(ev){if(!d.contains(ev.target)){d.remove();document.removeEventListener("click",f)}}),50)}
function renderMsgs(m,rd,anyRead){const c=CH.c;let h="",last="";
 m.forEach(x=>{const dl=dayLbl(x.created_at);if(dl!=last){h+=`<div class="wday"><span>${dl}</span></div>`;last=dl}
  const me=x.sender_id==user.uid,g={};(x.msg_reactions||[]).forEach(r=>g[r.emoji]=(g[r.emoji]||0)+1);
  const chips=Object.keys(g).length?`<div class="wr">${Object.keys(g).map(e=>`<span>${e}${g[e]>1?" "+toAr(g[e]):""}</span>`).join("")}</div>`:"";
  const tk=me?`<i class="tk ${rd>=x.id?"rd":""}">${anyRead?"✓✓":"✓"}</i>`:"";
  const who=user.role=="admin"&&!me?`<b class="ws">${x.sender_id==c.student_id?"الطالب":x.sender_id==c.teacher_id?"المعلم":"المدير"}</b>`:"";
  h+=`<div class="wb ${me?"out":"in"}" data-id="${x.id}">${who}<div class="wt">${esc(x.body)}</div><span class="wm">${tm(x.created_at)}${tk}</span>${chips}</div>`});
 return h||`<div class="wday"><span>ابدأ المحادثة بالسلام 🌙</span></div>`}
async function pollChat(){const id=CH.id;if(!id||!$("#msgs"))return;
 try{const [m,rr]=await Promise.all([SB.q(`/rest/v1/chat_msgs?select=id,sender_id,body,created_at,msg_reactions(user_id,emoji)&chat_id=eq.${id}&order=id.asc`),SB.q(`/rest/v1/chat_reads?select=user_id,last_id&chat_id=eq.${id}`)]);
  const oth=rr.filter(x=>x.user_id!=user.uid),rd=oth.reduce((a,x)=>Math.max(a,x.last_id),0),anyRead=oth.length>0;
  const sig=JSON.stringify([m.map(x=>[x.id,(x.msg_reactions||[]).map(r=>r.emoji).join("")]),rd,anyRead]);
  if(sig!=CH.sig){CH.sig=sig;const el=$("#msgs"),near=el.scrollHeight-el.scrollTop-el.clientHeight<120||!el.dataset.d;el.innerHTML=renderMsgs(m,rd,anyRead);el.dataset.d=1;if(near)el.scrollTop=el.scrollHeight}
  if((user.role=="student"||user.role=="teacher")&&m.length){const mx=m.filter(x=>x.sender_id!=user.uid).reduce((a,x)=>Math.max(a,x.id),0);if(mx>CH.myRead){CH.myRead=mx;rpc("mark_read",{cid:id,last:mx}).catch(()=>{})}}
  const s=await SB.q(`/rest/v1/chat_slots?select=id,starts_at,status,created_by,started_at,closed_at&chat_id=eq.${id}&order=starts_at.asc`);const rp=await SB.q(`/rest/v1/session_reports?select=*&chat_id=eq.${id}&order=created_at.desc`);const rset=new Set(rp.map(x=>x.slot_id));
  const now=Date.now(),can=user.role=="teacher"||user.role=="admin",sig2=JSON.stringify(s)+JSON.stringify(rp.map(x=>[x.id,x.edited_at]))+Math.floor(now/30000);
  if(sig2!=CH.slots){CH.slots=sig2;
   $("#reps").innerHTML=rp.length?`<div class="card"><h2>تقارير الحصص</h2>`+rp.map(r=>repCard(r,r.teacher_id==user.uid)).join("")+`</div>`:"";
   $("#slots").innerHTML=s.length?s.map(x=>{const t=new Date(x.starts_at).getTime(),et=x.started_at?new Date(x.started_at).getTime()+1800000:t+1800000,live=x.status=="confirmed"&&now>=t-600000&&now<=et,over=now>et,left=Math.max(0,Math.ceil((et-now)/60000));
    return `<div class="slot ${x.status}"><span>${fdt(x.starts_at)}</span><span>${x.status=="confirmed"?(over?"انتهت":x.closed_at?"🔒 أُغلقت (متبقي "+toAr(left)+" د)":"مؤكد ✓"):"مقترح"}</span>${live?`<button class="btn gold" style="width:auto;padding:6px 12px" onclick="startCall('${x.id}',${t})">${user.role=="student"||user.role=="teacher"?(x.closed_at?"إعادة فتح الحصة":"ادخل الحصة"):"ادخل بصمت"}</button>`:""}${x.status=="confirmed"&&(user.role=="student"||user.role=="admin")?`<button class="btn alt" style="width:auto;padding:6px 12px" onclick="copyJoin('${x.id}')">نسخ رابط الحصة</button>`:""}${user.role=="teacher"&&x.status=="confirmed"&&t<now&&!rset.has(x.id)?`<button class="btn" style="width:auto;padding:6px 12px;background:#c62828" onclick="reportForm('${x.id}','${CH.id}')">اكتب التقرير (مطلوب)</button>`:""}${can&&x.status=="proposed"?`<button class="btn" style="width:auto;padding:6px 12px" onclick="confSlot('${x.id}')">تأكيد</button>`:""}${x.status=="proposed"&&x.created_by==user.uid?`<button class="btn alt" style="width:auto;padding:6px 12px" onclick="delSlot('${x.id}')">حذف</button>`:""}</div>`}).join(""):`<small>لا توجد مواعيد بعد.</small>`;
   const etf=x=>x.started_at?new Date(x.started_at).getTime()+1800000:new Date(x.starts_at).getTime()+1800000,lv=s.find(x=>x.status=="confirmed"&&now>=new Date(x.starts_at).getTime()-600000&&now<=etf(x)),ms=user.role=="teacher"?s.filter(x=>x.status=="confirmed"&&new Date(x.starts_at).getTime()<now&&!rset.has(x.id)):[];
   $("#cbanner").innerHTML=(lv?`<button class="cbn" onclick="startCall('${lv.id}',${new Date(lv.starts_at).getTime()})">${user.role=="student"||user.role=="teacher"?(lv.closed_at?"🔒 أُغلقت الحصة، الوقت مستمر (متبقي "+toAr(Math.max(0,Math.ceil((etf(lv)-now)/60000)))+" د). اضغط لإعادة الفتح":"🎥 الحصة مفتوحة الآن، اضغط للدخول"):"🎥 الحصة مفتوحة، ادخل بصمت (لا يراك أحد)"}</button>`:"")+(ms.length?`<button class="cbn red" onclick="reportForm('${ms[0].id}','${CH.id}')">📝 مطلوب منك تقرير الحصة</button>`:"")}
 }catch(e){}}
async function confSlot(id){try{await SB.q("/rest/v1/chat_slots?id=eq."+id,{m:"PATCH",h:{Prefer:"return=minimal"},b:{status:"confirmed"}});CH.slots="";pollChat()}catch(e){alert(/past_time/.test(e.message)?"هذا الوقت مضى ولا يمكن تأكيده. اقترح وقتاً جديداً.":/busy/.test(e.message)?"عند هذا المعلم حصة أخرى في نفس الوقت، اختر وقتاً آخر":e.message)}}
async function delSlot(id){try{await SB.q("/rest/v1/chat_slots?id=eq."+id,{m:"DELETE"});CH.slots="";pollChat()}catch(e){alert(e.message)}}
const BLK="لا يمكن إرسال أرقام هواتف أو روابط أو وسائل تواصل خارجية. التواصل داخل المنصة فقط.";
function hasContact(t){t=String(t||"").replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[۰-۹]/g,c=>"۰۱۲۳۴۵۶۷۸۹".indexOf(c));return /(\d[\s\-.()]*){7,}/.test(t)||/(https?:|www\.|\.com|\.net|\.org|\.me\/|t\.me|wa\.me|bit\.ly|@)/i.test(t)||/(whats|واتس|تليجرام|تلجرام|telegram|instagram|انستجرام|انستغرام|سناب|snapchat|facebook|فيسبوك|فيس بوك|tiktok|تيك توك|ايميل|إيميل|email|gmail|رقمي|رقم هاتف|رقم تليفون|رقم موبايل)/i.test(t)}
const SNOTE="🔒 قد تُشرف الإدارة والمشرفون على الحصص والمحادثات حمايةً للأطفال.";
const ICE=[{urls:"stun:stun.relay.metered.ca:80"},{urls:["turn:global.relay.metered.ca:80","turn:global.relay.metered.ca:80?transport=tcp","turn:global.relay.metered.ca:443","turns:global.relay.metered.ca:443?transport=tcp"],username:"8036450d10e790dac8fc9e00",credential:"RYN3j43OYUmmq6GV"},{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"},{urls:["turn:openrelay.metered.ca:80","turn:openrelay.metered.ca:443","turn:openrelay.metered.ca:443?transport=tcp"],username:"openrelayproject",credential:"openrelayproject"}];
let CALL=null;
async function getMedia(){try{return await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:640}},audio:true})}catch(e){try{const a=await navigator.mediaDevices.getUserMedia({audio:true});toast("لم نحصل على إذن الكاميرا، سنكمل بالصوت فقط");return a}catch(e2){return null}}}
async function askMedia(ov){for(;;){const s=await getMedia();if(s)return s;
 const ch=await new Promise(res=>{const p=document.createElement("div");p.id="cperm";p.innerHTML=`<div class="card"><h2>نحتاج إذن الكاميرا والمايك</h2><p>اسمح للمتصفح باستخدام الكاميرا والمايك ثم اضغط إعادة المحاولة. يمكنك أيضاً المتابعة بدونهما.</p><button class="btn" id="pr1">إعادة المحاولة</button><button class="btn alt" id="pr2">المتابعة بدون كاميرا ومايك</button><button class="btn alt" id="pr3">إغلاق</button></div>`;ov.append(p);p.querySelector("#pr1").onclick=()=>{p.remove();res("retry")};p.querySelector("#pr2").onclick=()=>{p.remove();res("skip")};p.querySelector("#pr3").onclick=()=>{p.remove();res("close")}});
 if(ch=="skip")return new MediaStream();if(ch=="close")return null}}
async function startCall(slotId,t){if(CALL)return;const c=CH.c,me=user.uid,cid=CH.id,isMon=me!=c.student_id&&me!=c.teacher_id;
 const ov=document.createElement("div");ov.id="call";ov.innerHTML=isMon?`<div id="vgrid"></div><div id="cst">وضع المراقبة الصامتة: لا يراك أحد. في انتظار المشاركين...</div><div id="ctm"></div><div class="cbar"><button id="ce" style="background:#c62828">مغادرة</button></div>`:`<video id="rv" autoplay playsinline></video><video id="lv" autoplay playsinline muted></video><div id="cst">جاري التحضير...</div><div id="ctm"></div><div id="cnote">${SNOTE}</div><div class="cbar"><button id="cm">🎤</button><button id="cc">📷</button><button id="ce" style="background:#c62828">إنهاء</button></div>`;document.body.append(ov);
 const sid=Math.random().toString(36).slice(2),st=$("#cst"),peers={};
 const C=CALL={ov,stop:false,last:0,seen:{},pre:{},endAt:Math.min(t+1800000,Date.now()+1800000),stream:null};
 const send=(kind,d,to)=>SB.q("/rest/v1/rtc_signals",{m:"POST",h:{Prefer:"return=minimal"},b:{chat_id:cid,slot_id:slotId,sender_id:me,kind,payload:{sid,to,d,mon:isMon}}}).catch(()=>{});
 const end=async force=>{if(C.stop)return;C.stop=true;clearInterval(C.t1);clearInterval(C.t2);if(C.started&&!isMon){const alone=force===true||!Object.values(peers).some(p=>p.kind=="main"&&p.pc.connectionState=="connected");if(alone)await rpc("slot_mark",{sid:slotId,act:"close"}).catch(()=>{})}await send("bye",null,null);Object.values(peers).forEach(p=>{try{p.pc.close()}catch(e){}});try{C.stream&&C.stream.getTracks().forEach(x=>x.stop())}catch(e){}ov.remove();CALL=null};
 $("#ce").onclick=()=>end();
 if(!isMon){C.stream=await askMedia(ov);if(!C.stream){C.stop=false;await end();return}
  $("#lv").srcObject=C.stream;const tr=C.stream.getTracks();if(!C.stream.getVideoTracks().length)$("#lv").hidden=true;
  $("#cm").onclick=e=>{const k=C.stream.getAudioTracks()[0];if(!k)return toast("لا يوجد مايك");k.enabled=!k.enabled;e.target.style.opacity=k.enabled?1:.4};
  $("#cc").onclick=e=>{const k=C.stream.getVideoTracks()[0];if(!k)return toast("لا توجد كاميرا");k.enabled=!k.enabled;e.target.style.opacity=k.enabled?1:.4};
  st.textContent="في انتظار الطرف الآخر..."}
 const addTile=(uid,stream)=>{let v=document.getElementById("t_"+uid);if(!v){const w=document.createElement("div");w.className="vt";w.innerHTML=`<video id="t_${uid}" autoplay playsinline></video><b>${uid==c.student_id?"الطالب":uid==c.teacher_id?"المعلم":""}</b>`;$("#vgrid").append(w);v=w.querySelector("video")}v.srcObject=stream;st.textContent=""};
 const mk=(psid,uid,kind)=>{const pc=new RTCPeerConnection({iceServers:ICE}),P={pc,sid:psid,uid,kind,rd:false,ice:C.pre[psid]||[]};peers[psid]=P;
  if(kind!="fmon"){const tr=C.stream?C.stream.getTracks():[];if(tr.length)tr.forEach(k=>pc.addTrack(k,C.stream));else if(kind=="main"){pc.addTransceiver("video",{direction:"recvonly"});pc.addTransceiver("audio",{direction:"recvonly"})}}
  pc.onicecandidate=e=>{if(e.candidate)send("ice",e.candidate.toJSON(),psid)};
  pc.ontrack=e=>{if(kind=="main"){$("#rv").srcObject=e.streams[0];st.textContent=""}else if(kind=="fmon")addTile(uid,e.streams[0])};
  pc.onconnectionstatechange=()=>{const cs=pc.connectionState;if(cs=="connected"){P.rec=0;P.n=0;if(kind=="main"&&st.textContent.includes("إعادة"))st.textContent=""}
   else if(cs=="failed")recover(P);else if(cs=="disconnected"){if(kind=="main")st.textContent="جارٍ إعادة الاتصال...";setTimeout(()=>{if(peers[psid]===P&&P.pc.connectionState!="connected")recover(P)},3000)}};return P};
 const recover=P=>{if(P.rec||C.stop)return;P.rec=1;const tryR=async()=>{if(C.stop||peers[P.sid]!==P||P.pc.connectionState=="connected"){P.rec=0;P.n=0;return}
   P.n=(P.n||0)+1;if(P.kind=="main")st.textContent="جارٍ إعادة الاتصال...";if(P.n>1){try{P.pc.setConfiguration({iceServers:ICE,iceTransportPolicy:"relay"})}catch(e){}}
   if(P.off){try{P.pc.restartIce();const of=await P.pc.createOffer({iceRestart:true});await P.pc.setLocalDescription(of);send("offer",of,P.sid)}catch(e){}}
   if(P.n<6)setTimeout(tryR,7000);else{P.rec=0;if(P.kind=="main")st.textContent="تعذر الاتصال المباشر على هذه الشبكة، جرّب شبكة أخرى أو أعد الدخول"}};tryR()};
 const drop=psid=>{const p=peers[psid];if(p){try{p.pc.close()}catch(e){}delete peers[psid];if(p.kind=="fmon"){const v=document.getElementById("t_"+p.uid);if(v)v.parentNode.remove()}}};
 const offer=async P=>{P.off=1;const of=await P.pc.createOffer();await P.pc.setLocalDescription(of);send("offer",of,P.sid)};
 const flush=P=>{P.rd=true;P.ice.splice(0).forEach(x=>P.pc.addIceCandidate(x).catch(()=>{}))};
 const handle=async s=>{const o=s.payload||{};if(s.sender_id==me)return;
  if(s.kind=="bye"){drop(o.sid);delete C.seen[s.sender_id];return}
  if(s.kind=="hello"){if(C.seen[s.sender_id]==o.sid)return;Object.values(peers).filter(p=>p.uid==s.sender_id).forEach(p=>drop(p.sid));C.seen[s.sender_id]=o.sid;if(isMon)return;
   if(o.mon){if(C.stream&&C.stream.getTracks().length)await offer(mk(o.sid,s.sender_id,"tomon"))}
   else if(s.sender_id==c.student_id||s.sender_id==c.teacher_id){const P=mk(o.sid,s.sender_id,"main");if(String(me)<String(s.sender_id))await offer(P)}return}
  if(o.to!=sid)return;let P=peers[o.sid];
  if(s.kind=="offer"){if(!P)P=mk(o.sid,s.sender_id,isMon?"fmon":"main");await P.pc.setRemoteDescription(o.d);const an=await P.pc.createAnswer();await P.pc.setLocalDescription(an);send("answer",an,o.sid);flush(P)}
  else if(s.kind=="answer"&&P){await P.pc.setRemoteDescription(o.d);flush(P)}
  else if(s.kind=="ice"){if(P&&P.rd)P.pc.addIceCandidate(o.d).catch(()=>{});else if(P)P.ice.push(o.d);else(C.pre[o.sid]=C.pre[o.sid]||[]).push(o.d)}};
 try{const pre=(await SB.q("/rest/v1/chat_slots?select=started_at,closed_at&id=eq."+slotId))[0]||{};C.re=!!pre.closed_at;let sa=pre.started_at;if(!isMon){const r0=await rpc("slot_mark",{sid:slotId,act:"start"});sa=r0.started_at;C.started=true}if(sa)C.endAt=new Date(sa).getTime()+1800000}catch(e){}
 if(C.re)toast("أُعيد فتح الحصة. الوقت مستمر");
 await send("hello",null,null);let first=true;
 const poll=async()=>{if(C.stop||C.busy)return;C.busy=1;try{let l=await SB.q(`/rest/v1/rtc_signals?select=id,sender_id,kind,payload&chat_id=eq.${cid}&slot_id=eq.${slotId}&id=gt.${C.last}&created_at=gte.${new Date(Date.now()-3600000).toISOString()}&order=id.asc`);
  if(first){const lh={},bye=new Set();l.forEach(x=>{if(x.kind=="hello")lh[x.sender_id]=x.id;if(x.kind=="bye")bye.add((x.payload||{}).sid)});l=l.filter(x=>x.kind=="hello"?(lh[x.sender_id]==x.id&&!bye.has((x.payload||{}).sid)):x.kind!="bye")}
  for(const s of l){C.last=Math.max(C.last,s.id);await handle(s)}first=false}catch(e){}C.busy=0};
 C.t1=setInterval(poll,1500);poll();
 C.t2=setInterval(()=>{const left=C.endAt-Date.now();if(left<=0){alert("انتهت مدة الحصة (٣٠ دقيقة)");end(true);return}$("#ctm").textContent="المتبقي "+toAr(Math.floor(left/60000))+":"+toAr(String(Math.floor(left%60000/1000)).padStart(2,"0"))+(C.re?" · أُعيد فتح الحصة":"")},1000)}
async function joinRoute(sid){const s=(await SB.q("/rest/v1/chat_slots?select=chat_id,starts_at&id=eq."+sid).catch(()=>[]))[0];
 if(!s){alert("الرابط غير صالح أو ليس لديك صلاحية");return go(user.role=="teacher"?"tchome":user.role=="admin"?"admin":user.role=="supervisor"?"chats":"home")}
 R.autoJoin={sid,t:new Date(s.starts_at).getTime()};go("chat/"+s.chat_id)}
function copyJoin(sid){const u=location.origin+location.pathname+"#join/"+sid;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast("تم نسخ رابط الحصة")).catch(()=>prompt("انسخ الرابط",u))}
async function svPanel(){const el=$("#svp");if(!el)return;let all=[],as=[];try{all=await SB.q("/rest/v1/profiles?select=id,name&role=eq.supervisor");as=await SB.q("/rest/v1/chat_supervisors?select=user_id&chat_id=eq."+CH.id)}catch(e){}
 const ids=new Set(as.map(x=>x.user_id));el.innerHTML=`<div class="card"><h2>المشرفون على هذه المجموعة</h2>${all.length?all.map(s=>`<div class="slot"><span>${esc(s.name)}</span>${ids.has(s.id)?`<button class="btn alt" style="width:auto;padding:6px 12px" onclick="svSet('${s.id}',false)">إزالة</button>`:`<button class="btn" style="width:auto;padding:6px 12px" onclick="svSet('${s.id}',true)">تعيين</button>`}</div>`).join(""):"<small>لا يوجد مشرفون. أضف مشرفاً من تبويب المستخدمين.</small>"}<small>المشرف والمدير يدخلان الحصة بصمت دون ظهورهما للمشاركين.</small></div>`}
async function svSet(uid,on){try{await rpc(on?"admin_assign_supervisor":"admin_remove_supervisor",{cid:CH.id,uid});svPanel()}catch(e){alert(e.message)}}
async function addSup(){const n=$("#ns_n").value.trim(),p=$("#ns_p").value;if(!n||p.length<6)return alert("اكتب الاسم وكلمة سر ٦ على الأقل");
 try{const em="t"+SB.hex(n.toLowerCase())+"@noorquran.app";const j=await (await fetch(SB_URL+"/auth/v1/signup",{method:"POST",headers:{apikey:SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({email:em,password:p,data:{name:n}})})).json();if(!j.access_token)throw new Error("الاسم مستخدم أو تعذر الإنشاء");
  await rpc("admin_set_role",{uid:j.user.id,r:"supervisor"});toast("تم إنشاء المشرف");adminView()}catch(e){alert(e.message)}}
async function codePanel(){let c="";try{c=((await SB.q("/rest/v1/app_settings?select=v&k=eq.teacher_code"))[0]||{}).v||""}catch(e){}
 return `<div class="card"><h2>كود تسجيل المعلمين</h2><p>أعطِ هذا الكود للمعلم، يسجّل بدخول المعلم ويكتب الكود مرة واحدة.</p><div style="font:700 22px monospace;direction:ltr;text-align:center;padding:10px;background:#fffdf3;border-radius:10px">${esc(c)||"لم يُنشأ كود بعد"}</div><button class="btn" onclick="newCode()">توليد كود جديد</button><button class="btn alt" onclick="go('chats')">كل المحادثات</button></div>`}
async function newCode(){try{await rpc("rotate_teacher_code");R.at="tc";admin()}catch(e){alert(e.message)}}

/* ---------- notifications ---------- */
const NI={msg:"💬",chat:"👨‍🏫",slot:"📅",report:"📝",cert:"🎓",req:"📨",offer:"📨",slots:"📅",teacher:"👤"};
async function bellPoll(){if(!user||!user.uid)return;let b=document.getElementById("bell");if(!b){b=document.createElement("button");b.id="bell";b.innerHTML="🔔<b id=\"bb\" hidden></b>";b.onclick=()=>go("notifs");$("#logout").before(b)}
 try{const n=await SB.q("/rest/v1/notifications?select=id&read=eq.false&limit=100");const e=$("#bb");e.textContent=n.length>99?"99+":toAr(n.length);e.hidden=!n.length}catch(e){}}
setInterval(()=>{if(document.visibilityState=="visible")bellPoll()},15000);
async function notifsView(){view("الإشعارات",`<div class="card">جاري التحميل...</div>`,null);$("#tabs").innerHTML="";let l=[];try{l=await SB.q("/rest/v1/notifications?select=*&order=created_at.desc&limit=60")}catch(e){}
 view("الإشعارات",`<button class="btn alt" onclick="readAll()">تعليم الكل كمقروء</button>`+(l.length?l.map(n=>`<div class="req ${n.read?"":"unread"}" onclick="openNotif(${n.id},'${esc(n.link||"")}')"><div class="gl">${NI[n.kind]||"🔔"}</div><div style="flex:1"><b>${esc(n.body)}</b><small>${fdt(n.created_at)}</small></div></div>`).join(""):`<div class="card">لا توجد إشعارات.</div>`),null);$("#tabs").innerHTML="";bellPoll()}
async function openNotif(id,link){try{await SB.q("/rest/v1/notifications?id=eq."+id,{m:"PATCH",h:{Prefer:"return=minimal"},b:{read:true}})}catch(e){}bellPoll();if(link)go(link)}
async function readAll(){try{await SB.q("/rest/v1/notifications?read=eq.false",{m:"PATCH",h:{Prefer:"return=minimal"},b:{read:true}})}catch(e){}notifsView()}
/* ---------- certificates ---------- */
async function drawCert(c){try{await document.fonts.load('700 56px Amiri');await document.fonts.load('40px Tajawal')}catch(e){}
 const cv=document.createElement("canvas");cv.width=1200;cv.height=850;const g=cv.getContext("2d");g.direction="rtl";g.textAlign="center";
 const gr=g.createLinearGradient(0,0,0,850);gr.addColorStop(0,"#fffdf3");gr.addColorStop(1,"#f6ecc9");g.fillStyle=gr;g.fillRect(0,0,1200,850);
 g.strokeStyle="#c9a227";g.lineWidth=14;g.strokeRect(28,28,1144,794);g.strokeStyle="#0b6b4f";g.lineWidth=3;g.strokeRect(52,52,1096,746);
 g.fillStyle="#c9a227";g.font="46px Amiri";[[90,110],[1110,110],[90,770],[1110,770]].forEach(p=>g.fillText("✦",p[0],p[1]));
 g.fillStyle="#0b6b4f";g.font="28px Amiri";g.fillText("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",600,110);
 g.fillStyle="#063d2e";g.font="700 50px Amiri";g.fillText(c.academy||"منصة نور القرآن",600,185);
 g.fillStyle="#b8860b";g.font="700 92px Amiri";g.fillText("شهادة تقدير",600,300);
 const f=c.student_gender=="أنثى";
 g.fillStyle="#333";g.font="500 36px Tajawal";g.fillText("يشهد المعلم "+c.teacher_name+" ويتشرف بتكريم "+(f?"الطالبة":"الطالب"),600,375);
 g.fillStyle="#0b6b4f";g.font="700 84px Amiri";g.fillText(c.student_name,600,475);
 g.fillStyle="#333";g.font="500 36px Tajawal";g.fillText(f?"لتميّزها وإتمامها حفظ سورة":"لتميّزه وإتمامه حفظ سورة",600,545);
 g.fillStyle="#b8860b";g.font="700 76px Amiri";g.fillText(c.surah,600,630);
 g.fillStyle="#0b6b4f";g.font="500 32px Tajawal";g.fillText("بارك الله فيك وجعلك من أهل القرآن، واصل بنفس الهمة يا بطل!",600,700);
 g.fillStyle="#555";g.font="26px Tajawal";g.textAlign="left";g.fillText(new Date(c.created_at).toLocaleDateString("ar-EG",{year:"numeric",month:"long",day:"numeric"}),110,760);
 g.textAlign="right";g.fillText("المعلم: "+c.teacher_name,1090,760);return cv.toDataURL("image/png")}
async function certView(id){view("شهادة التقدير",`<div class="card">جاري التحضير...</div>`,null);$("#tabs").innerHTML="";let c;try{c=(await SB.q("/rest/v1/certificates?select=*&id=eq."+id))[0]}catch(e){}if(!c)return go("chats");
 const u=await drawCert(c);view("شهادة التقدير",`<img src="${u}" style="width:100%;border-radius:12px;box-shadow:0 6px 24px #0003"><a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" download="شهادة-${esc(c.student_name)}-${esc(c.surah)}.png" href="${u}">حفظ الشهادة كصورة</a>`,null);$("#tabs").innerHTML=""}
async function academyCard(){let v="";try{v=((await SB.q("/rest/v1/app_settings?select=v&k=eq.academy_name"))[0]||{}).v||""}catch(e){}
 return `<div class="card"><h2>اسم الأكاديمية على الشهادات</h2><input id="acn" value="${esc(v)}"><button class="btn" onclick="saveAcademy()">حفظ الاسم</button></div>`}
async function saveAcademy(){try{await SB.q("/rest/v1/app_settings?k=eq.academy_name",{m:"PATCH",h:{Prefer:"return=minimal"},b:{v:$("#acn").value.trim()}});toast("تم حفظ الاسم")}catch(e){alert(e.message)}}
function pwCard(){return `<div class="card"><h2>تغيير كلمة سر المدير</h2><input id="pc0" type="password" placeholder="كلمة السر الحالية" dir="ltr" autocomplete="current-password"><input id="pc1" type="password" placeholder="كلمة السر الجديدة (٨ أحرف على الأقل)" dir="ltr" autocomplete="new-password"><input id="pc2" type="password" placeholder="أعد كتابة الجديدة" dir="ltr" autocomplete="new-password"><button class="btn" onclick="changeMyPw()">حفظ كلمة السر الجديدة</button><div id="pcerr" style="color:#c62828"></div></div>`}
async function changeMyPw(){const e=$("#pcerr"),a=$("#pc0").value,b=$("#pc1").value,c=$("#pc2").value;e.textContent="";
 if(!a)return e.textContent="اكتب كلمة السر الحالية";if(b.length<8)return e.textContent="الجديدة لازم ٨ أحرف على الأقل";if(b!==c)return e.textContent="كلمتا السر الجديدتان غير متطابقتين";if(b===a)return e.textContent="الجديدة لازم تختلف عن الحالية";
 try{const em=(SB.ses()||{}).user&&SB.ses().user.email;if(!em)throw new Error("سجّل الدخول من جديد");await SB.signIn(em,a)}catch(x){return e.textContent=(x.status==400||x.status==401)?"كلمة السر الحالية غير صحيحة":x.message}
 try{await SB.raw("/auth/v1/user",{m:"PUT",b:{password:b}});$("#pc0").value=$("#pc1").value=$("#pc2").value="";toast("تم تغيير كلمة السر")}catch(x){e.textContent="تعذر التغيير: "+x.message}}
new MutationObserver(()=>document.querySelectorAll("input[type=datetime-local]:not([min])").forEach(i=>i.min=nowMin())).observe(document.body,{childList:true,subtree:true});
route();
