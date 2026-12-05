import { P, addPts, checkBadges, saveP } from "../../core/progress.js";
import { S } from "../../core/state.js";
import { confetti, hud, toast, view } from "../../core/ui.js";
import { loadSurah } from "../quran/reader.js";
import { $, esc, strip, svg, toAr } from "../../core/util.js";
import { go } from "../../core/router.js";
import { praiseAudio, recSrc } from "../admin/content.js";

// Starter pool across Juz Amma (plus Al-Fatiha) so guests get varied questions.
export const DEF = [
  [1, 2],
  [1, 3],
  [1, 4],
  [1, 5],
  [1, 6],
  [1, 7],
  [93, 2],
  [93, 3],
  [94, 2],
  [95, 2],
  [95, 3],
  [97, 2],
  [97, 3],
  [99, 2],
  [99, 3],
  [100, 2],
  [100, 3],
  [101, 2],
  [102, 2],
  [102, 3],
  [103, 2],
  [103, 3],
  [104, 2],
  [104, 3],
  [105, 2],
  [105, 3],
  [106, 2],
  [106, 3],
  [107, 2],
  [107, 3],
  [108, 2],
  [108, 3],
  [109, 2],
  [109, 3],
  [110, 2],
  [110, 3],
  [111, 2],
  [111, 3],
  [112, 2],
  [112, 3],
  [112, 4],
  [113, 2],
  [113, 3],
  [114, 2],
  [114, 3],
];

export function game() {
  const p = P();
  let pool = [];
  for (const s in p.done)
    (p.done[s] || []).forEach((x) => {
      if (x > 1 || +s == 1) pool.push([+s, x]);
    });
  if (pool.length < 5) pool = pool.concat(DEF);
  S.G = { q: 0, ok: 0, n: 5, pool, lock: false, used: {}, review: [] };
  nextQ();
}

export async function nextQ() {
  view("تحدّي الكلمات", `<div class="card center">جاري التحضير...</div>`, "home");
  for (let t = 0; t < 6; t++) {
    const [s, a] = S.G.pool[Math.floor(Math.random() * S.G.pool.length)];
    if (S.G.used[s + ":" + a]) continue;
    let d;
    try {
      d = await loadSurah(s);
    } catch (e) {
      return ($("#app").innerHTML = '<div class="card center">تعذر التحميل، تأكد من الإنترنت</div>');
    }
    const ay = d.ayahs[a - 1];
    if (!ay) continue;
    const words = ay.text
      .replace(/\[[a-z]+(?::\d+)?\[([^\]]*)\]/g, "$1")
      .split(/\s+/)
      .filter((w) => strip(w).length > 0);
    if (words.length < 3) continue;
    const hi = Math.floor(Math.random() * words.length),
      right = words[hi],
      all = [];
    d.ayahs.forEach((y) =>
      y.text
        .replace(/\[[a-z]+(?::\d+)?\[([^\]]*)\]/g, "$1")
        .split(/\s+/)
        .forEach((w) => {
          if (strip(w).length > 1 && strip(w) != strip(right) && !all.some((z) => strip(z) == strip(w))) all.push(w);
        }),
    );
    if (all.length < 2) continue;
    all.sort(() => Math.random() - 0.5);
    const opts = [right, all[0], all[1]].sort(() => Math.random() - 0.5);
    S.G.used[s + ":" + a] = 1;
    S.G.cur = { s, a, words, hi, right, opts };
    S.G.lock = false;
    return drawQ();
  }
  go("home");
}

