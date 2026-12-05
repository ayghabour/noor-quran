// Subscription page: written by the admin, shown to students and visitors. Teachers never see it.
import { view } from "../../core/ui.js";
import { $, esc, svg, waLink } from "../../core/util.js";
import { SB } from "../../core/api.js";
import { S } from "../../core/state.js";
import { toast } from "../../core/ui.js";
import { adminView } from "../admin/requests.js";

export async function subData() {
  try {
    const r = await SB.q("/rest/v1/app_settings?select=v&k=eq.subscription");
    if (r && r[0] && r[0].v) return JSON.parse(r[0].v);
  } catch (e) {}
  return {};
}

export async function subPage() {
  if (S.user && (S.user.role == "teacher" || S.user.role == "supervisor")) return (location.hash = "tchome");
  view("صفحة الاشتراك", `<div class="card center">جاري التحميل...</div>`, "home");
  const d = await subData();
  const plans = (d.plans || []).filter((p) => p.n || p.p);
  view(
    "صفحة الاشتراك",
    `<section class="hero"><div class="hello">${esc(d.t || "الاشتراك في حلقات المعلم")}</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><p>${esc(d.i || "التعلّم على المنصة مجاني للجميع بلا تسجيل. الاشتراك خاص بالحلقات المباشرة مع المعلم.")}</p></section>` +
      (plans.length
        ? plans
            .map(
              (p) =>
                `<div class="card"><div class="row"><div class="gl">${svg("star", 26)}</div><div style="flex:1"><b>${esc(p.n || "")}</b>${p.p ? `<div style="color:#b8860b;font-weight:800;font-size:20px;margin-top:4px">${esc(p.p)}</div>` : ""}${p.d ? `<small style="white-space:pre-line">${esc(p.d)}</small>` : ""}</div></div></div>`,
            )
            .join("")
        : `<div class="card center">ستُعلن باقات الاشتراك هنا قريباً بإذن الله.</div>`) +
      (d.w
        ? `<a class="btn" style="display:block;text-align:center;text-decoration:none;background:#0b6b4f;color:#fff" href="${waLink(d.w, "السلام عليكم، أريد الاشتراك في حلقات المعلم أونلاين في منصة نور القرآن")}" target="_blank" rel="noopener">${svg("wa", 20, "currentColor")} اشترك الآن عبر واتساب</a>`
        : "") +
      (d.n ? `<div class="card"><small style="white-space:pre-line">${esc(d.n)}</small></div>` : ""),
    "home",
  );
}

// Admin editor (admin panel → الاشتراك). Saved in app_settings under k=subscription.
export async function subAdmin() {
  const d = await subData();
  const plans = d.plans || [];
  return `<div class="card"><h2>صفحة الاشتراك</h2><small>تظهر للطلاب والزوار فقط، ولا يراها المعلمون إطلاقاً. اكتب البيانات واحفظ، تظهر فوراً للجميع.</small>
 <input id="sb_t" placeholder="عنوان الصفحة" value="${esc(d.t || "")}">
 <textarea id="sb_i" rows="2" placeholder="سطر تعريفي تحت العنوان">${esc(d.i || "")}</textarea></div>
 <div class="card"><h2>الباقات (اترك الفارغة ولن تظهر)</h2>${[0, 1, 2, 3]
   .map(
     (i) =>
       `<div style="border:1px solid #e5d9a8;border-radius:12px;padding:10px;margin:8px 0"><input id="sp_n${i}" placeholder="اسم الباقة ${i + 1}" value="${esc((plans[i] || {}).n || "")}"><input id="sp_p${i}" placeholder="السعر مثل: ٥ ريالات شهرياً" value="${esc((plans[i] || {}).p || "")}"><textarea id="sp_d${i}" rows="2" placeholder="تفاصيل الباقة (عدد الحصص، المدة...)">${esc((plans[i] || {}).d || "")}</textarea></div>`,
   )
   .join("")}</div>
 <div class="card"><h2>التواصل والملاحظات</h2><input id="sb_w" placeholder="رقم واتساب يتواصل عليه الطالب (مع كود الدولة)" dir="ltr" value="${esc(d.w || "")}"><textarea id="sb_n" rows="2" placeholder="ملاحظة تظهر أسفل الصفحة (اختياري)">${esc(d.n || "")}</textarea>
 <button class="btn" onclick="saveSub()">حفظ صفحة الاشتراك</button></div>`;
}

export async function saveSub() {
  const d = {
    t: $("#sb_t").value.trim(),
    i: $("#sb_i").value.trim(),
    w: $("#sb_w").value.trim(),
    n: $("#sb_n").value.trim(),
    plans: [0, 1, 2, 3].map((i) => ({ n: $("#sp_n" + i).value.trim(), p: $("#sp_p" + i).value.trim(), d: $("#sp_d" + i).value.trim() })),
  };
  try {
    await SB.q("/rest/v1/app_settings?k=eq.subscription", {
      m: "PATCH",
      h: { Prefer: "return=minimal" },
      b: { v: JSON.stringify(d) },
    });
    toast("تم حفظ صفحة الاشتراك");
    adminView();
  } catch (e) {
    alert("تعذر الحفظ: " + e.message);
  }
}
