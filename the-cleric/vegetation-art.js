'use strict';
// v0.24 vegetation art: paints the ground cover and shrubs of vegetation.js.
//
// Every sprite is painted once, procedurally, on an offscreen canvas at twice its
// size and reduced with smoothing (a soft, painted edge like the tree sheet), then
// cached per area palette. A frame only blits cached canvases: flat cover (tufts,
// flowers, moss, mushrooms, pebbles, verge grass) right after the floor, tall cover
// (ferns, bushes, reeds, logs, stumps, rocks, tall grass) depth-sorted with actors
// through `R.vegetationLayers`, and blocking shrubs as props. Culling is by 8×8
// buckets around the viewport; Low quality draws only the first tier.
(() => {
  const C = Cleric;
  if (!C.Renderer || typeof document === 'undefined') return;
  const R = C.Renderer.prototype;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rgb = (c, d = 0, a = 1) =>
    'rgba(' +
    clamp(Math.round(c[0] + d), 0, 255) +
    ',' +
    clamp(Math.round(c[1] + d), 0, 255) +
    ',' +
    clamp(Math.round(c[2] + d), 0, 255) +
    ',' +
    a +
    ')';
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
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

  // Palettes: grass (dark, mid, light, dry), leaves (dark, mid, light), accents.
  const BASE = {
    grass: [[32, 48, 26], [58, 80, 40], [100, 118, 62], [140, 128, 82]],
    leaf: [[26, 40, 22], [50, 72, 36], [86, 112, 54]],
    flowers: ['#e7e0c6', '#d8c058', '#9b80c0', '#c25a48'],
    bark: [70, 58, 44],
    wood: [150, 122, 84],
    rock: [104, 101, 90],
    moss: [66, 90, 44],
    mush: ['#9c3c2c', '#8a6846', '#d6cbb2'],
    heather: ['#7c4e74', '#9a6890'],
    reed: [140, 134, 92],
    cattail: [84, 58, 38],
    snow: null
  };
  const PALETTES = {
    meadow: {},
    woodland: { grass: [[30, 46, 26], [56, 80, 40], [104, 126, 64], [128, 120, 78]], leaf: [[24, 38, 22], [44, 66, 34], [82, 108, 54]] },
    blackwood: {
      grass: [[22, 34, 22], [42, 60, 34], [84, 104, 58], [104, 96, 66]],
      leaf: [[18, 28, 18], [34, 50, 30], [66, 86, 48]],
      flowers: ['#8e2e2a', '#b5483a', '#c9c0a0'],
      moss: [46, 66, 34],
      mush: ['#8e2e24', '#c2b48e', '#6a4a30']
    },
    heath: {
      grass: [[56, 54, 36], [96, 90, 58], [146, 134, 88], [164, 146, 98]],
      leaf: [[40, 46, 30], [70, 76, 46], [112, 112, 70]],
      flowers: ['#b8a0c8', '#e0d6b8', '#c7b04c']
    },
    frost: {
      grass: [[66, 72, 66], [104, 110, 100], [158, 164, 152], [150, 142, 112]],
      leaf: [[26, 40, 38], [46, 64, 58], [88, 106, 98]],
      rock: [112, 116, 116],
      moss: [88, 98, 86],
      snow: [232, 238, 241]
    },
    // v0.25, the Hallowmere: bleached moor grass, dull heather, pale reeds.
    mere: {
      grass: [[48, 56, 44], [86, 96, 72], [136, 142, 108], [158, 152, 112]],
      leaf: [[36, 48, 38], [62, 78, 56], [104, 120, 88]],
      flowers: ['#d8dccc', '#a898b8', '#b8b06a'],
      heather: ['#6c4e6c', '#8a6a88'],
      rock: [112, 116, 110],
      reed: [152, 148, 104]
    },
    salt: {
      grass: [[50, 62, 46], [92, 104, 78], [146, 152, 118], [168, 160, 120]],
      leaf: [[40, 54, 42], [70, 86, 64], [118, 132, 100]],
      flowers: ['#e2e4da', '#c8c06a', '#8ea0b4'],
      rock: [120, 120, 110],
      reed: [150, 142, 98]
    },
    ash: {
      grass: [[50, 48, 44], [86, 82, 74], [128, 122, 108], [138, 126, 100]],
      leaf: [[44, 44, 40], [70, 68, 60], [104, 100, 88]],
      flowers: ['#8a8070', '#b0a088'],
      bark: [46, 40, 36],
      wood: [96, 84, 70],
      rock: [86, 82, 78],
      moss: [70, 70, 62]
    },
    city: {
      grass: [[46, 56, 34], [82, 94, 56], [130, 138, 84], [146, 134, 92]],
      leaf: [[30, 42, 26], [54, 72, 40], [92, 110, 62]],
      flowers: ['#d8c35a', '#e0dccc'],
      rock: [104, 98, 90]
    },
    pilgrim: {
      grass: [[50, 56, 30], [96, 98, 52], [150, 140, 76], [176, 150, 90]],
      leaf: [[56, 44, 22], [110, 78, 36], [164, 116, 52]],
      flowers: ['#d8b44a', '#e4dcc0', '#b8683a']
    },
    garden: {
      grass: [[30, 56, 30], [60, 96, 48], [116, 150, 76], [140, 140, 86]],
      leaf: [[26, 48, 26], [48, 84, 40], [92, 132, 64]],
      flowers: ['#e8e2ca', '#d64e6a', '#9a6ad0', '#e8c84a', '#e88a50']
    },
    heartwood: {
      grass: [[46, 30, 26], [84, 56, 40], [130, 92, 64], [140, 108, 76]],
      leaf: [[50, 24, 22], [92, 42, 34], [138, 70, 50]],
      flowers: ['#b8382e', '#e0b090'],
      moss: [86, 56, 40],
      mush: ['#b8402e', '#e0c8a8', '#7a3426']
    },
    hollows: {
      grass: [[28, 40, 48], [50, 70, 82], [92, 122, 136], [110, 124, 128]],
      leaf: [[24, 36, 44], [44, 64, 78], [84, 112, 132]],
      flowers: ['#a8c8ff', '#d8e4f0'],
      moss: [52, 78, 88],
      mush: ['#8eb4e8', '#d8e2f0', '#5a7aa0']
    }
  };
  const M = C.PropMaterials;
  const tones = new Map();
  function paletteOf(name) {
    if (tones.has(name)) return tones.get(name);
    const source = name === 'burial' ? PALETTES.blackwood : PALETTES[name];
    const p = { ...BASE, ...source };
    const muted = ([r, g, b]) => {
      const l = r * 0.30 + g * 0.55 + b * 0.15;
      const gray = name === 'burial' ? [l * 0.69, l * 0.76, l * 0.72] : [l * 0.80, l * 0.86, l * 0.78];
      const tinted = [r * 0.78, g * 0.77, b * 0.86];
      if (name === 'hollows') return lerp(tinted, gray, 0.60);
      const muted = lerp(tinted, gray, 0.30).map(channel => channel * 0.60);
      // Even cold and ashen foliage carries a little pigment after grading.
      const max = Math.max(...muted), min = Math.min(...muted);
      const saturation = (max - min) / max;
      if (saturation < 0.135) muted[2] = max * 0.865;
      return muted;
    };
    p.leaf = p.leaf.map(muted);
    p.grass = p.grass.map(muted);
    p.moss = muted(p.moss);
    p.reed = muted(p.reed);
    p.bark = lerp(p.bark, [57, 55, 51], 0.48);
    p.flowers = ['#909ca4', '#81867b'];
    p.heather = ['#6b5f67', '#80717a'];
    p.mush = ['#776459', '#6c6555', '#a09b88'];
    if (name !== 'hollows') {
      p.bark = lerp(p.bark, [29, 21, 16], 0.72);
      p.wood = lerp(p.wood, [48, 34, 23], 0.83);
      p.rock = lerp(p.rock, [49, 53, 50], 0.78);
      p.flowers = ['#6a5a46', '#59464b', '#696550'];
      p.heather = ['#4c3a45', '#604453', '#513d48', '#473940'];
      p.mush = ['#584333', '#4b4836', '#625b49'];
    }
    tones.set(name, p);
    return p;
  }
  /** v0.24 fix pass: the painted trees (tree-art.js) share these palettes. */
  C.vegetationPalette = paletteOf;
  C.vegetationPaletteNames = [...Object.keys(PALETTES), 'burial'];

  // ------------------------------------------------------------------ painters
  // Each painter draws around the anchor (0, 0) = where the item meets the ground,
  // in 1× units (the canvas is scaled 2×). Sizes match the 64×32 tile.
  function shadow(c, w, h, a = 0.28) {
    M.ao(c, 0.6, 0.6, w, h, a + 0.29);
  }
  function blade(c, x, h, lean, width, color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, 0.5);
    c.quadraticCurveTo(x + lean * 0.3, -h * 0.55, x + lean, -h);
    c.stroke();
  }
  function bladeTuft(c, p, r, n, spread, hmin, hmax, wmax, dry = 0) {
    const g = p.grass;
    blob(c, 0.8, -0.5, spread * 0.47, 2.3, '#0a0705ba');
    blob(c, -0.6, -1.35, spread * 0.42, 2.1, '#141b12');
    for (let i = 0; i < n; i++) {
      const lit = i >= n - (n > 15 ? 4 : 3);
      const x = (r() - (lit ? 0.67 : 0.5)) * spread,
        h = hmin + r() * (hmax - hmin),
        lean = x * 0.38 + (r() - 0.5) * 6,
        base = lit ? lerp(g[2], [85, 96, 60], 0.38) : lerp(g[0], g[1], r() * 0.7),
        col = r() < dry ? lerp(base, g[3], lit ? 0.12 : 0.24) : base;
      blade(c, x, h, lean, 0.65 + r() * wmax,
        rgb(lit ? col.map((v, j) => Math.min(v, [85, 96, 60][j])) : col, lit ? 0 : (r() - 0.5) * 8));
    }
  }
  function blob(c, x, y, rx, ry, color, rot = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    c.fill();
  }
  // A leafy mound: dark underside, light upper left, a few deep gaps.
  function foliage(c, p, r, w, h, count, leafSize, ground = true, left = 1) {
    const L = p.leaf,
      leaves = [];
    if (ground) {
      shadow(c, w * 0.5, w * 0.17, 0.3);
      shadow(c, w * 0.32, w * 0.09, 0.3);
    }
    blob(c, 0, -h * 0.26, w * 0.47, h * 0.34, '#182016');
    // Leaves fill a dome that sits on the ground; the crown is lit from the upper left.
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1,
        top = Math.sqrt(1 - u * u * 0.92),
        v = Math.pow(r(), 0.7);
      leaves.push({
        x: u * w * 0.5,
        y: -(0.06 + top * 0.94 * v) * h,
        s: leafSize * (0.7 + r() * 0.6),
        a: r() * Math.PI,
        n: (r() - 0.5) * 0.3
      });
    }
    leaves.sort((a, b) => a.y - b.y);
    // A dark silhouette under the leaves gives the clump its edge and depth.
    for (const f of leaves) blob(c, f.x, f.y + 0.8, f.s * 1.25, f.s * 0.95, '#0a0705bf', f.a);
    for (const f of leaves) {
      const light = clamp(0.12 + (-f.y / h) * 0.62 - (f.x / w) * 0.45 * left + f.n, 0, 1),
        col = light < 0.5 ? lerp(L[0], L[1], light / 0.5) : lerp(L[1], L[2], (light - 0.5) / 0.5);
      blob(c, f.x, f.y, f.s, f.s * 0.6, rgb(col, f.n * 30), f.a);
      if (light > 0.62) blob(c, f.x - left * f.s * 0.25, f.y - f.s * 0.2, f.s * 0.45, f.s * 0.22, rgb(L[2], 18, 0.55), f.a);
    }
    for (let i = 0; i < count / 4; i++) {
      const x = (r() - 0.65) * w * 0.73 * left, y = -h * (0.32 + r() * 0.47);
      blob(c, x, y, leafSize * (0.24 + r() * 0.34), leafSize * 0.23, rgb(L[2], 8, 0.68), -0.2);
    }
    // Snow settles on the upper leaves as one soft cap.
    if (p.snow)
      for (const f of leaves)
        if (-f.y > h * 0.66 && f.x < w * 0.3)
          blob(c, f.x - f.s * 0.15, f.y - f.s * 0.35, f.s * 0.95, f.s * 0.38, rgb(p.snow, -8 + f.n * 20, 0.78));
    // Shadowed hollows between the leaves.
    for (let i = 0; i < count / 8; i++)
      blob(c, (r() - 0.35) * w * 0.7, -h * (0.15 + r() * 0.4), 1.2, 0.8, rgb(L[0], -24, 0.8));
  }
  const PAINT = {
    tuft(c, p, r) {
      shadow(c, 8, 2.4);
      bladeTuft(c, p, r, 14, 12, 5, 11, 0.9, 0.15);
      return [22, 16];
    },
    grass(c, p, r) {
      shadow(c, 10, 3);
      bladeTuft(c, p, r, 22, 16, 9, 21, 1, 0.35);
      return [28, 30];
    },
    edge(c, p, r) {
      shadow(c, 9, 2, 0.18);
      bladeTuft(c, p, r, 12, 16, 4, 12, 0.7, 0.35);
      return [24, 14];
    },
    flowers(c, p, r) {
      shadow(c, 8, 2.4, 0.2);
      bladeTuft(c, p, r, 9, 12, 4, 9, 0.7);
      const colour = p.flowers[Math.floor(r() * p.flowers.length)];
      for (let i = 0, n = r() < 0.46 ? 1 + (r() < 0.3) : 0; i < n; i++) {
        const x = (r() - 0.5) * 13,
          y = -3 - r() * 7;
        c.strokeStyle = rgb(p.grass[1], 0, 0.9);
        c.lineWidth = 0.6;
        c.beginPath();
        c.moveTo(x * 0.6, 0);
        c.lineTo(x, y);
        c.stroke();
        blob(c, x, y, 1.22, 0.86, colour);
        blob(c, x - 0.4, y - 0.4, 0.7, 0.5, '#79715b70');
      }
      return [20, 16];
    },
    weeds(c, p, r) {
      shadow(c, 8, 2.5, 0.24);
      const L = p.leaf;
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (r() - 0.5) * 2.6,
          len = 5 + r() * 4;
        c.save();
        c.rotate(a + Math.PI / 2);
        blob(c, 0, -len * 0.5, 1.8, len * 0.55, rgb(lerp(L[0], L[2], r() * 0.8)), 0);
        c.restore();
      }
      const head = p.flowers[Math.floor(r() * p.flowers.length)];
      for (let i = 0; i < 1 + r() * 2; i++) {
        const x = (r() - 0.5) * 8,
          h = 9 + r() * 7;
        blade(c, x * 0.3, h, x, 0.8, rgb(p.grass[1], 10));
        if (r() < 0.24) blob(c, x + x * 0.3, -h, 1.2, 0.9, head);
      }
      return [22, 22];
    },
    moss(c, p, r) {
      shadow(c, 12, 4, 0.15);
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2,
          d = Math.sqrt(r()),
          x = Math.cos(a) * d * 11,
          y = Math.sin(a) * d * 4;
        blob(c, x, y, 1.6 + r() * 1.8, 1 + r() * 1, rgb(p.moss, (r() - 0.4) * 26, 0.75));
      }
      return [28, 12];
    },
    mushroom(c, p, r) {
      shadow(c, 6, 2, 0.24);
      const cap = p.mush[Math.floor(r() * p.mush.length)];
      for (let i = 0; i < 2 + r() * 3; i++) {
        const x = (r() - 0.5) * 9,
          h = 2.5 + r() * 4,
          w = 1.8 + r() * 1.6;
        blob(c, x + 0.6, -0.5, 2.2, 0.95, '#211811');
        c.fillStyle = '#625544';
        c.fillRect(x - 0.7, -h, 1.4, h);
        c.fillStyle = '#3a3125';
        c.fillRect(x + 0.2, -h, 0.5, h);
        blob(c, x, -h + 0.1, w, w * 0.26, '#251c17');
        c.fillStyle = cap;
        c.beginPath();
        c.ellipse(x, -h, w, w * 0.62, 0, Math.PI, 0);
        c.fill();
        blob(c, x - w * 0.35, -h - w * 0.3, w * 0.3, w * 0.18, '#786d526f');
      }
      return [16, 14];
    },
    pebbles(c, p, r) {
      shadow(c, 8, 3, 0.22);
      for (let i = 0; i < 3 + r() * 3; i++) {
        const x = (r() - 0.5) * 12,
          y = (r() - 0.5) * 4,
          s = 1.2 + r() * 1.8;
        blob(c, x + 0.6, y + 0.6, s * 1.18, s * 0.7, '#1118126e');
        C.PropMaterials.stone(c, [[x - s, y], [x - s * 0.58, y - s * 0.58],
          [x + s * 0.34, y - s * 0.64], [x + s, y + s * 0.2], [x + s * 0.42, y + s * 0.5]],
          i * 41, [rgb(p.rock, 23), rgb(p.rock, -4), rgb(p.rock, -27)]);

      }
      return [18, 10];
    },
    fern(c, p, r) {
      shadow(c, 13, 3.6, 0.3);
      const L = p.leaf,
        n = 6 + Math.floor(r() * 3);
      for (let f = 0; f < n; f++) {
        const t = f / (n - 1),
          a = -Math.PI * (0.12 + 0.76 * t) + (r() - 0.5) * 0.25,
          len = 13 + r() * 6 - Math.abs(t - 0.5) * 6,
          bend = (t - 0.5) * 0.9,
          col = lerp(L[0], L[2], 0.25 + 0.6 * (1 - t) * 0.6 + r() * 0.25);
        let px = 0,
          py = 0;
        for (let k = 1; k <= 7; k++) {
          const s = k / 7,
            ang = a + bend * s * s,
            nx = Math.cos(ang) * len * s,
            ny = Math.sin(ang) * len * s * 0.8,
            leaf = (1 - s) * 4 + 1;
          c.strokeStyle = rgb(col, -12);
          c.lineWidth = 0.8;
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(nx, ny);
          c.stroke();
          for (const side of [-1, 1]) {
            const la = ang + side * 1.1;
            c.strokeStyle = rgb(col, s * 18 + (side < 0 ? 8 : -4));
            c.lineWidth = 1.4 - s * 0.6;
            c.beginPath();
            c.moveTo(nx, ny);
            c.lineTo(nx + Math.cos(la) * leaf, ny + Math.sin(la) * leaf * 0.8 + 0.6);
            c.stroke();
          }
          px = nx;
          py = ny;
        }
      }
      return [38, 26];
    },
    bush(c, p, r, left) {
      foliage(c, p, r, 25, 16, 65, 2.25, true, left);
      c.strokeStyle = rgb(p.bark, 12, 0.8);
      c.lineWidth = 0.8;
      for (let i = 0; i < 4; i++) {
        const x = (r() - 0.5) * 25, y = -8 - r() * 10;
        c.beginPath();
        c.moveTo(x * 0.35, -1);
        c.quadraticCurveTo(x * 0.6 - 3, y + 3, x, y);
        c.moveTo(x * 0.8, y + 2);
        c.lineTo(x + (x < 0 ? 2 : -2), y - 2);
        c.stroke();
      }
      if (!p.snow && r() < 0.09)
        blob(c, (r() - 0.5) * 14, -5 - r() * 7, 0.9, 0.7, p.flowers[0]);
      return [36, 28];
    },
    shrub(c, p, r, left) {
      // A blocking thicket: twigs below, a heavy leaf mass, a second mound behind.
      shadow(c, 26, 9, 0.38);
      c.strokeStyle = rgb(p.bark, -10);
      c.lineWidth = 1.4;
      for (let i = 0; i < 7; i++) {
        c.beginPath();
        c.moveTo((r() - 0.5) * 10, 1);
        c.lineTo((r() - 0.5) * 30, -10 - r() * 10);
        c.stroke();
      }
      c.save();
      c.translate(-8, -5);
      foliage(c, p, r, 30, 26, 100, 3, false, left);
      c.restore();
      c.save();
      c.translate(7, 0);
      foliage(c, p, r, 34, 30, 130, 3.1, false, left);
      c.restore();
      return [62, 50];
    },
    heather(c, p, r) {
      shadow(c, 11, 3, 0.26);
      const L = p.leaf;
      for (let i = 0; i < 40; i++) {
        const x = (r() - 0.5) * 20,
          y = -r() * (8 - Math.abs(x) * 0.4);
        blob(c, x, y, 1.4, 1.1, rgb(lerp(L[0], L[1], r())));
      }
      for (let i = 0; i < 26; i++) {
        const x = (r() - 0.5) * 17,
          y = -2 - r() * (7 - Math.abs(x) * 0.4);
        blob(c, x, y, 1, 0.9, p.heather[i % p.heather.length]);
      }
      return [26, 14];
    },
    deadbush(c, p, r) {
      shadow(c, 9, 2.6, 0.26);
      const twig = (x, y, a, len, w, depth) => {
        const nx = x + Math.cos(a) * len,
          ny = y + Math.sin(a) * len;
        c.strokeStyle = rgb(p.bark, 10 + depth * 8);
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(nx, ny);
        c.stroke();
        if (depth < 3)
          for (let i = 0; i < 2; i++) twig(nx, ny, a + (r() - 0.5) * 1.3, len * 0.66, w * 0.65, depth + 1);
      };
      for (let i = 0; i < 4; i++) twig((r() - 0.5) * 4, 0, -Math.PI / 2 + (r() - 0.5) * 1.6, 6 + r() * 3, 1.3, 0);
      blob(c, -1.7, -0.5, 3.2, 1, '#2f3a24');
      blob(c, -2.7, -1.1, 1.15, 0.55, '#46552f');
      if (p.snow) for (let i = 0; i < 5; i++) blob(c, (r() - 0.5) * 14, -8 - r() * 8, 1.6, 0.8, rgb(p.snow, 0, 0.8));
      return [30, 26];
    },
    reeds(c, p, r) {
      shadow(c, 8, 2.4, 0.24);
      bladeTuft(c, p, r, 13, 12, 8, 26, 0.6, 0.2);
      for (let i = 0, n = 1 + (r() > 0.6); i < n; i++) {
        const x = (r() - 0.6) * 8, h = 20 + r() * 8;
        blade(c, x, h, x * 0.2, 0.7, rgb(p.grass[1]));
        blob(c, x + x * 0.2, -h + 1, 1.5, 3.6, '#2c2017');
        blob(c, x + x * 0.2 - 0.55, -h, 0.65, 2.4, '#58442e');
      }
      return [22, 34];
    },
    log(c, p, r) {
      // Lying along a tile edge: a diagonal on screen (slope 1/2).
      const len = 36 + r() * 12,
        rad = 5.5 + r() * 2,
        ux = 0.894,
        uy = 0.447;
      c.save();
      c.rotate(Math.atan2(uy, ux));
      shadow(c, len * 0.56, rad * 0.9, 0.36);
      const body = c.createLinearGradient(0, -rad * 2, 0, 0);
      body.addColorStop(0, rgb(p.bark, 26));
      body.addColorStop(0.5, rgb(p.bark, 0));
      body.addColorStop(1, rgb(p.bark, -26));
      c.fillStyle = body;
      c.beginPath();
      c.roundRect(-len / 2, -rad * 2, len, rad * 2, rad * 0.8);
      c.fill();
      c.save();
      c.clip();
      M.grain(c, [-len / 2, -rad * 2, len, rad * 2], 378);
      c.restore();
      M.rim(c, [[-len * 0.46, -rad * 1.58], [-len * 0.21, -rad * 1.91], [len * 0.26, -rad * 1.94]]);
      c.strokeStyle = rgb(p.bark, -30, 0.7);
      c.lineWidth = 0.7;
      for (let i = 0; i < 9; i++) {
        const x = -len / 2 + 3 + r() * (len - 6);
        c.beginPath();
        c.moveTo(x, -rad * 2 + 1);
        c.lineTo(x + (r() - 0.5) * 3, -1);
        c.stroke();
      }
      blob(c, len / 2, -rad, rad * 0.45, rad * 0.98, rgb(p.wood, -6));
      c.strokeStyle = rgb(p.wood, -40, 0.6);
      c.beginPath();
      c.ellipse(len / 2, -rad, rad * 0.22, rad * 0.5, 0, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < 5; i++) blob(c, -len / 2 + r() * len, -rad * 2 + 1, 2.6, 1.2, rgb(p.moss, (r() - 0.5) * 16, 0.85));
      if (p.snow) for (let i = 0; i < 6; i++) blob(c, -len / 2 + r() * len, -rad * 2 + 0.5, 3, 1, rgb(p.snow, 0, 0.85));
      c.restore();
      return [52, 30];
    },
    stump(c, p, r) {
      shadow(c, 11, 3.6, 0.32);
      const w = 6 + r() * 2,
        h = 6 + r() * 5;
      c.strokeStyle = rgb(p.bark, -14);
      c.lineWidth = 1.6;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(s * w * 0.6, -1);
        c.quadraticCurveTo(s * w * 1.1, 0, s * (w + 4), 1.5);
        c.stroke();
      }
      const side = c.createLinearGradient(-w, 0, w, 0);
      side.addColorStop(0, rgb(p.bark, 22));
      side.addColorStop(1, rgb(p.bark, -24));
      c.fillStyle = side;
      c.fillRect(-w, -h, w * 2, h);
      M.grain(c, [-w, -h, w * 2, h], 54);
      blob(c, 0, 0, w, w * 0.45, rgb(p.bark, -10));
      blob(c, 0, -h, w, w * 0.45, rgb(p.wood, 0));
      c.strokeStyle = rgb(p.wood, -36, 0.7);
      c.lineWidth = 0.6;
      for (const k of [0.35, 0.65]) {
        c.beginPath();
        c.ellipse(0, -h, w * k, w * 0.45 * k, 0, 0, Math.PI * 2);
        c.stroke();
      }
      if (p.snow) blob(c, -1, -h - 0.5, w * 0.8, w * 0.3, rgb(p.snow, 0, 0.9));
      else if (r() < 0.6) blob(c, -w * 0.5, -h * 0.5, 2.4, 2, rgb(p.moss, 0, 0.8));
      return [30, 26];
    },
    rock(c, p, r) {
      const w = 9 + r() * 5,
        h = 6 + r() * 5;
      shadow(c, w + 2, 4, 0.36);
      const pts = [
        [-w, 0],
        [-w * 0.9, -h * 0.6],
        [-w * 0.3, -h],
        [w * 0.4, -h * 0.9],
        [w, -h * 0.35],
        [w * 0.8, 1]
      ].map(([x, y]) => [x + (r() - 0.5) * 2, y + (r() - 0.5) * 1.5]);
      const M = C.PropMaterials;
      M.stone(c, pts, Math.floor(r() * 5000), [rgb(p.rock, 25), rgb(p.rock, -5), rgb(p.rock, -37)]);
      M.rim(c, [pts[1], pts[2], [w * 0.11, -h * 0.63], [w * 0.03, -h * 0.36]], 'stone');
      M.line(c, [[w * 0.11, -h * 0.63], [w * 0.06, -h * 0.33], [-w * 0.05, -h * 0.2], [-w * 0.12, 0]],
        rgb(p.rock, -62, 0.8), 0.75);
      c.strokeStyle = rgb(p.rock, -50, 0.55);
      c.lineWidth = 0.7;
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.stroke();
      const cap = p.snow || p.moss;
      for (let i = 0; i < 5; i++)
        blob(c, (r() - 0.5) * w, -h * (0.75 + r() * 0.2), 2.6, 1.1, rgb(cap, (r() - 0.5) * 10, p.snow ? 0.9 : 0.7));
      return [34, 24];
    }
  };

  // ------------------------------------------------------------------ cache
  const sprites = new Map();
  C.vegetationSprites = sprites;
  // Painters work at a common small size; this sets each kind's size beside the
  // 64×32 tile and a figure about 110 px tall (a bush about knee to waist high).
  const KIND_SCALE = {
    tuft: 1.35,
    grass: 1.3,
    edge: 1.25,
    flowers: 1.3,
    weeds: 1.3,
    moss: 1.4,
    mushroom: 1.3,
    pebbles: 1.4,
    fern: 1.55,
    bush: 2,
    heather: 1.5,
    deadbush: 1.6,
    reeds: 1.45,
    log: 1.3,
    stump: 1.35,
    rock: 1.5,
    shrub: 1.55
  };
  C.VEGETATION_KIND_SCALE = KIND_SCALE;
  function sprite(profile, kind, v, flip, scale = 1) {
    const key = profile + '|' + kind + '|' + v + '|' + (flip ? 1 : 0) + '|' + scale;
    let s = sprites.get(key);
    if (s) return s;
    const p = paletteOf(profile),
      paint = PAINT[kind] || PAINT.tuft,
      k = scale * (KIND_SCALE[kind] || 1),
      big = document.createElement('canvas'),
      // Generous box at twice the size; the painted pixels are cropped out below.
      W = Math.ceil(80 * k) * 2,
      H = Math.ceil(68 * k) * 2,
      ax = W / 2,
      ay = H - Math.ceil(10 * k) * 2;
    big.width = W;
    big.height = H;
    const b = big.getContext('2d', { willReadFrequently: true });
    b.translate(ax, ay);
    b.scale((flip ? -2 : 2) * k, 2 * k);
    b.lineCap = 'round';
    paint(b, p, rng(keyHash(profile + kind + v)), flip ? -1 : 1);
    // Crop to the painted pixels, on even coordinates so the half-size copy stays aligned.
    const data = b.getImageData(0, 0, W, H).data;
    let x0 = W,
      y0 = H,
      x1 = 0,
      y1 = 0;
    for (let y = 0; y < H; y++)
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
    y1 = Math.min(H, y1 + 3);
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
    s = { canvas, ax: (ax - x0) / 2, ay: (ay - y0) / 2 };
    sprites.set(key, s);
    return s;
  }
  C.vegetationSprite = sprite;

  // ------------------------------------------------------------------ drawing
  function visibleItem(r, it, village) {
    if (village) return true;
    const p = r.g.player,
      dx = it.x - p.x,
      dy = it.y - p.y;
    if (dx * dx + dy * dy > 121) return false;
    const seen = r.g.seen;
    return !seen || seen.has(Math.floor(it.y) * r.g.map.w + Math.floor(it.x)) || dx * dx + dy * dy < 49;
  }
  function eachVisible(r, tall, fn) {
    const g = r.g,
      m = g.map,
      L = C.vegetationLayout?.(m);
    if (!L || !L.items.length) return 0;
    const limit = C.vegetationTierLimit(g.settings?.quality),
      b = r.bounds(2),
      village = g.area === 'village';
    let n = 0;
    for (let by = Math.floor(b.y0 / 8); by <= Math.floor((b.y1 - 1) / 8); by++)
      for (let bx = Math.floor(b.x0 / 8); bx <= Math.floor((b.x1 - 1) / 8); bx++) {
        const list = L.buckets.get(by * 4096 + bx);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const it = list[i];
          if (it.tall !== tall || it.tier > limit || !visibleItem(r, it, village)) continue;
          if (fn(it, L) !== false) n++;
        }
      }
    return n;
  }
  const itemProfile = (m, it, profile) => C.burialGloom?.(m, it.x, it.y) > 0.42 ? 'burial' : profile;
  const oldFloor = R.drawFloor;
  R.drawFloor = function () {
    oldFloor.call(this);
    if (!C.vegetationProfile?.(this.g.map)) {
      this.vegetationDrawn = 0;
      return;
    }
    const c = this.ctx,
      { x: ox, y: oy } = this.screen(0, 0),
      W = this.W,
      H = this.H;
    c.save();
    c.imageSmoothingEnabled = true;
    this.vegetationDrawn = eachVisible(this, false, (it, L) => {
      const m = this.g.map;
      const sx = (it.x - it.y) * 32 + ox,
        sy = (it.x + it.y) * 16 + oy;
      if (sx < -40 || sy < -40 || sx > W + 40 || sy > H + 40) return false;
      const s = it.sprite || (it.sprite = sprite(itemProfile(m, it, L.profile), it.kind, it.v, it.flip));
      c.drawImage(s.canvas, Math.round(sx - s.ax), Math.round(sy - s.ay));
    });
    c.restore();
  };
  /** Adds the visible tall ground cover to the frame's depth-sorted layers. */
  R.vegetationLayers = function (layers) {
    if (!C.vegetationProfile?.(this.g.map)) return;
    const W = this.W,
      H = this.H,
      { x: ox, y: oy } = this.screen(0, 0);
    this.vegetationDrawn =
      (this.vegetationDrawn || 0) +
      eachVisible(this, true, it => {
        const sx = (it.x - it.y) * 32 + ox,
          sy = (it.x + it.y) * 16 + oy;
        if (sx < -80 || sy < -60 || sx > W + 80 || sy > H + 80) return false;
        layers.push(it);
      });
  };
  /** Draws one tall ground-cover item at the translated origin. */
  R.vegetation = function (e) {
    const L = this.g.map.vegetation,
      s = e.sprite || (e.sprite = sprite(itemProfile(this.g.map, e, L.profile), e.kind, e.v, e.flip));
    this.ctx.drawImage(s.canvas, -s.ax, -s.ay);
  };
  const oldProp = R.prop;
  R.prop = function (e) {
    if (e.type !== 'shrub') return oldProp.call(this, e);
    const profile = itemProfile(this.g.map, e, C.vegetationProfile(this.g.map) || 'meadow'),
      s = sprite(profile, 'shrub', e.variant || 0, (e.seed || 0) % 2 === 1, e.scale || 1),
      p = this.g.player,
      c = this.ctx,
      behind = p.x + p.y < e.x + e.y && Math.hypot(e.x - p.x, e.y - p.y) < 1.8;
    if (behind) {
      c.save();
      c.globalAlpha *= 0.5;
      c.drawImage(s.canvas, -s.ax, -s.ay);
      c.restore();
    } else c.drawImage(s.canvas, -s.ax, -s.ay);
  };
  // A planted tree or shrub fills its grid cell, and the wall pass would otherwise
  // draw a rock pile there: the growth is the cell's picture.
  const oldWall = R.wall;
  R.wall = function (e) {
    const m = this.g.map;
    if (m.vegetationPlanted) {
      if (!m._grownCells)
        m._grownCells = new Set(C.vegetationBlockers(m).map(p => Math.floor(p.y) * m.w + Math.floor(p.x)));
      if (m._grownCells.has(Math.floor(e.y) * m.w + Math.floor(e.x))) return;
    }
    return oldWall.call(this, e);
  };
  // Sprites are tied to the palette, not the area; nothing to release per area.

  // v0.24 fix pass: trees are painted and cached by tree-art.js (the sheet-tree
  // cache that lived here is gone with the sheet trees).
})();
