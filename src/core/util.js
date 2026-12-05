export const $ = (s) => document.querySelector(s),
  app = $("#app");

export const LS = {
  g: (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch (e) {
      return d;
    }
  },
  s: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};

export const API = "https://api.alquran.cloud/v1/";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export const noE = (s) =>
  String(s)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .trim();

export const pad = (n) => String(n).padStart(3, "0"),
  toAr = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

export const strip = (s) =>
  s
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");

export const IC = {
  phone: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  wa: '<path d="M3 21l1.700-5A8.500 8.500 0 1 1 8 19.300zM9 9c0 3 3 6 6 6l1-1.500-2-1-1 .8c-1-.5-2-1.500-2.500-2.500l.8-1-1-2z"/>',
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  quran: '<path d="M4 4h7a3 3 0 0 1 1 .2A3 3 0 0 1 13 4h7v15h-7a2 2 0 0 0-2 1 2 2 0 0 0-2-1H4zM12 5v15"/>',
  tafsir: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  tajweed: '<path d="M12 4L2 9l10 5 10-5zM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5M22 9v6"/>',
  teacher: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  star: '<path d="M12 2l3 6.5 7 .8-5.200 4.800 1.500 7L12 17.500 5.700 21.100l1.500-7L2 9.300l7-.8z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
  next: '<path d="M5 4l10 8-10 8zM19 4v16"/>',
  prev: '<path d="M19 4L9 12l10 8zM5 4v16"/>',
  repeat: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.300-4.300"/>',
  book: '<path d="M4 4h16v16H4zM8 4v16"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
};

export const svg = (n, s = 24, f = "none") =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${f}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;

export const ytid = (u) => {
  const m = String(u).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : /^[A-Za-z0-9_-]{11}$/.test(u) ? u : null;
};

export function telNum(p) {
  return String(p || "").replace(/[^\d+]/g, "");
}

export function waLink(p, text) {
  let d = String(p || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.length == 8) d = "968" + d;
  else if (d.startsWith("0")) d = "968" + d.slice(1);
  const t = text ? "?text=" + encodeURIComponent(text) : "";
  return d ? "https://wa.me/" + d + t : "https://wa.me/" + t;
}

export const nowMin = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

export const hasPast = (a) => a.some((v) => new Date(v).getTime() < Date.now());

export const PASTMSG = "لا يمكن اختيار وقت قد مضى. اختر وقتاً بعد الآن.";

export const fdt = (d) =>
  new Date(d).toLocaleString("ar-EG", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export const tm = (d) => new Date(d).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });

export const dayLbl = (d) => {
  const x = new Date(d),
    t = new Date(),
    sm = (a, b) => a.toDateString() == b.toDateString();
  return sm(x, t)
    ? "اليوم"
    : sm(x, new Date(Date.now() - 864e5))
      ? "أمس"
      : x.toLocaleDateString("ar-EG", { day: "numeric", month: "long" });
};

export const BLK = "لا يمكن إرسال أرقام هواتف أو روابط أو وسائل تواصل خارجية. التواصل داخل المنصة فقط.";

export function hasContact(t) {
  t = String(t || "")
    .replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c))
    .replace(/[۰-۹]/g, (c) => "۰۱۲۳۴۵۶۷۸۹".indexOf(c));
  return (
    /(\d[\s\-.()]*){7,}/.test(t) ||
    /(https?:|www\.|\.com|\.net|\.org|\.me\/|t\.me|wa\.me|bit\.ly|@)/i.test(t) ||
    /(whats|واتس|تليجرام|تلجرام|telegram|instagram|انستجرام|انستغرام|سناب|snapchat|facebook|فيسبوك|فيس بوك|tiktok|تيك توك|ايميل|إيميل|email|gmail|رقمي|رقم هاتف|رقم تليفون|رقم موبايل)/i.test(
      t,
    )
  );
}

export const SNOTE = "🔒 قد تُشرف الإدارة والمشرفون على الحصص والمحادثات حمايةً للأطفال.";