export function drawQ() {
  const c = S.G.cur,
    si = S.surahs && S.surahs.find((x) => x.number == c.s);
  view(
    "تحدّي الكلمات",
    `<div class="card center"><small>السؤال ${toAr(S.G.q + 1)} من ${toAr(S.G.n)} · ${si ? si.name : ""} آية ${toAr(c.a)}</small><div class="bar sm"><i style="width:${(S.G.q / S.G.n) * 100}%"></i></div>
 <div class="qw">${c.words.map((w, i) => (i == c.hi ? `<span class="blank" id="bl">؟؟؟</span>` : esc(w))).join(" ")}</div>
 <button class="btn alt" onclick="qListen()">${svg("play", 20, "currentColor")} استمع للآية</button></div>
 <div class="opts">${c.opts.map((o, i) => `<button class="btn opt" id="o${i}" onclick="pick(${i})">${esc(o)}</button>`).join("")}</div>`,
    "home",
  );
}

export function qListen() {
  const c = S.G.cur;
  S.audio.pause();
  S.audio.src = recSrc(c.s, c.a);
  S.audio.onended = null;
  S.audio.play().catch(() => {});
}

export function pick(i) {
  if (S.G.lock) return;
  S.G.lock = true;
  const c = S.G.cur,
    ok = c.opts[i] == c.right,
    b = $("#o" + i);
  const bl = $("#bl");
  bl.textContent = c.right;
  bl.className = "blank show";
  if (ok) {
    S.G.ok++;
    b.classList.add("good");
    addPts(2);
    toast("أحسنت يا " + S.user.name + "!");
    praiseAudio();
  } else {
    b.classList.add("bad");
    c.opts.forEach((o, j) => {
      if (o == c.right) $("#o" + j).classList.add("good");
    });
    toast("الكلمة الصحيحة: " + c.right);
  }
  S.G.review.push({ s: c.s, a: c.a, right: c.right, ok });
  setTimeout(() => {
    S.G.q++;
    if (S.G.q >= S.G.n) endQ();
    else nextQ();
  }, 1500);
}

export function endQ() {
  const p = P();
  p.quiz = p.quiz || { played: 0, perfect: 0 };
  p.quiz.played++;
  let bonus = 0;
  if (S.G.ok == S.G.n) {
    p.quiz.perfect++;
    bonus = 5;
    p.pts += 5;
  }
  saveP(p);
  checkBadges();
  hud();
  if (S.G.ok >= S.G.n - 1) confetti();
  const stars = S.G.ok >= S.G.n ? 3 : S.G.ok >= 3 ? 2 : S.G.ok >= 1 ? 1 : 0;
  const rev = S.G.review
    .map((r) => {
      const si = S.surahs && S.surahs.find((x) => x.number == r.s);
      return `<div class="slot"><span>${si ? si.name.replace(/^سُورَةُ\s*/, "") : ""} آية ${toAr(r.a)}</span><span>${r.ok ? "✅" : "❌"} الكلمة: <b>${esc(r.right)}</b></span></div>`;
    })
    .join("");
  const saveBtn =
    S.user && S.user.guest
      ? `<div class="card center" style="border:2px dashed #c9a227"><b>تقدّمك محفوظ على هذا الجهاز فقط</b><small>أنشئ حساباً مجانياً ليظهر تقدّمك على أي جهاز ويتابعه معلمك</small><button class="btn gold" onclick="login('stu')">💾 احفظ تقدّمي</button></div>`
      : "";
  view(
    "تحدّي الكلمات",
    `<div class="card center"><div class="stars">${[1, 2, 3].map((i) => `<span class="${i <= stars ? "on" : ""}">${svg("star", 44, i <= stars ? "currentColor" : "none")}</span>`).join("")}</div><h2>${S.G.ok == S.G.n ? "ممتاز! كلها صح" : S.G.ok >= 3 ? "أحسنت!" : "حاول مرة أخرى، ستنجح"}</h2><p>أجبت ${toAr(S.G.ok)} من ${toAr(S.G.n)} · +${toAr(S.G.ok * 2 + bonus)} نقطة</p><button class="btn" onclick="game()">العب مرة أخرى</button><button class="btn alt" onclick="go('home')">الرئيسية</button></div>${saveBtn}<div class="card"><h2>الإجابات الصحيحة</h2>${rev}</div>`,
    "home",
  );
}
