import { esc, fdt, toAr } from "../../core/util.js";
import { view } from "../../core/ui.js";
import { S } from "../../core/state.js";
import { SB, rpc } from "../../core/api.js";
import { go } from "../../core/router.js";
import { repCard } from "../reports/reports.js";

export function slotsTxt(a) {
  return (a || []).map((x) => `<small>🕒 ${fdt(x)}</small>`).join("");
}

export async function tchome() {
  view("المعلم", `<div class="card">جاري التحميل...</div>`, null);
  const tab = S.R.tt || "req";
  let ap = true;
  try {
    const p = await SB.q("/rest/v1/profiles?select=approved&id=eq." + S.user.uid);
    ap = !!(p[0] && p[0].approved);
  } catch (e) {}
  if (!ap)
    return view(
      "المعلم",
      `<div class="card"><h2>حسابك بانتظار موافقة المدير</h2><p>سيظهر لك كل شيء هنا بمجرد اعتماد حسابك. جرّب التحديث بعد قليل.</p><button class="btn" onclick="tchome()">تحديث</button></div>`,
      null,
    );
  // One dashboard: what needs doing now, upcoming sessions, my students, new requests.
  const safe = (pr) => pr.catch(() => []);
  const [sl, rp, chats, reqs] = await Promise.all([
    safe(SB.q("/rest/v1/chat_slots?select=id,chat_id,starts_at,started_at,closed_at,chats(title)&status=eq.confirmed&order=starts_at.asc")),
    safe(SB.q("/rest/v1/session_reports?select=slot_id")),
    safe(SB.q("/rest/v1/chats?select=id,title&order=created_at.desc")),
    safe(rpc("open_requests")),
  ]);
  const done = new Set(rp.map((x) => x.slot_id)),
    now = Date.now(),
    end = (x) => (x.started_at ? new Date(x.started_at).getTime() : new Date(x.starts_at).getTime()) + 1800000,
    live = sl.filter((x) => now >= new Date(x.starts_at).getTime() - 600000 && now <= end(x)),
    miss = sl.filter((x) => new Date(x.starts_at).getTime() < now && !done.has(x.id) && now > end(x)),
    next = sl.filter((x) => end(x) >= now).slice(0, 5);
  const title = (x) => esc(x.chats ? x.chats.title.replace(/^المعلم .* والطالب /, "") : "");
  const sec = (t, b) => `<h2 class="sec">${t}</h2>${b}`;
  let h = "";
  if (live.length || miss.length)
    h += sec(
      "⚡ مطلوب الآن",
      live
        .map(
          (x) =>
            `<div class="req"><div style="flex:1"><b>🎥 الحصة مفتوحة: ${title(x)}</b><small>${fdt(x.starts_at)}</small></div><button class="btn" style="width:auto;padding:8px 14px" onclick="go('chat/${x.chat_id}')">ادخل الحصة</button></div>`,
        )
        .join("") +
        miss
          .map(
            (x) =>
              `<div class="req" style="border:2px solid #c62828"><div style="flex:1"><b>📝 تقرير حصة ${title(x)}</b><small>${fdt(x.starts_at)}</small></div><button class="btn" style="width:auto;padding:8px 14px;background:#c62828" onclick="reportForm('${x.id}','${x.chat_id}')">اكتب التقرير</button></div>`,
          )
          .join(""),
    );
  h += sec(
    "📅 حصصي القادمة",
    next.length
      ? next
          .map(
            (x) =>
              `<div class="req" onclick="go('chat/${x.chat_id}')"><div style="flex:1"><b>${title(x)}</b><small>${fdt(x.starts_at)}${x.closed_at ? " · 🔒 أُغلقت" : ""}</small></div><span class="st">فتح</span></div>`,
          )
          .join("")
      : `<div class="card">لا توجد حصص قادمة. اقترح موعداً من محادثة الطالب.</div>`,
  );
  h += sec(
    `👦 طلابي (${toAr(chats.length)})`,
    chats.length
      ? chats
          .map(
            (c) =>
              `<div class="req" onclick="go('chat/${c.id}')"><div class="gl">${esc((c.title.replace(/^المعلم .* والطالب /, "") || "؟")[0])}</div><div style="flex:1"><b>${esc(c.title.replace(/^المعلم .* والطالب /, ""))}</b><small>محادثة · حصص · تقارير</small></div></div>`,
          )
          .join("")
      : `<div class="card">لا يوجد طلاب بعد. اقبل طلباً من الأسفل.</div>`,
  );
  h += sec(
    `📨 طلبات جديدة (${toAr(reqs.length)})`,
    reqs.length
      ? reqs
          .map(
            (r) =>
              `<div class="req"><div class="gl">${esc((r.name || "؟")[0])}</div><div style="flex:1"><b>${esc(r.name)}</b><small>${esc(r.age)} سنة · ${esc(r.gender)} · ${esc(r.level)}</small><small>يحفظ: ${esc(r.memorized)}</small>${r.note ? `<small>${esc(r.note)}</small>` : ""}${slotsTxt(r.slots)}</div><button class="btn" style="width:auto;padding:8px 14px" onclick="acceptReq('${r.id}',this)">قبول</button></div>`,
          )
          .join("")
      : `<div class="card">لا توجد طلبات الآن. عندما يرسل لك المدير طالباً سيظهر هنا، وأول معلم يقبل يصبح معلم الطالب.</div>`,
  );
  view("المعلم", h, null);
}

