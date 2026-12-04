import { $, LS } from "./util.js";
import { S } from "./state.js";
import { login } from "../features/auth/login.js";
import { loadContent } from "./content.js";
import { bellPoll, notifsView } from "../features/notifications/notifications.js";
import { admin, reqDetail } from "../features/admin/requests.js";
import { tchome } from "../features/teacher/home.js";
import { chatView, chatsView } from "../features/chat/chat.js";
import { home, profile } from "../features/home/home.js";
import { getSurahs } from "./api.js";
import { quranChoose, quranList } from "../features/quran/list.js";
import { mushaf } from "../features/quran/mushaf.js";
import { reader } from "../features/quran/reader.js";
import { tafsirList, tafsirPage } from "../features/tafsir/tafsir.js";
import { lesson, tajList } from "../features/tajweed/tajweed.js";
import { teacher } from "../features/student/student.js";
import { game } from "../features/game/game.js";
import { myCert } from "../features/celebrate/celebrate.js";
import { certView } from "../features/certificate/certificate.js";
import { joinRoute } from "../features/call/call.js";
import { subPage } from "../features/sub/sub.js";

export const go = (r) => {
  location.hash = r;
};

// Visitors (guests) browse everything without an account; only teachers/admins log in.
export const guest = () => S.user && S.user.guest;

function mkGuest() {
  S.user = { name: "بطل", role: "student", guest: true };
}

export async function route() {
  const [r, a, b] = (location.hash.slice(1) || "home").split("/");
  if (!S.user && r != "login") mkGuest();
  const lb = $("#logout");
  lb.style.visibility = S.user ? "visible" : "hidden";
  lb.textContent = guest() ? "👤" : "⎋";
  lb.title = guest() ? "دخول المعلم أو الإدارة" : "خروج";
  if (r == "login") return login();
  if (guest() && ["teacher", "chats", "chat", "notifs", "cert", "join"].includes(r)) {
    if (location.hash.length > 1) LS.s("pend", location.hash.slice(1));
    return login("stu");
  }
  if (guest() && ["admin", "adminreq", "tchome"].includes(r)) {
    if (location.hash.length > 1) LS.s("pend", location.hash.slice(1));
    return login();
  }
  if (!S.R.cl) {
    S.R.cl = 1;
    loadContent().then(() => {});
  }
  if (r != "chat") clearInterval(S.R.pt);
  bellPoll();
  if (S.user.role == "admin" && !["admin", "adminreq", "chats", "chat", "notifs", "cert", "join", "logout"].includes(r)) return admin();
  if (S.user.role == "teacher" && !["tchome", "chats", "chat", "notifs", "cert", "join", "logout"].includes(r)) return tchome();
  if (S.user.role == "supervisor" && !["chats", "chat", "notifs", "join", "logout"].includes(r)) return chatsView();
  if (S.user.role == "student" && r == "tchome") return home();
  await getSurahs().catch(() => {});
  (
    ({
      home,
      quran: () =>
        a == "list" ? quranList() : a == "mushaf" ? mushaf(b ? +b : +LS.g("mpage", 1) || 1) : a ? reader(+a, b ? +b : null) : quranChoose(),
      tafsir: () => (a ? tafsirPage(+a) : tafsirList()),
      tajweed: () => (a ? lesson(a) : tajList()),
      teacher,
      game,
      me: profile,
      sub: subPage,
      admin,
      adminreq: () => reqDetail(a),
      tchome,
      chats: chatsView,
      chat: () => chatView(a),
      notifs: notifsView,
      cert: () => certView(a),
      mycert: () => myCert(a),
      join: () => joinRoute(a),
    })[r] || home
  )();
}

export function nxt(d) {
  const p = LS.g("pend", null);
  LS.s("pend", null);
  return p || d;
}
