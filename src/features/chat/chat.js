import { toast, view } from "../../core/ui.js";
import { S } from "../../core/state.js";
import { SB, rpc } from "../../core/api.js";
import { studentExtras } from "../teacher/home.js";
import { $, BLK, PASTMSG, SNOTE, dayLbl, esc, fdt, hasContact, hasPast, tm, toAr } from "../../core/util.js";
import { go } from "../../core/router.js";
import { svPanel } from "../admin/users.js";
import { startCall } from "../call/call.js";
import { repCard } from "../reports/reports.js";

export async function chatsView() {
  view("المحادثات", `<div class="card">جاري التحميل...</div>`, S.user.role == "student" ? "home" : null);
  let l = [];
  try {
    l = await SB.q("/rest/v1/chats?select=id,title,created_at&order=created_at.desc");
  } catch (e) {}
  const back =
    S.user.role == "supervisor"
      ? ""
      : S.user.role == "teacher"
        ? `<button class="btn alt" onclick="go('tchome')">رجوع للطلبات</button>`
        : S.user.role == "admin"
          ? `<button class="btn alt" onclick="go('admin')">رجوع للوحة المدير</button>`
          : "";
  const ex = S.user.role == "student" ? await studentExtras() : "";
  view(
    S.user.role == "admin" ? "كل المحادثات" : S.user.role == "supervisor" ? "مجموعات الإشراف" : "محادثاتي",
    back +
      ex +
      (l.length
        ? l
            .map(
              (c) =>
                `<div class="req" onclick="go('chat/${c.id}')"><div class="gl">💬</div><div style="flex:1"><b>${esc(c.title)}</b></div></div>`,
            )
            .join("")
        : `<div class="card">${S.user.role == "supervisor" ? "لم يُعيَّن لك أي محادثة بعد. سيعيّن لك المدير مجموعات للإشراف." : "لا توجد محادثات بعد. عندما يقبل معلم طلبك ستظهر هنا."}</div>`),
    S.user.role == "student" ? "home" : null,
  );
  if (S.user.role == "admin") $("#tabs").innerHTML = "";
}

export const EMO = ["👍", "❤️", "😂", "😮", "😢", "🙏"],
  EGRID = [
    "😀",
    "😁",
    "😂",
    "🤣",
    "😊",
    "😍",
    "🥰",
    "😘",
    "😎",
    "🤩",
    "🤔",
    "😅",
    "😇",
    "🙂",
    "😉",
    "😢",
    "😭",
    "😮",
    "😴",
    "🤗",
    "👍",
    "👏",
    "🙏",
    "💪",
    "❤️",
    "🌙",
    "⭐",
    "🌟",
    "📖",
    "🕌",
    "🤲",
    "✅",
    "🎉",
    "🎓",
    "🏆",
    "🌹",
    "☀️",
    "🔥",
    "💯",
    "😋",
  ];

