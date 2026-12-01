import { P } from "../../core/progress.js";
import { view } from "../../core/ui.js";
import { $, esc, strip, svg, toAr } from "../../core/util.js";
import { S } from "../../core/state.js";
import { go } from "../../core/router.js";
import { jget } from "../../core/api.js";

export async function quranList() {
  const p = P();
  view(
    "القرآن الكريم",
    `<div class="card"><h2>ابحث عن آية</h2><div class="row"><input id="aq" placeholder="اكتب كلمات من الآية، أو رقم مثل ٢:٢٥٥" style="flex:1"><button class="btn" id="ab" style="width:auto;padding:13px 18px">${svg("search", 20)}</button></div><div id="ar"></div></div>
 <input id="q" placeholder="ابحث عن سورة..."><div id="ls"></div>`,
    "quran",
  );
  const s = S.surahs || [];
  const draw = () => {
    const q = strip($("#q").value.trim());
    $("#ls").innerHTML = s
      .filter((x) => !q || strip(x.name).includes(q) || x.englishName.toLowerCase().includes(q.toLowerCase()) || String(x.number) == q)
      .map((x) => {
        const d = (p.done[x.number] || []).length,
          pc = Math.round((d / x.numberOfAyahs) * 100);
        return `<div class="surah" onclick="go('quran/${x.number}')"><div class="n">${toAr(x.number)}</div><div style="flex:1"><div class="nm">${x.name}</div><div class="bar sm"><i style="width:${pc}%"></i></div></div><small>${d ? toAr(d) + "/" : ""}${toAr(x.numberOfAyahs)} آية</small></div>`;
      })
      .join("");
  };
  $("#q").oninput = draw;
  draw();
  const doSearch = async () => {
    const raw = $("#aq")
      .value.trim()
      .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
    const box = $("#ar");
    if (!raw) return;
    const m = raw.match(/^(\d{1,3})\s*[:\/\s]\s*(\d{1,3})$/);
    if (m) {
      const si = s.find((x) => x.number == +m[1]);
      if (si && +m[2] >= 1 && +m[2] <= si.numberOfAyahs) return go(`quran/${m[1]}/${m[2]}`);
      box.innerHTML = "<small>رقم غير صحيح</small>";
      return;
    }
    box.innerHTML = "<small>جاري البحث...</small>";
    try {
      const r = await jget("search/" + encodeURIComponent(strip(raw)) + "/all/quran-simple-clean");
      if (!r || !r.matches) return (box.innerHTML = "<small>لا توجد نتائج</small>");
      box.innerHTML =
        `<small>${toAr(r.count)} نتيجة</small>` +
        r.matches
          .slice(0, 25)
          .map(
            (x) =>
              `<div class="hit" onclick="go('quran/${x.surah.number}/${x.numberInSurah}')"><b>${x.surah.name.replace(/^سُورَةُ\s*/, "")} · ${toAr(x.numberInSurah)}</b><div>${esc(x.text.replace(/^\uFEFF/, "")).slice(0, 140)}</div></div>`,
          )
          .join("");
    } catch (e) {
      box.innerHTML = "<small>تعذر البحث الآن</small>";
    }
  };
  $("#ab").onclick = doSearch;
  $("#aq").onkeydown = (e) => {
    if (e.key == "Enter") doSearch();
  };
}

export function quranChoose() {
  view(
    "القرآن الكريم",
    `<div class="card center"><h2>إزاي تحب تقرأ؟</h2><small>اختر نوع المصحف</small></div>
 <div class="mode" onclick="go('quran/mushaf')"><i>${svg("play", 34, "currentColor")}</i><div><b>مصحف سماعي</b><small>صفحة المصحف كاملة، تسمعها أو تقرأها على طول</small></div></div>
 <div class="mode" onclick="go('quran/list')"><i>${svg("star", 34, "currentColor")}</i><div><b>مصحف تعليمي</b><small>آية آية مع التجويد والفيديوهات والنقاط</small></div></div>`,
    "quran",
  );
}
