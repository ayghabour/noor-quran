import { $, app, esc, svg, toAr } from "./util.js";
import { stopAudio } from "../features/quran/reader.js";
import { S } from "./state.js";
import { P, checkBadges, level, saveP } from "./progress.js";
import { go } from "./router.js";

export function toast(msg, big) {
  let t = $("#toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    document.body.append(t);
  }
  t.className = big ? "big show" : "show";
  t.innerHTML = `<span class="st">${svg("star", big ? 30 : 22, "currentColor")}</span><b>${esc(msg)}</b>`;
  if (big) confetti();
  clearTimeout(t._t);
  t._t = setTimeout(() => (t.className = ""), big ? 2800 : 1800);
}

export function confetti() {
  const c = document.createElement("div");
  c.className = "confetti";
  const cols = ["#d4af5a", "#2e7d32", "#1565c0", "#ad1457", "#ef6c00", "#8e24aa"];
  for (let i = 0; i < 40; i++) {
    const s = document.createElement("i");
    s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % 6]};animation-delay:${Math.random() * 0.4}s;animation-duration:${1.4 + Math.random()}s`;
    c.append(s);
  }
  document.body.append(c);
  setTimeout(() => c.remove(), 2600);
}

export const TABS = [
  ["home", "home", "الرئيسية"],
  ["quran", "quran", "القرآن"],
  ["tafsir", "tafsir", "التفسير"],
  ["tajweed", "tajweed", "التجويد"],
  ["me", "star", "نجومي"],
];

export function view(title, html, tab) {
  stopAudio(true);
  document.body.classList.remove("wachat");
  $("#title").textContent = title;
  app.innerHTML = html;
  $("#tabs").innerHTML =
    tab === null
      ? ""
      : TABS.map((t) => `<button class="${tab == t[0] ? "on" : ""}" onclick="go('${t[0]}')"><i>${svg(t[1], 24)}</i>${t[2]}</button>`).join(
          "",
        );
  window.scrollTo(0, 0);
  hud();
}

export function hud() {
  const el = $("#hud");
  if (!S.user || S.user.role != "student") {
    if (el) el.remove();
    return;
  }
  const p = P();
  let h = el;
  if (!h) {
    h = document.createElement("div");
    h.id = "hud";
    h.onclick = () => go("me");
    $("header").after(h);
  }
  h.innerHTML = `<span>${svg("star", 16, "currentColor")} ${toAr(p.pts)} نقطة</span><span>المستوى ${toAr(level(p.pts))}</span><span>${toAr(p.streak.c || 0)} يوم متتالي</span>`;
}

export function sheet(html) {
  let s = $("#sheet");
  if (!s) {
    s = document.createElement("div");
    s.id = "sheet";
    document.body.append(s);
  }
  s.innerHTML = `<div class="bk" onclick="closeSheet()"></div><div class="pn"><button class="x" onclick="closeSheet()">×</button>${html}</div>`;
  s.className = "open";
}

export function closeSheet() {
  const s = $("#sheet");
  if (s) {
    s.className = "";
    s.innerHTML = "";
  }
}

export function vframe(id) {
  return `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1" allow="autoplay;encrypted-media;picture-in-picture;fullscreen" allowfullscreen></iframe></div>`;
}

export function watched(id) {
  const p = P();
  if (!p.vids.includes(id)) {
    p.vids.push(id);
    p.pts += 2;
    saveP(p);
    checkBadges();
    hud();
  }
}

export function playVideo(id, title) {
  watched(id);
  sheet(`<h3>${esc(title || "")}</h3>${vframe(id)}`);
}

export const vitem = (v) =>
  `<div class="vcard" onclick="inl('${v.id}')"><span class="pl">${svg("play", 14, "currentColor")}</span><span>${esc(v.t)}<small class="k">${v.k == "lataif" ? "لطائف" : v.k == "tafsir" ? "تفسير" : ""}</small></span></div>`;

export function inl(id) {
  watched(id);
  const b = $("#vp");
  b.innerHTML = vframe(id);
  b.scrollIntoView({ behavior: "smooth", block: "center" });
}
