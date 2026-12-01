import { view, vitem } from "../../core/ui.js";
import { $, LS, app, esc, strip, svg, toAr } from "../../core/util.js";
import { S } from "../../core/state.js";
import { CT, ayahVids, surahVids } from "../../core/content.js";
import { loadSurah } from "../quran/reader.js";
import { jget } from "../../core/api.js";
import { TAFSIRS } from "../../data/content.js";
import { tj } from "../quran/mushaf.js";

export function tafsirList() {
  view(
    "التفسير واللطائف",
    `<div class="hero small"><div class="bism" style="font-size:24px">التفسير واللطائف</div><p>اقرأ تفسير كل آية وشاهد فيديوهات يوتيوب داخل المنصة</p></div><input id="q" placeholder="ابحث عن سورة..."><div id="ls"></div>`,
    "tafsir",
  );
  const draw = () => {
    const q = strip($("#q").value.trim());
    $("#ls").innerHTML = S.surahs
      .filter((x) => !q || strip(x.name).includes(q))
      .map((x) => {
        const c = surahVids(x.number).length + CT().ayah.filter((v) => v.s == x.number).length;
        return `<div class="surah" onclick="go('tafsir/${x.number}')"><div class="n">${toAr(x.number)}</div><div class="nm" style="flex:1">${x.name}</div>${c ? `<span class="vb">${svg("video", 16)} ${toAr(c)}</span>` : ""}</div>`;
      })
      .join("");
  };
  $("#q").oninput = draw;
  draw();
}

export async function tafsirPage(n) {
  const si = S.surahs.find((x) => x.number == n);
  view("تفسير " + si.name.replace(/^سُورَةُ\s*/, ""), "جاري التحميل...", "tafsir");
  const id = LS.g("tf", "ar.muyassar");
  const [t, tf] = await Promise.all([loadSurah(n), jget(`surah/${n}/${id}`)]);
  const sv = surahVids(n);
  app.innerHTML =
    `<div class="card"><h2>فيديوهات السورة (تفسير ولطائف)</h2>${sv.length ? sv.map(vitem).join("") + '<div id="vp"></div>' : "<small>لا توجد فيديوهات لهذه السورة بعد.</small>"}</div>
 <select id="tf">${TAFSIRS.map((x) => `<option value="${x[0]}" ${x[0] == id ? "selected" : ""}>${x[1]}</option>`).join("")}</select>` +
    t.ayahs
      .map((x, i) => {
        const av = ayahVids(n, x.numberInSurah);
        return `<div class="ayah"><div class="t sm">${tj(x.text, false)} ﴿${toAr(x.numberInSurah)}﴾</div><div class="tafsir">${esc(tf.ayahs[i].text)}</div><div class="row" style="margin-top:8px">${av.length ? `<button class="chip vid has" onclick="playVideo('${av[0].id}','${esc(av[0].t).replace(/'/g, "")}')">${svg("video", 16)} فيديو لهذه الآية <span class="cnt">${toAr(av.length)}</span></button>` : ""}<button class="chip" onclick="go('quran/${n}/${x.numberInSurah}')">اقرأها</button></div></div>`;
      })
      .join("");
  $("#tf").onchange = (e) => {
    LS.s("tf", e.target.value);
    tafsirPage(n);
  };
}
