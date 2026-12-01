import { $, LS, esc, svg, toAr } from "../../core/util.js";
import { view } from "../../core/ui.js";
import { jget } from "../../core/api.js";
import { S } from "../../core/state.js";
import { RECITERS, TAJ } from "../../data/content.js";
import { go } from "../../core/router.js";
import { celebrate } from "../celebrate/celebrate.js";
import { recSrc } from "../admin/content.js";

export async function mushaf(pg) {
  pg = Math.max(1, Math.min(604, pg || 1));
  LS.s("mpage", pg);
  view("المصحف السماعي", `<div id="mb" class="center card">جاري التحميل...</div>`, "quran");
  let d;
  try {
    d = await jget(`page/${pg}/quran-uthmani`);
  } catch (e) {
    $("#mb").textContent = "تعذر التحميل، تأكد من الإنترنت";
    return;
  }
  const ay = d.ayahs;
  let h = "",
    last = 0;
  ay.forEach((x, i) => {
    if (x.surah.number != last) {
      last = x.surah.number;
      h += `<div class="msur">${x.surah.name}</div>`;
      if (x.numberInSurah == 1 && last != 1 && last != 9) h += `<div class="bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
    }
    let t = x.text;
    if (x.numberInSurah == 1 && last != 1 && last != 9) t = t.replace(/^[^ ]+ [^ ]+ [^ ]+ [^ ]+ /, "");
    h += `<span class="may" id="my${i}" onclick="mPlay(${i},true)">${esc(t)} <span class="mn">﴿${toAr(x.numberInSurah)}﴾</span></span> `;
  });
  S.M = { pg, ay, i: 0, on: false };
  $("#mb").className = "";
  $("#mb").innerHTML =
    `<div class="mnav"><button class="chip" onclick="go('quran/mushaf/${pg + 1}')" ${pg >= 604 ? "disabled" : ""}>‹ التالية</button><span>صفحة ${toAr(pg)} من ${toAr(604)}</span><button class="chip" onclick="go('quran/mushaf/${pg - 1}')" ${pg <= 1 ? "disabled" : ""}>السابقة ›</button></div>
 <div class="mpage">${h}</div>
 <button class="btn gold" id="mdone" onclick="finishPage()">✅ أنهيت قراءة هذه الصفحة</button>
 <div class="ctrl"><button class="cb big" id="mpp" onclick="mToggle()">${svg("play", 34, "currentColor")}</button></div>
 <div class="card"><div class="row"><select id="rec" style="flex:1">${RECITERS.map((r) => `<option value="${r.id}" ${r.id == LS.g("rec", RECITERS[0].id) ? "selected" : ""}>${r.n}</option>`).join("")}</select><input id="jp" type="number" min="1" max="604" placeholder="رقم الصفحة" style="width:110px" onchange="go('quran/mushaf/'+this.value)"></div></div>`;
  $("#rec").onchange = (e) => LS.s("rec", e.target.value);
}

export function mPlay(i, usr) {
  if (!S.M.ay || i >= S.M.ay.length) {
    S.M.on = false;
    mPP(false);
    if (usr !== 2 && S.M.ay && i >= S.M.ay.length) celebrate(`قراءة الصفحة ${toAr(S.M.pg)}`, "قراءة", `صفحة ${toAr(S.M.pg)}`);
    if (S.M.pg < 604 && usr !== 2 && S.M.cont) go("quran/mushaf/" + (S.M.pg + 1));
    return;
  }
  S.M.i = i;
  S.M.on = true;
  document.querySelectorAll(".may.cur").forEach((e) => e.classList.remove("cur"));
  const el = $("#my" + i);
  if (el) {
    el.classList.add("cur");
    el.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  const x = S.M.ay[i];
  S.audio.src = recSrc(x.surah.number, x.numberInSurah);
  S.audio.onended = () => mPlay(S.M.i + 1);
  S.audio.play().catch(() => {});
  mPP(true);
}

export function mToggle() {
  if (S.M.on && !S.audio.paused) {
    S.audio.pause();
    mPP(false);
  } else if (S.M.on && S.audio.src) {
    S.audio.play();
    mPP(true);
  } else mPlay(S.M.i || 0);
}

export function mPP(p) {
  const b = $("#mpp");
  if (b) b.innerHTML = p ? svg("pause", 34, "currentColor") : svg("play", 34, "currentColor");
}

export function tj(t, on) {
  if (!on) return esc(t.replace(/\[[a-z]+(?::\d+)?\[([^\]]*)\]/g, "$1"));
  return esc(t).replace(/\[([a-z])(?::\d+)?\[([^\]]*)\]/g, (m, c, x) =>
    TAJ[c] && !"shl".includes(c)
      ? `<span class="tj tj-${c}" onclick="ruleTip(event,'${c}')">${x}</span>`
      : `<span class="tj-${c}">${x}</span>`,
  );
}

export function ruleStrip(t) {
  const seen = [];
  (t.match(/\[([a-z])(?::\d+)?\[/g) || []).forEach((m) => {
    const c = m[1];
    if (TAJ[c] && !"shl".includes(c) && !seen.includes(c)) seen.push(c);
  });
  return seen.length
    ? `<div class="rstrip"><small>أحكام التجويد في هذه الآية:</small>${seen.map((c) => `<span class="rchip" style="--c:${TAJ[c][1]}" onclick="flashRule('${c}')">${TAJ[c][0]}</span>`).join("")}</div>`
    : `<div class="rstrip"><small>لا توجد أحكام ملوّنة في هذه الآية</small></div>`;
}

export function flashRule(c) {
  document.querySelectorAll("#stage .tj-" + c).forEach((e) => {
    e.classList.remove("hl");
    void e.offsetWidth;
    e.classList.add("hl");
  });
}

export function ruleTip(e, c) {
  e.stopPropagation();
  let t = $("#tip");
  if (!t) {
    t = document.createElement("div");
    t.id = "tip";
    document.body.append(t);
  }
  t.textContent = TAJ[c][0];
  t.style.background = TAJ[c][1];
  const r = e.target.getBoundingClientRect();
  t.style.top = window.scrollY + r.top - 44 + "px";
  t.style.left = Math.max(8, Math.min(innerWidth - 170, r.left - 60)) + "px";
  t.className = "show";
  clearTimeout(t._t);
  t._t = setTimeout(() => (t.className = ""), 3500);
}

export function finishPage() {
  celebrate(`قراءة الصفحة ${toAr(S.M.pg)}`, "قراءة", `صفحة ${toAr(S.M.pg)}`);
}
