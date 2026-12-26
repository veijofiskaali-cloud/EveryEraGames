'use strict';
(() => {
  const C = Cleric,
    R = C.Renderer.prototype;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const noise = (x, y, s = 0) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.3) * 43758.5453123;
    return n - Math.floor(n);
  };
  const rgba = (c, d = 0, a = 1) =>
    'rgba(' + c.map(v => clamp(Math.round(v + d), 0, 255)).join(',') + ',' + a + ')';
  const palettes = {
    crypt: {
      stone: [67, 62, 52],
      mortar: [16, 14, 11],
      cap: [60, 55, 46],
      moss: [48, 54, 36],
      height: 64
    },
    monastery: {
      stone: [81, 73, 58],
      mortar: [17, 15, 11],
      cap: [66, 60, 48],
      moss: [52, 56, 37],
      height: 72
    },
    mill: {
      stone: [57, 48, 37],
      mortar: [16, 12, 9],
      cap: [50, 42, 34],
      moss: [43, 47, 31],
      height: 62
    },
    sanctum: {
      stone: [62, 50, 43],
      mortar: [15, 10, 9],
      cap: [53, 43, 36],
      moss: [48, 41, 36],
      height: 69
    },
    // v0.24 dungeon art: the dungeon styles that have no theme of their own.
    catacomb: { stone: [63, 54, 43], mortar: [15, 12, 9], cap: [54, 47, 38], moss: [44, 50, 34], height: 66 },
    cistern: { stone: [52, 61, 56], mortar: [11, 16, 14], cap: [46, 53, 50], moss: [40, 62, 44], height: 66 },
    fort: { stone: [68, 67, 60], mortar: [15, 14, 12], cap: [58, 57, 52], moss: [48, 55, 37], height: 72 },
    mine: { stone: [65, 54, 43], mortar: [16, 12, 9], cap: [54, 46, 37], moss: [46, 50, 33], height: 62 },
    forest: {
      stone: [74, 79, 57],
      mortar: [28, 33, 23],
      cap: [62, 67, 47],
      moss: [47, 61, 31],
      height: 32
    }
  };
  // Regional biomes (terrain.js) shift a theme's wall palette; the derived
  // palette keeps its family so the theme's own wall details still apply.
  const material = m => {
    const style = m.theme === 'forest' ? null : C.dungeonStyle?.(m),
      base = palettes[style] ? style : palettes[m.theme] ? m.theme : 'crypt',
      biome = C.biomeOf?.(m);
    if (!biome?.wall || base === 'forest') return base;
    const key = base + '~' + biome.key;
    if (!palettes[key]) {
      const p = palettes[base],
        w = biome.wall;
      palettes[key] = {
        family: base,
        height: p.height,
        stone: p.stone.map((v, i) => v + w[i]),
        mortar: p.mortar.map((v, i) => v + w[i] * 0.4),
        cap: p.cap.map((v, i) => v + w[i] * 0.8),
        moss: biome.moss || p.moss
      };
    }
    return key;
  };
  // A dungeon piece's cells are floor to the walls (dungeon-dressing.js floorGrid).
  const floor = (m, x, y) => {
    const v = (m.dungeonArt?.floorGrid || m.grid)[y]?.[x];
    return v === 0 || v === 2;
  };
  function polygon(c, pts, fill, stroke) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  // The renderer supplies a cell centre. Ground corners must straddle that centre,
  // rather than treating it as the front corner (the previous half-cell offset).
  function geometry(m, x, y, player) {
    const cellX = Math.floor(x),
      cellY = Math.floor(y),
      kind = material(m),
      base = palettes[kind].height;
    const neighbours = {
      east: floor(m, cellX + 1, cellY),
      south: floor(m, cellX, cellY + 1),
      west: floor(m, cellX - 1, cellY),
      north: floor(m, cellX, cellY - 1)
    };
    const distance = player ? Math.hypot(x - player.x, y - player.y) : 99,
      front = !!player && x + y > player.x + player.y && distance < 4.4;
    // The two camera-facing boundaries use a low cutaway rim. Rendering their
    // elevated caps alone would leave the room looking like an unbounded floor.
    const cutaway =
      !!player && (neighbours.west || neighbours.north) && !neighbours.east && !neighbours.south;
    const reveal = cutaway ? 1 : front ? clamp((4.4 - distance) / 1.6, 0, 1) : 0,
      height = base - (base - 20) * reveal;
    return {
      x: cellX,
      y: cellY,
      kind,
      height,
      reveal,
      neighbours,
      ground: [
        [0, -16],
        [32, 0],
        [0, 16],
        [-32, 0]
      ],
      top: [
        [0, -16 - height],
        [32, -height],
        [0, 16 - height],
        [-32, -height]
      ],
      east: neighbours.east
        ? [
            [32, 0],
            [0, 16],
            [0, 16 - height],
            [32, -height]
          ]
        : null,
      south: neighbours.south
        ? [
            [-32, 0],
            [0, 16],
            [0, 16 - height],
            [-32, -height]
          ]
        : null
    };
  }
  function wallKnown(g, x, y) {
    const m = g.map,
      seen = g.seen;
    if (!seen) return true;
    return (
      seen.has(y * m.w + x) ||
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ].some(([dx, dy]) => floor(m, x + dx, y + dy) && seen.has((y + dy) * m.w + x + dx))
    );
  }
  const rockBounds = [
    [15, 168, 485, 428],
    [29, 181, 485, 429],
    [25, 175, 494, 427],
    [16, 163, 484, 409],
    [27, 170, 479, 408],
    [33, 162, 500, 400]
  ];
  function rockSpriteSpec(x, y) {
    const variant = Math.floor(noise(x, y, 53) * 6),
      b = rockBounds[variant],
      sw = b[2] - b[0] + 1,
      sh = b[3] - b[1] + 1,
      width = 69 + noise(x, y, 61) * 7,
      height = (width * sh) / sw;
    return {
      variant,
      sx: (variant % 3) * 512 + b[0],
      sy: Math.floor(variant / 3) * 512 + b[1],
      sw,
      sh,
      width,
      height,
      bottom: 10,
      flip: noise(x, y, 67) > 0.5
    };
  }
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
  C.ENVIRONMENT_ART = {
    revision: 3,
    wallGeometry: geometry,
    wallKnown,
    rockSpriteSpec,
    material,
    palettes,
    cacheLimit: 64,
    wallFeature: (m, x, y, side) => wallFeature(m, x, y, side)
  };
  function prepareCache(r) {
    if (r.environmentArea !== r.g.area) {
      if (r.environmentCache)
        for (const v of r.environmentCache.values()) {
          v.width = 1;
          v.height = 1;
        }
      r.environmentCache = new Map();
      r.environmentArea = r.g.area;
    }
  }
  function cached(r, key, build) {
    prepareCache(r);
    let value = r.environmentCache.get(key);
    if (value) {
      r.environmentCache.delete(key);
      r.environmentCache.set(key, value);
      return value;
    }
    value = build();
    r.environmentCache.set(key, value);
    while (r.environmentCache.size > C.ENVIRONMENT_ART.cacheLimit) {
      const k = r.environmentCache.keys().next().value,
        old = r.environmentCache.get(k);
      r.environmentCache.delete(k);
      old.width = 1;
      old.height = 1;
    }
    return value;
  }
  // v0.24 dungeon art: each dungeon style builds its walls its own way. Courses of
  // blocks with bevelled faces and chipped arrises, a projecting base course and a
  // cornice, damp streaks from the top, a tide line in the cistern, occlusion at the
  // floor. Rough-hewn rock (mine, catacomb) has no courses. Cached once per material.
  const COURSES = {
    crypt: { h: [12, 19], w: [26, 58], chip: 0.5 },
    catacomb: { h: [11, 22], w: [22, 50], chip: 0.7, hewn: 1 },
    cistern: { h: [7, 8], w: [17, 23], chip: 0.25, brick: 1, tide: 1 },
    monastery: { h: [14, 17], w: [38, 66], chip: 0.25 },
    sanctum: { h: [13, 18], w: [30, 60], chip: 0.4 },
    fort: { h: [21, 27], w: [44, 76], chip: 0.45, rustic: 1 },
    mine: { h: [16, 30], w: [30, 70], chip: 0.8, hewn: 1, rough: 1 },
    mill: { h: [8, 9], w: [20, 26], chip: 0.3, brick: 1 },
    forest: { h: [12, 19], w: [29, 64], chip: 0.4 }
  };
  const gradient = (c, x0, y0, x1, y1, stops, fallback) => {
    const g = c.createLinearGradient?.(x0, y0, x1, y1);
    if (!g?.addColorStop) return fallback;
    for (const [t, col] of stops) g.addColorStop(t, col);
    return g;
  };
  function faceTexture(kind) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const c = canvas.getContext('2d'),
      p = palettes[kind],
      fam = p.family || kind,
      K = COURSES[fam] || COURSES.crypt;
    c.fillStyle = rgba(p.mortar);
    c.fillRect(0, 0, 512, 96);
    let y = 6,
      row = 0;
    // Blocks above the base course (y 84-96) and below the cornice (y 0-6).
    while (y < 84) {
      const h = Math.min(84 - y, K.h[0] + Math.floor(noise(row, 9) * (K.h[1] - K.h[0] + 1)));
      let x = -40 - Math.floor(noise(row, 2) * 40),
        stone = 0;
      while (x < 512) {
        const w = K.w[0] + Math.floor(noise(row, stone, 5) * (K.w[1] - K.w[0])),
          shade = (noise(row, stone, 8) - 0.5) * (K.brick ? 22 : 18),
          col = p.stone,
          jag = K.hewn ? 3 : 1;
        // Hewn stone: ragged outline; dressed stone: a chamfered rectangle.
        const pts = K.hewn
          ? [
              [x + 1 + noise(row, stone, 21) * 3, y + 1 + noise(row, stone, 22) * jag],
              [x + w * 0.5, y + noise(row, stone, 23) * jag],
              [x + w - 2 - noise(row, stone, 24) * 3, y + 1 + noise(row, stone, 25) * jag],
              [x + w - 1 - noise(row, stone, 26) * 2, y + h * 0.5],
              [x + w - 2 - noise(row, stone, 27) * 3, y + h - 1 - noise(row, stone, 28) * jag],
              [x + w * 0.45, y + h - noise(row, stone, 29) * jag],
              [x + 1 + noise(row, stone, 30) * 3, y + h - 1 - noise(row, stone, 31) * jag],
              [x + noise(row, stone, 32) * 2, y + h * 0.5]
            ]
          : [
              [x + 2, y + 1],
              [x + w - 3, y + 1],
              [x + w - 1, y + 3],
              [x + w - 1, y + h - 2],
              [x + w - 3, y + h - 1],
              [x + 2, y + h - 1],
              [x + 1, y + h - 3],
              [x + 1, y + 3]
            ];
        M.stone(c, pts, row * 431 + stone * 57,
          [rgba(col, shade + 22), rgba(col, shade + 2), rgba(col, shade - 26)]);
        if (K.rustic) {
          // A raised, rough-picked panel inside a drafted margin.
          polygon(c, [[x + 5, y + 4], [x + w - 6, y + 4], [x + w - 5, y + h - 4], [x + 6, y + h - 4]], rgba(col, shade + 5));
          for (let i = 0; i < 14; i++)
            c.fillStyle = i % 2 ? rgba(col, shade - 12, 0.6) : rgba(col, shade + 16, 0.45),
              c.fillRect(x + 6 + noise(row, stone, i + 40) * (w - 12), y + 5 + noise(stone, row, i + 60) * (h - 10), 2, 1);
        }
        // Light catches the top arris and the left end; the bottom and right fall dark.
        c.strokeStyle = rgba(col, shade + 40, 0.58);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x + 3, y + 1.5);
        c.lineTo(x + w - 4, y + 1.5);
        c.moveTo(x + 1.5, y + 3);
        c.lineTo(x + 1.5, y + h - 4);
        c.stroke();
        c.strokeStyle = rgba(p.mortar, -8, 0.7);
        c.beginPath();
        c.moveTo(x + 3, y + h - 1.5);
        c.lineTo(x + w - 3, y + h - 1.5);
        c.lineTo(x + w - 1.5, y + 3);
        c.stroke();
        // Chipped arrises and a few cracks.
        if (noise(row, stone, 33) < K.chip) {
          const cx = noise(row, stone, 34) < 0.5 ? x + 2 : x + w - 8,
            cy = noise(row, stone, 35) < 0.5 ? y + 1 : y + h - 5;
          polygon(c, [[cx, cy], [cx + 6, cy + 1], [cx + 2, cy + 4]], rgba(p.mortar, 4, 0.85));
        }
        if (noise(row, stone, 12) > 0.72 && h > 9) {
          const sx = x + w * (0.2 + noise(row, stone, 9) * 0.5);
          c.strokeStyle = rgba(p.mortar, 2, 0.7);
          c.beginPath();
          c.moveTo(sx, y + 2);
          c.lineTo(sx - 3, y + h * 0.45);
          c.lineTo(sx + 2, y + h * 0.75);
          c.lineTo(sx + 1, y + h - 1);
          c.stroke();
        }
        if (K.hewn)
          for (let i = 0; i < 5; i++) {
            // Pick marks of the tool that cut the passage.
            const tx = x + 4 + noise(row, stone, 70 + i) * (w - 8),
              ty = y + 3 + noise(stone, row, 80 + i) * (h - 6);
            c.strokeStyle = rgba(col, shade - 16, 0.5);
            c.beginPath();
            c.moveTo(tx, ty);
            c.lineTo(tx + 3, ty + 2);
            c.stroke();
          }
        if (y > 52 && noise(row, stone, 16) > 0.5) {
          c.fillStyle = rgba(p.moss, 0, 0.35);
          for (let i = 0; i < 9; i++)
            c.fillRect(x + noise(stone, i, row) * w, y + h - 2 - noise(i, row, stone) * 6, 3, 2);
        }
        x += w;
        stone++;
      }
      y += h;
      row++;
    }
    // Base course: larger, darker stones with a lit weathered top (a low ledge).
    let bx = -Math.floor(noise(kind.length, 3) * 50),
      bi = 0;
    while (bx < 512) {
      const w = 50 + Math.floor(noise(bi, 91) * 40),
        s = (noise(bi, 93) - 0.5) * 12;
      polygon(c, [[bx + 1, 84], [bx + w - 1, 84], [bx + w - 1, 95], [bx + 1, 95]], gradient(c, 0, 84, 0, 96, [[0, rgba(p.stone, s - 2)], [1, rgba(p.stone, s - 26)]], rgba(p.stone, s - 12)));
      c.fillStyle = rgba(p.stone, s + 26, 0.55);
      c.fillRect(bx + 2, 84, w - 4, 1.5);
      bx += w;
      bi++;
    }
    c.fillStyle = rgba(p.mortar, -10, 0.9);
    c.fillRect(0, 82.5, 512, 1.5);
    // Cornice: a moulded band where the wall meets the dark above.
    c.fillStyle = gradient(c, 0, 0, 0, 6, [[0, rgba(p.cap, 10)], [0.5, rgba(p.cap, 22)], [1, rgba(p.mortar, -4)]], rgba(p.cap, 10));
    c.fillRect(0, 0, 512, 6);
    c.fillStyle = rgba(p.stone, 36, 0.4);
    c.fillRect(0, 2, 512, 1);
    // Damp: streaks run down from the cornice; the cistern keeps a tide line.
    for (let i = 0; i < 22; i++) {
      const sx = noise(i, kind.length, 3) * 512,
        len = 18 + noise(i, 5) * 60,
        w = 2 + noise(i, 7) * 6;
      c.fillStyle = gradient(c, 0, 6, 0, 6 + len, [[0, rgba(p.mortar, -6, 0.42)], [1, rgba(p.mortar, 0, 0)]], rgba(p.mortar, 0, 0.2));
      c.fillRect(sx, 6, w, len);
    }
    if (K.tide) {
      c.fillStyle = gradient(c, 0, 56, 0, 84, [[0, 'rgba(30,54,40,0)'], [0.15, 'rgba(36,66,46,0.42)'], [1, 'rgba(22,40,30,0.62)']], 'rgba(30,54,40,0.4)');
      c.fillRect(0, 56, 512, 28);
      c.fillStyle = 'rgba(176,180,150,0.22)';
      for (let x = 0; x < 512; x += 3) c.fillRect(x, 57 + Math.sin(x * 0.21) * 1.5, 3, 1);
    }
    // Moisture wicks into the base course, darkening the lower blocks unevenly.
    for (let i = 0; i < 80; i++) {
      const x = noise(i, 353) * 512, top = 69 + noise(i, 473) * 23;
      c.fillStyle = gradient(c, x, top, x, 96, [[0, '#11191600'], [1, '#11191670']], '#11191628');
      c.fillRect(x, top, 2 + noise(i, 191) * 7, 96 - top);
    }
    // Occlusion: the foot of the wall and the cornice's shadow.
    c.fillStyle = gradient(c, 0, 62, 0, 96, [[0, 'rgba(6,5,4,0)'], [1, 'rgba(6,5,4,0.45)']], 'rgba(6,5,4,0.2)');
    c.fillRect(0, 62, 512, 34);
    c.fillStyle = gradient(c, 0, 6, 0, 16, [[0, 'rgba(6,5,4,0.4)'], [1, 'rgba(6,5,4,0)']], 'rgba(6,5,4,0.2)');
    c.fillRect(0, 6, 512, 10);
    // Fine grain belongs to the cached material, never to the animation loop.
    for (let i = 0; i < 2600; i++) {
      const x = noise(i, 17) * 512,
        y = noise(i, 29) * 96;
      c.fillStyle = i % 3 === 0 ? '#d2b58b14' : '#10100d1c';
      c.fillRect(x, y, 1 + (i % 3 === 0), 1);
    }
    if (fam === 'mill') {
      for (let x = 96; x < 512; x += 192) {
        c.fillStyle = '#231d17';
        c.fillRect(x, 0, 8, 96);
        c.fillStyle = '#74603b';
        c.fillRect(x + 1, 0, 2, 96);
        c.fillStyle = '#26211b';
        for (let y = 9; y < 96; y += 29) c.fillRect(x + 3, y, 3, 3);
      }
    }
    if (fam === 'sanctum') {
      c.strokeStyle = '#752d262f';
      c.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        const x = noise(i, 34) * 512;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + 4, 32);
        c.lineTo(x - 2, 60 + noise(i, 38) * 34);
        c.stroke();
      }
    }
    return canvas;
  }
  // ------------------------------------------------------------------ wall features
  // v0.24 dungeon art: a wall cell's face may carry a feature painted over the
  // courses: burial niches (loculi) with their dead, rows of loculi and skull walls in
  // the catacombs, pilasters and buttresses that break long runs, blind arches,
  // carved reliefs, banners, arrow slits, outlet pipes, timber braces, chains and
  // cracks. Each is a cached 64x96 canvas drawn in the face's own skew, sliced from
  // the bottom like the courses, so the cutaway near the player cuts it the same way.
  const FEATURES = {
    crypt: { every: 5, pier: 'pilaster', pick: [['niche', 0.44], ['relief', 0.05], ['crack', 0.06], ['sconce', 0.11]] },
    catacomb: { every: 6, pier: 'pilaster', pick: [['loculi', 0.42], ['skullwall', 0.18], ['niche', 0.1], ['crack', 0.05], ['sconce', 0.08]] },
    cistern: { every: 4, pier: 'buttress', pick: [['pipe', 0.16], ['arch', 0.12], ['crack', 0.08], ['sconce', 0.08]] },
    monastery: { every: 4, pier: 'pilaster', pick: [['arch', 0.34], ['banner', 0.07], ['relief', 0.08], ['sconce', 0.06]] },
    sanctum: { every: 4, pier: 'pilaster', pick: [['arch', 0.3], ['relief', 0.1], ['niche', 0.12], ['sconce', 0.10]] },
    fort: { every: 5, pier: 'buttress', pick: [['slit', 0.2], ['banner', 0.12], ['chains', 0.05], ['relief', 0.05], ['sconce', 0.07]] },
    mine: { every: 3, pier: 'brace', pick: [['crack', 0.12], ['chains', 0.04], ['sconce', 0.08]] },
    mill: { every: 4, pier: 'brace', pick: [['chains', 0.08], ['crack', 0.05], ['sconce', 0.11]] }
  };
  /** The feature on a wall cell's face (side 'east' or 'south'), or null. Deterministic. */
  function wallFeature(m, x, y, side) {
    const kind = material(m),
      fam = palettes[kind].family || kind,
      F = FEATURES[fam];
    if (!F || !C.dungeonStyle?.(m)) return null;
    // A dungeon piece's cell (a free-standing pillar, a rack) is drawn as the piece,
    // never as a wall (dungeon-art.js), so its faces carry no wall feature.
    if (m.dungeonArt?.cells?.has(y * m.w + x)) return null;
    const along = side === 'east' ? y : x,
      line = side === 'east' ? x : y,
      phase = Math.floor(noise(line, side === 'east' ? 3 : 5, 211) * F.every);
    if ((along + phase) % F.every === 0) return F.pier;
    let h = noise(x, y, side === 'east' ? 223 : 227);
    for (const [name, p] of F.pick) {
      if (h < p) return name;
      h -= p;
    }
    return null;
  }
  const bonePalette = Object.freeze({
    light: '#b9ab8c',
    bone: '#8f846c',
    shade: '#625846',
    recess: '#2a231b'
  });
  const { bone, shade: boneDark } = bonePalette;
  function skull(c, x, y, size = 1, turn = 0) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    M.shadow(c, 0, 3.8, 6.5, 2.8);
    const tone = gradient(c, -3, -6, 5, 4,
      [[0, bonePalette.light], [0.54, bone], [1, boneDark]], bone);
    polygon(c, [[-5.3, -0.5], [-5.5, -3.2], [-3.6, -6.2], [-0.5, -7],
      [3, -6.2], [4.8, -4.1], [5.1, -0.2], [3.3, 2.7], [2.4, 4.7],
      [-2.5, 4.8], [-3.3, 2.5]], tone, '#484032');
    M.oval(c, -1.9 + turn, -0.6, 1.48, 1.48, '#382f24');
    M.oval(c, 1.9 + turn, -0.35, 1.3, 1.48, bonePalette.recess);
    polygon(c, [[turn, 0.8], [turn + 0.92, 2.6], [turn - 0.72, 2.5]], '#3d3326');
    M.line(c, [[-2.6, 3.45], [2.5, 3.65]], '#514735', 0.55);
    M.line(c, [[-2.7, -5.7], [-1.4, -4.4], [-1.7, -3.5]], '#6b5c486f', 0.55);
    c.restore();
  }
  function longBone(c, x0, y0, x1, y1, width = 1.7) {
    const dx = x1 - x0, dy = y1 - y0, length = Math.hypot(dx, dy);
    const nx = -dy / length * width, ny = dx / length * width;
    M.line(c, [[x0, y0 + 1], [x1, y1 + 1]], '#15100ebf', width + 1.5);
    M.line(c, [[x0, y0], [x1, y1]], boneDark, width + 0.7);
    M.line(c, [[x0 - nx * 0.27, y0 - ny * 0.27], [x1 - nx * 0.27, y1 - ny * 0.27]], bone, width * 0.74);
    for (const [x, y] of [[x0, y0], [x1, y1]]) {
      M.oval(c, x, y, width, width * 0.79, bone);
      M.oval(c, x - 0.33, y - 0.43, width * 0.6, width * 0.29, bonePalette.light);
    }
  }
  C.DUNGEON_BONE_ART = { palette: bonePalette, skull, bone: longBone };
  function recess(c, pts, depth = 0.85) {
    // The lintel shadows the back of the niche. Its sill catches reflected light.
    const ys = pts.map(p => p[1]),
      top = Math.min(...ys),
      bot = Math.max(...ys);
    polygon(c, pts, gradient(c, 0, top, 0, bot, [[0, `rgba(10,8,6,${depth})`], [0.6, `rgba(20,16,12,${depth})`], [1, `rgba(34,28,22,${depth})`]], `rgba(14,11,8,${depth})`));
  }
  function arch(c, x0, x1, spring, apex, pointed) {
    const pts = [[x0, 84], [x0, spring]],
      mid = (x0 + x1) / 2,
      r = (x1 - x0) / 2;
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      if (pointed) {
        // Two arcs meeting at the apex.
        const a = t < 0.5 ? t * 2 : (1 - t) * 2,
          x = t < 0.5 ? x0 + (mid - x0) * Math.sin((a * Math.PI) / 2) : x1 - (x1 - mid) * Math.sin((a * Math.PI) / 2),
          y = spring - (spring - apex) * Math.sin((a * Math.PI) / 2) ** 1.4;
        pts.push([x, y]);
      } else {
        const a = Math.PI - t * Math.PI;
        pts.push([mid + Math.cos(a) * r, spring - Math.sin(a) * (spring - apex)]);
      }
    }
    pts.push([x1, spring], [x1, 84]);
    return pts;
  }
  function featureTexture(kind, name, variant) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 96;
    const c = canvas.getContext('2d'),
      p = palettes[kind],
      fam = p.family || kind,
      lit = d => rgba(p.stone, d),
      v = variant;
    c.lineWidth = 1;
    if (name === 'pilaster' || name === 'buttress') {
      const x0 = name === 'buttress' ? 17 : 21,
        x1 = name === 'buttress' ? 47 : 43;
      c.fillStyle = 'rgba(6,5,4,0.35)';
      c.fillRect(x1, 6, 5, 78);
      polygon(c, [[x0, 6], [x1, 6], [x1, 84], [x0, 84]], gradient(c, x0, 0, x1, 0, [[0, lit(22)], [0.35, lit(12)], [1, lit(-16)]], lit(6)));
      for (let y = 14; y < 80; y += 13 + (v % 3)) {
        c.fillStyle = rgba(p.mortar, 0, 0.75);
        c.fillRect(x0, y, x1 - x0, 1);
      }
      if (name === 'buttress') {
        // A sloped offset halfway up, and a wider foot.
        polygon(c, [[x0 - 4, 84], [x1 + 4, 84], [x1 + 4, 52], [x1, 44], [x0, 44], [x0 - 4, 52]], gradient(c, x0 - 4, 0, x1 + 4, 0, [[0, lit(18)], [1, lit(-20)]], lit(0)));
        polygon(c, [[x0 - 4, 52], [x1 + 4, 52], [x1, 44], [x0, 44]], lit(26));
      } else {
        polygon(c, [[x0 - 3, 6], [x1 + 3, 6], [x1 + 2, 13], [x0 - 2, 13]], lit(24));
        c.fillStyle = rgba(p.mortar, 0, 0.6);
        c.fillRect(x0 - 2, 13, x1 - x0 + 4, 1);
        polygon(c, [[x0 - 3, 74], [x1 + 3, 74], [x1 + 3, 84], [x0 - 3, 84]], gradient(c, 0, 74, 0, 84, [[0, lit(18)], [1, lit(-14)]], lit(4)));
      }
      c.fillStyle = rgba(p.stone, 40, 0.35);
      c.fillRect(x0 + 1, 7, 1, 76);
      if (fam !== 'monastery' && v % 2) {
        c.fillStyle = rgba(p.moss, 0, 0.45);
        for (let i = 0; i < 10; i++) c.fillRect(x0 + noise(i, v, 3) * (x1 - x0), 70 + noise(v, i, 5) * 12, 3, 2);
      }
    } else if (name === 'brace') {
      // Pit props: a post and a cap beam, iron-strapped.
      const wood = fam === 'mill' ? [74, 56, 36] : [70, 54, 36];
      polygon(c, [[25, 4], [37, 4], [37, 90], [25, 90]], gradient(c, 25, 0, 37, 0, [[0, rgba(wood, 14)], [1, rgba(wood, -18)]], rgba(wood)));
      c.strokeStyle = rgba(wood, -30, 0.6);
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(27 + i * 2.5, 6);
        c.lineTo(27.5 + i * 2.5 + Math.sin(i) * 1.2, 88);
        c.stroke();
      }
      polygon(c, [[0, 4], [64, 4], [64, 12], [0, 12]], rgba(wood, -6));
      c.strokeStyle = rgba(wood, 18, 0.5);
      c.beginPath();
      c.moveTo(0, 5);
      c.lineTo(64, 5);
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = rgba(wood, -10);
      c.beginPath();
      c.moveTo(37, 34);
      c.lineTo(58, 12);
      c.stroke();
      c.fillStyle = '#2a2622';
      for (const y of [20, 64]) c.fillRect(24, y, 14, 3);
      c.fillStyle = '#6d655a';
      for (const y of [21, 65]) c.fillRect(30, y, 2, 1);
    } else if (name === 'niche') {
      const pts = arch(c, 15, 49, 44, 26, fam === 'sanctum');
      const inner = pts.map(([x, y]) => [x, Math.min(y, 70)]);
      // Voussoirs round the opening and a projecting sill.
      M.stone(c, arch(c, 10, 54, 44, 21, fam === 'sanctum').map(([x, y]) => [x, Math.min(y, 72)]),
        182 + v, [lit(34), lit(12), lit(-12)]);
      M.line(c, [[10, 69], [10, 48], [12, 39], [17, 30], [25, 24]], lit(36), 0.82);
      recess(c, inner, 0.92);
      c.strokeStyle = rgba(p.mortar, -4, 0.8);
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        c.beginPath();
        c.moveTo(32 + Math.cos(a) * 17, 44 + Math.sin(a) * 18);
        c.lineTo(32 + Math.cos(a) * 21, 44 + Math.sin(a) * 22);
        c.stroke();
      }
      polygon(c, [[10, 70], [54, 70], [56, 75], [8, 75]], gradient(c, 0, 70, 0, 75, [[0, lit(30)], [1, lit(-10)]], lit(20)));
      if (v === 0) {
        longBone(c, 20, 67, 43, 66);
        longBone(c, 22, 64, 41, 68, 1.3);
        skull(c, 33, 60, 1, 0.4);
      } else if (v === 1) {
        // Sealed with a slab: an incised cross and two lines of a name.
        polygon(c, inner.map(([x, y]) => [x + (x < 32 ? 2 : -2), Math.max(y + 2, 30)]), gradient(c, 0, 28, 0, 70, [[0, lit(4)], [1, lit(-12)]], lit(-4)));
        c.strokeStyle = rgba(p.mortar, -10, 0.85);
        c.beginPath();
        c.moveTo(32, 36);
        c.lineTo(32, 52);
        c.moveTo(26, 41);
        c.lineTo(38, 41);
        c.moveTo(23, 58);
        c.lineTo(41, 58);
        c.moveTo(25, 63);
        c.lineTo(39, 63);
        c.stroke();
      } else if (v === 2) {
        skull(c, 25, 62, 0.85);
        skull(c, 38, 62, 0.85, -0.5);
        skull(c, 31.5, 53, 0.85, 0.3);
      } else {
        // A burnt-down candle in a pool of old wax.
        c.fillStyle = '#a69776';
        c.fillRect(27, 58, 4, 10);
        c.fillRect(34, 61, 3, 7);
        c.fillStyle = '#958468';
        c.beginPath();
        c.ellipse(31, 68.5, 9, 2, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(255,196,110,0.25)';
        c.beginPath();
        c.ellipse(31, 54, 11, 12, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#ffd27a';
        c.beginPath();
        c.ellipse(29, 55, 1.4, 3, 0, 0, Math.PI * 2);
        c.ellipse(35.5, 58, 1.2, 2.6, 0, 0, Math.PI * 2);
        c.fill();
      }
    } else if (name === 'loculi') {
      for (const [y0, y1] of [[22, 40], [50, 68]]) {
        for (const [x0, x1] of [[6, 29], [35, 58]]) {
          polygon(c, [[x0 - 2, y0 - 2], [x1 + 2, y0 - 2], [x1 + 2, y1 + 2], [x0 - 2, y1 + 2]], lit(10));
          recess(c, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0.94);
          M.line(c, [[x0, y1], [x0 + 4, y1 - 4], [x1 - 3, y1 - 4], [x1, y1]], lit(-17), 1.25);
          M.line(c, [[x0, y0 + 1], [x1, y0 + 1]], '#0a0705a6', 1.5);
          const k = Math.floor(noise(x0, y0, v) * 4);
          if (k === 0) skull(c, (x0 + x1) / 2, y1 - 6, 0.8);
          else if (k === 1)
            for (let i = 0; i < 4; i++) {
              // Long bones laid end-on: pale knuckles in the dark.
              c.fillStyle = bone;
              c.beginPath();
              c.arc(x0 + 5 + i * 4.5, y1 - 3 - (i % 2) * 3, 1.8, 0, Math.PI * 2);
              c.fill();
            }
          else if (k === 2) {
            polygon(c, [[x0 + 1, y0 + 1], [x1 - 1, y0 + 1], [x1 - 1, y1 - 1], [x0 + 1, y1 - 1]], lit(-6));
            c.strokeStyle = rgba(p.mortar, -10, 0.8);
            c.beginPath();
            c.moveTo(x0 + 4, y0 + 7);
            c.lineTo(x1 - 4, y0 + 7);
            c.moveTo(x0 + 6, y0 + 11);
            c.lineTo(x1 - 6, y0 + 11);
            c.moveTo(x0 + 9, y1 - 1);
            c.lineTo(x0 + 14, y0 + 2);
            c.stroke();
          } else {
            longBone(c, x0 + 3, y1 - 3, x1 - 3, y1 - 4, 1.3);
            skull(c, x0 + 8, y1 - 7, 0.7, 0.5);
          }
          c.fillStyle = lit(18);
          c.fillRect(x0 - 2, y1 + 1, x1 - x0 + 4, 1.5);
        }
      }
    } else if (name === 'skullwall') {
      recess(c, [[4, 14], [60, 14], [60, 78], [4, 78]], 0.9);
      polygon(c, [[4, 14], [10, 19], [10, 73], [4, 78]], lit(-22));
      polygon(c, [[60, 14], [60, 78], [54, 73], [54, 19]], lit(-34));
      for (let row = 0; row < 7; row++) {
        const y = 22 + row * 8.6;
        M.line(c, [[7, y + 4.5], [57, y + 4.5]], lit(-23), 1.7);
        if (row % 2) {
          for (let x = 7; x < 60; x += 4) {
            c.fillStyle = noise(x, row, v) > 0.15 ? bone : boneDark;
            c.beginPath();
            c.arc(x, y, 1.9, 0, Math.PI * 2);
            c.fill();
          }
        } else for (let x = 10; x < 58; x += 10.5) skull(c, x + (row % 4 ? 2 : 0), y, 0.78, (noise(x, row, v) - 0.5) * 1.2);
      }
      polygon(c, [[2, 78], [62, 78], [62, 82], [2, 82]], lit(22));
      polygon(c, [[2, 11], [62, 11], [62, 14], [2, 14]], lit(18));
    } else if (name === 'arch') {
      const pointed = fam !== 'cistern',
        outer = arch(c, 8, 56, 40, 10, pointed),
        inner = arch(c, 13, 51, 40, 16, pointed);
      polygon(c, outer, lit(10));
      recess(c, inner, fam === 'cistern' ? 0.75 : 0.55);
      if (fam === 'monastery' || fam === 'sanctum') {
        // Tracery: two lancets and a roundel, or the ghost of a painted saint.
        if (v % 2 === 0) {
          c.strokeStyle = lit(6);
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(32, 84);
          c.lineTo(32, 38);
          c.stroke();
          c.beginPath();
          c.arc(32, 30, 6, 0, Math.PI * 2);
          c.stroke();
          polygon(c, arch(c, 16, 30, 46, 34, true).map(([x, y]) => [x, y]), null, lit(0));
          polygon(c, arch(c, 34, 48, 46, 34, true).map(([x, y]) => [x, y]), null, lit(0));
          c.lineWidth = 1;
        } else {
          c.fillStyle = 'rgba(196,150,74,0.28)';
          c.beginPath();
          c.arc(32, 34, 7, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = fam === 'sanctum' ? 'rgba(120,36,30,0.3)' : 'rgba(58,72,104,0.32)';
          polygon(c, [[25, 42], [39, 42], [42, 76], [22, 76]], c.fillStyle);
          c.fillStyle = 'rgba(214,190,150,0.25)';
          c.fillRect(29.5, 34, 5, 7);
        }
      } else if (fam === 'cistern') {
        c.fillStyle = 'rgba(40,70,52,0.4)';
        c.fillRect(13, 60, 38, 24);
      }
    } else if (name === 'relief') {
      polygon(c, [[16, 22], [48, 22], [48, 64], [16, 64]], lit(16));
      polygon(c, [[19, 25], [45, 25], [45, 61], [19, 61]], lit(-6));
      const carve = (draw) => {
        c.save();
        c.translate(1, 1);
        c.strokeStyle = rgba(p.stone, 26, 0.7);
        c.fillStyle = rgba(p.stone, 26, 0.7);
        draw();
        c.restore();
        c.strokeStyle = rgba(p.mortar, -8, 0.9);
        c.fillStyle = rgba(p.mortar, -8, 0.9);
        draw();
      };
      c.lineWidth = 2;
      if (fam === 'fort')
        carve(() => {
          c.beginPath();
          c.moveTo(24, 30);
          c.lineTo(40, 30);
          c.lineTo(40, 44);
          c.quadraticCurveTo(40, 54, 32, 57);
          c.quadraticCurveTo(24, 54, 24, 44);
          c.closePath();
          c.stroke();
          c.beginPath();
          c.moveTo(32, 32);
          c.lineTo(32, 54);
          c.stroke();
        });
      else if (fam === 'monastery')
        carve(() => {
          c.beginPath();
          c.moveTo(32, 29);
          c.lineTo(32, 58);
          c.moveTo(24, 38);
          c.lineTo(40, 38);
          c.stroke();
          c.beginPath();
          c.arc(32, 38, 6, 0, Math.PI * 2);
          c.stroke();
        });
      else if (fam === 'sanctum')
        carve(() => {
          c.beginPath();
          c.moveTo(25, 52);
          c.quadraticCurveTo(25, 31, 32, 30);
          c.quadraticCurveTo(39, 31, 39, 52);
          c.closePath();
          c.stroke();
          c.beginPath();
          c.arc(32, 55, 2.5, 0, Math.PI * 2);
          c.fill();
        });
      else {
        // Memento mori: a skull over crossed bones.
        longBone(c, 23, 57, 41, 48, 1.8);
        longBone(c, 23, 48, 41, 57, 1.8);
        skull(c, 32, 38, 1.3);
        c.fillStyle = rgba(p.stone, -10, 0.45);
        c.fillRect(19, 25, 26, 36);
      }
      c.lineWidth = 1;
    } else if (name === 'banner') {
      const cloth = fam === 'fort' ? [92, 34, 30] : [42, 54, 86],
        trim = fam === 'fort' ? [178, 150, 92] : [186, 156, 88];
      c.fillStyle = '#2b241c';
      c.fillRect(14, 14, 36, 3);
      const pts = [[18, 17], [46, 17], [46, 62], [43, 66], [39, 61], [35, 68], [31, 62], [26, 67], [22, 61], [18, 65]];
      polygon(c, pts, gradient(c, 18, 0, 46, 0, [[0, rgba(cloth, 14)], [0.5, rgba(cloth, 0)], [1, rgba(cloth, -22)]], rgba(cloth)));
      c.strokeStyle = rgba(trim, 0, 0.8);
      c.beginPath();
      c.moveTo(20, 20);
      c.lineTo(44, 20);
      c.stroke();
      c.strokeStyle = rgba(trim, 0, 0.75);
      c.lineWidth = 2;
      c.beginPath();
      if (fam === 'fort') {
        c.moveTo(32, 27);
        c.lineTo(32, 52);
        c.moveTo(24, 36);
        c.lineTo(40, 36);
      } else {
        c.arc(32, 38, 7, 0, Math.PI * 2);
      }
      c.stroke();
      c.lineWidth = 1;
      c.strokeStyle = rgba(cloth, -30, 0.6);
      for (const x of [25, 33, 40]) {
        c.beginPath();
        c.moveTo(x, 18);
        c.lineTo(x + 1, 60);
        c.stroke();
      }
    } else if (name === 'slit') {
      polygon(c, [[24, 22], [40, 22], [36, 30], [36, 62], [40, 70], [24, 70], [28, 62], [28, 30]], lit(14));
      recess(c, [[30, 26], [34, 26], [34, 66], [30, 66]], 1);
      c.fillStyle = lit(28);
      c.fillRect(23, 70, 18, 2);
    } else if (name === 'pipe') {
      c.fillStyle = gradient(c, 0, 44, 0, 84, [[0, 'rgba(70,64,40,0.55)'], [1, 'rgba(40,56,40,0.35)']], 'rgba(60,60,40,0.4)');
      c.fillRect(26, 44, 12, 40);
      c.fillStyle = '#3d3a33';
      c.beginPath();
      c.ellipse(32, 38, 9, 8, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0d0c0a';
      c.beginPath();
      c.ellipse(32, 38.5, 6, 5.5, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#6a5f4b';
      c.beginPath();
      c.ellipse(32, 38, 9, 8, 0, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
      c.fillStyle = 'rgba(150,190,180,0.5)';
      c.fillRect(31, 44, 1.5, 34);
    } else if (name === 'chains') {
      c.strokeStyle = '#2a2724';
      c.lineWidth = 2;
      for (const x of [24, 40]) {
        c.beginPath();
        c.arc(x, 24, 3, 0, Math.PI * 2);
        c.stroke();
        for (let y = 28; y < 56 + (x % 3) * 4; y += 4) {
          c.beginPath();
          c.ellipse(x + Math.sin(y) * 0.6, y, 1.4, 2.2, 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.beginPath();
        c.arc(x, 60 + (x % 3) * 4, 4, 0, Math.PI);
        c.stroke();
      }
      c.lineWidth = 1;
      c.strokeStyle = '#7b7367';
      c.beginPath();
      c.arc(24, 24, 3, Math.PI, Math.PI * 1.5);
      c.stroke();
    } else if (name === 'crack') {
      c.strokeStyle = rgba(p.mortar, -14, 0.95);
      c.lineWidth = 2;
      c.beginPath();
      let x = 22 + v * 6,
        y = 6;
      c.moveTo(x, y);
      while (y < 80) {
        x += (noise(y, v, 7) - 0.5) * 12;
        y += 6 + noise(v, y, 9) * 6;
        c.lineTo(x, y);
      }
      c.stroke();
      c.lineWidth = 1;
      c.strokeStyle = rgba(p.stone, 24, 0.4);
      c.stroke();
      polygon(c, [[x - 6, 84], [x + 7, 84], [x + 3, 79], [x - 3, 80]], rgba(p.stone, -4));
    } else if (name === 'sconce') {
      M.iron(c, [[25, 45], [32, 42], [38, 46], [38, 64], [32, 70], [25, 65]]);
      M.rivet(c, 31.5, 65);
      M.line(c, [[32, 59], [42, 57], [45, 52], [42, 49], [39, 53]], '#292724', 2.4);
      M.lantern(c, 34, 44, 1.18);
    }
    return canvas;
  }
  function capTexture(kind, variant) {
    const canvas = document.createElement('canvas');
    canvas.width = 68;
    canvas.height = 36;
    const c = canvas.getContext('2d'),
      p = palettes[kind];
    c.translate(34, 18);
    const outline = [[0, -16.2], [32.3, 0], [0, 16.2], [-32.3, 0]];
    M.stone(c, outline, 472 + variant, [rgba(p.cap, 18), rgba(p.cap, 5), rgba(p.cap, -12)]);
    M.path(c, outline);
    c.save();
    c.clip();
    for (let i = 0; i < 160; i++) {
      const x = noise(i, variant, 32) * 66 - 33,
        y = noise(variant, i, 41) * 34 - 17;
      c.fillStyle = i % 3 ? '#080b071e' : '#b6ab8c19';
      c.fillRect(x, y, 1 + (i % 4 === 0), 1);
    }
    const offset = (variant - 1.5) * 5.2;
    M.line(c, [[-19 + offset, -6], [-8 + offset, -1.5], [-2 + offset, -1],
      [10 + offset, 6]], rgba(p.mortar, 1, 0.82), 1.25);
    M.line(c, [[-19 + offset, -5], [-8 + offset, -0.5], [-2 + offset, 0],
      [10 + offset, 7]], rgba(p.cap, 26, 0.65), 0.65);
    const rand = M.rng(76 + variant);
    for (let i = 0; i < 13; i++) {
      const px = (rand() - 0.5) * 39, py = 2 + rand() * 9;
      M.oval(c, px, py, rand() * 2.8 + 0.5, 0.5 + rand() * 0.8, i % 2 ? rgba(p.moss, 16, 0.66) : '#91927b5e');
    }
    c.restore();
    return canvas;
  }
  function drawFace(r, e, geo, side) {
    const c = r.ctx,
      tex = cached(r, 'face:' + geo.kind, () => faceTexture(geo.kind)),
      h = geo.height;
    const coordinate = side === 'east' ? geo.y : geo.x,
      sx = (((coordinate * 64) % 512) + 512) % 512;
    c.save();
    if (side === 'east') c.transform(-0.5, 0.25, 0, 1, 32, -h);
    else c.transform(0.5, 0.25, 0, 1, -32, -h);
    c.drawImage(tex, sx, 96 - h, 64, h, 0, 0, 64, h);
    const feature = wallFeature(r.g.map, geo.x, geo.y, side);
    if (feature) {
      const variant = Math.floor(noise(geo.x, geo.y, 229) * 4),
        art = cached(r, 'feature:' + geo.kind + ':' + feature + ':' + variant, () => featureTexture(geo.kind, feature, variant));
      c.drawImage(art, 0, 96 - h, 64, h, 0, 0, 64, h);
    }
    if (side === 'east') {
      c.fillStyle = '#080e121f';
      c.fillRect(0, 0, 64, h);
    }
    c.restore();
  }
  function rockWall(r, e, geo) {
    const c = r.ctx,
      p = palettes.forest,
      seed = noise(geo.x, geo.y),
      h = geo.height;
    if (rocksReady) {
      const spec = rockSpriteSpec(geo.x, geo.y);
      c.save();
      c.globalAlpha = 1 - geo.reveal * 0.48;
      c.fillStyle = '#07100635';
      c.beginPath();
      c.ellipse(0, 7, spec.width * 0.37, 5.5, 0, 0, Math.PI * 2);
      c.fill();
      if (spec.flip) c.scale(-1, 1);
      c.drawImage(
        rockImage,
        spec.sx,
        spec.sy,
        spec.sw,
        spec.sh,
        -spec.width / 2,
        spec.bottom - spec.height,
        spec.width,
        spec.height
      );
      c.restore();
      return;
    }
    c.save();
    c.globalAlpha = 1 - geo.reveal * 0.35;
    const v = Math.floor(seed * 11);
    M.paint(c, 'forest-rock:' + geo.height + ':' + v, 80, 110, 40, 90, k => {
      const t = (v - 5) * 0.9;
      M.shadow(k, 1, 6, 34, 10);
      M.stone(k, [[-32, 0], [-25, -h * 0.56], [-9, -h - 8], [13, -h - 5], [26, -h * 0.58], [31, 0], [0, 14]],
        31 + v, [rgba(p.cap, t + 27), rgba(p.stone, t + 6), rgba(p.stone, t - 19)]);
      M.line(k, [[-9, -h - 6], [-3, -h * 0.55], [-7, -h * 0.37], [-3, -2]], rgba(p.mortar, -5, 0.8), 1.3);
      for (let i = 0; i < 13; i++) {
        const x = noise(v, i, 3) * 43 - 21;
        M.oval(k, x, -2 - noise(i, v) * h * 0.48, 1.3 + noise(i, 2) * 3, 0.8 + noise(i, 5),
          i % 2 ? rgba(p.moss, 11, 0.7) : '#929b796f');
      }
    });
    c.restore();
  }
  R.wall = function (e) {
    if (this.g.area === 'village') return;
    const m = this.g.map;
    if (m._abRootSet?.has(Math.floor(e.x) + ',' + Math.floor(e.y))) {
      const c = this.ctx;
      c.save();
      c.strokeStyle = '#344c2f';
      c.lineWidth = 8;
      c.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const x = i * 7;
        c.beginPath();
        c.moveTo(x - 9, 4);
        c.bezierCurveTo(x + 12, -8, x - 10, -24, x + 6, -38);
        c.stroke();
      }
      c.strokeStyle = '#819568';
      c.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        const x = i * 7;
        c.beginPath();
        c.moveTo(x - 9, 4);
        c.bezierCurveTo(x + 12, -8, x - 10, -24, x + 6, -38);
        c.stroke();
      }
      c.restore();
      return;
    }
    const geo = geometry(m, e.x, e.y, this.g.player);
    if (m.grid[geo.y]?.[geo.x] !== 1) return;
    if (geo.kind === 'forest') {
      rockWall(this, e, geo);
      return;
    }
    const c = this.ctx;
    c.save();
    c.globalAlpha = 1 - geo.reveal * 0.43;
    if (geo.east) drawFace(this, e, geo, 'east');
    if (geo.south) drawFace(this, e, geo, 'south');
    const variant = (geo.x * 3 + geo.y * 7) & 3,
      cap = cached(this, 'cap:' + geo.kind + ':' + variant, () => capTexture(geo.kind, variant));
    c.drawImage(cap, -34, -geo.height - 18);
    // Only a true floor boundary receives an edge. Neighbouring wall tops join.
    c.strokeStyle = rgba(palettes[geo.kind].stone, 26, 0.5);
    c.lineWidth = 0.7;
    c.beginPath();
    if (geo.south) {
      c.moveTo(-32, -geo.height);
      c.lineTo(0, 16 - geo.height);
    }
    if (geo.east) {
      c.moveTo(0, 16 - geo.height);
      c.lineTo(32, -geo.height);
    }
    c.stroke();
    c.restore();
  };
  const oldFloor = R.drawFloor;
  R.drawFloor = function () {
    oldFloor.call(this);
    prepareCache(this);
    if (this.g.area === 'village' || this.g.map.theme === 'forest') return;
    const c = this.ctx, m = this.g.map, b = this.bounds(2), edges = [];
    for (let y = b.y0; y < b.y1; y++)
      for (let x = b.x0; x < b.x1; x++) {
        if (m.grid[y]?.[x] !== 1 || m.dungeonArt?.cells?.has(y * m.w + x)) continue;
        if (floor(m, x + 1, y)) edges.push([x + 1, y, x + 1, y + 1, 1, 0]);
        if (floor(m, x, y + 1)) edges.push([x + 1, y + 1, x, y + 1, 0, 1]);
        if (floor(m, x - 1, y)) edges.push([x, y + 1, x, y, -1, 0]);
        if (floor(m, x, y - 1)) edges.push([x, y, x + 1, y, 0, -1]);
      }
    c.save();
    for (const [x0, y0, x1, y1, dx, dy] of edges) {
      const a = this.screen(x0, y0), b = this.screen(x1, y1);
      for (const [width, color] of [
        [0.38, 'rgba(7,8,6,0.12)'],
        [0.19, 'rgba(7,8,6,0.2)'],
        [0.075, 'rgba(7,8,6,0.32)']
      ]) {
        const sx = (dx - dy) * width * 32, sy = (dx + dy) * width * 16;
        polygon(c, [[a.x, a.y], [b.x, b.y], [b.x + sx, b.y + sy], [a.x + sx, a.y + sy]], color);
      }
    }
    c.restore();
  };
  const oldDispose = R.disposeTerrain;
  R.disposeTerrain = function () {
    if (this.environmentCache)
      for (const c of this.environmentCache.values()) {
        c.width = 1;
        c.height = 1;
      }
    this.environmentCache = null;
    this.environmentArea = null;
    oldDispose?.call(this);
  };
})();
