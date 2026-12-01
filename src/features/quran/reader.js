import { S } from "../../core/state.js";
import { jget } from "../../core/api.js";
import { $, LS, pad, svg, toAr } from "../../core/util.js";
import { hud, sheet, toast, view, vitem } from "../../core/ui.js";
import { P, markAyah, setLast } from "../../core/progress.js";
import { RECITERS } from "../../data/content.js";
import { ayahVids, surahVids } from "../../core/content.js";
import { ruleStrip, tj } from "./mushaf.js";
import { recSrc } from "../admin/content.js";

export async function loadSurah(n) {
  if (!S.cache[n]) S.cache[n] = await jget(`surah/${n}/quran-tajweed`);
  return S.cache[n];
}

export function stopAudio(silent) {
  S.audio.pause();
  S.audio.onended = null;
  S.R.auto = false;
  const p = $("#player");
  if (p) p.remove();
}

export async function reader(n, a) {
  const si = S.surahs.find((x) => x.number == n);
  view(si.name, `<div id="rb" class="center">جاري التحميل...</div>`, "quran");
  const d = await loadSurah(n);
  S.R = {
    n,
    a: a || (P().done[n] ? Math.min(si.numberOfAyahs, (P().done[n].length || 0) + 1) : 1),
    max: d.numberOfAyahs,
    auto: false,
    rep: false,
  };
  if (S.R.a > S.R.max) S.R.a = S.R.max;
  drawAyah(d, "in");
}

