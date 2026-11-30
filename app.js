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
function view(title,html,tab){stopAudio(true);$("#title").textContent=title;app.innerHTML=html;$("#tabs").innerHTML=tab===null?"":TABS.map(t=>`<button class="${tab==t[0]?"on":""}" onclick="go('${t[0]}')"><i>${svg(t[1],24)}</i>${t[2]}</button>`).join("");window.scrollTo(0,0);hud()}
function hud(){const el=$("#hud");if(!user||user.role=="admin"){if(el)el.remove();return}const p=P();let h=el;if(!h){h=document.createElement("div");h.id="hud";h.onclick=()=>go("me");$("header").after(h)}h.innerHTML=`<span>${svg("star",16,"currentColor")} ${toAr(p.pts)} نقطة</span><span>المستوى ${toAr(level(p.pts))}</span><span>${toAr(p.streak.c||0)} يوم متتالي</span>`}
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
 if(!user||r=="login")return login();
 if(!R.cl){R.cl=1;if(user.uid)loadContent().then(()=>{});}
 if(user.role=="admin"&&!["admin","adminreq","logout"].includes(r))return admin();
 await getSurahs().catch(()=>{});
 ({home,quran:()=>a=='list'?quranList():a=='mushaf'?mushaf(b?+b:(+LS.g('mpage',1)||1)):a?reader(+a,b?+b:null):quranChoose(),tafsir:()=>a?tafsirPage(+a):tafsirList(),tajweed:()=>a?lesson(a):tajList(),teacher,game,me:profile,admin,adminreq:()=>reqDetail(a)}[r]||home)()}
window.onhashchange=()=>{closeSheet();route()};
/* ---------- login ---------- */
function login(adminMode){
 $("#tabs").innerHTML="";const h=$("#hud");if(h)h.remove();
 view("نور القرآن",`<section class="hero"><div class="hello">أهلاً بك</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><p>منصة تعليم القرآن الكريم وعلومه للأطفال</p></section>`+(adminMode?
 `<div class="card"><h2>دخول المدير</h2><input id="ae" type="email" placeholder="البريد الإلكتروني" dir="ltr"><input id="ap" type="password" placeholder="كلمة السر" dir="ltr"><button class="btn" id="ago">دخول</button><button class="btn alt" id="aback">رجوع</button><div id="lerr" style="color:#c62828"></div></div>`:
 `<div class="card"><h2>من أنت؟</h2><input id="nm" placeholder="اكتب اسمك"><input id="pw" type="password" placeholder="كلمة السر (٦ أحرف أو أرقام على الأقل)" dir="ltr">
 <button class="btn" id="go">ابدأ رحلتي</button><button class="btn alt" id="adm">دخول المدير</button><div id="lerr" style="color:#c62828"></div>
 <small style="color:#888">أول مرة؟ اكتب اسمك وكلمة سر تختارها وسيُنشأ حسابك. تقدّمك يُحفظ ويظهر على أي جهاز.</small></div>`),null);
 const err=m=>{$("#lerr").textContent=m};
 if(adminMode){$("#aback").onclick=()=>login();$("#ago").onclick=async()=>{err("");try{const j=await SB.signIn($("#ae").value.trim(),$("#ap").value);const pr=await SB.q("/rest/v1/profiles?select=name,role&id=eq."+j.user.id);if(!pr[0]||pr[0].role!="admin"){SB.signOut();return err("هذا الحساب ليس مديراً")}user={name:"المدير",role:"admin",uid:j.user.id};LS.s("user",user);go("admin")}catch(e){err("بيانات الدخول غير صحيحة")}};return}
 $("#adm").onclick=()=>login(true);
 $("#go").onclick=async()=>{err("");const n=$("#nm").value.trim(),p=$("#pw").value;if(!n)return err("اكتب اسمك");if(p.length<6)return err("كلمة السر لازم ٦ على الأقل");
  const em=SB.stuEmail(n);$("#go").disabled=true;let j;
  try{try{j=await SB.signIn(em,p)}catch(e){if(e.status==400||e.status==401){try{j=await SB.signUp(em,p,n)}catch(e2){$("#go").disabled=false;return err(/registered|exists/i.test(e2.message)?"الاسم مستخدم وكلمة السر غير صحيحة":"تعذر إنشاء الحساب: "+e2.message)}}else throw e}
  }catch(e){$("#go").disabled=false;return err("تعذر الاتصال، حاول مرة أخرى")}
  user={name:n,role:"student",uid:j.user.id};LS.s("user",user);await pullProg();await loadContent();const pp=P();touchStreak(pp);saveP(pp);go("home")}}
