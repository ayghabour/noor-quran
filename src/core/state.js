import { LS } from "./util.js";

// Demo mode and shared mutable state. Every module reads and writes through S.
if (location.search.includes("demo")) localStorage.setItem("user", JSON.stringify({ name: "أحمد", role: "student" }));

export const S = {
  user: LS.g("user", null),
  surahs: null,
  audio: new Audio(),
  R: {},
  pushT: null,
  M: {},
  G: {},
  CH: {},
  CALL: null,
  cache: {},
};
