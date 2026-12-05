import { SB, rpc } from "../../core/api.js";
import { S } from "../../core/state.js";
import { toast, view } from "../../core/ui.js";
import { $, PASTMSG, esc, fdt, hasPast, svg, telNum, toAr, waLink } from "../../core/util.js";
import { loadContent } from "../../core/content.js";
import { contentAdmin } from "./content.js";
import { usersPanel } from "./users.js";
import { reportsPanel } from "../reports/reports.js";
import { subAdmin } from "../sub/sub.js";
import { go } from "../../core/router.js";

export const mapReq = (r) => ({
  id: r.id,
  name: r.name || "",
  age: r.age,
  g: r.gender || "",
  mem: r.memorized || "",
  lv: r.level || "",
  ph: r.phone || "",
  nt: r.student_note || "",
  at: new Date(r.created_at).toLocaleString("ar"),
  st: r.status,
  note: r.note || "",
  by: r.by_name || "",
  uid: r.user_id,
  slots: r.slots || [],
  aslots: r.admin_slots || [],
});

export async function loadReqs() {
  try {
    const r = await SB.q("/rest/v1/requests?select=*&order=created_at.desc");
    S.R.reqs = r.map(mapReq);
    S.R.reqErr = null;
  } catch (e) {
    S.R.reqErr = e.message;
    S.R.reqs = S.R.reqs || [];
  }
}

export async function admin() {
  view("لوحة المدير", `<div class="card">جاري التحميل...</div>`, null);
  $("#tabs").innerHTML = "";
  await loadReqs();
  await loadContent();
  adminView();
}

export function adminView() {
  if (!S.user || S.user.role != "admin") return;
  const l = S.R.reqs || [],
    f = S.R.af || "الكل",
    tab = S.R.at || "req";
  const vis = l.filter((r) => f == "الكل" || r.st == f);
  view(
    "لوحة المدير",
    `<button class="btn alt" onclick="go('chats')">كل المحادثات</button><div class="tabs2"><button class="${tab == "req" ? "on" : ""}" onclick="R.at='req';adminView()">طلبات المعلمين (${toAr(l.length)})</button><button class="${tab == "ct" ? "on" : ""}" onclick="R.at='ct';adminView()">إدارة المحتوى</button><button class="${tab == "tc" ? "on" : ""}" onclick="R.at='us';adminView()">المستخدمون</button><button class="${tab == "rp" ? "on" : ""}" onclick="R.at='rp';adminView()">التقارير</button><button class="${tab == "sb" ? "on" : ""}" onclick="R.at='sb';adminView()">الاشتراك</button></div>` +
      (S.R.reqErr ? `<div class="card" style="color:#c62828">خطأ: ${esc(S.R.reqErr)}</div>` : "") +
      (tab == "req"
        ? `<div class="row chips">${["الكل", "جديد", "تم التواصل", "تم التعيين", "مغلق"].map((s) => `<button class="chip ${f == s ? "on" : ""}" onclick="R.af='${s}';adminView()">${s}</button>`).join("")}<button class="chip" onclick="admin()">تحديث</button></div>` +
          (vis.length
            ? vis
                .map(
                  (r) =>
                    `<div class="req" onclick="go('adminreq/${r.id}')"><div class="gl">${esc(r.name[0] || "؟")}</div><div style="flex:1"><b>${esc(r.name)}</b><small>${esc(r.age)} سنة · ${esc(r.g)} · ${esc(r.lv)}</small><small>يحفظ: ${esc(r.mem)}</small><small dir="ltr" style="text-align:right">${esc(r.ph)}</small></div><span class="act" onclick="event.stopPropagation()"><a class="ic wa" href="${waLink(r.ph)}" target="_blank" rel="noopener">${svg("wa", 20, "currentColor")}</a><a class="ic tel" href="tel:${telNum(r.ph)}">${svg("phone", 20, "currentColor")}</a></span><span class="st st-${r.st == "جديد" ? "n" : r.st == "مغلق" ? "c" : "o"}">${r.st}</span></div>`,
                )
                .join("")
            : `<div class="card">لا توجد طلبات.</div>`)
        : tab == "us" || tab == "rp" || tab == "sb"
          ? `<div id="tcp" class="card">جاري التحميل...</div>`
          : contentAdmin()),
    null,
  );
  $("#tabs").innerHTML = "";
  if (tab == "us" || tab == "rp" || tab == "sb")
    (tab == "us" ? usersPanel() : tab == "rp" ? reportsPanel() : subAdmin()).then((h) => {
      const e = $("#tcp");
      if (e) e.outerHTML = h;
    });
}