/* ---------- home ---------- */
function home(){const p=P(),l=p.last,si=l&&surahs&&surahs.find(x=>x.number==l.s);
 view("نور القرآن",`<section class="hero"><div class="hello">السلام عليكم يا ${esc(user.name)}</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>
 ${si?`<button class="btn gold" onclick="go('quran/${l.s}/${l.a}')">أكمل من حيث توقفت: ${si.name.replace(/^سُورَةُ\s*/,"")} آية ${toAr(l.a)}</button>`:`<button class="btn gold" onclick="go('quran/1/1')">ابدأ القراءة الآن</button>`}</section>
 <h2 class="sec">ماذا تريد أن تتعلّم؟</h2><div class="grid">
 <div class="tile t1" onclick="go('quran')"><div class="ic">${svg("quran",34)}</div><b>القرآن الكريم</b><small>آية آية بالصوت والألوان</small></div>
 <div class="tile t2" onclick="go('tafsir')"><div class="ic">${svg("tafsir",34)}</div><b>التفسير واللطائف</b><small>تفسير وفيديوهات</small></div>
 <div class="tile t3" onclick="go('tajweed')"><div class="ic">${svg("tajweed",34)}</div><b>أحكام التجويد</b><small>المخارج حرفاً حرفاً</small></div>
 <div class="tile t4" onclick="go('teacher')"><div class="ic">${svg("teacher",34)}</div><b>اطلب معلماً</b><small>حلقة أونلاين</small></div></div>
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
 const x=M.ay[i];audio.src=`https://everyayah.com/data/${LS.g("rec",RECITERS[0].id)}/${pad(x.surah.number)}${pad(x.numberInSurah)}.mp3`;audio.onended=()=>mPlay(M.i+1);audio.play().catch(()=>{});mPP(true)}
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
function playCur(){audio.src=`https://everyayah.com/data/${LS.g("rec",RECITERS[0].id)}/${pad(R.n)}${pad(R.a)}.mp3`;audio.onended=onEnd;audio.play().catch(()=>{});setPP(true)}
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
function teacher(){view("طلب معلم أونلاين",`<div class="card"><h2>املأ البيانات وسيتواصل معك المدير</h2>
 <input id="t_name" placeholder="اسم الطالب"><input id="t_age" type="number" placeholder="السن">
 <select id="t_g"><option value="">النوع</option><option>ذكر</option><option>أنثى</option></select>
 <select id="t_mem"><option value="">حافظ لحد فين؟</option><option>لا يحفظ شيئاً</option>${surahs.map(s=>`<option>${s.name.replace(/^سُورَةُ\s*/,"")}</option>`).join("")}<option>جزء عمّ كاملاً</option><option>أكثر من ٥ أجزاء</option><option>القرآن كاملاً</option></select>
 <select id="t_lv"><option value="">مستوى التمكن</option>${LEVELS.map(x=>`<option>${x}</option>`).join("")}</select>
 <input id="t_ph" type="tel" placeholder="رقم الهاتف / واتساب (مع كود الدولة)" dir="ltr"><textarea id="t_nt" rows="2" placeholder="ملاحظات (اختياري)"></textarea>
 <button class="btn" id="t_go">إرسال الطلب</button></div>`,"home");
 $("#t_go").onclick=async()=>{const r={name:$("#t_name").value,age:$("#t_age").value,g:$("#t_g").value,mem:$("#t_mem").value,lv:$("#t_lv").value,ph:$("#t_ph").value,nt:$("#t_nt").value};
  if(!r.name||!r.age||!r.g||!r.mem||!r.lv||!r.ph)return alert("من فضلك أكمل كل البيانات");
  if(!user.uid)return alert("سجّل دخولك بحسابك أولاً");
  $("#t_go").disabled=true;
  try{await SB.q("/rest/v1/requests",{m:"POST",h:{Prefer:"return=minimal"},b:{user_id:user.uid,name:r.name,age:+r.age,gender:r.g,memorized:r.mem,level:r.lv,phone:r.ph,student_note:r.nt,by_name:user.name,status:"جديد"}})}catch(e){$("#t_go").disabled=false;return alert("تعذر إرسال الطلب: "+e.message)}
  const p=P();p.teacher++;saveP(p);checkBadges();
  app.innerHTML=`<div class="ok"><div class="gl big" style="margin:auto">${svg("check",40)}</div><h2>تم إرسال طلبك</h2>سيتواصل معك المدير قريباً على الرقم ${esc(r.ph)}</div>`}}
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
function qListen(){const c=G.cur;audio.pause();audio.src=`https://everyayah.com/data/${LS.g("rec",RECITERS[0].id)}/${pad(c.s)}${pad(c.a)}.mp3`;audio.onended=null;audio.play().catch(()=>{})}
function pick(i){if(G.lock)return;G.lock=true;const c=G.cur,ok=c.opts[i]==c.right,b=$("#o"+i);const bl=$("#bl");bl.textContent=c.right;bl.className="blank show";
 if(ok){G.ok++;b.classList.add("good");addPts(2);toast("أحسنت يا "+user.name+"!")}else{b.classList.add("bad");c.opts.forEach((o,j)=>{if(o==c.right)$("#o"+j).classList.add("good")});toast("الكلمة الصحيحة: "+c.right)}
 setTimeout(()=>{G.q++;if(G.q>=G.n)endQ();else nextQ()},1500)}
function endQ(){const p=P();p.quiz=p.quiz||{played:0,perfect:0};p.quiz.played++;let bonus=0;if(G.ok==G.n){p.quiz.perfect++;bonus=5;p.pts+=5}saveP(p);checkBadges();hud();if(G.ok>=G.n-1)confetti();
 const stars=G.ok>=G.n?3:G.ok>=3?2:G.ok>=1?1:0;
 view("تحدّي الكلمات",`<div class="card center"><div class="stars">${[1,2,3].map(i=>`<span class="${i<=stars?"on":""}">${svg("star",44,i<=stars?"currentColor":"none")}</span>`).join("")}</div><h2>${G.ok==G.n?"ممتاز! كلها صح":G.ok>=3?"أحسنت!":"حاول مرة أخرى، ستنجح"}</h2><p>أجبت ${toAr(G.ok)} من ${toAr(G.n)} · +${toAr(G.ok*2+bonus)} نقطة</p><button class="btn" onclick="game()">العب مرة أخرى</button><button class="btn alt" onclick="go('home')">الرئيسية</button></div>`,"home")}
/* ---------- admin ---------- */
const mapReq=r=>({id:r.id,name:r.name||"",age:r.age,g:r.gender||"",mem:r.memorized||"",lv:r.level||"",ph:r.phone||"",nt:r.student_note||"",at:new Date(r.created_at).toLocaleString("ar"),st:r.status,note:r.note||"",by:r.by_name||""});
async function loadReqs(){try{const r=await SB.q("/rest/v1/requests?select=*&order=created_at.desc");R.reqs=r.map(mapReq);R.reqErr=null}catch(e){R.reqErr=e.message;R.reqs=R.reqs||[]}}
async function admin(){view("لوحة المدير",`<div class="card">جاري التحميل...</div>`,null);$("#tabs").innerHTML="";await loadReqs();await loadContent();adminView()}
function adminView(){const l=R.reqs||[],f=R.af||"الكل",tab=R.at||"req";
 const vis=l.filter(r=>f=="الكل"||r.st==f);
 view("لوحة المدير",`<div class="tabs2"><button class="${tab=="req"?"on":""}" onclick="R.at='req';adminView()">طلبات المعلمين (${toAr(l.length)})</button><button class="${tab=="ct"?"on":""}" onclick="R.at='ct';adminView()">إدارة المحتوى</button></div>`+(R.reqErr?`<div class="card" style="color:#c62828">خطأ: ${esc(R.reqErr)}</div>`:"")+(tab=="req"?
 `<div class="row chips">${["الكل","جديد","تم التواصل","تم التعيين","مغلق"].map(s=>`<button class="chip ${f==s?"on":""}" onclick="R.af='${s}';adminView()">${s}</button>`).join("")}<button class="chip" onclick="admin()">تحديث</button></div>`+
 (vis.length?vis.map(r=>`<div class="req" onclick="go('adminreq/${r.id}')"><div class="gl">${esc(r.name[0]||"؟")}</div><div style="flex:1"><b>${esc(r.name)}</b><small>${esc(r.age)} سنة · ${esc(r.g)} · ${esc(r.lv)}</small><small>يحفظ: ${esc(r.mem)}</small><small dir="ltr" style="text-align:right">${esc(r.ph)}</small></div><span class="act" onclick="event.stopPropagation()"><a class="ic wa" href="${waLink(r.ph)}" target="_blank" rel="noopener">${svg("wa",20,"currentColor")}</a><a class="ic tel" href="tel:${telNum(r.ph)}">${svg("phone",20,"currentColor")}</a></span><span class="st st-${r.st=="جديد"?"n":r.st=="مغلق"?"c":"o"}">${r.st}</span></div>`).join(""):`<div class="card">لا توجد طلبات.</div>`):contentAdmin()),null);$("#tabs").innerHTML=""}
function telNum(p){return String(p||"").replace(/[^\d+]/g,"")}
function waLink(p){let d=String(p||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);else if(d.length==8)d="968"+d;else if(d.startsWith("0"))d="968"+d.slice(1);return "https://wa.me/"+d}
async function reqDetail(id){if(!R.reqs)await loadReqs();const r=(R.reqs||[]).find(x=>x.id==id);if(!r)return admin();
 view("تفاصيل الطلب",`<div class="card"><h2>${esc(r.name)}</h2><table><tr><th>السن</th><td>${esc(r.age)}</td></tr><tr><th>النوع</th><td>${esc(r.g)}</td></tr><tr><th>حافظ لحد</th><td>${esc(r.mem)}</td></tr><tr><th>المستوى</th><td>${esc(r.lv)}</td></tr><tr><th>الهاتف</th><td><span dir="ltr">${esc(r.ph)}</span> <a class="ic wa" href="${waLink(r.ph)}" target="_blank" rel="noopener">${svg("wa",20,"currentColor")}</a> <a class="ic tel" href="tel:${telNum(r.ph)}">${svg("phone",20,"currentColor")}</a></td></tr><tr><th>ملاحظات الطالب</th><td>${esc(r.nt||"-")}</td></tr><tr><th>وقت الطلب</th><td>${esc(r.at)}</td></tr></table>
 <a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" href="${waLink(r.ph)}" target="_blank" rel="noopener">واتساب ${esc(r.name)}</a><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-top:8px" href="tel:${telNum(r.ph)}">اتصال</a></div>
 <div class="card"><h2>إدارة الطلب</h2><select id="st">${["جديد","تم التواصل","تم التعيين","مغلق"].map(s=>`<option ${r.st==s?"selected":""}>${s}</option>`).join("")}</select><textarea id="nt" rows="3" placeholder="ملاحظات المدير (المعلم المعيّن، موعد الحلقة...)">${esc(r.note||"")}</textarea>
 <button class="btn" onclick="saveReq('${r.id}')">حفظ</button><button class="btn alt" style="color:#c62828;border-color:#c62828" onclick="delReq('${r.id}')">حذف الطلب</button></div>`,null);$("#tabs").innerHTML=""}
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
route();
