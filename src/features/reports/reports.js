import { $, BLK, esc, fdt, hasContact, waLink } from "../../core/util.js";
import { SB, getSurahs, rpc } from "../../core/api.js";
import { toast, view } from "../../core/ui.js";
import { S } from "../../core/state.js";
import { go } from "../../core/router.js";
import { loadReqs } from "../admin/requests.js";

export function repText(r, tn, sn, dt) {
  return `🌟 ${r.motivation}\n\n📋 تقرير حصة ${dt}\n👨‍🏫 المعلم: ${tn}\n\n⭐ الدرجات: ${r.grades}\n📖 الحفظ الجديد: ${r.new_memo || "-"}\n🔁 المراجعة: ${r.review || "-"}\n📝 ملاحظات المعلم: ${r.notes || "-"}\n\n➡️ السورة القادمة: ${r.next_surah}`;
}

export function repCard(r, edit) {
  const row = (i, l, v) => `<div class="rw"><span>${i} ${l}</span><b>${esc(v || "-")}</b></div>`;
  return `<div class="rep"><div class="rh">🌟 ${esc(r.motivation)}</div><small>${fdt(r.created_at)}${r.chats ? " · " + esc(r.chats.title) : ""}${r.edited_at ? " · ✏️ معدَّل" : ""}</small>${row("⭐", "الدرجات", r.grades)}${row("📖", "الحفظ الجديد", r.new_memo)}${row("🔁", "المراجعة", r.review)}${row("📝", "ملاحظات المعلم", r.notes)}${row("➡️", "السورة القادمة", r.next_surah)}${edit ? `<button class="btn alt" style="width:auto;padding:6px 14px;margin-top:8px" onclick="reportForm('${r.slot_id}','${r.chat_id}','${r.id}')">✏️ تعديل التقرير</button>` : ""}</div>`;
}

