import { SB } from "../../core/api.js";
import { GOAL, P, doneCount, level, lvTitle } from "../../core/progress.js";
import { S } from "../../core/state.js";
import { esc, toAr } from "../../core/util.js";

const GS = { "ممتاز": 4, "جيد جداً": 3, "جيد": 2, "يحتاج مراجعة": 1 };
const GC = { 4: "#2e7d32", 3: "#66a832", 2: "#f0a500", 1: "#d84315" };
const fd = (d) => new Date(d).toLocaleDateString("ar", { day: "numeric", month: "short" });
const ring = (pct, big, small, col) =>
  `<div class="dring"><svg viewBox="0 0 36 36" width="92" height="92"><circle cx="18" cy="18" r="15.9" fill="none" stroke="#e8efe9" stroke-width="3.4"/><circle cx="18" cy="18" r="15.9" fill="none" stroke="${col}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${Math.max(0, Math.min(100, pct))} 100" transform="rotate(-90 18 18)"/></svg><div class="dr"><b>${big}</b><small>${small}</small></div></div>`;
const tile = (n, t, c, ic) => `<div class="dtile" style="border-top:4px solid ${c}"><div style="font-size:22px">${ic}</div><b style="color:${c}">${toAr(n)}</b><small>${t}</small></div>`;

