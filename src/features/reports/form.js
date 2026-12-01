// Quick report form: everything is prefilled, a normal report takes a few taps.
import { $, BLK, esc, hasContact, toAr } from "../../core/util.js";
import { SB, getSurahs, rpc } from "../../core/api.js";
import { toast, view } from "../../core/ui.js";
import { S } from "../../core/state.js";
import { go } from "../../core/router.js";
import { repText } from "./reports.js";

const GRADES = [
  ["ممتاز", "🌟"],
  ["جيد جداً", "👍"],
  ["جيد", "🙂"],
  ["يحتاج مراجعة", "🔁"],
];

// Encouragement lines with the student's name, in masculine or feminine form.
export const praiseLines = (n, f) => [
  `ما شاء الله عليك يا ${n}! أحسنت اليوم وأنا فخور ${f ? "بكِ" : "بك"}، واصل${f ? "ي" : ""} بنفس الهمة 🌟`,
  `أحسنت يا ${n}، بارك الله فيك${f ? "ِ" : ""} ونفع بك${f ? "ِ" : ""}! حفظ جميل اليوم 🤍`,
  `بارك الله فيك يا ${n}! تقدّم رائع، ${f ? "استمري" : "استمر"} وأنت ${f ? "على الطريق الصحيح" : "على الطريق الصحيح"} ✨`,
];

const sName = (s) => s.name.replace(/^سُورَةُ\s*/, "");
const byNum = (n) => (S.surahs || []).find((x) => x.number == n);

// Suggest the next assignment: the same number of ayahs right after today's range.
export function suggestNext(s, a, b) {
  const len = Math.max(1, b - a + 1),
    cur = byNum(s);
  if (cur && b < cur.numberOfAyahs) return [s, b + 1, Math.min(cur.numberOfAyahs, b + len)];
  const nx = byNum(s + 1) || byNum(1);
  return [nx.number, 1, Math.min(nx.numberOfAyahs, len)];
}

const opts = (sel) =>
  (S.surahs || []).map((x) => `<option value="${x.number}" ${x.number == sel ? "selected" : ""}>${esc(sName(x))}</option>`).join("");

