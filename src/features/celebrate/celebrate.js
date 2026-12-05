// Praise with the student's name (masculine / feminine) and a certificate of appreciation.
import { P, addPts, saveP } from "../../core/progress.js";
import { S } from "../../core/state.js";
import { confetti, view } from "../../core/ui.js";
import { $, esc } from "../../core/util.js";
import { showCert } from "../certificate/certificate.js";
import { login } from "../auth/login.js";

export const isFemale = () => P().gender == "f";

export const praiseLine = () => {
  const f = isFemale();
  return `${f ? "أحسنتِ" : "أحسنتَ"} يا ${S.user.name}، بارك الله ${f ? "فيكِ" : "فيك"}!`;
};

export function genderCard() {
  if (!S.user || S.user.role != "student" || P().gender) return "";
  return `<div class="card center" id="gcard"><h2>ولد أم بنت؟</h2><small>لنخاطبك بالشكل الصحيح في التشجيع والشهادات</small>
  <div class="row" style="justify-content:center;gap:12px;margin-top:10px"><button class="btn" style="width:auto;padding:10px 26px" onclick="setGender('m')">👦 ولد</button><button class="btn gold" style="width:auto;padding:10px 26px" onclick="setGender('f')">👧 بنت</button></div></div>`;
}

export function setGender(g) {
  const p = P();
  p.gender = g;
  saveP(p);
  const c = $("#gcard");
  if (c) c.remove();
}

// what: text for the certificate ("قراءة الصفحة ٥"); verb: the achievement verb; label: short name of the finished item.
export function celebrate(what, verb, label) {
  if (!S.user || S.user.role != "student") return;
  const p = P(),
    f = isFemale(),
    day = new Date().toDateString();
  p.certs = p.certs || [];
  let idx = p.certs.findIndex((c) => c.what == what && c.day == day);
  if (idx < 0) {
    p.certs.push({ what, verb, day, at: new Date().toISOString() });
    idx = p.certs.length - 1;
    p.pts += 5;
    saveP(p);
  }
  const old = $("#celeb");
  if (old) old.remove();
  const d = document.createElement("div");
  d.id = "celeb";
  d.className = "celeb";
  d.innerHTML = `<div class="celeb-box"><div class="celeb-star">⭐</div><h2>${esc(praiseLine())}</h2>
   <p>${f ? "أتممتِ" : "أتممتَ"} ${esc(what)}</p>
   <button class="btn gold" id="celeb-cert">🎓 شهادة تقدير</button><button class="btn alt" id="celeb-ok">${f ? "متابعة" : "متابعة"}</button>${
     S.user && S.user.guest
       ? `<button class="btn alt" id="celeb-save" style="border:2px dashed #c9a227">💾 احفظ تقدّمك بحساب مجاني</button>`
       : ""
   }</div>`;
  document.body.append(d);
  confetti();
  $("#celeb-ok").onclick = () => d.remove();
  const sv = $("#celeb-save");
  if (sv)
    sv.onclick = () => {
      d.remove();
      login("stu");
    };
  $("#celeb-cert").onclick = () => {
    d.remove();
    location.hash = "mycert/" + idx;
  };
}

export async function myCert(i) {
  const c = (P().certs || [])[+i];
  if (!c) return (location.hash = "me");
  view("شهادة التقدير", `<div class="card">جاري التحضير...</div>`, null);
  $("#tabs").innerHTML = "";
  await showCert({
    academy: "منصة نور القرآن",
    by: "تشهد منصة نور القرآن",
    student_name: S.user.name,
    student_gender: isFemale() ? "أنثى" : "ذكر",
    verb: c.verb || "قراءة",
    surah: c.what.replace(/^قراءة\s*/, ""),
    footer: "منصة نور القرآن",
    created_at: c.at,
  });
}

export const certsCard = () => {
  const l = P().certs || [];
  if (!l.length) return "";
  return `<h2 class="sec">شهاداتي 🎓</h2><div class="card">${l
    .map(
      (c, i) =>
        `<div class="slot" onclick="go('mycert/${i}')" style="cursor:pointer"><span>🎓 ${esc(c.what)}</span><small>${new Date(c.at).toLocaleDateString("ar-EG")}</small></div>`,
    )
    .join("")}</div>`;
};