export function ayahHTML(d) {
  const n = S.R.n,
    a = S.R.a,
    x = d.ayahs[a - 1],
    on = LS.g("tj", true),
    rec = LS.g("rec", RECITERS[0].id),
    p = P(),
    done = (p.done[n] || []).includes(a);
  let t = x.text;
  if (a == 1 && n != 1 && n != 9) t = t.replace(/^[^ ]+ [^ ]+ [^ ]+ [^ ]+ /, "");
  const sv = surahVids(n),
    av = ayahVids(n, a),
    nv = sv.length + av.length;
  return `<div class="prog"><div class="dots">${Array.from({ length: Math.min(S.R.max, 30) }, (_, i) => {
    const idx = S.R.max > 30 ? Math.round((i * (S.R.max - 1)) / 29) + 1 : i + 1;
    return `<i class="${(p.done[n] || []).includes(idx) ? "d" : ""} ${idx <= a && idx > a - 1 ? "c" : ""}"></i>`;
  }).join("")}</div><small>الآية ${toAr(a)} من ${toAr(S.R.max)}</small></div>
 ${a == 1 && n != 1 && n != 9 ? `<div class="bsm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>` : ""}
 <div class="stage ${t.length > 190 ? "xl" : t.length > 110 ? "lg" : ""}" id="stage"><div class="t">${tj(t, on)}</div><div class="num">﴿${toAr(a)}﴾</div>${on ? ruleStrip(t) : ""}${done ? `<div class="dn">${svg("check", 18)} قرأتها</div>` : ""}</div>
 <div class="ctrl"><button class="cb" onclick="step(-1)" ${a <= 1 ? "disabled" : ""}>${svg("next", 26)}</button><button class="cb big" id="pp" onclick="togglePlay()">${svg("play", 34, "currentColor")}</button><button class="cb" onclick="step(1)" ${a >= S.R.max ? "disabled" : ""}>${svg("prev", 26)}</button></div>
 <div class="row chips"><button class="chip ${S.R.rep ? "on" : ""}" onclick="R.rep=!R.rep;redraw()">${svg("repeat", 16)} تكرار</button><button class="chip ${S.R.auto ? "on" : ""}" onclick="toggleAuto()">قراءة متتابعة</button><button class="chip ${on ? "on" : ""}" onclick="LS.s('tj',${!on});redraw()">ألوان التجويد</button>
 <button class="chip vid ${nv ? "has" : ""}" onclick="ayahSheet()">${svg("video", 16)} ${av.length ? "فيديو لهذه الآية" : nv ? "فيديوهات السورة" : "التفسير"}${nv ? ` <span class="cnt">${toAr(nv)}</span>` : ""}</button></div>
  <button class="btn ${done ? "alt" : ""}" onclick="iRead()">${done ? "قرأتها من قبل" : "أنا قرأتها وأتقنتها"}</button>
 <div class="card"><div class="row"><select id="rec" style="flex:1">${RECITERS.map((r) => `<option value="${r.id}" ${r.id == rec ? "selected" : ""}>${r.n}</option>`).join("")}</select><input id="jmp" type="number" min="1" max="${S.R.max}" placeholder="اذهب لآية" style="width:110px" onchange="jump(this.value)"></div></div>`;
}

export async function drawAyah(d, anim) {
  d = d || (await loadSurah(S.R.n));
  const rb = $("#rb");
  rb.className = "";
  rb.innerHTML = ayahHTML(d);
  if (anim) {
    const s = $("#stage");
    s.classList.add(anim);
  }
  $("#rec").onchange = (e) => {
    LS.s("rec", e.target.value);
  };
  setLast(S.R.n, S.R.a);
  $("#title").textContent = S.surahs.find((x) => x.number == S.R.n).name;
}

export async function redraw() {
  drawAyah(null);
}

export function step(dlt) {
  const na = S.R.a + dlt;
  if (na < 1 || na > S.R.max) return false;
  S.R.a = na;
  S.audio.pause();
  drawAyah(null, dlt > 0 ? "in" : "inb").then(() => {
    if (S.R.auto) playCur();
  });
  return true;
}

export function jump(v) {
  v = +v;
  if (v >= 1 && v <= S.R.max) {
    S.R.a = v;
    S.audio.pause();
    S.R.auto = false;
    drawAyah(null, "in");
  }
}

export function playCur() {
  S.audio.src = recSrc(S.R.n, S.R.a, 1);
  S.audio.onended = onEnd;
  S.audio.play().catch(() => {});
  setPP(true);
}

export function setPP(p) {
  const b = $("#pp");
  if (b) b.innerHTML = svg(p ? "pause" : "play", 34, "currentColor");
}

export function togglePlay() {
  if (!S.audio.paused && S.audio.src.includes(pad(S.R.n) + pad(S.R.a))) {
    S.audio.pause();
    setPP(false);
  } else playCur();
}

export function toggleAuto() {
  S.R.auto = !S.R.auto;
  if (S.R.auto) playCur();
  redraw();
}

import { celebrate } from "../celebrate/celebrate.js";

export function onEnd() {
  markAyah(S.R.n, S.R.a, 2);
  hud();
  if (S.R.rep) {
    playCur();
    return;
  }
  if (S.R.auto && S.R.a < S.R.max) {
    step(1);
  } else {
    setPP(false);
    if (S.R.a >= S.R.max) {
      const sn = (S.surahs || []).find((x) => x.number == S.R.n);
      celebrate("قراءة سورة " + (sn ? sn.name.replace(/^سُورَةُ\s*/, "") : ""), "قراءة", sn ? sn.name.replace(/^سُورَةُ\s*/, "") : "");
    }
    if (S.R.a < S.R.max)
      setTimeout(() => {
        const c = document.querySelector(".ctrl .cb:last-child");
        c && c.classList.add("nudge");
      }, 100);
  }
}

export function iRead() {
  if (markAyah(S.R.n, S.R.a, 1)) {
    hud();
    redraw();
  } else {
    toast("ما شاء الله، قرأتها من قبل");
  }
  if (S.R.a < S.R.max) setTimeout(() => step(1), 900);
}

export function ayahSheet() {
  const n = S.R.n,
    a = S.R.a,
    av = ayahVids(n, a),
    sv = surahVids(n);
  jget(`ayah/${n}:${a}/ar.muyassar`)
    .then((t) => {
      const el = $("#tf");
      if (el) el.textContent = t.text;
    })
    .catch(() => {});
  sheet(`<h3>${S.surahs.find((x) => x.number == n).name} · آية ${toAr(a)}</h3><div class="tafsir" id="tf">جاري تحميل التفسير...</div>
 ${av.length ? `<h4>فيديوهات لهذه الآية</h4>` + av.map((v) => vitem(v)).join("") : ""}
 ${sv.length ? `<h4>فيديوهات هذه السورة (تفسير ولطائف)</h4>` + sv.map((v) => vitem(v)).join("") : !av.length ? `<small>لا توجد فيديوهات لهذه السورة بعد. المدير يقدر يضيف.</small>` : ""}
 <div id="vp"></div>`);
}