export async function reqDetail(id) {
  if (!S.R.reqs) await loadReqs();
  const r = (S.R.reqs || []).find((x) => x.id == id);
  if (!r) return admin();
  view(
    "تفاصيل الطلب",
    `<div class="card"><h2>${esc(r.name)}</h2><table><tr><th>السن</th><td>${esc(r.age)}</td></tr><tr><th>النوع</th><td>${esc(r.g)}</td></tr><tr><th>حافظ لحد</th><td>${esc(r.mem)}</td></tr><tr><th>المستوى</th><td>${esc(r.lv)}</td></tr><tr><th>الهاتف</th><td><span dir="ltr">${esc(r.ph)}</span> <a class="ic wa" href="${waLink(r.ph)}" target="_blank" rel="noopener">${svg("wa", 20, "currentColor")}</a> <a class="ic tel" href="tel:${telNum(r.ph)}">${svg("phone", 20, "currentColor")}</a></td></tr><tr><th>ملاحظات الطالب</th><td>${esc(r.nt || "-")}</td></tr><tr><th>وقت الطلب</th><td>${esc(r.at)}</td></tr></table>
 <a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" href="${waLink(r.ph)}" target="_blank" rel="noopener">واتساب ${esc(r.name)}</a><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-top:8px" href="tel:${telNum(r.ph)}">اتصال</a></div>
 <div class="card"><h2>إدارة الطلب</h2><select id="st">${["جديد", "تم التواصل", "تم التعيين", "مغلق"].map((s) => `<option ${r.st == s ? "selected" : ""}>${s}</option>`).join("")}</select><textarea id="nt" rows="3" placeholder="ملاحظات المدير (المعلم المعيّن، موعد الحلقة...)">${esc(r.note || "")}</textarea>
 <button class="btn" onclick="saveReq('${r.id}')">حفظ</button><button class="btn alt" style="color:#c62828;border-color:#c62828" onclick="delReq('${r.id}')">حذف الطلب</button></div><div id="asg"></div>`,
    null,
  );
  $("#tabs").innerHTML = "";
  assignPanel(r);
}

export async function saveReq(id) {
  try {
    await SB.q("/rest/v1/requests?id=eq." + id, {
      m: "PATCH",
      h: { Prefer: "return=minimal" },
      b: { status: $("#st").value, note: $("#nt").value },
    });
    toast("تم الحفظ");
    setTimeout(() => go("admin"), 700);
  } catch (e) {
    alert("تعذر الحفظ: " + e.message);
  }
}

export async function delReq(id) {
  if (confirm("حذف هذا الطلب؟")) {
    try {
      await SB.q("/rest/v1/requests?id=eq." + id, { m: "DELETE", h: { Prefer: "return=minimal" } });
      go("admin");
      admin();
    } catch (e) {
      alert("تعذر الحذف: " + e.message);
    }
  }
}

