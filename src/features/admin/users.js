import { SB, SB_KEY, SB_URL, rpc } from "../../core/api.js";
import { $, esc } from "../../core/util.js";
import { pwCard } from "../account/account.js";
import { toast } from "../../core/ui.js";
import { admin, adminView } from "./requests.js";
import { S } from "../../core/state.js";

export async function usersPanel() {
  let l = [];
  try {
    l = await SB.q("/rest/v1/profiles?select=id,name,role,approved,created_at&order=created_at.desc");
  } catch (e) {
    return `<div class="card">${esc(e.message)}</div>`;
  }
  const lab = { student: "طالب", teacher: "معلم", admin: "مدير", supervisor: "مشرف" };
  return (
    (await academyCard()) +
    pwCard() +
    `<div class="card"><h2>إضافة معلم</h2><input id="nt_n" placeholder="اسم المستخدم"><input id="nt_p" type="text" placeholder="كلمة السر (٦ على الأقل)" dir="ltr"><button class="btn" onclick="addTeacher()">إنشاء حساب معلم</button><small>المعلمون يمكنهم أيضاً التسجيل بأنفسهم من «دخول المعلم» وتعتمدهم هنا.</small></div><div class="card"><h2>إضافة مشرف</h2><input id="ns_n" placeholder="اسم المستخدم"><input id="ns_p" type="text" placeholder="كلمة السر (٦ على الأقل)" dir="ltr"><button class="btn" onclick="addSup()">إنشاء حساب مشرف</button><small>بعد الإنشاء عيّنه على مجموعة معلم وطالب من داخل المحادثة (زر 📅).</small></div>` +
    l
      .map(
        (u) =>
          `<div class="req"><div class="gl">${esc((u.name || "؟")[0])}</div><div style="flex:1"><b>${esc(u.name)}</b><small>${lab[u.role] || u.role}${u.role == "teacher" ? (u.approved ? " · معتمد" : " · بانتظار الاعتماد") : ""}</small></div>${u.role == "admin" ? "" : `<span class="act" style="gap:6px">${u.role == "teacher" ? `<button class="btn ${u.approved ? "alt" : ""}" style="width:auto;padding:6px 10px" onclick="setAp('${u.id}',${!u.approved})">${u.approved ? "إيقاف" : "اعتماد"}</button>` : ""}<button class="btn alt" style="width:auto;padding:6px 10px" onclick="setPw('${u.id}')">كلمة السر</button></span>`}</div>`,
      )
      .join("")
  );
}

export async function setPw(id) {
  const p = prompt("كلمة السر الجديدة (٦ أحرف على الأقل)");
  if (!p) return;
  try {
    await rpc("admin_set_password", { uid: id, pw: p });
    toast("تم تغيير كلمة السر");
  } catch (e) {
    alert(/short/.test(e.message) ? "كلمة السر قصيرة" : e.message);
  }
}

export async function setAp(id, ok) {
  try {
    await rpc("admin_set_approved", { uid: id, ok });
    adminView();
  } catch (e) {
    alert(e.message);
  }
}

export async function addTeacher() {
  const n = $("#nt_n").value.trim(),
    p = $("#nt_p").value;
  if (!n || p.length < 6) return alert("اكتب الاسم وكلمة سر ٦ على الأقل");
  try {
    const em = "t" + SB.hex(n.toLowerCase()) + "@noorquran.app";
    const j = await (
      await fetch(SB_URL + "/auth/v1/signup", {
        method: "POST",
        headers: { apikey: SB_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email: em, password: p, data: { name: n } }),
      })
    ).json();
    if (!j.access_token) throw new Error("الاسم مستخدم أو تعذر الإنشاء");
    const r = await fetch(SB_URL + "/rest/v1/rpc/register_teacher", {
      method: "POST",
      headers: { apikey: SB_KEY, "Content-Type": "application/json", Authorization: "Bearer " + j.access_token },
      body: JSON.stringify({ tname: n }),
    });
    if (!r.ok) throw new Error("تعذر تسجيله كمعلم");
    await rpc("admin_set_approved", { uid: j.user.id, ok: true });
    toast("تم إنشاء المعلم");
    adminView();
  } catch (e) {
    alert(e.message);
  }
}

