import { $, LS, SNOTE } from "../../core/util.js";
import { view } from "../../core/ui.js";
import { SB, nameExists, rpc } from "../../core/api.js";
import { S } from "../../core/state.js";
import { go, nxt } from "../../core/router.js";
import { P, PK, pullProg, saveP, touchStreak } from "../../core/progress.js";
import { loadContent } from "../../core/content.js";

export function login(mode) {
  const adminMode = mode === true || mode === "admin";
  $("#tabs").innerHTML = "";
  const h = $("#hud");
  if (h) h.remove();
  if (!mode)
    return (
      view(
        "نور القرآن",
        `<section class="hero"><div class="hello">أهلاً بك</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><p>منصة تعليم القرآن الكريم وعلومه للأطفال</p></section><h2 class="sec">من أنت؟ اختر دورك</h2><div class="grid"><div class="tile t1" id="r_stu"><div class="ic" style="font-size:34px">🎒</div><b>طالب</b><small>ابدأ التعلّم</small></div><div class="tile t2" id="r_tch"><div class="ic" style="font-size:34px">👨‍🏫</div><b>معلم</b><small>دخول أو تسجيل</small></div><div class="tile t3" id="r_sup"><div class="ic" style="font-size:34px">🛡️</div><b>مشرف</b><small>دخول المشرفين</small></div><div class="tile t4" id="r_adm"><div class="ic" style="font-size:34px">⚙️</div><b>مدير</b><small>لوحة الإدارة</small></div></div><small style="color:#888;display:block;text-align:center;margin:10px">${SNOTE}</small>`,
        null,
      ),
      ($("#r_stu").onclick = () => login("stu")),
      ($("#r_tch").onclick = () => loginT()),
      ($("#r_sup").onclick = () => loginT("sup")),
      ($("#r_adm").onclick = () => login("admin")),
      undefined
    );
  view(
    "نور القرآن",
    `<section class="hero"><div class="hello">أهلاً بك</div><div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><p>منصة تعليم القرآن الكريم وعلومه للأطفال</p></section>` +
      (adminMode
        ? `<div class="card"><h2>دخول المدير</h2><input id="ae" type="text" autocapitalize="none" autocomplete="username" placeholder="اسم المستخدم أو البريد" dir="ltr"><input id="ap" type="password" placeholder="كلمة السر" dir="ltr"><button class="btn" id="ago">دخول</button><button class="btn alt" id="aback">رجوع</button><div id="lerr" style="color:#c62828"></div></div>`
        : `<div class="card">${segBar()}<input id="nm" placeholder="اكتب اسمك"><input id="pw" type="password" placeholder="كلمة السر (٦ أحرف أو أرقام على الأقل)" dir="ltr">
 <button class="btn" id="go">ابدأ رحلتي</button><button class="btn alt" id="bk0">رجوع</button><div id="lerr" style="color:#c62828"></div>
 <small style="color:#888;display:block">${SNOTE}</small><small style="color:#888">أول مرة؟ اضغط «حساب جديد» واكتب اسمك وكلمة سر تختارها. لديك حساب؟ اضغط «دخول». تقدّمك يُحفظ ويظهر على أي جهاز.</small></div>`),
    null,
  );
  const err = (m) => {
    $("#lerr").textContent = m;
  };
  if (adminMode) {
    $("#aback").onclick = () => login();
    $("#ago").onclick = async () => {
      err("");
      try {
        const j = await SB.signIn(
          ((v) => (v.includes("@") ? v : v.toLowerCase() + "@noorquran.app"))($("#ae").value.trim()),
          $("#ap").value,
        );
        const pr = await SB.q("/rest/v1/profiles?select=name,role&id=eq." + j.user.id);
        if (!pr[0] || pr[0].role != "admin") {
          SB.signOut();
          return err("هذا الحساب ليس مديراً");
        }
        S.user = { name: "المدير", role: "admin", uid: j.user.id };
        LS.s("user", S.user);
        go(nxt("admin"));
      } catch (e) {
        err("بيانات الدخول غير صحيحة");
      }
    };
    return;
  }
  $("#bk0").onclick = () => login();
  let up = false;
  const setM = (u) => {
    up = u;
    $("#m_in").className = u ? "" : "on";
    $("#m_up").className = u ? "on" : "";
    $("#go").textContent = u ? "إنشاء الحساب" : "دخول";
    err("");
  };
  $("#m_in").onclick = () => setM(false);
  $("#m_up").onclick = () => setM(true);
  setM(false);
  $("#go").onclick = async () => {
    err("");
    const n = $("#nm").value.trim(),
      p = $("#pw").value;
    if (!n) return err("اكتب اسمك");
    if (p.length < 6) return err("كلمة السر لازم ٦ على الأقل");
    const em = SB.stuEmail(n),
      b = $("#go");
    b.disabled = true;
    err("جاري التحقق...");
    const ex = await nameExists(em);
    let j;
    try {
      if (up) {
        if (ex === true) {
          b.disabled = false;
          return err("هذا الاسم مسجّل بالفعل. اضغط «دخول» بدلاً من إنشاء حساب جديد.");
        }
        try {
          j = await SB.signUp(em, p, n);
        } catch (e2) {
          b.disabled = false;
          return err(/registered|exists/i.test(e2.message) ? "هذا الاسم مسجّل بالفعل. اضغط «دخول»." : "تعذر إنشاء الحساب: " + e2.message);
        }
      } else {
        if (ex === false) {
          b.disabled = false;
          return err("هذا المستخدم غير موجود. تأكد من كتابة الاسم، أو اضغط «حساب جديد» لإنشاء حساب.");
        }
        try {
          j = await SB.signIn(em, p);
        } catch (e) {
          b.disabled = false;
          return err(e.status == 400 || e.status == 401 ? "كلمة السر غير صحيحة" : "تعذر الاتصال، حاول مرة أخرى");
        }
      }
    } catch (e) {
      b.disabled = false;
      return err("تعذر الاتصال، حاول مرة أخرى");
    }
    err("");
    S.user = { name: n, role: "student", uid: j.user.id };
    LS.s("user", S.user);
    // Carry over progress the student collected as a guest on this device.
    const gp = LS.g("prog_بطل", null);
    if (gp && !LS.g(PK(), null) && (gp.pts || Object.keys(gp.done || {}).length || (gp.letters || []).length)) LS.s(PK(), gp);
    await pullProg();
    await loadContent();
    const pp = P();
    touchStreak(pp);
    saveP(pp);
    go(nxt("home"));
  };
}

