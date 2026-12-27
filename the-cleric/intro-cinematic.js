'use strict';
// v0.35 "The road to Bellhollow": the intro cinematic.
//
// The prologue's six cards told as a short film made from the game itself: stills
// rendered by the game's own renderer (tools/make-intro-stills.js) move slowly
// (pan and zoom), cross-fade, and carry drifting fog, motes and embers, a vignette,
// a title card and subtitles of the prologue text. English narration (Chatterbox
// TTS, default voice, tools/make-intro-narration.js) plays over the title music
// that the creation screen already plays. Subtitles follow the prologue's language
// (English, or Finnish) and its language button.
//
// It wraps `C.Prologue.play` (prologue.js): a new pilgrimage, the title screen's
// Prologue button and Settings' "Watch the prologue" now open the cinematic, which
// hands over exactly like the cards (`onDone({ skipped, at, lang })`, then
// `Game#prologueHandoff`, the save's `flags.prologueSeen`). If a still or a
// narration file cannot be loaded, the text cards play instead. Esc, Enter, Space or
// a click skips at any moment. With prefers-reduced-motion the stills stand still,
// cut instead of fading and carry no particles; the subtitles are the same.
//
// The picture is a pure function of time (`C.cinematicFrame`), so a render mode
// (`?cinematic-render=1`, or `play({ render: true })`) can step it with
// `window.__cineSeek(ms)` and a headless browser can record it frame by frame
// (tools/render-intro-video.js). Node-safe at load: the DOM part only runs when
// `document` exists.
(() => {
  const C = globalThis.Cleric;
  const REVISION = 1;
  const BASE = 'assets/intro/';

  // ------------------------------------------------------------------ the data
  // Each still is a 1920x1080 render of a place in the game (see the tool above).
  const STILLS = {
    valley: 'still-valley.webp',
    tower: 'still-tower.webp',
    chapel: 'still-chapel.webp',
    oath: 'still-oath.webp',
    northroad: 'still-northroad.webp',
    procession: 'still-procession.webp',
    hospice: 'still-hospice.webp',
    letterroad: 'still-letterroad.webp',
    arrival: 'still-arrival.webp',
    square: 'still-square.webp'
  };
  // The shots of each card: which still, where the camera starts and ends
  // ({ z: zoom >= 1, x, y: the focus as a fraction of the still }) and the overlay
  // (fog, night fog, motes, embers). A card's time is shared by its shots.
  const SHOTS = {
    title: [{ still: 'tower', from: { z: 1.22, x: 0.5, y: 0.42 }, to: { z: 1.12, x: 0.5, y: 0.47 }, fx: 'night' }],
    valley: [
      { still: 'valley', from: { z: 1.14, x: 0.42, y: 0.56 }, to: { z: 1.0, x: 0.5, y: 0.5 }, fx: 'motes' },
      { still: 'tower', from: { z: 1.04, x: 0.5, y: 0.55 }, to: { z: 1.16, x: 0.5, y: 0.42 }, fx: 'motes' }
    ],
    covenant: [
      { still: 'chapel', from: { z: 1.0, x: 0.5, y: 0.5 }, to: { z: 1.14, x: 0.52, y: 0.44 }, fx: 'embers' },
      { still: 'oath', from: { z: 1.16, x: 0.5, y: 0.5 }, to: { z: 1.04, x: 0.5, y: 0.5 }, fx: 'embers' }
    ],
    toll: [
      { still: 'northroad', from: { z: 1.02, x: 0.5, y: 0.62 }, to: { z: 1.14, x: 0.5, y: 0.4 }, fx: 'night' },
      { still: 'procession', from: { z: 1.14, x: 0.44, y: 0.5 }, to: { z: 1.04, x: 0.56, y: 0.5 }, fx: 'night' }
    ],
    pupil: [{ still: 'hospice', from: { z: 1.16, x: 0.5, y: 0.46 }, to: { z: 1.02, x: 0.5, y: 0.52 }, fx: 'embers' }],
    letter: [{ still: 'letterroad', from: { z: 1.02, x: 0.38, y: 0.5 }, to: { z: 1.14, x: 0.6, y: 0.48 }, fx: 'fog' }],
    arrival: [
      { still: 'arrival', from: { z: 1.16, x: 0.5, y: 0.62 }, to: { z: 1.04, x: 0.5, y: 0.5 }, fx: 'fog' },
      { still: 'square', from: { z: 1.04, x: 0.5, y: 0.52 }, to: { z: 1.14, x: 0.5, y: 0.46 }, fx: 'motes' }
    ]
  };
  // The English narration, one file per card. `ms` is the file's length and `cues`
  // each spoken sentence's [start, end] inside it, measured by
  // tools/make-intro-narration.js build (do not edit by hand).
  const NARRATION = {
    valley: { file: 'narration-valley.ogg', ms: 8600, cues: [[0, 2701], [3401, 8514]] },
    covenant: { file: 'narration-covenant.ogg', ms: 12500, cues: [[0, 7612], [8312, 12474]] },
    toll: { file: 'narration-toll.ogg', ms: 11500, cues: [[0, 3870], [4570, 8709], [9409, 11431]] },
    pupil: { file: 'narration-pupil.ogg', ms: 6800, cues: [[0, 3749], [4449, 6775]] },
    letter: { file: 'narration-letter.ogg', ms: 11100, cues: [[0, 1318], [2018, 4016], [4716, 6583], [7283, 8285], [8985, 11026]] },
    arrival: { file: 'narration-arrival.ogg', ms: 6900, cues: [[0, 1259], [1959, 4222], [4922, 6898]] }
  };
  // Milliseconds. lead: from a card's first picture to its first word; tail: after
  // its last word; fade: a cross-fade; outro: the last fade to black.
  const TIMING = { title: 6500, lead: 1100, tail: 1500, minCard: 6500, fade: 1300, outro: 2600, subFade: 220, chapter: 3800 };
  const TEXT = {
    eyebrow: { en: 'A VILLAGE BOUND BY A BROKEN COVENANT', fi: 'RIKOTUN LIITON SITOMA KYLÄ' },
    title: { en: 'THE CLERIC', fi: 'THE CLERIC' },
    subtitle: { en: 'The road to Bellhollow', fi: 'Tie Bellhollowiin' },
    skip: { en: 'Ohita / Skip', fi: 'Ohita / Skip' },
    hint: { en: 'Esc, Enter or Space skips', fi: 'Esc, Enter tai välilyönti ohittaa' },
    loading: { en: 'The road to Bellhollow…', fi: 'Tie Bellhollowiin…' }
  };
  const pick = (o, lang) => (o && (o[lang] ?? o.en)) || '';

  /** A card's text cut into sentences (a closing quote stays with its sentence). */
  function sentencesOf(text) {
    return String(text)
      // (No lookbehind: Safari has it only from 16.4, and this file would not parse before.)
      .replace(/([.!?][”"’]?)\s+(?=[“"”A-ZÄÖÅ])/g, '$1\n')
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
  }
  /** Long sentences become two subtitles, cut at the comma or colon nearest the middle. */
  function subtitleChunks(sentence, max = 96) {
    if (sentence.length <= max) return [sentence];
    const mid = sentence.length / 2;
    let best = -1;
    for (const m of sentence.matchAll(/[,:;] /g)) if (best < 0 || Math.abs(m.index - mid) < Math.abs(best - mid)) best = m.index;
    if (best < 12 || best > sentence.length - 12) return [sentence];
    return [sentence.slice(0, best + 1).trim(), sentence.slice(best + 1).trim()];
  }
  /** Splits [start, end] among texts by length (at least 1 character each). */
  function spread(texts, start, end) {
    const total = texts.reduce((n, t) => n + Math.max(1, t.length), 0);
    let at = start;
    return texts.map(text => {
      const d = ((end - start) * Math.max(1, text.length)) / total,
        cue = { text, start: Math.round(at), end: Math.round(at + d) };
      at += d;
      return cue;
    });
  }

  /**
   * The whole film for one language and pilgrim: shots, subtitles, chapter titles
   * and narration cues in milliseconds. Pure; the same for the game and the video.
   */
  function cinematicTimeline(lang = 'en', pilgrim = {}, narration = NARRATION) {
    // Review r1 #6: the narration was recorded from the generic cards ("The letter
    // found you on the road."), so the film's subtitles use the generic text too and
    // never say something the voice does not. The personal lead stays on the cards.
    void pilgrim;
    const cards = C.prologueCards(lang, {}),
      T = TIMING,
      shots = [],
      subs = [],
      chapters = [],
      audio = [],
      cardSpans = [];
    const addShots = (list, start, end, card) => {
      const n = list.length,
        span = (end - start + T.fade * (n - 1)) / n;
      list.forEach((s, i) => {
        const a = start + i * (span - T.fade);
        shots.push({ card, still: s.still, from: s.from, to: s.to, fx: s.fx, start: Math.round(a), end: Math.round(a + span + T.fade) });
      });
    };
    addShots(SHOTS.title, 0, T.title, 'title');
    let t = T.title - T.fade;
    cards.forEach((card, i) => {
      const nar = narration[card.id] || { ms: 0, cues: [] },
        speech = Math.max(nar.ms, 0),
        length = Math.max(T.minCard, T.lead + speech + T.tail),
        start = t,
        end = t + length,
        voice = start + T.lead;
      cardSpans.push({ id: card.id, index: i, title: card.title, start, end });
      addShots(SHOTS[card.id] || SHOTS.valley, start, end + (i < cards.length - 1 ? T.fade : 0), card.id);
      chapters.push({ card: card.id, text: card.title, index: i, start: start + 400, end: start + 400 + T.chapter });
      if (nar.file) audio.push({ card: card.id, file: BASE + nar.file, start: voice, ms: nar.ms });
      // Subtitles: one per spoken sentence where the language's sentences match the
      // narration's; otherwise spread over the speech by length.
      const said = sentencesOf(card.text),
        cues = nar.cues || [],
        span = cues.length ? [cues[0][0], cues.at(-1)[1]] : [0, Math.max(speech, length - T.lead - T.tail)];
      const timed =
        lang === 'en' && cues.length === said.length
          ? said.flatMap((s, k) => spread(subtitleChunks(s), voice + cues[k][0], voice + cues[k][1]))
          : spread(said.flatMap(s => subtitleChunks(s)), voice + span[0], voice + span[1]);
      // Each subtitle stays up until just before the next one (reading time).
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

  const clamp01 = n => Math.max(0, Math.min(1, n));
  const ease = n => n * n * (3 - 2 * n);
  // 0 -> 1 -> 0 envelope with `fade` ms ramps.
  const envelope = (t, start, end, fade) => clamp01(Math.min((t - start) / fade, (end - t) / fade));

  /**
   * What is on screen at `t` ms: the shots with their opacity and camera, the
   * overlay effects, the title's and chapter's opacity, the subtitle, and the fade
   * to black. `reduced` (prefers-reduced-motion): still cameras, cuts, no particles.
   */
  function cinematicFrame(tl, t, { reduced = false } = {}) {
    const T = TIMING,
      layers = [];
    for (const s of tl.shots) {
      if (t < s.start || t > s.end) continue;
      const k = clamp01((t - s.start) / Math.max(1, s.end - s.start)),
        e = ease(k),
        cam = reduced
          ? { z: 1, x: (s.from.x + s.to.x) / 2, y: (s.from.y + s.to.y) / 2 }
          : { z: s.from.z + (s.to.z - s.from.z) * e, x: s.from.x + (s.to.x - s.from.x) * e, y: s.from.y + (s.to.y - s.from.y) * e };
      const alpha = reduced ? 1 : clamp01((t - s.start) / T.fade);
      layers.push({ still: s.still, card: s.card, fx: s.fx, alpha, ...cam });
    }
    // Reduced motion: only the newest shot (a cut, no cross-fade).
    const shown = reduced ? layers.slice(-1) : layers;
    const first = tl.shots[0],
      fromBlack = reduced ? 1 : clamp01((t - first.start) / T.fade),
      toBlack = reduced ? (t >= tl.duration - T.outro / 2 ? 0 : 1) : clamp01((tl.duration - t) / T.outro);
    const sub = tl.subs.find(s => t >= s.start && t < s.end) || null,
      chapter = tl.chapters.find(c => t >= c.start && t < c.end) || null,
      card = tl.cards.findLast(c => t >= c.start) || null; // the outro belongs to the last card
    return {
      t,
      layers: shown,
      fx: shown.length ? shown.at(-1).fx : null,
      light: Math.min(fromBlack, toBlack),
      title: reduced ? (t >= tl.title.start && t < tl.title.end ? 1 : 0) : envelope(t, tl.title.start, tl.title.end, 900),
      sub: sub && { text: sub.text, alpha: reduced ? 1 : envelope(t, sub.start, sub.end, T.subFade) },
      chapter: chapter && { text: chapter.text, index: chapter.index, alpha: reduced ? 1 : envelope(t, chapter.start, chapter.end, 700) },
      card: card ? card.index : -1,
      done: t >= tl.duration
    };
  }

  /** Every file the film needs (stills and narration), relative to dist/. */
  function cinematicAssets(tl = cinematicTimeline('en')) {
    const stills = [...new Set(tl.shots.map(s => s.still))].map(id => BASE + STILLS[id]);
    return { stills, narration: tl.audio.map(a => a.file) };
  }

  /** Like PrologueRun: `skip()`/`finish()` call onDone exactly once. */
  function CinematicRun({ onDone = () => {}, lang = 'en', count = 6 } = {}) {
    let done = false,
      card = 0;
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

  // ------------------------------------------------------------------ the overlay painters
  const hash = n => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  /** Draws one still with its camera into the canvas (cover fit, then zoom). */
  function drawStill(c, img, w, h, cam) {
    const iw = img.naturalWidth || img.width,
      ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const cover = Math.max(w / iw, h / ih) * cam.z,
      sw = w / cover,
      sh = h / cover,
      sx = Math.max(0, Math.min(iw - sw, cam.x * iw - sw / 2)),
      sy = Math.max(0, Math.min(ih - sh, cam.y * ih - sh / 2));
    c.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }
  /** Fog banks, night mist, dust motes or rising embers: deterministic in t. */
  function drawFx(c, kind, w, h, t, alpha) {
    if (!kind || alpha <= 0) return;
    const s = t / 1000,
      m = Math.min(w, h);
    c.save();
    if (kind === 'fog' || kind === 'night') {
      const tint = kind === 'night' ? '150,170,175' : '190,180,160';
      for (let i = 0; i < 7; i++) {
        const r = m * (0.35 + hash(i * 3.3) * 0.35),
          x = ((hash(i) * 1.6 - 0.3) * w + s * (14 + hash(i * 5) * 22) * (i % 2 ? 1 : -0.6)) % (w + r * 2),
          y = h * (0.45 + hash(i * 7.7) * 0.5) + Math.sin(s * 0.3 + i) * m * 0.02,
          xx = x < -r ? x + w + r * 2 : x;
        const g = c.createRadialGradient(xx, y, 0, xx, y, r);
        g.addColorStop(0, `rgba(${tint},${(0.1 + hash(i * 9) * 0.07) * alpha})`);
        g.addColorStop(1, `rgba(${tint},0)`);
        c.fillStyle = g;
        c.fillRect(xx - r, y - r, r * 2, r * 2);
      }
    }
    if (kind === 'motes' || kind === 'night' || kind === 'fog') {
      const n = kind === 'motes' ? 46 : 24;
      for (let i = 0; i < n; i++) {
        const sp = 6 + hash(i * 1.9) * 12,
          x = (hash(i * 4.1) * w + s * sp + Math.sin(s * 0.7 + i) * 14) % w,
          y = (hash(i * 6.7) * h - s * sp * 0.4 + h * 4) % h,
          tw = 0.45 + 0.55 * Math.sin(s * (0.8 + hash(i) * 1.4) + i * 2);
        c.globalAlpha = alpha * 0.35 * tw;
        c.fillStyle = kind === 'motes' ? '#f0dcae' : '#cfe0dc';
        const r = (1 + hash(i * 8.3) * 1.6) * (m / 720);
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (kind === 'embers') {
      for (let i = 0; i < 40; i++) {
        const life = 5 + hash(i * 2.2) * 5,
          k = ((s + hash(i) * life) % life) / life,
          x = hash(i * 3.7) * w + Math.sin(k * 6 + i) * m * 0.03,
          y = h * (1.02 - k * (0.7 + hash(i * 5.1) * 0.4)),
          r = (1.2 + hash(i * 4.4) * 1.8) * (m / 720) * (1 - k * 0.6);
        c.globalAlpha = alpha * Math.sin(k * Math.PI) * 0.75;
        const g = c.createRadialGradient(x, y, 0, x, y, r * 4);
        g.addColorStop(0, '#ffd58a');
        g.addColorStop(0.3, 'rgba(240,150,60,0.55)');
        g.addColorStop(1, 'rgba(240,120,40,0)');
        c.fillStyle = g;
        c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
      }
    }
    c.restore();
  }
  function drawVignette(c, w, h) {
    const v = c.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.32, w / 2, h * 0.5, Math.max(w, h) * 0.72);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(3,2,2,0.72)');
    c.fillStyle = v;
    c.fillRect(0, 0, w, h);
    // The subtitles' shade.
    const b = c.createLinearGradient(0, h, 0, h * 0.62);
    b.addColorStop(0, 'rgba(4,3,2,0.78)');
    b.addColorStop(1, 'rgba(4,3,2,0)');
    c.fillStyle = b;
    c.fillRect(0, h * 0.62, w, h * 0.38);
  }
  /** Paints frame `f` (cinematicFrame) into a 2D context of w x h CSS pixels. */
  function paintCinematic(c, f, images, w, h, { reduced = false } = {}) {
    c.fillStyle = '#050403';
    c.fillRect(0, 0, w, h);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    for (const l of f.layers) {
      const img = images[l.still];
      if (!img) continue;
      c.globalAlpha = l.alpha;
      drawStill(c, img, w, h, l);
    }
    c.globalAlpha = 1;
    if (!reduced) drawFx(c, f.fx, w, h, f.t, 1);
    // The title card sits on a darker picture.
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

  // ------------------------------------------------------------------ the view
  const doc = globalThis.document;
  if (!doc?.createElement || !C.Prologue) return;
  const playCards = C.Prologue.play;
  const CSS =
    '#intro-cine{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#050403;color:#ecdcbc;overflow:hidden;font-family:var(--plate-serif,Georgia,serif);cursor:default}' +
    '#intro-cine::backdrop{background:#050403}' +
    '#intro-cine canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#intro-cine .ic-title{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);text-align:center;width:min(900px,90vw);pointer-events:none;opacity:0}' +
    '#intro-cine .ic-eyebrow{display:block;font:600 clamp(10px,1.35vh,15px)/1.3 system-ui,sans-serif;letter-spacing:.34em;color:#b99a62;margin-bottom:clamp(8px,1.8vh,18px)}' +
    '#intro-cine h1{margin:0;font-weight:400;font-size:clamp(40px,10vh,112px);line-height:1.2;letter-spacing:.14em;color:#e9cc93;text-shadow:0 4px 24px #000,0 0 2px #000}' +
    '#intro-cine .ic-title p{margin:clamp(10px,2vh,22px) 0 0;font-size:clamp(16px,2.6vh,28px);font-style:italic;color:#e3d3b2;text-shadow:0 2px 10px #000}' +
    '#intro-cine .ic-rule{display:block;width:min(260px,40vw);height:1px;margin:clamp(10px,2vh,20px) auto 0;background:linear-gradient(90deg,#0000,#b99a62,#0000)}' +
    '#intro-cine .ic-chapter{position:absolute;left:max(20px,3.2vw);top:max(18px,3.4vh);font:600 clamp(11px,1.5vh,16px)/1.3 system-ui,sans-serif;letter-spacing:.28em;color:#d9bd86;text-transform:uppercase;text-shadow:0 1px 6px #000,0 0 2px #000;opacity:0;pointer-events:none;max-width:52vw}' +
    '#intro-cine .ic-sub{position:absolute;left:50%;bottom:max(44px,7.5vh);transform:translateX(-50%);width:min(1100px,86vw);text-align:center;pointer-events:none}' +
    '#intro-cine .ic-sub p{display:inline;margin:0;font-size:clamp(17px,3.1vh,34px);line-height:1.45;color:#f3e6c9;text-shadow:0 2px 3px #000,0 0 12px #000,0 0 2px #000;opacity:0;-webkit-box-decoration-break:clone;box-decoration-break:clone;background:rgba(5,4,3,.38);padding:.06em .4em;border-radius:3px}' +
    '#intro-cine .ic-top{position:absolute;top:max(14px,2.2vh);right:max(14px,2vw);display:flex;gap:8px;z-index:2}' +
    '#intro-cine button{font:600 14px/1 var(--plate-serif,Georgia,serif);color:#efe1c4;background:#1d1510d9;border:1px solid #8d6c3c;padding:10px 16px;min-height:40px;cursor:pointer}' +
    '#intro-cine button:hover,#intro-cine button:focus-visible{border-color:#e2c18b;color:#fff;outline:none;box-shadow:0 0 0 2px #e2c18b55}' +
    '#intro-cine .ic-skip kbd{font:11px system-ui,sans-serif;border:1px solid #8d6c3c;padding:1px 4px;margin-left:8px;color:#c9b089}' +
    '#intro-cine .ic-hint{position:absolute;right:max(14px,2vw);top:calc(max(14px,2.2vh) + 48px);font:12px system-ui,sans-serif;color:#a5947a;text-shadow:0 1px 3px #000;pointer-events:none}' +
    '#intro-cine .ic-loading{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-style:italic;color:#a5947a}' +
    '#intro-cine.ic-ready .ic-loading{display:none}' +
    '#intro-cine.ic-render{cursor:none}#intro-cine.ic-render .ic-top,#intro-cine.ic-render .ic-hint{display:none}' +
    '#intro-cine.ic-out{transition:opacity .5s ease;opacity:0}' +
    '#intro-cine.ic-nudge .ic-skip{animation:ic-nudge .9s ease 2}' +
    '@keyframes ic-nudge{50%{border-color:#f3d79c;box-shadow:0 0 0 3px #e2c18b88;color:#fff}}' +
    '@media (max-height:620px){#intro-cine button{min-height:36px;padding:8px 12px;font-size:13px}#intro-cine .ic-hint{display:none}#intro-cine .ic-sub{bottom:28px;width:90vw}}' +
    '@media (max-width:700px){#intro-cine .ic-hint{display:none}#intro-cine .ic-chapter{max-width:40vw}}' +
    '@media (prefers-reduced-motion:reduce){#intro-cine.ic-out{transition:none}}';
  function ensureStyle() {
    if (doc.getElementById('intro-cine-style')) return;
    const st = doc.createElement('style');
    st.id = 'intro-cine-style';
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
  /** Skip keys pressed sooner than this after the film opens are ignored (review r1 #8). */
  const SKIP_GRACE = 600;
  C.CINEMATIC_SKIP_GRACE = SKIP_GRACE;
  /** The shared Settings copy's bus levels (review r1 #7), for a bare Audio element. */
  function savedLevels() {
    try {
      const shared = JSON.parse(storage()?.getItem((C.SAVE_KEY || 'the-cleric-bellhollow-v1') + '-settings') || 'null');
      return C.titleSoundSettings ? C.titleSoundSettings(null, shared) : shared || {};
    } catch {
      return {};
    }
  }
  C.cinematicSavedLevels = savedLevels;
  function currentLang(forced) {
    if (forced === 'fi' || forced === 'en') return forced;
    let stored = null;
    try {
      stored = storage()?.getItem(LANG_KEY);
    } catch {}
    return C.prologueLang({ stored, languages: globalThis.navigator?.languages || globalThis.navigator?.language });
  }
  // Review r1 #18: the frozen, skip-less render mode is for the video tool only
  // (headless automation); a player who types the parameter gets the normal film.
  const renderParam = () => {
    if (!globalThis.navigator?.webdriver) return false;
    try {
      return new URLSearchParams(globalThis.location?.search || '').get('cinematic-render') === '1';
    } catch {
      return false;
    }
  };
  let webpOk = null;
  function supportsWebp() {
    if (globalThis.__ios12) return false;
    if (webpOk !== null) return webpOk;
    if (typeof document === 'undefined') return true;
    try {
      const c = document.createElement('canvas');
      if (typeof c?.toDataURL !== 'function') return true;
      c.width = c.height = 1;
      const data = c.toDataURL('image/webp');
      webpOk = typeof data === 'string' && data.indexOf('data:image/webp') === 0;
    } catch {
      webpOk = true;
    }
    return webpOk;
  }
  C.stillJpgUrl = url => String(url).replace(/^assets\/intro\/(.*)\.webp$/, 'assets/intro-jpg/$1.jpg');
  C.stillUrl = url => (supportsWebp() ? url : C.stillJpgUrl(url));
  function loadImage(url) {
    const src = C.stillUrl(url);
    return new Promise((ok, no) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => ok(img));
      img.onerror = () => no(new Error('still ' + src));
      img.src = src;
    });
  }
  function loadAudio(url) {
    return fetch(C.audioUrl?.(url) || url).then(r => {
      if (!r.ok) throw new Error('narration ' + url + ' ' + r.status);
      return r.blob();
    });
  }
  /** Loads every still and narration file within `ms`, or rejects. */
  function preload(tl, ms = 8000, stillsToo = true) {
    const a = cinematicAssets(tl),
      ids = [...new Set(tl.shots.map(s => s.still))];
    const all = Promise.all([
      stillsToo ? Promise.all(ids.map((id, i) => loadImage(a.stills[i]).then(img => [id, img]))) : Promise.resolve([]),
      Promise.all(tl.audio.map(x => loadAudio(x.file).then(blob => [x.file, blob])))
    ]);
    let timer;
    const late = new Promise((_, no) => (timer = setTimeout(() => no(new Error('timeout')), ms)));
    return Promise.race([all, late]).finally(() => clearTimeout(timer));
  }

  /**
   * Plays the cinematic (or the cards when it cannot). Same options as the cards:
   * { pilgrim, onDone, sound }, plus `lang`, `render` (seekable, silent, for the
   * video) and `cards: true` (the text cards themselves). Returns the run.
   */
  function play(opts = {}) {
    const { pilgrim = {}, onDone = () => {}, sound } = opts;
    const render = !!opts.render || renderParam();
    if (opts.cards) return playCards(opts);
    // Headless automation sees neither (the cards skip themselves) unless a tool
    // asks for the cinematic; tools that set only ClericPrologueForce get the cards.
    if (globalThis.navigator?.webdriver && !globalThis.ClericCinematicForce && !render) return playCards(opts);
    // The opening film is in English unless the player switches it with the language button.
    let lang = opts.lang === 'fi' || opts.lang === 'en' ? opts.lang : 'en';
    const reduced = !render && !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let tl = cinematicTimeline(lang, pilgrim);
    ensureStyle();
    doc.getElementById('intro-cine')?.remove();
    const d = doc.createElement('dialog');
    d.id = 'intro-cine';
    d.setAttribute('aria-label', pick(TEXT.subtitle, lang));
    if (render) d.classList.add('ic-render');
    d.innerHTML =
      '<canvas aria-hidden="true"></canvas>' +
      '<div class="ic-title"><span class="ic-eyebrow"></span><h1></h1><span class="ic-rule"></span><p></p></div>' +
      '<div class="ic-chapter"></div>' +
      '<div class="ic-sub" aria-live="polite"><p></p></div>' +
      '<div class="ic-top"><button type="button" class="ic-lang"></button><button type="button" class="ic-skip"></button></div>' +
      '<div class="ic-hint"></div><div class="ic-loading"></div>';
    const $ = s => d.querySelector(s),
      canvas = $('canvas'),
      ctx = canvas.getContext('2d');
    let images = {},
      blobs = {},
      started = false,
      raf = 0,
      t0 = 0,
      lastT = 0,
      shown = { sub: null, chapter: null, title: null };
    const voices = [];
    function texts() {
      d.lang = lang;
      $('.ic-eyebrow').textContent = pick(TEXT.eyebrow, lang);
      $('h1').textContent = pick(TEXT.title, lang);
      $('.ic-title p').textContent = pick(TEXT.subtitle, lang);
      $('.ic-skip').innerHTML = pick(TEXT.skip, lang) + '<kbd>Esc</kbd>';
      const ui = C.PROLOGUE.ui[lang];
      $('.ic-lang').textContent = ui.lang;
      $('.ic-lang').setAttribute('aria-label', ui.langLabel);
      $('.ic-lang').setAttribute('lang', lang === 'fi' ? 'en' : 'fi');
      $('.ic-hint').textContent = C.say?.(pick(TEXT.hint, lang)) ?? pick(TEXT.hint, lang);
      $('.ic-loading').textContent = pick(TEXT.loading, lang);
      shown = { sub: null, chapter: null, title: null };
    }
    function size() {
      const dpr = render || globalThis.__ios12 ? 1 : Math.min(2, globalThis.devicePixelRatio || 1),
        w = Math.max(1, d.clientWidth || globalThis.innerWidth || 1280),
        h = Math.max(1, d.clientHeight || globalThis.innerHeight || 720);
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
      return { w, h, dpr };
    }
    /** Draws time t: the canvas, then the title, chapter and subtitle text. */
    function draw(t) {
      lastT = t;
      const f = cinematicFrame(tl, t, { reduced }),
        { w, h, dpr } = size();
      if (lazy) wantStills(f.layers || []);
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintCinematic(ctx, f, images, w, h, { reduced });
      }
      run.at(f.card);
      $('.ic-title').style.opacity = (f.title * f.light).toFixed(3);
      const sub = f.sub?.text || '';
      if (shown.sub !== sub) $('.ic-sub p').textContent = shown.sub = sub;
      $('.ic-sub p').style.opacity = sub ? f.sub.alpha.toFixed(3) : '0';
      $('.ic-sub p').style.visibility = sub ? 'visible' : 'hidden';
      const ch = f.chapter ? ['I', 'II', 'III', 'IV', 'V', 'VI'][f.chapter.index] + ' · ' + f.chapter.text : '';
      if (shown.chapter !== ch) $('.ic-chapter').textContent = shown.chapter = ch;
      $('.ic-chapter').style.opacity = ch ? (f.chapter.alpha * f.light).toFixed(3) : '0';
      return f;
    }
    // ---- sound: narration on the Voices bus, the title music under it, ducked.
    function voiceFor(cue) {
      const el = new Audio();
      el.preload = 'auto';
      el.src = URL.createObjectURL(blobs[cue.file]);
      let node = null;
      try {
        if (sound?.ctx && sound.groups?.voices) {
          node = sound.ctx.createMediaElementSource(el);
          node.connect(sound.groups.voices);
        }
      } catch {
        node = null;
      }
      if (!node) {
        // No bus (no sound object, or no Web Audio): the saved levels still apply.
        const s = sound?.settings || savedLevels();
        el.volume = Math.max(0, Math.min(1, (s.master ?? 0.7) * (s.voices ?? 0.8) * 1.4));
      }
      return { cue, el, node, playing: false };
    }
    /**
     * iPadOS plays a new media element only inside a touch, and the film's cues come
     * from its clock. The sound context is already unlocked: the clip plays through it.
     */
    async function playBuffer(v, late) {
      const at = sound?.ctx?.currentTime;
      if (at === undefined || sound.ctx.state !== 'running' || !sound.groups?.voices || run.done) return;
      try {
        const buffer = await sound.ctx.decodeAudioData(await blobs[v.cue.file].arrayBuffer());
        const offset = Math.max(0, late) + (sound.ctx.currentTime - at);
        if (run.done || offset >= buffer.duration) return;
        v.source = sound.ctx.createBufferSource();
        v.source.buffer = buffer;
        v.source.connect(sound.groups.voices);
        v.source.start(0, offset);
      } catch {}
    }
    function sync(t) {
      for (const v of voices) {
        if (v.playing || t < v.cue.start || t > v.cue.start + v.cue.ms) continue;
        v.playing = true;
        try {
          const late = (t - v.cue.start) / 1000;
          if (late > 0.35) v.el.currentTime = late;
          v.el.play()?.catch?.(() => playBuffer(v, late));
        } catch {}
      }
    }
    function duck(on) {
      try {
        if (sound?.ctx && sound.musicDuck) sound.musicDuck.gain.setTargetAtTime(on ? 0.55 : 1, sound.ctx.currentTime, 0.4);
        if (!on) sound?._mix?.();
      } catch {}
    }
    function stopSound() {
      for (const v of voices) {
        try {
          v.el.pause();
          v.source?.stop();
          v.node?.disconnect();
          URL.revokeObjectURL(v.el.src);
        } catch {}
      }
      duck(false);
      if (opts.restoreScene) sound?.scene?.(null);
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
        globalThis.cancelAnimationFrame?.(raf);
        globalThis.removeEventListener?.('resize', resize);
        stopSound();
        const close = () => {
          for (const k of Object.keys(images)) {
            try { images[k].src = ''; } catch {}
          }
          images = {};
          blobs = {};
          try { if (canvas) { canvas.width = 0; canvas.height = 0; } } catch {}
          if (d.open) d.close();
          d.remove();
          if (render) delete globalThis.__cineSeek;
          onDone(result);
        };
        if (reduced || render || !started) return close();
        d.classList.add('ic-out');
        setTimeout(close, 480);
      }
    });
    const resize = () => started && draw(lastT);
    function fallback(why) {
      if (run.done) return;
      // The cards take over with the same onDone: nothing is finished twice.
      console.warn?.('Intro cinematic unavailable (' + (why?.message || why) + '): showing the prologue cards.');
      globalThis.removeEventListener?.('resize', resize);
      if (d.open) d.close();
      d.remove();
      const cards = playCards({ ...opts, onDone });
      run.cards = cards;
      // Review r1 #18: the returned run now steers the cards, so a caller that skips
      // it cannot finish the film's run as well (onDone stays exactly once).
      run.skip = () => cards.skip();
      run.finish = skipped => cards.finish(skipped);
    }
    // ---- input: everything skips; the language button switches the subtitles.
    $('.ic-skip').onclick = e => {
      e.stopPropagation();
      sound?.play?.('ui');
      run.skip();
    };
    $('.ic-lang').onclick = e => {
      e.stopPropagation();
      lang = lang === 'fi' ? 'en' : 'fi';
      run.lang = lang;
      try {
        storage()?.setItem(LANG_KEY, lang);
      } catch {}
      tl = cinematicTimeline(lang, pilgrim);
      texts();
      if (started) draw(lastT);
    };
    // Review r1 #8: the film plays once, so it must not end by accident. A click on
    // the picture points at Skip instead of skipping; key repeats (a held Enter
    // from "Walk to Bellhollow") and any key in the first SKIP_GRACE ms are ignored.
    const clock = () => globalThis.performance?.now?.() ?? Date.now(),
      opened = clock(),
      early = () => clock() - opened < SKIP_GRACE;
    d.addEventListener('click', e => {
      if (e.target.closest('button') || render) return;
      d.classList.remove('ic-nudge');
      void d.offsetWidth;
      d.classList.add('ic-nudge');
      $('.ic-skip').focus();
    });
    d.addEventListener('cancel', e => {
      e.preventDefault();
      if (!render && !early()) run.skip();
    });
    d.addEventListener('keydown', e => {
      // Keys stay here: the game behind must not move or open windows.
      e.stopPropagation();
      if (render) return;
      const onLang = e.target?.closest?.('.ic-lang');
      if (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && !onLang)) {
        // Prevented even when ignored, so the focused Skip button is not clicked natively.
        e.preventDefault();
        if (e.repeat || early()) return;
        run.skip();
      }
    });
    d.addEventListener('keyup', e => e.stopPropagation());
    texts();
    doc.body.append(d);
    if (d.showModal) d.showModal();
    else d.setAttribute('open', '');
    $('.ic-skip').focus();
    globalThis.addEventListener?.('resize', resize);
    d._run = run;
    run.timeline = () => tl;
    // Jumps the live film to `ms` (browser checks measure the layout at chosen moments).
    run.seek = ms => {
      if (!started || render || run.done) return false;
      t0 = (globalThis.performance?.now?.() ?? 0) - ms;
      for (const v of voices) {
        v.playing = false;
        try {
          v.el.pause();
        } catch {}
      }
      draw(ms);
      return true;
    };
    // Low-memory iPads: the narration loads first; the painted stills arrive one or two
    // at a time while the film plays, and stills no longer on screen are released.
    const lazy = !!globalThis.__ios12 && !render;
    const stillIds = [...new Set(tl.shots.map(s => s.still))];
    const wanted = new Set(), loadingStill = new Set();
    function releaseStill(id) {
      const img = images[id];
      if (!img) return;
      try { img.width = 0; img.height = 0; } catch {}
      try { img.src = ''; } catch {}
      delete images[id];
    }
    function wantStills(layers) {
      if (!lazy || run.done) return;
      const keep = new Set(layers.map(l => l.still));
      const last = layers.length ? stillIds.indexOf(layers[layers.length - 1].still) : -1;
      if (last >= 0 && stillIds[last + 1]) keep.add(stillIds[last + 1]);
      if (!layers.length && stillIds[0]) keep.add(stillIds[0]);
      for (const id of keep) {
        wanted.add(id);
        if (images[id] || loadingStill.has(id)) continue;
        loadingStill.add(id);
        loadImage(BASE + STILLS[id]).then(img => {
          loadingStill.delete(id);
          if (run.done || !wanted.has(id)) { try { img.src = ''; } catch {} return; }
          images[id] = img;
        }, () => { loadingStill.delete(id); });
      }
      for (const id of Object.keys(images)) if (!keep.has(id)) { wanted.delete(id); releaseStill(id); }
      for (const id of [...wanted]) if (!keep.has(id)) wanted.delete(id);
    }
    preload(tl, render ? 30000 : opts.timeout || 8000, !lazy).then(
      ([imgs, files]) => {
        if (run.done) return;
        images = Object.fromEntries(imgs);
        blobs = Object.fromEntries(files);
        started = true;
        d.classList.add('ic-ready');
        if (render) {
          // The video's clock: each call draws exactly time `ms`.
          globalThis.__cineSeek = ms => {
            const f = draw(Math.max(0, ms));
            return { t: f.t, card: f.card, sub: f.sub?.text || '', done: f.done };
          };
          globalThis.__cineInfo = () => ({ duration: tl.duration, audio: tl.audio, subs: tl.subs, lang });
          draw(0);
          return;
        }
        if (opts.restoreScene) sound?.scene?.('title');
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
  // The title screen's Prologue button opens the film (prologue.js set it to the cards).
  const title = doc.getElementById?.('title-prologue');
  if (title) title.onclick = () => play({});
})();
