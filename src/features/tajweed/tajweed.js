import { P, checkBadges, praise, saveP } from "../../core/progress.js";
import { hud, sheet, toast, vframe, view, watched } from "../../core/ui.js";
import { AREAS, LESSONS, LNAMES } from "../../data/content.js";
import { esc, noE, svg, toAr } from "../../core/util.js";
import { letterVid } from "../../core/content.js";

export function tajList() {
  const p = P();
  view(
    "أحكام التجويد",
    `<section class="hero small"><div class="bism" style="font-size:24px">أحكام التجويد</div><p>اضغط على أي حرف لتشاهد فيديو تعليمه</p></section>` +
      LESSONS.map(
        (l) =>
          `<div class="tile lt" onclick="go('tajweed/${l.k}')"><div class="gl">${l.ic}</div><div><b>${l.t}</b><small>${l.d}</small>${l.k == "makh" ? `<div class="bar sm"><i style="width:${Math.round((p.letters.length / 28) * 100)}%"></i></div>` : ""}</div></div>`,
      ).join(""),
    "tajweed",
  );
}

export function lesson(k) {
  const l = LESSONS.find((x) => x.k == k);
  if (k == "makh") return makharij(l);
  view(
    l.t,
    `<div class="lesson"><div class="gl big">${l.ic}</div><h2>${l.t}</h2><p>${l.d}</p>${(l.pts || []).map((p) => `<span class="pill">${noE(p)}</span>`).join("")}</div><h2 class="sec">فيديوهات الدرس</h2>${l.v.map((v) => `<div class="vcard" onclick="inl('${v.id}')"><span class="pl">${svg("play", 14, "currentColor")}</span><span>${esc(v.t)}</span></div>`).join("")}<div id="vp"></div>`,
    "tajweed",
  );
}

export function makharij(l) {
  const p = P();
  view(
    l.t,
    `<div class="lesson"><div class="gl big">${l.ic}</div><h2>مخارج الحروف</h2><p>اضغط على الحرف لتشاهد فيديو خاص بهذا الحرف فقط. الحرف الذي شاهدته يتلوّن بالأخضر.</p><div class="bar"><i style="width:${Math.round((p.letters.length / 28) * 100)}%"></i></div><small>${toAr(p.letters.length)} من ٢٨ حرفاً</small></div>` +
      AREAS.map(
        (a) =>
          `<div class="card"><b>${a[0]}</b> <small>${a[1]}</small><div class="lgrid">${a[2].map((c) => `<button class="lt ${p.letters.includes(c) ? "seen" : ""}" onclick="letter('${c}')">${c}</button>`).join("")}</div></div>`,
      ).join(""),
    "tajweed",
  );
}

const LSEQ = AREAS.flatMap((a) => a[2]);

export function letter(c) {
  const v = letterVid(c);
  if (!v) return toast("لا يوجد فيديو لهذا الحرف بعد");
  const p = P();
  let first = false;
  if (!p.letters.includes(c)) {
    p.letters.push(c);
    p.pts += 3;
    first = true;
    saveP(p);
  }
  watched(v.id);
  const i = LSEQ.indexOf(c),
    nx = i >= 0 && i < LSEQ.length - 1 ? LSEQ[i + 1] : null,
    pv = i > 0 ? LSEQ[i - 1] : null;
  sheet(`<div class="lbig">${c}</div><h3>حرف ${LNAMES[c]}</h3>${vframe(v.id)}<small>${esc(v.t)}</small>
 <div class="row" style="gap:8px;margin-top:8px">${pv ? `<button class="btn alt" style="flex:1" onclick="letter('${pv}')">${svg("next", 18)} حرف ${LNAMES[pv]}</button>` : ""}${nx ? `<button class="btn" style="flex:1" onclick="letter('${nx}')">الحرف التالي: ${LNAMES[nx]} ${svg("prev", 18)}</button>` : ""}</div>`);
  if (first) {
    checkBadges();
    hud();
    praise();
  }
  const btn = [...document.querySelectorAll(".lgrid .lt")].find((b) => b.textContent == c);
  if (btn) btn.classList.add("seen");
}
