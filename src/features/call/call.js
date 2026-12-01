import { toast } from "../../core/ui.js";
import { S } from "../../core/state.js";
import { $, SNOTE, toAr } from "../../core/util.js";
import { SB, rpc } from "../../core/api.js";
import { P } from "../../core/progress.js";
import { go } from "../../core/router.js";

export const ICE = [
  { urls: "stun:stun.relay.metered.ca:80" },
  {
    urls: [
      "turn:global.relay.metered.ca:80",
      "turn:global.relay.metered.ca:80?transport=tcp",
      "turn:global.relay.metered.ca:443",
      "turns:global.relay.metered.ca:443?transport=tcp",
    ],
    username: "8036450d10e790dac8fc9e00",
    credential: "RYN3j43OYUmmq6GV",
  },
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  {
    urls: ["turn:openrelay.metered.ca:80", "turn:openrelay.metered.ca:443", "turn:openrelay.metered.ca:443?transport=tcp"],
    username: "openrelayproject",
    credential: "openrelayproject",
  },
];

export async function getMedia() {
  try {
    return await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } }, audio: true });
  } catch (e) {
    try {
      const a = await navigator.mediaDevices.getUserMedia({ audio: true });
      toast("لم نحصل على إذن الكاميرا، سنكمل بالصوت فقط");
      return a;
    } catch (e2) {
      return null;
    }
  }
}

export async function askMedia(ov) {
  for (;;) {
    const s = await getMedia();
    if (s) return s;
    const ch = await new Promise((res) => {
      const p = document.createElement("div");
      p.id = "cperm";
      p.innerHTML = `<div class="card"><h2>نحتاج إذن الكاميرا والمايك</h2><p>اسمح للمتصفح باستخدام الكاميرا والمايك ثم اضغط إعادة المحاولة. يمكنك أيضاً المتابعة بدونهما.</p><button class="btn" id="pr1">إعادة المحاولة</button><button class="btn alt" id="pr2">المتابعة بدون كاميرا ومايك</button><button class="btn alt" id="pr3">إغلاق</button></div>`;
      ov.append(p);
      p.querySelector("#pr1").onclick = () => {
        p.remove();
        res("retry");
      };
      p.querySelector("#pr2").onclick = () => {
        p.remove();
        res("skip");
      };
      p.querySelector("#pr3").onclick = () => {
        p.remove();
        res("close");
      };
    });
    if (ch == "skip") return new MediaStream();
    if (ch == "close") return null;
  }
}

