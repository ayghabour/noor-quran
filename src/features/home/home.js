import { GOAL, P, doneCount, level, lvTitle, today } from "../../core/progress.js";
import { S } from "../../core/state.js";
import { view } from "../../core/ui.js";
import { esc, svg, toAr } from "../../core/util.js";
import { BADGES } from "../../data/content.js";
import { nxt } from "../../core/router.js";
import { dashboard } from "../dashboard/dashboard.js";

import { nextCard } from "../student/student.js";
import { genderCard, certsCard } from "../celebrate/celebrate.js";

export function home() {
  homeView();
  nextCard();
}

function homeView() {
  const p = P(),
    l = p.last,
    si = l && S.surahs && S.surahs.find((x) => x.number == l.s);
  view(
    "نور القرآن",
    `<section class="hero"><div class="hello">السلام عليكم يا ${esc(S.user.name)}</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>
 ${si ? `<button class="btn gold" onclick="go('quran/${l.s}/${l.a}')">أكمل من حيث توقفت: ${si.name.replace(/^سُورَةُ\s*/, "")} آية ${toAr(l.a)}</button>` : `<button class="btn gold" onclick="go('quran/1/1')">ابدأ القراءة الآن</button>`}</section>${genderCard()}<div id="nextc"></div>
 <h2 class="sec">ماذا تريد أن تتعلّم؟</h2><div class="grid">
 <div class="tile t1" onclick="go('quran')"><div class="ic">${svg("quran", 34)}</div><b>القرآن الكريم</b><small>آية آية بالصوت والألوان</small></div>
 <div class="tile t2" onclick="go('tafsir')"><div class="ic">${svg("tafsir", 34)}</div><b>التفسير واللطائف</b><small>تفسير وفيديوهات</small></div>
 <div class="tile t3" onclick="go('tajweed')"><div class="ic">${svg("tajweed", 34)}</div><b>أحكام التجويد</b><small>المخارج حرفاً حرفاً</small></div>
 <div class="tile t4" onclick="go('teacher')"><div class="ic">${svg("teacher", 34)}</div><b>اطلب معلماً</b><small>حلقة أونلاين</small></div>
 <div class="tile t1" onclick="go('chats')"><div class="ic">💬</div><b>محادثاتي</b><small>مع معلمك والحصص</small></div>
 <div class="tile t4" onclick="go('sub')"><div class="ic">💳</div><b>الاشتراك والحصص</b><small>باقات حلقات المعلم أونلاين</small></div></div>
 <div class="card dgoal"><div class="row"><div class="gl">${svg("check", 26)}</div><div style="flex:1"><b>هدف اليوم: ${toAr(Math.min(GOAL, p.day && p.day.d == today() ? p.day.n : 0))} من ${toAr(GOAL)} آيات</b><div class="bar"><i style="width:${Math.min(100, ((p.day && p.day.d == today() ? p.day.n : 0) / GOAL) * 100)}%"></i></div><small>أكمل ${toAr(GOAL)} آيات اليوم وخذ ٥ نقاط هدية</small></div></div></div>
 <div class="card goal" onclick="go('game')"><div class="row"><div class="gl">${svg("star", 26)}</div><div style="flex:1"><b>تحدّي الكلمات</b><small>أي كلمة ناقصة في الآية؟ العب واجمع النجوم</small></div></div></div>
 <div class="card goal" onclick="go('me')"><div class="row"><div class="gl">${svg("trophy", 28)}</div><div style="flex:1"><b>إنجازاتي</b><div class="bar"><i style="width:${Math.min(100, doneCount(p) * 2)}%"></i></div><small>${toAr(doneCount(p))} آية · ${toAr(p.badges.length)} شارة من ${toAr(BADGES.length)}</small></div></div></div>`,
    "home",
  );
}

export function profile() {
  const p = P();
  const lv = level(p.pts),
    nxt = lv * 50;
  view(
    "نجومي",
    `<section class="hero small"><div class="gl big" style="margin:0 auto 8px;background:#ffffff26">${esc(S.user.name[0])}</div><div class="bism" style="font-size:26px">${esc(S.user.name)}</div><p>المستوى ${toAr(lv)} · ${lvTitle(lv)}</p><div class="bar light"><i style="width:${((p.pts % 50) / 50) * 100}%"></i></div><small>${toAr(p.pts)} نقطة · باقي ${toAr(nxt - p.pts)} للمستوى التالي</small></section>
 <div class="stats"><div><b>${toAr(doneCount(p))}</b><small>آية</small></div><div><b>${toAr(p.letters.length)}</b><small>حرف</small></div><div><b>${toAr(p.vids.length)}</b><small>فيديو</small></div><div><b>${toAr(p.streak.c || 0)}</b><small>يوم</small></div></div>
 <div id="dash"></div>${certsCard()}<h2 class="sec">شاراتي</h2><div class="badges">${BADGES.map((b) => `<div class="bd ${p.badges.includes(b[0]) ? "on" : ""}"><div class="bi">${svg("star", 30, p.badges.includes(b[0]) ? "currentColor" : "none")}</div><b>${b[1]}</b><small>${b[2]}</small></div>`).join("")}</div>
 <h2 class="sec">تقدّمي في السور</h2>${
   S.surahs
     .filter((s) => (p.done[s.number] || []).length)
     .map((s) => {
       const d = p.done[s.number].length;
       return `<div class="surah" onclick="go('quran/${s.number}')"><div class="nm" style="flex:1">${s.name}<div class="bar sm"><i style="width:${Math.round((d / s.numberOfAyahs) * 100)}%"></i></div></div><small>${toAr(d)}/${toAr(s.numberOfAyahs)}</small></div>`;
     })
     .join("") || "<div class='card'>ابدأ القراءة وستظهر سورك هنا.</div>"
 }`,
    "me",
  );
  dashboard(document.getElementById("dash"));
}