export async function chatView(id) {
  S.CH = { id, sig: "", slots: "", myRead: 0 };
  const c = (await SB.q("/rest/v1/chats?select=id,title,student_id,teacher_id&id=eq." + id).catch(() => []))[0];
  if (!c) return go("chats");
  S.CH.title = c.title;
  S.CH.c = c;
  view(
    c.title,
    `<div class="wa"><div id="cbanner"></div><div class="cact"><button type="button" id="ab1">💬 الرسائل</button><button type="button" id="ab2">📅 الحصص</button><button type="button" id="ab3">📝 التقارير</button></div><div id="msgs" class="wmsgs"></div><div id="epk" class="epk" hidden>${EGRID.map((e) => `<button type="button">${e}</button>`).join("")}</div>
 <div class="wcomp"><button class="wi" id="eb" type="button">😊</button><input id="mi" placeholder="اكتب رسالة" autocomplete="off"><button class="wi" id="pn" type="button">📅</button><button class="wsend" id="ms" type="button">➤</button></div>
 <div id="cpanel" class="cpanel" hidden><button class="btn alt" id="cx" type="button">إغلاق ✕</button><div class="card"><small>${SNOTE} التواصل بين المعلم والطالب داخل المنصة فقط (رسائل ومكالمة الفيديو)، ولا تُرسل أرقاماً أو روابط.</small></div><div id="svp"></div><div id="reps"></div><div class="card"><h2>مواعيد الحصص</h2><div id="slots"></div><small>اختر الأوقات التي تناسبك ثم يؤكد المعلم واحداً منها. تُفتح الحصة هنا داخل المنصة (٣٠ دقيقة).</small><div class="row"><input id="sd" type="datetime-local" style="flex:1"><button class="btn alt" id="sa" style="width:auto;padding:10px 14px">اقترح</button></div></div></div></div>`,
    null,
  );
  document.body.classList.add("wachat");
  const hh = $("#hud");
  if (hh) hh.remove();
  $("#tabs").innerHTML = "";
  const send = async () => {
    const v = $("#mi").value.trim();
    if (!v) return;
    if (hasContact(v)) return alert(BLK);
    $("#mi").value = "";
    $("#epk").hidden = true;
    try {
      await SB.q("/rest/v1/chat_msgs", { m: "POST", h: { Prefer: "return=minimal" }, b: { chat_id: id, sender_id: S.user.uid, body: v } });
      pollChat(true);
    } catch (e) {
      alert(/contact_blocked/.test(e.message) ? BLK : e.message);
    }
  };
  $("#ms").onclick = send;
  $("#mi").onkeydown = (e) => {
    if (e.key == "Enter") send();
  };
  $("#eb").onclick = () => {
    const p = $("#epk");
    p.hidden = !p.hidden;
  };
  $("#epk").onclick = (e) => {
    if (e.target.tagName == "BUTTON") {
      $("#mi").value += e.target.textContent;
      $("#mi").focus();
    }
  };
  $("#pn").onclick = () => {
    $("#cpanel").hidden = false;
  };
  $("#ab1").onclick = () => {
    $("#cpanel").hidden = true;
  };
  $("#ab2").onclick = () => {
    $("#cpanel").hidden = false;
    const e = $("#slots");
    if (e) e.scrollIntoView({ block: "center" });
  };
  $("#ab3").onclick = () => {
    $("#cpanel").hidden = false;
    const e = $("#reps");
    if (e) e.scrollIntoView({ block: "start" });
  };
  $("#cx").onclick = () => {
    $("#cpanel").hidden = true;
  };
  $("#sa").onclick = async () => {
    const v = $("#sd").value;
    if (!v) return alert("اختر التاريخ والوقت");
    if (hasPast([v])) return alert(PASTMSG);
    try {
      await SB.q("/rest/v1/chat_slots", {
        m: "POST",
        h: { Prefer: "return=minimal" },
        b: { chat_id: id, starts_at: new Date(v).toISOString(), created_by: S.user.uid, status: "proposed" },
      });
      $("#sd").value = "";
      S.CH.slots = "";
      pollChat(true);
    } catch (e) {
      alert(/past_time/.test(e.message) ? PASTMSG : e.message);
    }
  };
  const ms = $("#msgs");
  let lp;
  ms.addEventListener(
    "touchstart",
    (e) => {
      const b = e.target.closest(".wb");
      if (!b) return;
      lp = setTimeout(() => pickEmo(b), 450);
    },
    { passive: true },
  );
  ["touchend", "touchmove", "touchcancel"].forEach((ev) => ms.addEventListener(ev, () => clearTimeout(lp), { passive: true }));
  ms.addEventListener("contextmenu", (e) => {
    const b = e.target.closest(".wb");
    if (b) {
      e.preventDefault();
      pickEmo(b);
    }
  });
  ms.addEventListener("dblclick", (e) => {
    const b = e.target.closest(".wb");
    if (b) pickEmo(b);
  });
  if (S.user.role == "supervisor") {
    const cp = document.querySelector(".wcomp");
    if (cp) cp.hidden = true;
  }
  if (S.user.role == "admin") svPanel();
  await pollChat(true);
  if (S.R.autoJoin) {
    const a = S.R.autoJoin;
    S.R.autoJoin = null;
    const nw = Date.now();
    if (nw >= a.t - 600000 && nw <= a.t + 1800000) startCall(a.sid, a.t);
    else toast("الحصة تفتح قبل موعدها بعشر دقائق");
  }
  clearInterval(S.R.pt);
  S.R.pt = setInterval(() => {
    if (!location.hash.startsWith("#chat/")) {
      clearInterval(S.R.pt);
      return;
    }
    pollChat();
  }, 4000);
}