export async function startCall(slotId, t) {
  if (S.CALL) return;
  const c = S.CH.c,
    me = S.user.uid,
    cid = S.CH.id,
    isMon = me != c.student_id && me != c.teacher_id;
  const ov = document.createElement("div");
  ov.id = "call";
  ov.innerHTML = isMon
    ? `<div id="vgrid"></div><div id="cst">وضع المراقبة الصامتة: لا يراك أحد. في انتظار المشاركين...</div><div id="ctm"></div><div class="cbar"><button id="ce" style="background:#c62828">مغادرة</button></div>`
    : `<video id="rv" autoplay playsinline></video><video id="lv" autoplay playsinline muted></video><div id="cst">جاري التحضير...</div><div id="ctm"></div><div id="cnote">${SNOTE}</div><div class="cbar"><button id="cm">🎤</button><button id="cc">📷</button><button id="ce" style="background:#c62828">إنهاء</button></div>`;
  document.body.append(ov);
  const sid = Math.random().toString(36).slice(2),
    st = $("#cst"),
    peers = {};
  const C = (S.CALL = { ov, stop: false, last: 0, seen: {}, pre: {}, endAt: Math.min(t + 1800000, Date.now() + 1800000), stream: null });
  const send = (kind, d, to) =>
    SB.q("/rest/v1/rtc_signals", {
      m: "POST",
      h: { Prefer: "return=minimal" },
      b: { chat_id: cid, slot_id: slotId, sender_id: me, kind, payload: { sid, to, d, mon: isMon } },
    }).catch(() => {});
  const end = async (force) => {
    if (C.stop) return;
    C.stop = true;
    clearInterval(C.t1);
    clearInterval(C.t2);
    if (C.started && !isMon) {
      const alone = force === true || !Object.values(peers).some((p) => p.kind == "main" && p.pc.connectionState == "connected");
      if (alone) await rpc("slot_mark", { sid: slotId, act: "close" }).catch(() => {});
    }
    await send("bye", null, null);
    Object.values(peers).forEach((p) => {
      try {
        p.pc.close();
      } catch (e) {}
    });
    try {
      C.stream && C.stream.getTracks().forEach((x) => x.stop());
    } catch (e) {}
    ov.remove();
    S.CALL = null;
  };
  $("#ce").onclick = () => end();
  if (!isMon) {
    C.stream = await askMedia(ov);
    if (!C.stream) {
      C.stop = false;
      await end();
      return;
    }
    $("#lv").srcObject = C.stream;
    const tr = C.stream.getTracks();
    if (!C.stream.getVideoTracks().length) $("#lv").hidden = true;
    $("#cm").onclick = (e) => {
      const k = C.stream.getAudioTracks()[0];
      if (!k) return toast("لا يوجد مايك");
      k.enabled = !k.enabled;
      e.target.style.opacity = k.enabled ? 1 : 0.4;
    };
    $("#cc").onclick = (e) => {
      const k = C.stream.getVideoTracks()[0];
      if (!k) return toast("لا توجد كاميرا");
      k.enabled = !k.enabled;
      e.target.style.opacity = k.enabled ? 1 : 0.4;
    };
    st.textContent = "في انتظار الطرف الآخر...";
  }
  const addTile = (uid, stream) => {
    let v = document.getElementById("t_" + uid);
    if (!v) {
      const w = document.createElement("div");
      w.className = "vt";
      w.innerHTML = `<video id="t_${uid}" autoplay playsinline></video><b>${uid == c.student_id ? "الطالب" : uid == c.teacher_id ? "المعلم" : ""}</b>`;
      $("#vgrid").append(w);
      v = w.querySelector("video");
    }
    v.srcObject = stream;
    st.textContent = "";
  };
  const mk = (psid, uid, kind) => {
    const pc = new RTCPeerConnection({ iceServers: ICE }),
      P = { pc, sid: psid, uid, kind, rd: false, ice: C.pre[psid] || [] };
    peers[psid] = P;
    if (kind != "fmon") {
      const tr = C.stream ? C.stream.getTracks() : [];
      if (tr.length) tr.forEach((k) => pc.addTrack(k, C.stream));
      else if (kind == "main") {
        pc.addTransceiver("video", { direction: "recvonly" });
        pc.addTransceiver("audio", { direction: "recvonly" });
      }
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) send("ice", e.candidate.toJSON(), psid);
    };
    pc.ontrack = (e) => {
      if (kind == "main") {
        $("#rv").srcObject = e.streams[0];
        st.textContent = "";
      } else if (kind == "fmon") addTile(uid, e.streams[0]);
    };
    pc.onconnectionstatechange = () => {
      const cs = pc.connectionState;
      if (cs == "connected") {
        P.rec = 0;
        P.n = 0;
        if (kind == "main" && st.textContent.includes("إعادة")) st.textContent = "";
      } else if (cs == "failed") recover(P);
      else if (cs == "disconnected") {
        if (kind == "main") st.textContent = "جارٍ إعادة الاتصال...";
        setTimeout(() => {
          if (peers[psid] === P && P.pc.connectionState != "connected") recover(P);
        }, 3000);
      }
    };
    return P;
  };
  const recover = (P) => {
    if (P.rec || C.stop) return;
    P.rec = 1;
    const tryR = async () => {
      if (C.stop || peers[P.sid] !== P || P.pc.connectionState == "connected") {
        P.rec = 0;
        P.n = 0;
        return;
      }
      P.n = (P.n || 0) + 1;
      if (P.kind == "main") st.textContent = "جارٍ إعادة الاتصال...";
      if (P.n > 1) {
        try {
          P.pc.setConfiguration({ iceServers: ICE, iceTransportPolicy: "relay" });
        } catch (e) {}
      }
      if (P.off) {
        try {
          P.pc.restartIce();
          const of = await P.pc.createOffer({ iceRestart: true });
          await P.pc.setLocalDescription(of);
          send("offer", of, P.sid);
        } catch (e) {}
      }
      if (P.n < 6) setTimeout(tryR, 7000);
      else {
        P.rec = 0;
        if (P.kind == "main") st.textContent = "تعذر الاتصال المباشر على هذه الشبكة، جرّب شبكة أخرى أو أعد الدخول";
      }
    };
    tryR();
  };
  const drop = (psid) => {
    const p = peers[psid];
    if (p) {
      try {
        p.pc.close();
      } catch (e) {}
      delete peers[psid];
      if (p.kind == "fmon") {
        const v = document.getElementById("t_" + p.uid);
        if (v) v.parentNode.remove();
      }
    }
  };
  const offer = async (P) => {
    P.off = 1;
    const of = await P.pc.createOffer();
    await P.pc.setLocalDescription(of);
    send("offer", of, P.sid);
  };
  const flush = (P) => {
    P.rd = true;
    P.ice.splice(0).forEach((x) => P.pc.addIceCandidate(x).catch(() => {}));
  };
  const handle = async (s) => {
    const o = s.payload || {};
    if (s.sender_id == me) return;
    if (s.kind == "bye") {
      drop(o.sid);
      delete C.seen[s.sender_id];
      return;
    }
    if (s.kind == "hello") {
      if (C.seen[s.sender_id] == o.sid) return;
      Object.values(peers)
        .filter((p) => p.uid == s.sender_id)
        .forEach((p) => drop(p.sid));
      C.seen[s.sender_id] = o.sid;
      if (isMon) return;
      if (o.mon) {
        if (C.stream && C.stream.getTracks().length) await offer(mk(o.sid, s.sender_id, "tomon"));
      } else if (s.sender_id == c.student_id || s.sender_id == c.teacher_id) {
        const P = mk(o.sid, s.sender_id, "main");
        if (String(me) < String(s.sender_id)) await offer(P);
      }
      return;
    }
    if (o.to != sid) return;
    let P = peers[o.sid];
    if (s.kind == "offer") {
      if (!P) P = mk(o.sid, s.sender_id, isMon ? "fmon" : "main");
      await P.pc.setRemoteDescription(o.d);
      const an = await P.pc.createAnswer();
      await P.pc.setLocalDescription(an);
      send("answer", an, o.sid);
      flush(P);
    } else if (s.kind == "answer" && P) {
      await P.pc.setRemoteDescription(o.d);
      flush(P);
    } else if (s.kind == "ice") {
      if (P && P.rd) P.pc.addIceCandidate(o.d).catch(() => {});
      else if (P) P.ice.push(o.d);
      else (C.pre[o.sid] = C.pre[o.sid] || []).push(o.d);
    }
  };
  try {
    const pre = (await SB.q("/rest/v1/chat_slots?select=started_at,closed_at&id=eq." + slotId))[0] || {};
    C.re = !!pre.closed_at;
    let sa = pre.started_at;
    if (!isMon) {
      const r0 = await rpc("slot_mark", { sid: slotId, act: "start" });
      sa = r0.started_at;
      C.started = true;
    }
    if (sa) C.endAt = new Date(sa).getTime() + 1800000;
  } catch (e) {}
  if (C.re) toast("أُعيد فتح الحصة. الوقت مستمر");
  await send("hello", null, null);
  let first = true;
  const poll = async () => {
    if (C.stop || C.busy) return;
    C.busy = 1;
    try {
      let l = await SB.q(
        `/rest/v1/rtc_signals?select=id,sender_id,kind,payload&chat_id=eq.${cid}&slot_id=eq.${slotId}&id=gt.${C.last}&created_at=gte.${new Date(Date.now() - 3600000).toISOString()}&order=id.asc`,
      );
      if (first) {
        const lh = {},
          bye = new Set();
        l.forEach((x) => {
          if (x.kind == "hello") lh[x.sender_id] = x.id;
          if (x.kind == "bye") bye.add((x.payload || {}).sid);
        });
        l = l.filter((x) => (x.kind == "hello" ? lh[x.sender_id] == x.id && !bye.has((x.payload || {}).sid) : x.kind != "bye"));
      }
      for (const s of l) {
        C.last = Math.max(C.last, s.id);
        await handle(s);
      }
      first = false;
    } catch (e) {}
    C.busy = 0;
  };
  C.t1 = setInterval(poll, 1500);
  poll();
  C.t2 = setInterval(() => {
    const left = C.endAt - Date.now();
    if (left <= 0) {
      alert("انتهت مدة الحصة (٣٠ دقيقة)");
      end(true);
      return;
    }
    $("#ctm").textContent =
      "المتبقي " +
      toAr(Math.floor(left / 60000)) +
      ":" +
      toAr(String(Math.floor((left % 60000) / 1000)).padStart(2, "0")) +
      (C.re ? " · أُعيد فتح الحصة" : "");
  }, 1000);
}

export async function joinRoute(sid) {
  const s = (await SB.q("/rest/v1/chat_slots?select=chat_id,starts_at&id=eq." + sid).catch(() => []))[0];
  if (!s) {
    alert("الرابط غير صالح أو ليس لديك صلاحية");
    return go(S.user.role == "teacher" ? "tchome" : S.user.role == "admin" ? "admin" : S.user.role == "supervisor" ? "chats" : "home");
  }
  S.R.autoJoin = { sid, t: new Date(s.starts_at).getTime() };
  go("chat/" + s.chat_id);
}

export function copyJoin(sid) {
  const u = location.origin + location.pathname + "#join/" + sid;
  (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject())
    .then(() => toast("تم نسخ رابط الحصة"))
    .catch(() => prompt("انسخ الرابط", u));
}
