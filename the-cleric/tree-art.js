'use strict';
// v0.24 fix pass: painted trees. Every tree in the world is painted here, in code,
// in the style of the v0.24 vegetation (vegetation-art.js): leaf dabs over a dark
// silhouette, lit from the upper left, palette per biome, painted at twice the size,
// cropped and cached. They replace the sheet trees Veijo saw as old art: the
// twisted bare tree (props-v02 slot 0), the dark pine (slot 1) and the four cut-outs
// of trees-varied-v18.png (oak, birch, spruce, red maple). No tree is drawn from a
// sheet any more and nothing falls back to one (tests-legacy-art.js).
//
// Tree `variant` (vegetation.js, terrain.js) keeps its meaning as a species slot:
//   0 old oak (was the bare twisted tree), 1 pine, 2 oak, 3 alder (was the birch),
//   4 spruce, 5 maple (autumn). No variant: pine in the room-built woods, else oak.
(() => {
  const C = Cleric;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rgb = (c, d = 0, a = 1) =>
    'rgba(' + clamp(Math.round(c[0] + d), 0, 255) + ',' + clamp(Math.round(c[1] + d), 0, 255) + ',' + clamp(Math.round(c[2] + d), 0, 255) + ',' + a + ')';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function rng(seed) {
    let a = seed >>> 0 || 1;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const keyHash = s => Array.from(s).reduce((n, ch) => (Math.imul(n, 33) + ch.charCodeAt(0)) | 0, 5381);

  /** Species of a tree prop (see the header). */
  const KINDS = ['oldoak', 'pine', 'oak', 'alder', 'spruce', 'maple'];
  C.TREE_KINDS = KINDS;
  C.treeKind = (e, area) => (Number.isInteger(e.variant) && KINDS[e.variant] ? KINDS[e.variant] : area === 'forest' ? 'pine' : 'oak');
  /** The drawn height of a tree prop (unchanged from the sheet trees, so footprints and fades hold). */
  C.treeHeight = (e, area) =>
    (area === 'forest' ? 148 + ((e.seed || 0) % 3) * 13 : 127 + ((e.seed || 0) % 3) * 8) * (e.scale || 1);

  // Fallback palette when vegetation-art (which owns the biome palettes) is absent.
  const BASE = { leaf: [[24, 32, 22], [34, 46, 28], [47, 61, 38]], bark: [36, 27, 21], moss: [47, 58, 36], snow: null };
  const AUTUMN = [[66, 26, 18], [132, 58, 34], [184, 110, 60]];
  const paletteOf = name => (C.vegetationPalette ? C.vegetationPalette(name) : BASE);

  // ------------------------------------------------------------------ painting
  // All painters draw around (0, 0) = the root on the ground, in 1x units, for a
  // tree of height H (the canvas is scaled 2x).
  const H = 180;
  function ell(c, x, y, rx, ry, col, rot = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, Math.max(0.3, rx), Math.max(0.3, ry), rot, 0, Math.PI * 2);
    c.fill();
  }
  /** A tapered limb from (x0,y0) to (x1,y1) bending through (mx,my), w0 -> w1 wide. */
  function limb(c, x0, y0, mx, my, x1, y1, w0, w1, bark, light) {
    const n = 10;
    let px = x0,
      py = y0;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        u = 1 - t,
        x = u * u * x0 + 2 * u * t * mx + t * t * x1,
        y = u * u * y0 + 2 * u * t * my + t * t * y1,
        w = w0 + (w1 - w0) * t;
      c.strokeStyle = rgb(bark, -18);
      c.lineWidth = w + 0.8;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(x, y);
      c.stroke();
      c.strokeStyle = rgb(bark, light);
      c.lineWidth = Math.max(0.4, w * 0.45);
      c.beginPath();
      c.moveTo(px - w * 0.18, py);
      c.lineTo(x - w * 0.18, y);
      c.stroke();
      px = x;
      py = y;
    }
  }
  /** A trunk from the ground to `top`, flared at the roots, lit from the left. */
  function trunk(c, p, r, o) {
    const { top, wb, wt, lean, bark } = o,
      pts = [];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        y = -top * t,
        bend = Math.sin(t * Math.PI * (o.twist || 1)) * lean + lean * t * 0.6,
        flare = Math.pow(1 - Math.min(1, t * 5), 2) * wb * 0.55,
        w = wb + (wt - wb) * Math.pow(t, 0.7) + flare;
      pts.push({ x: bend, y, w });
    }
    // Body: dark, then the lit left half, then grain.
    c.fillStyle = '#0a0705';
    c.beginPath();
    pts.forEach((q, i) => (i ? c.lineTo(q.x - q.w / 2, q.y) : c.moveTo(q.x - q.w / 2, q.y)));
    for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i].x + pts[i].w / 2, pts[i].y);
    c.closePath();
    c.fill();
    const left = p.lightSide || 1;
    c.fillStyle = M.gradient(c, -wb * left, -top * 0.42, wb * left, -top * 0.35,
      '#3a2c20', rgb(bark, 3), '#1d1510', '#14100c');
    c.beginPath();
    pts.forEach((q, i) => (i ? c.lineTo(q.x - q.w / 2 + 0.6, q.y) : c.moveTo(q.x - q.w / 2 + 0.6, q.y)));
    for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i].x + pts[i].w / 2 - 0.7, pts[i].y);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    M.grain(c, [-wb + Math.min(0, lean * 1.5), -top, 2 * wb + Math.abs(lean) * 1.5, top], 45);
    c.restore();
    // Bark: furrows and lit ridges following the trunk.
    for (let k = 0; k < (o.furrows || 7); k++) {
      const off = r() - 0.5,
        light = off * left < -0.1;
      c.strokeStyle = light ? rgb(bark, 14 + r() * 12, 0.78) : rgb(bark, -34, 0.8);
      c.lineWidth = 0.5 + r() * 0.7;
      c.beginPath();
      let started = false;
      for (let i = Math.floor(r() * 3); i <= steps - Math.floor(r() * 4); i++) {
        const q = pts[i],
          x = q.x + off * q.w * 0.85 + (r() - 0.5) * 0.6;
        if (!started) c.moveTo(x, q.y);
        else c.lineTo(x, q.y);
        started = true;
      }
      c.stroke();
    }
    // Roots reaching into the grass, and moss at the foot.
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1,
        len = wb * (0.7 + r() * 0.6);
      c.fillStyle = rgb(bark, side < 0 ? -2 : -24);
      c.beginPath();
      c.moveTo(side * wb * 0.2, -wb * 0.5);
      c.quadraticCurveTo(side * wb * 0.55, -1, side * (wb * 0.4 + len), 0.8 + r());
      c.lineTo(side * wb * 0.3, 1);
      c.closePath();
      c.fill();
    }
    if (p.moss) for (let k = 0; k < 6; k++) ell(c, (r() - 0.7) * wb * 0.8, -r() * wb * 1.2, 1.2 + r() * 1.6, 0.8 + r(), rgb(p.moss, (r() - 0.5) * 16, 0.8));
    return pts;
  }
  /**
   * A broadleaf crown: clumps of leaf dabs, each over its own dark core, so the
   * outline is ragged and the crown reads as foliage, not a cloud. Light comes from
   * the upper left of the whole crown and of each clump.
   */
  function crown(c, p, r, o) {
    const L = o.leaf, left = p.lightSide || 1,
      clumps = [];
    for (let i = 0; i < o.clumps; i++) {
      const a = r() * Math.PI * 2,
        d = Math.pow(r(), 0.6) * 0.86,
        y = o.cy + Math.sin(a) * d * o.ry;
      // The underside is thinner: clumps there are smaller and fewer.
      if (y > o.cy + o.ry * 0.45 && r() < 0.5) continue;
      clumps.push({ x: o.cx + Math.cos(a) * d * o.rx, y, s: o.clump * (0.7 + r() * 0.55) * (y > o.cy + o.ry * 0.4 ? 0.75 : 1) });
    }
    clumps.sort((a, b) => a.y - b.y || a.x - b.x);
    const shade = (x, y) => clamp(0.5 - ((x - o.cx) / o.rx) * 0.28 * left - ((y - o.cy) / o.ry) * 0.5, 0, 1),
      leaf = (x, y, size, col, rot) => ell(c, x, y, size, size * 0.58, col, rot);
    // Pass 1: the shade inside the crown, as dabs (no hard outline).
    for (const k of clumps) {
      ell(c, k.x + left, k.y + 1.8, k.s * 0.93, k.s * 0.74, '#182016');
      const n = Math.round(k.s * k.s * 0.24);
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2,
          d = Math.pow(r(), 0.8) * 0.95;
        leaf(k.x + 1.5 + Math.cos(a) * d * k.s, k.y + 2 + Math.sin(a) * d * k.s * 0.85, o.leafSize * 1.5, i % 3 ? '#141b12' : '#0a0705c0', r() * 3);
      }
    }
    // Pass 2: the lit leaves, thinning to single dabs at each clump's edge.
    for (const k of clumps) {
      const base = shade(k.x, k.y),
        n = Math.round(k.s * k.s * 0.6);
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2,
          d = Math.pow(r(), 0.75) * 1.02,
          x = k.x + Math.cos(a) * d * k.s,
          y = k.y + Math.sin(a) * d * k.s * 0.85,
          facing = -(Math.cos(a) * 0.75 * left + Math.sin(a)) * d,
          local = clamp(base + facing * 0.5 - d * 0.1 + (r() - 0.5) * 0.16, 0, 1);
        if (local < 0.16 && r() < 0.6) continue; // the deep shade shows through
        const col = local < 0.5 ? mix(L[0], L[1], local / 0.5) : mix(L[1], L[2], (local - 0.5) / 0.5);
        leaf(x, y, o.leafSize * (0.65 + r() * 0.55), rgb(col, (r() - 0.5) * 12), r() * Math.PI);
      }
      // Sun on the lit rim.
      if (base > 0.5)
        for (let i = 0; i < k.s * 0.7; i++) {
          const a = Math.PI * (1.1 + r() * 0.6),
            d = 0.55 + r() * 0.45;
          leaf(k.x + Math.cos(a) * d * k.s * left, k.y + Math.sin(a) * d * k.s * 0.85, o.leafSize * 0.55, rgb(mix(L[2], [69, 78, 50], 0.25), 6 + r() * 15, 0.81), r() * Math.PI);
        }
    }
    // Snow: small drifts on the tops of the lit clumps.
    if (p.snow)
      for (const k of clumps)
        if (k.y < o.cy + o.ry * 0.2)
          for (let i = 0; i < k.s * 0.8; i++) {
            const a = Math.PI * (1.15 + r() * 0.7),
              d = 0.45 + r() * 0.45;
            leaf(k.x + Math.cos(a) * d * k.s, k.y + Math.sin(a) * d * k.s * 0.8, o.leafSize * (0.7 + r() * 0.6), rgb(p.snow, -10 - r() * 24, 0.9), 0);
          }
    return clumps;
  }
  /** A needle tier (conifer): drooping strokes over a dark core, lit at the left tips. */
  function tier(c, p, r, x, y, w, h, L, droop) {
    const n = Math.round(w * 3.2);
    // Core shade.
    for (let i = 0; i < n * 0.5; i++) {
      const t = r() * 2 - 1;
      c.strokeStyle = rgb(L[0], -24 + (r() - 0.5) * 8);
      c.lineWidth = 1.6 + r() * 1.2;
      c.beginPath();
      c.moveTo(x + t * w * 0.1, y - h * 0.3);
      c.quadraticCurveTo(x + t * w * 0.35, y, x + t * w * 0.5, y + Math.abs(t) * h * droop + h * 0.25);
      c.stroke();
    }
    for (let i = 0; i < n; i++) {
      const t = r() * 2 - 1,
        ex = x + t * w * (0.45 + r() * 0.2),
        ey = y + Math.abs(t) * h * droop + (r() - 0.2) * h * 0.45,
        lit = clamp(0.5 - t * 0.45 * (p.lightSide || 1) + (r() - 0.5) * 0.35 - (1 - Math.abs(t)) * 0.25, 0, 1);
      if (lit < 0.15 && r() < 0.5) continue;
      const col = lit < 0.5 ? mix(L[0], L[1], lit / 0.5) : mix(L[1], L[2], (lit - 0.5) / 0.5);
      c.strokeStyle = rgb(col, (r() - 0.5) * 12);
      c.lineWidth = 0.6 + r() * 0.9;
      c.beginPath();
      c.moveTo(x + t * w * 0.15, y - h * 0.2);
      c.quadraticCurveTo(x + t * w * 0.38, y - h * 0.05, ex, ey);
      c.stroke();
    }
    if (p.snow)
      for (let i = 0; i < w * 0.5; i++) {
        const t = r() * 1.6 - 1;
        ell(c, x + t * w * 0.4, y - h * 0.1 + Math.abs(t) * h * droop * 0.8, 1.6 + r() * 1.6, 0.8 + r() * 0.6, rgb(p.snow, -10 - r() * 20, 0.9), t * 0.4);
      }
  }

  const PAINT = {
    oak(c, p, r, L) {
      const top = H * (0.42 + r() * 0.06),
        lean = (r() < 0.5 ? -1 : 1) * (5 + r() * 14);
      trunk(c, p, r, { top, wb: 17, wt: 10, lean, bark: p.bark, furrows: 9, twist: 1.65 });
      const cy = -H * 0.64,
        rx = H * (0.33 + r() * 0.04),
        ry = H * 0.3;
      for (let k = 0; k < 6; k++) {
        const a = -Math.PI / 2 + (k - 2.5) * 0.5 + (r() - 0.5) * 0.3;
        limb(c, lean, -top + 6, lean + Math.cos(a) * rx * 0.3, -top - 12, Math.cos(a) * rx * 0.78, cy + Math.sin(a) * ry * 0.55, 6.5, 1.4, p.bark, 12);
      }
      crown(c, p, r, { leaf: L, cx: 0, cy, rx, ry, clumps: 30, clump: H * 0.1, leafSize: 2.1 });
    },
    oldoak(c, p, r, L) {
      // A mature oak with a wide, lobed canopy and low live branches.
      const top = H * (0.41 + r() * 0.035),
        lean = (r() < 0.5 ? -1 : 1) * (6 + r() * 18),
        bark = mix(p.bark, [53, 40, 29], 0.35),
        leaves = L.map((col, i) => mix(col, [[24, 31, 26], [49, 56, 44], [82, 91, 74]][i], 0.27));
      trunk(c, p, r, { top, wb: 24, wt: 13, lean, bark, furrows: 13, twist: 1.6 });
      const lobes = [
        { x: -40, y: -101, rx: 30, ry: 25, n: 17 },
        { x: 43, y: -108, rx: 30, ry: 26, n: 17 },
        { x: -29, y: -133, rx: 39, ry: 35, n: 24 },
        { x: 24, y: -133, rx: 42, ry: 36, n: 25 },
        { x: -2, y: -107, rx: 37, ry: 27, n: 18 }
      ];
      for (const lobe of lobes) {
        const x = lobe.x + (r() - 0.5) * 9, y = lobe.y + (r() - 0.5) * 10;
        limb(c, lean, -top + 8, x * 0.6, -top - 4, x, y + 7, 7.5, 1.5, bark, 7);
      }
      for (const lobe of lobes) {
        crown(c, p, r, { leaf: leaves, cx: lobe.x, cy: lobe.y, rx: lobe.rx, ry: lobe.ry,
          clumps: lobe.n, clump: H * 0.074, leafSize: 2.1 });
      }
    },
    alder(c, p, r, L) {
      // Tall and narrow, dark grey-brown bark, an oval crown carried high.
      const top = H * 0.48;
      trunk(c, p, r, { top, wb: 12, wt: 7, lean: (r() - 0.5) * 4, bark: mix(p.bark, [48, 40, 32], 0.5), furrows: 7 });
      const cy = -H * 0.68,
        rx = H * 0.24,
        ry = H * 0.3;
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k - 2) * 0.42;
        limb(c, 0, -top + 4, Math.cos(a) * rx * 0.3, -top - 14, Math.cos(a) * rx * 0.7, cy + Math.sin(a) * ry * 0.6, 4.6, 1.1, p.bark, 10);
      }
      crown(c, p, r, { leaf: L, cx: 0, cy, rx, ry, clumps: 26, clump: H * 0.085, leafSize: 1.9 });
    },
    maple(c, p, r) {
      const L = p.snow ? AUTUMN.map(v => mix(v, [120, 110, 100], 0.3)) : AUTUMN.map(v => mix(v, p.leaf[1], 0.73));
      PAINT.oak(c, p, r, L);
      for (let i = 0; i < 16; i++) ell(c, (r() - 0.5) * 46, (r() - 0.5) * 6, 1.4, 0.8, rgb(L[1 + Math.floor(r() * 2)], (r() - 0.5) * 20, 0.85), r() * 3);
    },
    bare(c, p, r) {
      const bark = mix(p.bark, [47, 37, 29], 0.66), top = H * (0.74 + r() * 0.11);
      const lean = (r() < 0.5 ? -1 : 1) * (13 + r() * 15);
      const nodes = trunk(c, p, r, { top, wb: 21, wt: 1.2, lean, bark, furrows: 12, twist: 1.75 });
      for (let i = 0; i < 8; i++) {
        const q = nodes[4 + i], side = i % 2 ? 1 : -1;
        const reach = 25 + r() * 44 - i * 2.6, x = q.x + reach * side;
        const y = q.y - 20 - r() * 28;
        limb(c, q.x, q.y, q.x + reach * 0.51 * side, q.y - 5, x, y, q.w * 0.45, 0.8, bark, 19);
        for (let j = 0; j < 3; j++) {
          const bx = q.x + (x - q.x) * (0.51 + j * 0.13), by = q.y + (y - q.y) * (0.25 + j * 0.16);
          limb(c, bx, by, bx + side * 4, by - 7, bx + side * (11 + r() * 11), by - 13 - r() * 14,
            1.8, 0.32, bark, 16);
        }
      }
      // Ivy climbs one side of the trunk and fades under the bare limbs.
      for (let i = 0; i < 55; i++) {
        const q = nodes[Math.floor(r() * 8)];
        ell(c, q.x - q.w * 0.25 + (r() - 0.52) * q.w * 0.7, q.y - r() * 12,
          1.3 + r() * 1.6, 0.87 + r(), rgb(p.leaf[1], 10 + r() * 12, 0.76), (r() - 0.5) * 2);
      }
    },
    spruce(c, p, r, L) {
      trunk(c, p, r, { top: H * 0.32, wb: 10, wt: 4, lean: 0, bark: p.bark, furrows: 4 });
      const tiers = 14;
      for (let i = 0; i < tiers; i++) {
        const t = i / (tiers - 1),
          y = -H * (0.1 + t * 0.86),
          w = H * (0.32 * Math.pow(1 - t, 0.9) + 0.03) * (0.82 + r() * 0.36);
        tier(c, p, r, (r() - 0.5) * 3, y, w, H * 0.07, L, 0.6);
      }
      tier(c, p, r, 0, -H * 0.985, H * 0.025, H * 0.05, L, 0.2);
    },
    pine(c, p, r, L) {
      // Scots pine: a tall bare trunk, orange above, and flat needle clouds on top.
      const top = H * 0.74,
        lean = (r() - 0.5) * 8,
        pts = trunk(c, p, r, { top, wb: 11, wt: 5, lean, bark: p.bark, furrows: 5 });
      c.globalAlpha = 0.45;
      for (let i = 7; i < pts.length; i++) ell(c, pts[i].x - 0.8, pts[i].y, pts[i].w * 0.22, 4, rgb([83, 55, 35]));
      c.globalAlpha = 1;
      const tipX = pts[pts.length - 1].x,
        clouds = [],
        dark = L.map(v => mix(v, [20, 34, 26], 0.25));
      for (let k = 0; k < 6; k++) {
        const side = k % 2 ? 1 : -1,
          y0 = -top * (0.6 + k * 0.07),
          ex = lean * 0.7 + side * (18 + r() * 16),
          ey = y0 - 14 - r() * 10;
        limb(c, lean * 0.7, y0, lean * 0.7 + side * 10, y0 - 8, ex, ey, 3, 0.9, p.bark, 8);
        clouds.push([ex, ey, 15 + r() * 7]);
      }
      clouds.push([tipX, -top - 12, 22], [tipX - 6, -top, 20]);
      // Flat, dense needle clouds on the ends of the limbs.
      for (const [x, y, w] of clouds.sort((a, b) => a[1] - b[1]))
        crown(c, p, r, { leaf: dark, cx: x, cy: y, rx: w, ry: w * 0.42, clumps: 6, clump: w * 0.42, leafSize: 1.5 });
    }
  };

  // ------------------------------------------------------------------ cache
  const browser = typeof document !== 'undefined';
  const sprites = new Map();
  C.treeArtSprites = sprites;
  /**
   * The painted sprite for a species, variant (0-3) and biome profile:
   * { canvas, ax, ay, h } with (ax, ay) the root, `h` the painted tree height.
   */
  function sprite(profile, kind, v) {
    const key = profile + '|' + kind + '|' + v;
    let s = sprites.get(key);
    if (s) return s;
    const p = { ...paletteOf(profile), lightSide: v % 2 ? -1 : 1 },
      // A touch deeper than the ground cover: trees stand in their own shade.
      L = p.leaf.map(v => mix(v, [14, 20, 14], 0.16)),
      big = document.createElement('canvas'),
      W = Math.ceil(H * 1.3) * 2,
      HH = Math.ceil(H * 1.12) * 2,
      ax = W / 2,
      ay = HH - 16;
    big.width = W;
    big.height = HH;
    const b = big.getContext('2d', { willReadFrequently: true });
    b.translate(ax, ay);
    b.scale(v % 2 ? -2 : 2, 2);
    b.lineCap = 'round';
    b.lineJoin = 'round';
    M.ao(b, 3 * p.lightSide, 0, 20, 4.5, 0.67);
    PAINT[kind](b, p, rng(keyHash(profile + kind + v) ^ (v * 7919)), L);
    const data = b.getImageData(0, 0, W, HH).data;
    let x0 = W,
      y0 = HH,
      x1 = 0,
      y1 = 0;
    for (let y = 0; y < HH; y++)
      for (let x = 0; x < W; x++)
        if (data[(y * W + x) * 4 + 3] > 6) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 < x0) (x0 = y0 = 0), (x1 = y1 = 1);
    x0 = Math.max(0, (x0 & ~1) - 2);
    y0 = Math.max(0, (y0 & ~1) - 2);
    x1 = Math.min(W, x1 + 3);
    y1 = Math.min(HH, Math.max(y1, ay) + 3);
    const cw = Math.ceil((x1 - x0) / 2),
      ch = Math.ceil((y1 - y0) / 2),
      canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(big, x0, y0, cw * 2, ch * 2, 0, 0, cw, ch);
    big.width = big.height = 1;
    s = { canvas, ax: (ax - x0) / 2, ay: (ay - y0) / 2, h: (ay - y0) / 2 };
    sprites.set(key, s);
    return s;
  }
  C.treeSprite = sprite;
  C.TREE_PAINTERS = PAINT;

  if (!C.Renderer || !browser) return;
  const R = C.Renderer.prototype,
    oldProp = R.prop;
  // Keep the broad shadow behind the roots even while the canopy fades for the player.
  function groundShadow(c, height) {
    const radius = height * 0.33;
    c.save();
    c.translate(0, -height * 0.057);
    c.scale(1, 0.165);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, radius);
    g.addColorStop(0, '#080b0770');
    g.addColorStop(0.55, '#080b0738');
    g.addColorStop(1, '#080b0700');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  R.prop = function (e) {
    if (e.type !== 'tree') return oldProp.call(this, e);
    const c = this.ctx,
      g = this.g,
      area = g.area,
      gloom = C.burialGloom?.(g.map, e.x, e.y) || 0,
      profile = gloom > 0.42 ? 'burial' : C.vegetationProfile?.(g.map) || 'meadow',
      seed = Math.abs(e.seed || keyHash(e.x + ':' + e.y)),
      kind = e.kind === 'dead' || seed % (gloom > 0.42 ? 3 : 11) === 0 ? 'bare' : C.treeKind(e, area),
      s = C.treeSprite(profile, kind, (e.seed || 0) % 4),
      height = C.treeHeight(e, area),
      k = height / H,
      p = g.player,
      near = p && Math.hypot(e.x - p.x, e.y - p.y) < 2.2;
    groundShadow(c, height);
    c.save();
    if (near) c.globalAlpha *= 0.48;
    c.imageSmoothingEnabled = true;
    c.drawImage(s.canvas, -s.ax * k, -s.ay * k, s.canvas.width * k, s.canvas.height * k);
    c.restore();
    this.treeArtDraws = (this.treeArtDraws || 0) + 1;
  };
})();