export function pickEmo(b) {
  const o = document.getElementById("emop");
  if (o) o.remove();
  const r = b.getBoundingClientRect(),
    d = document.createElement("div");
  d.id = "emop";
  d.className = "emop";
  d.innerHTML = EMO.map((e) => `<button type="button">${e}</button>`).join("");
  d.style.top = Math.max(80, r.top - 52) + "px";
  d.style.left = Math.min(Math.max(8, r.left), window.innerWidth - 260) + "px";
  document.body.append(d);
  d.onclick = async (e) => {
    if (e.target.tagName != "BUTTON") return;
    const em = e.target.textContent;
    d.remove();
    try {
      await rpc("react", { mid: +b.dataset.id, e: em });
      S.CH.sig = "";
      pollChat(true);
    } catch (x) {
      alert(x.message);
    }
  };
  setTimeout(
    () =>
      document.addEventListener("click", function f(ev) {
        if (!d.contains(ev.target)) {
          d.remove();
          document.removeEventListener("click", f);
        }
      }),
    50,
  );
}

export function renderMsgs(m, rd, anyRead) {
  const c = S.CH.c;
  let h = "",
    last = "";
  m.forEach((x) => {
    const dl = dayLbl(x.created_at);
    if (dl != last) {
      h += `<div class="wday"><span>${dl}</span></div>`;
      last = dl;
    }
    const me = x.sender_id == S.user.uid,
      g = {};
    (x.msg_reactions || []).forEach((r) => (g[r.emoji] = (g[r.emoji] || 0) + 1));
    const chips = Object.keys(g).length
      ? `<div class="wr">${Object.keys(g)
          .map((e) => `<span>${e}${g[e] > 1 ? " " + toAr(g[e]) : ""}</span>`)
          .join("")}</div>`
      : "";
    const tk = me ? `<i class="tk ${rd >= x.id ? "rd" : ""}">${anyRead ? "✓✓" : "✓"}</i>` : "";
    const who =
      S.user.role == "admin" && !me
        ? `<b class="ws">${x.sender_id == c.student_id ? "الطالب" : x.sender_id == c.teacher_id ? "المعلم" : "المدير"}</b>`
        : "";
    h += `<div class="wb ${me ? "out" : "in"}" data-id="${x.id}">${who}<div class="wt">${esc(x.body)}</div><span class="wm">${tm(x.created_at)}${tk}</span>${chips}</div>`;
  });
  return h || `<div class="wday"><span>ابدأ المحادثة بالسلام 🌙</span></div>`;
}

