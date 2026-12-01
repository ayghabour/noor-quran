import { view } from "../../core/ui.js";
import { $, esc } from "../../core/util.js";
import { SB } from "../../core/api.js";
import { go } from "../../core/router.js";

export async function drawCert(c) {
  try {
    await document.fonts.load("700 56px Amiri");
    await document.fonts.load("40px Tajawal");
  } catch (e) {}
  const cv = document.createElement("canvas");
  cv.width = 1200;
  cv.height = 850;
  const g = cv.getContext("2d");
  g.direction = "rtl";
  g.textAlign = "center";
  const gr = g.createLinearGradient(0, 0, 0, 850);
  gr.addColorStop(0, "#fffdf3");
  gr.addColorStop(1, "#f6ecc9");
  g.fillStyle = gr;
  g.fillRect(0, 0, 1200, 850);
  g.strokeStyle = "#c9a227";
  g.lineWidth = 14;
  g.strokeRect(28, 28, 1144, 794);
  g.strokeStyle = "#0b6b4f";
  g.lineWidth = 3;
  g.strokeRect(52, 52, 1096, 746);
  g.fillStyle = "#c9a227";
  g.font = "46px Amiri";
  [
    [90, 110],
    [1110, 110],
    [90, 770],
    [1110, 770],
  ].forEach((p) => g.fillText("✦", p[0], p[1]));
  g.fillStyle = "#0b6b4f";
  g.font = "28px Amiri";
  g.fillText("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", 600, 110);
  g.fillStyle = "#063d2e";
  g.font = "700 50px Amiri";
  g.fillText(c.academy || "منصة نور القرآن", 600, 185);
  g.fillStyle = "#b8860b";
  g.font = "700 92px Amiri";
  g.fillText("شهادة تقدير", 600, 300);
  const f = c.student_gender == "أنثى";
  g.fillStyle = "#333";
  g.font = "500 36px Tajawal";
  g.fillText((c.by || "يشهد المعلم " + c.teacher_name) + " ويتشرف بتكريم " + (f ? "الطالبة" : "الطالب"), 600, 375);
  g.fillStyle = "#0b6b4f";
  g.font = "700 84px Amiri";
  g.fillText(c.student_name, 600, 475);
  g.fillStyle = "#333";
  g.font = "500 36px Tajawal";
  g.fillText((f ? "لتميّزها وإتمامها " : "لتميّزه وإتمامه ") + (c.verb || "حفظ سورة"), 600, 545);
  g.fillStyle = "#b8860b";
  g.font = "700 76px Amiri";
  g.fillText(c.surah, 600, 630);
  g.fillStyle = "#0b6b4f";
  g.font = "500 32px Tajawal";
  g.fillText(
    f ? "بارك الله فيكِ وجعلكِ من أهل القرآن، واصلي بنفس الهمة يا بطلة!" : "بارك الله فيك وجعلك من أهل القرآن، واصل بنفس الهمة يا بطل!",
    600,
    700,
  );
  g.fillStyle = "#555";
  g.font = "26px Tajawal";
  g.textAlign = "left";
  g.fillText(new Date(c.created_at).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" }), 110, 760);
  g.textAlign = "right";
  g.fillText(c.footer || "المعلم: " + c.teacher_name, 1090, 760);
  return cv.toDataURL("image/png");
}

export async function certView(id) {
  view("شهادة التقدير", `<div class="card">جاري التحضير...</div>`, null);
  $("#tabs").innerHTML = "";
  let c;
  try {
    c = (await SB.q("/rest/v1/certificates?select=*&id=eq." + id))[0];
  } catch (e) {}
  if (!c) return go("chats");
  showCert(c);
}

export async function showCert(c) {
  const u = await drawCert(c);
  view(
    "شهادة التقدير",
    `<img src="${u}" style="width:100%;border-radius:12px;box-shadow:0 6px 24px #0003"><a class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:10px" download="شهادة-${esc(c.student_name)}-${esc(c.surah)}.png" href="${u}">حفظ الشهادة كصورة</a>`,
    null,
  );
  $("#tabs").innerHTML = "";
}
