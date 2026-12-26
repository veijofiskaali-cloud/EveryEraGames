'use strict';
// v0.24 world review: paints the pieces of world-coherence.js (yards, ruins, door
// settings, camps, road gates). Everything is painted in code at twice the size,
// cropped to its pixels and cached per kind, variant and biome; there are no new
// image files (the hillside outcrops reuse the rock sheet, assets/rocks-v07.png,
// that the wall pass already loads).
//
//  - blocking pieces are props with `site` (depth-sorted like every prop);
//  - ground details (`m.coherence.flats`: gardens, planks, fallen blocks, scree,
//    bedrolls, the dead, ash) are drawn with the floor, culled to the view, and the
//    minor ones (tier 1) are left out at Low quality;
//  - a camp fire is a `torch` prop with `lantern: 'camp'`, so render.js lights it
//    with the same pooled, flickering glow as every torch;
//  - Bellhollow's doorways facing +x are mirrored; the Unburied
//    dungeon doors are stone stairways (stairway.js) instead of loose steps; road portals are
//    timber road gates instead of a doorway or a stair;
//  - in the Unburied maps a blocked site cell is drawn as its piece, not as a rock
//    pile from the wall pass.
(() => {
  if (!globalThis.Cleric?.Renderer || typeof document === 'undefined') return;
  const C = Cleric,
    R = C.Renderer.prototype;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;
  if (!C.Stairway && typeof require === 'function') require('./stairway.js');

  // ------------------------------------------------------------------ helpers
  function rng(seed) {
    let s = seed | 0 || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      return ((s >>> 8) & 0xffffff) / 0x1000000;
    };
  }
  const keyHash = str => Array.from(str).reduce((n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) | 0, 17);
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const shade = (h, d, a = 1) => {
    const [r, g, b] = hex(h),
      f = v => Math.max(0, Math.min(255, Math.round(v + d)));
    return `rgba(${f(r)},${f(g)},${f(b)},${a})`;
  };
  /** A hex colour lightened or darkened by d (returns hex, for box()). */
  const tone = (h, d) => '#' + hex(h).map(v => Math.max(0, Math.min(255, Math.round(v + d))).toString(16).padStart(2, '0')).join('');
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
  function line(c, pts, stroke, lw) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  /**
   * An iso box from (x0, y0) to (x1, y1) (tiles) between heights z0 and z1 (px):
   * top, the +y face (left, lit) and the +x face (right, in shade). With `r` the
   * faces are weathered: speckled grain, a lighter worn edge and a few chips.
   */
  function box(c, x0, y0, x1, y1, z0, z1, col, outline = '#17140f', r = null) {
    const L = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)],
      Rt = [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)],
      T = [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)];
    poly(c, L, tone(col, -10), outline, 0.7);
    poly(c, Rt, tone(col, -34), outline, 0.7);
    poly(c, T, tone(col, 5), outline, 0.7);
    if (!r) return;
    M.weather(c, L, r() * 65536 | 0);
    M.weather(c, Rt, r() * 65536 | 0);
    M.weather(c, T, r() * 65536 | 0);
    M.rim(c, [T[3], T[0], T[1]], 'stone');

  }
  /** A rough broken stone: an irregular outline, a lit upper face, grain. */
  function chunk(c, x, y, s, col, r) {
    const pts = [];
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI,
        k = 0.75 + r() * 0.4;
      pts.push([x + Math.cos(a) * s * 1.3 * k, y + Math.sin(a) * s * k]);
    }
    pts.push([x + s * 1.1, y + s * 0.25], [x - s * 1.1, y + s * 0.3]);
    if (s >= 3) M.ao(c, x + s * 0.14, y + s * 0.23, s * 1.36, Math.max(1.2, s * 0.38));
    M.townStone(c, pts, Math.floor(r() * 65536), [tone(col, 27), tone(col, 5), tone(col, -28)]);
    const ridge = [pts[1], pts[2], pts[3], [x + s * 0.32, y - s * 0.51], [x + s * 0.6, y - s * 0.29]];
    line(c, ridge, tone(col, 40), Math.max(0.35, s * 0.052));
    if (s >= 4) {
      line(c, [ridge[3], [x + s * 0.16, y - s * 0.29], [x + s * 0.22, y - s * 0.13],
        [x + s * 0.05, y + s * 0.09]], tone(col, -34), 0.85);
      for (let i = 0; i < 7; i++) blob(c, x + (r() - 0.55) * s * 1.5, y - r() * s * 0.54,
        s * (0.035 + r() * 0.16), s * (0.024 + r() * 0.055),
        i % 2 ? '#46552f91' : '#5c624898');
    }
  }
  /**
   * A length of coursed rubble masonry: one block of wall with mortar courses and
   * staggered joints cut into its faces, grain and damp (see box()).
   */
  function masonry(c, x0, y0, x1, y1, z0, z1, col, r) {
    box(c, x0, y0, x1, y1, z0, z1, col, '#120f0b', r);
    const course = 6.5;
    for (let z = z0 + course, k = 0; z < z1 - 1.5; z += course, k++) {
      line(c, [P(x0, y1, z), P(x1, y1, z)], 'rgba(14,11,8,0.55)', 0.7);
      line(c, [P(x1, y1, z), P(x1, y0, z)], 'rgba(10,8,6,0.55)', 0.7);
      // Staggered joints.
      const n = Math.max(1, Math.round((x1 - x0) * 4));
      for (let j = 0; j <= n; j++) {
        const t = (j + (k % 2) * 0.5) / n;
        if (t <= 0.02 || t >= 0.98) continue;
        const x = x0 + (x1 - x0) * t;
        line(c, [P(x, y1, z - course), P(x, y1, z)], 'rgba(14,11,8,0.45)', 0.6);
      }
      const m2 = Math.max(1, Math.round((y1 - y0) * 4));
      for (let j = 0; j <= m2; j++) {
        const t = (j + (k % 2) * 0.5) / m2;
        if (t <= 0.02 || t >= 0.98) continue;
        const y = y1 + (y0 - y1) * t;
        line(c, [P(x1, y, z - course), P(x1, y, z)], 'rgba(10,8,6,0.45)', 0.6);
      }
    }
  }
  const shadow = (c, rx = 22, ry = 8, a = 0.73) => M.ao(c, 1, 3, rx, ry, a);

  // ------------------------------------------------------------------ biome palettes
  const BIOME = {
    village: { stone: '#3e4543', wood: '#4a3524', soil: '#35291f', grass: '#46552f', snow: false, cloth: '#8c7a5a' },
    border: { stone: '#44443d', wood: '#412e20', soil: '#372c22', grass: '#3f4b30', snow: false, cloth: '#78674e' },
    forest: { stone: '#383e38', wood: '#38271b', soil: '#2a2119', grass: '#2f3a24', snow: false, cloth: '#675841' },
    pass: { stone: '#484d49', wood: '#473428', soil: '#36342e', grass: '#465148', snow: true, cloth: '#736b5b' },
    city: { stone: '#45443b', wood: '#3d2c20', soil: '#373026', grass: '#424a34', snow: false, cloth: '#6f5e4a' },
    marsh: { stone: '#373d36', wood: '#34291e', soil: '#2d271e', grass: '#354229', snow: false, cloth: '#66634d' },
    mere: { stone: '#3b443e', wood: '#3c2d20', soil: '#2e2f26', grass: '#3b492e', snow: false, cloth: '#686953' },
    coast: { stone: '#41423e', wood: '#44352a', soil: '#343027', grass: '#404731', snow: false, cloth: '#746c5d' }
  };
  const biomeOf = g => BIOME[g.map?.ubBiome || 'village'] || BIOME.village;

  // ------------------------------------------------------------------ cache
  const sprites = new Map();
  C.coherenceSprites = sprites;
  /** Paints `fn(ctx, rnd)` at twice the size into w×h with its anchor at (ax, ay); cropped. */
  function sprite(key, w, h, ax, ay, fn, cache = sprites) {
    let s = cache.get(key);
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
    const k = canvas.getContext('2d');
    k.imageSmoothingQuality = 'high';
    k.drawImage(big, x0, y0, cw * 2, ch * 2, 0, 0, cw, ch);
    s = { canvas, ax: ax - x0 / 2, ay: ay - y0 / 2 };
    cache.set(key, s);
    return s;
  }
  const blit = (c, s) => c.drawImage(s.canvas, -s.ax, -s.ay);
  const countryStamps = new Map();
  C.countryStamp = (c, key, w, h, ax, ay, brush) =>
    blit(c, sprite(key, w, h, ax, ay, brush, countryStamps));

  // The rock sheet the wall pass uses (cached by the browser; no new file).
  let rockImage = null,
    rocksReady = false;
  if (typeof Image !== 'undefined') {
    rockImage = new Image();
    rockImage.onload = () => {
      if (globalThis.__ios12 && globalThis.__ios12Shrink) rockImage = globalThis.__ios12Shrink(rockImage);
      rocksReady = true;
    };
    if (!globalThis.ClericBoot?.deferArt?.(rockImage, 'assets/rocks-v07.png')) rockImage.src = 'assets/rocks-v07.png';
  }
  const ROCKS = [
    [15, 168, 485, 428],
    [29, 181, 485, 429],
    [25, 175, 494, 427],
    [16, 163, 484, 409],
    [27, 170, 479, 408],
    [33, 162, 500, 400]
  ];
  function rockAt(c, v, width, x, y, flip, tint) {
    if (!rocksReady) {
      chunk(c, x, y, width * 0.43, '#4b5148', rng(32 + v));
      return;
    }
    const b = ROCKS[v % 6],
      sw = b[2] - b[0] + 1,
      sh = b[3] - b[1] + 1,
      height = (width * sh) / sw;
    c.save();
    c.translate(x, y);
    if (flip) c.scale(-1, 1);
    c.drawImage(rockImage, (v % 3) * 512 + b[0], Math.floor((v % 6) / 3) * 512 + b[1], sw, sh, -width / 2, 10 - height, width, height);
    if (tint) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = tint;
      c.fillRect(-width / 2, 10 - height, width, height);
    }
    c.restore();
    const r = rng(v * 17 + 534);
    for (let i = 0; i < 13; i++) {
      const px = x + (r() - 0.5) * width * 0.61, py = y - r() * height * 0.43;
      blob(c, px, py, 1 + width * r() * 0.035, 0.6 + r() * 1.4, i % 3 ? '#4b5a3f77' : '#abb09465');
    }
    line(c, [[x - width * 0.13, y - height * 0.59], [x - width * 0.16, y - height * 0.48],
      [x - width * 0.08, y - height * 0.37], [x - width * 0.1, y - height * 0.31]], '#242b2580', 0.9);
  }
  function snowCap(c, cx, cy, rx, r) {
    for (let i = 0; i < 6; i++) blob(c, cx + (r() - 0.5) * rx * 1.4, cy + (r() - 0.5) * 4, rx * (0.25 + r() * 0.3), 2.5 + r() * 2, `rgba(232,236,238,${0.75 + r() * 0.2})`);
  }

  // ------------------------------------------------------------------ painters: yards
  function pin(c, x, y) {
    blob(c, x, y, 0.9, 0.85, '#272522');
    blob(c, x - 0.24, y - 0.22, 0.48, 0.38, '#756047');
  }
  function yardPost(c, r, B, x, y, h, w, split = false) {
    const lean = (r() - 0.5) * 4.8, tip = x + lean, top = y - h,
      cap = split ? 0.7 : 2.7;
    const g = c.createLinearGradient(x - w, top, x + w * 0.65, y);
    g.addColorStop(0, shade(B.wood, 24));
    g.addColorStop(0.55, shade(B.wood, -2));
    g.addColorStop(1, shade(B.wood, -15));
    M.ao(c, x + 1.2, y + 1, w + 4.1, 3.2);
    const post = [[x - w, y], [tip - w, top + 1], [tip - 0.4, top - cap], [tip + w, top + 0.7],
      [x + w, y], [x, y + 1]];
    poly(c, post, g, '#0a0705', 0.95);
    M.weather(c, post, r() * 65536 | 0, 'timber');
    poly(c, [[x + w * 0.28, y + 0.6], [tip + w * 0.28, top - 0.4], [tip + w, top + 0.7], [x + w, y]],
      shade(B.wood, -19));
    M.rim(c, [[tip - w + 0.3, top + 1], [tip - 0.4, top - cap], [tip + w - 0.4, top + 0.7]]);
    M.line(c, [[tip - w * 0.63, top + 1.1], [tip - w * 0.28, top + 0.1],
      [tip + w * 0.38, top + 1.2]], '#271c14c4', 0.64);
    for (let i = 0; i < 7; i++) {
      const t = r() * 0.8, u = Math.min(0.98, t + (0.12 + r() * 0.24));
      const off = (r() - 0.6) * w * 1.45;
      line(c, [[x + lean * t + off, y - h * t], [x + lean * u + off + 0.2, y - h * u]],
        i % 3 ? '#2e251a80' : '#73574080', 0.35 + r() * 0.4);
    }
    for (let i = 0; i < 4; i++) blob(c, x + (r() - 0.5) * w * 1.6, y - r() * 3.8, 0.6 + r(), 0.4, shade(B.grass, r() * 24, 0.7));
  }

  /** A horizontal brace, including a split end where a rail has snapped. */
  function yardRail(c, r, B, a, b, w, split = false) {
    const [x0, y0] = a, [x1, y1] = b, dir = Math.sign(x1 - x0);
    const end = split
      ? [[x1 - dir * 2, y1 - w / 2], [x1, y1 - 0.4], [x1 - dir * 3.6, y1 + 0.8]]
      : [[x1, y1 - w / 2]];
    const face = [[x0, y0 - w / 2], ...end, [x1 - (split ? dir * 3 : 0), y1 + w / 2], [x0, y0 + w / 2]];
    const midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
    poly(c, face, M.gradient(c, midX, midY - w / 2, midX, midY + w / 2,
      shade(B.wood, 20), shade(B.wood, -6), shade(B.wood, -24)), '#0a0705', 0.86);
    M.rim(c, [face[0], end[0]]);
    for (let i = 0; i < 6; i++) {
      const t = r() * 0.68, u = Math.min(0.9, t + 0.1 + r() * 0.22), z = (r() - 0.5) * w * 0.6;
      line(c, [[x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + z],
        [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + z + 0.18]], i % 2 ? '#392c2188' : '#8e7b6480', 0.45);
    }
  }

  const fenceTimber = B => ({ ...B, wood: tone(B.wood, -9), grass: '#35412e' });

  function fenceSprite(e, B) {
    const axis = e.axis || 'x', broken = !!e.broken;
    B = fenceTimber(B);
    return sprite('fence:' + axis + ':' + (e.v || 0) + ':' + broken + ':' + B.wood, 90, 70, 45, 50, (c, r) => {
      if (axis === 'corner') {
        yardPost(c, r, B, 0, 0, 23, 3.1, broken);
        return;
      }
      const at = (t, z = 0) => axis === 'x' ? P(t, 0, z) : P(0, t, z);
      yardRail(c, r, B, at(-0.49, 15), at(broken ? 0.16 : 0.49, broken ? 9 : 15), 3.7, broken);
      yardRail(c, r, B, at(-0.49, 7), at(broken ? -0.02 : 0.49, 7), 3.1, broken);
      const posts = broken ? [-0.46, -0.28, 0.45] : [-0.44, -0.22, 0, 0.22, 0.44];
      for (const t of posts) {
        const [x, y] = at(t);
        const h = broken && t > 0 ? 5 + r() * 2 : 18 + r() * 4;
        yardPost(c, r, B, x, y, h, Math.abs(t) > 0.4 ? 2.65 : 2.05, broken && t > 0);
        if (h > 10) {
          pin(c, x, y - 7);
          pin(c, x, y - (broken ? 12 : 15));
          if (Math.abs(t) > 0.4) for (let i = 0; i < 3; i++)
            line(c, [[x - 3, y - 16 + i], [x + 3, y - 14 + i]], i % 2 ? '#786854' : '#473d30', 0.7);
        }
      }
    });
  }

  function fenceGateSprite(e, B) {
    B = fenceTimber(B);
    return sprite('fencegate:' + e.axis + ':' + B.wood, 110, 75, 55, 51, (c, r) => {
      const alongX = e.axis === 'x';
      const [hx, hy] = alongX ? P(-0.5, 0) : P(0, -0.5);
      const [qx, qy] = alongX ? P(-0.6, 0.5) : P(0.5, -0.6);
      const far = alongX ? P(0.5, 0) : P(0, 0.5);
      yardPost(c, r, B, ...far, 25, 3.2);
      // The leaf stays swung back across the fence line, clear of the opening.
      for (const z of [6, 18]) yardRail(c, r, B, [hx, hy - z], [qx, qy - z], 3.4);
      for (let i = 1; i <= 5; i++) {
        const t = i / 5;
        yardPost(c, r, B, hx + (qx - hx) * t, hy + (qy - hy) * t, 19 + r() * 2, 1.95);
      }
      yardRail(c, r, B, [hx, hy - 6], [qx, qy - 18], 2.2);
      yardPost(c, r, B, hx, hy, 26, 3.25);
      for (const z of [6, 18]) {
        line(c, [[hx - 2, hy - z], [hx + 2, hy - z], [hx + 4 * Math.sign(qx - hx), hy - z + 0.7]], '#45433b', 1.8);
        pin(c, hx, hy - z);
      }
    });
  }

  /** Overlapping shingles on a quadrilateral roof slope, from eave to ridge. */
  function shingles(c, r, a, b, d, f, lit) {
    const point = (t, u) => [
      a[0] + (b[0] - a[0]) * t + ((d[0] - a[0]) * (1 - t) + (f[0] - b[0]) * t) * u,
      a[1] + (b[1] - a[1]) * t + ((d[1] - a[1]) * (1 - t) + (f[1] - b[1]) * t) * u
    ];
    poly(c, [a, b, f, d], shade('#41362c', lit - 12), '#0a0705', 1);
    M.rim(c, [a, d, f]);
    for (let row = 0; row < 4; row++) {
      const u = row / 4;
      for (let col = 0; col < 8; col++) {
        const t = col / 8, end = (col + 1) / 8, edge = u + r() * 0.044;
        const lower = point(t, edge), other = point(end, edge + r() * 0.025);
        const value = lit + (r() - 0.5) * 27;
        poly(c, [lower, other, point(end, u + 0.26), point(t, u + 0.26)], shade('#544131', value), '#2c231a', 0.6);
        line(c, [lower, other], shade('#6b5338', value, 0.85), 0.55);
        for (let i = 0; i < 2; i++) {
          const s = t + (end - t) * (0.15 + r() * 0.7);
          line(c, [point(s, u + 0.045), point(s + 0.007, u + 0.09 + r() * 0.12)], shade('#271f18', lit, 0.48), 0.4);
        }
        if ((row + col) % 4 === 1) {
          const s = t + (end - t) * 0.52;
          line(c, [point(s, edge), point(s + 0.017, u + 0.09), point(s + 0.01, u + 0.16)], '#140e09d9', 0.7);
          line(c, [point(s - 0.014, edge + 0.008), point(s + 0.006, u + 0.10)], '#806344b0', 0.53);
        }
        if (r() < 0.23) {
          const [x, y] = point(t + 0.06, u + 0.1);
          blob(c, x, y, 1.25, 0.55, '#64714b9c');
        }
      }
    }
  }
  function woodpileSprite(v, B) {
    return sprite('woodpile:' + v + ':' + B.wood, 100, 80, 50, 55, (c, r) => {
      shadow(c, 28, 9);
      // Split logs stacked under a little bark roof.
      const wood = B.wood;
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 6 - row; i++) {
          const x = -0.42 + i * 0.16 + row * 0.08,
            z = 4 + row * 7,
            [px, py] = P(x, 0.3, z);
          blob(c, px, py, 4.2, 3.6, '#2a1d12');
          blob(c, px - 0.4, py - 0.3, 3.4, 2.9, shade('#715237', (r() - 0.5) * 30));
          c.strokeStyle = '#725536a8';
          c.lineWidth = 0.55;
          c.beginPath();
          c.ellipse(px - 0.75, py - 0.4, 2.15, 1.75, -0.22, 0.2, 5.9);
          c.stroke();
          blob(c, px - 0.65, py - 0.3, 0.75, 0.55, '#684d35');
          line(c, [[px - 0.7, py - 0.3], [px + 1.7, py + 1.45]], '#5a432f', 0.55);
        }
      shingles(c, r, P(-0.6, 0.45, 34), P(0.55, 0.45, 34), P(-0.6, -0.2, 40), P(0.55, -0.2, 40), -7);
      poly(c, [P(-0.6, 0.45, 34), P(-0.6, 0.45, 2), P(-0.55, 0.45, 2), P(-0.55, 0.45, 34)], shade(wood, -4), '#1c140c', 0.6);
      poly(c, [P(0.55, 0.45, 34), P(0.55, 0.45, 2), P(0.5, 0.45, 2), P(0.5, 0.45, 34)], shade(wood, -20), '#1c140c', 0.6);
      if (v % 2) {
        const [ax, ay] = P(0.45, 0.6, 0);
        line(c, [[ax, ay], [ax + 9, ay - 14]], '#3b2a1a', 2);
        poly(c, [[ax + 6, ay - 16], [ax + 13, ay - 13], [ax + 11, ay - 10]], '#8d8f8c', '#2a2a28', 0.6);
      }
    });
  }
  function wellSprite(B, square = false) {
    return sprite('well:' + B.stone + ':' + B.wood + ':' + square, 116, 128, 58, 103, (c, r) => {
      c.save();
      if (square) c.scale(1.37, 1.27);
      M.ao(c, 2, 2.5, 29, 12.5);
      const stone = (angle, radius, z) => [Math.cos(angle) * radius, Math.sin(angle) * radius * 0.5 - z];
      const width = Math.PI / 8;
      // The mouth is open. The rear coping and the water sit behind the front courses.
      blob(c, 0, -16, 20.8, 10.1, shade(B.stone, 10));
      blob(c, 0, -15, 16, 7.4, '#202724');
      blob(c, -1.5, -12.8, 12.5, 3.4, '#3e4b40');
      line(c, [[-10, -13.1], [-3, -13.6], [4, -13.3]], '#92988297', 0.7);
      line(c, [[1.8, -11.2], [8, -11.6]], '#6b796e9c', 0.6);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 8; i++) {
          const a = i * width, b = a + width;
          const radius = 20 + (r() - 0.5) * 1.9, z = row * 5.3;
          const joint = row === 1 ? 0.38 * width * Math.sin(i * Math.PI / 8) : 0;
          const start = a + joint, end = b + (row === 1 ? 0.38 * width * Math.sin((i + 1) * Math.PI / 8) : 0);
          const tl = stone(end, radius, z + 5.7), tr = stone(start, radius, z + 5.7);
          const base = stone((start + end) / 2, radius, z + 1.4);
          const value = -12 + i * 3.1 + (r() - 0.5) * 22;
          poly(c, [tl, tr, stone(start, radius, z), base, stone(end, radius, z)], shade(B.stone, value), '#36322a', 0.65);
          line(c, [tl, tr], shade(B.stone, value + 35, 0.8), 0.65);
          for (let j = 0; j < 5; j++) {
            const [px, py] = stone(start + (end - start) * r(), radius, z + 1 + r() * 4);
            blob(c, px, py, 0.55 + r() * 0.75, 0.35, shade(B.stone, value + (r() < 0.5 ? 41 : -35), 0.68));
          }
          if (row === 0 || r() < 0.33) {
            const [mx, my] = base;
            blob(c, mx - 1, my - 0.9, 1.5 + r(), 0.8, shade(B.grass, 14, 0.75));
          }
        }
      }
      for (let i = 0; i < 16; i++) {
        const a = i * width, b = a + width, z = 16.25 + (r() - 0.5) * 1.2;
        const top = [stone(a, 21, z), stone(b, 21, z), stone(b, 15.4, z), stone(a, 15.4, z)];
        poly(c, top, shade(B.stone, 26 + Math.sin(a) * 6 - Math.cos(a) * 8 + (r() - 0.5) * 24), '#433e34', 0.6);
        line(c, [top[1], top[0]], shade(B.stone, 38, 0.8), 0.58);
        if (r() < 0.4) {
          const [x, y] = stone((a + b) * 0.5, 19.5, z);
          blob(c, x, y, 1.65, 0.65, shade(B.grass, 25, 0.64));
        }
      }
      for (const [x, y] of [[-17.5, -9], [17.5, -5]]) {
        yardPost(c, r, B, x, y, 47, 2.65);
        line(c, [[x - 2.5, y - 4], [x + 2.6, y - 4]], '#4a4741', 1.65);
        pin(c, x - 0.7, y - 4);
      }
      yardRail(c, r, B, [-17, -38], [18, -36], 4.4);
      line(c, [[18, -36], [22, -35], [22, -31], [24.5, -31]], '#49433b', 1.55);
      line(c, [[18, -36.7], [22, -35.6]], '#77674e', 0.65);
      line(c, [[2, -38.8], [2, -22]], '#8c7552', 0.82);
      for (const x of [0.2, 1.4, 2.6, 3.8]) line(c, [[x, -39.4], [x + 0.4, -35.9]], '#735a3f', 0.65);
      poly(c, [[-3.2, -23], [6.8, -23], [5.4, -16], [-2, -16]], '#745b3e', '#35291f', 0.7);
      blob(c, 1.8, -23.1, 5, 1.65, '#3f3328');
      line(c, [[-2.6, -18.3], [1.1, -17.8], [5.8, -18.4]], '#4a4840', 1.2);
      line(c, [[-2.4, -22.7], [-0.3, -25.5], [2, -26], [5.8, -22.7]], '#78664c', 0.6);
      // Hip roof and the small opening beneath it leave the windlass visible.
      shingles(c, r, [-28, -49], [10, -46], [-13, -71], [17, -65], 10);
      shingles(c, r, [10, -46], [29, -53], [17, -65], [19, -65], -13);
      line(c, [[-13, -71], [17, -65], [19, -65]], '#49372b', 2.65);
      line(c, [[-13, -71.8], [17, -65.8]], '#6b5338', 0.8);
      line(c, [[-27, -48.6], [10, -45.6], [28, -52.7]], '#37291e', 1.3);
      c.restore();
    });
  }

  function troughSprite(B) {
    return sprite('trough:' + B.wood, 90, 60, 45, 40, (c, r) => {
      shadow(c, 24, 8);
      box(c, -0.38, -0.14, 0.38, 0.14, 0, 5, B.wood, '#2e251c', r);
      box(c, -0.48, -0.23, 0.48, 0.23, 4, 14, B.wood, '#2e251c', r);
      const rim = [P(-0.38, -0.14, 14), P(0.38, -0.14, 14), P(0.38, 0.14, 14), P(-0.38, 0.14, 14)];
      poly(c, rim, '#282721', '#332a20', 1);
      poly(c, [P(-0.34, -0.1, 13), P(0.34, -0.1, 13), P(0.36, 0.12, 14), P(-0.33, 0.12, 14)], '#45514b');
      line(c, [P(-0.3, -0.055, 13), P(0.08, -0.055, 13)], '#a1aaa17d', 0.85);
      line(c, [P(-0.12, 0.06, 14), P(0.29, 0.06, 14)], '#7e93888c', 0.65);
      line(c, [rim[2], rim[3]], shade(B.wood, 64, 0.7), 0.65);
      for (const x of [-0.35, 0.34]) {
        const a = P(x, 0.233, 14), b = P(x, 0.233, 4);
        line(c, [a, b], '#434039', 1.7);
        pin(c, a[0], a[1] + 2);
      }
    });
  }
  function haySprite(v, B) {
    return sprite('hay:' + v, 100, 90, 50, 62, (c, r) => {
      shadow(c, 30, 10);
      const g = c.createRadialGradient(-8, -30, 4, 0, -18, 34);
      g.addColorStop(0, '#817049');
      g.addColorStop(0.6, '#594425');
      g.addColorStop(1, '#332819');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-28, 0);
      c.bezierCurveTo(-30, -26, -14, -46, 0, -46);
      c.bezierCurveTo(14, -46, 30, -26, 28, 0);
      c.bezierCurveTo(14, 7, -14, 7, -28, 0);
      c.fill();
      c.strokeStyle = '#3d2e14';
      c.lineWidth = 0.9;
      c.stroke();
      c.save();
      c.clip();
      for (let i = 0; i < 95; i++) {
        const x = (r() - 0.5) * 55,
          y = -r() * 46;
        line(c, [[x, y], [x + (r() - 0.5) * 6, y + 3 + r() * 4]], `rgba(${r() < 0.5 ? '137,116,69' : '45,33,22'},0.6)`, 0.7);
      }
      if (v % 2) line(c, [[-26, -14], [-8, -11], [11, -12], [26, -16]], '#594522', 1.15);
      c.restore();
      for (let i = 0; i < 15; i++) {
        const x = (r() - 0.5) * 60, y = 1 + r() * 5;
        line(c, [[x, y], [x + 1 + r() * 3, y - 1 - r() * 1.5]], '#99804c9c', 0.57);
      }
    });
  }
  // The brush is clipped to the silhouette so cracks, grain and frayed fabric
  // follow the face underneath. Direction is in projected screen coordinates.
  function texturedFace(c, r, points, colors, direction, density = 1) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    poly(c, points, M.gradient(c, x + w * 0.12, y, x + w * 0.7, y + h, ...colors), '#0a0705d9', 0.85);
    c.save();
    M.path(c, points);
    c.clip();
    M.grain(c, [x, y, w, h], r() * 65536 | 0);
    for (let i = 0; i < Math.min(220, 8 + w * h * 0.13 * density); i++) {
      const px = x + r() * w, py = y + r() * h, len = 0.2 + r() * 1.15;
      line(c, [[px, py], [px + direction[0] * len, py + direction[1] * len],
        [px + direction[0] * len * 1.4, py + direction[1] * len * 1.4 + (r() - 0.5) * 0.6]],
      i % 4 === 0 ? '#8c7a5a80' : i % 4 === 1 ? '#15191285' : '#50433272', 0.3 + r() * 0.55);
    }
    c.restore();
  }

  function timberFace(c, r, B, points, direction, light = 0) {
    texturedFace(c, r, points, [shade(B.wood, light + 23), shade(B.wood, light - 3),
      shade(B.wood, light - 32)], direction);
  }

  function damp(c, r, B, x, y, width, height, count) {
    for (let i = 0; i < count; i++) {
      blob(c, x + (r() - 0.5) * width, y + (r() - 0.5) * height, 0.4 + r() * 1.8,
        0.22 + r() * 0.85, shade(B.grass, (r() - 0.37) * 48, 0.46 + r() * 0.4));
    }
  }

  function barrel(c, r, B, x, y, scale = 1) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    M.ao(c, 2, 1, 15, 6);
    const body = [[-8, -24], [-10, -20], [-11, -12], [-9, -3], [-6, 0], [1, 1],
      [8, -1], [10, -4], [11, -13], [9, -22], [6, -26]];
    timberFace(c, r, B, body, [0.2, 5], 0);
    for (const t of [-0.85, -0.58, -0.25, 0.14, 0.52, 0.82]) {
      line(c, [[t * 8, -24], [t * 11, -13], [t * 9, -4], [t * 6.5, 0]], '#211b17bd', 0.64);
      line(c, [[t * 8 + 0.75, -24], [t * 11 + 0.75, -13], [t * 8 + 0.75, -3]], '#ab8d635e', 0.5);
    }
    for (const z of [-19, -6.5]) {
      const w = z < -10 ? 10.1 : 9.8;
      const band = [[-w, z - 1.6], [-w * 0.6, z - 0.1], [0, z + 0.6],
        [w * 0.65, z - 0.6], [w, z - 2], [w, z + 0.4], [w * 0.65, z + 1.9],
        [0, z + 3], [-w * 0.6, z + 2.4], [-w, z + 0.8]];
      texturedFace(c, r, band, ['#57534a', '#33312a', '#171914'], [2, 0.25]);
      line(c, [[-7, z + 1.5], [-2, z + 2.3], [3, z + 2.1]], '#8b5b40', 0.65);
      pin(c, -3, z + 0.9);
    }
    const lid = [[-9, -24], [-7, -27], [-1, -28], [5, -27.8], [9, -25.6],
      [9, -23.6], [5, -21.7], [-2, -21], [-7, -22]];
    timberFace(c, r, B, lid, [4, -0.45], 13);
    line(c, [[-8, -25.4], [-4, -26.8], [2, -27.2], [6, -26.7]], '#8c72568e', 0.95);
    line(c, [[-7, -24], [-2, -23.7], [7, -25]], '#322920', 0.65);
    damp(c, r, B, -4, -1.6, 9, 2.5, 12);
    c.restore();
  }

  function barrelSprite(B, n = 1) {
    return sprite('barrel:' + n + ':' + B.wood, 80, 70, 40, 50, (c, r) => {
      barrel(c, r, B, -5, -1);
      if (n > 1) barrel(c, r, B, 10, 5, 0.87);
    });
  }

  function sacksSprite(B) {
    return sprite('sacks:' + B.cloth, 80, 60, 40, 44, c => {
      M.sack(c, 0, -4, 10, false, B.cloth);
      M.sack(c, -8, 2, 14, false, clothTone(B.cloth, -8));
      M.sack(c, 8, 4, 12, false, clothTone(B.cloth, -19));
    });
  }
  function cartWheel(c, r, B, x, y, sx, sy, twist = 0, broken = false) {
    c.save();
    c.translate(x, y);
    c.rotate(twist);
    c.scale(sx, sy);
    const rim = Array.from({ length: 19 }, (_, i) => {
      const a = i * Math.PI / 9;
      const radius = 11 + (r() - 0.5) * 0.75;
      return [Math.cos(a) * radius, Math.sin(a) * radius];
    });
    const circle = (a, b, d) => Array.from({ length: 17 }, (_, i) => {
      const angle = a + (b - a) * i / 16;
      return [Math.cos(angle) * d, Math.sin(angle) * d];
    });
    line(c, rim.map(([x, y]) => [x + 1.3, y + 0.7]), '#161b18', 3.8);
    line(c, rim, '#514737', 2.9);
    line(c, circle(2.7, 5.85, 11.6), '#95836e', 0.8);
    line(c, circle(-0.15, 2.4, 10.3), '#332a22', 1);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.28) * Math.PI / 4, u = Math.cos(a), v = Math.sin(a);
      const start = broken && i === 1 ? 7.3 : 1.7;
      timberFace(c, r, B, [[u * start - v * 0.8, v * start + u * 0.8],
        [u * 10 - v * 0.65, v * 10 + u * 0.65], [u * 10 + v * 0.85, v * 10 - u * 0.85],
        [u * start + v, v * start - u]], [u * 3, v * 3], Math.sin(a) * -10);
      blob(c, u * 11, v * 11, 0.6, 0.56, i % 2 ? '#855d43' : '#272825');
    }
    blob(c, 0, 0, 3.7, 3.5, M.gradient(c, -2, -2, 2, 3, '#998365', '#5a4736', '#242825'));
    blob(c, -0.6, -0.7, 1.3, 1.2, '#212420');
    pin(c, -1, -1);
    c.restore();
  }

  function cartSprite(e, B) {
    const facing = e.facing || 'x', broken = !!e.broken, overturned = !!e.overturned;
    return sprite('cart:' + facing + ':' + (overturned ? 'overturned' : Number(broken)) + ':' + B.wood,
      158, 128, 79, 91, (c, r) => {
        M.ao(c, 3, 4, 44, 14);
        const pt = (l, w, z) => facing === 'x' ? P(l, w, z) : P(w, l, z);
        const wheel = (w, tilt, split) => {
          const [x, y] = pt(-0.05, w, 10);
          cartWheel(c, r, B, x, y, 0.79, 1, tilt, split);
        };
        c.save();
        if (overturned) {
          c.translate(2, 8);
          c.transform(0.94, -0.14, 0.45, 1.02, 0, 0);
        } else if (broken) {
          c.translate(0, 4);
          c.rotate(facing === 'x' ? 0.24 : -0.24);
        }
        if (!broken) wheel(-0.44, -0.12, false);
        const grain = facing === 'x' ? [6, 3] : [-6, 3];
        const bed = (l, w, z) => {
          if (!overturned) return pt(l, w, z);
          return pt(l, w * 0.38, z + w * 40 - 4);
        };
        for (const w of [-0.28, 0.28]) {
          const a = bed(0.35, w, 15), b = pt((broken || overturned) && w > 0 ? 0.88 : 1.26, w * 0.97, 3);
          yardRail(c, r, B, a, b, 4.4, broken || overturned);
          pin(c, a[0], a[1]);
        }
        for (let i = 0; i < 5; i++) {
          const w = -0.39 + 0.154 * i, u = w + 0.157;
          const tail = -0.6 + (r() - 0.5) * 0.09, tip = 0.57 + (r() - 0.5) * 0.08;
          timberFace(c, r, B, [bed(tail, w, 20), bed(tip, w, 20), bed(tip - 0.02, u, 20),
            bed(tail + 0.04, u, 20)], grain, 3 + r() * 17);
          const beam = bed(0.45, u - 0.06, 20);
          pin(c, beam[0], beam[1]);
        }
        for (const w of [-0.42, 0.42]) {
          const a = bed(-0.63, w, 21), b = bed(0.6, w, 21);
          yardRail(c, r, B, a, b, 5.4, broken || overturned);
          for (const l of [-0.44, 0.41]) {
            const [x, y] = bed(l, w, 21);
            M.iron(c, [[x - 1.25, y - 2.7], [x + 1.2, y - 1.8], [x + 1.2, y + 2.8], [x - 1.4, y + 2.6]]);
            pin(c, x, y);
          }
        }
        const tailA = bed(-0.61, -0.44, 19), tailB = bed(-0.61, 0.44, 19);
        yardRail(c, r, B, tailA, tailB, 4.5, broken);
        if (overturned) {
          const [x, y] = bed(-0.1, 0.42, 29);
          line(c, [[x - 3, y - 4], [x + 9, y + 11]], '#322f27', 4.5);
          line(c, [[x - 3, y - 4], [x + 8, y + 10]], '#857359', 0.9);
          cartWheel(c, r, B, x, y - 5, 1.03, 1.06, 0.18, true);
        } else {
          wheel(0.44, -0.12, broken);
        }
        c.restore();
        if (broken && !overturned) {
          const [x, y] = pt(0.24, 0.95, 0);
          M.ao(c, x + 1, y + 1, 15, 6);
          cartWheel(c, r, B, x, y, 1, 0.43, 0, true);
        }
      });
  }

  // ------------------------------------------------------------------ painters: stone
  function rubbleSprite(v, B, kind) {
    const stone = kind === 'timber' ? B.wood : B.stone;
    return sprite('rubble:' + v + ':' + stone + ':' + (B.snow ? 1 : 0), 100, 70, 50, 48, (c, r) => {
      shadow(c, 30, 10, 0.5);
      // A heap of broken stone: rough chunks, big ones under, smaller on top, and
      // one or two squared blocks from the masonry it fell from.
      const pieces = [];
      for (let i = 0; i < 12; i++) pieces.push({ x: (r() - 0.5) * 44, y: (r() - 0.5) * 12, s: 5 + r() * 7, z: i < 6 ? 0 : 6 + r() * 10, t: (r() - 0.5) * 26 });
      pieces.sort((a, b) => a.y - b.y + (a.z - b.z) * 0.4);
      for (const p of pieces) {
        if (kind === 'timber') {
          const a2 = [p.x - p.s * 1.8, p.y - p.z],
            b2 = [p.x + p.s * 1.8, p.y - p.z - p.s * 0.6];
          line(c, [a2, b2], '#1c140c', 5);
          line(c, [a2, b2], tone(stone, p.t), 3.4);
        } else chunk(c, p.x, p.y - p.z, p.s, tone(stone, p.t), r);
      }
      if (kind !== 'timber' && r() < 0.7) box(c, -0.18, -0.05, 0.12, 0.2, 10, 19, tone(stone, 4), '#17140f', r);
      for (let i = 0; i < 5; i++) blob(c, (r() - 0.5) * 50, -r() * 10, 3 + r() * 3, 1.2, 'rgba(78,96,52,0.6)');
      if (B.snow) snowCap(c, 0, -16, 22, r);
    });
  }
  function weatheredStone(c, r, B, outline, light = 0) {
    M.townStone(c, outline, r() * 65536 | 0,
      [tone(B.stone, Math.min(51, light + 32)), tone(B.stone, light + 3), tone(B.stone, light - 31)]);

  }

  function ledgeSnow(c, r, points) {
    texturedFace(c, r, points, ['#c5ceca', '#9fa9a5', '#687675'], [1.5, 0.1], 0.65);
    const [a, b] = points;
    line(c, [a, b], '#d9ddcf9f', 0.72);
  }

  function wallstubSprite(e, B, kind) {
    const facing = e.facing || 'x', v = e.v2 ?? e.v ?? 0;
    return sprite('wallstub:' + facing + ':' + v + ':' + B.stone + ':' + (kind || '') + ':' + Number(B.snow),
      116, 113, 58, 84, (c, r) => {
        M.ao(c, 4, 5, 33, 12);
        const stone = kind === 'wet' ? { ...B, stone: tone(B.stone, -12) } : B;
        const at = (l, w, z) => facing === 'x' ? P(l, w, z) : P(w, l, z);
        const h = [39, 51, 35, 25][v % 4];
        const highEnd = v % 2 ? 0.91 : 0.12;
        const profile = Array.from({ length: 10 }, (_, i) =>
          Math.max(6, h * (1 - 1.08 * Math.abs(i / 9 - highEnd)) + (r() - 0.55) * 11));
        const edge = (i, w) => at(-0.56 + i * 0.124, w, profile[i]);
        const front = 0.19, back = -0.21;
        const top = [...profile.map((_, i) => edge(i, back)),
          ...profile.map((_, i) => edge(i, front)).reverse()];
        weatheredStone(c, r, stone, top, 12);
        for (let i = 0; i < 9; i++) {
          const a = edge(i, front), b = edge(i + 1, front);
          line(c, [edge(i, back), a], shade(stone.stone, -21, 0.63), 0.73);
          if (i % 3 !== 2) line(c, [a, b], shade(stone.stone, 48, 0.55), 0.8);
        }
        const end = facing === 'x' ? 0.55 : -0.56, endIndex = facing === 'x' ? 9 : 0;
        weatheredStone(c, r, stone, [at(end, front, 0), at(end, back, 0), edge(endIndex, back), edge(endIndex, front)], -15);
        for (let z = 7; z < profile[endIndex] - 3; z += 8)
          line(c, [at(end, front, z), at(end, back, z)], '#272824', 0.85);
        const face = [at(-0.56, front, 0), at(0.55, front, 0),
          ...profile.map((_, i) => edge(i, front)).reverse()];
        weatheredStone(c, r, stone, face, facing === 'x' ? 5 : -1);
        c.save();
        M.path(c, face);
        c.clip();
        for (let z = 0, row = 0; z < h + 8; z += 7.6, row++) {
          for (let l = -0.72 + (row % 2) * 0.13; l < 0.56; l += 0.26) {
            const shift = (r() - 0.5) * 0.05, height = 6.3 + r() * 1.1;
            const a = at(l + shift, front, z + height), b = at(l + 0.24, front, z + height - r());
            weatheredStone(c, r, stone, [at(l + 0.015, front, z + 1), a, b,
              at(l + 0.25, front, z + 1.5)], (r() - 0.52) * 32);
            line(c, [a, b], shade(stone.stone, 54, 0.47), 0.55);
          }
        }
        const [mx, my] = edge(v % 2 ? 7 : 2, front);
        damp(c, r, B, mx, my + 11, 12, 22, 38);
        c.restore();
        damp(c, r, B, 3, 5, 44, 8, 24);
        if (B.snow) {
          const i = v % 2 ? 7 : 1;
          const a = edge(i, back), b = edge(i + 2, back);
          const d = edge(i + 2, front), f = edge(i, front);
          ledgeSnow(c, r, [[a[0], a[1] - 1], [b[0], b[1] - 1], [d[0] + 1, d[1] + 1],
            [d[0] - 4, d[1] + 2], [f[0], f[1] + 1]]);
        }
      });
  }

  function outcropSprite(e, B) {
    const big = !!e.big,
      v = (e.v2 ?? 0) % 6,
      style = e.style || 'hill';
    return sprite('outcrop:' + style + ':' + v + ':' + (big ? 1 : 0) + ':' + B.grass + ':' + (B.snow ? 1 : 0) + ':' + (rocksReady ? 1 : 0), 220, 200, 110, 140, (c, r) => {
      // An earth bank under the rock: the hillside the door is cut into.
      const w = big ? 150 : 104;
      M.ao(c, 2, 5, w * 0.53, 12);
      const g = c.createLinearGradient(0, -40, 0, 10);
      g.addColorStop(0, shade(B.grass, -4));
      g.addColorStop(1, shade(B.soil, -6));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-w / 2, 6);
      c.bezierCurveTo(-w / 2.2, -26 - (big ? 18 : 6), w / 2.4, -30 - (big ? 18 : 6), w / 2, 6);
      c.bezierCurveTo(w / 4, 14, -w / 4, 14, -w / 2, 6);
      c.fill();
      for (let i = 0; i < 26; i++) {
        const x = (r() - 0.5) * w * 0.9,
          y = -r() * (big ? 34 : 22);
        line(c, [[x, y + 4], [x + (r() - 0.5) * 3, y - 2 - r() * 4]], shade(B.grass, 20 + r() * 20, 0.7), 1);
      }
      const tint = style === 'quarry' ? 'rgba(170,150,110,0.12)' : style === 'cliff' ? 'rgba(40,46,52,0.14)' : null;
      if (big) {
        rockAt(c, v, 118, -18, -14, r() < 0.5, tint);
        rockAt(c, (v + 2) % 6, 100, 24, -6, r() < 0.5, tint);
        if (style === 'cliff') rockAt(c, (v + 4) % 6, 96, 4, -40, r() < 0.5, tint);
        rockAt(c, (v + 1) % 6, 70, -4, 6, r() < 0.5, tint);
      } else {
        rockAt(c, v, 84, 0, -4, r() < 0.5, tint);
        if (style === 'cliff') rockAt(c, (v + 3) % 6, 60, 10, -26, r() < 0.5, tint);
      }
      if (style === 'quarry' && big) {
        // Drill marks down a cut face of the big rock.
        for (let i = 0; i < 6; i++) line(c, [[-30 + i * 6, -46 - i * 1.6], [-29 + i * 6, -22 - i * 1.6]], 'rgba(30,26,20,0.45)', 0.9);
      }
      if (B.snow) snowCap(c, 0, big ? -52 : -32, big ? 40 : 26, r);
    });
  }
  function cutblockSprite(v, B) {
    return sprite('cutblock:' + v + ':' + B.stone, 90, 80, 45, 55, (c, r) => {
      shadow(c, 26, 9);
      const col = ['#58524a', '#4f4a42', '#5d574d', '#4a453d'][v % 4];
      box(c, -0.4, -0.25, 0.3, 0.25, 0, 20, col, '#17140f', r);
      if (v % 2) box(c, -0.25, -0.15, 0.15, 0.15, 20, 32, tone(col, 6), '#17140f', r);
      for (let i = 0; i < 4; i++) line(c, [P(-0.4 + i * 0.18, 0.25, 2), P(-0.4 + i * 0.18, 0.25, 18)], 'rgba(60,52,40,0.4)', 0.7);
    });
  }
  function standingSprite(v, B) {
    return sprite('standing:' + v + ':' + B.stone + ':' + Number(B.snow), 74, 145, 37, 112, (c, r) => {
      const h = 52 + v * 7, lean = (v % 2 ? 1 : -1) * 5;
      const front = [[-11, 1], [-13, -h * 0.34], [-10, -h * 0.59],
        [-9 + lean, -h * 0.85], [-5 + lean, -h + 1], [1 + lean, -h - 3],
        [5 + lean, -h], [3, -h * 0.69], [5, -h * 0.51], [3, -h * 0.23], [7, 3], [-3, 5]];
      M.ao(c, 3, 3, 20, 8);
      weatheredStone(c, r, B, [[7, 3], [3, -h * 0.23], [5, -h * 0.51], [3, -h * 0.69],
        [5 + lean, -h], [10 + lean, -h + 3], [14, -h * 0.45], [12, -3]], -15);
      weatheredStone(c, r, B, front, 7);
      line(c, front.slice(1, 7), shade(B.stone, 71, 0.64), 1.15);
      for (const [x, y] of [[-5, -h * 0.68], [-8, -h * 0.43], [-2, -h * 0.29]]) {
        const seam = [[x - 3, y - 2], [x + 4, y], [x + 1, y + 4], [x + 3, y + 7]];
        line(c, seam.map(([a, b]) => [a - 0.7, b + 0.75]), shade(B.stone, 64, 0.44), 0.75);
        line(c, seam, '#292b24', 0.82);
      }
      damp(c, r, B, -5, -14, 11, 24, 43);
      damp(c, r, B, 2, 1, 24, 6, 25);
      if (B.snow) ledgeSnow(c, r, [[lean - 5, -h], [lean + 1, -h - 4], [lean + 8, -h + 1],
        [lean + 4, -h + 4], [lean + 1, -h + 2], [lean - 3, -h + 2]]);
    });
  }

  function tombstoneSprite(v, B) {
    return sprite('tombstone:' + v + ':' + B.stone, 70, 90, 35, 65, (c, r) => {
      M.ao(c, 3, 2, 20, 7);
      c.save();
      c.rotate((v - 1.5) * 0.066);
      const h = 32 + v * 2;
      weatheredStone(c, r, B, [[-12, 2], [-11, -4], [10, -5], [14, -1], [12, 4], [-7, 5]], -6);
      weatheredStone(c, r, B, [[5, 1], [5, -h], [10, -h + 4], [12, -h + 9], [11, -2]], -15);
      const front = [[-9, 1], [-10, -h + 10], [-8, -h + 4], [-4, -h + 1],
        [1, -h - 1], [6, -h + 2], [8, -h + 7], [6, -h + 9], [8, -h + 13], [7, 1]];
      weatheredStone(c, r, B, front, 9);
      line(c, front.slice(1, 7), shade(B.stone, 70, 0.62), 0.85);
      const cut = [[-6, -8], [-7, -h + 11], [-4, -h + 6], [1, -h + 4], [4, -h + 8], [5, -9]];
      line(c, cut, '#34332a', 1.15);
      line(c, cut.map(([x, y]) => [x - 0.55, y + 0.65]), '#9e967c82', 0.7);
      for (let i = 0; i < 3; i++) {
        const y = -h + 15 + i * 4;
        for (let j = 0; j < 3; j++) {
          const x = -4.7 + j * 2.8;
          line(c, [[x, y + r() * 1.8], [x + 1.4, y - 0.3]], '#33362cbf', 0.66);
        }
      }
      damp(c, r, B, -3, -3, 18, 8, 26);
      c.restore();
    });
  }

  function columnSprite(v, B) {
    return sprite('column:' + v + ':' + B.stone, 78, 140, 39, 112, (c, r) => {
      const h = [70, 48, 88, 36][v % 4];
      M.ao(c, 4, 4, 25, 9);
      const base = [[-19, -4], [-7, -11], [7, -11], [18, -5], [17, 1], [2, 8], [-17, 2]];
      weatheredStone(c, r, B, base, 1);
      weatheredStone(c, r, B, [[-18, -4], [-6, -11], [7, -11], [17, -5], [2, 2]], 13);
      const broken = [[-11, -h + 3], [-8, -h - 2], [-5, -h + 1], [0, -h - 4], [4, -h],
        [7, -h - 6], [11, -h + 1]];
      const face = [...broken, [10, -9], [7, -6], [-2, -5], [-10, -8]];
      weatheredStone(c, r, B, face, 6);
      c.save();
      M.path(c, face);
      c.clip();
      for (let i = -2; i <= 2; i++) {
        const x = i * 4;
        line(c, [[x, -h - 4], [x - 0.45, -h * 0.58], [x, -12], [x + 0.75, -9]], '#2b2e27a8', 1.6);
        line(c, [[x - 1, -h - 4], [x - 1.1, -h * 0.58], [x - 0.7, -12]], shade(B.stone, i < 1 ? 67 : 41, 0.61), 0.8);
      }
      for (const y of [-h * 0.66, -17])
        line(c, [[-11, y], [-5, y + 1.4], [1, y + 1], [10, y - 0.8]], '#242922ba', 0.8);
      damp(c, r, B, -5, -11, 9, 19, 27);
      c.restore();
      weatheredStone(c, r, B, [...broken, [8, -h - 7], [2, -h - 8], [-5, -h - 6]], 15);
      line(c, broken, shade(B.stone, 67, 0.7), 0.85);
      damp(c, r, B, -9, -1, 14, 8, 22);
    });
  }

  function ribsSprite(v, B) {
    return sprite('ribs:' + v + ':' + B.wood, 118, 122, 59, 91, (c, r) => {
      M.ao(c, 4, 4, 35, 11);
      const feet = [];
      for (let i = 0; i < 5; i++) {
        const x = -28 + i * 13 + r() * 3;
        const base = (i - 2) * 2, h = 37 + Math.sin(i * 0.65) * 23 - (v % 2) * i * 3;
        const rib = [[x - 3, base + 2], [x - 9, base - h * 0.2], [x - 10, base - h * 0.47],
          [x - 6, base - h * 0.75], [x + 1, base - h], [x + 0.6, base - h + 7],
          [x + 5, base - h - r() * 5], [x + 4, base - h + 8], [x - 1, base - h * 0.65],
          [x - 3.2, base - h * 0.39], [x + 3, base + 3]];
        timberFace(c, r, B, rib, [0.6, 7], -5 + i * 2);
        line(c, rib.slice(0, 5), shade(B.wood, 66, 0.58), 0.87);
        line(c, [[x - 4, base - h * 0.21], [x - 6, base - h * 0.43], [x - 3, base - h * 0.69]],
          '#252921b9', 0.85);
        pin(c, x - 5.4, base - h * 0.48);
        damp(c, r, B, x - 1, base - 4, 7, 8, 12);
        feet.push([x, base]);
      }
      yardRail(c, r, B, [-32, -1], [31, 8], 5.8, true);
      for (const [x, y] of feet) pin(c, x, y + 2.4);
      damp(c, r, B, 2, 8, 55, 6, 16);
    });
  }

  function cairnSprite(v, B) {
    return sprite('cairn:' + v + ':' + B.stone + ':' + (B.snow ? 1 : 0), 70, 80, 35, 58, (c, r) => {
      shadow(c, 18, 7);
      let z = 0;
      for (let i = 0; i < 5 + (v % 2); i++) {
        const w = 14 - i * 2 + r() * 2,
          h = 6 + r() * 2;
        c.save();
        c.translate((r() - 0.5) * 4, -z - h * 0.22);
        c.scale(1, h / (w * 0.95));
        chunk(c, 0, 0, w * 0.83, tone(B.stone, 8 - i * 2), r);
        c.restore();
        z += h - 1;
      }
      if (B.snow) snowCap(c, 0, -z, 8, r);
    });
  }
  function milestoneSprite(v, B) {
    return sprite('milestone:' + v + ':' + B.stone, 60, 80, 30, 58, (c, r) => {
      shadow(c, 14, 5);
      M.townStone(c, [[-7, 2], [-8, -20], [-4, -28], [3, -29], [7, -22], [7, 2]],
        42 + v, [shade(B.stone, 32), shade(B.stone, 3), shade(B.stone, -21)], 1);
      poly(c, [[2, 2], [2, -28], [4, -28], [7, -22], [7, 2]], shade(B.stone, -24));
      // A cut arrow and a mile mark.
      line(c, [[-4, -16], [1, -16]], 'rgba(40,34,26,0.8)', 1);
      poly(c, [[1, -18.5], [4, -16], [1, -13.5]], 'rgba(40,34,26,0.8)');
      blob(c, -2, -9, 1.2, 1.2, 'rgba(40,34,26,0.7)');
      blob(c, 2, -9, 1.2, 1.2, 'rgba(40,34,26,0.7)');
      blob(c, 0, -2, 7, 2, 'rgba(80,100,50,0.6)');
    });
  }

  /** A low bank of earth and stones round a stairwell (the cells beside and behind it). */
  function bankSprite(e, B) {
    const v = Math.floor(((e.x * 7 + e.y * 13) % 4 + 4) % 4);
    return sprite('bank:' + v + ':' + B.stone + ':' + B.grass + ':' + Number(B.snow), 110, 80, 55, 50, (c, r) => {
      M.ao(c, 2, 5, 37, 13);
      const edge = [[-36, 3], [-31, -3], [-20, -8], [-15, -12], [-6, -13],
        [2, -17], [13, -14], [21, -12], [24, -6], [34, -1], [36, 5], [23, 8], [1, 11], [-27, 8]];
      texturedFace(c, r, edge, [shade(B.grass, 29), B.soil, shade(B.soil, -23)], [2, 0.6]);
      for (let i = 0; i < 5 + v; i++)
        chunk(c, -27 + i * 8 + r() * 3, 1 - r() * 7, 3 + r() * 4, tone(B.stone, r() * 20 - 12), r);
      for (let i = 1; i < 10; i++) {
        const [x, y] = edge[i];
        damp(c, r, B, x, y + 2, 10, 5, 8);
        for (let j = 0; j < 3; j++)
          line(c, [[x + j * 2, y + 3], [x + j * 2 + r() * 3 - 1, y - 1 - r() * 4]], shade(B.grass, 33, 0.78), 0.7);
      }
      if (B.snow) {
        ledgeSnow(c, r, [[-19, -8], [-12, -12], [-6, -12], [0, -16], [6, -14],
          [13, -13], [14, -10], [4, -8], [0, -10], [-7, -7], [-11, -9]]);
      }
    });
  }

  const tentStyles = {
    hunters: [0, -4, 0.64], woodcutters: [-5, -10, 0.75], fishers: [-8, -20, 0.73],
    quarry: [-5, 1, 0.83], pilgrims: [7, 7, 0.57], watch: [1, -17, 0.58], wreckers: [-10, -25, 0.77]
  };

  const clothTone = (h, d) => '#' + hex(h).map((v, i) =>
    Math.min([136, 117, 86][i], Math.max(0, Math.round(v + d))).toString(16).padStart(2, '0')).join('');

  function canvasPanel(c, r, cloth, points, grain, light) {
    texturedFace(c, r, points,
      [clothTone(cloth, light + 16), clothTone(cloth, light - 10), clothTone(cloth, light - 39)], grain, 1.75);
    M.weather(c, points, r() * 65536 | 0, 'cloth');
    c.save();
    M.path(c, points);
    c.clip();
    const [a, b] = [points[0], points[1]];
    const [d, f] = [points[points.length - 1], points[points.length - 2]];
    const between = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    for (let i = 1; i <= 6; i++) {
      const t = i / 7, p = between(a, b, t), q = between(d, f, t);
      line(c, [p, between(p, q, 0.36).map((u, j) => u + (j ? 1.4 : -0.7)), q],
        clothTone(cloth, i % 2 ? -43 : 24) + '78', i % 3 ? 0.78 : 1.4);
    }
    const p = between(a, b, 0.56), q = between(d, f, 0.58);
    const [x, y] = between(p, q, 0.6);
    const patch = [[x - 4, y - 3], [x + 3, y - 5], [x + 5, y], [x - 2, y + 2]];
    poly(c, patch, clothTone(cloth, light - 37), '#2c2118ae', 0.7);
    const seam = [between(a, d, 0.48), [x - 4, y - 3], [x + 5, y], between(b, f, 0.65)];
    line(c, seam, '#35271d9f', 0.85);
    for (let i = 0; i < 13; i++) {
      const t = (i + 0.45) / 13;
      const p = between(seam[0], seam[3], t), q = between(a, b, t);
      line(c, [[p[0], p[1]], [p[0] + (q[0] - p[0]) * 0.05, p[1] + (q[1] - p[1]) * 0.05]],
        clothTone(cloth, light + 11) + '8d', 0.57);
    }
    for (let i = 0; i < 18; i++) {
      const t = r(), p = between(d, f, t), q = between(a, b, t);
      const [x0, y0] = between(p, q, r() * 0.38);
      blob(c, x0, y0, 0.7 + r() * 2.3, 0.55 + r() * 1.15,
        i % 3 ? '#211e1769' : '#494a3387');
    }
    for (let i = 0; i < 5; i++)
      line(c, [[x - 3 + i * 1.5, y - 2.1 - i * 0.35], [x - 2.7 + i * 1.5, y - 3.2 - i * 0.35]],
        clothTone(cloth, light + 24) + 'ab', 0.52);
    c.restore();
  }

  function tentSprite(e, B) {
    const style = e.style || 'camp', v = e.v || 0;
    return sprite('tent:' + style + ':' + v + ':' + B.cloth, 136, 112, 68, 76, (c, r) => {
      const [rise, tint, depth] = tentStyles[style] || [0, -4, 0.64];
      const cloth = tone(B.cloth, tint);
      const a = P(-0.65, 0.02, 34 + rise), b = P(0.59, -0.03, 35 + rise);
      const d = P(-0.67, depth - 0.11, 5), f = P(0.62, depth, 6);
      const back = P(0.67, -depth + 0.08, 2);
      M.ao(c, 4, 4, 41, 15);
      for (const [x, y] of [P(-0.61, 0, 0), P(0.56, 0, 0)]) yardPost(c, r, B, x, y, 37 + rise, 1.85);
      poly(c, [b, back, f, [f[0] - 9, f[1] + 1]], M.gradient(c, b[0], b[1], f[0], f[1],
        shade(cloth, -31), '#24251d', '#161916'), '#28261d', 0.8);
      const flap = [b, [b[0] + 9, b[1] + 8], [back[0] + 1, back[1] - 2],
        [back[0] - 7, back[1] - 1], [b[0] - 2, b[1] + 7]];
      canvasPanel(c, r, cloth, flap, [1.2, 0.6], -28);
      const torn = [f, [f[0] - 6, f[1] - 0.1], [f[0] - 10, f[1] + 1.8],
        [f[0] - 16, f[1] - 2.7], [d[0] + 10, d[1] + 2.5], [d[0] + 5, d[1] - 0.7], d];
      canvasPanel(c, r, cloth, [a, b, ...torn], [0.8, 0.35], 4);
      line(c, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.7], b],
        clothTone(cloth, 32) + 'e5', 1.15);
      line(c, torn, shade(cloth, -35, 0.8), 0.88);
      c.save();
      M.path(c, [a, b, ...torn]);
      c.clip();
      const striped = style === 'pilgrims' || style === 'watch';
      if (striped) {
        const trim = style === 'pilgrims' ? '#79604d72' : '#66624c9b';
        line(c, [[a[0] + 8, a[1] + 3], [d[0] + 16, d[1] + 4]], trim, 2.6);
      }
      if (style === 'fishers' || style === 'wreckers') {
        for (let i = 0; i < 26; i++)
          blob(c, d[0] - 3 + r() * 36, d[1] - 8 + r() * 14, 0.7 + r() * 1.8, 0.5 + r(),
            i % 2 ? '#373d3181' : '#807d67a0');
      }
      c.restore();
      for (const [x, y] of [d, f, back]) {
        const peg = [x + (x < 0 ? -6 : 6), y + 6];
        M.ao(c, peg[0], peg[1] + 0.5, 4, 1.7);
        line(c, [[x, y - 3], peg], '#b0a184a8', 0.71);
        line(c, [[peg[0] - 0.8, peg[1] + 1.3], [peg[0] + 0.8, peg[1] - 3.1]], '#423b2c', 1.5);
      }
    });
  }

  function rackSprite(e, B) {
    const style = e.style || 'hunters';
    return sprite('rack:' + style + ':' + B.wood, 104, 100, 52, 69, (c, r) => {
      M.ao(c, 4, 3, 30, 11);
      const a = P(-0.56, 0, 35), b = P(0.55, 0, 33);
      for (const [x, y] of [a, b]) {
        yardPost(c, r, B, x - 4, y + 36, 37, 1.8, true);
        yardRail(c, r, B, [x, y + 1], [x + 8, y + 35], 2.85, true);
      }
      yardRail(c, r, B, a, b, 3.4, true);
      for (let i = 0; i < 4; i++) {
        const t = 0.12 + i * 0.25, x = a[0] + (b[0] - a[0]) * t;
        const y = a[1] + (b[1] - a[1]) * t + 3;
        line(c, [[x - 0.7, y - 4], [x + 0.6, y + 2]], '#b6a486b6', 0.75);
        if (style === 'fishers') {
          const h = 12 + r() * 7;
          const fish = [[x, y], [x - 3.1, y + 5], [x - 2.2, y + h - 4], [x, y + h],
            [x + 1.5, y + h + 4], [x + 4, y + h + 1], [x + 1.5, y + h - 1], [x + 3, y + 5]];
          texturedFace(c, r, fish, ['#7d7f78', '#525a50', '#2b2e2c'], [1.1, -1.6], 2);
          line(c, [[x - 1.5, y + 5], [x - 0.8, y + h - 3]], '#bcbfaa9f', 0.7);
          pin(c, x - 0.5, y + 3.4);
        } else {
          const h = 16 + r() * 8;
          const hide = [[x - 2, y], [x + 2, y + 0.8], [x + 4, y + 6], [x + 2, y + 9],
            [x + 4.5, y + h], [x + 1, y + h - 2], [x - 1, y + h + 1],
            [x - 4, y + h - 2], [x - 2.8, y + 8], [x - 5, y + 5]];
          texturedFace(c, r, hide, ['#8c704d', '#503529', '#2c1e19'], [0.4, 2.8], 2);
          line(c, [[x - 1.4, y + 1], [x - 0.5, y + 8], [x - 1.4, y + h - 1]], '#b8906d99', 0.83);
        }
      }
    });
  }

  function kilnSprite(B) {
    return sprite('kiln:' + B.soil, 130, 110, 65, 80, (c, r) => {
      M.ao(c, 4, 4, 45, 14);
      const mound = [[-39, 2], [-35, -8], [-29, -15], [-20, -22], [-13, -28], [-3, -29],
        [9, -27], [18, -23], [22, -18], [31, -13], [38, -5], [39, 2], [29, 6], [7, 8], [-23, 7]];
      texturedFace(c, r, mound, [shade(B.soil, 34), shade(B.soil, 5), shade(B.soil, -26)], [2, 1], 2);
      for (let i = 0; i < 16; i++) {
        const x = -33 + i * 4.3, y = -23 * Math.sin(i / 15 * Math.PI) + r() * 5;
        damp(c, r, B, x, y, 6, 6, 8);
      }
      for (let i = 0; i < 6; i++) chunk(c, -17 + i * 7, 4 + r() * 3, 1.8 + r() * 2, B.stone, r);
      const mouth = [[0, 3], [2, -7], [6, -13], [13, -14], [18, -8], [20, 2], [13, 5]];
      weatheredStone(c, r, B, mouth, -8);
      poly(c, [[4, 3], [6, -6], [11, -10], [16, -6], [18, 2], [12, 4]],
        M.gradient(c, 10, -10, 11, 5, '#141917', '#392322', '#684030'), '#211e19');
      M.glow(c, 11, 0, 8, 5);
      for (let i = 0; i < 11; i++)
        blob(c, 6 + r() * 11, 1 + r() * 3, 0.4 + r() * 0.65, 0.45, i % 3 ? '#995336' : '#dc9a55');
      for (let i = 0; i < 6; i++)
        M.glowMist(c, -2 + i * 2.2, -29 - i * 6.5, 3.5 + i * 1.8, 4.7 + i * 1.2, '#a3a99b');
    });
  }

  function boatSprite(B) {
    return sprite('boat:' + B.wood, 140, 90, 70, 58, (c, r) => {
      M.ao(c, 4, 3, 43, 14);
      for (const l of [-0.38, 0.40]) {
        const [x, y] = P(l, 0, 0);
        yardRail(c, r, B, [x - 7, y + 3], [x + 1, y - 16], 3.4, true);
        yardRail(c, r, B, [x - 1, y - 13], [x + 9, y + 2], 3.1, true);
      }
      const hull = [[-32, -27], [-23, -35], [-14, -39], [-2, -39], [12, -33], [23, -21],
        [33, -8], [30, -4], [17, -8], [0, -12], [-14, -17], [-26, -23]];
      timberFace(c, r, B, hull, [3.6, 2.1], 13);
      const dark = [[-29, -26], [-16, -29], [-4, -30], [9, -25], [22, -17], [31, -7],
        [29, -3], [15, -8], [-2, -13], [-15, -17]];
      timberFace(c, r, B, dark, [3.7, 1.45], -11);
      for (const offset of [0, 4.2, 8.1]) {
        const rib = [[-28, -27], [-17, -34 + offset], [-4, -36 + offset], [10, -30 + offset],
          [22, -20 + offset * 0.7], [31, -8]];
        line(c, rib, '#2b2620ca', 0.95);
        line(c, rib.map(([x, y]) => [x, y - 0.84]), shade(B.wood, 61, 0.58), 0.7);
      }
      line(c, hull.slice(6), '#30281f', 1.2);
      for (let i = 0; i < 10; i++) {
        const x = -21 + i * 4.7, y = -24 + i * 1.8;
        pin(c, x, y + 1);
        if (i % 3 === 0) damp(c, r, B, x, y, 6, 3, 7);
      }
    });
  }

  function beaconSprite(B) {
    return sprite('beacon:' + B.stone, 106, 143, 53, 111, (c, r) => {
      M.ao(c, 4, 4, 29, 11);
      for (let j = 0; j < 5; j++) {
        const z = j * 6, w = 0.42 - j * 0.017;
        const a = P(-w, w, z), b = P(w, w, z), d = P(w, -w, z);
        const ap = P(-w, w, z + 6), bp = P(w, w, z + 6), dp = P(w, -w, z + 6);
        weatheredStone(c, r, B, [a, ap, bp, b], 2 + r() * 13);
        weatheredStone(c, r, B, [b, bp, dp, d], -15);
        weatheredStone(c, r, B, [ap, P(-w, -w, z + 6), dp, bp], 20);
        for (const x of [-0.18 + (j % 2) * 0.18, 0.2 + (j % 2) * 0.09]) {
          line(c, [P(x, w, z), P(x + 0.016, w, z + 6)], '#2b2e26aa', 0.75);
          line(c, [P(w, x, z), P(w, x + 0.029, z + 6)], '#212621bc', 0.68);
        }
      }
      damp(c, r, B, -7, 0, 26, 10, 28);
      for (const x of [-7, 8]) {
        line(c, [[x, -30], [x * 0.57, -40], [x, -53]], '#212522', 3.2);
        line(c, [[x - 0.85, -30], [x * 0.57 - 0.75, -42], [x - 1, -51]], '#87725da0', 0.85);
      }
      blob(c, 0, -56, 15, 5, '#2c2923');
      poly(c, [[-15, -56], [-10, -45], [-5, -42], [7, -43], [12, -48], [15, -56]],
        M.gradient(c, -11, -55, 8, -44, '#766757', '#44362c', '#212622'), '#20231f');
      blob(c, -0.4, -57, 13.5, 4, '#211f1a');
      for (let i = 0; i < 15; i++)
        blob(c, (r() - 0.5) * 21, -58.3 + r() * 3, 0.7 + r(), 0.6, i % 4 ? '#47413a' : '#716455');
      for (const x of [-11, -6, -0.5, 5, 11]) {
        line(c, [[x, -54], [x * 0.54, -44]], '#1f2420', 1.85);
        line(c, [[x - 0.7, -54], [x * 0.54 - 0.6, -45]], '#93785c', 0.55);
      }
      line(c, [[-13, -54], [-6, -51.8], [5, -51.8], [13, -54]], '#9a7f64', 1);
    });
  }

  function stallSprite(v, B) {
    return sprite('stall:' + v + ':' + B.wood + ':' + B.cloth, 130, 130, 65, 90, (c, r) => {
      M.ao(c, 5, 4, 37, 12);
      for (const [l, w] of [[-0.56, -0.28], [0.54, -0.28], [-0.55, 0.33], [0.55, 0.32]]) {
        const [x, y] = P(l, w);
        yardPost(c, r, B, x, y, w < 0 ? 53 : 39, 2, true);
      }
      const top = z => [P(-0.56, -0.3, z), P(0.56, -0.3, z), P(0.56, 0.35, z), P(-0.56, 0.35, z)];
      const [a, b, d, f] = top(17);
      timberFace(c, r, B, [f, d, P(0.54, 0.35, 11), P(-0.53, 0.35, 11)], [5, 2.5], -12);
      timberFace(c, r, B, [a, b, d, f], [4, 2], 11);
      line(c, [f, d], shade(B.wood, 59, 0.9), 0.86);
      for (const w of [-0.12, 0.14]) line(c, [P(-0.52, w, 17), P(0.53, w, 17)], '#312921b6', 0.75);
      for (let i = 0; i < 3; i++) {
        const [x, y] = P(-0.33 + i * 0.29, 0.02, 18);
        M.sack(c, x, y, 3.2 + r(), false, B.cloth);
      }
      const cloth = [tone(B.cloth, -5), '#736b50', '#535d60', '#665453'][v % 4];
      const farA = P(-0.65, -0.35, 54), farB = P(0.61, -0.36, 52);
      const torn = [[0.66, 42], [0.51, 37], [0.39, 39], [0.28, 35], [0.13, 41],
        [-0.02, 40], [-0.14, 37], [-0.32, 39], [-0.47, 35], [-0.65, 40]].map(([l, z]) => P(l, 0.43, z));
      canvasPanel(c, r, cloth, [farA, farB, ...torn], [0.9, 0.4], 3);
      line(c, [farA, farB], clothTone(cloth, 31) + 'b0', 1.1);
      line(c, torn, shade(cloth, -35, 0.82), 1.15);
      yardRail(c, r, B, P(0.53, 0.31, 23), P(0.16, 0.31, 36), 2.3, true);
    });
  }

  // The hearth stays cached. Only the flame, light and flying sparks change.
  function fireSprite(B) {
    return sprite('fire:' + B.stone, 70, 60, 35, 40, (c, r) => {
      M.ao(c, 2, 3, 22, 11);
      blob(c, 0, 0, 15, 6.4, M.gradient(c, -9, -4, 10, 5, '#4e3e32', '#342823', '#231f1b'));
      for (let i = 0; i < 10; i++) {
        const a = Math.PI + i * Math.PI / 5;
        chunk(c, Math.cos(a) * (12 + r() * 2), Math.sin(a) * 6, 2.3 + r() * 1.5, B.stone, r);
        if (i === 4) {
          const burnt = { ...B, wood: '#514033' };
          yardRail(c, r, burnt, [-9, 1], [7, -3], 3.8, true);
          yardRail(c, r, burnt, [-6, -4], [7, 2], 3.8, true);
          for (let j = 0; j < 17; j++)
            blob(c, (r() - 0.5) * 15, r() * 4 - 2, 0.32 + r() * 0.72, 0.43,
              ['#542d23', '#a05433', '#d48549', '#7a6457'][j % 4]);
        }
      }
    });
  }

  function flame(c, t, seed, tended = false) {
    const frame = Math.floor(t * 9 + Math.abs(seed || 0)) % 3;
    if (tended) M.glow(c, 0, -4, 15, 7);
    else M.paint(c, 'yard-fire-light:' + frame, 56, 49, 28, 36,
      k => M.townFlame(k, 0, 0, 24, frame));
    for (let i = 0; i < (tended ? 3 : 7); i++) {
      const p = (t * 0.88 + i * 0.173) % 1;
      blob(c, Math.sin(i * 2.45 + p * 1.2) * (4 + p * 5), -1 - p * (tended ? 5 : 24),
        0.32 + (1 - p) * 0.34, 0.52, shade('#eab16d', 0, (1 - p) * 0.8));
    }
  }

  // Road events use the same axle, timber and hearth materials as map props.
  C.countryWreck = (c, g) => blit(c, cartSprite({ facing: 'x', broken: true, overturned: true }, biomeOf(g)));
  C.countryFire = (c, g, seed, tended) => {
    blit(c, fireSprite(biomeOf(g)));
    flame(c, g.time || 0, seed, tended);
  };

  function gardenBed(c, r, B, f) {
    const fallow = f.crop === 'fallow';
    const ground = (u, t, z = 0) => f.axis === 'y' ? P(t, u, z) : P(u, t, z);
    const rim = [[-0.50, -0.46], [-0.29, -0.53], [0.14, -0.46], [0.47, -0.50],
      [0.51, -0.18], [0.47, 0.21], [0.50, 0.48], [0.19, 0.52], [-0.14, 0.46],
      [-0.49, 0.50], [-0.46, 0.20], [-0.51, -0.13]].map(([u, t]) => ground(u, t));
    M.ao(c, 1, 2, 33, 17);
    texturedFace(c, r, rim, [shade(B.soil, 21), B.soil, shade(B.soil, -23)],
      f.axis === 'y' ? [-1.6, 0.8] : [1.6, 0.8], 2.5);
    c.save();
    M.path(c, rim);
    c.clip();
    for (let i = 0; i < 145; i++) {
      const [x, y] = ground(r() - 0.5, r() - 0.5);
      blob(c, x, y, 0.28 + r() * 1.24, 0.26 + r() * 0.68, shade(B.soil, (r() - 0.43) * 55, 0.73));
    }
    for (let i = 0; i < 4; i++) {
      const t = -0.37 + i * 0.245;
      const ridge = Array.from({ length: 10 }, (_, j) => ground(j / 9 - 0.5, t + (r() - 0.5) * 0.055));
      line(c, ridge, shade(B.soil, -29, fallow ? 0.42 : 0.92), 3.4);
      line(c, ridge.map(([x, y]) => [x - 0.2, y - 1.7]), shade(B.soil, fallow ? 12 : 27, 0.75), 1.9);
      line(c, ridge.map(([x, y]) => [x - 0.4, y - 2.5]), shade(B.soil, 38, 0.45), 0.63);
    }
    c.restore();

    const plants = [];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 5; j++) {
        const [x, y] = ground(-0.41 + j * 0.203 + (r() - 0.5) * 0.07,
          -0.37 + i * 0.245 + (r() - 0.5) * 0.08);
        if (!fallow || r() < 0.52) plants.push([x, y, r()]);
      }
    }
    plants.sort((a, b) => a[1] - b[1]);
    for (const [x, y, scale] of plants) {
      c.save();
      c.translate(x, y - 1);
      const s = 0.71 + scale * 0.43;
      c.scale(s, s);
      M.ao(c, 0.9, 0.4, 5, 2.5);
      if (f.crop === 'cabbage') {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.25 + scale, dx = Math.cos(a) * 3.5, dy = Math.sin(a) * 2.5;
          poly(c, [[0, -0.4], [dx - 1.2, dy - 1.3], [dx - 0.5, dy - 2.3],
            [dx + 1.3, dy - 1.6], [dx + 0.9, dy], [dx * 0.55, dy + 0.8]],
          shade(B.grass, dy < 0 ? 34 + r() * 22 : 6 + r() * 19), '#303a29', 0.34);
          line(c, [[0, -0.4], [dx - 0.1, dy - 1.25]], '#9b9d6a86', 0.52);
        }
        blob(c, -0.3, -1.6, 1.55, 1.35,
          M.gradient(c, -1, -3, 1, 0, shade(B.grass, 63), shade(B.grass, 24), shade(B.grass, -9)));
      } else if (f.crop === 'leeks') {
        for (let i = -2; i < 3; i++) {
          const tip = i * (1.25 + r() * 0.55), h = 6 + r() * 4 - Math.abs(i) * 0.6;
          poly(c, [[0.35, 0.1], [i * 0.65 - 0.45, -h * 0.63], [tip, -h],
            [i * 0.62 + 0.6, -h * 0.65], [0.85, 0]],
          shade(B.grass, 22 + r() * 35), '#384734', 0.35);
        }
        line(c, [[0, 0], [0, -2.7]], '#b6b995ae', 1);
      } else if (f.crop === 'beans') {
        const h = 7 + r() * 5;
        line(c, [[-1.6, 0.2], [0.3, -h - 1]], '#92795c', 0.86);
        line(c, [[-1.2, 0], [0.6, -3], [-0.8, -5], [0.2, -h]], '#63764d', 0.85);
        for (let i = 0; i < 3; i++) {
          const flip = i % 2 ? -1 : 1, y = -2 - h * i / 3;
          poly(c, [[0, y], [flip * 1.1, y - 2], [flip * 3.9, y - 2.6], [flip * 2.0, y + 0.5]],
            shade(B.grass, 23 + r() * 24), '#33422c', 0.45);
          if (i === 1) line(c, [[-0.4, y], [-1.4, y + 3], [-2.2, y + 3.6]], '#aaab69', 0.65);
        }
      } else {
        const count = fallow ? 3 : 5;
        for (let i = 0; i < count; i++) {
          const dx = (r() - 0.5) * 6, h = 1.4 + r() * (fallow ? 5 : 3.6);
          line(c, [[dx * 0.24, 0], [dx * 0.6, -h * 0.6], [dx, -h]],
            fallow && i % 2 ? shade(B.grass, 30) : shade(B.soil, 53 + r() * 35), 0.68);
        }
      }
      c.restore();
    }
  }

  function flatSprite(f, B) {
    const k = f.kind, rot = f.rot || 0;
    const key = 'flat:' + k + ':' + (f.crop || '') + ':' + (f.axis || '') + ':' + (f.facing || '') + ':' + (rot % 4) + ':' + ((f.seed || 0) % 5) + ':' + (f.v || 0) + ':' + B.stone + ':' + B.grass;
    return sprite(key, 120, 70, 60, 36, (c, r) => {
      const ang = (rot % 4) * Math.PI / 4;
      if (k === 'garden' || k === 'chips' || k === 'stones' || k === 'scree')
        M.ao(c, 1, 2, 22, 8, 0.55);
      if (k === 'garden') return gardenBed(c, r, B, f);
      if (k === 'plank') {
        const a = f.axis === 'y' ? [P(0, -0.42), P(0.1, 0.42)] : [P(-0.42, 0.05), P(0.42, -0.08)];
        const [x0, y0] = a[0], [x1, y1] = a[1];
        M.ao(c, (x0 + x1) / 2, (y0 + y1) / 2 + 1, Math.abs(x1 - x0) * 0.66, 4);
        yardRail(c, r, B, a[0], a[1], 4.6, true);
        pin(c, x0 + (x1 - x0) * 0.72, y0 + (y1 - y0) * 0.72);
        return;
      }

      if (k === 'block' || k === 'drum') {
        c.rotate(ang * 0.09);
        M.ao(c, 2, 2, 19, 7);
        const cut = k === 'block' ? [[-15, -3], [-14, -10], [-8, -14], [-1, -15], [12, -9],
          [13, -2], [5, 4], [-6, 2]] : [[-15, -1], [-17, -5], [-14, -10], [4, -12], [12, -11],
          [16, -7], [15, -2], [9, 2], [2, 1]];
        weatheredStone(c, r, B, cut, 4);
        if (k === 'block') {
          weatheredStone(c, r, B, [cut[1], cut[2], cut[3], cut[4], [1, -5], [-4, -6]], 15);
          line(c, [[1, -5], [0, -1], [5, 4]], '#303029', 0.9);
          chunk(c, -8, 1, 3.4, B.stone, r);
        } else {
          weatheredStone(c, r, B, [[8, -10], [13, -10], [16, -7], [15, -2], [11, 0], [7, -4]], 13);
          for (let i = 0; i < 4; i++) line(c, [[-13, -9 + i * 2.3], [6.8, -10 + i * 2.1]], '#3d3f33a8', 0.88);
        }
        damp(c, r, B, -7, -3, 11, 5, 12);
      } else if (k === 'chips' || k === 'stones' || k === 'scree') {
        c.rotate(ang * 0.17);
        const n = k === 'scree' ? 18 : k === 'chips' ? 13 : 7;
        for (let i = 0; i < n; i++) {
          const x = (r() - 0.5) * (k === 'scree' ? 46 : 34), y = (r() - 0.5) * 14;
          chunk(c, x, y, 0.9 + r() * (k === 'stones' ? 4.5 : 2.2), tone(B.stone, 16 * r() - 12), r);
        }
        damp(c, r, B, 0, 3, 28, 8, 14);
      } else if (k === 'barrelflat') {
        M.ao(c, 2, 2, 19, 8);
        c.rotate(1.19 + ang * 0.1);
        barrel(c, r, B, 1, 10, 0.72);
      } else if (k === 'rope') {
        M.ao(c, 1, 0, 15, 7);
        const rope = [];
        for (let i = 0; i <= 105; i++) {
          const a = i * 0.18, w = 3 + i * 0.065;
          rope.push([Math.cos(a) * w, Math.sin(a) * w * 0.48]);
        }
        line(c, [...rope, [12, -2], [14, -0.2], [11, 3]], '#342d23', 2.1);
        line(c, rope.map(([x, y]) => [x - 0.18, y - 0.72]), '#746043', 1.22);
        for (let i = 0; i < rope.length; i += 2) {
          const [x, y] = rope[i];
          line(c, [[x - 0.4, y - 0.6], [x + 0.1, y + 0.3]], i % 4 ? '#8c7a5a9c' : '#261e16a0', 0.52);
        }
        pin(c, 11, 3);
      } else if (k === 'log') {
        c.rotate(ang * 0.17);
        M.ao(c, 2, 2, 22, 7);
        timberFace(c, r, B, [[-17, -5], [-14, -9], [0, -8], [5, -12], [7, -8], [15, -7],
          [17, -3], [15, 1], [0, 1.7], [-8, 0], [-16, 1]], [6, 0.4], -5);
        const cap = M.gradient(c, 12, -6, 16, 1, '#a08a69', '#775b41', '#42392b');
        blob(c, 15, -3.1, 3.2, 4.35, cap);
        for (const d of [1.3, 2.2]) {
          c.beginPath();
          c.ellipse(15.1, -3, d, d * 1.38, 0, -1.75, 2.3);
          c.strokeStyle = '#4d3e2e';
          c.lineWidth = 0.55;
          c.stroke();
        }
        damp(c, r, B, -10, -5, 12, 4, 16);
      } else if (k === 'bedroll') {
        c.rotate(ang * 0.18);
        M.ao(c, 1, 2, 23, 8);
        const blanket = [[-17, -1], [-18, -4], [-13, -7], [9, -9], [15, -9], [20, -4],
          [17, 0], [3, 2], [-10, 5], [-14, 3]];
        canvasPanel(c, r, tone(B.cloth, -8), blanket, [1.3, -0.3], -5);
        blob(c, 15, -4.7, 4.4, 4.2, M.gradient(c, 12, -8, 17, -1, clothTone(B.cloth, 12), shade(B.cloth, -32)));
        for (let i = 0; i < 3; i++) {
          const y = -7 + i * 1.7;
          line(c, [[12, y], [16, y + 0.6], [17.6, y + 2.1]], '#393027a3', 0.64);
        }
        for (const x of [-10, 9]) line(c, [[x - 2, -7], [x + 1, -3], [x + 1.2, 2]], '#403126', 1.45);
      } else if (k === 'ash') {
        M.ao(c, 0, 0, 20, 9);
        texturedFace(c, r, [[-15, 1], [-13, -4], [-5, -7], [5, -6], [13, -4], [17, 0],
          [12, 4], [1, 6], [-8, 4]], ['#61594f', '#3d3a33', '#252822'], [1.3, 0.3], 2);
        for (let i = 0; i < 34; i++)
          blob(c, (r() - 0.5) * 24, (r() - 0.5) * 7, 0.36 + r() * 1.1, 0.48,
            ['#9890879a', '#242921a2', '#514338', '#b9a69085'][i % 4]);
        yardRail(c, r, { ...B, wood: '#49413a' }, [-8, 1], [7, -3], 3.1, true);
      } else if (k === 'remains') {
        c.rotate(ang * 0.12 + (f.v ? 0.6 : 0));
        M.ao(c, 0, 0, 24, 9);
        const rag = [[-16, 0], [-12, -3], [-4, -6], [4, -7], [12, -3], [11, 0], [3, 2], [0, 1], [-6, 4], [-13, 3]];
        canvasPanel(c, r, f.v ? '#655547' : '#66614f', rag, [1.4, -0.25], -9);
        M.skull(c, 12, -5, 0.58, 0.9);
        for (let i = 0; i < 4; i++) M.bone(c, -4 + i * 2.9, -3.9, -2.4 + i * 2.6, 0.6, 0.6);
        M.bone(c, -10, -1, -19, 0.8, 0.8);
        M.bone(c, -10, 1.6, -16, 5, 0.66);
        M.bone(c, 4.5, -5.3, 11, -9, 0.67);
        if (!f.v) M.iron(c, [[-22, -5], [-20, -7], [-7, -11], [-6, -8], [-9, -8]]);
      } else if (k === 'arrows') {
        for (let i = 0; i < 4; i++) {
          const x = (r() - 0.5) * 25, y = (r() - 0.5) * 10, a = -0.85 + r() * 0.55;
          M.ao(c, x + 5, y - 1, 8, 2.2);
          c.save();
          c.translate(x, y);
          c.rotate(a);
          line(c, [[0, 0], [13, -0.3]], '#8a6e52', 0.85);
          line(c, [[1, 0.5], [12, 0.2]], '#342c22', 0.6);
          poly(c, [[9, -0.2], [11, -1.7], [14.5, -0.4], [12, 1]], '#8a8775', '#49463a', 0.45);
          poly(c, [[0.5, 0], [0, -1.7], [4.1, -1.1], [4.1, 0.8]], '#8c8170', '#40372e', 0.4);
          c.restore();
        }
      } else if (k === 'mound') {
        M.ao(c, 1, 1, 23, 9);
        texturedFace(c, r, [[-19, 1], [-16, -3], [-11, -5], [-2, -8], [7, -7], [12, -4],
          [18, -2], [20, 2], [12, 5], [0, 8], [-11, 5]],
        [shade(B.soil, 28), B.soil, shade(B.soil, -24)], [1.5, 0.55], 2);
        damp(c, r, B, -5, -1, 19, 6, 29);
        for (let i = 0; i < 8; i++) chunk(c, (r() - 0.5) * 28, r() * 5, 0.8 + r(), B.stone, r);
      } else if (k === 'apron') {
        M.ao(c, 1, 2, 23, 9);
        for (let i = 0; i < 5; i++) {
          const u = -0.4 + i * 0.2 + (r() - 0.5) * 0.05;
          const [x, y] = f.facing === 'x' ? P(0.1 * (r() - 0.5), u) : P(u, 0.1 * (r() - 0.5));
          weatheredStone(c, r, B, [[x - 7, y], [x - 6, y - 3], [x + 1, y - 5],
            [x + 7, y - 3], [x + 8, y + 0.5], [x + 1, y + 4], [x - 4, y + 2]], r() * 22);
          line(c, [[x - 6, y - 3], [x + 1, y - 5], [x + 6, y - 3.4]], shade(B.stone, 70, 0.44), 0.61);
        }
        damp(c, r, B, 2, 3, 24, 4, 12);
      }
    });
  }

  // ------------------------------------------------------------------ stairwell and road gate
  function waygateSprite(e, B, locked = false) {
    const f = e.facing || 'y',
      // v0.24 fix pass: the arrow points along the road, out towards the
      // destination (signposts.js), not always to the screen's right.
      wm = e.waymark || { dx: 1, dy: -1 },
      sx = wm.dx - wm.dy,
      sy = (wm.dx + wm.dy) / 2,
      sl = Math.hypot(sx, sy) || 1,
      ux = sx / sl,
      uy = sy / sl;
    return sprite('waygate:' + f + ':' + B.wood + ':' + (B.snow ? 1 : 0) + ':' + Math.round(Math.atan2(uy, ux) * 12) + ':' + locked + ':' + e.label, 200, 190, 100, 150, (c, r) => {
      // Two squared posts across the road, a beam with a little shingled roof,
      // a lantern hanging from it, and a board with the way burnt into it.
      const W = f === 'x' ? [0, 1] : [1, 0],
        at = (w, z) => P(W[0] * w, W[1] * w, z);
      for (const w of [-1.5, 1.5]) {
        const [x, y] = at(w, 0);
        M.ao(c, x, y + 2, 20, 7);
        yardPost(c, r, B, x, y, 81, 6.5);
        for (const z of [21, 64]) {
          M.iron(c, [[x - 7, y - z], [x + 7, y - z - 1], [x + 7, y - z + 4], [x - 7, y - z + 4]]);
          M.rivet(c, x - 3, y - z + 2);
          M.rivet(c, x + 3, y - z + 1);
        }
        for (let i = 0; i < 6; i++)
          chunk(c, x + (r() - 0.5) * 19, y + (r() - 0.48) * 7, 2.7 + r() * 4, B.stone, r);
        yardRail(c, r, B, at(w, 52), at(w * 0.72, 75), 6.5);
      }
      if (locked) {
        for (let i = -7; i <= 7; i++) {
          const w = i * 0.19;
          const peg = at(w, 8), point = at(w, 46 - Math.abs(w) * 5);
          M.iron(c, [[peg[0] - 1, peg[1]], [point[0] - 1.6, point[1] + 4], point,
            [point[0] + 1.8, point[1] + 4], [peg[0] + 1.4, peg[1]]]);
        }
        for (const z of [14, 29]) {
          line(c, [at(-1.5, z), at(1.5, z)], '#242727', 4.2);
          line(c, [at(-1.5, z + 1), at(1.5, z + 1)], '#7b7f6f', 0.8);
        }
        for (let i = -8; i <= 8; i++) {
          const [x, y] = at(i * 0.165, 24 + i * i * 0.11);
          c.beginPath();
          c.ellipse(x, y, i % 2 ? 2 : 3.2, 2.1, i / 27, 0, Math.PI * 2);
          c.strokeStyle = '#181a19';
          c.lineWidth = 2.4;
          c.stroke();
          c.strokeStyle = '#939183';
          c.lineWidth = 0.7;
          c.stroke();
        }
        M.iron(c, [[-4, -23], [4, -23], [4, -15], [-4, -15]]);
        M.oval(c, 0, -19, 1.2, 1.8, '#161817');
      }
      const a = at(-1.8, 76),
        b2 = at(1.8, 76);
      line(c, [a, b2], '#1c140c', 8);
      line(c, [[a[0], a[1] - 1], [b2[0], b2[1] - 1]], shade(B.wood, 4), 6);
      // The little roof.
      const ra = at(-1.95, 78), rb = at(1.95, 78);
      const ridgeA = [ra[0] + 7, ra[1] - 17], ridgeB = [rb[0] + 7, rb[1] - 17];
      shingles(c, r, ra, rb, ridgeA, ridgeB, -18);
      line(c, [ridgeA, ridgeB], '#66614e', 1.4);
      line(c, [ra, rb], '#1d1b16', 3.9);
      if (B.snow) for (let i = 0; i < 5; i++) { const t = 0.1 + i * 0.2; blob(c, ra[0] + (rb[0] - ra[0]) * t, ridgeA[1] + (ridgeB[1] - ridgeA[1]) * t + 1, 9, 2.2, 'rgba(232,236,238,0.85)'); }
      // The board.
      const m = at(0.5, 64);
      yardRail(c, r, B, [m[0] - 21, m[1]], [m[0] + 21, m[1]], 15);
      yardRail(c, r, B, [m[0] - 13, m[1] + 12], [m[0] + 13, m[1] + 12], 7);
      pin(c, m[0] - 14, m[1] - 3.5);
      pin(c, m[0] + 14, m[1] + 3.5);
      // The burnt arrow, in the board's plane (the board faces the viewer, so the
      // arrow is the road's direction on screen, squeezed to the board's height).
      c.fillStyle = '#b9ab8c';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      const label = e.label?.replace(/^(Road to |To )/i, '') || 'Road';
      const split = label.length > 11 && /^(.+) (\S+)$/.exec(label);
      if (split) {
        c.font = 'bold 7px Georgia, serif';
        c.fillText(split[1], m[0], m[1] - 3.5, 36);
        c.fillText(split[2], m[0], m[1] + 3, 36);
      } else {
        c.font = 'bold 9px Georgia, serif';
        c.fillText(label, m[0], m[1] - 1, 36);
      }
      const ax = ux * 10,
        ay = uy * 4.5,
        tip = [m[0] + ax, m[1] + 12 + ay],
        back = [m[0] - ax, m[1] + 12 - ay],
        nx = -uy * 3,
        ny = ux * 3;
      line(c, [back, [m[0] + ax * 0.6, m[1] + 12 + ay * 0.6]], 'rgba(30,20,10,0.8)', 1.2);
      poly(c, [[m[0] + ax * 0.6 + nx, m[1] + 12 + ay * 0.6 + ny], tip, [m[0] + ax * 0.6 - nx, m[1] + 12 + ay * 0.6 - ny]], 'rgba(30,20,10,0.8)');
      for (const w of [0.2, 0.8]) {
        const q = at(w, 76);
        line(c, [[q[0], q[1]], [q[0], q[1] + 8]], '#3a3026', 0.8);
      }
      // The lantern's chain and cage (its glow is drawn live).
      const l = at(-0.7, 76);
      line(c, [[l[0], l[1]], [l[0], l[1] + 9]], '#2e2c28', 1);

    });
  }
  const lanternAt = e => {
    const f = e.facing || 'y',
      W = f === 'x' ? [0, 1] : [1, 0],
      l = P(W[0] * -0.7, W[1] * -0.7, 76);
    return [l[0], l[1] + 15];
  };

  // ------------------------------------------------------------------ drawing: props
  /** The cached sprite of a site piece (null for pieces drawn by something else). */
  function pieceSprite(e, B) {
    switch (e.type) {
      case 'fence':
        return fenceSprite(e, B);
      case 'fencegate':
        return fenceGateSprite(e, B);
      case 'yardprop':
        if (e.kind === 'woodpile') return woodpileSprite(e.v || 0, B);
        if (e.kind === 'well') return wellSprite(B);
        if (e.kind === 'trough') return troughSprite(B);
        if (e.kind === 'hay') return haySprite(e.v || 0, B);
        if (e.kind === 'cart') return cartSprite({ facing: (e.v || 0) % 2 ? 'x' : 'y' }, B);
        if (e.kind === 'barrel') return barrelSprite(B, 2);
        return null;
      case 'woodpile':
        return woodpileSprite(e.v || 0, B);
      case 'hay':
        return haySprite(e.v || 0, B);
      case 'rubble':
        return rubbleSprite(e.v || 0, B, e.tone);
      case 'wallstub':
        return wallstubSprite(e, B, e.tone);
      case 'outcrop':
        return outcropSprite(e, B);
      case 'cutblock':
        return cutblockSprite(e.v || 0, B);
      case 'standing':
        return standingSprite(e.v || 0, B);
      case 'tombstone':
        return tombstoneSprite(e.v || 0, B);
      case 'column':
        return columnSprite(e.v || 0, B);
      case 'ribs':
        return ribsSprite(e.v || 0, B);
      case 'cairn':
        return cairnSprite(e.v || 0, B);
      case 'milestone':
        return milestoneSprite(e.v || 0, B);
      case 'cart':
        return cartSprite(e, B);
      case 'barrel':
        return barrelSprite(B, 2);
      case 'sacks':
        return sacksSprite(B);
      case 'tent':
        return tentSprite(e, B);
      case 'rack':
        return rackSprite(e, B);
      case 'kiln':
        return kilnSprite(B);
      case 'boat':
        return boatSprite(B);
      case 'beacon':
        return beaconSprite(B);
      case 'stall':
        return stallSprite(e.v || 0, B);
      case 'torch':
        return e.lantern === 'camp' ? fireSprite(B) : null;
      case 'kerb':
        return bankSprite(e, B);
    }
    return null;
  }
  // Pieces whose picture belongs to something else: the stairwell's kerb, a house's footprint.
  const SKIP = new Set(['footprint']);
  const oldProp = R.prop;
  R.prop = function (e) {
    if (!e.site) return oldProp.call(this, e);
    if (SKIP.has(e.type)) return;
    const c = this.ctx,
      s = pieceSprite(e, biomeOf(this.g));
    if (!s) return oldProp.call(this, e);
    this.coherenceDrawn = (this.coherenceDrawn || 0) + 1;
    blit(c, s);
    if (e.type === 'torch') flame(c, this.g.time || 0, e.x * 3.1 + e.y);
  };

  // ------------------------------------------------------------------ drawing: flats
  const oldFloor = R.drawFloor;
  R.drawFloor = function () {
    oldFloor.call(this);
    this.coherenceDrawn = 0;
    const k = this.g.map?.coherence;
    if (!k || !k.flats.length) return;
    const b = this.bounds(2),
      c = this.ctx,
      B = biomeOf(this.g),
      limit = C.vegetationTierLimit ? C.vegetationTierLimit(this.g.settings?.quality) : 2,
      p = this.g.player,
      far = this.g.area !== 'village';
    const { x: ox, y: oy } = this.screen(0, 0);
    for (let by = Math.floor(b.y0 / 8) - 1; by <= Math.floor(b.y1 / 8) + 1; by++)
      for (let bx = Math.floor(b.x0 / 8) - 1; bx <= Math.floor(b.x1 / 8) + 1; bx++) {
        const list = k.buckets.get(by * 4096 + bx);
        if (!list) continue;
        for (const f of list) {
          if ((f.tier || 0) > Math.min(limit, 1)) continue;
          if (far && Math.hypot(f.x - p.x, f.y - p.y) > 11) continue;
          const sx = (f.x - f.y) * 32 + ox,
            sy = (f.x + f.y) * 16 + oy;
          if (sx < -70 || sy < -50 || sx > this.W + 70 || sy > this.H + 50) continue;
          const s = f.sprite || (f.sprite = flatSprite(f, B));
          c.drawImage(s.canvas, Math.round(sx - s.ax), Math.round(sy - s.ay));
          this.coherenceDrawn++;
        }
      }
  };

  // ------------------------------------------------------------------ drawing: doors
  const oldObject = R.object;
  R.object = function (e) {
    if (e.type === 'well') {
      blit(this.ctx, wellSprite(biomeOf(this.g), true));
      return;
    }
    const road = e.type === 'exit' && e.id?.startsWith('ub-road-');
    if (e.type !== 'exit' || (!e.surround && !road)) return oldObject.call(this, e);
    const c = this.ctx,
      g = this.g,
      B = biomeOf(g);
    if (e.surround === 'waygate' || road) {
      blit(c, waygateSprite(e, B, !!(e.requires && !g.flags[e.requires])));
      const [lx, ly] = lanternAt(e);
      const frame = Math.floor((g.time || 0) * 8 + Math.abs(e.x)) % 3;
      c.save();
      c.translate(lx, ly);
      M.paint(c, 'waygate-lantern:' + frame, 46, 48, 23, 24, k => M.townLantern(k, 0, 0, 1.2, frame));
      c.restore();
      return;
    }
    if (e.surround.startsWith('stairs:')) {
      const spec = C.Stairway?.specFor(g, e);
      if (spec) C.Stairway.draw?.(c, spec);
      return;
    }
    // Bellhollow's doorways mirror their asymmetric side when the road faces +x.
    if (g.area === 'village' && e.facing === 'x' && e.surround !== 'house') {
      c.save();
      c.scale(-1, 1);
      oldObject.call(this, e);
      c.restore();
      return;
    }
    return oldObject.call(this, e);
  };

  // ------------------------------------------------------------------ the wall pass
  // In the Unburied maps a blocked site cell is its piece, not a rock pile.
  const oldWall = R.wall;
  R.wall = function (e) {
    const k = this.g.map?.coherence;
    if (k?.cells?.has(Math.floor(e.x) + ',' + Math.floor(e.y))) return;
    return oldWall.call(this, e);
  };

  /** Paints every sprite a map uses once (tests and the warm-up after loading). */
  C.coherenceWarm = function (m) {
    const k = m?.coherence;
    if (!k) return 0;
    const B = BIOME[m.ubBiome || 'village'] || BIOME.village;
    for (const p of m.props) if (p.site && !SKIP.has(p.type)) pieceSprite(p, B);
    for (const o of m.objects)
      if (o.type === 'well') wellSprite(B, true);
      else if (o.type === 'exit' && (o.surround === 'waygate' || o.id?.startsWith('ub-road-'))) {
        waygateSprite(o, B);
        if (o.requires) waygateSprite(o, B, true);
      } else if (o.surround?.startsWith('stairs:')) {
        // v0.25: a door that can be locked (the Founders' Abbey) has both states painted.
        for (const flags of o.requires ? [{}, { [o.requires]: true }] : [{}]) {
          const spec = C.Stairway?.specFor({ area: m.id, map: m, flags }, o);
          if (spec) C.Stairway.sprite?.(spec);
        }
      }
    for (const f of k.flats) f.sprite || (f.sprite = flatSprite(f, B));
    return sprites.size;
  };
})();
