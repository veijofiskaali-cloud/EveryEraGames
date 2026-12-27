"use strict";
(() => {
  var _a;
  const C = globalThis.Cleric;
  const REVISION = 1;
  const BASE = "assets/intro/";
  const STILLS = {
    valley: "still-valley.webp",
    tower: "still-tower.webp",
    chapel: "still-chapel.webp",
    oath: "still-oath.webp",
    northroad: "still-northroad.webp",
    procession: "still-procession.webp",
    hospice: "still-hospice.webp",
    letterroad: "still-letterroad.webp",
    arrival: "still-arrival.webp",
    square: "still-square.webp"
  };
  const SHOTS = {
    title: [{ still: "tower", from: { z: 1.22, x: 0.5, y: 0.42 }, to: { z: 1.12, x: 0.5, y: 0.47 }, fx: "night" }],
    valley: [
      { still: "valley", from: { z: 1.14, x: 0.42, y: 0.56 }, to: { z: 1, x: 0.5, y: 0.5 }, fx: "motes" },
      { still: "tower", from: { z: 1.04, x: 0.5, y: 0.55 }, to: { z: 1.16, x: 0.5, y: 0.42 }, fx: "motes" }
    ],
    covenant: [
      { still: "chapel", from: { z: 1, x: 0.5, y: 0.5 }, to: { z: 1.14, x: 0.52, y: 0.44 }, fx: "embers" },
      { still: "oath", from: { z: 1.16, x: 0.5, y: 0.5 }, to: { z: 1.04, x: 0.5, y: 0.5 }, fx: "embers" }
    ],
    toll: [
      { still: "northroad", from: { z: 1.02, x: 0.5, y: 0.62 }, to: { z: 1.14, x: 0.5, y: 0.4 }, fx: "night" },
      { still: "procession", from: { z: 1.14, x: 0.44, y: 0.5 }, to: { z: 1.04, x: 0.56, y: 0.5 }, fx: "night" }
    ],
    pupil: [{ still: "hospice", from: { z: 1.16, x: 0.5, y: 0.46 }, to: { z: 1.02, x: 0.5, y: 0.52 }, fx: "embers" }],
    letter: [{ still: "letterroad", from: { z: 1.02, x: 0.38, y: 0.5 }, to: { z: 1.14, x: 0.6, y: 0.48 }, fx: "fog" }],
    arrival: [
      { still: "arrival", from: { z: 1.16, x: 0.5, y: 0.62 }, to: { z: 1.04, x: 0.5, y: 0.5 }, fx: "fog" },
      { still: "square", from: { z: 1.04, x: 0.5, y: 0.52 }, to: { z: 1.14, x: 0.5, y: 0.46 }, fx: "motes" }
    ]
  };
  const NARRATION = {
    valley: { file: "narration-valley.ogg", ms: 8600, cues: [[0, 2701], [3401, 8514]] },
    covenant: { file: "narration-covenant.ogg", ms: 12500, cues: [[0, 7612], [8312, 12474]] },
    toll: { file: "narration-toll.ogg", ms: 11500, cues: [[0, 3870], [4570, 8709], [9409, 11431]] },
    pupil: { file: "narration-pupil.ogg", ms: 6800, cues: [[0, 3749], [4449, 6775]] },
    letter: { file: "narration-letter.ogg", ms: 11100, cues: [[0, 1318], [2018, 4016], [4716, 6583], [7283, 8285], [8985, 11026]] },
    arrival: { file: "narration-arrival.ogg", ms: 6900, cues: [[0, 1259], [1959, 4222], [4922, 6898]] }
  };
  const TIMING = { title: 6500, lead: 1100, tail: 1500, minCard: 6500, fade: 1300, outro: 2600, subFade: 220, chapter: 3800 };
  const TEXT = {
    eyebrow: { en: "A VILLAGE BOUND BY A BROKEN COVENANT", fi: "RIKOTUN LIITON SITOMA KYL\xC4" },
    title: { en: "THE CLERIC", fi: "THE CLERIC" },
    subtitle: { en: "The road to Bellhollow", fi: "Tie Bellhollowiin" },
    skip: { en: "Ohita / Skip", fi: "Ohita / Skip" },
    hint: { en: "Esc, Enter or Space skips", fi: "Esc, Enter tai v\xE4lily\xF6nti ohittaa" },
    loading: { en: "The road to Bellhollow\u2026", fi: "Tie Bellhollowiin\u2026" }
  };
  const pick = (o, lang) => {
    var _a2;
    return o && ((_a2 = o[lang]) != null ? _a2 : o.en) || "";
  };
  function sentencesOf(text) {
    return String(text).replace(/([.!?][”"’]?)\s+(?=[“"”A-ZÄÖÅ])/g, "$1\n").split("\n").map((s) => s.trim()).filter(Boolean);
  }
  function subtitleChunks(sentence, max = 96) {
    if (sentence.length <= max) return [sentence];
    const mid = sentence.length / 2;
    let best = -1;
    for (const m of sentence.matchAll(/[,:;] /g)) if (best < 0 || Math.abs(m.index - mid) < Math.abs(best - mid)) best = m.index;
    if (best < 12 || best > sentence.length - 12) return [sentence];
    return [sentence.slice(0, best + 1).trim(), sentence.slice(best + 1).trim()];
  }
  function spread(texts, start, end) {
    const total = texts.reduce((n, t) => n + Math.max(1, t.length), 0);
    let at = start;
    return texts.map((text) => {
      const d = (end - start) * Math.max(1, text.length) / total, cue = { text, start: Math.round(at), end: Math.round(at + d) };
      at += d;
      return cue;
    });
  }
  function cinematicTimeline(lang = "en", pilgrim = {}, narration = NARRATION) {
    void pilgrim;
    const cards = C.prologueCards(lang, {}), T = TIMING, shots = [], subs = [], chapters = [], audio = [], cardSpans = [];
    const addShots = (list, start, end, card) => {
      const n = list.length, span = (end - start + T.fade * (n - 1)) / n;
      list.forEach((s, i) => {
        const a = start + i * (span - T.fade);
        shots.push({ card, still: s.still, from: s.from, to: s.to, fx: s.fx, start: Math.round(a), end: Math.round(a + span + T.fade) });
      });
    };
    addShots(SHOTS.title, 0, T.title, "title");
    let t = T.title - T.fade;
    cards.forEach((card, i) => {
      const nar = narration[card.id] || { ms: 0, cues: [] }, speech = Math.max(nar.ms, 0), length = Math.max(T.minCard, T.lead + speech + T.tail), start = t, end = t + length, voice = start + T.lead;
      cardSpans.push({ id: card.id, index: i, title: card.title, start, end });
      addShots(SHOTS[card.id] || SHOTS.valley, start, end + (i < cards.length - 1 ? T.fade : 0), card.id);
      chapters.push({ card: card.id, text: card.title, index: i, start: start + 400, end: start + 400 + T.chapter });
      if (nar.file) audio.push({ card: card.id, file: BASE + nar.file, start: voice, ms: nar.ms });
      const said = sentencesOf(card.text), cues = nar.cues || [], span = cues.length ? [cues[0][0], cues.at(-1)[1]] : [0, Math.max(speech, length - T.lead - T.tail)];
      const timed = lang === "en" && cues.length === said.length ? said.flatMap((s, k) => spread(subtitleChunks(s), voice + cues[k][0], voice + cues[k][1])) : spread(said.flatMap((s) => subtitleChunks(s)), voice + span[0], voice + span[1]);
      timed.forEach((cue, k) => {
        const next = timed[k + 1];
        cue.end = next ? Math.max(cue.end, next.start - 60) : Math.max(cue.end + 900, cue.end);
        subs.push({ card: card.id, ...cue });
      });
      t = end;
    });
    const duration = t + T.outro;
    return { revision: REVISION, lang, duration, shots, subs, chapters, audio, cards: cardSpans, title: { start: 700, end: T.title - 500 } };
  }
  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  const ease = (n) => n * n * (3 - 2 * n);
  const envelope = (t, start, end, fade) => clamp01(Math.min((t - start) / fade, (end - t) / fade));
  function cinematicFrame(tl, t, { reduced = false } = {}) {
    const T = TIMING, layers = [];
    for (const s of tl.shots) {
      if (t < s.start || t > s.end) continue;
      const k = clamp01((t - s.start) / Math.max(1, s.end - s.start)), e = ease(k), cam = reduced ? { z: 1, x: (s.from.x + s.to.x) / 2, y: (s.from.y + s.to.y) / 2 } : { z: s.from.z + (s.to.z - s.from.z) * e, x: s.from.x + (s.to.x - s.from.x) * e, y: s.from.y + (s.to.y - s.from.y) * e };
      const alpha = reduced ? 1 : clamp01((t - s.start) / T.fade);
      layers.push({ still: s.still, card: s.card, fx: s.fx, alpha, ...cam });
    }
    const shown = reduced ? layers.slice(-1) : layers;
    const first = tl.shots[0], fromBlack = reduced ? 1 : clamp01((t - first.start) / T.fade), toBlack = reduced ? t >= tl.duration - T.outro / 2 ? 0 : 1 : clamp01((tl.duration - t) / T.outro);
    const sub = tl.subs.find((s) => t >= s.start && t < s.end) || null, chapter = tl.chapters.find((c) => t >= c.start && t < c.end) || null, card = tl.cards.findLast((c) => t >= c.start) || null;
    return {
      t,
      layers: shown,
      fx: shown.length ? shown.at(-1).fx : null,
      light: Math.min(fromBlack, toBlack),
      title: reduced ? t >= tl.title.start && t < tl.title.end ? 1 : 0 : envelope(t, tl.title.start, tl.title.end, 900),
      sub: sub && { text: sub.text, alpha: reduced ? 1 : envelope(t, sub.start, sub.end, T.subFade) },
      chapter: chapter && { text: chapter.text, index: chapter.index, alpha: reduced ? 1 : envelope(t, chapter.start, chapter.end, 700) },
      card: card ? card.index : -1,
      done: t >= tl.duration
    };
  }
  function cinematicAssets(tl = cinematicTimeline("en")) {
    const stills = [...new Set(tl.shots.map((s) => s.still))].map((id) => BASE + STILLS[id]);
    return { stills, narration: tl.audio.map((a) => a.file) };
  }
  function CinematicRun({ onDone = () => {
  }, lang = "en", count = 6 } = {}) {
    let done = false, card = 0;
    const run = {
      lang,
      count,
      cinematic: true,
      get done() {
        return done;
      },
      get index() {
        return card;
      },
      at(i) {
        if (!done && i >= 0) card = Math.min(count - 1, i);
      },
      skip() {
        return run.finish(true);
      },
      finish(skipped) {
        if (done) return false;
        done = true;
        onDone({ skipped, at: card, lang: run.lang, cinematic: true });
        return true;
      }
    };
    return run;
  }
  C.INTRO_CINEMATIC = { revision: REVISION, base: BASE, stills: STILLS, shots: SHOTS, narration: NARRATION, timing: TIMING, text: TEXT };
  C.cinematicTimeline = cinematicTimeline;
  C.cinematicFrame = cinematicFrame;
  C.cinematicAssets = cinematicAssets;
  C.cinematicSentences = sentencesOf;
  C.cinematicChunks = subtitleChunks;
  C.CinematicRun = CinematicRun;
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  function drawStill(c, img, w, h, cam) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const cover = Math.max(w / iw, h / ih) * cam.z, sw = w / cover, sh = h / cover, sx = Math.max(0, Math.min(iw - sw, cam.x * iw - sw / 2)), sy = Math.max(0, Math.min(ih - sh, cam.y * ih - sh / 2));
    c.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }
  function drawFx(c, kind, w, h, t, alpha) {
    if (!kind || alpha <= 0) return;
    const s = t / 1e3, m = Math.min(w, h);
    c.save();
    if (kind === "fog" || kind === "night") {
      const tint = kind === "night" ? "150,170,175" : "190,180,160";
      for (let i = 0; i < 7; i++) {
        const r = m * (0.35 + hash(i * 3.3) * 0.35), x = ((hash(i) * 1.6 - 0.3) * w + s * (14 + hash(i * 5) * 22) * (i % 2 ? 1 : -0.6)) % (w + r * 2), y = h * (0.45 + hash(i * 7.7) * 0.5) + Math.sin(s * 0.3 + i) * m * 0.02, xx = x < -r ? x + w + r * 2 : x;
        const g = c.createRadialGradient(xx, y, 0, xx, y, r);
        g.addColorStop(0, `rgba(${tint},${(0.1 + hash(i * 9) * 0.07) * alpha})`);
        g.addColorStop(1, `rgba(${tint},0)`);
        c.fillStyle = g;
        c.fillRect(xx - r, y - r, r * 2, r * 2);
      }
    }
    if (kind === "motes" || kind === "night" || kind === "fog") {
      const n = kind === "motes" ? 46 : 24;
      for (let i = 0; i < n; i++) {
        const sp = 6 + hash(i * 1.9) * 12, x = (hash(i * 4.1) * w + s * sp + Math.sin(s * 0.7 + i) * 14) % w, y = (hash(i * 6.7) * h - s * sp * 0.4 + h * 4) % h, tw = 0.45 + 0.55 * Math.sin(s * (0.8 + hash(i) * 1.4) + i * 2);
        c.globalAlpha = alpha * 0.35 * tw;
        c.fillStyle = kind === "motes" ? "#f0dcae" : "#cfe0dc";
        const r = (1 + hash(i * 8.3) * 1.6) * (m / 720);
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (kind === "embers") {
      for (let i = 0; i < 40; i++) {
        const life = 5 + hash(i * 2.2) * 5, k = (s + hash(i) * life) % life / life, x = hash(i * 3.7) * w + Math.sin(k * 6 + i) * m * 0.03, y = h * (1.02 - k * (0.7 + hash(i * 5.1) * 0.4)), r = (1.2 + hash(i * 4.4) * 1.8) * (m / 720) * (1 - k * 0.6);
        c.globalAlpha = alpha * Math.sin(k * Math.PI) * 0.75;
        const g = c.createRadialGradient(x, y, 0, x, y, r * 4);
        g.addColorStop(0, "#ffd58a");
        g.addColorStop(0.3, "rgba(240,150,60,0.55)");
        g.addColorStop(1, "rgba(240,120,40,0)");
        c.fillStyle = g;
        c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
      }
    }
    c.restore();
  }
  function drawVignette(c, w, h) {
    const v = c.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.32, w / 2, h * 0.5, Math.max(w, h) * 0.72);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(3,2,2,0.72)");
    c.fillStyle = v;
    c.fillRect(0, 0, w, h);
    const b = c.createLinearGradient(0, h, 0, h * 0.62);
    b.addColorStop(0, "rgba(4,3,2,0.78)");
    b.addColorStop(1, "rgba(4,3,2,0)");
    c.fillStyle = b;
    c.fillRect(0, h * 0.62, w, h * 0.38);
  }
  function paintCinematic(c, f, images, w, h, { reduced = false } = {}) {
    c.fillStyle = "#050403";
    c.fillRect(0, 0, w, h);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    for (const l of f.layers) {
      const img = images[l.still];
      if (!img) continue;
      c.globalAlpha = l.alpha;
      drawStill(c, img, w, h, l);
    }
    c.globalAlpha = 1;
    if (!reduced) drawFx(c, f.fx, w, h, f.t, 1);
    if (f.title > 0) {
      c.fillStyle = `rgba(4,3,2,${0.45 * f.title})`;
      c.fillRect(0, 0, w, h);
    }
    drawVignette(c, w, h);
    if (f.light < 1) {
      c.fillStyle = `rgba(5,4,3,${1 - f.light})`;
      c.fillRect(0, 0, w, h);
    }
  }
  C.paintCinematic = paintCinematic;
  const doc = globalThis.document;
  if (!(doc == null ? void 0 : doc.createElement) || !C.Prologue) return;
  const playCards = C.Prologue.play;
  const CSS = "#intro-cine {\n  width: 100vw;\n  height: 100vh;\n  color: #ecdcbc;\n  max-width: none;\n  max-height: none;\n  font-family: var(--plate-serif, Georgia,serif);\n  cursor: default;\n  background: #050403;\n  border: 0;\n  margin: 0;\n  padding: 0;\n  position: fixed;\n  top: 0;\n  bottom: 0;\n  left: 0;\n  right: 0;\n  overflow: hidden;\n}\n\n#intro-cine::backdrop {\n  background: #050403;\n}\n\n#intro-cine canvas {\n  width: 100%;\n  height: 100%;\n  display: block;\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  left: 0;\n  right: 0;\n}\n\n#intro-cine .ic-title {\n  text-align: center;\n  pointer-events: none;\n  opacity: 0;\n  width: 90vw;\n  max-width: 900px;\n  position: absolute;\n  top: 44%;\n  left: 50%;\n  transform: translate(-50%, -50%);\n}\n\n#intro-cine .ic-eyebrow {\n  letter-spacing: .34em;\n  color: #b99a62;\n  margin-bottom: 8px;\n  font: 600 10px / 1.3 system-ui, sans-serif;\n  display: block;\n}\n\n#intro-cine h1 {\n  letter-spacing: .14em;\n  color: #e9cc93;\n  text-shadow: 0 4px 24px #000, 0 0 2px #000;\n  margin: 0;\n  font-size: 40px;\n  font-weight: 400;\n  line-height: 1.2;\n}\n\n#intro-cine .ic-title p {\n  color: #e3d3b2;\n  text-shadow: 0 2px 10px #000;\n  margin: 10px 0 0;\n  font-size: 16px;\n  font-style: italic;\n}\n\n#intro-cine .ic-rule {\n  background: linear-gradient(90deg, #0000, #b99a62, #0000);\n  width: 40vw;\n  max-width: 260px;\n  height: 1px;\n  margin: 10px auto 0;\n  display: block;\n}\n\n#intro-cine .ic-chapter {\n  letter-spacing: .28em;\n  color: #d9bd86;\n  text-transform: uppercase;\n  text-shadow: 0 1px 6px #000, 0 0 2px #000;\n  opacity: 0;\n  pointer-events: none;\n  max-width: 52vw;\n  font: 600 11px / 1.3 system-ui, sans-serif;\n  position: absolute;\n  top: 18px;\n  left: 20px;\n}\n\n#intro-cine .ic-sub {\n  text-align: center;\n  pointer-events: none;\n  width: 86vw;\n  max-width: 1100px;\n  position: absolute;\n  bottom: 44px;\n  left: 50%;\n  transform: translateX(-50%);\n}\n\n#intro-cine .ic-sub p {\n  color: #f3e6c9;\n  text-shadow: 0 2px 3px #000, 0 0 12px #000, 0 0 2px #000;\n  opacity: 0;\n  -webkit-box-decoration-break: clone;\n  box-decoration-break: clone;\n  background: #05040361;\n  border-radius: 3px;\n  margin: 0;\n  padding: .06em .4em;\n  font-size: 17px;\n  line-height: 1.45;\n  display: inline;\n}\n\n#intro-cine .ic-top {\n  z-index: 2;\n  gap: 8px;\n  display: flex;\n  position: absolute;\n  top: 14px;\n  right: 14px;\n}\n\n#intro-cine button {\n  font: 600 14px/1 var(--plate-serif, Georgia,serif);\n  color: #efe1c4;\n  cursor: pointer;\n  background: #1d1510d9;\n  border: 1px solid #8d6c3c;\n  min-height: 40px;\n  padding: 10px 16px;\n}\n\n#intro-cine button:hover {\n  color: #fff;\n  border-color: #e2c18b;\n  outline: none;\n  box-shadow: 0 0 0 2px #e2c18b55;\n}\n\n#intro-cine button:focus {\n  color: #fff;\n  border-color: #e2c18b;\n  outline: none;\n  box-shadow: 0 0 0 2px #e2c18b55;\n}\n\n#intro-cine .ic-skip kbd {\n  color: #c9b089;\n  border: 1px solid #8d6c3c;\n  margin-left: 8px;\n  padding: 1px 4px;\n  font: 11px system-ui, sans-serif;\n}\n\n#intro-cine .ic-hint {\n  color: #a5947a;\n  text-shadow: 0 1px 3px #000;\n  pointer-events: none;\n  font: 12px system-ui, sans-serif;\n  position: absolute;\n  top: calc(14px + 48px);\n  right: 14px;\n}\n\n#intro-cine .ic-loading {\n  color: #a5947a;\n  font-style: italic;\n  position: absolute;\n  top: 50%;\n  left: 50%;\n  transform: translate(-50%, -50%);\n}\n\n#intro-cine.ic-ready .ic-loading {\n  display: none;\n}\n\n#intro-cine.ic-render {\n  cursor: none;\n}\n\n#intro-cine.ic-render .ic-top, #intro-cine.ic-render .ic-hint {\n  display: none;\n}\n\n#intro-cine.ic-out {\n  opacity: 0;\n  transition: opacity .5s;\n}\n\n#intro-cine.ic-nudge .ic-skip {\n  animation: .9s 2 ic-nudge;\n}\n\n@keyframes ic-nudge {\n  50% {\n    color: #fff;\n    border-color: #f3d79c;\n    box-shadow: 0 0 0 3px #e2c18b88;\n  }\n}\n\n@media (max-height: 620px) {\n  #intro-cine button {\n    min-height: 36px;\n    padding: 8px 12px;\n    font-size: 13px;\n  }\n\n  #intro-cine .ic-hint {\n    display: none;\n  }\n\n  #intro-cine .ic-sub {\n    width: 90vw;\n    bottom: 28px;\n  }\n}\n\n@media (max-width: 700px) {\n  #intro-cine .ic-hint {\n    display: none;\n  }\n\n  #intro-cine .ic-chapter {\n    max-width: 40vw;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  #intro-cine.ic-out {\n    transition: none;\n  }\n}\n#intro-cine .ic-top > * + *{margin-left:8px}";
  function ensureStyle() {
    if (doc.getElementById("intro-cine-style")) return;
    const st = doc.createElement("style");
    st.id = "intro-cine-style";
    st.textContent = CSS;
    doc.head.append(st);
  }
  const storage = () => {
    try {
      return globalThis.localStorage;
    } catch {
      return null;
    }
  };
  const LANG_KEY = C.PROLOGUE.langKey;
  const SKIP_GRACE = 600;
  C.CINEMATIC_SKIP_GRACE = SKIP_GRACE;
  function savedLevels() {
    var _a2;
    try {
      const shared = JSON.parse(((_a2 = storage()) == null ? void 0 : _a2.getItem((C.SAVE_KEY || "the-cleric-bellhollow-v1") + "-settings")) || "null");
      return C.titleSoundSettings ? C.titleSoundSettings(null, shared) : shared || {};
    } catch {
      return {};
    }
  }
  C.cinematicSavedLevels = savedLevels;
  function currentLang(forced) {
    var _a2, _b, _c;
    if (forced === "fi" || forced === "en") return forced;
    let stored = null;
    try {
      stored = (_a2 = storage()) == null ? void 0 : _a2.getItem(LANG_KEY);
    } catch {
    }
    return C.prologueLang({ stored, languages: ((_b = globalThis.navigator) == null ? void 0 : _b.languages) || ((_c = globalThis.navigator) == null ? void 0 : _c.language) });
  }
  const renderParam = () => {
    var _a2, _b;
    if (!((_a2 = globalThis.navigator) == null ? void 0 : _a2.webdriver)) return false;
    try {
      return new URLSearchParams(((_b = globalThis.location) == null ? void 0 : _b.search) || "").get("cinematic-render") === "1";
    } catch {
      return false;
    }
  };
  let webpOk = null;
  function supportsWebp() {
    if (globalThis.__ios12) return false;
    if (webpOk !== null) return webpOk;
    if (typeof document === "undefined") return true;
    try {
      const c = document.createElement("canvas");
      if (typeof (c == null ? void 0 : c.toDataURL) !== "function") return true;
      c.width = c.height = 1;
      const data = c.toDataURL("image/webp");
      webpOk = typeof data === "string" && data.indexOf("data:image/webp") === 0;
    } catch {
      webpOk = true;
    }
    return webpOk;
  }
  C.stillJpgUrl = (url) => String(url).replace(/^assets\/intro\/(.*)\.webp$/, "assets/intro-jpg/$1.jpg");
  C.stillUrl = (url) => supportsWebp() ? url : C.stillJpgUrl(url);
  function loadImage(url) {
    const src = C.stillUrl(url);
    return new Promise((ok, no) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => (img.decode ? img.decode().catch(() => {
      }) : Promise.resolve()).then(() => ok(img));
      img.onerror = () => no(new Error("still " + src));
      img.src = src;
    });
  }
  function loadAudio(url) {
    var _a2;
    return fetch(((_a2 = C.audioUrl) == null ? void 0 : _a2.call(C, url)) || url).then((r) => {
      if (!r.ok) throw new Error("narration " + url + " " + r.status);
      return r.blob();
    });
  }
  function preload(tl, ms = 8e3, stillsToo = true) {
    const a = cinematicAssets(tl), ids = [...new Set(tl.shots.map((s) => s.still))];
    const all = Promise.all([
      stillsToo ? Promise.all(ids.map((id, i) => loadImage(a.stills[i]).then((img) => [id, img]))) : Promise.resolve([]),
      Promise.all(tl.audio.map((x) => loadAudio(x.file).then((blob) => [x.file, blob])))
    ]);
    let timer;
    const late = new Promise((_, no) => timer = setTimeout(() => no(new Error("timeout")), ms));
    return Promise.race([all, late]).finally(() => clearTimeout(timer));
  }
  function play(opts = {}) {
    var _a2, _b, _c, _d;
    const { pilgrim = {}, onDone = () => {
    }, sound } = opts;
    const render = !!opts.render || renderParam();
    if (opts.cards) return playCards(opts);
    if (((_a2 = globalThis.navigator) == null ? void 0 : _a2.webdriver) && !globalThis.ClericCinematicForce && !render) return playCards(opts);
    // The opening film is in English unless the player switches it with the language button.
    let lang = opts.lang === "fi" || opts.lang === "en" ? opts.lang : "en";
    const reduced = !render && !!((_b = globalThis.matchMedia) == null ? void 0 : _b.call(globalThis, "(prefers-reduced-motion: reduce)").matches);
    let tl = cinematicTimeline(lang, pilgrim);
    ensureStyle();
    (_c = doc.getElementById("intro-cine")) == null ? void 0 : _c.remove();
    const d = doc.createElement("dialog");
    d.id = "intro-cine";
    d.setAttribute("aria-label", pick(TEXT.subtitle, lang));
    if (render) d.classList.add("ic-render");
    d.innerHTML = '<canvas aria-hidden="true"></canvas><div class="ic-title"><span class="ic-eyebrow"></span><h1></h1><span class="ic-rule"></span><p></p></div><div class="ic-chapter"></div><div class="ic-sub" aria-live="polite"><p></p></div><div class="ic-top"><button type="button" class="ic-lang"></button><button type="button" class="ic-skip"></button></div><div class="ic-hint"></div><div class="ic-loading"></div>';
    const $ = (s) => d.querySelector(s), canvas = $("canvas"), ctx = canvas.getContext("2d");
    let images = {}, blobs = {}, started = false, raf = 0, t0 = 0, lastT = 0, shown = { sub: null, chapter: null, title: null };
    const voices = [];
    function texts() {
      var _a3, _b2;
      d.lang = lang;
      $(".ic-eyebrow").textContent = pick(TEXT.eyebrow, lang);
      $("h1").textContent = pick(TEXT.title, lang);
      $(".ic-title p").textContent = pick(TEXT.subtitle, lang);
      $(".ic-skip").innerHTML = pick(TEXT.skip, lang) + "<kbd>Esc</kbd>";
      const ui = C.PROLOGUE.ui[lang];
      $(".ic-lang").textContent = ui.lang;
      $(".ic-lang").setAttribute("aria-label", ui.langLabel);
      $(".ic-lang").setAttribute("lang", lang === "fi" ? "en" : "fi");
      $(".ic-hint").textContent = (_b2 = (_a3 = C.say) == null ? void 0 : _a3.call(C, pick(TEXT.hint, lang))) != null ? _b2 : pick(TEXT.hint, lang);
      $(".ic-loading").textContent = pick(TEXT.loading, lang);
      shown = { sub: null, chapter: null, title: null };
    }
    function size() {
      const dpr = render || globalThis.__ios12 ? 1 : Math.min(2, globalThis.devicePixelRatio || 1), w = Math.max(1, d.clientWidth || globalThis.innerWidth || 1280), h = Math.max(1, d.clientHeight || globalThis.innerHeight || 720);
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
      return { w, h, dpr };
    }
    function draw(t) {
      var _a3;
      lastT = t;
      const f = cinematicFrame(tl, t, { reduced }), { w, h, dpr } = size();
      if (lazy) wantStills(f.layers || []);
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintCinematic(ctx, f, images, w, h, { reduced });
      }
      run.at(f.card);
      $(".ic-title").style.opacity = (f.title * f.light).toFixed(3);
      const sub = ((_a3 = f.sub) == null ? void 0 : _a3.text) || "";
      if (shown.sub !== sub) $(".ic-sub p").textContent = shown.sub = sub;
      $(".ic-sub p").style.opacity = sub ? f.sub.alpha.toFixed(3) : "0";
      $(".ic-sub p").style.visibility = sub ? "visible" : "hidden";
      const ch = f.chapter ? ["I", "II", "III", "IV", "V", "VI"][f.chapter.index] + " \xB7 " + f.chapter.text : "";
      if (shown.chapter !== ch) $(".ic-chapter").textContent = shown.chapter = ch;
      $(".ic-chapter").style.opacity = ch ? (f.chapter.alpha * f.light).toFixed(3) : "0";
      return f;
    }
    function voiceFor(cue) {
      var _a3, _b2, _c2;
      const el = new Audio();
      el.preload = "auto";
      el.src = URL.createObjectURL(blobs[cue.file]);
      let node = null;
      try {
        if ((sound == null ? void 0 : sound.ctx) && ((_a3 = sound.groups) == null ? void 0 : _a3.voices)) {
          node = sound.ctx.createMediaElementSource(el);
          node.connect(sound.groups.voices);
        }
      } catch {
        node = null;
      }
      if (!node) {
        const s = (sound == null ? void 0 : sound.settings) || savedLevels();
        el.volume = Math.max(0, Math.min(1, ((_b2 = s.master) != null ? _b2 : 0.7) * ((_c2 = s.voices) != null ? _c2 : 0.8) * 1.4));
      }
      return { cue, el, node, playing: false };
    }
    async function playBuffer(v, late) {
      var _a3, _b2;
      const at = (_a3 = sound == null ? void 0 : sound.ctx) == null ? void 0 : _a3.currentTime;
      if (at === void 0 || sound.ctx.state !== "running" || !((_b2 = sound.groups) == null ? void 0 : _b2.voices) || run.done) return;
      try {
        const buffer = await sound.ctx.decodeAudioData(await blobs[v.cue.file].arrayBuffer());
        const offset = Math.max(0, late) + (sound.ctx.currentTime - at);
        if (run.done || offset >= buffer.duration) return;
        v.source = sound.ctx.createBufferSource();
        v.source.buffer = buffer;
        v.source.connect(sound.groups.voices);
        v.source.start(0, offset);
      } catch {
      }
    }
    function sync(t) {
      var _a3, _b2;
      for (const v of voices) {
        if (v.playing || t < v.cue.start || t > v.cue.start + v.cue.ms) continue;
        v.playing = true;
        try {
          const late = (t - v.cue.start) / 1e3;
          if (late > 0.35) v.el.currentTime = late;
          (_b2 = (_a3 = v.el.play()) == null ? void 0 : _a3.catch) == null ? void 0 : _b2.call(_a3, () => playBuffer(v, late));
        } catch {
        }
      }
    }
    function duck(on) {
      var _a3;
      try {
        if ((sound == null ? void 0 : sound.ctx) && sound.musicDuck) sound.musicDuck.gain.setTargetAtTime(on ? 0.55 : 1, sound.ctx.currentTime, 0.4);
        if (!on) (_a3 = sound == null ? void 0 : sound._mix) == null ? void 0 : _a3.call(sound);
      } catch {
      }
    }
    function stopSound() {
      var _a3, _b2, _c2;
      for (const v of voices) {
        try {
          v.el.pause();
          (_a3 = v.source) == null ? void 0 : _a3.stop();
          (_b2 = v.node) == null ? void 0 : _b2.disconnect();
          URL.revokeObjectURL(v.el.src);
        } catch {
        }
      }
      duck(false);
      if (opts.restoreScene) (_c2 = sound == null ? void 0 : sound.scene) == null ? void 0 : _c2.call(sound, null);
    }
    function frame(now) {
      if (run.done) return;
      if (!t0) t0 = now;
      const t = now - t0;
      draw(t);
      sync(t);
      if (t >= tl.duration) return run.finish(false);
      raf = globalThis.requestAnimationFrame(frame);
    }
    const run = CinematicRun({
      lang,
      onDone(result) {
        var _a3, _b2;
        (_a3 = globalThis.cancelAnimationFrame) == null ? void 0 : _a3.call(globalThis, raf);
        (_b2 = globalThis.removeEventListener) == null ? void 0 : _b2.call(globalThis, "resize", resize);
        stopSound();
        const close = () => {
          for (const k of Object.keys(images)) {
            try {
              images[k].src = "";
            } catch {
            }
          }
          images = {};
          blobs = {};
          try {
            if (canvas) {
              canvas.width = 0;
              canvas.height = 0;
            }
          } catch {
          }
          if (d.open) d.close();
          d.remove();
          if (render) delete globalThis.__cineSeek;
          onDone(result);
        };
        if (reduced || render || !started) return close();
        d.classList.add("ic-out");
        setTimeout(close, 480);
      }
    });
    const resize = () => started && draw(lastT);
    function fallback(why) {
      var _a3, _b2;
      if (run.done) return;
      (_a3 = console.warn) == null ? void 0 : _a3.call(console, "Intro cinematic unavailable (" + ((why == null ? void 0 : why.message) || why) + "): showing the prologue cards.");
      (_b2 = globalThis.removeEventListener) == null ? void 0 : _b2.call(globalThis, "resize", resize);
      if (d.open) d.close();
      d.remove();
      const cards = playCards({ ...opts, onDone });
      run.cards = cards;
      run.skip = () => cards.skip();
      run.finish = (skipped) => cards.finish(skipped);
    }
    $(".ic-skip").onclick = (e) => {
      var _a3;
      e.stopPropagation();
      (_a3 = sound == null ? void 0 : sound.play) == null ? void 0 : _a3.call(sound, "ui");
      run.skip();
    };
    $(".ic-lang").onclick = (e) => {
      var _a3;
      e.stopPropagation();
      lang = lang === "fi" ? "en" : "fi";
      run.lang = lang;
      try {
        (_a3 = storage()) == null ? void 0 : _a3.setItem(LANG_KEY, lang);
      } catch {
      }
      tl = cinematicTimeline(lang, pilgrim);
      texts();
      if (started) draw(lastT);
    };
    const clock = () => {
      var _a3, _b2, _c2;
      return (_c2 = (_b2 = (_a3 = globalThis.performance) == null ? void 0 : _a3.now) == null ? void 0 : _b2.call(_a3)) != null ? _c2 : Date.now();
    }, opened = clock(), early = () => clock() - opened < SKIP_GRACE;
    d.addEventListener("click", (e) => {
      if (e.target.closest("button") || render) return;
      d.classList.remove("ic-nudge");
      void d.offsetWidth;
      d.classList.add("ic-nudge");
      $(".ic-skip").focus();
    });
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      if (!render && !early()) run.skip();
    });
    d.addEventListener("keydown", (e) => {
      var _a3, _b2;
      e.stopPropagation();
      if (render) return;
      const onLang = (_b2 = (_a3 = e.target) == null ? void 0 : _a3.closest) == null ? void 0 : _b2.call(_a3, ".ic-lang");
      if (e.key === "Escape" || (e.key === "Enter" || e.key === " ") && !onLang) {
        e.preventDefault();
        if (e.repeat || early()) return;
        run.skip();
      }
    });
    d.addEventListener("keyup", (e) => e.stopPropagation());
    texts();
    doc.body.append(d);
    if (d.showModal) d.showModal();
    else d.setAttribute("open", "");
    $(".ic-skip").focus();
    (_d = globalThis.addEventListener) == null ? void 0 : _d.call(globalThis, "resize", resize);
    d._run = run;
    run.timeline = () => tl;
    run.seek = (ms) => {
      var _a3, _b2, _c2;
      if (!started || render || run.done) return false;
      t0 = ((_c2 = (_b2 = (_a3 = globalThis.performance) == null ? void 0 : _a3.now) == null ? void 0 : _b2.call(_a3)) != null ? _c2 : 0) - ms;
      for (const v of voices) {
        v.playing = false;
        try {
          v.el.pause();
        } catch {
        }
      }
      draw(ms);
      return true;
    };
    const lazy = !!globalThis.__ios12 && !render;
    const stillIds = [...new Set(tl.shots.map((s) => s.still))];
    const wanted = /* @__PURE__ */ new Set(), loadingStill = /* @__PURE__ */ new Set();
    function releaseStill(id) {
      const img = images[id];
      if (!img) return;
      try {
        img.width = 0;
        img.height = 0;
      } catch {
      }
      try {
        img.src = "";
      } catch {
      }
      delete images[id];
    }
    function wantStills(layers) {
      if (!lazy || run.done) return;
      const keep = new Set(layers.map((l) => l.still));
      const last = layers.length ? stillIds.indexOf(layers[layers.length - 1].still) : -1;
      if (last >= 0 && stillIds[last + 1]) keep.add(stillIds[last + 1]);
      if (!layers.length && stillIds[0]) keep.add(stillIds[0]);
      for (const id of keep) {
        wanted.add(id);
        if (images[id] || loadingStill.has(id)) continue;
        loadingStill.add(id);
        loadImage(BASE + STILLS[id]).then((img) => {
          loadingStill.delete(id);
          if (run.done || !wanted.has(id)) {
            try {
              img.src = "";
            } catch {
            }
            return;
          }
          images[id] = img;
        }, () => {
          loadingStill.delete(id);
        });
      }
      for (const id of Object.keys(images)) if (!keep.has(id)) {
        wanted.delete(id);
        releaseStill(id);
      }
      for (const id of [...wanted]) if (!keep.has(id)) wanted.delete(id);
    }
    preload(tl, render ? 3e4 : opts.timeout || 8e3, !lazy).then(
      ([imgs, files]) => {
        var _a3;
        if (run.done) return;
        images = Object.fromEntries(imgs);
        blobs = Object.fromEntries(files);
        started = true;
        d.classList.add("ic-ready");
        if (render) {
          globalThis.__cineSeek = (ms) => {
            var _a4;
            const f = draw(Math.max(0, ms));
            return { t: f.t, card: f.card, sub: ((_a4 = f.sub) == null ? void 0 : _a4.text) || "", done: f.done };
          };
          globalThis.__cineInfo = () => ({ duration: tl.duration, audio: tl.audio, subs: tl.subs, lang });
          draw(0);
          return;
        }
        if (opts.restoreScene) (_a3 = sound == null ? void 0 : sound.scene) == null ? void 0 : _a3.call(sound, "title");
        for (const cue of tl.audio) voices.push(voiceFor(cue));
        duck(true);
        raf = globalThis.requestAnimationFrame(frame);
      },
      fallback
    );
    return run;
  }
  C.IntroCinematic = { play, playCards, preload };
  C.Prologue.play = play;
  C.Prologue.playCards = playCards;
  const title = (_a = doc.getElementById) == null ? void 0 : _a.call(doc, "title-prologue");
  if (title) title.onclick = () => play({});
})();
