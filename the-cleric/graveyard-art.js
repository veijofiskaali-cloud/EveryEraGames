'use strict';
// v0.24 graveyard art: paints Bellhollow's cemetery (graveyard.js) in code, in the
// painted-gothic look of the rest of the props. No image files.
//
// Every piece is painted once at twice its size on an offscreen canvas, smoothed
// down and cached by its shape, so a frame only copies sprites:
//  - headstones (round, gothic, shouldered, slab and scroll tablets), stone and
//    Celtic crosses, obelisks, weathered wooden crosses and snapped stones. A stone
//    is a slab facing +y (down-left on screen): its face is sheared onto the x axis
//    and its thickness stacked behind it, then it may tilt in its own plane or lean
//    back. Lichen, moss, cracks and cut lettering are painted from a hash;
//  - the low wall in courses of stone, its coping and its iron railing, the square
//    pillars with their caps, the lych gate's iron arch and its open leaves;
//  - flat details drawn with the floor: grave mounds (grassed, fresh, sunken, kerbed
//    or under a ledger slab), the forecourt's flagstones, stepping stones, a snapped
//    stone's fallen half, dead leaves along the wall and straw-dead grass;
//  - lanterns: an iron post with a hanging lamp, or a lamp on a gate pillar. The
//    light itself is render.js's torch light (lanterns are `torch` props); the lamp
//    glass flickers with the same phase.
// Low graphics quality drops the minor flat details (C.vegetationTierLimit tiers).
(() => {
  if (!globalThis.Cleric?.Renderer || typeof document === 'undefined') return;
  const C = Cleric,
    R = C.Renderer.prototype;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;

  // ------------------------------------------------------------------ helpers
  function rng(seed) {
    let s = (seed | 0) || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      return ((s >>> 8) & 0xffffff) / 0x1000000;
    };
  }
  const keyHash = str => Array.from(str).reduce((n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) | 0, 17);
  const shade = (hex, d, a = 1) => {
    const n = parseInt(hex.slice(1), 16),
      f = v => Math.max(0, Math.min(255, v + d));
    return `rgba(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)},${a})`;
  };
  /** Isometric projection of a local point (tiles x, y; height z in px). */
  const P = (x, y, z = 0) => [(x - y) * 32, (x + y) * 16 - z];
  function poly(c, pts, fill, stroke, lw = 1) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  function blob(c, x, y, rx, ry, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
    c.fill();
  }

  // ------------------------------------------------------------------ cache
  const sprites = new Map();
  C.graveyardSprites = sprites;
  /**
   * Paints `fn(ctx, rnd)` at twice the size into a box `w`×`h` with its anchor at
   * (ax, ay) and returns { canvas, ax, ay } at normal size.
   */
  function sprite(key, w, h, ax, ay, fn) {
    let s = sprites.get(key);
    if (s) return s;
    const big = document.createElement('canvas'),
      BW = w * 2,
      BH = h * 2;
    big.width = BW;
    big.height = BH;
    const b = big.getContext('2d', { willReadFrequently: true });
    b.translate(ax * 2, ay * 2);
    b.scale(2, 2);
    b.lineJoin = 'round';
    b.lineCap = 'round';
    fn(b, rng(keyHash(key)));
    // Crop to the painted pixels (on even coordinates): blending a sprite's empty
    // margin is most of its cost.
    let x0 = 0,
      y0 = 0,
      x1 = BW,
      y1 = BH;
    const data = b.getImageData?.(0, 0, BW, BH)?.data;
    if (data && data.length === BW * BH * 4) {
      (x0 = BW), (y0 = BH), (x1 = 0), (y1 = 0);
      for (let y = 0; y < BH; y++)
        for (let x = 0; x < BW; x++)
          if (data[(y * BW + x) * 4 + 3] > 4) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
      if (x1 < x0) (x0 = y0 = 0), (x1 = y1 = 2);
      x0 = Math.max(0, (x0 & ~1) - 2);
      y0 = Math.max(0, (y0 & ~1) - 2);
      x1 = Math.min(BW, x1 + 3);
      y1 = Math.min(BH, y1 + 3);
    }
    const cw = Math.max(1, Math.ceil((x1 - x0) / 2)),
      ch = Math.max(1, Math.ceil((y1 - y0) / 2)),
      canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(big, x0, y0, cw * 2, ch * 2, 0, 0, cw, ch);
    big.width = big.height = 1;
    s = { canvas, ax: ax - x0 / 2, ay: ay - y0 / 2 };
    sprites.set(key, s);
    return s;
  }
  const blit = (c, s) => c.drawImage(s.canvas, -s.ax, -s.ay);

  // ------------------------------------------------------------------ stone colours
  const TONES = [
    { face: '#606361', side: '#3e4543', dark: '#0a0705', light: '#7d7f78' },
    { face: '#525d53', side: '#39453b', dark: '#131710', light: '#737d70' },
    { face: '#494d49', side: '#303631', dark: '#111410', light: '#6f756f' },
    { face: '#5e5d53', side: '#3f3e35', dark: '#17140f', light: '#79786a' }
  ];
  const MOSS = ['#2f3a24', '#39472a', '#46552f', '#263120'],
    LICHEN = ['#5c6248', '#555a49', '#474f38'];

  // Face outlines in the face's own plane: u across (px), v up (negative px).
  const SHAPES = {
    round(c, w, h) {
      const r = w / 2;
      c.moveTo(-r, 0);
      c.lineTo(-r, -h + r);
      c.arc(0, -h + r, r, Math.PI, 0);
      c.lineTo(r, 0);
    },
    gothic(c, w, h) {
      const r = w / 2;
      c.moveTo(-r, 0);
      c.lineTo(-r, -h + w * 0.62);
      c.quadraticCurveTo(-r, -h + w * 0.18, 0, -h);
      c.quadraticCurveTo(r, -h + w * 0.18, r, -h + w * 0.62);
      c.lineTo(r, 0);
    },
    shoulder(c, w, h) {
      const r = w / 2;
      c.moveTo(-r, 0);
      c.lineTo(-r, -h + 5);
      c.quadraticCurveTo(-r, -h + 1, -r + 4, -h + 1.5);
      c.quadraticCurveTo(-2, -h + 1, 0, -h - 2);
      c.quadraticCurveTo(2, -h + 1, r - 4, -h + 1.5);
      c.quadraticCurveTo(r, -h + 1, r, -h + 5);
      c.lineTo(r, 0);
    },
    slab(c, w, h) {
      const r = w / 2;
      c.moveTo(-r, 0);
      c.lineTo(-r, -h + 1.5);
      c.lineTo(-r + 1.5, -h);
      c.lineTo(r - 1.5, -h);
      c.lineTo(r, -h + 1.5);
      c.lineTo(r, 0);
    },
    tablet(c, w, h) {
      const r = w / 2;
      c.moveTo(-r, 0);
      c.lineTo(-r, -h + 4);
      c.arc(-r + 4, -h + 4, 4, Math.PI, Math.PI * 1.5);
      c.quadraticCurveTo(0, -h - 3, r - 4, -h);
      c.arc(r - 4, -h + 4, 4, Math.PI * 1.5, 0);
      c.lineTo(r, 0);
    },
    cross(c, w, h) {
      const t = Math.max(3, w * 0.3),
        arm = h * 0.68,
        span = w * 0.62;
      c.moveTo(-t / 2, 0);
      c.lineTo(-t / 2, -arm + t / 2);
      c.lineTo(-span, -arm + t / 2);
      c.lineTo(-span, -arm - t / 2);
      c.lineTo(-t / 2, -arm - t / 2);
      c.lineTo(-t / 2, -h);
      c.lineTo(t / 2, -h);
      c.lineTo(t / 2, -arm - t / 2);
      c.lineTo(span, -arm - t / 2);
      c.lineTo(span, -arm + t / 2);
      c.lineTo(t / 2, -arm + t / 2);
      c.lineTo(t / 2, 0);
    },
    // A snapped stone: the jagged break is part of the outline.
    broken(c, w, h, r) {
      const k = w / 2,
        top = -h,
        pts = [[-k, top + 3 + r() * 4], [-k * 0.4, top + r() * 3], [-k * 0.1, top + 4 + r() * 4], [k * 0.35, top + 1 + r() * 3], [k, top + 5 + r() * 5]];
      c.moveTo(-k, 0);
      pts.forEach(([x, y]) => c.lineTo(x, y));
      c.lineTo(k, 0);
    }
  };

  /** Paints the face texture (inside the current clip): gradient, grain, moss, lettering. */
  function weather(c, t, w, h, r, moss, letters, kind) {
    const g = c.createLinearGradient(-w / 2, -h, w / 2, 0);
    g.addColorStop(0, shade(t.light, -8));
    g.addColorStop(0.35, t.face);
    g.addColorStop(1, shade(t.face, -30));
    c.fillStyle = g;
    c.fillRect(-w, -h - 6, w * 2, h + 8);
    M.grain(c, [-w / 2, -h, w, h], r() * 65536 | 0);
    // Weathering streaks run down from the top.
    c.strokeStyle = shade(t.dark, 0, 0.2);
    c.lineWidth = 0.6;
    for (let i = 0; i < 3; i++) {
      const x = (r() - 0.5) * w * 0.8;
      c.beginPath();
      c.moveTo(x, -h);
      c.lineTo(x + (r() - 0.5) * 2, -h + h * (0.3 + r() * 0.5));
      c.stroke();
    }
    if (letters && kind !== 'cross') {
      // Cut lettering: a dark groove with a lit lower lip; a small cross above it.
      const top = -h + Math.min(h * 0.32, 10);
      c.lineWidth = 0.9;
      c.strokeStyle = shade(t.dark, 0, 0.6);
      c.beginPath();
      c.moveTo(0, top - 3.5);
      c.lineTo(0, top + 1.5);
      c.moveTo(-2, top - 1.6);
      c.lineTo(2, top - 1.6);
      c.stroke();
      for (let i = 0; i < 3; i++) {
        const y = top + 5 + i * 3.4,
          half = w * (i === 0 ? 0.3 : 0.22 + r() * 0.08);
        if (y > -3) break;
        c.strokeStyle = shade(t.dark, 0, 0.88);
        c.lineWidth = 0.8;
        c.setLineDash([1.6 + r(), 0.8]);
        c.beginPath();
        c.moveTo(-half, y);
        c.lineTo(half, y);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = shade(t.light, 0, 0.6);
        c.lineWidth = 0.5;
        c.beginPath();
        c.moveTo(-half, y + 0.8);
        c.lineTo(half, y + 0.8);
        c.stroke();
      }
    }
    // Grime and damp rising from the ground.
    const damp = c.createLinearGradient(0, 0, 0, -h * 0.45);
    damp.addColorStop(0, 'rgba(26,30,18,0.62)');
    damp.addColorStop(1, 'rgba(26,30,18,0)');
    c.fillStyle = damp;
    c.fillRect(-w, -h * 0.45, w * 2, h * 0.45 + 1);
    // Lichen rosettes and moss creeping up from the ground and down from the top.
    for (let i = 0; i < 4 + moss * 6; i++)
      blob(c, (r() - 0.5) * w, -r() * h, 0.5 + r() * 1.3, 0.5 + r() * 1.1, shade(LICHEN[i % 3], 0, 0.45 + r() * 0.3));
    for (let i = 0; i < 6 + moss * 22; i++) {
      const low = r() < 0.7,
        y = low ? -r() * h * (0.15 + moss * 0.35) : -h + r() * 4;
      blob(c, (r() - 0.5) * w * 1.1, y, 0.8 + r() * 2.2, 0.6 + r() * 1.4, shade(MOSS[i % 4], (r() - 0.5) * 20, 0.55 + r() * 0.35));
    }
    // Branching fracture with a narrow lit lip and a missing chip at its mouth.
    if (r() < 0.85) {
      let x = (r() < 0.5 ? -1 : 1) * w * 0.46, y = -h + r() * h * 0.36;
      const seam = [[x, y]];
      for (let i = 0; i < 4; i++) seam.push([(x += (r() - 0.5) * 4), (y += 2 + r() * 4)]);
      lineFracture(c, seam, shade(t.dark, 0, 0.83), shade(t.light, 9, 0.48));
    }
  }

  function lineFracture(c, seam, dark, rim) {
    M.line(c, seam, dark, 0.95);
    M.line(c, seam.map(([x, y]) => [x - 0.48, y + 0.34]), rim, 0.5);
    const [x, y] = seam[2];
    M.line(c, [[x, y], [x + 2.4, y + 2.1], [x + 1.8, y + 4.4]], dark, 0.57);
  }

  /** Straw-dead grass at a stone's foot (in screen space, origin on the ground). */
  function footGrass(c, r, n, spread = 12) {
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * spread,
        y = (r() - 0.3) * 3,
        len = 3 + r() * 6,
        lean = (r() - 0.5) * 5,
        col = r() < 0.6 ? ['#5d5537', '#655a39', '#4b452e'][i % 3] : ['#46552f', '#2f3a24'][i % 2];
      c.strokeStyle = col;
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + lean * 0.3, y - len * 0.6, x + lean, y - len);
      c.stroke();
    }
  }

  /** A headstone, cross, obelisk or wooden cross (see graveyard.js plot kinds). */
  function stoneSprite(e) {
    const kind = e.kind || 'headstone',
      shape = kind === 'cross' || kind === 'celtic' ? 'cross' : kind === 'broken' ? 'broken' : e.shape || 'round',
      key = ['stone', kind, shape, e.tone | 0, e.tilt | 0, e.lean | 0, e.size || 1, e.moss || 0, (e.seed | 0) % 5].join('|');
    return sprite(key, 96, 96, 48, 80, (c, r) => {
      const t = TONES[(e.tone | 0) % 4],
        s = e.size || 1,
        tilt = ((e.tilt | 0) * Math.PI) / 180,
        lean = (e.lean | 0) / 100;
      // The leaning stones throw a slightly longer contact shadow behind them.
      M.ao(c, 3 * s + lean * 4, 1, (20 + Math.abs(lean) * 5) * s, 8.5 * s);
      if (kind === 'obelisk') return obelisk(c, t, s, r, e);
      if (kind === 'sarcophagus') return sarcophagus(c, t, s, r);
      if (kind === 'wooden') return wooden(c, s, r, tilt);
      const dims = {
          round: [18, 28],
          gothic: [17, 32],
          shoulder: [20, 27],
          slab: [19, 24],
          tablet: [23, 23],
          cross: [21, 37],
          broken: [19, 16]
        }[shape],
        w = dims[0] * s,
        h = (dims[1] + (kind === 'celtic' ? 2 : 0)) * s,
        thick = shape === 'cross' ? 3.2 : 4.2,
        // Back-right is the thickness direction (−y), one screen px per step.
        step = [0.894, -0.447];
      const face = cc => {
        cc.beginPath();
        SHAPES[shape](cc, w, h, rng(keyHash('b' + e.seed)));
        cc.closePath();
      };
      // Lean back (top toward −y) and the face's shear onto the x axis.
      c.save();
      c.transform(1, 0, -lean * 0.894, 1 + lean * 0.447 * 0.3, 0, 0);
      // Thickness: the outline stacked behind the face in the side colour.
      for (let i = Math.ceil(thick); i >= 1; i--) {
        c.save();
        c.translate(step[0] * i, step[1] * i);
        c.transform(1, 0.5, 0, 1, 0, 0);
        c.rotate(tilt);
        face(c);
        c.fillStyle = i === Math.ceil(thick) ? shade(t.side, -18) : shade(t.side, i === 1 ? -6 : 4);
        c.fill();
        c.restore();
      }
      // The lit top edge of the thickness.
      c.save();
      c.transform(1, 0.5, 0, 1, 0, 0);
      c.rotate(tilt);
      face(c);
      c.save();
      c.clip();
      weather(c, t, w, h, r, e.moss || 0, kind === 'headstone' || kind === 'broken', shape);
      if (kind === 'celtic') {
        // The ring of a Celtic cross, in relief.
        const arm = h * 0.68;
        c.restore();
        c.save();
        c.lineWidth = 2.4;
        c.strokeStyle = shade(t.side, -4);
        c.beginPath();
        c.arc(1.2, -arm - 0.6, w * 0.36, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = t.face;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, -arm, w * 0.36, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = shade(t.light, 0, 0.6);
        c.lineWidth = 0.6;
        c.beginPath();
        c.arc(0, -arm, w * 0.36 + 0.9, Math.PI * 1.05, Math.PI * 1.6);
        c.stroke();
      }
      c.restore();
      // A dark outline and a lit left edge.
      face(c);
      c.strokeStyle = '#0a0705d0';
      c.lineWidth = 1;
      c.stroke();
      if (shape !== 'cross')
        M.rim(c, [[-w / 2 + 0.6, -1], [-w / 2 + 0.6, -h * 0.55]], 'stone');
      c.restore();
      c.restore();
      // A stepped base under crosses.
      if (shape === 'cross') plinth(c, t, 0.36 * s, 0.2 * s, 5 * s, r);
      footGrass(c, r, 7 + Math.floor(r() * 6), w * 1.1);
      if (kind === 'headstone' && (e.seed | 0) % 5 < 2) {
        // A votive stump and flakes at the foot of the stone.
        const x = w * 0.39, y = 5 * s;
        M.ao(c, x + 1, y + 0.8, 5.2, 2.4, 0.63);
        blob(c, x, y, 3.2, 1.25, '#62503a');
        poly(c, [[x - 1.8, y], [x - 1.7, y - 4.5], [x + 0.2, y - 5.9],
          [x + 1.6, y - 4.9], [x + 1.6, y + 0.4]], '#8b7453', '#241c13', 0.45);
        M.line(c, [[x - 1.4, y - 4.2], [x - 0.6, y - 5.4], [x + 0.6, y - 5.1]], '#c09f72', 0.6);
        M.line(c, [[x + 0.2, y - 5.4], [x + 0.2, y - 6.7]], '#1a1510', 0.66);
        poly(c, [[x + 3.3, y + 1], [x + 4.5, y - 0.6], [x + 6.5, y + 0.5], [x + 6, y + 1.8]],
          shade(t.light, -25), '#22251e', 0.5);
      }
    });
  }

  /** A low box base centred on the origin: half-extent hx (along x), hy (along y), height z. */
  function plinth(c, t, hx, hy, z, r) {
    const a = P(-hx, -hy),
      b = P(hx, -hy),
      cc = P(hx, hy),
      d = P(-hx, hy),
      up = q => [q[0], q[1] - z];
    poly(c, [d, cc, up(cc), up(d)], shade(t.face, -10), shade(t.dark, 0, 0.7), 0.6);
    poly(c, [cc, b, up(b), up(cc)], shade(t.side, -6), shade(t.dark, 0, 0.7), 0.6);
    const top = [up(a), up(b), up(cc), up(d)];
    M.townStone(c, top, r() * 65536 | 0, [t.face, shade(t.face, -10), t.side]);
    M.rim(c, [top[3], top[0], top[1]], 'stone');
    for (let i = 0; i < 4; i++) blob(c, (r() - 0.5) * hx * 50, -r() * z * 0.6, 1.2 + r() * 1.5, 0.8, shade(MOSS[i % 4], 0, 0.6));
  }

  function obelisk(c, t, s, r) {
    plinth(c, t, 0.3 * s, 0.3 * s, 7 * s, r);
    const hx = 0.16 * s,
      top = 0.1 * s,
      z0 = 7 * s,
      z1 = 44 * s,
      base = [P(-hx, -hx, z0), P(hx, -hx, z0), P(hx, hx, z0), P(-hx, hx, z0)],
      tip = [P(-top, -top, z1), P(top, -top, z1), P(top, top, z1), P(-top, top, z1)],
      apex = P(0, 0, z1 + 8 * s);
    const g = c.createLinearGradient(-10, -z1, 10, 0);
    g.addColorStop(0, shade(t.light, -10));
    g.addColorStop(1, shade(t.face, -24));
    const face = [base[3], base[2], tip[2], tip[3]];
    poly(c, face, g, shade(t.dark, 0, 0.8), 0.7);
    M.weather(c, face, 164);
    M.rim(c, [tip[3], apex], 'stone');
    poly(c, [base[2], base[1], tip[1], tip[2]], shade(t.side, -4), shade(t.dark, 0, 0.8), 0.7);
    poly(c, [tip[3], tip[2], apex], t.light, shade(t.dark, 0, 0.8), 0.6);
    poly(c, [tip[2], tip[1], apex], t.side, shade(t.dark, 0, 0.8), 0.6);
    for (let i = 0; i < 10; i++) {
      const k = r(),
        zz = z0 + k * (z1 - z0) * 0.5;
      blob(c, (r() - 0.6) * 8 * s, -zz + 4, 0.8 + r() * 1.6, 0.6 + r(), shade(MOSS[i % 4], 0, 0.6));
    }
    footGrass(c, r, 9, 20 * s);
  }

  /** A stone coffin lying along y, with a ridged lid and carved panels. */
  function sarcophagus(c, t, s, r) {
    const hx = 0.24 * s,
      hy = 0.46 * s,
      z = 12 * s,
      lid = 3 * s,
      ridge = 5 * s,
      o = 0.035;
    // Plinth course.
    plinth(c, t, hx + o, hy + o, 3, r);
    const A = (x, y, h) => P(x, y, h);
    const front = [A(-hx, hy, 3), A(hx, hy, 3), A(hx, hy, z), A(-hx, hy, z)],
      side = [A(hx, hy, 3), A(hx, -hy, 3), A(hx, -hy, z), A(hx, hy, z)];
    const g = c.createLinearGradient(front[3][0], front[3][1], front[1][0], front[1][1]);
    g.addColorStop(0, shade(t.light, -10));
    g.addColorStop(1, shade(t.face, -18));
    poly(c, front, g, shade(t.dark, 0, 0.8), 0.6);
    M.townStone(c, side, 611, [shade(t.side, 12), t.side, shade(t.dark, 8)]);
    // Carved panels on the long side and a cross on the end.
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    for (let i = 0; i < 3; i++) {
      const u0 = 0.08 + i * 0.31,
        u1 = u0 + 0.25,
        q = (u, v) => lerp(lerp(side[0], side[1], u), lerp(side[3], side[2], u), v);
      poly(c, [q(u0, 0.22), q(u1, 0.22), q(u1, 0.8), q(u0, 0.8)], shade(t.side, -12), shade(t.light, -20, 0.35), 0.5);
    }
    const m = lerp(lerp(front[0], front[1], 0.5), lerp(front[3], front[2], 0.5), 0.55);
    c.strokeStyle = shade(t.dark, 0, 0.7);
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(m[0], m[1] - 3.5);
    c.lineTo(m[0], m[1] + 3);
    c.moveTo(m[0] - 2.4, m[1] - 1.6);
    c.lineTo(m[0] + 2.4, m[1] - 0.4);
    c.stroke();
    // The lid: an overhanging slab and a ridge along y.
    const L = hx + o,
      Y = hy + o,
      lf = [A(-L, Y, z), A(L, Y, z), A(L, Y, z + lid), A(-L, Y, z + lid)],
      ls = [A(L, Y, z), A(L, -Y, z), A(L, -Y, z + lid), A(L, Y, z + lid)];
    poly(c, lf, shade(t.face, -8), shade(t.dark, 0, 0.8), 0.6);
    poly(c, ls, shade(t.side, -8), shade(t.dark, 0, 0.8), 0.6);
    const r0 = A(0, Y, z + lid + ridge),
      r1 = A(0, -Y, z + lid + ridge);
    M.townStone(c, [A(-L, Y, z + lid), A(-L, -Y, z + lid), r1, r0], 733, [shade(t.light, -10), t.face, shade(t.face, -12)], 1);
    M.townStone(c, [r0, r1, A(L, -Y, z + lid), A(L, Y, z + lid)], 822,
      [shade(t.light, -10), t.face, t.side]);
    M.line(c, [r0, r1], shade(t.light, 14, 0.55), 0.85);
    poly(c, [A(-L, Y, z + lid), r0, A(L, Y, z + lid)], shade(t.face, 6), shade(t.dark, 0, 0.7), 0.6);
    // A crack across the lid, moss and lichen.
    if (r() < 0.6) {
      const a = lerp(r0, r1, 0.3 + r() * 0.4);
      c.strokeStyle = shade(t.dark, 0, 0.8);
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(a[0] - 6, a[1] + 4);
      c.lineTo(a[0] - 9, a[1] + 3);
      c.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const k = r(),
        q = lerp(r0, r1, k);
      blob(c, q[0] + (r() - 0.5) * 12, q[1] + (r() - 0.2) * 6, 0.8 + r() * 2, 0.6 + r(), shade(i % 3 ? MOSS[i % 4] : LICHEN[i % 3], 0, 0.55 + r() * 0.3));
    }
    for (let i = 0; i < 8; i++) {
      const q = lerp(side[0], side[1], r());
      blob(c, q[0], q[1] - 1 - r() * 3, 1 + r() * 2, 0.8, shade(MOSS[i % 4], 0, 0.6));
    }
    footGrass(c, r, 10, 28 * s);
  }

  function wooden(c, s, r, tilt) {
    c.save();
    c.rotate(tilt * 1.4 + 0.05);
    const wood = '#4a3524',
      h = 30 * s,
      arm = h * 0.7;
    const bar = (x0, y0, x1, y1, wdt) => {
      c.strokeStyle = '#0a0705';
      c.lineWidth = wdt + 1.4;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      c.strokeStyle = wood;
      c.lineWidth = wdt;
      c.stroke();
      c.strokeStyle = '#6b5338';
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(x0 - wdt * 0.25, y0);
      c.lineTo(x1 - wdt * 0.25, y1);
      c.stroke();
    };
    bar(0, 2, 0, -h, 3.2);
    M.weather(c, [[-1.6, 1], [-1.6, -h], [1.6, -h], [1.6, 1]], 72, 'timber');
    bar(-8 * s, -arm + 4, 8 * s, -arm, 2.8);
    // A rag of rope where the arms meet.
    c.strokeStyle = '#8a7a58';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-1.8, -arm + 0.5);
    c.lineTo(1.8, -arm + 3.4);
    c.moveTo(-1.8, -arm + 3.2);
    c.lineTo(1.8, -arm + 0.2);
    c.stroke();
    c.restore();
    footGrass(c, r, 10, 14);
  }

  // ------------------------------------------------------------------ the wall
  const WALL = { h: 13, cap: 3, rail: 18, thick: 0.17 };
  const STONE = { face: '#424943', side: '#2b2e2c', dark: '#0a0705', light: '#606361' };
  /** Stone courses on a quad face: pts = [bottom-left, bottom-right, top-right, top-left]. */
  function courses(c, pts, r, rows = 3, across = 3) {
    const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < across + 1; i++) {
        const off = row % 2 ? -0.5 / across : 0,
          u0 = Math.max(0, i / across + off),
          u1 = Math.min(1, (i + 1) / across + off),
          v0 = row / rows,
          v1 = (row + 1) / rows;
        if (u1 <= u0) continue;
        const q = (u, v) => lerp(lerp(pts[0], pts[1], u), lerp(pts[3], pts[2], u), v);
        const pad = 0.035;
        if (u1 - u0 <= pad * 2) continue;
        const t = (r() - 0.5) * 26 - row * 3;
        const block = [q(u0 + pad, v0 + pad * 2), q(u1 - pad, v0 + pad * 2),
          q(u1 - pad, v1 - pad * 2), q(u0 + pad, v1 - pad * 2)];
        poly(c, block, shade(STONE.face, t));
        M.line(c, [block[0], block[3], block[2]], shade(STONE.light, t, 0.65), 0.65);
        const cut = u0 + (u1 - u0) * (0.32 + r() * 0.36), lift = v1 - pad * 2;
        if ((i + row) % 3 === 0)
          poly(c, [q(cut - 0.02, lift), q(cut + 0.05, lift), q(cut + 0.02, lift - 0.13)],
            '#252a23');
      }
  }
  function mossy(c, x0, y0, x1, y1, r, n) {
    for (let i = 0; i < n; i++) {
      const k = r();
      blob(c, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - r() * 2, 1 + r() * 2.4, 0.7 + r() * 1.2, shade(MOSS[i % 4], (r() - 0.5) * 16, 0.6 + r() * 0.3));
    }
  }
  /** A length of wall along its axis, one cell long, centred on the origin. */
  function wallSprite(e) {
    const along = e.axis === 'y' ? 'y' : 'x',
      key = ['wall', along, e.ruin || '', (e.seed | 0) % 6].join('|');
    return sprite(key, 84, 84, 42, 58, (c, r) => {
      const T = WALL.thick,
        H = e.ruin === 'coping' ? WALL.h - 3 : WALL.h,
        pt = (u, v, z) => (along === 'x' ? P(u, v, z) : P(v, u, z));
      // Corners of the prism: u along the wall, v across it.
      const A = (u, v, z) => pt(u, v, z);
      for (const u of [-0.38, -0.02, 0.34]) {
        const [x, y] = A(u, T, 0);
        M.ao(c, x + 1, y + 1, 13, 5, 0.58);
      }
      // The visible long face is the +v side (toward the viewer for both axes).
      const face = [A(-0.5, T, 0), A(0.5, T, 0), A(0.5, T, H), A(-0.5, T, H)];
      poly(c, face, shade(STONE.side, -8));
      courses(c, face, r, 3, 3);
      M.weather(c, face, r() * 65536 | 0);
      poly(c, face, null, shade(STONE.dark, 0, 0.6), 0.7);
      // Coping: a slab wider than the wall, lit on top.
      const cp = 0.05;
      if (e.ruin !== 'coping') {
        const top = [A(-0.5, -T - cp, H + WALL.cap), A(0.5, -T - cp, H + WALL.cap), A(0.5, T + cp, H + WALL.cap), A(-0.5, T + cp, H + WALL.cap)],
          lip = [A(-0.5, T + cp, H), A(0.5, T + cp, H), A(0.5, T + cp, H + WALL.cap), A(-0.5, T + cp, H + WALL.cap)];
        poly(c, lip, shade(STONE.face, -14), shade(STONE.dark, 0, 0.7), 0.6);
        M.townStone(c, top, r() * 65536 | 0, ['#606361', '#484f47', '#373d36']);
        M.rim(c, along === 'x' ? [top[3], top[0], top[1]] : [top[1], top[0], top[3]], 'stone');
        mossy(c, top[3][0], top[3][1] - 1, top[2][0], top[2][1] - 1, r, 6);
      } else {
        const top = [A(-0.5, -T, H), A(0.5, -T, H), A(0.5, T, H), A(-0.5, T, H)];
        poly(c, top, shade(STONE.face, -4), shade(STONE.dark, 0, 0.6), 0.6);
        for (let i = 0; i < 3; i++) {
          const u = -0.4 + r() * 0.8,
            q = A(u, 0, H + 1.5);
          poly(c, [[q[0] - 3, q[1] + 1], [q[0], q[1] - 1.5], [q[0] + 3.5, q[1] + 0.5], [q[0], q[1] + 2]], shade(STONE.face, (r() - 0.5) * 20), shade(STONE.dark, 0, 0.6), 0.5);
        }
      }
      // Moss and dead grass along the foot.
      mossy(c, face[0][0], face[0][1] - 1, face[1][0], face[1][1] - 1, r, 8);
      c.save();
      for (let i = 0; i < 4; i++) {
        const k = r(),
          q = [face[0][0] + (face[1][0] - face[0][0]) * k, face[0][1] + (face[1][1] - face[0][1]) * k];
        c.save();
        c.translate(q[0], q[1] + 1);
        footGrass(c, r, 5, 8);
        c.restore();
      }
      c.restore();
      // The iron railing set into the coping.
      if (e.ruin !== 'railing' && e.ruin !== 'coping') railing(c, A, H + WALL.cap, r, 6, false);
    });
  }
  /** Iron railing between u=-0.5 and 0.5 on the wall's centre line, from height z0. */
  function railing(c, A, z0, r, bars, bent) {
    const z1 = z0 + WALL.rail,
      iron = '#15130f',
      hi = '#615a4d94';
    const rail = z => {
      const a = A(-0.5, 0, z),
        b = A(0.5, 0, z);
      c.strokeStyle = iron;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
    };
    rail(z0 + 3);
    rail(z1 - 3);
    for (let i = 0; i < bars; i++) {
      const u = -0.5 + (i + 0.5) / bars,
        a = A(u, 0, z0),
        lean = bent && i === 2 ? 3 : 0,
        b = A(u, 0, z1);
      b[0] += lean;
      c.strokeStyle = iron;
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
      c.strokeStyle = hi;
      c.lineWidth = 0.45;
      c.beginPath();
      c.moveTo(a[0] - 0.5, a[1] - 1);
      c.lineTo(b[0] - 0.5, b[1] + 2);
      c.stroke();
      // Spear finial.
      poly(c, [[b[0], b[1] - 4], [b[0] - 1.6, b[1] + 0.2], [b[0], b[1] - 0.6], [b[0] + 1.6, b[1] + 0.2]], iron);
      M.line(c, [[a[0] - 0.45, a[1] - 3], [b[0] - 0.45, b[1] + 1]], '#68645470', 0.6);
      // Rust.
      if (r() < 0.4) blob(c, a[0] + 0.3, a[1] - 5 - r() * 8, 0.7, 1.4, '#4a2c1ac0');
    }
  }
  /** A square pillar with a cap and finial; gate pillars are taller and may carry a lamp. */
  function pillarSprite(e) {
    const tall = !!e.gate,
      key = ['pillar', tall ? 't' : 's', e.lamp ? 'l' : '', (e.seed | 0) % 4, e.axis].join('|');
    return sprite(key, 84, 124, 42, 100, (c, r) => {
      const hx = tall ? 0.24 : 0.21,
        z1 = tall ? 44 : 30;
      // Contact shadow.
      M.ao(c, 2, 2, hx * 75 + 4, hx * 31 + 4);
      // Base course.
      boxFaces(c, hx + 0.03, 0, 5, r, true);
      // Shaft.
      boxFaces(c, hx, 5, z1, r, false);
      // Cap: an overhanging slab, then a pyramid or ball.
      boxFaces(c, hx + 0.06, z1, z1 + 4, r, true);
      if (!e.lamp) {
        if ((e.seed | 0) % 2 || tall) {
          const tip = P(0, 0, z1 + 4 + 11),
            q = hx * 0.85;
          poly(c, [P(-q, q, z1 + 4), P(q, q, z1 + 4), tip], shade(STONE.face, 4), shade(STONE.dark, 0, 0.7), 0.6);
          poly(c, [P(q, q, z1 + 4), P(q, -q, z1 + 4), tip], shade(STONE.side, -4), shade(STONE.dark, 0, 0.7), 0.6);
        } else {
          const ctr = P(0, 0, z1 + 9);
          const g = c.createRadialGradient(ctr[0] - 2, ctr[1] - 2, 0.5, ctr[0], ctr[1], 6);
          g.addColorStop(0, STONE.light);
          g.addColorStop(1, shade(STONE.side, -10));
          blob(c, ctr[0], ctr[1], 5.4, 5.4, g);
          c.strokeStyle = shade(STONE.dark, 0, 0.6);
          c.lineWidth = 0.6;
          c.stroke();
        }
      } else {
        lampFrame(c, P(0, 0, z1 + 4), r);
      }
      mossy(c, -12, -2, 12, 2, r, 6);
    });
  }
  /** Front, side and top of a square box between heights z0 and z1. */
  function boxFaces(c, hx, z0, z1, r, plain) {
    const a = (x, y, z) => P(x, y, z),
      front = [a(-hx, hx, z0), a(hx, hx, z0), a(hx, hx, z1), a(-hx, hx, z1)],
      side = [a(hx, hx, z0), a(hx, -hx, z0), a(hx, -hx, z1), a(hx, hx, z1)],
      top = [a(-hx, -hx, z1), a(hx, -hx, z1), a(hx, hx, z1), a(-hx, hx, z1)];
    M.townStone(c, front, 35, ['#515950', '#394139', '#292e29']);
    if (!plain) courses(c, front, r, Math.max(1, Math.round((z1 - z0) / 8)), 1);
    poly(c, front, null, shade(STONE.dark, 0, 0.7), 0.6);
    M.townStone(c, side, 43, ['#41483e', '#2d352d', '#1d251e']);
    if (!plain) {
      c.save();
      c.globalAlpha = 0.55;
      courses(c, side, r, Math.max(1, Math.round((z1 - z0) / 8)), 1);
      c.restore();
      poly(c, side, 'rgba(20,22,18,0.35)');
    }
    poly(c, side, null, shade(STONE.dark, 0, 0.7), 0.6);
    M.townStone(c, top, 57, ['#606361', '#465046', '#323a33']);
    M.rim(c, [top[3], top[0], top[1]], 'stone');
    if (plain) mossy(c, top[3][0] + 1, top[3][1] - 1, top[2][0] - 1, top[2][1] - 2, r, 5);
  }

  // ------------------------------------------------------------------ lamps
  /** A lamp's iron frame and dark glass, sitting on `base` (screen px). The glow is live. */
  function lampFrame(c, [x, y]) {
    M.iron(c, [[x - 6, y], [x + 5, y], [x + 3, y - 4], [x - 4, y - 4]]);

  }
  /** An iron lantern post with a crook arm and a hanging lamp. Anchor on the ground. */
  function postSprite() {
    return sprite('lantern-post', 50, 90, 25, 78, (c, r) => {
      M.ao(c, 1, 0, 9.5, 4.3);
      // Stone footing.
      poly(c, [P(-0.1, 0.1), P(0.1, 0.1), P(0.1, 0.1, 4), P(-0.1, 0.1, 4)].map(q => q), STONE.face);
      boxFaces(c, 0.1, 0, 4, r, true);
      const iron = '#15130f';
      c.strokeStyle = iron;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(0, -4);
      c.lineTo(0, -56);
      c.stroke();
      c.strokeStyle = 'rgba(150,140,120,0.45)';
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(-0.6, -6);
      c.lineTo(-0.6, -54);
      c.stroke();
      // Crook arm and scroll.
      c.strokeStyle = iron;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, -54);
      c.quadraticCurveTo(6, -60, 11, -54);
      c.lineTo(11, -51);
      c.moveTo(0, -47);
      c.quadraticCurveTo(5, -47, 6, -52);
      c.stroke();
      // Finial.
      poly(c, [[0, -61], [-1.8, -56], [1.8, -56]], iron);
      // The hanging lamp: the flame sits about 43 px up, where render.js lights it.
      lampFrame(c, [11, -36], r);
    });
  }
  function lampSprite(frame) {
    return sprite('lamp-glow:' + frame, 44, 44, 22, 22, c => M.townLantern(c, 0, 0, 1.05, frame));
  }
  function lampGlow(c, x, y, time, seed) {
    const frame = Math.floor(time * 8 + Math.abs(seed)) % 3;
    const s = lampSprite(frame);
    c.drawImage(s.canvas, x - s.ax, y - 1.5 - s.ay);
  }

  // ------------------------------------------------------------------ the gate
  /** The lych gate's iron arch and its open leaves, drawn at the gate's centre. */
  function gateSprite(e) {
    const key = ['gate', e.arch ? 'a' : '', e.width].join('|');
    return sprite(key, 260, 200, 130, 140, (c, r) => {
      const half = e.width / 2,
        z0 = 44,
        iron = '#15130f';
      // Open leaves, swung inward (−y) against the inside of the wall.
      for (const side of [-1, 1]) {
        const hinge = side * half,
          len = half * 0.92,
          angle = (side < 0 ? 1 : -1) * 1.42,
          end = [hinge - side * Math.cos(Math.abs(angle)) * len, -Math.sin(Math.abs(angle)) * len];
        const A = (u, z) => P(hinge + (end[0] - hinge) * u, end[1] * u, z),
          bars = 7;
        for (const u of [0, 0.35, 0.7, 1]) {
          const [x, y] = A(u, 0);
          M.ao(c, x + 1, y + 1, 9.5, 3.6, 0.61);
        }
        c.strokeStyle = iron;
        c.lineWidth = 1.4;
        for (const z of [4, 20, 30]) {
          const a = A(0, z),
            b = A(1, z);
          c.beginPath();
          c.moveTo(a[0], a[1]);
          c.lineTo(b[0], b[1]);
          c.stroke();
        }
        for (let i = 0; i <= bars; i++) {
          const a = A(i / bars, 3),
            b = A(i / bars, 33 + (i === bars ? -3 : 0));
          c.lineWidth = i === 0 || i === bars ? 1.8 : 1.1;
          c.beginPath();
          c.moveTo(a[0], a[1]);
          c.lineTo(b[0], b[1]);
          c.stroke();
          poly(c, [[b[0], b[1] - 4], [b[0] - 1.4, b[1]], [b[0] + 1.4, b[1]]], iron);
          M.line(c, [[a[0] - 0.45, a[1] - 3], [b[0] - 0.45, b[1] + 2]],
            i % 3 ? '#626254b3' : '#564f42b3', 0.57);
          blob(c, a[0], a[1] - 4 - r() * 9, 0.72, 1.14, i % 2 ? '#4a2c1a' : '#342117');
          blob(c, b[0] - 0.35, b[1] - 1, 0.42, 0.48, '#77715f');
        }
        // A scroll in the middle of each leaf.
        const m = A(0.5, 25);
        c.lineWidth = 0.9;
        c.beginPath();
        c.arc(m[0], m[1], 3.2, 0, Math.PI * 1.6);
        c.stroke();
      }
      if (!e.arch) return;
      // The overthrow: an iron arch from pillar top to pillar top with a cross.
      const left = P(-half - 0.02, 0, z0 + 4),
        right = P(half + 0.02, 0, z0 + 4),
        mid = P(0, 0, z0 + 26);
      const curve = off => {
        c.beginPath();
        c.moveTo(left[0], left[1] - off);
        c.quadraticCurveTo(mid[0], mid[1] - 14 - off, right[0], right[1] - off);
      };
      c.strokeStyle = iron;
      c.lineWidth = 2;
      curve(0);
      c.stroke();
      c.lineWidth = 1.4;
      curve(7);
      c.stroke();
      c.strokeStyle = '#615a4db0';
      c.lineWidth = 0.5;
      curve(-0.8);
      c.stroke();
      // Little bars and rings between the two curves.
      c.strokeStyle = iron;
      c.lineWidth = 0.9;
      for (let i = 1; i < 12; i++) {
        const k = i / 12,
          x = left[0] + (right[0] - left[0]) * k,
          yb = (1 - k) * (1 - k) * left[1] + 2 * (1 - k) * k * (mid[1] - 14) + k * k * right[1];
        if (i % 3 === 0) {
          c.beginPath();
          c.arc(x, yb - 3.5, 2.4, 0, Math.PI * 2);
          c.stroke();
        } else {
          c.beginPath();
          c.moveTo(x, yb);
          c.lineTo(x, yb - 7);
          c.stroke();
        }
      }
      // The cross at the apex.
      const top = [mid[0], (left[1] + right[1]) / 4 + (mid[1] - 14) / 2 - 7];
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(top[0], top[1]);
      c.lineTo(top[0], top[1] - 14);
      c.moveTo(top[0] - 4.5, top[1] - 9.5);
      c.lineTo(top[0] + 4.5, top[1] - 9.5);
      c.stroke();
    });
  }

  // ------------------------------------------------------------------ flat details
  function flatSprite(f) {
    const v = f.v || '',
      key = ['flat', f.kind, v, (f.seed | 0) % 6, f.tone | 0].join('|');
    return sprite(key, 96, 64, 48, 32, (c, r) => {
      M.ao(c, 1, 1.5, f.kind === 'mound' ? 23 : 12, f.kind === 'mound' ? 9 : 4.5, 0.62);
      if (f.kind === 'mound') return mound(c, v, r);
      if (f.kind === 'flag') return flags(c, r);
      if (f.kind === 'step') return steppingStone(c, r);
      if (f.kind === 'shard') return shard(c, TONES[(f.tone | 0) % 4], r);
      if (f.kind === 'litter') return litter(c, r);
      if (f.kind === 'straw') return straw(c, r);
    });
  }
  /** A grave's outline on the ground: 0.42 wide (x), 0.9 long (y), centred. */
  const graveRect = (hx = 0.22, hy = 0.42) => [P(-hx, -hy), P(hx, -hy), P(hx, hy), P(-hx, hy)];
  function mound(c, v, r) {
    if (v === 'ledger') {
      // A flat stone over the grave, raised a little, with cut lines.
      const t = TONES[Math.floor(r() * 4)],
        a = graveRect(0.24, 0.42),
        up = a.map(([x, y]) => [x, y - 2.5]);
      poly(c, [a[3], a[2], up[2], up[3]], shade(t.side, -6));
      poly(c, [a[2], a[1], up[1], up[2]], shade(t.side, -16));
      M.ao(c, 1, 2, 24, 10);
      M.townStone(c, up, 622, [t.light, t.face, t.side], 1);
      c.save();
      c.beginPath();
      up.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.clip();
      for (let i = 0; i < 40; i++) blob(c, (r() - 0.5) * 40, (r() - 0.5) * 24, 0.5 + r(), 0.4 + r() * 0.5, shade(i % 3 ? t.dark : t.light, 0, 0.2));
      c.strokeStyle = shade(t.dark, 0, 0.55);
      c.lineWidth = 0.7;
      const cx = P(0, -0.22);
      c.beginPath();
      c.moveTo(cx[0] - 1, cx[1] - 4);
      c.lineTo(cx[0] + 1, cx[1] + 4);
      c.moveTo(cx[0] - 4, cx[1]);
      c.lineTo(cx[0] + 4, cx[1] + 0.5);
      c.stroke();
      lineFracture(c, [[-7, -4], [-4, -1], [-5, 3], [-2, 4], [-1, 8]], shade(t.dark, 0, 0.85), t.light);
      for (let i = 0; i < 9; i++) blob(c, (r() - 0.5) * 30, (r() - 0.5) * 16, 1 + r() * 2, 0.7 + r(), shade(MOSS[i % 4], 0, 0.55));
      c.restore();
      return;
    }
    if (v === 'kerb') {
      // A stone kerb with pale gravel inside.
      const t = TONES[3],
        a = graveRect(0.25, 0.43),
        b = graveRect(0.17, 0.35);
      poly(c, a, shade(t.side, -10), shade(t.dark, 0, 0.6), 0.6);
      poly(c, a.map(([x, y]) => [x, y - 1.5]), t.face, shade(t.dark, 0, 0.6), 0.6);
      poly(c, b.map(([x, y]) => [x, y - 1.5]), '#3e3d33');
      for (let i = 0; i < 60; i++) {
        const u = (r() - 0.5) * 0.32,
          w = (r() - 0.5) * 0.68,
          q = P(u, w);
        blob(c, q[0], q[1] - 1.5, 0.7, 0.5, shade('#686655', (r() - 0.5) * 50, 0.9));
      }
      return;
    }
    const sunken = v === 'sunken',
      fresh = v === 'fresh',
      a = graveRect(0.22, 0.42);
    const oval = (k, dx = 0, dy = 0) => {
      const q = a.map(([x, y]) => [x * k + dx, y * k + dy]);
      c.beginPath();
      c.moveTo((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2);
      for (let i = 0; i < 4; i++) {
        const p = q[(i + 1) % 4],
          n = q[(i + 2) % 4];
        c.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) / 2, (p[1] + n[1]) / 2);
      }
      c.closePath();
    };
    const ctr = P(0, 0);
    if (sunken) {
      // An old grave that has settled: a shallow hollow, darker than the turf, lit rim.
      oval(1.02);
      c.fillStyle = 'rgba(30,32,20,0.42)';
      c.fill();
      oval(0.8, 0.6, 0.8);
      c.fillStyle = 'rgba(22,24,15,0.35)';
      c.fill();
      c.strokeStyle = 'rgba(120,118,80,0.28)';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(ctr[0] + 1, ctr[1] + 1, 13, 7, 0.46, Math.PI * 0.95, Math.PI * 1.85);
      c.stroke();
    } else {
      // A raised hump: its shadow falls down-right, its top catches the light.
      oval(1.05, 2.2, 2.2);
      c.fillStyle = 'rgba(10,12,8,0.4)';
      c.fill();
      oval(1, -0.5, -2.0);
      const soil = c.createRadialGradient(-5, -7, 0, -1, -3, 21);
      soil.addColorStop(0, fresh ? '#655949' : '#59634b');
      soil.addColorStop(0.42, fresh ? '#53483c' : '#414d3b');
      soil.addColorStop(1, '#282b21');
      c.fillStyle = soil;
      c.fill();
    }
    // Clods, pebbles, and grass and dead stalks on the mound.
    for (let i = 0; i < (fresh ? 26 : 12); i++) {
      const u = (r() - 0.5) * 0.36,
        w = (r() - 0.5) * 0.76,
        q = P(u, w);
      blob(c, q[0], q[1] - (sunken ? 0 : 3), 0.6 + r() * 1.3, 0.5 + r() * 0.7, fresh ? shade('#6b6053', (r() - 0.5) * 40, 0.9) : shade('#4e5946', (r() - 0.5) * 30, 0.6));
    }
    if (!fresh) {
      for (let i = 0; i < 4; i++) {
        const q = P((r() - 0.5) * 0.36, (r() - 0.5) * 0.72);
        c.save();
        c.translate(q[0], q[1] - (sunken ? 0 : 2.5));
        footGrass(c, r, sunken ? 3 : 5, 6);
        c.restore();
      }
    }
    // Withered flowers on a few graves.
    if (fresh && r() < 0.5) {
      const q = P(0, -0.3);
      for (let i = 0; i < 4; i++) blob(c, q[0] + (r() - 0.5) * 6, q[1] + (r() - 0.5) * 3, 1.2, 0.9, ['#6e4a54', '#7d6a3e', '#5d3e46'][i % 3]);
    }
  }
  function flags(c, r) {
    // Worn, irregular flagstones filling one cell: earth and moss in the joints, a
    // few stones cracked or sunk, grass pushing up at the edges.
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        if (r() < 0.12) continue;
        const x0 = -0.5 + i * 0.5,
          y0 = -0.5 + j * 0.5,
          pts = [];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.5,
            rx = 0.22 + r() * 0.04,
            ry = 0.22 + r() * 0.04;
          pts.push(P(x0 + 0.25 + Math.cos(a) * rx, y0 + 0.25 + Math.sin(a) * ry));
        }
        const tone = (r() - 0.5) * 18,
          sunk = r() < 0.2;
        poly(c, pts.map(([x, y]) => [x + 0.8, y + 1.4]), 'rgba(16,15,11,0.55)');
        const g = c.createLinearGradient(pts[3][0], pts[3][1] - 8, pts[0][0], pts[0][1] + 8);
        g.addColorStop(0, shade('#64655a', tone + (sunk ? -14 : 0)));
        g.addColorStop(0.42, shade('#4e524b', tone));
        g.addColorStop(1, shade('#2e3934', tone + (sunk ? -14 : 0)));
        poly(c, pts, g, 'rgba(24,23,18,0.55)', 0.6);
        const [left, top, upper] = pts.slice(2, 5);
        M.line(c, [left, top, upper], sunk ? '#6268588f' : '#96927cb8', 0.75);
        c.save();
        M.path(c, pts);
        c.clip();
        const [cx, cy] = P(x0 + 0.25, y0 + 0.25);
        M.grain(c, [cx - 11, cy - 6, 22, 12], Math.floor(r() * 65536), 0.75);
        for (let k = 0; k < 8; k++) {
          const p = P(x0 + 0.08 + r() * 0.34, y0 + 0.08 + r() * 0.34);
          blob(c, p[0], p[1], 0.5 + r() * 0.8, 0.4 + r() * 0.4, shade(k % 2 ? '#26241d' : '#8c8775', 0, 0.22));
        }
        if (r() < 0.35) {
          const p = P(x0 + 0.1, y0 + 0.1 + r() * 0.3);
          c.strokeStyle = 'rgba(22,20,16,0.7)';
          c.lineWidth = 0.6;
          c.beginPath();
          c.moveTo(p[0], p[1]);
          c.lineTo(p[0] + 5 + r() * 5, p[1] + (r() - 0.5) * 4);
          c.lineTo(p[0] + 9 + r() * 5, p[1] + (r() - 0.5) * 4);
          c.stroke();
        }
        c.restore();
        for (let k = 0; k < 3; k++) {
          const p = pts[Math.floor(r() * pts.length)];
          blob(c, p[0], p[1], 1.2 + r() * 1.6, 0.7, shade(MOSS[k % 4], 0, 0.65));
        }
      }
    footGrass(c, r, 6, 34);
  }
  function steppingStone(c, r) {
    const pts = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2,
        k = 0.17 + r() * 0.05;
      pts.push(P(Math.cos(a) * k, Math.sin(a) * k));
    }
    M.ao(c, 1, 1, 11, 3.4);
    M.townStone(c, pts, Math.floor(r() * 65536), ['#72756c', '#49534a', '#2b332d']);
    M.line(c, [[-5, -0.4], [-1, -0.9], [0.2, 0.8], [3.7, 1.5]], '#374035', 0.65);
    blob(c, -2, -1, 3, 1.2, '#82907268');
  }
  function shard(c, t, r) {
    // The fallen top of a snapped stone, lying flat on its back.
    const a = [P(-0.18, -0.1), P(0.16, -0.16), P(0.2, 0.12), P(-0.14, 0.18)];
    poly(c, a.map(([x, y]) => [x, y + 2]), shade(t.side, -10));
    poly(c, a, t.face, shade(t.dark, 0, 0.7), 0.6);
    c.strokeStyle = shade(t.dark, 0, 0.6);
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(a[0][0] + 3, a[0][1] + 2);
    c.lineTo(a[1][0] - 3, a[1][1] + 3);
    c.stroke();
    for (let i = 0; i < 5; i++) blob(c, (r() - 0.5) * 12, (r() - 0.5) * 6, 1, 0.6, shade(MOSS[i % 4], 0, 0.6));
    footGrass(c, r, 4, 10);
  }
  function litter(c, r) {
    // Dead leaves and twigs blown against the wall.
    for (let i = 0; i < 16; i++) {
      const x = (r() - 0.5) * 30,
        y = (r() - 0.5) * 9;
      c.save();
      c.translate(x, y);
      c.rotate(r() * Math.PI);
      blob(c, 0, 0, 1.8 + r(), 0.9, ['#6b5233', '#7d6038', '#5a432a', '#857048'][i % 4]);
      c.restore();
    }
    c.strokeStyle = '#3c2f22';
    c.lineWidth = 0.7;
    for (let i = 0; i < 3; i++) {
      const x = (r() - 0.5) * 24,
        y = (r() - 0.5) * 6;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 6 + r() * 4, y + (r() - 0.5) * 3);
      c.stroke();
    }
    footGrass(c, r, 6, 26);
  }
  function straw(c, r) {
    footGrass(c, r, 14, 16);
  }

  // ------------------------------------------------------------------ drawing
  const lampSeed = e => e.x * 3.1 + e.y * 1.7;
  const oldProp = R.prop;
  R.prop = function (e) {
    if (!e.graveyard) return oldProp.call(this, e);
    const c = this.ctx,
      time = this.g.time || 0;
    this.graveyardDrawn = (this.graveyardDrawn || 0) + 1;
    if (e.type === 'grave') return blit(c, stoneSprite(e));
    if (e.type === 'gravewall') {
      if (e.pillar) {
        blit(c, pillarSprite(e));
        if (e.lamp) {
          const z = (e.gate ? 44 : 30) + 4 + 6.5;
          lampGlow(c, 0, -z, time, lampSeed(e));
        }
      } else blit(c, wallSprite(e));
      return;
    }
    if (e.type === 'gravegate') return blit(c, gateSprite(e));
    if (e.type === 'torch' && e.lantern) {
      // 'pillar' and 'brazier' lights are drawn by their pillar and by the crypt.
      if (e.lantern === 'post') {
        blit(c, postSprite());
        lampGlow(c, 11, -42.5, time, lampSeed(e));
      }
      return;
    }
    return oldProp.call(this, e);
  };

  // Flat details: drawn with the floor, after the ground cover, culled to the view.
  const oldFloor = R.drawFloor;
  R.drawFloor = function () {
    oldFloor.call(this);
    this.graveyardDrawn = 0;
    const y = this.g.map?.graveyard;
    if (!y) return;
    const b = this.bounds(2),
      W = y.wall;
    if (b.x1 < W.x0 - 2 || b.x0 > W.x1 + 3 || b.y1 < W.y0 - 2 || b.y0 > W.y1 + 3) return;
    const c = this.ctx,
      limit = C.vegetationTierLimit ? C.vegetationTierLimit(this.g.settings?.quality) : 2;
    const { x: ox, y: oy } = this.screen(0, 0);
    // The ground inside the wall lies darker and damper than the meadow outside
    // (one fill; the wall is drawn over its edge).
    const corner = (x, yy) => [(x - yy) * 32 + ox, (x + yy) * 16 + oy];
    c.save();
    c.fillStyle = 'rgba(18,20,12,0.2)';
    c.beginPath();
    [corner(W.x0 + 0.5, W.y0 + 0.5), corner(W.x1 + 0.5, W.y0 + 0.5), corner(W.x1 + 0.5, W.y1 + 0.5), corner(W.x0 + 0.5, W.y1 + 0.5)].forEach(([px, py], i) =>
      i ? c.lineTo(px, py) : c.moveTo(px, py)
    );
    c.closePath();
    c.fill();
    c.restore();
    for (const f of y.flats) {
      if (f.tier > limit) continue;
      const sx = (f.x - f.y) * 32 + ox,
        sy = (f.x + f.y) * 16 + oy;
      if (sx < -60 || sy < -40 || sx > this.W + 60 || sy > this.H + 40) continue;
      const s = f.sprite || (f.sprite = flatSprite(f));
      c.drawImage(s.canvas, Math.round(sx - s.ax), Math.round(sy - s.ay));
      this.graveyardDrawn++;
    }
  };

  // ------------------------------------------------------------------ the crypt
  // The crypt in the cemetery is drawn larger than the other atlas entrances, so it
  // stands as the mausoleum at the centre, with a carved lintel stone over its arch.
  // Its footprint behind the door blocks (graveyard.js `crypt`).
  const lintel = () =>
    sprite('crypt-lintel', 80, 40, 40, 20, (c, r) => {
      // A stone band sheared along the facade (it runs down-right), lettering cut in it.
      c.transform(1, 0.4, 0, 1, 0, 0);
      const w = 34,
        h = 7.5,
        t = TONES[2];
      poly(c, [[-w / 2 + 2.6, h / 2 + 1.6], [w / 2 + 2.6, h / 2 + 1.6], [w / 2 + 2.6, -h / 2 + 1.6], [-w / 2 + 2.6, -h / 2 + 1.6]], shade(t.side, -16));
      const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, shade(t.light, -4));
      g.addColorStop(1, shade(t.face, -14));
      poly(c, [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]], g, shade(t.dark, 0, 0.9), 0.7);
      // Corbels.
      for (const x of [-w / 2 + 2, w / 2 - 2]) poly(c, [[x - 2.4, h / 2], [x + 2.4, h / 2], [x + 1.2, h / 2 + 4], [x - 1.2, h / 2 + 4]], shade(t.face, -10), shade(t.dark, 0, 0.8), 0.5);
      c.strokeStyle = shade(t.dark, 0, 0.8);
      c.lineWidth = 0.8;
      c.setLineDash([1.8, 0.9, 1.1, 0.9]);
      c.beginPath();
      c.moveTo(-w / 2 + 5, 0.4);
      c.lineTo(w / 2 - 5, 0.4);
      c.stroke();
      c.setLineDash([]);
      for (let i = 0; i < 7; i++) blob(c, (r() - 0.5) * w, (r() - 0.5) * h, 0.8 + r() * 1.4, 0.5 + r() * 0.6, shade(MOSS[i % 4], 0, 0.55));
    });
  const oldObject = R.object;
  R.object = function (e) {
    const y = this.g.map?.graveyard;
    if (!(y && e.id === 'crypt-door' && this.g.area === 'village' && C.atlasReady?.('buildings')))
      return oldObject.call(this, e);
    const c = this.ctx,
      k = C.GRAVEYARD.cryptScale || 1;
    c.save();
    c.translate(0, 5);
    c.scale(k, k);
    c.translate(0, -5);
    oldObject.call(this, e);
    c.restore();
    // Over the arch's springing (atlas sprite px 286, 152 of 511 × 470, at 115 px tall).
    const sx = k * (-62.5 + 286 * (115 / 470)),
      sy = 5 + k * (-115 + 152 * (115 / 470));
    const s = lintel(),
      locked = e.requires && !this.g.flags[e.requires];
    c.save();
    if (locked) c.globalAlpha *= 0.85;
    c.drawImage(s.canvas, sx - s.ax, sy - s.ay);
    c.restore();
  };

  /** Paints every cached sprite kind once (tests and the warm-up after loading). */
  C.graveyardWarm = function (m) {
    const y = m?.graveyard;
    if (!y) return 0;
    for (const p of m.props) {
      if (!p.graveyard) continue;
      if (p.type === 'grave') stoneSprite(p);
      else if (p.type === 'gravewall') (p.pillar ? pillarSprite : wallSprite)(p);
      else if (p.type === 'gravegate') gateSprite(p);
      else if (p.type === 'torch' && p.lantern === 'post') postSprite();
    }
    for (const f of y.flats) f.sprite || (f.sprite = flatSprite(f));
    for (let frame = 0; frame < 3; frame++) lampSprite(frame);
    lintel();
    return sprites.size;
  };
})();