export async function acceptReq(id, b) {
  b.disabled = true;
  try {
    const cid = await rpc("accept_request", { rid: id });
    go("chat/" + cid);
  } catch (e) {
    alert(/taken/.test(e.message) ? "سبقك معلم آخر لهذا الطالب" : e.message);
    tchome();
  }
}

export async function studentExtras() {
  let h = "";
  try {
    const rq = await SB.q("/rest/v1/requests?select=id,status,slots,admin_slots,created_at&order=created_at.desc&limit=5");
    const open = rq.filter((x) => x.status != "مغلق");
    if (open.length)
      h +=
        `<div class="card"><h2>طلباتي</h2>` +
        open
          .map(
            (x) =>
              `<div class="slot"><span>طلب ${new Date(x.created_at).toLocaleDateString("ar-EG")}</span><span>${x.status == "تم التعيين" ? "تم تعيين معلم ✓" : x.status == "تم التواصل" ? "أُرسل للمعلمين، بانتظار القبول" : "بانتظار المدير"}</span></div>` +
              ((x.admin_slots || []).length
                ? `<div><b>المدير يقترح هذه الأوقات، اختر ما يناسبك:</b>${x.admin_slots.map((s) => `<button class="btn alt" onclick="pickSlot('${x.id}','${s}')">${fdt(s)}</button>`).join("")}</div>`
                : ""),
          )
          .join("") +
        `</div>`;
  } catch (e) {}
  try {
    const rp = await SB.q("/rest/v1/session_reports?select=*,chats(title)&order=created_at.desc&limit=20");
    if (rp.length) h += `<div class="card"><h2>ملفي مع المعلم: تقارير الحصص</h2>` + rp.map((r) => repCard(r, false)).join("") + `</div>`;
  } catch (e) {}
  try {
    const ce = await SB.q("/rest/v1/certificates?select=id,surah,created_at&order=created_at.desc");
    if (ce.length)
      h =
        `<div class="card"><h2>شهاداتي 🎓</h2>` +
        ce
          .map(
            (c) =>
              `<div class="slot"><span>شهادة إتمام حفظ سورة ${esc(c.surah)}</span><button class="btn gold" style="width:auto;padding:6px 12px" onclick="go('cert/${c.id}')">عرض</button></div>`,
          )
          .join("") +
        `</div>` +
        h;
  } catch (e) {}
  return h;
}
