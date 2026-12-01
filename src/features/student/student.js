import { toast, view } from "../../core/ui.js";
import { S } from "../../core/state.js";
import { LEVELS } from "../../data/content.js";
import { $, BLK, PASTMSG, app, fdt, hasContact, hasPast, svg } from "../../core/util.js";
import { SB, rpc } from "../../core/api.js";
import { P, checkBadges, saveP } from "../../core/progress.js";
import { chatsView } from "../chat/chat.js";

export function teacher() {
  view(
    "طلب معلم أونلاين",
    `<div class="card"><h2>املأ البيانات وعندما يقبل معلم طلبك تفتح لك محادثة داخل المنصة</h2>
 <input id="t_name" placeholder="اسم الطالب"><input id="t_age" type="number" placeholder="السن">
 <select id="t_g"><option value="">النوع</option><option>ذكر</option><option>أنثى</option></select>
 <select id="t_mem"><option value="">حافظ لحد فين؟</option><option>لا يحفظ شيئاً</option>${S.surahs.map((s) => `<option>${s.name.replace(/^سُورَةُ\s*/, "")}</option>`).join("")}<option>جزء عمّ كاملاً</option><option>أكثر من ٥ أجزاء</option><option>القرآن كاملاً</option></select>
 <select id="t_lv"><option value="">مستوى التمكن</option>${LEVELS.map((x) => `<option>${x}</option>`).join("")}</select>
 <input id="t_ph" type="tel" placeholder="رقم الهاتف (يراه المدير فقط)" dir="ltr"><b>الأوقات المناسبة للحصة (اختر وقتاً واحداً على الأقل)</b><input id="t_s1" type="datetime-local"><input id="t_s2" type="datetime-local"><input id="t_s3" type="datetime-local"><textarea id="t_nt" rows="2" placeholder="ملاحظات (اختياري)"></textarea>
 <button class="btn" id="t_go">إرسال الطلب</button></div>`,
    "home",
  );
  $("#t_go").onclick = async () => {
    const r = {
      name: $("#t_name").value,
      age: $("#t_age").value,
      g: $("#t_g").value,
      mem: $("#t_mem").value,
      lv: $("#t_lv").value,
      ph: $("#t_ph").value,
      nt: $("#t_nt").value,
    };
    const sl = ["t_s1", "t_s2", "t_s3"]
      .map((i) => $("#" + i).value)
      .filter(Boolean)
      .map((x) => new Date(x).toISOString());
    if (hasContact(r.nt)) return alert(BLK);
    if (!r.name || !r.age || !r.g || !r.mem || !r.lv || !r.ph || !sl.length)
      return alert("من فضلك أكمل كل البيانات واختر وقتاً واحداً على الأقل");
    if (hasPast(sl)) return alert(PASTMSG);
    if (!S.user.uid) return alert("سجّل دخولك بحسابك أولاً");
    $("#t_go").disabled = true;
    try {
      await SB.q("/rest/v1/requests", {
        m: "POST",
        h: { Prefer: "return=minimal" },
        b: {
          user_id: S.user.uid,
          name: r.name,
          age: +r.age,
          gender: r.g,
          memorized: r.mem,
          level: r.lv,
          phone: r.ph,
          student_note: r.nt,
          by_name: S.user.name,
          status: "جديد",
          slots: sl,
        },
      });
    } catch (e) {
      $("#t_go").disabled = false;
      return alert("تعذر إرسال الطلب: " + e.message);
    }
    const p = P();
    p.teacher++;
    saveP(p);
    checkBadges();
    app.innerHTML = `<div class="ok"><div class="gl big" style="margin:auto">${svg("check", 40)}</div><h2>تم إرسال طلبك</h2>عندما يقبل معلم طلبك ستجد محادثة باسمك في «محادثاتي» وتختار فيها مواعيد الحصص.<button class="btn" onclick="go('chats')">محادثاتي</button></div>`;
  };
}

export async function pickSlot(id, s) {
  if (hasPast([s])) return alert("هذا الوقت مضى. اطلب من المدير أوقاتاً جديدة.");
  try {
    await rpc("student_pick_slot", { rid: id, ts: s });
    toast("تم اختيار الوقت، سنرسله للمعلمين");
    chatsView();
  } catch (e) {
    alert(e.message);
  }
}

// Home card for a student who already has a teacher: next session and a one-tap way in.
export async function nextCard() {
  if (!S.user || S.user.role != "student" || !S.user.uid) return;
  try {
    const [ch, sl] = await Promise.all([
      SB.q("/rest/v1/chats?select=id&order=created_at.desc&limit=1"),
      SB.q("/rest/v1/chat_slots?select=id,chat_id,starts_at,started_at&status=eq.confirmed&order=starts_at.asc"),
    ]);
    const el = $("#nextc");
    if (!el || !ch.length) return;
    const now = Date.now(),
      end = (x) => (x.started_at ? +new Date(x.started_at) : +new Date(x.starts_at)) + 1800000,
      up = sl.filter((x) => end(x) >= now)[0],
      live = up && now >= +new Date(up.starts_at) - 600000;
    el.innerHTML = `<div class="card"><h2>👨‍🏫 معلمي</h2>${up ? `<div class="slot"><span>${live ? "الحصة مفتوحة الآن" : "حصتك القادمة"}</span><span>${fdt(up.starts_at)}</span></div>` : ""}<button class="btn ${live ? "" : "alt"}" onclick="go('chat/${up ? up.chat_id : ch[0].id}')">${live ? "🎥 ادخل الحصة الآن" : "💬 محادثة المعلم والحصص"}</button></div>`;
  } catch (e) {}
}