export async function assignPanel(r) {
  const el = $("#asg");
  if (!el) return;
  let ch = [],
    tl = [],
    av = [],
    of = [];
  try {
    ch = await SB.q("/rest/v1/chats?select=id,title&request_id=eq." + r.id);
    tl = await SB.q("/rest/v1/profiles?select=id,name&role=eq.teacher&approved=eq.true");
    av = await rpc("admin_availability");
    of = await SB.q("/rest/v1/request_offers?select=teacher_id&request_id=eq." + r.id);
  } catch (e) {
    el.innerHTML = `<div class="card">${esc(e.message)}</div>`;
    return;
  }
  const slots = r.slots || [],
    ofs = new Set(of.map((x) => x.teacher_id));
  const busy = (t, s) => av.some((x) => x.t == t && Math.abs(new Date(x.at) - new Date(s)) < 1800000);
  let h = `<div class="card"><h2>المواعيد التي طلبها الطالب</h2>${slots.length ? slots.map((s) => `<div>🕒 ${fdt(s)}</div>`).join("") : "<small>لم يحدد مواعيد</small>"}</div>`;
  if (ch.length)
    h += `<div class="card"><h2>تم تعيين المعلم</h2><b>${esc(ch[0].title)}</b><button class="btn" onclick="go('chat/${ch[0].id}')">فتح المحادثة</button></div>`;
  else {
    const any = tl.some((t) => slots.some((s) => !busy(t.id, s)));
    h +=
      `<div class="card"><h2>إرسال الطلب للمعلمين</h2><small>أول معلم يقبل يصبح معلم الطالب ولا يستطيع غيره القبول بعدها.</small>${tl.length ? tl.map((t) => `<label class="req" style="cursor:pointer"><input type="checkbox" class="tchk" value="${t.id}" ${ofs.has(t.id) ? "disabled checked" : ""} style="width:auto"><div style="flex:1"><b>${esc(t.name)}</b>${ofs.has(t.id) ? "<small>أُرسل له ✓</small>" : ""}<small>${slots.map((s, i) => (busy(t.id, s) ? "✗" : "✓") + " موعد " + toAr(i + 1)).join(" · ")}</small></div></label>`).join("") : "<small>لا يوجد معلمون معتمدون بعد.</small>"}<button class="btn" onclick="sendOffers('${r.id}')">أرسل للمعلمين المحددين</button></div>` +
      `<div class="card"><h2>اقتراح أوقات أخرى للطالب</h2>${tl.length && slots.length && !any ? `<small style="color:#c62828">لا يوجد معلم متاح في كل الأوقات المطلوبة، اقترح أوقاتاً أخرى.</small>` : `<small>استخدمها إذا لم يتوفر معلم.</small>`}<input type="datetime-local" class="aps"><input type="datetime-local" class="aps"><input type="datetime-local" class="aps"><button class="btn alt" onclick="propose('${r.id}')">إرسال الأوقات للطالب</button>${(r.aslots || []).length ? `<small>أوقات مقترحة حالياً: ${r.aslots.map(fdt).join("، ")}</small>` : ""}</div>`;
  }
  el.innerHTML = h;
}

export async function sendOffers(id) {
  const t = [...document.querySelectorAll(".tchk:checked:not(:disabled)")].map((x) => x.value);
  if (!t.length) return alert("اختر معلماً واحداً على الأقل");
  try {
    await rpc("admin_send_offers", { rid: id, tids: t });
    toast("تم الإرسال");
    reqDetail(id);
  } catch (e) {
    alert(/assigned/.test(e.message) ? "تم تعيين معلم بالفعل" : e.message);
  }
}

export async function propose(id) {
  const v = [...document.querySelectorAll(".aps")]
    .map((x) => x.value)
    .filter(Boolean)
    .map((x) => new Date(x).toISOString());
  if (!v.length) return alert("اختر وقتاً واحداً على الأقل");
  if (hasPast(v)) return alert(PASTMSG);
  try {
    await SB.q("/rest/v1/requests?id=eq." + id, { m: "PATCH", h: { Prefer: "return=minimal" }, b: { admin_slots: v } });
    toast("تم إرسال الأوقات للطالب");
    await loadReqs();
    reqDetail(id);
  } catch (e) {
    alert(e.message);
  }
}