export async function reportForm(sid, cid, eid) {
  await getSurahs().catch(() => {});
  let ex = null;
  if (eid) {
    try {
      ex = (await SB.q("/rest/v1/session_reports?select=*&id=eq." + eid))[0];
    } catch (e) {}
  }
  const c = (await SB.q("/rest/v1/chats?select=title&id=eq." + cid))[0],
    m = /والطالب (.*)$/.exec(c.title),
    sn = m ? m[1] : "";
  view(
    eid ? "تعديل التقرير" : "تقرير الحصة",
    `<div class="card"><h2>${esc(c.title)}</h2><small>${eid ? "عدّل ما تريد ثم احفظ. سيصل التعديل للطالب والمدير." : "ابدأ برسالة تشجيعية للطالب."} سيصل التقرير للطالب داخل المنصة وللمدير لإرساله واتساب.</small>
 <textarea id="r_m" rows="3" placeholder="رسالة تشجيعية">ما شاء الله عليك يا ${esc(sn)}! أحسنت اليوم وأنا فخور بك، واصل بنفس الهمة 🌟</textarea>
 <input id="r_g" placeholder="درجات الطالب في الحصة (مثال: ممتاز ٩/١٠)"><input id="r_n" placeholder="الحفظ الجديد (مثال: البقرة ١–٥)"><input id="r_r" placeholder="المراجعة"><textarea id="r_t" rows="2" placeholder="ملاحظات المعلم"></textarea>
 <select id="r_s"><option value="">السورة الجديدة (يحددها المعلم)</option>${(S.surahs || []).map((s) => `<option>${s.name.replace(/^سُورَةُ\s*/, "")}</option>`).join("")}</select><select id="r_c"><option value="">هل أتمّ الطالب حفظ سورة كاملة؟ (اختياري، تصدر له شهادة تلقائياً)</option>${(S.surahs || []).map((s) => `<option>${s.name.replace(/^سُورَةُ\s*/, "")}</option>`).join("")}</select><button class="btn" id="r_go">${eid ? "حفظ التعديل" : "إرسال التقرير"}</button></div>`,
    null,
  );
  $("#tabs").innerHTML = "";
  if (ex) {
    $("#r_m").value = ex.motivation || "";
    $("#r_g").value = ex.grades || "";
    $("#r_n").value = ex.new_memo || "";
    $("#r_r").value = ex.review || "";
    $("#r_t").value = ex.notes || "";
    $("#r_s").value = ex.next_surah || "";
    $("#r_c").parentNode.removeChild($("#r_c"));
  }
  $("#r_go").onclick = async () => {
    const r = {
      motivation: $("#r_m").value.trim(),
      grades: $("#r_g").value.trim(),
      new_memo: $("#r_n").value.trim(),
      review: $("#r_r").value.trim(),
      notes: $("#r_t").value.trim(),
      next_surah: $("#r_s").value,
      completed_surah: $("#r_c") ? $("#r_c").value || null : undefined,
    };
    if (eid) delete r.completed_surah;
    if (!r.motivation || !r.grades || !r.next_surah) return alert("أكمل الرسالة التشجيعية والدرجات والسورة الجديدة");
    if (hasContact([r.motivation, r.grades, r.new_memo, r.review, r.notes].join(" "))) return alert(BLK);
    $("#r_go").disabled = true;
    try {
      if (eid) {
        await SB.q("/rest/v1/session_reports?id=eq." + eid, {
          m: "PATCH",
          h: { Prefer: "return=minimal" },
          b: { ...r, edited_at: new Date().toISOString() },
        });
        const tn0 = /^المعلم (.*) والطالب/.exec(c.title);
        await SB.q("/rest/v1/chat_msgs", {
          m: "POST",
          h: { Prefer: "return=minimal" },
          b: { chat_id: cid, sender_id: S.user.uid, body: "✏️ تم تعديل تقرير الحصة\n\n" + repText(r, tn0 ? tn0[1] : S.user.name, sn, "") },
        });
        toast("تم حفظ التعديل");
        return go("chat/" + cid);
      }
      await SB.q("/rest/v1/session_reports", {
        m: "POST",
        h: { Prefer: "return=minimal" },
        b: { ...r, chat_id: cid, slot_id: sid, teacher_id: S.user.uid, student_id: (await rpc("chat_people", { cid })).student },
      });
      const tn = /^المعلم (.*) والطالب/.exec(c.title);
      await SB.q("/rest/v1/chat_msgs", {
        m: "POST",
        h: { Prefer: "return=minimal" },
        b: { chat_id: cid, sender_id: S.user.uid, body: repText(r, tn ? tn[1] : S.user.name, sn, "") },
      });
      toast("تم إرسال التقرير");
      go("chat/" + cid);
    } catch (e) {
      $("#r_go").disabled = false;
      alert("تعذر الإرسال: " + e.message);
    }
  };
}

export async function reportsPanel() {
  if (!S.R.reqs) await loadReqs();
  let l = [];
  try {
    l = await SB.q("/rest/v1/session_reports?select=*,chats(title,request_id)&order=created_at.desc");
  } catch (e) {
    return `<div class="card">${esc(e.message)}</div>`;
  }
  return l.length
    ? l
        .map((r) => {
          const t = r.chats ? r.chats.title : "",
            m = /^المعلم (.*) والطالب (.*)$/.exec(t) || [],
            rq = (S.R.reqs || []).find((x) => x.id == (r.chats && r.chats.request_id)),
            txt = repText(r, m[1] || "", m[2] || "", fdt(r.created_at)),
            link = rq && rq.ph ? waLink(rq.ph) + "?text=" + encodeURIComponent(txt) : null;
          return `<div class="card"><b>${esc(t)}</b><small>${fdt(r.created_at)} ${r.wa_sent ? "· أُرسل ✓" : ""}</small><pre style="white-space:pre-wrap;font-family:inherit;font-size:13px">${esc(txt)}</pre>${link ? `<a class="btn" style="display:block;text-align:center;text-decoration:none;background:#0b6b4f;color:#fff;padding:12px;border-radius:12px" href="${link}" target="_blank" rel="noopener" onclick="markSent('${r.id}')">إرسال للطالب واتساب</a>` : "<small>لا يوجد رقم</small>"}</div>`;
        })
        .join("")
    : `<div class="card">لا توجد تقارير بعد.</div>`;
}

export async function markSent(id) {
  try {
    await SB.q("/rest/v1/session_reports?id=eq." + id, { m: "PATCH", h: { Prefer: "return=minimal" }, b: { wa_sent: true } });
  } catch (e) {}
}
