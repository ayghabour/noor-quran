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
  const tabs = `<div class="tabs2"><button class="${tab == "req" ? "on" : ""}" onclick="R.tt='req';tchome()">طلبات الطلاب</button><button class="${tab == "sch" ? "on" : ""}" onclick="R.tt='sch';tchome()">جدولي</button></div><button class="btn gold" onclick="go('chats')">محادثاتي مع الطلاب</button>`;
  if (tab == "sch") {
    let sl = [],
      rp = [];
    try {
      sl = await SB.q("/rest/v1/chat_slots?select=id,chat_id,starts_at,chats(title)&status=eq.confirmed&order=starts_at.asc");
      rp = await SB.q("/rest/v1/session_reports?select=slot_id");
    } catch (e) {}
    const done = new Set(rp.map((x) => x.slot_id)),
      now = Date.now(),
      miss = sl.filter((x) => new Date(x.starts_at).getTime() < now && !done.has(x.id));
    return view(
      "جدولي",
      tabs +
        (miss.length ? `<div class="card" style="border:2px solid #c62828"><b>مطلوب منك ${toAr(miss.length)} تقرير حصة</b></div>` : "") +
        (sl.length
          ? sl
              .map((x) => {
                const t = new Date(x.starts_at).getTime(),
                  past = t < now;
                return `<div class="req"><div style="flex:1"><b>${esc(x.chats ? x.chats.title : "")}</b><small>${fdt(x.starts_at)}</small></div>${past ? (done.has(x.id) ? `<span class="st st-c">تم التقرير ✓</span>` : `<button class="btn" style="width:auto;padding:8px 12px;background:#c62828" onclick="reportForm('${x.id}','${x.chat_id}')">اكتب التقرير</button>`) : `<button class="btn alt" style="width:auto;padding:8px 12px" onclick="go('chat/${x.chat_id}')">المحادثة</button>`}</div>`;
              })
              .join("")
          : `<div class="card">لا توجد حصص مؤكدة بعد.</div>`),
      null,
    );
  }
  let l = [];
  try {
    l = await rpc("open_requests");
  } catch (e) {
    return view("المعلم", `<div class="card" style="color:#c62828">${esc(e.message)}</div>`, null);
  }
  view(
    "طلبات الطلاب",
    tabs +
      `<h2 class="sec">طلبات أرسلها لك المدير (${toAr(l.length)})</h2>` +
      (l.length
        ? l
            .map(
              (r) =>
                `<div class="req"><div class="gl">${esc((r.name || "؟")[0])}</div><div style="flex:1"><b>${esc(r.name)}</b><small>${esc(r.age)} سنة · ${esc(r.gender)} · ${esc(r.level)}</small><small>يحفظ: ${esc(r.memorized)}</small>${r.note ? `<small>${esc(r.note)}</small>` : ""}${slotsTxt(r.slots)}</div><button class="btn" style="width:auto;padding:8px 14px" onclick="acceptReq('${r.id}',this)">قبول</button></div>`,
            )
            .join("")
        : `<div class="card">لا توجد طلبات الآن. عندما يرسل لك المدير طالباً سيظهر هنا، وأول معلم يقبل يصبح معلم الطالب.</div>`),
    null,
  );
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
