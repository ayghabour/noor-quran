import * as m0 from "./core/util.js";
import * as m1 from "./core/api.js";
import * as m2 from "./core/router.js";
import * as m3 from "./core/progress.js";
import * as m4 from "./core/content.js";
import * as m5 from "./core/ui.js";
import * as m6 from "./features/auth/login.js";
import * as m7 from "./features/home/home.js";
import * as m8 from "./features/quran/list.js";
import * as m9 from "./features/quran/mushaf.js";
import * as m10 from "./features/quran/reader.js";
import * as m11 from "./features/tafsir/tafsir.js";
import * as m12 from "./features/tajweed/tajweed.js";
import * as m13 from "./features/student/student.js";
import * as m14 from "./features/game/game.js";
import * as m15 from "./features/admin/requests.js";
import * as m16 from "./features/admin/content.js";
import * as m17 from "./features/teacher/home.js";
import * as m18 from "./features/reports/reports.js";
import * as m98 from "./features/celebrate/celebrate.js";
import * as m99 from "./features/reports/form.js";
import * as m19 from "./features/admin/users.js";
import * as m20 from "./features/chat/chat.js";
import * as m21 from "./features/call/call.js";
import * as m22 from "./features/notifications/notifications.js";
import * as m23 from "./features/certificate/certificate.js";
import * as m24 from "./features/account/account.js";
import * as m28 from "./features/sub/sub.js";
import * as m25 from "./data/content.js";
import * as m26 from "./data/videos.js";
import * as m27 from "./core/state.js";
import { $, LS, nowMin } from "./core/util.js";
import { SB } from "./core/api.js";
import { S } from "./core/state.js";
import { go, route } from "./core/router.js";
import { closeSheet } from "./core/ui.js";
import { bellPoll } from "./features/notifications/notifications.js";

// Inline onclick handlers in generated HTML call these by name.
Object.assign(
  window,
  m0,
  m1,
  m2,
  m3,
  m4,
  m5,
  m6,
  m7,
  m8,
  m9,
  m10,
  m11,
  m98,
  m99,
  m12,
  m13,
  m14,
  m15,
  m16,
  m17,
  m18,
  m19,
  m20,
  m21,
  m22,
  m23,
  m24,
  m28,
  m25,
  m26,
  m27,
);
const S_ = m27.S;
Object.assign(window, { S: S_ });
for (const k of Object.keys(S_))
  Object.defineProperty(window, k, {
    get: () => S_[k],
    set: (v) => {
      S_[k] = v;
    },
    configurable: true,
  });

if (location.search.includes("demo")) localStorage.setItem("user", JSON.stringify({ name: "أحمد", role: "student" }));
$("#back").onclick = () => history.back();
$("#logout").onclick = () => {
  if (S.user && S.user.guest) return go("login");
  SB.signOut();
  S.user = null;
  LS.s("user", null);
  go("home");
  route();
};
window.onhashchange = () => {
  closeSheet();
  route();
};
setInterval(() => {
  if (document.visibilityState == "visible") bellPoll();
}, 15000);
new MutationObserver(() => document.querySelectorAll("input[type=datetime-local]:not([min])").forEach((i) => (i.min = nowMin()))).observe(
  document.body,
  { childList: true, subtree: true },
);
route();
