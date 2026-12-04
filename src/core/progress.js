import { S } from "./state.js";
import { LS, toAr } from "./util.js";
import { SB } from "./api.js";
import { toast } from "./ui.js";
import { BADGES, PRAISE } from "../data/content.js";

export const PK = () => "prog_" + (S.user ? S.user.uid || S.user.name : "x");

export const P = () => LS.g(PK(), { pts: 0, last: null, done: {}, letters: [], vids: [], badges: [], streak: { d: "", c: 0 }, teacher: 0 });

export const saveP = (p) => {
  LS.s(PK(), p);
  if (S.user && S.user.uid) {
    clearTimeout(S.pushT);
    S.pushT = setTimeout(pushProg, 1500);
  }
};

export async function pushProg() {
  if (!(S.user && S.user.uid)) return;
  try {
    await SB.q("/rest/v1/progress?on_conflict=user_id", {
      m: "POST",
      h: { Prefer: "resolution=merge-duplicates,return=minimal" },
      b: { user_id: S.user.uid, data: LS.g(PK(), {}), updated_at: new Date().toISOString() },
    });
  } catch (e) {
    console.warn("sync", e.message);
  }
}

export async function pullProg() {
  try {
    const r = await SB.q("/rest/v1/progress?select=data&user_id=eq." + S.user.uid);
    const sv = r && r[0] && r[0].data;
    const lo = LS.g(PK(), null);
    if (sv && sv.pts != null && (!lo || sv.pts >= lo.pts)) LS.s(PK(), { ...P0(), ...sv });
    else if (lo) pushProg();
  } catch (e) {
    console.warn("pull", e.message);
  }
}

export const P0 = () => ({ pts: 0, last: null, done: {}, letters: [], vids: [], badges: [], streak: { d: "", c: 0 }, teacher: 0 });

export const level = (p) => Math.floor(p / 50) + 1;

export const LVT = ["نجم صغير", "قارئ مجتهد", "حافظ ناشئ", "محب القرآن", "قارئ ماهر", "نور القرآن"],
  lvTitle = (l) => LVT[Math.min(l - 1, LVT.length - 1)];

export const GOAL = 3,
  today = () => new Date().toDateString();

export function dayOf(p) {
  if (!p.day || p.day.d != today()) p.day = { d: today(), n: 0, got: 0 };
  return p.day;
}

export function bumpDay(p) {
  const d = dayOf(p);
  d.n++;
  p.hist = p.hist || {};
  p.hist[new Date().toISOString().slice(0, 10)] = d.n;
  if (d.n == GOAL) {
    p.pts += 5;
    p.goals = (p.goals || 0) + 1;
    setTimeout(() => {
      toast("حققت هدف اليوم! +٥ نقاط", true);
    }, 1200);
  }
}

export const doneCount = (p) => Object.values(p.done).reduce((a, b) => a + b.length, 0);

export function addPts(n) {
  const p = P();
  p.pts += n;
  saveP(p);
  checkBadges();
}

export function touchStreak(p) {
  const t = new Date().toDateString();
  if (p.streak.d != t) {
    const y = new Date(Date.now() - 864e5).toDateString();
    p.streak.c = p.streak.d == y ? p.streak.c + 1 : 1;
    p.streak.d = t;
  }
}

export function checkBadges() {
  const p = P();
  touchStreak(p);
  const lv = level(p.pts);
  if ((p.lv || 1) < lv) {
    p.lv = lv;
    saveP(p);
    setTimeout(() => toast("ارتفع مستواك! المستوى " + toAr(lv) + ": " + lvTitle(lv), true), 700);
  } else if (!p.lv) {
    p.lv = lv;
  }
  const has = (b) => p.badges.includes(b),
    n = doneCount(p),
    got = [];
  const t = {
    first: n >= 1,
    ten: n >= 10,
    fifty: n >= 50,
    surah: !!(S.surahs && S.surahs.some((s) => (p.done[s.number] || []).length >= s.numberOfAyahs)),
    streak3: p.streak.c >= 3,
    letters5: p.letters.length >= 5,
    letters28: p.letters.length >= 28,
    vids3: p.vids.length >= 3,
    pts100: p.pts >= 100,
    teacher: p.teacher > 0,
    quiz1: !!(p.quiz && p.quiz.played >= 1),
    quizp: !!(p.quiz && p.quiz.perfect >= 1),
    goal3: (p.goals || 0) >= 3,
  };
  for (const k in t)
    if (t[k] && !has(k)) {
      p.badges.push(k);
      got.push(k);
    }
  saveP(p);
  got.forEach((k) => {
    const b = BADGES.find((x) => x[0] == k);
    toast("شارة جديدة: " + b[1], true);
  });
}

export const praise = () => toast(PRAISE[Math.floor(Math.random() * PRAISE.length)].replace("{n}", S.user.name));

export function markAyah(s, a, pts) {
  const p = P();
  p.done[s] = p.done[s] || [];
  if (!p.done[s].includes(a)) {
    p.done[s].push(a);
    bumpDay(p);
    p.pts += pts;
    saveP(p);
    const si = S.surahs && S.surahs.find((x) => x.number == s);
    if (si && p.done[s].length >= si.numberOfAyahs) {
      addPts(20);
      toast("ما شاء الله! ختمت سورة " + si.name.replace(/^سُورَةُ\s*/, ""), true);
    } else {
      if (p.pts % 5 == 0 || pts > 1) praise();
    }
    checkBadges();
    return true;
  }
  return false;
}

export function setLast(s, a) {
  const p = P();
  p.last = { s, a };
  saveP(p);
}
