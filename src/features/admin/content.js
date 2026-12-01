import { CT, loadContent } from "../../core/content.js";
import { S } from "../../core/state.js";
import { $, LS, esc, pad, toAr, ytid } from "../../core/util.js";
import { LNAMES, PRAISE_AUDIO, RECITERS } from "../../data/content.js";
import { SB } from "../../core/api.js";
import { adminView } from "./requests.js";
import { toast } from "../../core/ui.js";

export function contentAdmin() {
  const c = CT();
  return `<div class="card"><h2>إضافة فيديو يوتيوب لآية محددة</h2><small>يظهر للطالب شارة فيديو على هذه الآية داخل المنصة.</small>
 <select id="cs">${S.surahs.map((s) => `<option value="${s.number}">${s.number}. ${s.name.replace(/^سُورَةُ\s*/, "")}</option>`).join("")}</select><input id="ca" type="number" min="1" placeholder="رقم الآية">
 <select id="ck"><option value="tafsir">تفسير</option><option value="lataif">لطائف</option></select><input id="ct" placeholder="عنوان الفيديو"><input id="cu" placeholder="رابط يوتيوب" dir="ltr">
 <button class="btn" onclick="addAyahVid()">إضافة</button></div>
 <div class="card"><h2>فيديوهات الآيات المضافة (${toAr(c.ayah.length)})</h2>${c.ayah.map((v, i) => `<div class="vcard"><span style="flex:1">${v.s}:${v.a} · ${esc(v.t)}</span><button class="chip" onclick="delAyahVid(${i})">حذف</button></div>`).join("") || "<small>لا شيء بعد</small>"}</div>
 <div class="card"><h2>تغيير فيديو حرف</h2><select id="cl">${Object.keys(LNAMES)
   .map((k) => `<option value="${k}">${k} - ${LNAMES[k]}</option>`)
   .join("")}</select><input id="clu" placeholder="رابط يوتيوب جديد" dir="ltr"><input id="clt" placeholder="العنوان">
 <button class="btn" onclick="setLetterVid()">حفظ</button><button class="btn alt" onclick="resetLetterVid()">إرجاع الافتراضي</button></div>
 <div class="card"><small>ملاحظة: التغييرات تُحفظ على السيرفر ويراها كل الطلاب فوراً.</small></div>`;
}

export async function addAyahVid() {
  const id = ytid($("#cu").value),
    a = +$("#ca").value;
  if (!id || !a || !$("#ct").value) return alert("أكمل الرقم والعنوان ورابط يوتيوب صحيح");
  try {
    await SB.q("/rest/v1/ayah_videos", {
      m: "POST",
      h: { Prefer: "return=minimal" },
      b: { surah: +$("#cs").value, ayah: a, yt_id: id, title: $("#ct").value, kind: $("#ck").value },
    });
    S.R.at = "ct";
    await loadContent();
    adminView();
    toast("تمت الإضافة");
  } catch (e) {
    alert("تعذرت الإضافة: " + e.message);
  }
}

export async function delAyahVid(i) {
  const v = CT().ayah[i];
  if (!v || !v.did) return;
  try {
    await SB.q("/rest/v1/ayah_videos?id=eq." + v.did, { m: "DELETE", h: { Prefer: "return=minimal" } });
    await loadContent();
    adminView();
  } catch (e) {
    alert("تعذر الحذف: " + e.message);
  }
}

export async function setLetterVid() {
  const id = ytid($("#clu").value);
  if (!id) return alert("رابط يوتيوب غير صحيح");
  try {
    await SB.q("/rest/v1/letter_videos?on_conflict=letter", {
      m: "POST",
      h: { Prefer: "resolution=merge-duplicates,return=minimal" },
      b: { letter: $("#cl").value, yt_id: id, title: $("#clt").value || "فيديو الحرف" },
    });
    await loadContent();
    toast("تم الحفظ");
  } catch (e) {
    alert("تعذر الحفظ: " + e.message);
  }
}

export async function resetLetterVid() {
  try {
    await SB.q("/rest/v1/letter_videos?letter=eq." + encodeURIComponent($("#cl").value), { m: "DELETE", h: { Prefer: "return=minimal" } });
    await loadContent();
    toast("تم الإرجاع");
  } catch (e) {
    alert("تعذر: " + e.message);
  }
}

export function praiseAudio() {
  try {
    const a = new Audio(PRAISE_AUDIO[Math.floor(Math.random() * PRAISE_AUDIO.length)]);
    a.volume = 1;
    a.play().catch(() => {
      try {
        speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance("أحسنت يا بطل"), { lang: "ar" }));
      } catch (e) {}
    });
  } catch (e) {}
}

export function recSrc(s, a, whole) {
  const id = LS.g("rec", RECITERS[0].id),
    r = RECITERS.find((x) => x.id == id) || RECITERS[0];
  if (r.surah) {
    if (whole) return "https://archive.org/download/quranCompleteAl-hussayniAl-azazywithChildren192kbps/" + pad(s) + ".mp3";
    return `https://everyayah.com/data/Husary_128kbps/${pad(s)}${pad(a)}.mp3`;
  }
  return `https://everyayah.com/data/${r.id}/${pad(s)}${pad(a)}.mp3`;
}