export const segBar = () =>
  `<div class="tabs2"><button id="m_in" class="on" type="button">دخول</button><button id="m_up" type="button">حساب جديد</button></div>`;

export function loginT(sup) {
  sup = sup === "sup";
  $("#tabs").innerHTML = "";
  const h = $("#hud");
  if (h) h.remove();
  view(
    sup ? "دخول المشرف" : "دخول المعلم",
    `<section class="hero"><div class="hello">${sup ? "دخول المشرفين" : "دخول المعلمين"}</div><p>${sup ? "أدخل اسم المستخدم وكلمة السر التي أعطاك إياها المدير." : "لديك حساب؟ اضغط «دخول». معلم جديد؟ اضغط «حساب جديد» وسيصل طلبك للمدير للموافقة."}</p></section><div class="card">${sup ? "" : segBar()}<input id="nm" placeholder="اسم المستخدم"><input id="pw" type="password" placeholder="كلمة السر (٦ على الأقل)" dir="ltr"><button class="btn" id="go">دخول</button><button class="btn alt" id="bk">رجوع</button><div id="lerr" style="color:#c62828"></div></div>`,
    null,
  );
  const err = (m) => {
    $("#lerr").textContent = m;
  };
  $("#bk").onclick = () => login();
  let up = false;
  if (!sup) {
    const setM = (u) => {
      up = u;
      $("#m_in").className = u ? "" : "on";
      $("#m_up").className = u ? "on" : "";
      $("#go").textContent = u ? "إنشاء حساب معلم" : "دخول";
      err("");
    };
    $("#m_in").onclick = () => setM(false);
    $("#m_up").onclick = () => setM(true);
  }
  $("#go").onclick = async () => {
    err("");
    const n = $("#nm").value.trim(),
      p = $("#pw").value;
    if (!n || p.length < 6) return err("اكتب الاسم وكلمة سر ٦ على الأقل");
    const em = "t" + SB.hex(n.toLowerCase()) + "@noorquran.app",
      b = $("#go");
    b.disabled = true;
    err("جاري التحقق...");
    const ex = await nameExists(em);
    let j, pr;
    try {
      if (up) {
        if (ex === true) {
          b.disabled = false;
          return err("هذا الاسم مسجّل بالفعل. اضغط «دخول» بدلاً من إنشاء حساب جديد.");
        }
        try {
          j = await SB.signUp(em, p, n);
        } catch (e2) {
          b.disabled = false;
          return err(/registered|exists/i.test(e2.message) ? "هذا الاسم مسجّل بالفعل. اضغط «دخول»." : "تعذر إنشاء الحساب: " + e2.message);
        }
      } else {
        if (ex === false) {
          b.disabled = false;
          return err(
            sup
              ? "هذا المستخدم غير موجود. اطلب من المدير إنشاء حسابك."
              : "هذا المستخدم غير موجود. تأكد من كتابة الاسم، أو اضغط «حساب جديد» لإنشاء حساب معلم.",
          );
        }
        try {
          j = await SB.signIn(em, p);
        } catch (e) {
          b.disabled = false;
          return err(e.status == 400 || e.status == 401 ? "كلمة السر غير صحيحة" : "تعذر الاتصال، حاول مرة أخرى");
        }
      }
      pr = await SB.q("/rest/v1/profiles?select=name,role,approved&id=eq." + j.user.id);
      if (pr[0] && pr[0].role == "student" && !sup) {
        await rpc("register_teacher", { tname: n });
        pr = await SB.q("/rest/v1/profiles?select=name,role,approved&id=eq." + j.user.id);
      }
      if (!pr[0] || (sup ? pr[0].role != "supervisor" : pr[0].role != "teacher" && pr[0].role != "supervisor")) {
        SB.signOut();
        b.disabled = false;
        return err(sup ? "هذا الحساب ليس حساب مشرف" : "هذا الحساب ليس حساب معلم أو مشرف");
      }
    } catch (e) {
      SB.signOut();
      b.disabled = false;
      return err("تعذر الدخول: " + ((e && e.message) || "حاول مرة أخرى"));
    }
    err("");
    S.user = { name: n, role: pr[0].role, uid: j.user.id };
    LS.s("user", S.user);
    go(nxt(S.user.role == "supervisor" ? "chats" : "tchome"));
  };
}
