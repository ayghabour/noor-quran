import { S } from "../../core/state.js";
import { go } from "../../core/router.js";
import { $, esc, fdt, toAr } from "../../core/util.js";
import { SB } from "../../core/api.js";
import { view } from "../../core/ui.js";

export const NI = { msg: "💬", chat: "👨‍🏫", slot: "📅", report: "📝", cert: "🎓", req: "📨", offer: "📨", slots: "📅", teacher: "👤" };

let lastBell = 0;
export async function bellPoll(force) {
  if (!S.user || !S.user.uid) return;
  if (!force && Date.now() - lastBell < 8000 && document.getElementById("bell")) return;
  lastBell = Date.now();
  let b = document.getElementById("bell");
  if (!b) {
    b = document.createElement("button");
    b.id = "bell";
    b.innerHTML = '🔔<b id="bb" hidden></b>';
    b.onclick = () => go("notifs");
    $("#logout").before(b);
  }
  try {
    const n = await SB.q("/rest/v1/notifications?select=id&read=eq.false&limit=100");
    const e = $("#bb");
    e.textContent = n.length > 99 ? "99+" : toAr(n.length);
    e.hidden = !n.length;
  } catch (e) {}
}

export async function notifsView() {
  view("الإشعارات", `<div class="card">جاري التحميل...</div>`, null);
  $("#tabs").innerHTML = "";
  let l = [];
  try {
    l = await SB.q("/rest/v1/notifications?select=*&order=created_at.desc&limit=60");
  } catch (e) {}
  view(
    "الإشعارات",
    `<button class="btn alt" onclick="readAll()">تعليم الكل كمقروء</button>` +
      (l.length
        ? l
            .map(
              (n) =>
                `<div class="req ${n.read ? "" : "unread"}" onclick="openNotif(${n.id},'${esc(n.link || "")}')"><div class="gl">${NI[n.kind] || "🔔"}</div><div style="flex:1"><b>${esc(n.body)}</b><small>${fdt(n.created_at)}</small></div></div>`,
            )
            .join("")
        : `<div class="card">لا توجد إشعارات.</div>`),
    null,
  );
  $("#tabs").innerHTML = "";
  bellPoll(true);
}

export async function openNotif(id, link) {
  try {
    await SB.q("/rest/v1/notifications?id=eq." + id, { m: "PATCH", h: { Prefer: "return=minimal" }, b: { read: true } });
  } catch (e) {}
  bellPoll(true);
  if (link) go(link);
}

export async function readAll() {
  try {
    await SB.q("/rest/v1/notifications?read=eq.false", { m: "PATCH", h: { Prefer: "return=minimal" }, b: { read: true } });
  } catch (e) {}
  notifsView();
}
