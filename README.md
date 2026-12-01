# Noor Quran (نور القرآن)

Quran and tajweed platform for children. Mobile-first PWA, plain ES modules, no build step.
Hosting: Vercel (static). Backend: Supabase (Postgres + RLS + RPC + Auth). Calls: WebRTC with Metered TURN.

```
index.html            shell
sw.js                 service worker (network-first)
src/main.js           start-up, window bindings for inline handlers
src/core/             state, api (Supabase), router, ui, util, content, progress
src/data/             tajweed content, videos
src/features/         auth, home, quran, tajweed, tafsir, game, student, teacher,
                      reports, admin, chat, call, notifications, certificate, account
src/styles/           base.css, components.css
```
Capacitor-ready: the web root is this folder (`webDir: "."`).
