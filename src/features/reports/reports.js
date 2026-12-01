import { $, BLK, esc, fdt, hasContact, toAr, waLink } from "../../core/util.js";
import { SB, getSurahs, rpc } from "../../core/api.js";
import { toast, view } from "../../core/ui.js";
import { S } from "../../core/state.js";
import { go } from "../../core/router.js";
import { loadReqs } from "../admin/requests.js";

export const nextTxt = (r) => (r.next_a1 ? `${r.next_surah} من الآية ${toAr(r.next_a1)} إلى ${toAr(r.next_a2)}` : r.next_surah);

export function repText(r, tn, sn, dt) {
  return `🌟 ${r.motivation}\n\n📋 تقرير حصة ${dt}\n👨‍🏫 المعلم: ${tn}\n\n⭐ الدرجات: ${r.grades}\n📖 الحفظ الجديد: ${r.new_memo || "-"}\n🔁 المراجعة: ${r.review || "-"}\n📝 ملاحظات المعلم: ${r.notes || "-"}\n\n➡️ الواجب القادم: ${nextTxt(r)}`;
}

export function repCard(r, edit) {
  const row = (i, l, v) => `<div class="rw"><span>${i} ${l}</span><b>${esc(v || "-")}</b></div>`;
  return `<div class="rep"><div class="rh">🌟 ${esc(r.motivation)}</div><small>${fdt(r.created_at)}${r.chats ? " · " + esc(r.chats.title) : ""}${r.edited_at ? " · ✏️ معدَّل" : ""}</small>${row("⭐", "الدرجات", r.grades)}${row("📖", "الحفظ الجديد", r.new_memo)}${row("🔁", "المراجعة", r.review)}${row("📝", "ملاحظات المعلم", r.notes)}${row("➡️", "الواجب القادم", nextTxt(r))}${edit ? `<button class="btn alt" style="width:auto;padding:6px 14px;margin-top:8px" onclick="reportForm('${r.slot_id}','${r.chat_id}','${r.id}')">✏️ تعديل التقرير</button>` : ""}</div>`;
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