export async function pollChat(force) {
  const id = S.CH.id;
  if (!id || !$("#msgs")) return;
  if (document.hidden && !force) return;
  try {
    let [m, rr] = await Promise.all([
      SB.q(`/rest/v1/chat_msgs?select=id,sender_id,body,created_at,msg_reactions(user_id,emoji)&chat_id=eq.${id}&order=id.desc&limit=200`),
      SB.q(`/rest/v1/chat_reads?select=user_id,last_id&chat_id=eq.${id}`),
    ]);
    m = m.reverse();
    const oth = rr.filter((x) => x.user_id != S.user.uid),
      rd = oth.reduce((a, x) => Math.max(a, x.last_id), 0),
      anyRead = oth.length > 0;
    const sig = JSON.stringify([m.map((x) => [x.id, (x.msg_reactions || []).map((r) => r.emoji).join("")]), rd, anyRead]);
    if (sig != S.CH.sig) {
      S.CH.sig = sig;
      const el = $("#msgs"),
        near = el.scrollHeight - el.scrollTop - el.clientHeight < 120 || !el.dataset.d;
      el.innerHTML = renderMsgs(m, rd, anyRead);
      el.dataset.d = 1;
      if (near) el.scrollTop = el.scrollHeight;
    }
    if ((S.user.role == "student" || S.user.role == "teacher") && m.length) {
      const mx = m.filter((x) => x.sender_id != S.user.uid).reduce((a, x) => Math.max(a, x.id), 0);
      if (mx > S.CH.myRead) {
        S.CH.myRead = mx;
        rpc("mark_read", { cid: id, last: mx }).catch(() => {});
      }
    }
    S.CH.n = (S.CH.n || 0) + 1;
    if (!force && S.CH.n % 3 != 1) return;
    const s = await SB.q(
      `/rest/v1/chat_slots?select=id,starts_at,status,created_by,started_at,closed_at&chat_id=eq.${id}&order=starts_at.asc`,
    );
    const rp = await SB.q(`/rest/v1/session_reports?select=*&chat_id=eq.${id}&order=created_at.desc`);
    const rset = new Set(rp.map((x) => x.slot_id));
    const now = Date.now(),
      can = S.user.role == "teacher" || S.user.role == "admin",
      sig2 = JSON.stringify(s) + JSON.stringify(rp.map((x) => [x.id, x.edited_at])) + Math.floor(now / 30000);
    if (sig2 != S.CH.slots) {
      S.CH.slots = sig2;
      $("#reps").innerHTML = rp.length
        ? `<div class="card"><h2>تقارير الحصص</h2>` + rp.map((r) => repCard(r, r.teacher_id == S.user.uid)).join("") + `</div>`
        : "";
      $("#slots").innerHTML = s.length
        ? s
            .map((x) => {
              const t = new Date(x.starts_at).getTime(),
                et = x.started_at ? new Date(x.started_at).getTime() + 1800000 : t + 1800000,
                live = x.status == "confirmed" && now >= t - 600000 && now <= et,
                over = now > et,
                left = Math.max(0, Math.ceil((et - now) / 60000));
              return `<div class="slot ${x.status}"><span>${fdt(x.starts_at)}</span><span>${x.status == "confirmed" ? (over ? "انتهت" : x.closed_at ? "🔒 أُغلقت (متبقي " + toAr(left) + " د)" : "مؤكد ✓") : "مقترح"}</span>${live ? `<button class="btn gold" style="width:auto;padding:6px 12px" onclick="startCall('${x.id}',${t})">${S.user.role == "student" || S.user.role == "teacher" ? (x.closed_at ? "إعادة فتح الحصة" : "ادخل الحصة") : "ادخل بصمت"}</button>` : ""}${x.status == "confirmed" && (S.user.role == "student" || S.user.role == "admin") ? `<button class="btn alt" style="width:auto;padding:6px 12px" onclick="copyJoin('${x.id}')">نسخ رابط الحصة</button>` : ""}${S.user.role == "teacher" && x.status == "confirmed" && t < now && !rset.has(x.id) ? `<button class="btn" style="width:auto;padding:6px 12px;background:#c62828" onclick="reportForm('${x.id}','${S.CH.id}')">اكتب التقرير (مطلوب)</button>` : ""}${can && x.status == "proposed" ? `<button class="btn" style="width:auto;padding:6px 12px" onclick="confSlot('${x.id}')">تأكيد</button>` : ""}${x.status == "proposed" && x.created_by == S.user.uid ? `<button class="btn alt" style="width:auto;padding:6px 12px" onclick="delSlot('${x.id}')">حذف</button>` : ""}</div>`;
            })
            .join("")
        : `<small>لا توجد مواعيد بعد.</small>`;
      const etf = (x) => (x.started_at ? new Date(x.started_at).getTime() + 1800000 : new Date(x.starts_at).getTime() + 1800000),
        lv = s.find((x) => x.status == "confirmed" && now >= new Date(x.starts_at).getTime() - 600000 && now <= etf(x)),
        ms =
          S.user.role == "teacher"
            ? s.filter((x) => x.status == "confirmed" && new Date(x.starts_at).getTime() < now && !rset.has(x.id))
            : [];
      $("#cbanner").innerHTML =
        (lv
          ? `<button class="cbn" onclick="startCall('${lv.id}',${new Date(lv.starts_at).getTime()})">${S.user.role == "student" || S.user.role == "teacher" ? (lv.closed_at ? "🔒 أُغلقت الحصة، الوقت مستمر (متبقي " + toAr(Math.max(0, Math.ceil((etf(lv) - now) / 60000))) + " د). اضغط لإعادة الفتح" : "🎥 الحصة مفتوحة الآن، اضغط للدخول") : "🎥 الحصة مفتوحة، ادخل بصمت (لا يراك أحد)"}</button>`
          : "") +
        (ms.length ? `<button class="cbn red" onclick="reportForm('${ms[0].id}','${S.CH.id}')">📝 مطلوب منك تقرير الحصة</button>` : "");
    }
  } catch (e) {}
}

export async function confSlot(id) {
  try {
    await SB.q("/rest/v1/chat_slots?id=eq." + id, { m: "PATCH", h: { Prefer: "return=minimal" }, b: { status: "confirmed" } });
    S.CH.slots = "";
    pollChat(true);
  } catch (e) {
    alert(
      /past_time/.test(e.message)
        ? "هذا الوقت مضى ولا يمكن تأكيده. اقترح وقتاً جديداً."
        : /busy/.test(e.message)
          ? "عند هذا المعلم حصة أخرى في نفس الوقت، اختر وقتاً آخر"
          : e.message,
    );
  }
}

export async function delSlot(id) {
  try {
    await SB.q("/rest/v1/chat_slots?id=eq." + id, { m: "DELETE" });
    S.CH.slots = "";
    pollChat(true);
  } catch (e) {
    alert(e.message);
  }
}
