const $=s=>document.querySelector(s),app=$("#app");
if(location.search.includes("demo"))localStorage.setItem("user",JSON.stringify({name:"أحمد",role:"student"}));
const LS={g:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},s:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
const API="https://api.alquran.cloud/v1/";
let user=LS.g("user",null),surahs=null,stack=[],audio=new Audio(),cur=null;
const ADMIN_PASS="1234"; // نموذج تجريبي فقط
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const noE=s=>String(s).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{24C2}\u{3030}\u{27B0}]/gu,"").trim();
const IC={home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',quran:'<path d="M4 4h7a3 3 0 0 1 1 .2A3 3 0 0 1 13 4h7v15h-7a2 2 0 0 0-2 1 2 2 0 0 0-2-1H4zM12 5v15"/>',tafsir:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.700 1-2.500A6 6 0 0 0 12 3z"/>',tajweed:'<path d="M12 4L2 9l10 5 10-5zM6 11.500V16c0 1.500 3 3 6 3s6-1.500 6-3v-4.500M22 9v6"/>',teacher:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7"/>'};
const svg=(n,s=26)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
const pad=n=>String(n).padStart(3,"0");
const toAr=n=>String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
async function jget(u){const r=await fetch(API+u);return (await r.json()).data}
async function getSurahs(){if(!surahs)surahs=await jget("surah");return surahs}
function go(route){location.hash=route}
function tajweed(t,on){ // يحول وسوم alquran.cloud
 if(!on)return esc(t.replace(/\[[a-z]+(?::\d+)?\[([^\]]*)\]/g,"$1"));
 return esc(t).replace(/\[([a-z])(?::\d+)?\[([^\]]*)\]/g,(m,c,x)=>`<span class="tj-${c}">${x}</span>`)}
const TABS=[["home","home","الرئيسية"],["quran","quran","القرآن"],["tafsir","tafsir","التفسير"],["tajweed","tajweed","التجويد"],["teacher","teacher","معلم"]];
function setTabs(a){$("#tabs").innerHTML=TABS.map(t=>`<button class="${a==t[0]?"on":""}" onclick="go('${t[0]}')"><i>${svg(t[1],24)}</i>${t[2]}</button>`).join("")}
function view(title,html,tab){$("#title").textContent=title;app.innerHTML=html;setTabs(tab);window.scrollTo(0,0)}
$("#back").onclick=()=>history.back();
$("#logout").onclick=()=>{user=null;LS.s("user",null);go("login")};
async function route(){
 const [r,a,b]=(location.hash.slice(1)||"home").split("/");
 $("#logout").style.visibility=user?"visible":"hidden";
 if(!user&&r!="login")return login();
 if(r=="login")return login();
 if(r=="home")return home();
 if(r=="quran")return a?reader(+a):quranList();
 if(r=="tafsir")return tafsir(a?+a:null);
 if(r=="tajweed")return a?lesson(a):tajList();
 if(r=="teacher")return teacher();
 if(r=="admin")return admin();
 home()}
window.onhashchange=route;
function login(){
 $("#tabs").innerHTML="";
 view("نور القرآن",`<div class="hero"><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>منصة تعليم القرآن الكريم وعلومه</div>
 <div class="card"><h2>تسجيل الدخول / حساب جديد</h2>
 <input id="nm" placeholder="الاسم"><input id="em" type="email" placeholder="البريد الإلكتروني"><input id="pw" type="password" placeholder="كلمة المرور">
 <button class="btn" id="go">دخول كطالب</button><button class="btn alt" id="adm">دخول المدير</button>
 <small style="color:#888">نموذج تجريبي: أي بيانات تقبل. في النسخة الحقيقية الحسابات محفوظة على السيرفر.</small></div>`);
 $("#go").onclick=()=>{const n=$("#nm").value.trim()||"طالب";user={name:n,email:$("#em").value,role:"student"};LS.s("user",user);go("home")};
 $("#adm").onclick=()=>{const p=prompt("رمز المدير (تجريبي: 1234)");if(p==ADMIN_PASS){user={name:"المدير",role:"admin"};LS.s("user",user);go("admin")}}}
function home(){view("نور القرآن",`<section class="hero"><div class="hello">السلام عليكم ${esc(user.name)}</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><p>﴿ وَرَتِّلِ ٱلْقُرْءَانَ تَرْتِيلًا ﴾</p><button class="btn gold" onclick="go('quran/1')">ابدأ القراءة الآن</button></section>
 <h2 class="sec">ماذا تريد أن تتعلّم؟</h2><div class="grid">
 <div class="tile t1" onclick="go('quran')"><div class="ic">${svg("quran",34)}</div><b>القرآن الكريم</b><small>مصحف المعلّم وألوان التجويد</small></div>
 <div class="tile t2" onclick="go('tafsir')"><div class="ic">${svg("tafsir",34)}</div><b>التفسير واللطائف</b><small>تفسير وفيديوهات</small></div>
 <div class="tile t3" onclick="go('tajweed')"><div class="ic">${svg("tajweed",34)}</div><b>أحكام التجويد</b><small>دروس مصوّرة ومخارج</small></div>
 <div class="tile t4" onclick="go('teacher')"><div class="ic">${svg("teacher",34)}</div><b>اطلب معلماً</b><small>حلقة أونلاين</small></div></div>
 <div class="card verse"><div class="vt">«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»</div><small>رواه البخاري</small></div>`,"home")}
async function quranList(){
 view("القرآن الكريم",`<input id="q" placeholder="🔍 ابحث عن سورة..."><div id="ls">جاري التحميل...</div>`,"quran");
 const s=await getSurahs();const draw=()=>{const q=$("#q").value.trim();$("#ls").innerHTML=s.filter(x=>!q||x.name.includes(q)||x.englishName.toLowerCase().includes(q.toLowerCase())||String(x.number)==q).map(x=>`<div class="surah" onclick="go('quran/${x.number}')"><div class="n">${toAr(x.number)}</div><div class="nm">${x.name}</div><small>${toAr(x.numberOfAyahs)} آية · ${x.revelationType=="Meccan"?"مكية":"مدنية"}</small></div>`).join("")};
 $("#q").oninput=draw;draw()}
async function reader(n){
 view("...",`<div id="rb">جاري التحميل...</div>`,"quran");
 const [info,taj]=await Promise.all([getSurahs(),jget(`surah/${n}/quran-tajweed`)]);
 $("#title").textContent=taj.name;
 const rec=LS.g("rec",RECITERS[0].id),tj=LS.g("tj",true);
 const bs=n!=1&&n!=9?`<div class="ayah" style="text-align:center"><span class="t" style="font-size:26px">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span></div>`:"";
 $("#rb").innerHTML=`<div class="card"><div class="row"><select id="rec" style="flex:1">${RECITERS.map(r=>`<option value="${r.id}" ${r.id==rec?"selected":""}>${r.n}</option>`).join("")}</select>
 <label class="row"><input type="checkbox" id="tj" ${tj?"checked":""} style="width:auto"> ألوان التجويد</label></div>
 <button class="btn" id="pa">▶ تشغيل السورة كاملة</button>
 <div class="legend" id="lg" style="display:${tj?"flex":"none"}">${TAJ_LEGEND.map(l=>`<span style="color:${l[2]}">● ${l[1]}</span>`).join("")}</div></div>
 ${bs}`+taj.ayahs.map(a=>{let t=a.text;if(a.numberInSurah==1&&n!=1)t=t.replace(/^[^ ]+ [^ ]+ [^ ]+ [^ ]+ /,"");return `<div class="ayah" id="a${a.numberInSurah}"><div class="t">${tajweed(t,tj)} <span style="color:var(--gold)">﴿${toAr(a.numberInSurah)}﴾</span></div><div class="tools"><button onclick="playAyah(${n},${a.numberInSurah},false)">▶ استماع</button><button onclick="playAyah(${n},${a.numberInSurah},true)">↻ تكرار</button><button onclick="go('tafsir/${n}')">تفسير</button></div></div>`}).join("");
 $("#rec").onchange=e=>LS.s("rec",e.target.value);
 $("#tj").onchange=e=>{LS.s("tj",e.target.checked);reader(n)};
 $("#pa").onclick=()=>playAyah(n,1,false,true);
 window._max=taj.numberOfAyahs}
function playAyah(s,a,loop,cont){
 cur={s,a,loop,cont};audio.src=`https://everyayah.com/data/${LS.g("rec",RECITERS[0].id)}/${pad(s)}${pad(a)}.mp3`;audio.play();
 document.querySelectorAll(".ayah").forEach(e=>e.classList.remove("playing"));const el=$("#a"+a);if(el){el.classList.add("playing");el.scrollIntoView({block:"center",behavior:"smooth"})}
 let p=$("#player");if(!p){p=document.createElement("div");p.id="player";document.body.append(p)}
 p.style.display="flex";p.innerHTML=`<button onclick="audio.paused?audio.play():audio.pause()">⏯</button><span style="flex:1">الآية ${toAr(a)}${loop?" · تكرار":""}</span><button onclick="audio.pause();$('#player').style.display='none'">✖</button>`}
audio.onended=()=>{if(!cur)return;if(cur.loop)return playAyah(cur.s,cur.a,true);if(cur.cont&&cur.a<window._max)playAyah(cur.s,cur.a+1,false,true)};
async function tafsir(n){
 const s=await getSurahs();
 if(!n){return view("علوم القرآن: التفسير",`<div class="tabs2"><button class="on">تفسير الآيات</button><button onclick="document.getElementById('vids').scrollIntoView({behavior:'smooth'})">فيديوهات ولطائف</button></div>
  <h2>اختر سورة لقراءة تفسيرها</h2>${s.map(x=>`<div class="surah" onclick="go('tafsir/${x.number}')"><div class="n">${toAr(x.number)}</div><div class="nm">${x.name}</div></div>`).join("")}
  <h2 id="vids">فيديوهات تفسير ولطائف قرآنية</h2><div id="vl"></div><div id="vp"></div>`,"tafsir");
  vlist(TAFSIR_VIDEOS);return}
 view("...","جاري التحميل...","tafsir");
 const id=LS.g("tf",TAFSIRS[0][0]);
 const [t,tf]=await Promise.all([jget(`surah/${n}/quran-uthmani`),jget(`surah/${n}/${id}`)]);
 $("#title").textContent="تفسير "+t.name;
 app.innerHTML=`<select id="tf">${TAFSIRS.map(x=>`<option value="${x[0]}" ${x[0]==id?"selected":""}>${x[1]}</option>`).join("")}</select>`+t.ayahs.map((a,i)=>`<div class="ayah"><div class="t" style="font-size:24px">${esc(a.text)} ﴿${toAr(a.numberInSurah)}﴾</div><div class="tafsir">${esc(tf.ayahs[i].text)}</div></div>`).join("");
 $("#tf").onchange=e=>{LS.s("tf",e.target.value);tafsir(n)}}
function vlist(v,box){$("#vl").innerHTML=v.map(x=>`<div class="vcard" onclick="vplay('${x.id}')"><span class="pl">▶</span><span>${esc(x.t)}</span></div>`).join("")}
function vplay(id){const b=$("#vp");b.innerHTML=`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1" allow="accelerometer;autoplay;encrypted-media;picture-in-picture;fullscreen" allowfullscreen></iframe></div>`;b.scrollIntoView({behavior:"smooth",block:"center"})}
function tajList(){view("علوم القرآن: التجويد",`<section class="hero small"><div class="bism" style="font-size:24px">دروس التجويد</div><p>بالرسومات والفيديوهات</p></section>`+LESSONS.map(l=>`<div class="tile lt" onclick="go('tajweed/${l.k}')"><div class="gl">${l.ic}</div><div><b>${l.t}</b><small>${l.d}</small></div></div>`).join(""),"tajweed")}
function lesson(k){const l=LESSONS.find(x=>x.k==k);
 view(l.t,`<div class="lesson"><div class="gl big">${l.ic}</div><h2>${l.t}</h2><p>${l.d}</p>
 ${l.map?l.map.map(m=>`<div class="card"><b>${noE(m[0])}</b><div class="letters">${m[1]}</div></div>`).join(""):""}
 ${l.pts?l.pts.map(p=>`<span class="pill">${noE(p)}</span>`).join(""):""}</div>
 <h2>فيديوهات الدرس</h2><div id="vl"></div><div id="vp"></div>`,"tajweed");vlist(l.v)}
function teacher(){
 view("طلب معلم أونلاين",`<div class="card"><h2>املأ البيانات وسنتواصل معك</h2>
 <input id="t_name" placeholder="اسم الطالب"><input id="t_age" type="number" placeholder="السن">
 <select id="t_g"><option value="">النوع</option><option>ذكر</option><option>أنثى</option></select>
 <select id="t_mem"><option value="">حافظ لحد فين؟</option><option>لا يحفظ شيئاً</option>${(surahs||[]).map(s=>`<option>${s.name}</option>`).join("")}<option>جزء عمّ</option><option>أكثر من 5 أجزاء</option><option>القرآن كاملاً</option></select>
 <select id="t_lv"><option value="">مستوى التمكن</option>${LEVELS.map(x=>`<option>${x}</option>`).join("")}</select>
 <input id="t_ph" type="tel" placeholder="رقم الهاتف / واتساب" dir="ltr"><textarea id="t_nt" rows="2" placeholder="ملاحظات (اختياري)"></textarea>
 <button class="btn" id="t_go">إرسال الطلب</button></div>`,"teacher");
 getSurahs().then(s=>{const m=$("#t_mem");if(m&&m.options.length<5){m.innerHTML=`<option value="">حافظ لحد فين؟</option><option>لا يحفظ شيئاً</option>`+s.map(x=>`<option>${x.name}</option>`).join("")+`<option>جزء عمّ</option><option>أكثر من 5 أجزاء</option><option>القرآن كاملاً</option>`}});
 $("#t_go").onclick=()=>{const r={name:$("#t_name").value,age:$("#t_age").value,g:$("#t_g").value,mem:$("#t_mem").value,lv:$("#t_lv").value,ph:$("#t_ph").value,nt:$("#t_nt").value,at:new Date().toLocaleString("ar")};
  if(!r.name||!r.age||!r.g||!r.mem||!r.lv||!r.ph)return alert("من فضلك أكمل كل البيانات");
  const l=LS.g("reqs",[]);l.unshift(r);LS.s("reqs",l);
  app.innerHTML=`<div class="ok"><div style="font-size:50px">✓</div><h2>تم إرسال طلبك</h2>سيتواصل معك المدير قريباً على الرقم ${esc(r.ph)}</div>`}}
function admin(){const l=LS.g("reqs",[]);
 view("لوحة المدير",`<h2>طلبات المعلمين (${toAr(l.length)})</h2>`+(l.length?`<div class="card" style="overflow:auto"><table><tr><th>الاسم</th><th>السن</th><th>النوع</th><th>الحفظ</th><th>المستوى</th><th>تواصل</th></tr>${l.map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(r.age)}</td><td>${esc(r.g)}</td><td>${esc(r.mem)}</td><td>${esc(r.lv)}</td><td><a href="https://wa.me/${esc(r.ph.replace(/\D/g,""))}">واتساب</a></td></tr>`).join("")}</table></div>`:`<div class="card">لا توجد طلبات بعد. جرّب إرسال طلب من حساب طالب.</div>`),"");}
route();
