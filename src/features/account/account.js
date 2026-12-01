import { $ } from "../../core/util.js";
import { SB } from "../../core/api.js";
import { toast } from "../../core/ui.js";

export function pwCard() {
  return `<div class="card"><h2>تغيير كلمة سر المدير</h2><input id="pc0" type="password" placeholder="كلمة السر الحالية" dir="ltr" autocomplete="current-password"><input id="pc1" type="password" placeholder="كلمة السر الجديدة (٨ أحرف على الأقل)" dir="ltr" autocomplete="new-password"><input id="pc2" type="password" placeholder="أعد كتابة الجديدة" dir="ltr" autocomplete="new-password"><button class="btn" onclick="changeMyPw()">حفظ كلمة السر الجديدة</button><div id="pcerr" style="color:#c62828"></div></div>`;
}

export async function changeMyPw() {
  const e = $("#pcerr"),
    a = $("#pc0").value,
    b = $("#pc1").value,
    c = $("#pc2").value;
  e.textContent = "";
  if (!a) return (e.textContent = "اكتب كلمة السر الحالية");
  if (b.length < 8) return (e.textContent = "الجديدة لازم ٨ أحرف على الأقل");
  if (b !== c) return (e.textContent = "كلمتا السر الجديدتان غير متطابقتين");
  if (b === a) return (e.textContent = "الجديدة لازم تختلف عن الحالية");
  try {
    const em = (SB.ses() || {}).user && SB.ses().user.email;
    if (!em) throw new Error("سجّل الدخول من جديد");
    await SB.signIn(em, a);
  } catch (x) {
    return (e.textContent = x.status == 400 || x.status == 401 ? "كلمة السر الحالية غير صحيحة" : x.message);
  }
  try {
    await SB.raw("/auth/v1/user", { m: "PUT", b: { password: b } });
    $("#pc0").value = $("#pc1").value = $("#pc2").value = "";
    toast("تم تغيير كلمة السر");
  } catch (x) {
    e.textContent = "تعذر التغيير: " + x.message;
  }
}
