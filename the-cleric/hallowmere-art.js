'use strict';
// v0.25 "The Hallowmere": painted sheets for its foes, and its quest objects.
//
// The game's foes are painted sprite sheets (monster-walk-v05, boss-walk-v05). A
// Hallowmere foe borrows one of those figures for its walk and is repainted, per
// pixel, onto a sheet of its own, the way look-art.js paints the cleric's cloth:
//   1. every pixel of the borrowed frames is classed by its own colour (cloth and
//      flesh by brightness, bone, bright metal, blood) and repainted on the foe's
//      ramp: verdigris plate, wet black wool, drowned skin, reed and peat;
//   2. the water it came out of is painted in: darker and greener towards the hem,
//      with thin bright runs where water still drips;
//   3. what makes its outline its own is painted on top at the sheet's scale,
//      placed from the head each frame actually has: a cowl and a handbell, a crown
//      of reeds, a bell worn as a helm, a yoke with chains, a ring of candles, a
//      brimmed hat, an iron crest, the abbot's mitre.
// Frames are laid out in cells with room for those additions, so nothing is cut
// at the old sprite's edge. No canvas `filter`, no flat fallback: until a sheet's
// image has loaded the foe is not drawn. Results are cached per kind.
//
// The pixel rules are plain functions over RGBA arrays (Node-safe;
// tests-hallowmere-art.js runs them on the real PNGs). The browser layer makes
// the canvases. The quest objects (milestone, lamps, the bells) are painted in
// code and cached in the same manner as world-coherence-art.js.
(() => {
  const C = Cleric;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  function hash(x, y, s = 0) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2246822519)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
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
  /** What a sheet pixel is, from its own colour. */
  function classify(r, g, b) {
    const [h, s, v] = hsv(r, g, b);
    if (s > 0.42 && (h < 20 || h > 340) && v > 0.22) return 'blood';
    if (h >= 28 && h <= 58 && s > 0.4 && v > 0.52) return 'metal';
    if (v > 0.6 && s < 0.32) return 'bone';
    return 'body';
  }

  // ------------------------------------------------------------------ the kinds
  // ramp: the body's colours from shadow to light. bone/metal/blood: what those
  // pixels become. keep: how much of the sheet's own colour stays (its variety).
  // wet: how strongly the hem darkens. adds: what is painted on top.
  const SPECS = {
    hm_walker: {
      sheet: 'monster_walk',
      rows: [0, 1],
      ramp: [[12, 18, 22], [54, 72, 78], [148, 172, 166]],
      bone: [204, 216, 208],
      metal: [78, 138, 116],
      blood: [34, 66, 72],
      keep: 0.22,
      wet: 0.34,
      adds: ['cowl', 'handbell', 'drips']
    },
    hm_stalker: {
      sheet: 'monster_walk',
      rows: [0, 1],
      ramp: [[16, 16, 8], [70, 68, 34], [162, 152, 86]],
      bone: [188, 184, 138],
      metal: [120, 128, 60],
      blood: [66, 58, 22],
      keep: 0.2,
      wet: 0.2,
      adds: ['reeds']
    },
    hm_founder: {
      sheet: 'monster_walk',
      rows: [4, 5],
      ramp: [[26, 16, 10], [98, 62, 34], [184, 138, 86]],
      bone: [198, 206, 190],
      metal: [92, 176, 146],
      blood: [128, 54, 22],
      keep: 0.18,
      wet: 0.26,
      adds: ['bellhelm', 'drips']
    },
    hm_hauler: {
      sheet: 'monster_walk',
      rows: [2, 3],
      ramp: [[10, 14, 12], [50, 64, 54], [134, 152, 128]],
      bone: [178, 188, 170],
      metal: [154, 122, 60],
      blood: [38, 84, 74],
      keep: 0.2,
      wet: 0.3,
      adds: ['yoke', 'drips']
    },
    hm_cantor: {
      sheet: 'monster_walk',
      rows: [4, 5],
      ramp: [[38, 42, 48], [122, 130, 132], [218, 224, 214]],
      bone: [234, 236, 222],
      metal: [224, 190, 108],
      blood: [92, 112, 122],
      keep: 0.14,
      wet: 0.22,
      adds: ['candles']
    },
    hm_picker: {
      sheet: 'monster_walk',
      rows: [2, 3],
      ramp: [[22, 18, 14], [88, 70, 50], [174, 150, 114]],
      bone: [200, 162, 128],
      metal: [150, 142, 122],
      blood: [48, 68, 100],
      keep: 0.3,
      wet: 0.08,
      adds: ['hat']
    },
    hm_sluice_warden: {
      sheet: 'monster_walk',
      rows: [2, 3],
      ramp: [[6, 16, 16], [38, 90, 80], [142, 200, 172]],
      bone: [172, 192, 182],
      metal: [206, 174, 92],
      blood: [18, 58, 68],
      keep: 0.16,
      wet: 0.3,
      adds: ['crest', 'kelp', 'drips']
    },
    hm_abbot: {
      sheet: 'boss_walk',
      rows: [0],
      ramp: [[8, 14, 16], [44, 84, 78], [150, 192, 172]],
      bone: [216, 224, 208],
      metal: [194, 164, 86],
      blood: [24, 68, 78],
      keep: 0.16,
      wet: 0.32,
      // The crowned figure's head, from the sole, as shares of its height.
      head: { dx: -0.05, dy: -0.855, r: 0.075 },
      adds: ['mitre', 'kelp', 'drips']
    }
  };
  const ramp3 = (ramp, v) => {
    const t = clamp(v) * 2,
      a = t < 1 ? ramp[0] : ramp[1],
      b = t < 1 ? ramp[1] : ramp[2],
      k = t < 1 ? t : t - 1;
    return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  };
  /**
   * Repaints one frame's pixels in place. `data` is RGBA, `w` x `h`; `seed` varies
   * the drip runs per frame row so the two facings differ. Returns counts by class.
   */
  function repaint(data, w, h, spec, seed = 0) {
    const counts = { body: 0, bone: 0, metal: 0, blood: 0 };
    for (let y = 0; y < h; y++) {
      // The water: from 45 % of the figure's height down, darker and greener.
      const depth = clamp((y / h - 0.45) / 0.55),
        wet = 1 - spec.wet * depth * depth;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 8) continue;
        const r = data[i],
          g = data[i + 1],
          b = data[i + 2],
          kind = classify(r, g, b),
          v = Math.max(r, g, b) / 255;
        counts[kind]++;
        let out;
        if (kind === 'body') {
          // The sheet's own contrast, a little stretched so the ramp reads.
          out = ramp3(spec.ramp, clamp((v - 0.03) * 1.1));
        } else {
          const tint = spec[kind],
            k = kind === 'bone' ? 0.55 + v * 0.5 : 0.35 + v * 0.75;
          out = [tint[0] * k, tint[1] * k, tint[2] * k];
        }
        const keep = kind === 'body' ? spec.keep : spec.keep * 0.6;
        let R = mix(out[0], r, keep),
          G = mix(out[1], g, keep),
          B = mix(out[2], b, keep);
        // A thin bright run where water still drips, in columns chosen by a hash.
        const run = depth > 0 && hash(x >> 1, seed, 911) > 0.965 && hash(x >> 1, (y / 14) | 0, seed + 5) > 0.6 ? spec.wet * 0.16 : 0;
        R = R * wet + run * 120;
        G = G * (wet + (1 - wet) * 0.35) + run * 150;
        B = B * (wet + (1 - wet) * 0.3) + run * 150;
        data[i] = clamp(R, 0, 255);
        data[i + 1] = clamp(G, 0, 255);
        data[i + 2] = clamp(B, 0, 255);
      }
    }
    return counts;
  }
  /**
   * Where a frame's head is: the first row from the top whose widest run of opaque
   * pixels is as wide as a head (a staff or a mace head is narrower), and that
   * run's middle. Returns { x, y, r } in the frame's own pixels.
   */
  function headOf(data, w, h, unit) {
    const need = Math.max(6, unit * 0.11),
      r = unit * 0.082;
    for (let y = 0; y < h; y++) {
      let best = 0,
        start = -1,
        bx = 0;
      for (let x = 0; x <= w; x++) {
        const on = x < w && data[(y * w + x) * 4 + 3] > 110;
        if (on && start < 0) start = x;
        if (!on && start >= 0) {
          if (x - start > best) {
            best = x - start;
            bx = (start + x) / 2;
          }
          start = -1;
        }
      }
      let stays = best >= need;
      for (let k = 2; stays && k <= r * 1.1; k += 2) {
        const yy = y + k;
        let run = 0,
          ok = false;
        for (let x = Math.max(0, Math.floor(bx - r * 1.6)); x <= Math.min(w - 1, Math.ceil(bx + r * 1.6)) && !ok; x++) {
          run = data[(yy * w + x) * 4 + 3] > 110 ? run + 1 : 0;
          if (run >= need * 0.85) ok = true;
        }
        stays = yy < h && ok;
      }
      if (stays) {
        // Settle on the run a little lower, where the head is at its widest.
        const yy = Math.min(h - 1, Math.round(y + r * 0.9));
        let s = -1,
          e = -1,
          wide = 0,
          cx = bx;
        for (let x = 0; x <= w; x++) {
          const on = x < w && data[(yy * w + x) * 4 + 3] > 110;
          if (on && s < 0) s = x;
          if (!on && s >= 0) {
            e = x;
            if (bx >= s - r && bx <= e + r && e - s > wide && e - s < r * 4.2) {
              wide = e - s;
              cx = (s + e) / 2;
            }
            s = -1;
          }
        }
        return { x: cx, y: y + r, r };
      }
    }
    return { x: w / 2, y: r, r };
  }

  /** The painted sheet's key for a foe (a bestiary kind or a boss), or null. */
  const keyOf = e => (e && e.hp !== 0 ? C.BESTIARY?.[e.type]?.paint || C.bosses?.[e.type]?.paint || null : null);
  /** How solid a foe is drawn: the Reed Stalker is faint until it has struck. */
  function alphaOf(e) {
    if (e?.type !== 'hm_stalker' || e.hmStruck || e.hit > 0) return null;
    return e.state === 'windup' ? 0.7 : C.HM_TUNING?.ambush.alpha ?? 0.4;
  }

  // ------------------------------------------------------------------ browser layer
  const browser = typeof document !== 'undefined' && typeof document.createElement === 'function';
  const PAD = { x: 46, top: 96, bottom: 14 },
    built = new Map(),
    failed = new Set();
  const css = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
  const shade = (rgb, k) => rgb.map(v => clamp(v * k, 0, 255));
  function blob(c, x, y, rx, ry, fill) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }
  function path(c, pts, fill, stroke, width = 1.5) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.lineJoin = 'round';
      c.stroke();
    }
  }
  const vgrad = (c, y0, y1, a, b) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  const hgrad = (c, x0, x1, a, b, m) => {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, a);
    if (m) g.addColorStop(0.45, m);
    g.addColorStop(1, b);
    return g;
  };
  // What is painted on top. Each gets the frame's measures: head (x, y, r), the
  // sole (ax, ay), the figure's height u, whether the figure shows its back, and a
  // per-frame seed.
  const ADD = {
    /** A wet wool cowl round the head; the face shows through its opening. */
    cowl(c, m, spec) {
      const x = m.head.x,
        y = m.head.y,
        r = m.head.r * 0.86,
        wool = shade(spec.ramp[1], 1.25),
        dark = shade(spec.ramp[0], 1.6);
      c.save();
      c.beginPath();
      c.moveTo(x - r * 1.45, y + r * 1.5);
      c.quadraticCurveTo(x - r * 1.75, y - r * 0.9, x - r * 0.2, y - r * 1.55);
      c.quadraticCurveTo(x + r * 1.35, y - r * 1.75, x + r * 1.7, y - r * 0.2);
      c.quadraticCurveTo(x + r * 1.95, y + r * 0.9, x + r * 1.35, y + r * 1.65);
      c.quadraticCurveTo(x, y + r * 1.15, x - r * 1.45, y + r * 1.5);
      if (!m.back) {
        // The opening, cut out of the wool so the drowned face stays.
        c.moveTo(x - r * 0.25, y - r * 0.75);
        c.ellipse(x - r * 0.25, y + r * 0.12, r * 0.72, r * 0.95, -0.1, 0, Math.PI * 2);
      }
      c.fillStyle = hgrad(c, x - r * 1.7, x + r * 1.9, css(shade(wool, 1.25)), css(dark), css(wool));
      c.fill('evenodd');
      c.strokeStyle = css(shade(dark, 0.6));
      c.lineWidth = 1.6;
      c.stroke();
      // Folds, and the hood's peak fallen back.
      c.strokeStyle = css(shade(wool, 1.5), 0.5);
      c.lineWidth = 1.2;
      for (const k of [0.55, 0.95, 1.3]) {
        c.beginPath();
        c.moveTo(x + r * k, y - r * (1.45 - k * 0.5));
        c.quadraticCurveTo(x + r * (k + 0.35), y, x + r * (k + 0.1), y + r * 1.4);
        c.stroke();
      }
      c.restore();
    },
    /** The vespers handbell on its cord, green with the mere. */
    handbell(c, m, spec) {
      if (m.back) return;
      const { x, y, r } = m.head,
        bx = x - r * 0.5,
        by = y + r * 3.1;
      c.strokeStyle = css([150, 138, 104], 0.9);
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x - r * 0.9, y + r * 1.3);
      c.quadraticCurveTo(bx - r * 0.3, by - r * 0.9, bx, by - r * 0.55);
      c.stroke();
      path(
        c,
        [
          [bx - r * 0.22, by - r * 0.55],
          [bx + r * 0.22, by - r * 0.55],
          [bx + r * 0.5, by + r * 0.25],
          [bx - r * 0.5, by + r * 0.25]
        ],
        hgrad(c, bx - r * 0.5, bx + r * 0.5, css(shade(spec.metal, 1.5)), css(shade(spec.metal, 0.55)), css(spec.metal)),
        css([14, 30, 26]),
        1.2
      );
      blob(c, bx, by + r * 0.34, r * 0.1, r * 0.1, css([20, 30, 28]));
    },
    /** Reeds bound round head and shoulders: the stalker's outline in the beds. */
    reeds(c, m) {
      const { x, y, r } = m.head;
      for (let i = 0; i < 11; i++) {
        const t = i / 10,
          k = hash(i, m.seed, 31),
          bx = x + (t - 0.5) * r * 3.6,
          by = y + r * (0.9 + Math.abs(t - 0.5) * 1.6),
          lean = (t - 0.5) * 1.3 + (k - 0.5) * 0.5 + (m.back ? -0.25 : 0.25),
          len = r * (2.6 + k * 2.4),
          tx = bx + Math.sin(lean) * len,
          ty = by - Math.cos(lean) * len;
        c.strokeStyle = css(i % 3 ? [118, 126, 62] : [168, 158, 96]);
        c.lineWidth = 2.6 - k;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(bx, by);
        c.quadraticCurveTo(bx + Math.sin(lean) * len * 0.3 - 3, by - len * 0.55, tx, ty);
        c.stroke();
        c.strokeStyle = css([44, 50, 24], 0.55);
        c.lineWidth = 0.8;
        c.stroke();
        if (i % 3 === 1) {
          c.save();
          c.translate(tx, ty);
          c.rotate(lean);
          blob(c, 0, r * 0.25, r * 0.16, r * 0.5, css([74, 50, 30]));
          blob(c, -r * 0.05, r * 0.2, r * 0.06, r * 0.36, css([120, 86, 52], 0.8));
          c.restore();
        }
      }
      // The binding across the brow.
      c.strokeStyle = css([150, 140, 86]);
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(x - r * 1.05, y - r * 0.1);
      c.quadraticCurveTo(x, y - r * 0.5, x + r * 1.05, y - r * 0.05);
      c.stroke();
    },
    /** A bell worn as a helm: the founders' own casting, crown loop and lip. */
    bellhelm(c, m, spec) {
      const { x, y, r } = m.head,
        top = y - r * 1.75,
        lip = y + (m.back ? r * 0.75 : r * 0.3),
        bronze = [150, 112, 60];
      c.save();
      c.beginPath();
      c.moveTo(x - r * 1.5, lip);
      c.quadraticCurveTo(x - r * 1.2, y - r * 0.6, x - r * 0.95, top + r * 0.5);
      c.quadraticCurveTo(x, top - r * 0.35, x + r * 0.95, top + r * 0.5);
      c.quadraticCurveTo(x + r * 1.2, y - r * 0.6, x + r * 1.5, lip);
      c.quadraticCurveTo(x, lip + r * 0.45, x - r * 1.5, lip);
      c.fillStyle = hgrad(c, x - r * 1.5, x + r * 1.5, css(shade(bronze, 1.35)), css(shade(bronze, 0.42)), css(bronze));
      c.fill();
      c.strokeStyle = css([26, 18, 10]);
      c.lineWidth = 1.6;
      c.stroke();
      c.clip();
      // Verdigris, running down from the shoulder of the bell.
      for (let i = 0; i < 7; i++) {
        const k = hash(i, m.kind, 77),
          sx = x - r * 1.3 + k * r * 2.6;
        c.fillStyle = css(spec.metal, 0.5 + hash(i, 3, 5) * 0.3);
        c.fillRect(sx, top + r * (0.5 + hash(i, 9, 2) * 0.8), 1.5 + k * 3, r * (0.6 + hash(i, 4, 8) * 1.2));
      }
      // The moulding wires and the sound bow.
      c.strokeStyle = css(shade(bronze, 1.7), 0.75);
      c.lineWidth = 1.2;
      for (const k of [0.25, 0.9]) {
        c.beginPath();
        c.moveTo(x - r * 1.6, mix(top, lip, k));
        c.quadraticCurveTo(x, mix(top, lip, k) + r * 0.3, x + r * 1.6, mix(top, lip, k));
        c.stroke();
      }
      c.restore();
      // The crown loop it was hung by.
      c.strokeStyle = css(shade(bronze, 0.8));
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, top - r * 0.05, r * 0.3, Math.PI * 0.95, Math.PI * 2.05);
      c.stroke();
      c.strokeStyle = css([26, 18, 10]);
      c.lineWidth = 0.9;
      c.beginPath();
      c.arc(x, top - r * 0.05, r * 0.42, Math.PI, Math.PI * 2);
      c.stroke();
    },
    /** A hauling yoke across the shoulders, a length of sluice chain at each end. */
    yoke(c, m, spec) {
      const { x, y, r } = m.head,
        sy = y + r * 2.05,
        wood = [78, 60, 40];
      for (const side of [-1, 1]) {
        const ex = x + side * r * 3.1;
        c.strokeStyle = css([34, 40, 36]);
        c.lineWidth = 2.4;
        c.setLineDash([3.5, 2.5]);
        c.beginPath();
        c.moveTo(ex, sy);
        c.lineTo(ex + side * 1.5, sy + r * 2.6);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = css(spec.metal, 0.8);
        c.lineWidth = 2;
        c.beginPath();
        c.arc(ex + side * 1.5, sy + r * 2.95, r * 0.34, 0.3, Math.PI * 1.5);
        c.stroke();
      }
      path(
        c,
        [
          [x - r * 3.3, sy - r * 0.2],
          [x - r * 1.2, sy - r * 0.42],
          [x + r * 1.2, sy - r * 0.42],
          [x + r * 3.3, sy - r * 0.2],
          [x + r * 3.3, sy + r * 0.18],
          [x + r * 1.1, sy + r * 0.05],
          [x - r * 1.1, sy + r * 0.05],
          [x - r * 3.3, sy + r * 0.18]
        ],
        vgrad(c, sy - r * 0.45, sy + r * 0.2, css(shade(wood, 1.45)), css(shade(wood, 0.6))),
        css([18, 14, 8]),
        1.4
      );
      for (const side of [-1, 1]) {
        c.fillStyle = css([40, 48, 44]);
        c.fillRect(x + side * r * 2.75 - 2, sy - r * 0.34, 4, r * 0.56);
      }
    },
    /** Three vesper candles in an iron band round the cowl. */
    candles(c, m) {
      const { x, y, r } = m.head,
        band = y - r * 0.9;
      c.strokeStyle = css([40, 42, 46]);
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(x - r * 1.1, band + r * 0.25);
      c.quadraticCurveTo(x, band - r * 0.2, x + r * 1.1, band + r * 0.25);
      c.stroke();
      [-0.78, 0, 0.78].forEach((k, i) => {
        const cx = x + k * r,
          h = r * (0.85 + hash(i, m.kind, 4) * 0.5),
          cy = band + Math.abs(k) * r * 0.22;
        c.fillStyle = hgrad(c, cx - 2.5, cx + 2.5, css([236, 228, 200]), css([150, 140, 112]));
        c.fillRect(cx - 2.4, cy - h, 4.8, h);
        c.strokeStyle = css([60, 54, 40], 0.7);
        c.lineWidth = 0.7;
        c.strokeRect(cx - 2.4, cy - h, 4.8, h);
        // Wax run.
        c.fillStyle = css([244, 238, 214]);
        c.fillRect(cx - 2.4, cy - h * 0.55, 1.6, h * 0.3);
        const fy = cy - h - r * 0.34;
        blob(c, cx, fy, r * 0.5, r * 0.6, css([255, 190, 90], 0.16));
        blob(c, cx, fy, r * 0.17, r * 0.36, css([255, 196, 96], 0.95));
        blob(c, cx, fy + r * 0.08, r * 0.08, r * 0.18, css([255, 248, 220]));
      });
    },
    /** A brimmed hat and a scarf: one of the living, and wants not to be known. */
    hat(c, m) {
      const { x, y, r } = m.head,
        felt = [58, 48, 38],
        by = y - r * 0.5;
      if (!m.back) {
        // The scarf over nose and jaw.
        path(
          c,
          [
            [x - r * 0.95, y + r * 0.05],
            [x + r * 0.55, y - r * 0.05],
            [x + r * 0.7, y + r * 0.95],
            [x - r * 0.2, y + r * 1.15],
            [x - r * 0.95, y + r * 0.8]
          ],
          vgrad(c, y, y + r * 1.1, css([74, 88, 110]), css([36, 44, 60])),
          css([18, 22, 30]),
          1.1
        );
      }
      c.save();
      c.beginPath();
      c.ellipse(x, by, r * 2.05, r * 0.6, m.back ? 0.08 : -0.08, 0, Math.PI * 2);
      c.fillStyle = hgrad(c, x - r * 2, x + r * 2, css(shade(felt, 1.4)), css(shade(felt, 0.5)), css(felt));
      c.fill();
      c.strokeStyle = css([16, 12, 8]);
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
      path(
        c,
        [
          [x - r * 1.0, by - r * 0.05],
          [x - r * 0.8, by - r * 1.05],
          [x - r * 0.1, by - r * 1.3],
          [x + r * 0.75, by - r * 1.05],
          [x + r * 1.0, by - r * 0.05]
        ],
        hgrad(c, x - r, x + r, css(shade(felt, 1.5)), css(shade(felt, 0.55)), css(shade(felt, 1.05))),
        css([16, 12, 8]),
        1.4
      );
      c.strokeStyle = css([120, 96, 60]);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - r * 0.98, by - r * 0.2);
      c.quadraticCurveTo(x, by + r * 0.08, x + r * 0.98, by - r * 0.2);
      c.stroke();
    },
    /** Iron spikes on the helm, cut like a sluice key's wards, and a lit visor. */
    crest(c, m, spec) {
      const { x, y, r } = m.head,
        iron = [52, 70, 66],
        base = y - r * 0.85;
      [-0.8, -0.28, 0.28, 0.8].forEach((k, i) => {
        const cx = x + k * r,
          h = r * (i === 1 || i === 2 ? 1.75 : 1.2);
        path(
          c,
          [
            [cx - r * 0.2, base + Math.abs(k) * r * 0.3],
            [cx - r * 0.07, base - h],
            [cx + r * 0.07, base - h],
            [cx + r * 0.2, base + Math.abs(k) * r * 0.3]
          ],
          hgrad(c, cx - r * 0.2, cx + r * 0.2, css(shade(iron, 1.9)), css(shade(iron, 0.5))),
          css([6, 14, 14]),
          1.1
        );
        // The key's ward: a notch.
        c.fillStyle = css([6, 14, 14]);
        c.fillRect(cx - r * 0.24, base - h * 0.62, r * 0.48, r * 0.14);
        c.fillStyle = css(spec.metal);
        c.fillRect(cx - r * 0.2, base - h * 0.62 - r * 0.1, r * 0.4, r * 0.1);
      });
      c.strokeStyle = css(spec.metal);
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(x - r * 1.1, base + r * 0.3);
      c.quadraticCurveTo(x, base - r * 0.1, x + r * 1.1, base + r * 0.3);
      c.stroke();
      if (!m.back) {
        blob(c, x - r * 0.3, y + r * 0.1, r * 0.75, r * 0.34, css([120, 240, 220], 0.2));
        c.strokeStyle = css([170, 255, 236]);
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(x - r * 0.8, y + r * 0.12);
        c.lineTo(x + r * 0.15, y + r * 0.05);
        c.stroke();
      }
    },
    /** Weed from the mere over the shoulders. */
    kelp(c, m) {
      const { x, y, r } = m.head;
      for (let i = 0; i < 7; i++) {
        const k = hash(i, m.seed, 61),
          sx = x + (i / 6 - 0.5) * r * 4.4,
          sy = y + r * (1.4 + Math.abs(i / 6 - 0.5) * 1.2),
          len = r * (2.2 + k * 3.4);
        c.strokeStyle = css(i % 2 ? [40, 82, 50] : [70, 110, 62], 0.92);
        c.lineWidth = 2.8 - k * 1.2;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(sx, sy);
        c.bezierCurveTo(sx + 5 - k * 10, sy + len * 0.35, sx - 6 + k * 12, sy + len * 0.7, sx + (k - 0.5) * 9, sy + len);
        c.stroke();
        blob(c, sx + (k - 0.5) * 9, sy + len, 2.2, 3.2, css([86, 124, 70], 0.9));
      }
    },
    /** The abbot's mitre: pale cloth and a bronze band, where the crown was. */
    mitre(c, m, spec) {
      const { x, y, r } = m.head,
        cloth = [196, 204, 184],
        base = y - r * 0.55,
        peak = y - r * 3.7;
      // The lappets, hanging behind.
      for (const side of [-1, 1])
        path(
          c,
          [
            [x + side * r * 0.75, base],
            [x + side * r * 1.2, base + r * 2.3],
            [x + side * r * 0.85, base + r * 2.5],
            [x + side * r * 0.5, base + r * 0.2]
          ],
          css(shade(cloth, 0.55)),
          css([14, 22, 20]),
          1
        );
      c.save();
      c.beginPath();
      c.moveTo(x - r * 1.15, base);
      c.quadraticCurveTo(x - r * 1.35, y - r * 2.3, x, peak);
      c.quadraticCurveTo(x + r * 1.35, y - r * 2.3, x + r * 1.15, base);
      c.quadraticCurveTo(x, base + r * 0.4, x - r * 1.15, base);
      c.fillStyle = hgrad(c, x - r * 1.3, x + r * 1.3, css(shade(cloth, 1.12)), css(shade(cloth, 0.42)), css(shade(cloth, 0.85)));
      c.fill();
      c.strokeStyle = css([14, 22, 20]);
      c.lineWidth = 1.8;
      c.stroke();
      c.clip();
      // The orphrey: a bronze band up the middle and round the brow, gone green.
      c.fillStyle = css(spec.metal);
      c.fillRect(x - r * 0.2, peak, r * 0.4, base - peak + r * 0.4);
      c.fillRect(x - r * 1.4, base - r * 0.5, r * 2.8, r * 0.44);
      c.fillStyle = css([64, 140, 116], 0.6);
      for (let i = 0; i < 9; i++) c.fillRect(x - r * 1.2 + hash(i, 5, 1) * r * 2.4, peak + hash(i, 2, 7) * (base - peak), 2 + hash(i, 1, 1) * 3, r * (0.3 + hash(i, 8, 3) * 0.9));
      // Water stain rising from the brow.
      c.fillStyle = vgrad(c, y - r * 2.4, base + r * 0.4, 'rgba(10,30,30,0)', 'rgba(10,30,30,0.5)');
      c.fillRect(x - r * 1.5, y - r * 2.4, r * 3, r * 2.5);
      c.restore();
      // The eyes under it.
      if (!m.back)
        for (const ex of [-0.42, 0.2]) {
          blob(c, x + ex * r, y + r * 0.12, r * 0.34, r * 0.3, css([120, 240, 220], 0.22));
          blob(c, x + ex * r, y + r * 0.12, r * 0.11, r * 0.11, css([200, 255, 240]));
        }
    },
    /** Water running off: bright threads below the hands and hem, and a ring at the feet. */
    drips(c, m) {
      const top = m.head.y + m.head.r * 2.5,
        bottom = m.ay - 4;
      for (let i = 0; i < 9; i++) {
        const k = hash(i, m.seed, 13),
          x = m.left + 8 + hash(i, m.seed, 3) * (m.right - m.left - 16),
          y = mix(top, bottom, 0.25 + k * 0.7),
          len = 5 + hash(i, 7, m.seed) * 13;
        c.strokeStyle = css([190, 226, 222], 0.34 + k * 0.3);
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y + len);
        c.stroke();
        blob(c, x, y + len + 1.4, 1.3, 1.8, css([210, 240, 236], 0.6));
      }
    }
  };
  // Additions that sit behind the figure when it shows its front (drawn first).
  const UNDER = new Set(['kelp']);

  function source(image) {
    // One readable copy of a sheet, shared by every kind painted from it.
    if (image.__hmPixels) return image.__hmPixels;
    const can = document.createElement('canvas');
    can.width = image.naturalWidth || image.width;
    can.height = image.naturalHeight || image.height;
    const ctx = can.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    return (image.__hmPixels = { can, ctx });
  }
  /** Builds (once) the cell sheet of a kind from its atlas; null if it cannot be made. */
  function build(kind, atlas) {
    const spec = SPECS[kind];
    if (!spec || !browser || failed.has(kind)) return null;
    if (built.has(kind)) return built.get(kind);
    try {
      const src = source(atlas.image),
        frames = [];
      for (const row of spec.rows) for (let i = 0; i < atlas.cols; i++) frames.push(row * atlas.cols + i);
      const regs = frames.map(n => atlas.regions[n]),
        cw = Math.max(...regs.map(r => r.w)) + PAD.x * 2,
        ch = Math.max(...regs.map(r => r.h)) + PAD.top + PAD.bottom,
        can = document.createElement('canvas');
      can.width = cw * atlas.cols;
      can.height = ch * spec.rows.length;
      const c = can.getContext('2d'),
        out = new Map(),
        seedOf = Array.from(kind).reduce((n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) | 0, 7);
      frames.forEach((n, k) => {
        const r = regs[k],
          cx = (k % atlas.cols) * cw,
          cy = Math.floor(k / atlas.cols) * ch,
          ox = cx + PAD.x,
          oy = cy + PAD.top,
          px = src.ctx.getImageData(r.x, r.y, r.w, r.h),
          back = Math.floor(k / atlas.cols) % 2 === 1 && spec.rows.length > 1,
          unit = r.unitHeight || r.h,
          found = spec.head
            ? { x: (r.anchorX ?? r.x + r.w / 2) - r.x + spec.head.dx * unit, y: (r.anchorY ?? r.y + r.h) - r.y + spec.head.dy * unit, r: spec.head.r * unit }
            : headOf(px.data, r.w, r.h, unit);
        repaint(px.data, r.w, r.h, spec, seedOf + (back ? 17 : 0));
        const m = {
          kind: seedOf,
          seed: seedOf + (back ? 17 : 0),
          back,
          head: { x: ox + found.x, y: oy + found.y, r: found.r },
          ax: ox + (r.anchorX ?? r.x + r.w / 2) - r.x,
          ay: oy + (r.anchorY ?? r.y + r.h) - r.y,
          left: ox,
          right: ox + r.w,
          u: unit
        };
        c.save();
        c.beginPath();
        c.rect(cx, cy, cw, ch);
        c.clip();
        // Behind the figure: only when it shows its front (its back hides nothing).
        const tmp = document.createElement('canvas');
        tmp.width = r.w;
        tmp.height = r.h;
        tmp.getContext('2d').putImageData(px, 0, 0);
        for (const a of spec.adds) if (UNDER.has(a) && !back) ADD[a](c, m, spec);
        c.drawImage(tmp, ox, oy);
        for (const a of spec.adds) if (!UNDER.has(a) || back) ADD[a](c, m, spec);
        c.restore();
        out.set(n, {
          x: cx,
          y: cy,
          w: cw,
          h: ch,
          anchorX: m.ax,
          anchorY: m.ay,
          unitHeight: unit,
          contacts: r.contacts
        });
      });
      const sheet = { canvas: can, regions: out, kind };
      built.set(kind, sheet);
      return sheet;
    } catch {
      // No painted copy can be made here (a tainted canvas, a lost context).
      failed.add(kind);
      return null;
    }
  }
  /** The image and region to draw frame `n` of atlas `id` from for a kind, or null. */
  function frame(id, atlas, n, kind) {
    const spec = SPECS[kind];
    if (!spec || spec.sheet !== id || !atlas?.ready) return null;
    const sheet = build(kind, atlas),
      region = sheet?.regions.get(n);
    return region ? { image: sheet.canvas, region } : null;
  }

  C.FoeArt = {
    SPECS,
    classify,
    repaint,
    headOf,
    hash,
    key: keyOf,
    alpha: alphaOf,
    frame,
    additions: Object.keys(ADD),
    built: () => [...built.keys()],
    failed: () => [...failed]
  };

  // ------------------------------------------------------------------ quest objects
  if (!C.Renderer) return;
  const R = C.Renderer.prototype,
    sprites = new Map();
  /** A cached painting: `draw(c)` paints with the origin at the object's foot. */
  function sprite(key, w, h, ox, oy, draw) {
    let s = sprites.get(key);
    if (!s) {
      const can = document.createElement('canvas');
      can.width = w * 2;
      can.height = h * 2;
      const c = can.getContext('2d');
      c.scale(2, 2);
      c.translate(ox, oy);
      draw(c);
      s = { can, w, h, ox, oy };
      sprites.set(key, s);
    }
    return s;
  }
  const blit = (c, s) => c.drawImage(s.can, -s.ox, -s.oy, s.w, s.h);
  const M = C.PropMaterials;
  const bronze = [138, 104, 58];
  const stoneTones = ['#a8a991', '#687c70', '#394944'];
  const woodTones = ['#aa8d64', '#655039', '#362c25'];
  const shadow = (c, rx = 14, ry = 5) => M.shadow(c, 0, 2, rx, ry);

  function timber(c, a, b, w, seed) {
    c.save();
    c.translate(...a);
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    c.rotate(Math.atan2(dy, dx));
    const verts = [[0, -w / 2], [len, -w * 0.47], [len - 0.6, w / 2], [0, w * 0.43]];
    path(c, verts, vgrad(c, -w / 2, w / 2, '#a98b61', '#49372a'), '#29251e', 0.9);
    const rand = M.rng(seed);
    for (let i = 0; i < 10; i++) {
      const x = rand() * len * 0.85, y = (rand() - 0.5) * w * 0.72;
      M.line(c, [[x, y], [Math.min(len - 1, x + 3 + rand() * len * 0.25), y + 0.4]],
        i % 2 ? '#c1a68480' : '#2c251dcc', 0.45 + rand() * 0.38);
    }
    c.restore();
  }

  function bellShape(c, h, patina) {
    const w = h * 0.52;
    const profile = () => {
      c.beginPath();
      c.moveTo(-w, 0);
      c.bezierCurveTo(-w * 0.67, -h * 0.28, -w * 0.6, -h * 0.69, -w * 0.44, -h * 0.83);
      c.bezierCurveTo(-w * 0.28, -h * 1.01, w * 0.25, -h * 1.01, w * 0.43, -h * 0.84);
      c.bezierCurveTo(w * 0.67, -h * 0.69, w * 0.59, -h * 0.31, w, 0);
      c.quadraticCurveTo(0, h * 0.11, -w, 0);
      c.closePath();
    };
    c.save();
    profile();
    c.fillStyle = M.gradient(c, -w, -h * 0.2, w, -h * 0.37,
      '#554e38', '#b49765', '#92a081', '#536c58', '#343831', '#76694c');
    c.fill();
    c.strokeStyle = '#272a20';
    c.lineWidth = 1.2;
    c.stroke();
    c.clip();
    const rand = M.rng(5021);
    for (let i = 0; i < 110; i++) {
      const x = (rand() * 2 - 1) * w, y = -rand() * h;
      const paint = ['rgba(161,187,144,' + patina * 0.58 + ')', 'rgba(63,121,99,' + patina + ')',
        '#dac48a48', '#2e423679'][i % 4];
      blob(c, x, y, (0.25 + rand() * 2.5) * h / 42, (0.4 + rand() * 3.8) * h / 42, paint);
    }
    for (const [k, color, width] of [[0.66, '#c6b284', 0.9], [0.26, '#283d3399', 1.6],
      [0.21, '#d3b480', 1.1], [0.06, '#c4ae7c', 1.2]]) {
      c.beginPath();
      c.moveTo(-w, -h * k);
      c.quadraticCurveTo(-w * 0.1, -h * k + h * 0.075, w, -h * k);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    c.restore();
    blob(c, 0, h * 0.012, w * 0.98, h * 0.07, '#8e8060');
    blob(c, 0, h * 0.028, w * 0.84, h * 0.049, '#242d25');
    blob(c, -w * 0.05, h * 0.071, w * 0.16, h * 0.055, '#685743');
    blob(c, -w * 0.07, h * 0.05, w * 0.064, h * 0.022, '#bb9971');
  }

  function frameTimbers(c, empty = false) {
    shadow(c, 26, 7);
    for (const x of [-21, 21]) {
      M.stone(c, [[x - 6, 1], [x - 5, -4], [x + 5, -5], [x + 7, 0], [x + 3, 5], [x - 4, 5]],
        x + 29, stoneTones);
      timber(c, [x, 1], [x * 0.84, -59], 5.5, x + 46);
      timber(c, [x * 0.91, -30], [x * 0.42, -58], 4.2, x + 96);
      M.rivet(c, x * 0.91, -32);
    }
    timber(c, [-24, -61], [24, -60], 7, 57);
    for (const x of [-19, -11, 12, 19]) M.rivet(c, x, -60);
    M.iron(c, [[-7, -63], [7, -63], [8, -56], [4, -54], [-4, -54], [-8, -56]]);
    for (const x of [-4, 4]) M.rivet(c, x, -58);
    if (empty) {
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.ellipse(i * 0.32, -53 + i * 3.1, i % 2 ? 0.9 : 1.8, 2.5, -0.15, 0, Math.PI * 2);
        c.strokeStyle = '#a29875';
        c.lineWidth = 0.8;
        c.stroke();
      }
    }
  }

  const PAINT = {
    milestone(c) {
      shadow(c, 15, 5);
      blob(c, 0, 2, 16, 5.5, '#466a6e89');
      M.stone(c, [[-9, 1], [-8, -29], [-4, -35], [3, -37], [8, -33], [10, -27], [10, 2], [0, 5]], 87, stoneTones, 1);
      M.stone(c, [[3, -35], [8, -33], [10, -27], [10, 2], [3, 5], [4, -26]], 78,
        ['#798579', '#4a5d53', '#303c35']);
      M.line(c, [[-7, -27], [-1, -28], [5, -28]], '#d2cca6', 1.4);
      for (let i = 0; i < 6; i++) {
        const y = -7 - i * 2.6;
        M.line(c, [[-5, y], [-1 + i % 2 * 2, y - 0.5]], '#263b32', 1.25);
        M.line(c, [[-4.5, y + 0.6], [-1 + i % 2 * 2, y + 0.15]], '#bac0a679', 0.6);
      }
      M.line(c, [[-13, 1], [-8, 3.1], [2, 4.3], [11, 3.1]], '#95c2bd80', 0.9);
      blob(c, -4, -1, 4.1, 2.1, '#4d6247a0');
    },
    lamp(c, lit, shut) {
      shadow(c, 9, 4);
      M.stone(c, [[-4, 1], [-3, -32], [-1, -35], [3, -34], [4, 0], [1, 3]], 29, stoneTones);
      M.stone(c, [[-6, -1], [4, -2], [6, 0], [4, 3], [-5, 3]], 34, stoneTones);
      M.line(c, [[-3, -21], [0, -22], [3, -21]], '#314139', 0.85);
      M.line(c, [[-1, -33], [2, -40], [6, -44], [11, -44], [12, -42]], '#272e2b', 2.5);
      M.line(c, [[0, -34], [3, -40], [7, -44], [10, -44]], '#8b8b74', 0.75);
      if (lit) blob(c, 10, -34, 11, 11, 'rgba(255,190,90,0.22)');
      const glass = lit ? ['#ffda86', '#bd7137', '#754c32'] : ['#a3aba283', '#667b717d', '#2d493f'];
      path(c, [[5, -40], [14, -40], [16, -29], [4, -29]],
        M.gradient(c, 5, -41, 15, -29, ...glass), '#222b27', 1.2);
      M.line(c, [[6, -38], [6.8, -33]], lit ? '#fff1beac' : '#b6d2c095', 1);
      M.line(c, [[13, -38.5], [14, -30.5]], '#6b7b6f', 0.7);
      if (shut) {
        M.iron(c, [[5, -39], [14, -39], [15, -30], [4, -30]]);
        for (const y of [-37, -34, -31]) M.line(c, [[5, y], [14, y + 0.4]], '#92938170', 0.65);
        M.line(c, [[5, -36], [15, -33], [5, -32], [15, -36]], '#b0a374', 0.9);
      }
      M.iron(c, [[3, -39], [6, -42], [10, -45], [14, -42], [17, -39]]);
      M.iron(c, [[3, -30], [17, -30], [15, -27], [6, -27]]);
      M.line(c, [[5, -39], [4, -30], [16, -30], [15, -39]], '#26312d', 1.2);
      M.line(c, [[10, -39], [10.5, -30]], '#39443c', 0.85);
      M.rivet(c, 10, -41);
    },
    handbell(c) {
      shadow(c, 12, 4.5);
      blob(c, 0, 1, 14, 5, '#436b708e');
      c.save();
      c.translate(0, 1);
      c.rotate(0.85);
      timber(c, [0, -8], [-0.5, -18], 2.8, 31);
      bellShape(c, 12, 0.49);
      c.restore();
      const rand = M.rng(92);
      for (let i = 0; i < 10; i++) {
        const x = -12 + rand() * 24, y = -4 - rand() * 11;
        M.line(c, [[x, 3], [x - 1.5, y * 0.53], [x + 1.5, y]],
          i % 3 ? '#809066b0' : '#b6ae7cb0', 0.7);
      }
      M.line(c, [[-10, 5], [-2, 4.2], [4, 5]], '#a7cbc18c', 0.8);
      blob(c, 2, -4, 2.3, 0.65, '#d9c48eab');
    },
    bellpost(c) {
      shadow(c, 12, 4);
      M.stone(c, [[-6, 0], [-4, -5], [4, -5], [7, 1], [1, 4]], 30, stoneTones);
      timber(c, [-1, 0], [-2, -51], 5.2, 71);
      timber(c, [-6, -49], [13, -45], 5, 29);
      timber(c, [-2, -34], [7, -44], 3, 87);
      M.rivet(c, -2, -48);
      M.rivet(c, 8, -45);
      c.save();
      c.translate(9, -32);
      bellShape(c, 11, 0.65);
      c.restore();
      M.line(c, [[9, -31], [10, -25]], '#b5a375', 0.95);
    },
    cairn(c) {
      shadow(c, 16, 5.5);
      const rocks = [[-7, 1, 7, 5], [6, 2, 7, 5], [0, -2, 8, 6], [-4, -8, 6, 5],
        [4, -9, 7, 4.5], [0, -14, 6, 4.5], [0, -19, 4.6, 3]];
      for (const [i, [x, y, w, h]] of rocks.entries()) {
        M.stone(c, [[x - w, y], [x - w * 0.63, y - h], [x + w * 0.37, y - h * 0.96],
          [x + w, y - h * 0.2], [x + w * 0.6, y + h * 0.49], [x - w * 0.56, y + h * 0.52]], i + 37, stoneTones);
        M.line(c, [[x - w * 0.5, y - h * 0.54], [x + w * 0.21, y - h * 0.81]], '#c3c0a76e', 0.6);
      }
      M.iron(c, [[-3, -21], [0, -24], [4, -22], [2, -20]]);
      blob(c, 0, -22, 1.5, 0.6, '#c8ad73');
    },
    ledger(c) {
      shadow(c, 15, 5);
      M.stone(c, [[-12, -12], [0, -8], [0, 4], [-12, 0]], 23, woodTones);
      M.stone(c, [[0, -8], [12, -13], [12, -1], [0, 4]], 21, ['#806748', '#534231', '#2f2c23']);
      M.stone(c, [[-12, -12], [0, -18], [13, -13], [0, -7]], 27, woodTones);
      for (const x of [-8, 6]) {
        M.line(c, [[x, -12], [x, 1 + x * 0.2]], '#323a33', 2.3);
        M.rivet(c, x, -3);
      }
      path(c, [[-7, -15], [2, -19], [9, -15], [1, -11]], '#676c55', '#383f36', 0.9);
      path(c, [[-7, -15], [1, -11], [1, -9], [-7, -13]], '#a29775', '#5a5544', 0.6);
      M.line(c, [[-5, -16], [3, -12], [6, -13]], '#bbab79', 1.15);
      blob(c, 2, -14, 1.6, 0.85, '#8b5647');
    },
    book(c) {
      shadow(c, 15, 4.5);
      timber(c, [-9, 1], [9, 1], 4, 23);
      timber(c, [-5, 1], [-3, -24], 4.5, 31);
      timber(c, [6, 0], [2, -26], 4.5, 36);
      timber(c, [-5, -1], [4, -18], 2.7, 46);
      M.stone(c, [[-13, -22], [12, -26], [13, -34], [-13, -29]], 16, woodTones);
      M.rivet(c, -11, -24);
      M.rivet(c, 9, -27);
      for (const [x, y, light] of [[-11, -28, '#d7cbae'], [0, -31, '#e2d6b7']]) {
        path(c, [[x, y], [x + 10, y - 2], [x + 10, y - 8], [x, y - 5]],
          vgrad(c, y - 8, y, light, '#b8a98a'), '#554a39', 0.68);
        for (let i = 0; i < 3; i++)
          M.line(c, [[x + 1, y - 1.4 - i * 1.15], [x + 5 + i % 2, y - 2.4 - i * 1.15]], '#625541aa', 0.55);
      }
      path(c, [[5, -34], [6, -36], [6.7, -38], [7.6, -38.4], [8.4, -36.6], [9.5, -35]],
        '#ae9268', '#71553b', 0.55);
    },
    bell(c, big) {
      const s = big ? 1.5 : 1;
      c.save();
      c.scale(s, s);
      frameTimbers(c);
      c.save();
      c.translate(0, -14);
      bellShape(c, 42, big ? 0.92 : 0.57);
      for (let i = 0; i < 9; i++) {
        const x = -14 + i * 3.4, y = -9.5 - Math.abs(i - 4) * 0.55;
        M.line(c, [[x, y], [x + 0.3, y + 2.1], [x + 1.5, y + 1.6]], '#d4c695', 0.64);
      }
      c.restore();
      // The iron straps pin the cast crown into the oak headstock.
      timber(c, [-14, -56], [14, -55], 5.3, 62);
      for (const x of [-8, 7]) {
        M.iron(c, [[x - 1.4, -58], [x + 1.4, -58], [x + 1.7, -50], [x - 1.3, -50]]);
        M.rivet(c, x, -54);
      }
      c.restore();
    },
    beam(c) {
      c.save();
      c.scale(1.37, 1.5);
      frameTimbers(c, true);
      c.restore();
    },
    shards(c) {
      shadow(c, 24, 7);
      const chips = [[-12, 0, 0.5], [4, 2, -0.4], [12, -3, 1.2], [-3, -5, 2.1], [-16, -6, -1], [8, -8, 0.2]];
      for (const [i, [x, y, a]] of chips.entries()) {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        M.stone(c, [[-6, 1], [-2, -6 - i % 3 * 2], [5, -4], [7, 1], [1, 3]], 93 + i,
          ['#cab081', '#838c69', '#455f4d'], 0.6);
        path(c, [[-6, 1], [1, 2], [7, 0], [6, 2.6], [1, 4], [-6, 2]], css(shade(bronze, 0.65)), '#292d23', 0.55);
        M.line(c, [[-6, 0.8], [-1, 1], [5, -0.8]], '#dac08d', 0.8);
        blob(c, 0, -2.2, 3, 0.8, '#5e976fb0');
        c.restore();
      }
    },
    keypost(c) {
      shadow(c, 9, 4);
      M.stone(c, [[-6, 1], [-4, -4], [4, -4], [6, 1], [1, 4]], 57, stoneTones);
      timber(c, [0, 1], [-0.5, -40], 4.7, 34);
      timber(c, [-8, -38], [8, -40], 6, 37);
      M.rivet(c, -5, -38);
      M.rivet(c, 5, -39);
      c.beginPath();
      c.arc(0, -31, 3.5, 0, Math.PI * 2);
      c.strokeStyle = '#baa77b';
      c.lineWidth = 1.5;
      c.stroke();
      M.line(c, [[0, -28], [0.4, -17], [4, -17], [4, -18.5], [0.4, -18.5]], '#bca679', 1.6);
      M.line(c, [[0.4, -21], [3.1, -21]], '#84967a', 1.4);
      M.rivet(c, 0, -34);
    }
  };
  /** The cached painting for a quest object in its present state. */
  function objectSprite(o, g) {
    const kind = o.hmKind;
    if (kind === 'lamp') {
      const shut = g.flags.hm_side_lamps_choice === 'dark' || (!o.lit && !g.flags.hm_side_lamps_started);
      return sprite('lamp:' + (o.lit ? 'lit' : shut ? 'shut' : 'cold'), 44, 62, 16, 54, c => PAINT.lamp(c, !!o.lit, !o.lit && shut));
    }
    if (kind === 'bell') {
      const big = g.area === C.HALLOWMERE?.final;
      return sprite('bell:' + (big ? 1 : 0), big ? 96 : 64, big ? 122 : 84, big ? 48 : 32, big ? 108 : 74, c => PAINT.bell(c, big));
    }
    if (kind === 'beam') return sprite('beam', 80, 116, 40, 102, PAINT.beam);
    if (!PAINT[kind]) return null;
    return sprite(kind, 64, 76, 32, 62, PAINT[kind]);
  }
  C.hallowmereObjectSprite = objectSprite;
  C.hallowmereSprites = sprites;
  const oldObject = R.object;
  R.object = function (e) {
    if (!e.hmKind) return oldObject.call(this, e);
    const s = objectSprite(e, this.g);
    if (!s) return oldObject.call(this, e);
    blit(this.ctx, s);
    if (e.hmKind === 'lamp' && e.lit) {
      const t = this.g.time || 0,
        f = 0.85 + Math.sin(t * 7 + e.x) * 0.1;
      blob(this.ctx, 10, -34, 2.2 * f, 3 * f, 'rgba(255,236,170,0.95)');
    }
    // The witness bell sounds without being struck: a slow ring of light in the pit.
    if (e.hmKind === 'bell' && this.g.area === C.HALLOWMERE?.final && !this.g.flags.hm_ending) {
      const t = ((this.g.time || 0) % 3.2) / 3.2,
        c = this.ctx;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = `rgba(190,230,214,${0.34 * (1 - t)})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, -2, 18 + t * 54, (18 + t * 54) * 0.42, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  };
  // Lit lamps light the ground like the game's torches do.
  const light = R.light;
  if (light)
    R.light = function () {
      const g = this.g,
        c = this.ctx,
        lamps = g.objects.filter(o => o.hmKind === 'lamp' && o.lit);
      if (lamps.length) {
        c.save();
        c.globalCompositeOperation = 'screen';
        for (const t of lamps) {
          if (this.isEntityVisible && !this.isEntityVisible(t)) continue;
          const ground = this.screen(t.x, t.y),
            flame = this.screen(t.x, t.y, 34);
          if (ground.x < -150 || ground.x > this.W + 150 || ground.y < -100 || ground.y > this.H + 150) continue;
          const f = 1 + Math.sin(g.time * 6.1 + t.x) * 0.035,
            r = 104;
          c.save();
          c.translate(ground.x, ground.y);
          c.scale(1, 0.5);
          const pool = c.createRadialGradient(0, 0, 0, 0, 0, r * f);
          pool.addColorStop(0, '#d29c5530');
          pool.addColorStop(0.5, '#b8773022');
          pool.addColorStop(1, '#95591c00');
          c.fillStyle = pool;
          c.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
          c.restore();
          const halo = c.createRadialGradient(flame.x + 10, flame.y, 0, flame.x + 10, flame.y, 48 * f);
          halo.addColorStop(0, '#f7bd6330');
          halo.addColorStop(0.3, '#d88b3b18');
          halo.addColorStop(1, '#b36b2100');
          c.fillStyle = halo;
          c.fillRect(flame.x - 40, flame.y - 50, 100, 100);
        }
        c.restore();
      }
      return light.call(this);
    };
})();
