(() => {
  'use strict';
  // v0.24 graphics audit: one plate for every label the world draws on the canvas.
  // Drop labels, NPC nameplates, place and door labels, the off-screen objective
  // marker, phial and fragment labels and the map's landmark names all used to be a
  // flat dark rectangle with plain text. They now share this plate, in the Vestry's
  // style (vestry.css): a dark wood body, a bronze frame with a gold top light,
  // chamfered corners, serif text, and a coloured accent (rim and two lozenge
  // finials) that carries the rarity, the phial or the role instead of a coloured box.
  //
  // Each plate is painted on a small offscreen canvas and cached by text, style and
  // raster scale, so a frame costs one drawImage per label. With no `document` (or
  // a canvas without a real 2D context) it paints straight onto the target context.
  const C = (globalThis.Cleric = globalThis.Cleric || {});

  /** The serif stack the HUD and the Vestry use. */
  const SERIF = 'Georgia, "Palatino Linotype", "Book Antiqua", "Times New Roman", serif';

  /** Accent colours, matching vestry.css (--r-*) and the phials (C.PHIALS colours). */
  const ACCENTS = {
    common: { rim: '#8f7d5c', text: '#e3d6b8', gem: '#b9ab8c' },
    uncommon: { rim: '#5f8d52', text: '#a8d08f', gem: '#86b27a' },
    rare: { rim: '#4f7fb2', text: '#a8cdf2', gem: '#7fb0de' },
    relic: { rim: '#b98a35', text: '#f2d38c', gem: '#e2b85e' },
    water: { rim: '#a63a33', text: '#efc3b4', gem: '#d0584c' },
    oil: { rim: '#47689f', text: '#bcd0ee', gem: '#6f95d4' },
    fragments: { rim: '#8f7448', text: '#e4c993', gem: '#cdb27c' },
    gold: { rim: '#a8823f', text: '#ecd6a4', gem: '#d1a764' },
    locked: { rim: '#5c5446', text: '#b0a48c', gem: '#7d7360' }
  };

  /**
   * Plate kinds. `font` in canvas px; `accent` names an ACCENTS entry (a drop's
   * rarity overrides it); `frame` is the bronze frame's top and bottom colour.
   */
  const KINDS = {
    loot: { font: 10, weight: '', accent: 'common', frame: ['#b48c50', '#5e4424'], body: ['#261b13', '#110c08'] },
    gift: { font: 10, weight: '', accent: 'water', frame: ['#b48c50', '#5e4424'], body: ['#261b13', '#110c08'] },
    npc: { font: 11, weight: '', accent: 'gold', frame: ['#c9a362', '#6b4d27'], body: ['#281d15', '#120d09'], text: '#efe2c2' },
    place: { font: 10, weight: '', accent: 'gold', frame: ['#ad8a52', '#5a4226'], body: ['#231a12', '#100c08'], text: '#e6cc92' },
    locked: { font: 10, weight: '', accent: 'locked', frame: ['#7d705a', '#3f382c'], body: ['#221d17', '#110e0b'] },
    objective: { font: 10, weight: '', accent: 'gold', frame: ['#e0bd73', '#7a5a2c'], body: ['#33261a', '#160f0a'], text: '#f3dfae' },
    map: { font: 10, weight: '', accent: 'gold', frame: ['#9d7d4a', '#4f3a22'], body: ['#21190f', '#0f0b07'], text: '#e2d3ae', small: true }
  };

  /** Resolves a plate style from a kind and an optional accent (rarity, phial…). */
  function style(kind = 'place', accent) {
    const k = KINDS[kind] || KINDS.place,
      a = ACCENTS[accent] || ACCENTS[k.accent] || ACCENTS.gold;
    return {
      kind: KINDS[kind] ? kind : 'place',
      accent: ACCENTS[accent] ? accent : k.accent,
      font: (k.weight ? k.weight + ' ' : '') + k.font + 'px ' + SERIF,
      size: k.font,
      frame: k.frame,
      body: k.body,
      rim: a.rim,
      gem: a.gem,
      text: k.text || a.text,
      small: !!k.small
    };
  }

  /**
   * Plate geometry for a text width (pure). The plate is `w`×`h`; the cached canvas
   * adds `margin` on every side for the drop shadow and the finials.
   */
  function metrics(textWidth, st) {
    const tw = Math.ceil(Math.max(0, Number(textWidth) || 0)),
      padX = st.small ? 6 : 10,
      h = st.size + (st.small ? 5 : 8),
      w = tw + padX * 2;
    return { w, h, padX, margin: 3, cut: st.small ? 2 : 3 };
  }

  function chamfer(c, x, y, w, h, k) {
    c.beginPath();
    c.moveTo(x + k, y);
    c.lineTo(x + w - k, y);
    c.lineTo(x + w, y + k);
    c.lineTo(x + w, y + h - k);
    c.lineTo(x + w - k, y + h);
    c.lineTo(x + k, y + h);
    c.lineTo(x, y + h - k);
    c.lineTo(x, y + k);
    c.closePath();
  }

  function gradient(c, y0, y1, stops) {
    if (!c.createLinearGradient) return stops[0];
    const g = c.createLinearGradient(0, y0, 0, y1);
    if (!g || !g.addColorStop) return stops[0];
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }

  /** Small deterministic hash for the wood grain (same text, same grain). */
  function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  /**
   * The plate's frame without text: shadow, dark line, bronze frame, wood body,
   * grain, gold top light, accent rim and (optionally) the two lozenge finials.
   */
  function frame(c, x, y, w, h, st, cut = 3, finials = true, grain = 0) {
    c.save();
    // Shadow under the plate.
    c.fillStyle = 'rgba(0,0,0,0.5)';
    chamfer(c, x + 1, y + 2, w, h, cut);
    c.fill();
    // Outer dark line, then the bronze frame.
    c.fillStyle = '#0a0705';
    chamfer(c, x - 1, y - 1, w + 2, h + 2, cut + 1);
    c.fill();
    c.fillStyle = gradient(c, y, y + h, [st.frame[0], st.frame[1], st.frame[0]]);
    chamfer(c, x, y, w, h, cut);
    c.fill();
    // Wood body.
    c.fillStyle = gradient(c, y + 1, y + h - 1, [st.body[0], st.body[1]]);
    chamfer(c, x + 1, y + 1, w - 2, h - 2, Math.max(1, cut - 1));
    c.fill();
    // Grain: two faint lines, placed by the text so each plate keeps its own.
    if (grain) {
      c.fillStyle = 'rgba(255,224,170,0.045)';
      c.fillRect(x + 3, y + 3 + (grain % 3), w - 6, 1);
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(x + 4, y + h - 5 - ((grain >> 3) % 2), w - 8, 1);
    }
    // Gold top light and the accent rim along the bottom.
    c.fillStyle = 'rgba(232,198,124,0.32)';
    c.fillRect(x + cut, y + 1, w - cut * 2, 1);
    c.fillStyle = st.rim;
    c.fillRect(x + cut, y + h - 2, w - cut * 2, 1);
    // Lozenge finials at both ends, in the accent colour.
    if (finials) {
      const cy = y + h / 2;
      for (const fx of [x + 4.5, x + w - 4.5]) {
        c.fillStyle = '#0a0705';
        c.beginPath();
        c.moveTo(fx, cy - 3.5);
        c.lineTo(fx + 2.5, cy);
        c.lineTo(fx, cy + 3.5);
        c.lineTo(fx - 2.5, cy);
        c.closePath();
        c.fill();
        c.fillStyle = st.gem;
        c.beginPath();
        c.moveTo(fx, cy - 2.5);
        c.lineTo(fx + 1.5, cy);
        c.lineTo(fx, cy + 2.5);
        c.lineTo(fx - 1.5, cy);
        c.closePath();
        c.fill();
      }
    }
    c.restore();
  }

  /**
   * Paints a plate with its top-left corner at (x, y). Used for the cache and as the
   * direct fallback. Returns nothing; draws in the context's current transform.
   */
  function paint(c, text, x, y, m, st) {
    const { w, h } = m;
    c.save();
    frame(c, x, y, m.w, m.h, st, m.cut, !st.small, st.small ? 0 : hash(text));
    // Serif text with a dark shadow.
    c.font = st.font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const tx = x + w / 2,
      ty = y + h / 2 + 0.5;
    // One fillText; the dark offset shadow comes from the context's shadow.
    c.shadowColor = 'rgba(0,0,0,0.85)';
    c.shadowOffsetX = 1;
    c.shadowOffsetY = 1;
    c.shadowBlur = 0;
    c.fillStyle = st.text;
    c.fillText(text, tx, ty);
    c.restore();
  }

  const cache = new Map(),
    widths = new Map(),
    LIMIT = 320;
  let stats = { painted: 0, hits: 0 };

  function makeCanvas(w, h) {
    const d = globalThis.document;
    if (!d?.createElement) return null;
    const cv = d.createElement('canvas');
    if (!cv) return null;
    cv.width = w;
    cv.height = h;
    const c = cv.getContext?.('2d');
    // A real 2D context reports its own canvas; test doubles do not.
    if (!c || c.canvas !== cv) return null;
    return { cv, c };
  }

  /** Text width in the plate's font (cached per font and text). */
  function measure(ctx, text, st) {
    const k = st.font + '|' + text;
    let w = widths.get(k);
    if (w === undefined) {
      ctx.save?.();
      ctx.font = st.font;
      w = Number(ctx.measureText?.(text)?.width) || text.length * st.size * 0.5;
      ctx.restore?.();
      if (widths.size > LIMIT * 2) widths.clear();
      widths.set(k, w);
    }
    return w;
  }

  /** The cache key of a plate (text, kind, accent and raster scale). */
  function key(text, st, scale = 1) {
    return st.kind + '|' + st.accent + '|' + Math.round(scale * 20) + '|' + text;
  }

  /**
   * Draws a plate centred on `cx`, with its vertical centre at `cy`, and returns its
   * bounds `{ left, right, top, bottom, w, h }` in the target's coordinates (for
   * clicks). `opts`: `kind` (loot, gift, npc, place, locked, objective, map),
   * `accent` (a rarity, `water`, `oil`, `fragments`, `gold`, `locked`), `align`
   * ('center' default, or 'left' to put the left edge at `cx`).
   */
  function draw(ctx, text, cx, cy, opts = {}) {
    text = String(text ?? '');
    const st = style(opts.kind, opts.accent),
      m = metrics(measure(ctx, text, st), st),
      left = Math.round(opts.align === 'left' ? cx : cx - m.w / 2),
      top = Math.round(cy - m.h / 2),
      bounds = { left, right: left + m.w, top, bottom: top + m.h, w: m.w, h: m.h };
    const transform = C.Plates.legacyRaster ? null : ctx.getTransform?.(),
      scale = Math.max(Math.hypot(transform?.a, transform?.b) || 1, 0.05),
      width = m.w + m.margin * 2, height = m.h + m.margin * 2,
      k = key(text, st, scale);
    let entry = cache.get(k);
    if (!entry) {
      const made = makeCanvas(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
      if (!made) {
        paint(ctx, text, left, top, m, st);
        stats.painted++;
        return bounds;
      }
      if (scale !== 1) made.c.scale(made.cv.width / width, made.cv.height / height);
      paint(made.c, text, m.margin, m.margin, m, st);
      stats.painted++;
      entry = { canvas: made.cv, scale };
      if (cache.size >= LIMIT) cache.delete(cache.keys().next().value);
      cache.set(k, entry);
    } else {
      stats.hits++;
      // Keep recently used plates at the end (simple LRU).
      cache.delete(k);
      cache.set(k, entry);
    }
    const smoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    const x = left - m.margin, y = top - m.margin;
    if (scale === 1 && entry.scale === 1) ctx.drawImage(entry.canvas, x, y);
    else if (transform && scale === entry.scale && transform.b === 0 && transform.c === 0 &&
      transform.a > 0 && Math.abs(transform.d - scale) < 0.002) {
      // Align the cached raster to backing pixels without changing the logical hit box.
      const { a, d, e, f } = transform;
      ctx.drawImage(entry.canvas, (Math.round(x * a + e) - e) / a, (Math.round(y * d + f) - f) / d,
        entry.canvas.width / a, entry.canvas.height / d);
    } else ctx.drawImage(entry.canvas, x, y, width, height);
    ctx.imageSmoothingEnabled = smoothing;
    return bounds;
  }

  /** Gauge colours: fill, its top light, and the frame (elite frames are gold). */
  const GAUGES = {
    health: { fill: ['#b8432f', '#c9632f', '#dc8a35'], light: ['#e47a5c', '#f0b060'] },
    windup: { fill: ['#c9a25e', '#c9a25e', '#e2552f'], light: ['#f3dca0', '#ff9a70'] },
    escort: { fill: ['#b9995f', '#b9995f', '#b9995f'], light: ['#ead6a4', '#ead6a4'] }
  };

  /**
   * A small bronze-framed gauge (enemy health, attack wind-up, escort health) with
   * end studs and quarter ticks, at top-left (x, y), inner size w×h. `ratio` 0..1.
   * `kind` picks GAUGES colours; `elite` gilds the frame. For `windup`, the fill
   * turns red past 0.7 (the warning). Draws directly; it is a few rectangles.
   */
  function gauge(c, x, y, w, h, ratio, opts = {}) {
    const r = Math.max(0, Math.min(1, Number(ratio) || 0)),
      gc = GAUGES[opts.kind] || GAUGES.health,
      band = opts.kind === 'windup' ? (r > 0.7 ? 2 : 0) : r > 0.5 ? 0 : r > 0.25 ? 1 : 2,
      fw = Math.round(w * r);
    c.fillStyle = '#0a0705';
    c.fillRect(x - 2, y - 2, w + 4, h + 4);
    c.fillStyle = opts.elite ? '#d9b25f' : '#8a6a3e';
    c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = '#1d0c09';
    c.fillRect(x, y, w, h);
    c.fillStyle = gc.fill[band];
    c.fillRect(x, y, fw, h);
    c.fillStyle = gc.light[band === 0 ? 0 : 1];
    c.fillRect(x, y, fw, 1);
    if (h > 2) {
      c.fillStyle = '#00000055';
      c.fillRect(x, y + h - 1, fw, 1);
    }
    c.fillStyle = '#0a0705';
    for (let i = 1; i < 4; i++) c.fillRect(Math.round(x + (w * i) / 4), y, 1, h);
    for (const sx of [x - 4, x + w + 1]) {
      c.fillStyle = '#0a0705';
      c.fillRect(sx, y - 1, 3, h + 2);
      c.fillStyle = opts.elite ? '#f0d083' : '#b08a50';
      c.fillRect(sx + 1, y, 1, h);
    }
    return { band, fill: fw };
  }

  /**
   * A framed wood panel of any size (a HUD box drawn on the canvas), top-left at
   * (x, y). `opts.kind`/`opts.accent` as for `draw`; drawn directly, not cached.
   */
  function panel(c, x, y, w, h, opts = {}) {
    const st = style(opts.kind || 'place', opts.accent);
    frame(c, Math.round(x), Math.round(y), Math.round(w), Math.round(h), st, opts.cut ?? 4, opts.finials !== false, 0);
  }

  C.Plates = {
    GAUGES,
    gauge,
    frame,
    panel,
    SERIF,
    ACCENTS,
    KINDS,
    LIMIT,
    style,
    metrics,
    measure,
    key,
    paint,
    draw,
    legacyRaster: false,
    /** Number of cached plate canvases. */
    size: () => cache.size,
    /** Paint and cache-hit counters since the last clear (for tests and profiling). */
    stats: () => ({ ...stats, cached: cache.size }),
    clear() {
      cache.clear();
      widths.clear();
      stats = { painted: 0, hits: 0 };
    }
  };
})();
