import { SB } from "./api.js";
import { LS } from "./util.js";
import { LETTER_VIDEOS, SURAH_VIDEOS } from "../data/videos.js";

export async function loadContent() {
  try {
    const [a, l] = await Promise.all([SB.q("/rest/v1/ayah_videos?select=*&order=created_at"), SB.q("/rest/v1/letter_videos?select=*")]);
    const c = { ayah: a.map((v) => ({ did: v.id, s: v.surah, a: v.ayah, id: v.yt_id, t: v.title, k: v.kind })), letters: {} };
    l.forEach((v) => (c.letters[v.letter] = { id: v.yt_id, t: v.title || "فيديو الحرف" }));
    LS.s("content", c);
  } catch (e) {
    console.warn("content", e.message);
  }
}

export const CT = () => LS.g("content", { ayah: [], letters: {} });

export const ayahVids = (s, a) => CT().ayah.filter((v) => v.s == s && v.a == a);

export const surahVids = (s) => SURAH_VIDEOS[s] || [];

export const letterVid = (l) => CT().letters[l] || LETTER_VIDEOS[l];