// Visual dashboard for the student, and for the parent who logs in with the student's account.
export async function dashboard(el) {
  if (!el) return;
  const p = P(),
    lv = level(p.pts);
  if (!(S.user && S.user.uid)) {
    el.innerHTML = `<div class="card"><h2>📊 لوحة التقدّم</h2><p>سجّل الدخول لترى حصصك وتقارير معلمك وتطوّرك. يستطيع ولي الأمر الدخول بحساب الطالب لمتابعتها.</p><button class="btn" onclick="go('login')">تسجيل الدخول</button></div>`;
    return;
  }
  el.innerHTML = `<div class="card">جارٍ تحميل لوحة التقدّم…</div>`;
  let sl = [],
    rp = [];
  try {
    [sl, rp] = await Promise.all([
      SB.q("/rest/v1/chat_slots?select=id,starts_at,started_at,closed_at,status&order=starts_at.asc"),
      SB.q("/rest/v1/session_reports?select=*&order=created_at.asc"),
    ]);
  } catch (e) {}
  const now = Date.now(),
    conf = sl.filter((x) => x.status == "confirmed"),
    rids = new Set(rp.map((r) => r.slot_id)),
    past = conf.filter((x) => +new Date(x.starts_at) + 1800000 < now),
    att = past.filter((x) => x.started_at || rids.has(x.id)),
    miss = past.filter((x) => !(x.started_at || rids.has(x.id))),
    up = conf.filter((x) => +new Date(x.starts_at) + 1800000 >= now),
    // Assumption: the schema has no make-up flag, so an upcoming session counts as make-up while missed sessions exist.
    mk = Math.min(up.length, miss.length),
    total = att.length + miss.length,
    attPct = total ? Math.round((att.length / total) * 100) : 0,
    last = rp[rp.length - 1],
    sc = rp.map((r) => GS[r.grades] || 0).filter(Boolean),
    avg = sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : 0,
    todayN = p.day && p.day.d == new Date().toDateString() ? p.day.n : 0;
  const strong = [],
    weak = [];
  rp.forEach((r) => {
    const g = GS[r.grades];
    if (g >= 3 && r.new_memo) strong.push(r.new_memo + " (" + r.grades + ")");
    if (g == 1 && r.new_memo) weak.push("مراجعة: " + r.new_memo);
    if (g == 1 && r.review) weak.push(r.review);
  });
  const surs = (S.surahs || []).filter((s) => (p.done[s.number] || []).length).sort((a, b) => p.done[b.number].length / b.numberOfAyahs - p.done[a.number].length / a.numberOfAyahs);
  surs.slice(0, 2).forEach((s) => strong.push("قراءة " + s.name.replace(/^سُورَةُ\s*/, "") + " " + toAr(Math.round((p.done[s.number].length / s.numberOfAyahs) * 100)) + "٪"));
  // development: last 8 reports as bars
  const bars = rp.slice(-8).map((r) => {
    const g = GS[r.grades] || 1;
    return `<div class="dbar"><i style="height:${g * 25}%;background:${GC[g]}"></i><small>${fd(r.created_at)}</small></div>`;
  });
  const hist = p.hist || {},
    days = Object.keys(hist).sort().slice(-7);
  const trend = sc.length > 1 ? (sc[sc.length - 1] > sc[0] ? "📈 مستواك في تحسّن مستمر" : sc[sc.length - 1] < sc[0] ? "📉 يحتاج متابعة أكثر" : "➡️ مستوى ثابت") : "";
  el.innerHTML = `<h2 class="sec">📊 لوحة التقدّم</h2>
<div class="card dash"><div class="drow">${ring(((p.pts % 50) / 50) * 100, "م" + toAr(lv), lvTitle(lv), "#0b6b4f")}${ring(attPct, toAr(attPct) + "٪", "الحضور", attPct >= 80 ? "#2e7d32" : attPct >= 50 ? "#f0a500" : "#d84315")}${ring((Math.min(todayN, GOAL) / GOAL) * 100, toAr(todayN) + "/" + toAr(GOAL), "هدف اليوم", "#c9a227")}</div>
<small>${toAr(p.pts)} نقطة · ${toAr(doneCount(p))} آية · ${toAr(p.letters.length)} حرف · ${toAr(p.streak.c || 0)} يوم متتالٍ</small></div>
<div class="dgrid">${tile(up.length, "حصص قادمة", "#1565c0", "📅")}${tile(att.length, "حصص حضرتها", "#2e7d32", "✅")}${tile(miss.length, "حصص فائتة", "#d84315", "⚠️")}${tile(mk, "حصص تعويضية", "#6a1b9a", "🔁")}</div>
${up[0] ? `<div class="card"><b>الحصة القادمة:</b> ${new Date(up[0].starts_at).toLocaleString("ar", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}</div>` : ""}
<div class="card"><h2>📝 تقرير اليوم</h2>${last ? `<div class="slot"><span>${fd(last.created_at)}</span><span style="color:${GC[GS[last.grades] || 1]}"><b>${esc(last.grades)}</b></span></div><p>${esc(last.motivation || "")}</p><small>حفظ جديد: ${esc(last.new_memo || "-")}${last.review ? " · مراجعة: " + esc(last.review) : ""}${last.next_surah ? " · القادم: " + esc(last.next_surah) : ""}</small>` : "<small>لا يوجد تقرير بعد. يظهر هنا بعد أول حصة.</small>"}</div>
<div class="dgrid2"><div class="card"><h2>💪 نقاط القوة</h2>${strong.slice(-4).map((x) => `<div class="dchip g">${esc(x)}</div>`).join("") || "<small>تظهر بعد التقارير والقراءة.</small>"}</div><div class="card"><h2>🎯 تحتاج تحسين</h2>${weak.slice(-4).map((x) => `<div class="dchip r">${esc(x)}</div>`).join("") || "<small>لا نقاط ضعف مسجّلة. ما شاء الله.</small>"}</div></div>
<div class="card"><h2>📈 التطوّر عبر الوقت</h2>${bars.length ? `<div class="dbars">${bars.join("")}</div><small>تقييم آخر ${toAr(bars.length)} حصص (الأعلى أفضل)${avg ? " · المتوسط " + toAr(avg.toFixed(1)) + " من ٤" : ""} ${trend}</small>` : "<small>يظهر الرسم بعد تقارير الحصص.</small>"}${days.length ? `<div class="dbars sm">${days.map((d) => `<div class="dbar"><i style="height:${Math.min(100, hist[d] * 10)}%;background:#0b6b4f"></i><small>${fd(d)}</small></div>`).join("")}</div><small>الآيات المقروءة يومياً</small>` : ""}</div>`;
}
