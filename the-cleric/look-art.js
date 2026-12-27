'use strict';
// v0.24 "Lantern and Lament": the cleric's look painted onto the cloth only.
//
// v0.23 tinted the whole figure with a CSS filter, skin and boots included. Here
// each sprite sheet the cleric is drawn from gets a cloth mask, built once from
// the sheet's own pixels (colour classes) plus fixed boxes that protect faces and
// hands:
//   - `dye`  0..1 how much the vestment dye applies (the red tabard and skirt of
//            the paper-doll figure, the cream robe and its red trim in the world;
//            the figure's hood lightly),
//   - `wear` 0..1 how much weathering applies (all clothing; boots take mud),
// with, per masked pixel, its nearness to the garment's hem and to the ground,
// two deterministic noise fields, patch membership and a fray flag. A look is
// then painted over the masked pixels only, so skin, hair, metal, leather and
// the mace keep their own colours. Results are cached per look.
//
// A second, separate mask holds the skin (faces, necks, hands): *Shade* is the
// skin tone, from deep brown to fair, painted there only; dye and weathering
// never touch it, and shade never touches the cloth.
//
// The rules are plain functions over RGBA arrays (Node-safe; tests-look-art.js
// runs them on the real PNGs). The browser layer below makes canvases and object
// URLs; nothing touches the document while loading.
(() => {
  const C = Cleric;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mixv = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  // ---------------------------------------------------------------- noise
  /** A deterministic hash of integer coordinates and a seed, in 0..1. */
  function hash(x, y, s) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2246822519)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, y, s) {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      fx = x - xi,
      fy = y - yi,
      u = fx * fx * (3 - 2 * fx),
      v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, s),
      b = hash(xi + 1, yi, s),
      c = hash(xi, yi + 1, s),
      d = hash(xi + 1, yi + 1, s);
    return mixv(mixv(a, b, u), mixv(c, d, u), v);
  }
  /** Three octaves of value noise, 0..1. */
  function fbm(x, y, s) {
    return 0.5 * vnoise(x, y, s) + 0.3 * vnoise(x * 2.03, y * 2.03, s + 17) + 0.2 * vnoise(x * 4.1, y * 4.1, s + 31);
  }

  // ---------------------------------------------------------------- colour
  function hsv(r, g, b) {
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b),
      d = mx - mn;
    let h = 0;
    if (d) {
      if (mx === r) h = ((g - b) / d) % 6;
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return [h, mx ? d / mx : 0, mx / 255];
  }
  function rgb2hsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const mx = Math.max(r, g, b),
      mn = Math.min(r, g, b),
      l = (mx + mn) / 2,
      d = mx - mn;
    if (!d) return [0, 0, l];
    const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    let h;
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (mx === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    const k = n => (n + h / 30) % 12,
      a = s * Math.min(l, 1 - l),
      f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  /** Skin by colour: warm, fairly saturated, not too dark. Used inside head and hand zones. */
  C.isSkinColour = (r, g, b) => {
    const [h, s, v] = hsv(r, g, b);
    return h >= 4 && h <= 38 && s >= 0.3 && s <= 0.72 && v >= 0.22;
  };

  // ---------------------------------------------------------------- skin tone
  // v0.24 shade pass: *Shade* is the skin tone. -1 deep brown .. 0 as drawn .. +1
  // fair. The anchors are lit skin colours; 0 is the art's own lit skin (measured
  // on the figure's face). Each skin pixel is scaled by the anchor's ratio to the
  // drawn tone per channel, so its shading, lips and freckles keep their place;
  // lightening rolls off softly at the top so highlights never clip flat.
  const SKIN_RAMP = [
    [-1, [92, 60, 42]],
    [-0.66, [124, 84, 58]],
    [-0.33, [163, 117, 85]],
    [0, [205, 158, 123]],
    [0.5, [232, 194, 168]],
    [1, [250, 222, 198]]
  ];
  /** The lit skin colour at a shade (-1..1). */
  function skinTone(shade) {
    const v = clamp(shade || 0, -1, 1);
    for (let i = 1; i < SKIN_RAMP.length; i++) {
      const [a, ca] = SKIN_RAMP[i - 1],
        [b, cb] = SKIN_RAMP[i];
      if (v <= b) {
        const t = (v - a) / (b - a);
        return ca.map((c, k) => mixv(c, cb[k], t));
      }
    }
    return SKIN_RAMP.at(-1)[1].slice();
  }
  const soft = x => (x < 214 ? x : 255 - (41 * 41) / (x - 214 + 41));
  /** One skin channel value under a tone ratio. */
  const toneChannel = (v, ratio) => (ratio <= 1 ? v * ratio : soft(v * ratio));
  /**
   * How much of a pixel is skin, 0..1: warm hue, moderate saturation, feathered so
   * the edge into hair, eyes and cloth is soft; dark pixels (hair, brows, the
   * outline) count less, so they keep their own darkness.
   */
  function skinWeight(r, g, b) {
    const [h, s, v] = hsv(r, g, b),
      wh = smooth(0, 7, h) * (1 - smooth(36, 46, h)),
      ws = smooth(0.25, 0.33, s) * (1 - smooth(0.72, 0.82, s)),
      wl = smooth(0.1, 0.34, lum(r, g, b));
    return wh * ws * wl * (v > 0.1 ? 1 : 0);
  }

  // ---------------------------------------------------------------- the sheets
  // Boxes are in each PNG's own pixels. `skin` boxes (faces, necks, hands) are
  // never painted. Figure: three columns (no armour, cloth, metal) of 512 px.
  const FIGURE = {
    id: 'figure',
    file: 'assets/equipment-figure-v08.png',
    width: 1536,
    height: 1024,
    cells: [
      { x: 0, y: 0, w: 512, h: 1024 },
      { x: 512, y: 0, w: 512, h: 1024 },
      { x: 1024, y: 0, w: 512, h: 1024 }
    ],
    skin: [
      [205, 20, 130, 175],
      [225, 165, 95, 70],
      [70, 465, 80, 135],
      [380, 465, 80, 135],
      [722, 70, 118, 150],
      [575, 495, 66, 105],
      [900, 495, 66, 105],
      [1232, 70, 100, 110]
    ],
    // The tabard (cloth column) and the skirt under the plate (metal column).
    tabard: [
      [627, 273, 284, 445],
      [1133, 427, 280, 280]
    ],
    hood: [[612, 30, 315, 280]],
    // Weathering reaches all clothing in the first two columns; in the metal
    // column only the skirt and the boots (plate is not cloth).
    wear: [
      [0, 0, 512, 1024],
      [512, 0, 512, 1024],
      [1133, 427, 280, 280],
      [1100, 930, 340, 94]
    ],
    hemBand: 0.2,
    groundBand: 0.3
  };
  C.LOOK_SHEETS = { figure: FIGURE };
  /** The world sheets, from the measured frames in actor-anchors.js (browser and tests). */
  C.lookSheet = function (id) {
    if (C.LOOK_SHEETS[id]) return C.LOOK_SHEETS[id];
    const a = C.ART_LAYOUTS?.[id];
    if (!a || !/^hero_/.test(id) || !a.measured) return null;
    const cells = a.measured.map(r => ({ x: r.x, y: r.y, w: r.w, h: r.h }));
    return (C.LOOK_SHEETS[id] = {
      id,
      file: 'assets/' + a.file,
      width: a.width,
      height: a.height,
      cells,
      skin: [],
      world: true,
      // v0.24 fix pass: the dye stops at the shoulders (see regionise).
      hoodBand: 0.3,
      minRegion: 60,
      bigRegion: 800,
      hemBand: 0.24,
      groundBand: 0.28
    });
  };
  const inBox = (list, x, y) => {
    for (const [bx, by, bw, bh] of list || []) if (x >= bx && x < bx + bw && y >= by && y < by + bh) return true;
    return false;
  };

  /**
   * Classifies one pixel of a sheet. Returns { dye, wear } weights before
   * smoothing; `null` for transparent pixels. `zone` gives the sheet's boxes.
   */
  function classify(sheet, x, y, r, g, b, a, headZone) {
    if (a < 40) return null;
    if (inBox(sheet.skin, x, y)) return { dye: 0, wear: 0, guard: true };
    const [h, s, v] = hsv(r, g, b);
    if (!sheet.world) {
      const red = (h < 14 || h > 338) && s > 0.28 && v > 0.12;
      let dye = 0;
      if (inBox(sheet.tabard, x, y) && red) dye = 1;
      // v0.24 fix pass: the hood keeps its linen here too, as on the world sprite
      // (it was dyed at 0.22); dye is the tabard's alone.
      return { dye, wear: inBox(sheet.wear, x, y) ? 1 : 0 };
    }
    // World sheets: cream robe and red trim are cloth; gold, leather, dark metal are not.
    const gold = h >= 36 && h < 62 && s > 0.42,
      leather = h >= 10 && h < 42 && s > 0.4 && v < 0.62,
      dark = v < 0.24,
      cream = s >= 0.06 && s <= 0.4 && v > 0.45 && ((h >= 8 && h <= 58) || h >= 320),
      red = (h < 18 || h > 330) && s > 0.42 && v > 0.42 && !headZone;
    if (headZone && C.isSkinColour(r, g, b) && !cream) return { dye: 0, wear: 0, guard: true };
    if (gold) return { dye: 0, wear: 0, gold: true };
    // Near-grey highlights (the mace, the boots' shine) count only inside the robe.
    if (cream && s < 0.14 && !red) return { dye: 0, wear: 0, near: true };
    if (cream || red) return { dye: 1, wear: 1 };
    return { dye: 0, wear: 0, near: !leather && !dark, other: leather || dark };
  }

  /**
   * v0.24 fix pass (world sheets): the dye belongs to the robe only.
   * - Per cell, cloth pixels are grouped into regions (cloth within ~4 px links,
   *   so the robe's print and folds do not break it apart).
   * - Large regions (`bigRegion` solid pixels) are garment: hood, sleeves, body,
   *   skirt. A small region is kept only inside the garment's span on its row: a
   *   robe piece cut off by the belt is, the mace head hanging beside the hem (its
   *   warm metal reads as cream) or a light on a boot is not. Dropped pixels lose
   *   dye and wear alike.
   * - The hood (the largest region starting near the top, down `hoodBand` of the
   *   garment's height) keeps its undyed linen: it may still weather, but the dye
   *   stops at the shoulders, as the paper doll's dye stays on the tabard.
   * Weights are changed in place.
   */
  const LINK = 0.02,
    NEAR = [];
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if ((dx || dy) && dx * dx + dy * dy <= 18) NEAR.push([dx, dy]);
  function regionise(sheet, cellOf, dyeW, wearW, width, height) {
    const label = new Int32Array(width * height).fill(-1),
      stack = [];
    sheet.cells.forEach((cell, k) => {
      const x0 = Math.max(0, cell.x),
        x1 = Math.min(width, cell.x + cell.w),
        y0 = Math.max(0, cell.y),
        y1 = Math.min(height, cell.y + cell.h),
        comps = [];
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const s = y * width + x;
          if (label[s] >= 0 || dyeW[s] < LINK || cellOf[s] !== k) continue;
          const id = comps.length,
            members = [];
          label[s] = id;
          stack.push(s);
          while (stack.length) {
            const p = stack.pop(),
              px = p % width,
              py = (p / width) | 0;
            members.push(p);
            for (const [dx, dy] of NEAR) {
              const nx = px + dx,
                ny = py + dy;
              if (nx < x0 || nx >= x1 || ny < y0 || ny >= y1) continue;
              const q = ny * width + nx;
              if (label[q] >= 0 || dyeW[q] < LINK) continue;
              label[q] = id;
              stack.push(q);
            }
          }
          comps.push(members);
        }
      // A garment region has solid cloth in it; the mace head's and the boots'
      // lights are faint weights borrowed from the robe beside them.
      const kept = new Uint8Array(comps.length),
        info = comps.map(c => {
          let solid = 0,
            top = y1,
            sx = 0,
            sy = 0;
          for (const p of c) {
            const y = (p / width) | 0;
            if (dyeW[p] >= 0.9) solid++;
            top = Math.min(top, y);
            sx += p % width;
            sy += y;
          }
          return { solid, top, size: c.length, cx: sx / c.length - x0, cy: sy / c.length - y0 };
        });
      // Large regions are garment (hood, sleeves, body, skirt). A small one is kept
      // only inside the garment's span on its own row: robe pieces cut off by a
      // belt or a fold are, the mace head hanging beside the hem is not.
      const span = new Int32Array((y1 - y0) * 2).fill(-1);
      comps.forEach((c, id) => {
        if (info[id].solid < sheet.bigRegion) return;
        kept[id] = 1;
        for (const p of c) {
          const x = p % width,
            r = ((p / width) | 0) - y0;
          if (span[2 * r] < 0 || x < span[2 * r]) span[2 * r] = x;
          if (x > span[2 * r + 1]) span[2 * r + 1] = x;
        }
      });
      info.forEach((c, id) => {
        if (kept[id] || c.solid < sheet.minRegion) return;
        const r = Math.round(c.cy),
          x = c.cx + x0;
        kept[id] = span[2 * r] >= 0 && x >= span[2 * r] - 3 && x <= span[2 * r + 1] + 3 ? 1 : 0;
      });
      // Faint cloth (smoothed edges, weights under 0.5) follows the region it touches.
      let bottom = -1;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const p = y * width + x;
          if (cellOf[p] !== k || (dyeW[p] <= 0 && wearW[p] <= 0)) continue;
          let ok = false;
          if (label[p] >= 0) ok = kept[label[p]] === 1;
          else
            for (let dy = -2; dy <= 2 && !ok; dy++)
              for (let dx = -2; dx <= 2 && !ok; dx++) {
                const nx = x + dx,
                  ny = y + dy;
                if (nx < x0 || nx >= x1 || ny < y0 || ny >= y1) continue;
                const l = label[ny * width + nx];
                if (l >= 0 && kept[l]) ok = true;
              }
          if (!ok) {
            dyeW[p] = 0;
            wearW[p] = 0;
          } else if (dyeW[p] >= 0.5) bottom = Math.max(bottom, y);
        }
      if (bottom < 0) return;
      // The hood: the largest kept region that starts in the top of the cell (the
      // mace, raised above the head, is not it). The dye stops a share of the
      // garment's height below the hood's crown, so a crouched lunge and an upright
      // stance both stop it at the shoulders.
      let hood = null;
      info.forEach((c, id) => {
        if (kept[id] && c.top < y0 + (y1 - y0) * 0.35 && (!hood || c.size > hood.size)) hood = c;
      });
      const top = hood ? hood.top : y0,
        cut = top + (bottom - top) * sheet.hoodBand;
      for (let y = y0; y < Math.min(y1, Math.ceil(cut)); y++)
        for (let x = x0; x < x1; x++) {
          const p = y * width + x;
          if (cellOf[p] === k) dyeW[p] = 0;
        }
    });
  }

  /**
   * Builds the mask of a sheet from its RGBA pixels: a packed list of the
   * pixels a look may touch and their precomputed weights and fields.
   */
  function buildMask(sheet, data, width, height) {
    const N = width * height,
      dyeW = new Float32Array(N),
      wearW = new Float32Array(N),
      flag = new Uint8Array(N); // 1 guard (skin), 2 gold, 3 'other', 4 'near'
    const cellOf = new Int16Array(N).fill(-1);
    sheet.cells.forEach((c, k) => {
      for (let y = Math.max(0, c.y); y < Math.min(height, c.y + c.h); y++)
        for (let x = Math.max(0, c.x); x < Math.min(width, c.x + c.w); x++) cellOf[y * width + x] = k;
    });
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const p = y * width + x,
          i = p * 4,
          k = cellOf[p];
        if (k < 0 || data[i + 3] < 40) continue;
        const cell = sheet.cells[k],
          headZone = sheet.world && y < cell.y + cell.h * 0.24,
          c = classify(sheet, x, y, data[i], data[i + 1], data[i + 2], data[i + 3], headZone);
        if (!c) continue;
        dyeW[p] = c.dye;
        wearW[p] = c.wear;
        flag[p] = c.guard ? 1 : c.gold ? 2 : c.other ? 3 : c.near ? 4 : 0;
      }
    // World: close the shading holes in the robe from the cloth around them.
    if (sheet.world) {
      const R = 4,
        W1 = width + 1,
        I = new Uint32Array(W1 * (height + 1));
      for (let y = 0; y < height; y++) {
        let row = 0;
        for (let x = 0; x < width; x++) {
          row += dyeW[y * width + x] >= 1 ? 1 : 0;
          I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + row;
        }
      }
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const p = y * width + x;
          if (dyeW[p] < 1 && !(flag[p] === 3 || flag[p] === 4)) continue;
          const x0 = Math.max(0, x - R),
            x1 = Math.min(width, x + R + 1),
            y0 = Math.max(0, y - R),
            y1 = Math.min(height, y + R + 1),
            d = (I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0]) / ((x1 - x0) * (y1 - y0));
          // Cloth needs cloth around it (a lone light speck on the mace is not
          // robe); shadowed robe pixels join when the robe surrounds them.
          const w = dyeW[p] >= 1 ? smooth(0.12, 0.3, d) : flag[p] === 3 ? smooth(0.55, 0.8, d) : smooth(0.35, 0.65, d);
          dyeW[p] = w;
          wearW[p] = w;
        }
    }
    // v0.24 fix pass: what the cloth classes said, before the regions below.
    const clothW = sheet.world ? dyeW.slice() : dyeW;
    if (sheet.world) regionise(sheet, cellOf, dyeW, wearW, width, height);
    // Hems: per cell and column, the lowest pixel of the garment (the dyeable
    // cloth, else any worn cloth); the ground is the cell's lowest opaque row.
    const hemY = new Int32Array(width * sheet.cells.length).fill(-1),
      groundY = new Int32Array(sheet.cells.length).fill(-1);
    for (let p = 0; p < N; p++) {
      const k = cellOf[p];
      if (k < 0) continue;
      const x = p % width,
        y = (p / width) | 0;
      if (data[p * 4 + 3] >= 40 && y > groundY[k]) groundY[k] = y;
      const garment = sheet.world ? dyeW[p] > 0.5 : dyeW[p] >= 1;
      if (garment && y > hemY[k * width + x]) hemY[k * width + x] = y;
    }
    // The packed list.
    const idx = [];
    for (let p = 0; p < N; p++) if (flag[p] !== 1 && (dyeW[p] > 0 || wearW[p] > 0)) idx.push(p);
    const n = idx.length,
      m = {
        sheet: sheet.id,
        world: !!sheet.world,
        width,
        height,
        n,
        idx: Uint32Array.from(idx),
        dye: new Float32Array(n),
        wear: new Float32Array(n),
        hem: new Float32Array(n),
        ground: new Float32Array(n),
        n1: new Float32Array(n),
        n2: new Float32Array(n),
        lum: new Float32Array(n),
        patch: new Int8Array(n),
        fray: new Uint8Array(n),
        guarded: 0
      };
    for (let p = 0; p < N; p++) if (flag[p] === 1) m.guarded++;
    // The skin: inside the face and hand boxes of the figure; in the world sheets,
    // the faces under the hood (the head zone, outside the cloth and the gold).
    const sIdx = [],
      sW = [];
    for (let p = 0; p < N; p++) {
      const k = cellOf[p],
        i = p * 4;
      if (k < 0 || data[i + 3] < 40) continue;
      const cell = sheet.cells[k],
        y = (p / width) | 0,
        x = p - y * width;
      const zone = sheet.world ? y < cell.y + cell.h * 0.24 && clothW[p] < 0.5 && flag[p] !== 2 : inBox(sheet.skin, x, y);
      if (!zone) continue;
      // In the figure, fade out over the last few pixels of a box, so no seam shows
      // where a box cuts across the hood or the collar.
      let edge = 1;
      if (!sheet.world)
        for (const [bx, by, bw, bh] of sheet.skin)
          if (x >= bx && x < bx + bw && y >= by && y < by + bh) edge = Math.min(edge, smooth(0, 6, Math.min(x - bx, bx + bw - 1 - x, y - by, by + bh - 1 - y)));
      const w = skinWeight(data[i], data[i + 1], data[i + 2]) * (sheet.world ? 1 - clothW[p] : edge);
      if (w > 0.02) {
        sIdx.push(p);
        sW.push(w);
      }
    }
    m.skinIdx = Uint32Array.from(sIdx);
    m.skinW = Float32Array.from(sW);
    // Patches: per cell, three spots centred on garment pixels chosen by hash.
    const patches = [];
    sheet.cells.forEach((c, k) => {
      const garment = idx.filter(p => cellOf[p] === k && dyeW[p] >= (sheet.world ? 0.9 : 1));
      if (!garment.length) return;
      for (let j = 0; j < 3; j++) {
        const p = garment[Math.floor(hash(k, j, 77) * garment.length)],
          w = Math.round(c.w * (0.07 + 0.05 * hash(k, j, 78))),
          h = Math.round(c.h * (0.04 + 0.03 * hash(k, j, 79)));
        patches.push({ x: (p % width) - (w >> 1), y: ((p / width) | 0) - (h >> 1), w, h, k: j + 1 });
      }
    });
    for (let j = 0; j < n; j++) {
      const p = m.idx[j],
        x = p % width,
        y = (p / width) | 0,
        k = cellOf[p],
        cell = sheet.cells[k],
        i = p * 4;
      m.dye[j] = dyeW[p];
      m.wear[j] = wearW[p];
      const hy = hemY[k * width + x],
        band = cell.h * sheet.hemBand;
      m.hem[j] = hy >= 0 && y <= hy ? clamp(1 - (hy - y) / band) : 0;
      m.ground[j] = groundY[k] >= 0 ? clamp(1 - (groundY[k] - y) / (cell.h * sheet.groundBand)) : 0;
      m.n1[j] = fbm(x / 3.2, y / 3.2, 11);
      m.n2[j] = fbm(x / 15, y / 15, 23);
      m.lum[j] = lum(data[i], data[i + 1], data[i + 2]);
      for (const q of patches)
        if (x >= q.x - 3 && x < q.x + q.w + 3 && y >= q.y - 3 && y < q.y + q.h + 3 && dyeW[p] > 0.5) {
          // A ragged-edged square: the inset from its sides, wobbled by noise.
          const inset =
            Math.min(x - q.x, q.x + q.w - 1 - x, y - q.y, q.y + q.h - 1 - y) + (vnoise(x / 3, y / 3, 50 + q.k) - 0.5) * 6;
          if (inset >= 0) m.patch[j] = inset < 2.5 ? -q.k : q.k;
        }
      // Fray at the hem: is there open air just below (bitten away) or more cloth (darkened)?
      if (m.hem[j] > 0.7 && hy >= 0 && hy - y < 14) {
        let open = false;
        for (let d = 1; d <= 4 && y + d < height; d++) if (data[(p + d * width) * 4 + 3] < 40) open = true;
        m.fray[j] = open ? 2 : 1;
      }
    }
    return m;
  }

  // ---------------------------------------------------------------- dyes
  // C.LOOK_DYES (vestry.js) recolours the cloth, keeping its lightness texture.
  const dyeOf = id => C.LOOK_DYES?.[id] || {};

  // The doll's source cloth is red and the world sheet's is cream. Give each
  // its own exposure curve and use the same flax palette for both.
  const flax = value => [value * 1.08, value * 0.98, value * 0.88];
  const figureLinen = value => flax(18 + 130 * (1 - Math.exp(-value / 76)));
  const DYE_CEILING = lum(185, 171, 140) * 255 - 0.5;
  function worldLinen(r, g, b) {
    const value = lum(r, g, b) * 255;
    // Cream cloth has more yellow than red in its highlights. The larger red
    // surplus belongs to the skin and brass, which keep their painted tones.
    const warm = r - b, yellow = g - b;
    const weight = smooth(82, 112, value) * smooth(3, 14, yellow) *
      (1 - smooth(67, 89, warm)) * smooth(0.315, 0.45, yellow / Math.max(1, warm));
    if (!weight) return [r, g, b];
    const tone = Math.min(119, 51 + (value - 92) * 0.5);
    const [fr, fg, fb] = flax(tone);
    return [mixv(r, fr, weight), mixv(g, fg, weight), mixv(b, fb, weight)];
  }

  const dither = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function paintedCloth(r, g, b, x, y, grain) {
    const value = lum(r, g, b) * 255, step = 255 / 23;
    const brush = (grain - 0.5) * 4;
    const ordered = (dither[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    const tone = (value - 90) * 1.15 + 90 + brush;
    const quantized = step * Math.floor(tone / step + ordered);
    const shift = mixv(tone, quantized, 0.55) - value;
    return [r + shift, g + shift, b + shift];
  }

  /**
   * Paints `look` over a copy of `src` (RGBA) into `out`, touching only the
   * mask's pixels. Returns `out`.
   */
  function paint(src, mask, look, out) {
    const l = C.normalizeLook ? C.normalizeLook(look) : look,
      dye = dyeOf(l.dye),
      naturalTabard = !mask.world && l.dye === 'linen',
      w = l.weathering || 0,
      shade = l.shade || 0;
    out.set(src);
    const W = mask.width;
    for (let j = 0; j < mask.n; j++) {
      const p = mask.idx[j],
        i = p * 4;
      let r = src[i],
        g = src[i + 1],
        b = src[i + 2],
        a = src[i + 3];
      const dw = mask.dye[j],
        ww = mask.wear[j],
        L0 = mask.lum[j];
      // Dye: the cloth's hue and saturation become the dye's (shade is the skin's, below).
      if (dw > 0 && (naturalTabard || dye.hue != null)) {
        const [, s, light] = rgb2hsl(r, g, b);
        const [dr, dg, db] = naturalTabard ? figureLinen(L0 * 255) : hsl2rgb(
          dye.hue,
          clamp(dye.sat * (mask.world ? 0.61 + 0.23 * s : 0.72 + 0.6 * s)),
          light * dye.light * (mask.world ? 0.8 : 1)
        );
        r = mixv(r, dr, dw);
        g = mixv(g, dg, dw);
        b = mixv(b, db, dw);
      }
      if (w > 0 && ww > 0) {
        const n1 = mask.n1[j],
          n2 = mask.n2[j],
          x = p % W,
          y = (p / W) | 0;
        // An eased strength so the middle of the slider already shows plainly.
        const we = Math.pow(w, 0.7);
        // Sun-faded, dusty dye: greyer and a little lighter.
        const L = lum(r, g, b) * 255,
          fade = we * 0.62 * ww,
          dust = L * 0.55 + (mask.world ? 54 : 62);
        r = mixv(r, dust * 1.04, fade);
        g = mixv(g, dust * 0.98, fade);
        b = mixv(b, dust * 0.86, fade);
        // Grime in the deep folds: the darkest cloth darkens more.
        const fold = 1 - we * 0.42 * ww * Math.pow(1 - L0, 2.2);
        r *= fold;
        g *= fold;
        b *= fold;
        // Stains: brown blotches from the coarse noise, more of them as it wears.
        const st = smooth(0.66 - 0.15 * w, 0.74 - 0.15 * w, n2) * Math.min(1, we * 1.3) * 0.7 * ww;
        r = mixv(r, r * 0.62, st);
        g = mixv(g, g * 0.5, st);
        b = mixv(b, b * 0.36, st);
        // Patches of darker, coarser undyed cloth, stitched round, from the middle of the slider.
        const pk = mask.patch[j];
        if (pk && w >= 0.3 + 0.17 * (Math.abs(pk) - 1)) {
          if (pk > 0) {
            const t = 0.42 + 0.85 * L0 + (n1 - 0.5) * (mask.world ? 0.12 : 0.35);
            r = 128 * t;
            g = 108 * t;
            b = 80 * t;
          } else if ((x + y) % 5 < 2) {
            r = 214;
            g = 196;
            b = 160;
          } else {
            r *= 0.55;
            g *= 0.5;
            b *= 0.45;
          }
        }
        // Mud and dust graded up from the hem and from the ground (boots),
        // with splashes flecked above the band.
        const hemG = we * ww * Math.pow(mask.hem[j], 1.1) * (0.75 + 0.6 * n1) * 1.15,
          grd = we * Math.pow(mask.ground[j], 1.1) * (0.5 + 0.6 * n1),
          fleck = n1 > 0.72 - 0.08 * w && (mask.hem[j] > 0.05 || mask.ground[j] > 0.05) ? w * (mask.world ? 0.24 : 0.7) : 0,
          mud = clamp(Math.max(hemG, grd, fleck) * 1.05),
          mt = 0.6 + 0.55 * L0;
        r = mixv(r, 92 * mt, mud);
        g = mixv(g, 70 * mt, mud);
        b = mixv(b, 46 * mt, mud);
        // Frayed hem: bitten away into the air, or torn to the darker cloth below.
        if (mask.fray[j] && n1 < w * 0.78 * mask.hem[j] - 0.12) {
          if (mask.fray[j] === 2) a = 0;
          else {
            r = 40;
            g = 32;
            b = 26;
          }
        }
      }
      if (mask.world && dw > 0 && dye.hue != null) {
        const value = lum(r, g, b) * 255;
        const scale = Math.min(1, DYE_CEILING / Math.max(1, value));
        r *= scale;
        g *= scale;
        b *= scale;
      } else if (!mask.world && (dw || (ww && L0 < 0.48 && !C.isSkinColour(r, g, b)))) {
        [r, g, b] = paintedCloth(r, g, b, p % W, (p / W) | 0, mask.n1[j]);
      }
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = a;
    }
    // Shade: the skin tone, on the skin mask only (never the cloth).
    if (shade && mask.skinIdx) {
      const T = skinTone(shade),
        T0 = skinTone(0),
        // The world faces are small and already in the hood's shadow: they darken
        // less, so the features stay readable at the deep end.
        q = T.map((v, k) => (mask.world && v < T0[k] ? Math.pow(v / T0[k], 0.62) : v / T0[k]));
      for (let j = 0; j < mask.skinIdx.length; j++) {
        const i = mask.skinIdx[j] * 4,
          w = mask.skinW[j];
        for (let c = 0; c < 3; c++) out[i + c] = mixv(out[i + c], toneChannel(out[i + c], q[c]), w);
      }
    }
    return out;
  }
  /** True when a look leaves the art exactly as drawn. */
  const plain = look => {
    const l = C.normalizeLook ? C.normalizeLook(look) : look;
    return l.dye === 'linen' && !l.weathering && !l.shade;
  };
  const keyOf = look => {
    const l = C.normalizeLook ? C.normalizeLook(look) : look;
    return l.dye + '|' + l.weathering + '|' + l.shade;
  };

  // ---------------------------------------------------------------- the browser layer
  const browser = typeof document !== 'undefined' && typeof Image !== 'undefined';
  const sources = {}; // sheet id -> { image, data, mask, failed }
  const figureUrls = new Map(); // look key -> object URL (the paper doll)
  const sheetCanvases = new Map(); // sheet id -> { key, canvas }
  let pending = Promise.resolve();
  function source(sheet, image) {
    let s = sources[sheet.id];
    if (s) return s;
    s = sources[sheet.id] = { image: image || null, data: null, mask: null, failed: false, ready: null };
    if (!s.image) {
      s.image = new Image();
      s.image.src = sheet.file;
    }
    return s;
  }
  function prepare(sheet, image) {
    const s = source(sheet, image);
    if (s.mask || s.failed) return true;
    if (!s.image.complete || !s.image.naturalWidth) return false;
    try {
      const can = document.createElement('canvas');
      can.width = s.image.naturalWidth;
      can.height = s.image.naturalHeight;
      const ctx = can.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(s.image, 0, 0);
      const cw = can.width, ch = can.height;
      s.data = ctx.getImageData(0, 0, cw, ch);
      can.width = 0;
      can.height = 0;
      s.mask = buildMask(sheet, s.data.data, cw, ch);
    } catch {
      // A page opened from file:// cannot read its images back: the art stays as drawn.
      s.failed = true;
    }
    return true;
  }
  function render(sheet, look) {
    const s = sources[sheet.id];
    if (!s?.mask) return null;
    const can = document.createElement('canvas');
    can.width = s.data.width;
    can.height = s.data.height;
    const ctx = can.getContext('2d', { willReadFrequently: !!sheet.world }),
      img = ctx.createImageData(can.width, can.height);
    paint(s.data.data, s.mask, look, img.data);
    ctx.putImageData(img, 0, 0);
    return can;
  }
  const whenLoaded = img =>
    new Promise(ok => {
      if (img.complete) return ok(img.naturalWidth > 0);
      img.addEventListener('load', () => ok(img.naturalWidth > 0), { once: true });
      img.addEventListener('error', () => ok(false), { once: true });
    });

  /** The paper doll's atlas URL for a look: a cached dyed one, or null. */
  function figureHref(look) {
    return figureUrls.get(keyOf(look)) || null;
  }
  let lastFigure = FIGURE.file;
  let wanted = null;
  /** Makes (once) the dyed atlas for a look; resolves to its URL. Coalesces rapid changes. */
  function makeFigure(look) {
    const key = keyOf(look);
    if (figureUrls.has(key)) return Promise.resolve(figureUrls.get(key));
    wanted = key;
    pending = pending.then(async () => {
      if (wanted !== key && !figureUrls.has(key)) return figureUrls.get(wanted) || null;
      const s = source(FIGURE);
      if (!await whenLoaded(s.image)) {
        delete sources[FIGURE.id];
        return FIGURE.file;
      }
      if (!prepare(FIGURE) || s.failed) return FIGURE.file;
      const can = render(FIGURE, look);
      if (!can) return FIGURE.file;
      // The paper doll is shown a few hundred pixels wide. Encoding the full
      // 1536x1024 atlas on every slider step blocked the main thread for ~200 ms.
      // A half-size PNG is stretched back by the SVG image width/height.
      let preview = can;
      try {
        const small = document.createElement('canvas');
        small.width = Math.max(1, Math.round(can.width / 2));
        small.height = Math.max(1, Math.round(can.height / 2));
        const sx = small.getContext('2d');
        sx.imageSmoothingEnabled = true;
        sx.drawImage(can, 0, 0, small.width, small.height);
        preview = small;
      } catch (e) {}
      // Safari 12 can fail to paint a blob: URL inside an SVG <image>. A PNG data URL is reliable there.
      const url = globalThis.__ios12
        ? preview.toDataURL('image/png')
        : await new Promise(ok => preview.toBlob(b => ok(b ? URL.createObjectURL(b) : preview.toDataURL()), 'image/png'));
      figureUrls.set(key, url);
      // Keep a few recent looks; let older ones go.
      while (figureUrls.size > 24) {
        const [old, u] = figureUrls.entries().next().value;
        figureUrls.delete(old);
        if (u.startsWith('blob:')) URL.revokeObjectURL(u);
      }
      return url;
    }).catch(() => FIGURE.file);
    return pending;
  }
  /**
   * Dresses every `.equipment-figure[data-look]` inside `root`: its SVG images
   * take the dyed atlas once ready (the last one is kept meanwhile, so a slider
   * drag does not flash the undyed art).
   */
  function dress(root) {
    if (!browser || !root?.querySelectorAll) return Promise.resolve();
    const jobs = [];
    for (const holder of root.querySelectorAll('[data-look]')) {
      let look;
      try {
        look = JSON.parse(holder.dataset.look);
      } catch {
        continue;
      }
      const set = url => {
        if (!url || holder.dataset.look !== JSON.stringify(look)) return;
        lastFigure = url;
        holder.dataset.href = url;
        for (const im of holder.querySelectorAll('image')) im.setAttribute('href', url);
      };
      const now = figureHref(look);
      if (now) set(now);
      else {
        for (const im of holder.querySelectorAll('image')) im.setAttribute('href', lastFigure);
        jobs.push(makeFigure(look).then(set));
      }
    }
    return Promise.all(jobs);
  }
  /**
   * The world sheet to draw the cleric from: a canvas painted with the look, or
   * null (draw the original) while it is not ready or when the look is plain.
   */
  function sheet(id, image, look) {
    if (!browser || plain(look)) return null;
    const spec = C.lookSheet(id);
    if (!spec) return null;
    const key = keyOf(look),
      have = sheetCanvases.get(id);
    if (have?.key === key) return have.canvas;
    const s = source(spec, image);
    if (s.failed) return null;
    if (!s.mask) {
      if (!s.image.complete) return have?.canvas || null;
      // Build off the frame that asked for it.
      if (!s.building) {
        s.building = true;
        setTimeout(() => prepare(spec, image), 0);
      }
      return have?.canvas || null;
    }
    let canvas = null;
    try {
      canvas = render(spec, look);
    } catch {
      // No painted copy (out of memory, a lost context): the art as drawn, never a tint.
      s.failed = true;
      return null;
    }
    sheetCanvases.set(id, { key, canvas });
    return canvas;
  }
  /** For the browser check: a fingerprint of the skin boxes of the atlas the stage shows. */
  async function debugSkinSample(stage) {
    await pending;
    const holder = stage?.querySelector('[data-look]'),
      url = holder?.dataset.href || FIGURE.file,
      img = new Image();
    img.src = url;
    if (!await whenLoaded(img)) return null;
    const can = document.createElement('canvas');
    can.width = FIGURE.width;
    can.height = FIGURE.height;
    const ctx = can.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    let sum = 0,
      n = 0;
    for (const [x, y, w, h] of FIGURE.skin) {
      const d = ctx.getImageData(x, y, w, h).data;
      for (let i = 0; i < d.length; i += 4) {
        sum = (sum * 31 + d[i] * 7 + d[i + 1] * 3 + d[i + 2] + d[i + 3]) % 1000000007;
        n++;
      }
    }
    return { url: url.slice(0, 30), pixels: n, hash: sum };
  }

  C.LookArt = {
    hash,
    fbm,
    hsv,
    classify,
    buildMask,
    paint,
    worldLinen,
    skinTone,
    skinWeight,
    SKIN_RAMP,
    plain,
    key: keyOf,
    FIGURE,
    figureHref,
    makeFigure,
    dress,
    sheet,
    idle: () => pending.then(() => true),
    debugSkinSample
  };
})();