export async function svPanel() {
  const el = $("#svp");
  if (!el) return;
  let all = [],
    as = [];
  try {
    all = await SB.q("/rest/v1/profiles?select=id,name&role=eq.supervisor");
    as = await SB.q("/rest/v1/chat_supervisors?select=user_id&chat_id=eq." + S.CH.id);
  } catch (e) {}
  const ids = new Set(as.map((x) => x.user_id));
  el.innerHTML = `<div class="card"><h2>المشرفون على هذه المجموعة</h2>${all.length ? all.map((s) => `<div class="slot"><span>${esc(s.name)}</span>${ids.has(s.id) ? `<button class="btn alt" style="width:auto;padding:6px 12px" onclick="svSet('${s.id}',false)">إزالة</button>` : `<button class="btn" style="width:auto;padding:6px 12px" onclick="svSet('${s.id}',true)">تعيين</button>`}</div>`).join("") : "<small>لا يوجد مشرفون. أضف مشرفاً من تبويب المستخدمين.</small>"}<small>المشرف والمدير يدخلان الحصة بصمت دون ظهورهما للمشاركين.</small></div>`;
}

export async function svSet(uid, on) {
  try {
    await rpc(on ? "admin_assign_supervisor" : "admin_remove_supervisor", { cid: S.CH.id, uid });
    svPanel();
  } catch (e) {
    alert(e.message);
  }
}

export async function addSup() {
  const n = $("#ns_n").value.trim(),
    p = $("#ns_p").value;
  if (!n || p.length < 6) return alert("اكتب الاسم وكلمة سر ٦ على الأقل");
  try {
    const em = "t" + SB.hex(n.toLowerCase()) + "@noorquran.app";
    const j = await (
      await fetch(SB_URL + "/auth/v1/signup", {
        method: "POST",
        headers: { apikey: SB_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email: em, password: p, data: { name: n } }),
      })
    ).json();
    if (!j.access_token) throw new Error("الاسم مستخدم أو تعذر الإنشاء");
    await rpc("admin_set_role", { uid: j.user.id, r: "supervisor" });
    toast("تم إنشاء المشرف");
    adminView();
  } catch (e) {
    alert(e.message);
  }
}

export async function codePanel() {
  let c = "";
  try {
    c = ((await SB.q("/rest/v1/app_settings?select=v&k=eq.teacher_code"))[0] || {}).v || "";
  } catch (e) {}
  return `<div class="card"><h2>كود تسجيل المعلمين</h2><p>أعطِ هذا الكود للمعلم، يسجّل بدخول المعلم ويكتب الكود مرة واحدة.</p><div style="font:700 22px monospace;direction:ltr;text-align:center;padding:10px;background:#fffdf3;border-radius:10px">${esc(c) || "لم يُنشأ كود بعد"}</div><button class="btn" onclick="newCode()">توليد كود جديد</button><button class="btn alt" onclick="go('chats')">كل المحادثات</button></div>`;
}

export async function newCode() {
  try {
    await rpc("rotate_teacher_code");
    S.R.at = "tc";
    admin();
  } catch (e) {
    alert(e.message);
  }
}

export async function academyCard() {
  let v = "";
  try {
    v = ((await SB.q("/rest/v1/app_settings?select=v&k=eq.academy_name"))[0] || {}).v || "";
  } catch (e) {}
  return `<div class="card"><h2>اسم الأكاديمية على الشهادات</h2><input id="acn" value="${esc(v)}"><button class="btn" onclick="saveAcademy()">حفظ الاسم</button></div>`;
}

export async function saveAcademy() {
  try {
    await SB.q("/rest/v1/app_settings?k=eq.academy_name", {
      m: "PATCH",
      h: { Prefer: "return=minimal" },
      b: { v: $("#acn").value.trim() },
    });
    toast("تم حفظ الاسم");
  } catch (e) {
    alert(e.message);
  }
}