export async function reportForm(sid, cid, eid) {
  await getSurahs().catch(() => {});
  let ex = null,
    prev = null,
    female = null;
  const c = (await SB.q("/rest/v1/chats?select=title,request_id&id=eq." + cid))[0],
    m = /والطالب (.*)$/.exec(c.title),
    sn = m ? m[1] : "",
    tn0 = /^المعلم (.*) والطالب/.exec(c.title);
  try {
    if (eid) ex = (await SB.q("/rest/v1/session_reports?select=*&id=eq." + eid))[0];
    prev = (await SB.q(`/rest/v1/session_reports?select=*&chat_id=eq.${cid}&order=created_at.desc&limit=1`))[0] || null;
  } catch (e) {}
  try {
    if (c.request_id) {
      const g = (await SB.q("/rest/v1/requests?select=gender&id=eq." + c.request_id))[0];
      if (g && g.gender) female = /أنثى|بنت|female/i.test(g.gender);
    }
  } catch (e) {}
  const src = ex || {};
  // Today's range: edit -> saved; else the previous report's next assignment; else the first surah.
  const T =
    ex && ex.today_s ? [ex.today_s, ex.today_a1, ex.today_a2] : prev && prev.next_s ? [prev.next_s, prev.next_a1, prev.next_a2] : [1, 1, 7];
  let N = ex && ex.next_s ? [ex.next_s, ex.next_a1, ex.next_a2] : suggestNext(...T);
  let grade = ex ? ex.grades : "";
  let pi = 0;
  const st = { f: female === true };

  view(
    eid ? "تعديل التقرير" : "تقرير الحصة",
    `<div class="card qr"><h2>${esc(c.title)}</h2>
 ${eid ? `<small>عدّل ما تريد ثم احفظ. سيصل التعديل للطالب والمدير.</small>` : ""}
 <div class="qr-row"><b>📖 حفظ اليوم</b>${prev && prev.next_s && !eid ? `<small>من واجب الحصة السابقة</small>` : ""}
  <div class="qr-rng"><select id="t_s">${opts(T[0])}</select><span>من</span><input id="t_a" type="number" inputmode="numeric" min="1" value="${T[1]}"><span>إلى</span><input id="t_b" type="number" inputmode="numeric" min="1" value="${T[2]}"></div></div>
 <div class="qr-row"><b>➡️ الواجب القادم</b><div class="qr-next"><span id="n_txt"></span><button class="chip" id="n_chg" type="button">تغيير</button></div>
  <div class="qr-rng" id="n_box" style="display:none"><select id="n_s">${opts(N[0])}</select><span>من</span><input id="n_a" type="number" inputmode="numeric" min="1" value="${N[1]}"><span>إلى</span><input id="n_b" type="number" inputmode="numeric" min="1" value="${N[2]}"></div></div>
 <div class="qr-row"><b>🔁 المراجعة</b><input id="r_r" value="${esc(src.review || "مراجعة ما سبق حفظه")}"></div>
 <div class="qr-row"><b>⭐ التقييم</b><div class="row chips" id="gr">${GRADES.map(([g, e]) => `<button type="button" class="chip" data-g="${g}">${e} ${g}</button>`).join("")}</div></div>
 <div class="qr-row"><b>💬 رسالة للطالب</b><div class="row chips"><button type="button" class="chip ${st.f ? "" : "on"}" id="g_m">ذكر</button><button type="button" class="chip ${st.f ? "on" : ""}" id="g_f">أنثى</button><button type="button" class="chip" id="m_next">رسالة أخرى ↻</button></div>
  <textarea id="r_m" rows="2"></textarea></div>
 <div id="cmp" class="qr-row" style="display:none"><label><input type="checkbox" id="r_cmp"> ✅ أتمّ الطالب هذه السورة كاملة (تصدر له شهادة)</label></div>
 <details class="qr-row"><summary>📝 ملاحظات (اختياري)</summary><textarea id="r_t" rows="2" placeholder="ملاحظات المعلم"></textarea></details>
 <button class="btn" id="r_go" disabled>اختر التقييم</button></div>`,
    null,
  );
  $("#tabs").innerHTML = "";
  $("#r_t").value = src.notes || "";
  $("#r_m").value = ex ? ex.motivation : praiseLines(sn, st.f)[0];

  const num = (id, max) => Math.max(1, Math.min(max || 999, +$(id).value || 1));
  const todayR = () => {
    const s = +$("#t_s").value,
      mx = byNum(s).numberOfAyahs;
    let a = num("#t_a", mx),
      b = num("#t_b", mx);
    if (b < a) b = a;
    return [s, a, b, mx];
  };
  const nextR = () => {
    const s = +$("#n_s").value,
      mx = byNum(s).numberOfAyahs;
    let a = num("#n_a", mx),
      b = num("#n_b", mx);
    if (b < a) b = a;
    return [s, a, b];
  };
  const drawNext = () => {
    const [s, a, b] = nextR();
    $("#n_txt").textContent = `${sName(byNum(s))} من الآية ${toAr(a)} إلى ${toAr(b)}`;
  };
  const sync = () => {
    const [s, , b, mx] = todayR();
    $("#cmp").style.display = b == mx ? "" : "none";
    return s;
  };
  // Changing today's range re-suggests the next assignment (unless the teacher edited it).
  let nextTouched = !!(ex && ex.next_s);
  for (const id of ["#t_s", "#t_a", "#t_b"])
    $(id).onchange = () => {
      const [s, a, b] = todayR();
      $("#t_a").value = a;
      $("#t_b").value = b;
      sync();
      if (!nextTouched) {
        const n = suggestNext(s, a, b);
        $("#n_s").value = n[0];
        $("#n_a").value = n[1];
        $("#n_b").value = n[2];
        drawNext();
      }
    };
  for (const id of ["#n_s", "#n_a", "#n_b"])
    $(id).onchange = () => {
      nextTouched = true;
      const [s, a, b] = nextR();
      $("#n_a").value = a;
      $("#n_b").value = b;
      drawNext();
    };
  $("#n_chg").onclick = () => {
    $("#n_box").style.display = $("#n_box").style.display == "none" ? "" : "none";
  };
  sync();
  drawNext();
  const setGrade = (g) => {
    grade = g;
    document.querySelectorAll("#gr .chip").forEach((b) => b.classList.toggle("on", b.dataset.g == g));
    $("#r_go").disabled = !g;
    $("#r_go").textContent = g ? (eid ? "حفظ التعديل" : "إرسال التقرير") : "اختر التقييم";
  };
  document.querySelectorAll("#gr .chip").forEach((b) => (b.onclick = () => setGrade(b.dataset.g)));
  if (grade) setGrade(grade);
  const msgs = () => praiseLines(sn, st.f);
  $("#m_next").onclick = () => {
    pi = (pi + 1) % 3;
    $("#r_m").value = msgs()[pi];
  };
  const setG = (f) => {
    st.f = f;
    $("#g_m").classList.toggle("on", !f);
    $("#g_f").classList.toggle("on", f);
    if (!eid) $("#r_m").value = msgs()[pi];
  };
  $("#g_m").onclick = () => setG(false);
  $("#g_f").onclick = () => setG(true);

  $("#r_go").onclick = async () => {
    const [ts, ta, tb, mx] = todayR(),
      [ns, na, nb] = nextR();
    const r = {
      motivation: $("#r_m").value.trim(),
      grades: grade,
      new_memo: `${sName(byNum(ts))} من الآية ${toAr(ta)} إلى ${toAr(tb)}`,
      review: $("#r_r").value.trim(),
      notes: $("#r_t").value.trim(),
      next_surah: sName(byNum(ns)),
      today_s: ts,
      today_a1: ta,
      today_a2: tb,
      next_s: ns,
      next_a1: na,
      next_a2: nb,
    };
    if (!eid && tb == mx && $("#r_cmp").checked) r.completed_surah = sName(byNum(ts));
    if (!r.motivation || !r.grades) return alert("اختر التقييم واكتب رسالة للطالب");
    if (hasContact([r.motivation, r.review, r.notes].join(" "))) return alert(BLK);
    $("#r_go").disabled = true;
    try {
      const tname = tn0 ? tn0[1] : S.user.name;
      if (eid) {
        await SB.q("/rest/v1/session_reports?id=eq." + eid, {
          m: "PATCH",
          h: { Prefer: "return=minimal" },
          b: { ...r, edited_at: new Date().toISOString() },
        });
        await SB.q("/rest/v1/chat_msgs", {
          m: "POST",
          h: { Prefer: "return=minimal" },
          b: { chat_id: cid, sender_id: S.user.uid, body: "✏️ تم تعديل تقرير الحصة\n\n" + repText(r, tname, sn, "") },
        });
        toast("تم حفظ التعديل");
        return go("chat/" + cid);
      }
      await SB.q("/rest/v1/session_reports", {
        m: "POST",
        h: { Prefer: "return=minimal" },
        b: { ...r, chat_id: cid, slot_id: sid, teacher_id: S.user.uid, student_id: (await rpc("chat_people", { cid })).student },
      });
      await SB.q("/rest/v1/chat_msgs", {
        m: "POST",
        h: { Prefer: "return=minimal" },
        b: { chat_id: cid, sender_id: S.user.uid, body: repText(r, tname, sn, "") },
      });
      toast("تم إرسال التقرير");
      go("chat/" + cid);
    } catch (e) {
      $("#r_go").disabled = false;
      alert("تعذر الإرسال: " + e.message);
    }
  };
}
