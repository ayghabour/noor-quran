import { API, LS } from "./util.js";
import { S } from "./state.js";

export async function jget(u) {
  const r = await fetch(API + u);
  return (await r.json()).data;
}

export async function getSurahs() {
  if (!S.surahs) {
    // The surah list never changes: cache it on the device so pages open instantly.
    try {
      S.surahs = JSON.parse(localStorage.getItem("surahs_v1"));
    } catch (e) {}
    if (!S.surahs || !S.surahs.length) {
      S.surahs = await jget("surah");
      try {
        localStorage.setItem("surahs_v1", JSON.stringify(S.surahs));
      } catch (e) {}
    }
  }
  return S.surahs;
}

export const rpc = (n, b) => SB.q("/rest/v1/rpc/" + n, { m: "POST", b: b || {} });

export const nameExists = async (em) => {
  try {
    return !!(await rpc("name_exists", { em }));
  } catch (e) {
    return null;
  }
};

export const SB_URL = "https://dfuchjvrkcxqkyzskktg.supabase.co",
  SB_KEY = "sb_publishable_BbowqyhjYdUtS0ga5SOjDg_N9JLJJtL";

export const SB = {
  ses() {
    try {
      return JSON.parse(localStorage.getItem("sbs"));
    } catch (e) {
      return null;
    }
  },
  setSes(s) {
    s ? localStorage.setItem("sbs", JSON.stringify(s)) : localStorage.removeItem("sbs");
  },
  async raw(path, o = {}) {
    const s = SB.ses(),
      h = { apikey: SB_KEY, "Content-Type": "application/json", ...(o.h || {}) };
    if (s && s.access_token) h.Authorization = "Bearer " + s.access_token;
    const r = await fetch(SB_URL + path, { method: o.m || "GET", headers: h, body: o.b ? JSON.stringify(o.b) : undefined });
    const t = await r.text();
    let j = null;
    try {
      j = t ? JSON.parse(t) : null;
    } catch (e) {}
    if (!r.ok) {
      const e = new Error((j && (j.msg || j.message || j.error_description || j.error)) || "HTTP " + r.status);
      e.status = r.status;
      e.code = j && (j.error_code || j.code);
      throw e;
    }
    return j;
  },
  async refresh() {
    const s = SB.ses();
    if (!s || !s.refresh_token) return false;
    try {
      const j = await SB.raw("/auth/v1/token?grant_type=refresh_token", { m: "POST", b: { refresh_token: s.refresh_token } });
      SB.setSes(j);
      return true;
    } catch (e) {
      SB.setSes(null);
      return false;
    }
  },
  async q(path, o = {}) {
    try {
      return await SB.raw(path, o);
    } catch (e) {
      if (e.status == 401) {
        if (await SB.refresh()) return await SB.raw(path, o);
        // Session expired beyond refresh: drop it and send the user back to login
        // instead of showing a raw "JWT expired" error.
        if (S.user && !S.user.guest) {
          SB.signOut();
          S.user = null;
          LS.s("user", null);
          if (location.hash == "#login") window.onhashchange && window.onhashchange();
          else location.hash = "login";
          throw new Error("انتهت الجلسة، سجّل الدخول مرة أخرى");
        }
      }
      throw e;
    }
  },
  async signIn(email, password) {
    const j = await SB.raw("/auth/v1/token?grant_type=password", { m: "POST", b: { email, password } });
    SB.setSes(j);
    return j;
  },
  async signUp(email, password, name) {
    const j = await SB.raw("/auth/v1/signup", { m: "POST", b: { email, password, data: { name } } });
    if (j && j.access_token) SB.setSes(j);
    else throw new Error("signup_no_session");
    return j;
  },
  signOut() {
    SB.setSes(null);
  },
  hex(s) {
    return Array.from(new TextEncoder().encode(s))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  },
  stuEmail(name) {
    return "s" + SB.hex(name.trim().toLowerCase()) + "@noorquran.app";
  },
};
