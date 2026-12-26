'use strict';
(() => {
  const C = globalThis.Cleric;
  // Area weights operate on premultiplied colours. A transparent texel can
  // contribute coverage, never a fringe colour. Halve large footprints before
  // the final fractional box pass, using equal-area bins even on odd sizes.
  function areaPass(src, sw, sh, dw, dh, premultiplied) {
    const out = new Float32Array(dw * dh * 4);
    const sx = sw / dw, sy = sh / dh, area = sx * sy;
    for (let y = 0; y < dh; y++) {
      const top = y * sy, bottom = Math.min(sh, (y + 1) * sy);
      for (let x = 0; x < dw; x++) {
        const left = x * sx, right = Math.min(sw, (x + 1) * sx);
        let r = 0, g = 0, b = 0, a = 0;
        for (let iy = Math.floor(top); iy < bottom; iy++) {
          const wy = Math.min(iy + 1, bottom) - Math.max(iy, top);
          for (let ix = Math.floor(left); ix < right; ix++) {
            const i = (iy * sw + ix) * 4, sa = src[i + 3];
            if (!sa) continue;
            const weight = wy * (Math.min(ix + 1, right) - Math.max(ix, left));
            const colourWeight = premultiplied ? weight : weight * sa / 255;
            r += src[i] * colourWeight;
            g += src[i + 1] * colourWeight;
            b += src[i + 2] * colourWeight;
            a += sa * weight;
          }
        }
        const i = (y * dw + x) * 4;
        out[i] = r / area;
        out[i + 1] = g / area;
        out[i + 2] = b / area;
        out[i + 3] = a / area;
      }
    }
    return out;
  }
  function area(src, sw, sh, w, h) {
    let premultiplied = false;
    while (sw > w * 2 || sh > h * 2) {
      const nw = Math.max(w, Math.ceil(sw / 2)), nh = Math.max(h, Math.ceil(sh / 2));
      src = areaPass(src, sw, sh, nw, nh, premultiplied);
      sw = nw;
      sh = nh;
      premultiplied = true;
    }
    const scaled = areaPass(src, sw, sh, w, h, premultiplied);
    const out = new Uint8ClampedArray(scaled.length);
    for (let i = 0; i < out.length; i += 4) {
      const a = scaled[i + 3];
      if (!a) continue;
      out[i] = scaled[i] * 255 / a;
      out[i + 1] = scaled[i + 1] * 255 / a;
      out[i + 2] = scaled[i + 2] * 255 / a;
      out[i + 3] = a;
    }
    return out;
  }

  const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  const limit = (v, max = 1) => Math.max(0, Math.min(v, max));
  function pixel(r, g, b, a, u, v) {
    const value = luma(r, g, b), distance = (value - 107) / 148;
    const contrast = value + (value - 107) * 0.18 * (1 - distance * distance);
    const light = contrast <= 105 ? contrast : 105 + 80 * (1 - Math.exp(-(contrast - 105) / 85));
    const hem = limit((v - 0.75) * 4) * 0.30;
    const lit = light * (1 - hem) * (1 + (0.5 - u) * 0.10);
    return [
      limit(lit + (r - value) * 0.9 * (1 - hem) - 4 * hem, 255),
      limit(lit + (g - value) * 0.9 * (1 - hem), 255),
      limit(lit + (b - value) * 0.9 * (1 - hem) + 8 * hem, 255),
      a
    ];
  }
  // Repaint high and low edges after resampling. A mark occupies at least one
  // displayed pixel, and opaque neighbours keep it inside the painted material.
  function wear(pixels, p, x, y, w, h, id) {
    const row = w * 4;
    const at = i => luma(pixels[i], pixels[i + 1], pixels[i + 2]);
    const value = at(p);
    const topLeft = (at(p - 4) + at(p - row)) * 0.5;
    const bottomRight = (at(p + 4) + at(p + row)) * 0.5;
    const relief = Math.max(-13, Math.min(16, (bottomRight - topLeft) * 0.37));
    const red = pixels[p], green = pixels[p + 1], blue = pixels[p + 2];
    if (id === 'hero' && value > 100 && green > blue + 7) {
      // The seam on the lower tabard follows the slant of the front fold.
      const across = x - Math.round(w * 0.55), along = y - Math.round(h * 0.71);
      if (Math.abs(across) <= 5) {
        const stitch = along + Math.floor(across / 3);
        if (stitch === 0) return relief - 32;
        if (stitch === -1 && (x % 3) !== 0) return relief + 31;
      }
    }
    if (y < h * 0.27 || y > h * 0.94 || value < 42 || value > 158) return relief;

    const seam = Math.floor(y / 6), u = x + (seam & 1) * 3;
    const tile = Math.imul(Math.floor(u / 7) + 1, 23) ^ Math.imul(seam + 1, 41);
    if ((tile & 7) > 4 || Math.abs(topLeft - bottomRight) > 36) return relief;
    const dx = u % 7, dy = y % 6;

    // Warm armour and worn tools catch a small glint beside their dents.
    if (id !== 'folk' && red > blue + 23 && green > blue + 10 && value > 88) {
      if (dx <= 1 && dy === 2) return relief + 30;
      if ((dx === 2 || dx === 3) && dy === 3) return relief - 27;
    } else if (id === 'hero' && red - blue < 21 && value < 94) {
      // Short, staggered arcs on the dark steel under the plate.
      if ((dx === 1 && dy === 1) || (dx === 2 && dy === 0)) return relief + 24;
      if ((dx === 2 || dx === 3) && dy === 2) return relief - 20;
    } else {
      // A broken thread with a lit end and the darker weave underneath.
      if (dx <= 2 && dy === 2 - (dx >> 1)) return relief + 14;
      if (dx > 0 && dx < 4 && dy === 3) return relief - 15;
    }
    return relief;
  }
  function grade(pixels, w, h, { flip = false, inset = 1, id = 'actor', linen = true, outdoor = false, groundLuma } = {}) {
    const stride = w + inset * 2, rows = h + inset * 2;
    const out = new Uint8ClampedArray(stride * rows * 4);
    const lift = groundLuma === undefined ? 1 : limit((60 - groundLuma) / 18);
    const darken = outdoor ? 1 - lift : 0;
    const alpha = (x, y) => x < 0 || x >= w || y < 0 || y >= h ? 0 :
      pixels[(y * w + (flip ? w - 1 - x : x)) * 4 + 3] / 255;
    for (let y = -inset; y < h + inset; y++)
      for (let x = -inset; x < w + inset; x++) {
        const a = alpha(x, y), i = ((y + inset) * stride + x + inset) * 4;
        const top = alpha(x, y - 1), left = alpha(x - 1, y);
        const bottom = alpha(x, y + 1), right = alpha(x + 1, y);
        const behind = Math.max(top, left), ahead = Math.max(bottom, right);
        const outer = Math.max(behind, ahead);
        if (a < 0.08 && outer < 0.5) continue;
        const ink = a < 0.5 && outer >= 0.5 ? (behind > ahead ? 0.75 : 0.45) * outer * (1 + darken * 0.3) : 0;
        if (!a) {
          if (ink) {
            out[i] = 10;
            out[i + 1] = 7;
            out[i + 2] = 5;
            out[i + 3] = ink * 255;
          }
          continue;
        }
        const sourceX = flip ? w - 1 - x : x;
        const p = (y * w + sourceX) * 4;
        let r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
        if (id === 'folk') [r, g, b] = folkFrame(r, g, b, y / h);
        if (id === 'hero' && linen && C.LookArt?.worldLinen) [r, g, b] = C.LookArt.worldLinen(r, g, b);
        [r, g, b] = pixel(r, g, b, 255, (x + 0.5) / w, (y + 0.5) / h);
        const normal = (right + bottom - left - top) / Math.max(1, 4 - top - left - right - bottom);
        const rim = Math.max(0, normal) * 0.22, shade = 1 + Math.min(0, normal) * 0.25;
        r = (r + (216 - r) * rim) * shade;
        g = (g + (176 - g) * rim) * shade;
        b = (b + (128 - b) * rim) * shade;
        if (h >= 40 && a > 0.94 && top > 0.94 && left > 0.94 && bottom > 0.94 && right > 0.94) {
          const mark = wear(pixels, p, sourceX, y, w, h, id);
          r += mark * 1.07;
          g += mark;
          b += mark * 0.87;
        }
        if (outdoor) {
          const sky = Math.max(0, normal);
          const fill = 12 + luma(r, g, b) * 0.24;
          const silhouette = 1 - darken * (0.24 + sky * 0.18);
          r = r * silhouette + lift * (fill + sky * 7);
          g = g * silhouette + lift * (fill + sky * 16);
          b = b * silhouette + lift * (fill + sky * 23);
        }
        const excess = Math.max(0, luma(r, g, b) - 184.5);
        // Keep subpixel details such as blades and whiskers over the ink.
        const coverage = a >= 0.5 ? 1 : a + (1 - a) * ink;
        const colour = a >= 0.5 ? 1 : a / coverage;
        out[i] = 10 + (Math.max(0, r - excess) - 10) * colour;
        out[i + 1] = 7 + (Math.max(0, g - excess) - 7) * colour;
        out[i + 2] = 5 + (Math.max(0, b - excess) - 5) * colour;
        out[i + 3] = coverage * 255;
      }
    return out;
  }

  // Keep the existing role tints and hit flashes in the cached frames as well.
  function applyTone(pixels, tone) {
    for (const [, effect, amount] of tone.matchAll(/([\w-]+)\((-?[\d.]+)(?:deg)?\)/g)) {
      const n = Number(amount), cs = Math.cos(n * Math.PI / 180), sn = Math.sin(n * Math.PI / 180);
      for (let i = 0; i < pixels.length; i += 4) {
        if (!pixels[i + 3]) continue;
        const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
        const y = r * 0.213 + g * 0.715 + b * 0.072;
        switch (effect) {
          case 'brightness':
            pixels[i] = r * n;
            pixels[i + 1] = g * n;
            pixels[i + 2] = b * n;
            break;
          case 'contrast':
            pixels[i] = (r - 127.5) * n + 127.5;
            pixels[i + 1] = (g - 127.5) * n + 127.5;
            pixels[i + 2] = (b - 127.5) * n + 127.5;
            break;
          case 'saturate':
            pixels[i] = y + (r - y) * n;
            pixels[i + 1] = y + (g - y) * n;
            pixels[i + 2] = y + (b - y) * n;
            break;
          case 'sepia':
            pixels[i] = r + (r * .393 + g * .769 + b * .189 - r) * n;
            pixels[i + 1] = g + (r * .349 + g * .686 + b * .168 - g) * n;
            pixels[i + 2] = b + (r * .272 + g * .534 + b * .131 - b) * n;
            break;
          case 'hue-rotate':
            pixels[i] = y + (r - y) * cs + (b - y) * sn;
            pixels[i + 1] = y + (g - y) * cs + (r * .143 + g * .140 - b * .283) * sn;
            pixels[i + 2] = y + (b - y) * cs + (y - r) * sn;
            break;
        }
      }
    }
  }
  // Each source owns its keys. The global LRU holds only those entries' maps,
  // so eviction can drop an old look without keeping its source canvas alive.
  const lowMem = !!globalThis.__ios12;
  const sourceFrames = new WeakMap(), unreadable = new WeakSet(), lru = new Map(), frameLimit = lowMem ? 96 : 400;
  const canGrade = typeof ImageData === 'function';
  let builds = 0, started = 0, misses = 0;
  function frame(sourceCanvas, rect, drawW, drawH, opts = {}) {
    if (!canGrade || !sourceCanvas || unreadable.has(sourceCanvas)) return null;
    const { x, y, w, h } = rect;
    const { flip = false, id = 'actor', linen = true, outdoor = false, groundLuma, tone = '', flash = '' } = opts;
    const scale = opts.scale > 1.05 ? opts.scale : 1,
      rasterW = Math.min(w, Math.ceil(drawW * scale)), rasterH = Math.min(h, Math.ceil(drawH * scale)),
      inset = Math.min(opts.inset ?? 1, (Math.min(rasterW, rasterH) - 1) >> 1);
    const baseKey = [x, y, w, h, drawW, drawH, scale, flip, id, inset, linen, outdoor, outdoor ? groundLuma : '', tone].join(':');
    const key = flash ? baseKey + ':' + flash : baseKey;
    let frames = sourceFrames.get(sourceCanvas);
    const cached = frames?.get(key);
    if (cached) {
      lru.delete(cached);
      lru.set(cached, frames);
      return cached.canvas;
    }
    misses++;
    // Outdoor packs can reveal several graded frames on the same animation tick.
    const buildLimit = outdoor ? 4 : 2, timeLimit = outdoor ? 7 : 5;
    if (builds >= buildLimit || (builds && performance.now() - started > timeLimit))
      return flash ? frames?.get(baseKey)?.canvas ?? null : null;
    if (!builds++) {
      started = performance.now();
      requestAnimationFrame(() => { builds = 0; });
    }
    let data;
    try {
      const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
      data = ctx.getImageData(x, y, w, h).data;
    } catch (error) {
      if (error.name !== 'SecurityError') throw error;
      unreadable.add(sourceCanvas);
      return null;
    }
    const bw = rasterW - inset * 2, bh = rasterH - inset * 2;
    const output = grade(area(data, w, h, bw, bh), bw, bh, { flip, id, inset, linen, outdoor, groundLuma });
    if (flash || tone) applyTone(output, flash || tone);
    const canvas = document.createElement('canvas');
    canvas.width = rasterW;
    canvas.height = rasterH;
    canvas.getContext('2d').putImageData(new ImageData(output, rasterW, rasterH), 0, 0);
    if (!frames) sourceFrames.set(sourceCanvas, frames = new Map());
    const entry = { canvas, key };
    frames.set(key, entry);
    lru.set(entry, frames);
    if (lru.size > frameLimit) {
      const oldest = lru.keys().next().value;
      lru.get(oldest).delete(oldest.key);
      lru.delete(oldest);
      try { oldest.canvas.width = 0; oldest.canvas.height = 0; } catch {}
    }
    return canvas;
  }
  C.ActorGrade = { area, pixel, grade, frame, stats: () => ({ misses, cached: lru.size }) };

  const actorScale = c => Math.abs(c.getTransform?.()?.a ?? 1);
  function drawGraded(c, canvas, q, flip) {
    // Preserve the measured baseline and centre when the size rounds to pixels.
    const w = Math.round(q.w) + 2, h = Math.round(q.h) + 2,
      left = flip ? -q.x - q.w : q.x;
    c.imageSmoothingEnabled = true;
    c.drawImage(canvas, left + (q.w - w) / 2, q.y + q.h - h + 1, w, h);
  }
  function drawSource(c, image, rect, q, flip) {
    if (flip) c.scale(-1, 1);
    // Cold frames still filter on draw while the per-frame build budget refills.
    if (canGrade) c.imageSmoothingEnabled = true;
    c.drawImage(image, rect.x, rect.y, rect.w, rect.h, q.x, q.y, q.w, q.h);
  }
  function cropRect(r) {
    return r.isolatedImage ? { x: 0, y: 0, w: r.w, h: r.h } : r;
  }

  if (!C.Renderer) return;
  // v0.24 audit: the shared plates (plates.js loads first in the page; Node suites may not).
  if (!globalThis.Cleric?.Plates && typeof require === 'function') require('./plates.js');
  const R = C.Renderer.prototype;
  const atlases = {};
  const actorAtlases = new Set(['hero_walk', 'hero_combat', 'monster_walk', 'boss_walk',
    'village_idle', 'villagers', 'people', 'corpses', 'corpse_beasts']);
  for (const [id, layout] of Object.entries(C.ART_LAYOUTS)) {
    const image = new Image();
    atlases[id] = { image, ...layout, regions: [], ready: false };
    image.onload = () => {
      const a = atlases[id];
      const scale = lowMem ? 0.5 : 1;
      const w = Math.max(1, Math.round(image.width * scale));
      const h = Math.max(1, Math.round(image.height * scale));
      const isActor = actorAtlases.has(id);
      const keepCanvas = isActor || lowMem;
      const needScan = !a.measured;
      let can = null, ctx = null;
      if (keepCanvas || needScan) {
        can = document.createElement('canvas');
        can.width = w;
        can.height = h;
        ctx = can.getContext('2d', { willReadFrequently: true });
        if (scale < 1) ctx.imageSmoothingEnabled = true;
        ctx.drawImage(image, 0, 0, w, h);
      }
      if (keepCanvas) {
        can.complete = true;
        can.naturalWidth = w;
        can.naturalHeight = h;
        if (image._src) can._src = image._src;
        a.image = can;
        if (isActor) a.canvas = can;
        image.onload = image.onerror = null;
        if (typeof location !== 'undefined') { try { image.src = ''; } catch {} }
      }
      const srcImg = a.image;
      if (a.measured) {
        a.regions = a.measured.map(r => {
          const region = scale === 1 ? { ...r } : {
            ...r,
            x: Math.round(r.x * scale),
            y: Math.round(r.y * scale),
            w: Math.max(1, Math.round(r.w * scale)),
            h: Math.max(1, Math.round(r.h * scale)),
            anchorX: r.anchorX !== undefined ? r.anchorX * scale : undefined,
            anchorY: r.anchorY !== undefined ? r.anchorY * scale : undefined,
            unitHeight: r.unitHeight !== undefined ? r.unitHeight * scale : undefined,
            faceX: r.faceX !== undefined ? r.faceX * scale : undefined,
            contacts: r.contacts ? r.contacts.map(([cx, cy]) => [cx * scale, cy * scale]) : undefined,
            exclude: r.exclude ? r.exclude.map(e => ({
              x: Math.round(e.x * scale),
              y: Math.round(e.y * scale),
              w: Math.max(1, Math.round(e.w * scale)),
              h: Math.max(1, Math.round(e.h * scale))
            })) : undefined
          };
          if (region.exclude?.length) {
            const crop = document.createElement('canvas');
            crop.width = region.w;
            crop.height = region.h;
            const c = crop.getContext('2d', { willReadFrequently: true });
            c.drawImage(srcImg, region.x, region.y, region.w, region.h, 0, 0, region.w, region.h);
            for (const e of region.exclude) c.clearRect(e.x - region.x, e.y - region.y, e.w, e.h);
            region.isolatedImage = crop;
          }
          return region;
        });
        a.ready = true;
        return;
      }
      for (let n = 0; n < a.cols * a.rows; n++) {
        const cell = C.spriteCell(a, n, w, h),
          sx = Math.floor(cell.x),
          sy = Math.floor(cell.y),
          cw = Math.floor(cell.w),
          ch = Math.floor(cell.h),
          px = ctx.getImageData(sx, sy, cw, ch).data;
        let l = cw,
          r = 0,
          t = ch,
          b = 0;
        for (let y = 0; y < ch; y++)
          for (let x = 0; x < cw; x++)
            if (px[(y * cw + x) * 4 + 3] > 110) {
              l = Math.min(l, x);
              r = Math.max(r, x);
              t = Math.min(t, y);
              b = Math.max(b, y);
            }
        a.regions.push({
          x: sx + l,
          y: sy + t,
          w: r - l + 1,
          h: b - t + 1,
          anchorX: cell.anchorX,
          anchorY: cell.anchorY,
          unitHeight: cell.unitHeight
        });
      }
      if (!keepCanvas && can) {
        can.width = 0;
        can.height = 0;
      }
      a.ready = true;
    };
    // v0.24 fix pass: a sheet that fails to load (a slow disk, a packaged build
    // still unpacking) is asked for again rather than leaving the flat legacy
    // shapes on screen; until it arrives its objects are simply not drawn.
    let tries = 0;
    image.onerror = () => {
      if (++tries > 4) return;
      setTimeout(() => (image.src = 'assets/' + layout.file + '?retry=' + tries), 400 * tries);
    };
    if (!globalThis.ClericBoot?.deferArt?.(image, 'assets/' + layout.file)) image.src = 'assets/' + layout.file;
  }
  // v0.25: the painted kind of the foe being drawn (set by R.actor round its one call).
  let foeKind = null;
  function sprite(c, id, n, height, x = 0, y = 0, flip = false, alpha = 1, look = null, gradeOptions = {}) {
    const foe = foeKind;
    const a = atlases[id];
    let r = a?.regions[n];
    if (!a?.ready || !r) return false;
    // v0.24: the cleric's look is painted onto the cloth of a copy of the sheet.
    // While that copy is not ready (or cannot be made: a tainted canvas, a failed
    // decode) the sheet is drawn as painted, untinted; never with a whole-figure
    // filter (v0.24 fix pass).
    let painted = null;
    // v0.25: a Hallowmere foe is drawn from its own painted sheet (hallowmere-art.js),
    // whose cells have room for what is painted on top. If no painted copy can be
    // made the borrowed figure is drawn as painted; never tinted, never a flat shape.
    const own = foe ? C.FoeArt?.frame(id, a, n, foe) : null;
    if (own) {
      painted = own.image;
      r = own.region;
    } else if (look && !r.isolatedImage)
      try {
        painted = C.LookArt?.sheet(id, a.image, look) || null;
      } catch {
        painted = null;
      }
    const q = C.spritePlacement(r, height, flip);
    c.save();
    c.globalAlpha *= alpha;
    c.translate(x, y);
    const hero = id === 'hero_walk' || id === 'hero_combat';
    const rect = cropRect(r), image = r.isolatedImage || painted || a.image;
    if (hero || id === 'monster_walk' || id === 'boss_walk' || gradeOptions.outdoor || gradeOptions.tone) {
      const id = hero ? 'hero' : 'actor';
      const canvas = C.ActorGrade.frame(r.isolatedImage || painted || a.canvas, rect,
        Math.round(q.w) + 2, Math.round(q.h) + 2,
        { ...gradeOptions, flip, id, linen: !look || look.dye === 'linen' || !painted, scale: actorScale(c) });
      if (canvas) drawGraded(c, canvas, q, flip);
      else drawSource(c, image, rect, q, flip);
    } else {
      if (flip) c.scale(-1, 1);
      c.drawImage(image, rect.x, rect.y, rect.w, rect.h, q.x, q.y, q.w, q.h);
    }
    c.restore();
    return true;
  }
  const contactStamps = new Map();
  function contactShape(c, x, y, rx, ry, kind) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    if (kind === 'body') {
      gr.addColorStop(0, 'rgba(5,9,4,0.55)');
      gr.addColorStop(0.5, '#05090453');
      gr.addColorStop(1, '#080b0700');
    } else {
      gr.addColorStop(0, kind === 'lifted' ? '#05090435' : '#050904d0');
      gr.addColorStop(0.45, kind === 'lifted' ? '#05090418' : '#05090485');
      gr.addColorStop(1, '#05090400');
    }
    c.fillStyle = gr;
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  function contactInk(c, x, y, rx, ry, kind) {
    if (!canGrade) {
      contactShape(c, x, y, rx, ry, kind);
      return;
    }
    let stamp = contactStamps.get(kind);
    if (!stamp) {
      stamp = document.createElement('canvas');
      stamp.width = 64;
      stamp.height = 24;
      contactShape(stamp.getContext('2d'), 32, 12, 32, 12, kind);
      contactStamps.set(kind, stamp);
    }
    c.drawImage(stamp, x - rx, y - ry, rx * 2, ry * 2);
  }
  function contactShadow(c, id, n, height, flip) {
    const r = atlases[id]?.regions[n];
    if (!r) return false;
    const body = height * 0.205;
    if (!r.contacts?.length) {
      contactInk(c, 3, 1.5, body, body * 0.29, 'body');
      return true;
    }
    const q = C.spritePlacement(r, height, flip);
    let centre = 0, lowest = -Infinity;
    for (const [x, y] of q.contacts) {
      centre += x;
      lowest = Math.max(y, lowest);
    }
    contactInk(c, centre / q.contacts.length + 3, lowest + 1.5, body, body * 0.29, 'body');
    for (const [x, y] of q.contacts) {
      const lifted = lowest - y > 2.5;
      const radius = height * (lifted ? 0.043 : 0.057);
      contactInk(c, x, y + 0.45, radius, radius * 0.34, lifted ? 'lifted' : 'grounded');
    }
    return true;
  }
  function poly(c, pts, fill, stroke) {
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
  const random = (x, y, s = 0) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.3) * 43758.5453;
    return n - Math.floor(n);
  };
  const oldActor = R.actor,
    oldObject = R.object,
    oldRender = R.render,
    oldProp = R.prop;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  // Keep each person's in-world appearance and conversation portrait in sync.
  // The first atlas depicts the original residents standing, not mid-stride.
  const idlePeople = {
    st_lysa: 0,
    nella: 1,
    mara: 2,
    hester: 3,
    tomas: 4,
    rowan: 5,
    elian: 6,
    branna: 7
  };
  const otherPeople = {
    st_prior: 4,
    st_ward_corven: 4,
    st_traveller: 0,
    st_knight: 7,
    st_council: 2,
    st_household: 3,
    st_healer: 6,
    st_predecessor: 6,
    ab_family: 2,
    ab_pilgrim: 3,
    ab_miner: 0,
    ab_merchant: 2,
    ab_abbess: 6,
    ub_gatekeeper: 7,
    ub_survivor: 2,
    ub_keeper: 5,
    ub_captain: 7,
    ub_city_witness: 1,
    ub_marsh_guide: 3,
    ub_sailor: 0,
    ub_magistrate: 4,
    ub_farmer: 2,
    ub_woodward: 5,
    ub_archivist: 1,
    ub_fisher: 3,
    ub_patroller: 7,
    ub_returnee: 6
  };
  function npcAppearance(id) {
    // Everyone who is not a villager of the two sheets above has a figure of their own
    // (cast.js). The table below stands in only until that sheet is loaded.
    if (C.CAST_FRAMES && Object.hasOwn(C.CAST_FRAMES, id) && atlases.cast?.ready)
      return { atlas: 'cast', frame: C.CAST_FRAMES[id] };
    const art = C.NPCS[id]?.art;
    if (Object.hasOwn(idlePeople, id)) return { atlas: 'village_idle', frame: idlePeople[id] };
    if (Object.hasOwn(otherPeople, id)) return { atlas: 'villagers', frame: otherPeople[id] };
    if (art?.atlas === 'people' && art.frame < 4) return { atlas: 'villagers', frame: 0 };
    return art || { atlas: 'people', frame: 4 };
  }
  C.npcAppearance = npcAppearance;

  function folkFrame(r, g, b, v) {
    const value = luma(r, g, b);
    const skin = limit((r - g - 13) / 22) * limit((g - b - 5) / 13) * limit((value - 72) / 40);
    const wash = (0.06 + limit((v - 0.2) * 6) * 0.04) * (1 - skin * 0.7);
    return [
      r + (value - r) * wash + skin * 7,
      g + (value - g) * wash + skin * 4,
      b + (value - b) * wash + skin * 3
    ];
  }
  function drawFolk(c, id, n, height, flip, gradeOptions) {
    const a = atlases[id], r = a.regions[n], q = C.spritePlacement(r, height);
    const rect = cropRect(r);
    const canvas = C.ActorGrade.frame(r.isolatedImage || a.canvas, rect,
      Math.round(q.w) + 2, Math.round(q.h) + 2, { ...gradeOptions, flip, id: 'folk', scale: actorScale(c) });
    if (canvas) drawGraded(c, canvas, q, flip);
    else drawSource(c, r.isolatedImage || a.image, rect, q, flip);
  }
  /** v0.24 vegetation: true once an atlas (e.g. 'props', the two original trees) has loaded. */
  C.atlasReady = id => !!atlases[id]?.ready;
  C.LOOT_COLORS = { common: '#c5b99a', uncommon: '#91b784', rare: '#8bb5da', relic: '#e0ba68' };
  // Ground geometry shares the combat world's distances, including rounded line ends.
  C.hazardOutline = function (h) {
    const circle = (x, y, r, start = 0, end = Math.PI * 2, count = 36) =>
      Array.from({ length: count + 1 }, (_, i) => {
        const a = start + ((end - start) * i) / count;
        return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
      });
    if (h.kind === 'cone')
      return {
        outer: [{ x: h.x, y: h.y }, ...circle(h.x, h.y, h.r, h.face - h.arc, h.face + h.arc, 24)],
        holes: []
      };
    if (h.kind === 'line') {
      const a = Math.atan2(h.ty - h.y, h.tx - h.x);
      return {
        outer: [
          ...circle(h.tx, h.ty, h.r, a - Math.PI / 2, a + Math.PI / 2, 12),
          ...circle(h.x, h.y, h.r, a + Math.PI / 2, a + Math.PI * 1.5, 12)
        ],
        holes: []
      };
    }
    return {
      outer: circle(h.x, h.y, h.r),
      holes: h.kind === 'ring' ? [circle(h.x, h.y, h.inner || 0)] : []
    };
  };
  R.hazard = function (h) {
    const c = this.ctx,
      geometry = C.hazardOutline(h),
      progress = clamp(1 - h.left / Math.max(0.001, h.total)),
      col = h.color || '#cd8e63';
    c.save();
    c.globalAlpha = h.done ? clamp((0.4 + h.left) / 0.4) * 0.5 : 1;
    c.fillStyle = col + (h.done ? '30' : progress > 0.8 ? '32' : '18');
    c.strokeStyle = col;
    c.lineWidth = h.done ? 2.4 : 1.2 + progress * 0.8;
    c.beginPath();
    for (const points of [geometry.outer, ...geometry.holes]) {
      points.forEach((q, i) => {
        const s = this.screen(q.x, q.y);
        if (i) c.lineTo(s.x, s.y);
        else c.moveTo(s.x, s.y);
      });
      c.closePath();
    }
    c.fill('evenodd');
    c.stroke();
    if (!h.done) {
      const q =
          h.kind === 'line'
            ? { x: h.x + (h.tx - h.x) * progress, y: h.y + (h.ty - h.y) * progress }
            : { x: h.x, y: h.y },
        s = this.screen(q.x, q.y);
      c.fillStyle = col;
      c.globalAlpha = 0.4 + progress * 0.5;
      c.beginPath();
      c.ellipse(s.x, s.y, 2 + progress * 2, 1 + progress, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };
  // Match named foes by their visible behavior, and keep beasts distinct.
  C.corpseAppearance = function (type) {
    const frames = {
      shambler: 0,
      guard: 1,
      sealer: 2,
      fire: 2,
      listener: 3,
      watcher: 3,
      corven: 3,
      candle: 3,
      warden: 4,
      drowned: 4,
      quarry: 4,
      matron: 5,
      miller: 6,
      saint: 7
    };
    return type === 'rat' || type === 'hound'
      ? { atlas: 'corpse_beasts', frame: type === 'rat' ? 0 : 1 }
      : { atlas: 'corpses', frame: frames[type] ?? 0 };
  };
  function drawCorpseSprite(c, height, flip, e) {
    const { atlas, frame } = C.corpseAppearance(e.type),
      a = atlases[atlas],
      r = a?.regions[frame];
    if (!a?.ready || !r) return false;
    const width = height * (e.type === 'rat' ? 0.47 : e.type === 'hound' ? 0.68 : 0.78),
      h = (width * r.h) / r.w;
    const rect = cropRect(r), q = { x: -width / 2, y: -h * 0.62, w: width, h };
    const canvas = C.ActorGrade.frame(r.isolatedImage || a.canvas, rect,
      Math.round(width) + 2, Math.round(h) + 2, { flip, scale: actorScale(c) });
    c.save();
    if (canvas) drawGraded(c, canvas, q, flip);
    else drawSource(c, r.isolatedImage || a.image, rect, q, flip);
    c.restore();
    return true;
  }
  function corpse(c, id, n, height, flip, e) {
    if (drawCorpseSprite(c, height, flip, e)) return;
    // Render a compact body on the floor, rather than shearing an upright figure into a standing-looking card.
    const scale = height / 77,
      bone = ['guard', 'warden', 'quarry', 'saint', 'drowned'].includes(e.type),
      wood = e.type === 'matron',
      robe = ['listener', 'watcher', 'fire', 'sealer', 'corven', 'candle', 'saint'].includes(
        e.type
      ),
      seed = (e.x || 0) * 7 + (e.y || 0) * 13;
    c.save();
    c.scale(scale, scale);
    c.rotate((random(seed, 4) - 0.5) * 0.5);
    if (flip) c.scale(-1, 1);
    c.fillStyle = bone ? '#131511a8' : wood ? '#1e2116b0' : '#311b17aa';
    c.beginPath();
    c.ellipse(0, 2, 23, 7, -0.12, 0, Math.PI * 2);
    c.fill();
    const cloth = wood
      ? '#424831'
      : e.type === 'sealer' || e.type === 'miller'
        ? '#52372f'
        : e.type === 'watcher'
          ? '#3c3d49'
          : robe
            ? '#454238'
            : '#4a493a';
    poly(
      c,
      [
        [-17, 2],
        [-12, -5],
        [-3, -8],
        [7, -5],
        [14, 0],
        [18, 5],
        [7, 6],
        [-2, 3],
        [-11, 6]
      ],
      cloth,
      '#22251b'
    );
    c.lineWidth = 1;
    c.strokeStyle = wood ? '#6b6346' : '#716654';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(-8 + i * 4, -4);
      c.lineTo(-3 + i * 4, 2);
      c.lineTo(-9 + i * 5, 4);
      c.stroke();
    }
    if (wood) {
      c.lineWidth = 2;
      c.strokeStyle = '#74684b';
      for (const [x, y] of [
        [-24, -5],
        [-23, 8],
        [22, 7],
        [17, -8]
      ]) {
        c.beginPath();
        c.moveTo(x * 0.35, 0);
        c.lineTo(x * 0.7, y * 0.6);
        c.lineTo(x, y);
        c.stroke();
      }
    } else {
      c.fillStyle = bone ? '#8c8873' : '#81745f';
      c.beginPath();
      c.ellipse(-15, -3, 4.7, 3.6, -0.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#27271e';
      c.fillRect(-18, -4, 2, 1.5);
      c.fillRect(-14, -5, 2, 1.5);
      c.lineWidth = bone ? 2 : 3;
      c.strokeStyle = bone ? '#8b8870' : '#665c49';
      for (const pts of [
        [
          [8, 0],
          [15, -1],
          [20, 3]
        ],
        [
          [5, 3],
          [12, 6],
          [19, 6]
        ],
        [
          [-5, -4],
          [-3, -10],
          [5, -8]
        ]
      ]) {
        c.beginPath();
        pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
      }
      if (bone) {
        c.strokeStyle = '#9b957d';
        c.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.moveTo(-7 + i * 3, -4);
          c.lineTo(-3 + i * 3, 1);
          c.stroke();
        }
      }
    }
    if (e.type === 'guard' || e.type === 'warden' || e.type === 'quarry') {
      c.fillStyle = '#444b43';
      c.strokeStyle = '#8b7b55';
      c.beginPath();
      c.ellipse(4, 5, 8, 3.6, 0.15, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#847456';
      c.fillRect(3, 4, 2, 2);
    }
    c.restore();
  }
  function attackCue(c, e, height, face) {
    const wind = e.state === 'windup' ? clamp(1 - e.wind / Math.max(0.01, e.windTotal || 1)) : 0,
      attack = clamp((e.attack || 0) / 0.22),
      sx = Math.cos(face) - Math.sin(face),
      sy = (Math.cos(face) + Math.sin(face)) * 0.5,
      len = Math.hypot(sx, sy) || 1,
      dx = sx / len,
      dy = sy / len;
    if (e.state === 'windup') {
      const magic = [
          'listener',
          'watcher',
          'fire',
          'sealer',
          'corven',
          'saint',
          'matron',
          'candle',
          'drowned'
        ].includes(e.type),
        x = dx * height * 0.18,
        y = -height * 0.58 + dy * height * 0.12;
      c.strokeStyle = magic ? '#dac28c' : '#b6aa8a';
      c.fillStyle = magic ? '#d6b680' : '#908d77';
      c.lineWidth = 1.5;
      if (magic) {
        c.globalAlpha = 0.45 + wind * 0.5;
        c.beginPath();
        c.arc(x, y, 2 + wind * 5, 0, Math.PI * 2);
        c.stroke();
        c.fillRect(x - 1, y - 1, 2, 2);
      } else {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - dx * height * 0.12, y - height * (0.12 + wind * 0.12));
        c.stroke();
      }
    }
    if (attack > 0) {
      c.globalAlpha = attack * 0.7;
      c.strokeStyle = e.type === 'matron' ? '#adc18d' : '#d4c19c';
      c.lineWidth = e.boss ? 2.3 : 1.4;
      c.beginPath();
      c.moveTo(dx * height * 0.12, -height * 0.57 + dy * height * 0.12);
      c.quadraticCurveTo(
        dx * height * 0.42,
        -height * 0.56 + dy * height * 0.3,
        dx * height * 0.52,
        -height * 0.46 + dy * height * 0.4
      );
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  /**
   * Draws a ground ring under a combatant so the paladin and each enemy stay
   * distinct in a melee: gold for the paladin, dull red for enemies (brighter
   * once they are fighting), gold for elites. While an enemy winds up an
   * attack, a contracting red ring warns that the blow is about to land.
   */
  function combatRing(c, e, hero) {
    const boss = !!e.boss,
      rx = boss ? 30 : 17,
      ry = rx * 0.42;
    let color = '#e8cf8f',
      alpha = 0.35;
    if (!hero) {
      color = e.elite ? '#e0bd62' : '#d0533c';
      alpha = e.active ? 0.85 : 0.45;
    }
    c.save();
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = boss ? 2.5 : hero ? 1.1 : 1.75;
    c.beginPath();
    c.ellipse(0, 1, rx, ry, 0, 0, Math.PI * 2);
    c.globalAlpha = alpha * 0.16;
    c.fill();
    c.globalAlpha = alpha;
    c.stroke();
    if (!hero && e.state === 'windup') {
      const progress = clamp(1 - e.wind / Math.max(0.01, e.windTotal || 1));
      if (progress > 0.5) {
        const t = (progress - 0.5) / 0.5,
          wx = rx + 9 * (1 - t);
        c.globalAlpha = 0.3 + 0.6 * t;
        c.strokeStyle = '#ff5a36';
        c.lineWidth = 2.25;
        c.beginPath();
        c.ellipse(0, 1, wx, wx * 0.42, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }
  /** Framed enemy health bar drawn above the sprite; colour warms as health drops. */
  function enemyHealthBar(c, e, height) {
    const w = 40,
      h = 5,
      x = -w / 2,
      y = -height - 10,
      ratio = clamp(e.hp / e.maxHP);
    // v0.24 audit: the shared bronze-framed gauge (was a flat bar).
    C.Plates.gauge(c, x, y, w, h, ratio, { kind: 'health', elite: e.elite });
  }
  R.actor = function (e) {
    const visualType = e.behavior || e.type,
      visual = e.behavior ? { ...e, type: visualType } : e;
    const c = this.ctx,
      g = this.g,
      p = g.player,
      npc = visualType === 'npc',
      hero = visualType === 'player' || visualType === 'decoy',
      face =
        hero && p.attack > 0
          ? p.attackFace +
            (p.meleeKind === 'whirlwind'
              ? Math.max(0, Math.min(1, (1 - p.attack / p.attackTotal - 0.1) / 0.8)) * Math.PI * 2
              : 0)
          : e.state === 'windup' || e.attack > 0
            ? (e.attackFace ?? e.face ?? 0)
            : e.face || 0,
      back = Math.cos(face) + Math.sin(face) < -0.15;
    if (!npc && visualType !== 'decoy' && !(e.hp !== undefined && e.hp <= 0))
      combatRing(c, e, hero);
    let id = 'monster_walk',
      n = 0,
      height = e.boss ? (visualType === 'saint' ? 139 : visualType === 'matron' ? 116 : 113) : 77;
    if (hero) {
      height = 86;
      id = p.attack > 0 || !p.moving ? 'hero_combat' : 'hero_walk';
      n =
        id === 'hero_combat'
          ? C.combatFrame(p) + (back ? 4 : 0)
          : C.walkFrame(p.step, 6) + (back ? 6 : 0);
    } else if (npc) {
      const art = npcAppearance(e.npc);
      id = art.atlas;
      n = art.frame;
      height = 79;
    } else if (e.boss && !['corven', 'candle'].includes(visualType)) {
      id = 'boss_walk';
      const row =
        { warden: 0, drowned: 0, quarry: 0, matron: 1, miller: 2, saint: 3 }[visualType] ?? 0;
      n = row * 4 + (e.moving ? C.walkFrame(e.step, 4) : 0);
    } else if (visualType === 'rat' || visualType === 'hound') {
      if (e.hp !== undefined && e.hp <= 0)
        corpse(
          c,
          id,
          n,
          height,
          Math.cos(face) - Math.sin(face) < 0,
          e.type === 'ab_hound' ? { ...visual, type: 'hound' } : visual
        );
      else oldActor.call(this, e.type === 'ab_hound' ? { ...visual, type: 'hound' } : visual);
      return;
    } else {
      const row = visualType === 'shambler' ? 0 : visualType === 'guard' ? 2 : 4;
      n = (row + (back ? 1 : 0)) * 4 + (e.moving ? C.walkFrame(e.step, 4) : 0);
    }
    const variant = C.BESTIARY?.[e.type];
    if (variant?.scale && !hero && !npc) height *= variant.scale;
    const dead = e.hp !== undefined && e.hp <= 0,
      flip = Math.cos(face) - Math.sin(face) < 0;
    if (dead && !hero && !npc) {
      corpse(c, id, n, height, flip, visual);
      return;
    }
    // v0.25: the painted kinds of the Hallowmere (hallowmere-art.js).
    const foePaint = !hero && !npc ? C.FoeArt?.key(e) || null : null;
    if (n === undefined || !atlases[id]?.ready || (npc && !atlases[id].regions[n])) {
      // Keep actors visible until their deferred sheets arrive.
      oldActor.call(this, visual);
      return;
    }
    if (!contactShadow(c, id, n, height, flip)) {
      c.save();
      c.globalAlpha = 0.65;
      this.shadow(10, 2.5);
      c.restore();
    }
    if (visualType === 'decoy') c.globalAlpha = 0.4;
    const roleTint = {
      candle: 'sepia(.3) brightness(1.15)',
      drowned: 'hue-rotate(36deg) saturate(.6)',
      sealer: 'sepia(.55) saturate(1.8) hue-rotate(320deg)',
      fire: 'sepia(.7) saturate(1.35)',
      watcher: 'sepia(.4) saturate(.7) hue-rotate(155deg)'
    }[visualType];
    if (variant?.alpha) c.globalAlpha = variant.alpha;
    const veil = foePaint ? C.FoeArt.alpha(e) : null;
    if (veil !== null) c.globalAlpha = veil;
    // A few shared exposure steps keep flash frames reusable across hits.
    let flash = '';
    if (hero && this.damagePulse > 0)
      flash = 'brightness(' + (1 + 0.1 * Math.ceil(3 * Math.min(1, this.damagePulse / 0.45))).toFixed(1) + ')';
    else if (e.hit > 0)
      flash = 'saturate(.5) brightness(' + (1.35 + 0.35 * Math.ceil(4 * clamp(e.hit / 0.16))).toFixed(2) + ')';
    else if (hero && p.hurt > 0) flash = 'brightness(1.35)';
    // v0.24: the cleric's chosen look is painted onto the cloth of the sheet
    // (look-art.js), under any flash, instead of tinting the whole figure.
    const look = hero && p.look ? p.look : null;
    c.save();
    if (npc && e.moving && !g.paused)
      c.transform(1, 0, Math.sin((e.step || 0) * 7) * 0.018, 1, 0, 0);
    if (hero && p.attack > 0) {
      const phase = 1 - p.attack / p.attackTotal,
        a = C.MELEE_ATTACKS?.[p.meleeKind],
        impact = a?.impact || 0.4,
        side = Math.cos(face) - Math.sin(face) > 0 ? 1 : -1,
        strike =
          Math.sin(Math.min(1, phase / impact) * Math.PI * 0.5) *
          Math.max(0, 1 - (phase - impact) * 2);
      c.transform(
        1,
        0,
        side * (p.meleeKind === 'power' ? 0.085 : p.meleeKind === 'stun' ? 0.065 : 0.035) * strike,
        1,
        0,
        0
      );
    }
    if (!hero && !npc) {
      const wind = e.state === 'windup' ? clamp(1 - e.wind / Math.max(0.01, e.windTotal || 1)) : 0,
        strike = clamp((e.attack || 0) / 0.22),
        hit = clamp((e.hit || 0) / 0.18),
        side = Math.cos(face) - Math.sin(face) > 0 ? 1 : -1;
      const lean = side * (wind * 0.035 - strike * 0.065 + hit * 0.025);
      c.transform(1, 0, lean, 1, 0, 0);
    }
    foeKind = foePaint;
    const gradeOptions = { outdoor: !hero && !!e.outdoorGrade, groundLuma: e.groundLuma,
      tone: variant?.tint || roleTint, flash };
    try {
      if (npc) drawFolk(c, id, n, height, flip, gradeOptions);
      else sprite(c, id, n, height, 0, 0, flip, 1, look, gradeOptions);
    } finally {
      foeKind = null;
    }
    c.restore();
    c.globalAlpha = 1;
    if (!hero && !npc) attackCue(c, visual, height, face);
    if (hero) {
      if (p.guard) {
        c.strokeStyle = '#e9d59d';
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(0, -43, 22, 35, 0, -1.7, 0.8);
        c.stroke();
      }
    }
    if (e.stagger > 0 && e.hp > 0) {
      c.strokeStyle = '#b4d4d9';
      c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const a = g.time * 4 + (i * Math.PI * 2) / 3;
        c.beginPath();
        c.arc(Math.cos(a) * 12, -height - 14 + Math.sin(a) * 3, 1.8, 0, Math.PI * 2);
        c.stroke();
      }
    }
    if (npc && visualType === 'npc' && e.npc === 'ab_pilgrim' && Number.isFinite(e.escortHealth)) {
      C.Plates.gauge(c, -19, -height - 13, 38, 3, e.escortHealth / 60, { kind: 'escort' });
    }
    if (e.mark > 0) {
      // Beside the health bar rather than through it.
      c.fillStyle = '#e6d09b';
      c.fillRect(26, -height - 13, 2, 9);
      c.fillRect(23, -height - 10, 8, 2);
    }
    if (e.root > 0 || e.slow > 0) {
      c.strokeStyle = '#97a774';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-15, 0);
      c.lineTo(-3, -17);
      c.lineTo(6, 1);
      c.lineTo(15, -12);
      c.stroke();
    }
    // Attack warning: a wide bar above the health bar that turns red just before the blow lands.
    if (e.state === 'windup') {
      const progress = clamp(1 - e.wind / Math.max(0.01, e.windTotal || 1)),
        y = -height - 19;
      C.Plates.gauge(c, -18, y, 36, 4, progress, { kind: 'windup' });
    }
    if (e.elite) {
      c.strokeStyle = '#d3b56e';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-5, -height - 23);
      c.lineTo(0, -height - 28);
      c.lineTo(5, -height - 23);
      c.stroke();
    }
    // Shown once an enemy is fighting or wounded, not only after the first hit.
    if (!e.boss && e.hp !== undefined && e.maxHP && (e.hp < e.maxHP || e.active))
      enemyHealthBar(c, e, height);
  };
  R.building = function (e) {
    // v0.24 fix pass: never the flat legacy box; the sheet is preloaded by the boot loader.
    if (!atlases.buildings.ready) return;
    const n = { chapel: 0, forge: 1, tower: 2, store: 3, house: 3 }[e.kind] ?? 3,
      width = (e.w + e.h) * 31,
      a = atlases.buildings.regions[n],
      height = (width * a.h) / a.w,
      p = this.g.player,
      centerX = (e.w - e.h) * 16,
      frontY = (e.w + e.h) * 16 - 10,
      relative = this.project(p.x - e.x, p.y - e.y);
    const behind = p.x + p.y < e.x + e.y + (e.w + e.h) * 0.5,
      covered =
        behind &&
        Math.abs(relative.x - centerX) < width * 0.5 + 12 &&
        relative.y > frontY - height - 12 &&
        relative.y < frontY + 12;
    sprite(this.ctx, 'buildings', n, height, centerX, frontY, false, covered ? 0.25 : 1);
  };
  R.prop = function (e) {
    if (e.type === 'building') {
      this.building(e);
      return;
    }
    // v0.24 fix pass: trees are painted by tree-art.js (never props-v02 slots 0/1).
    if (e.type === 'tree') return;
    if (e.type === 'tomb' && atlases.props.ready) {
      this.shadow(16, 5);
      sprite(this.ctx, 'props', 5, 49, 0, 2, false, 1);
      return;
    }
    oldProp.call(this, e);
  };
  R.object = function (e) {
    const c = this.ctx,
      g = this.g;
    if (e.abAction === 'patient') {
      this.shadow(27, 9);
      const tended = g.flags[e.flag], injured = g.flags['injured_' + e.flag] && !g.flags.ab_fever_done;
      const quilt = c.createLinearGradient(-7, -21, 12, 4);
      quilt.addColorStop(0, tended ? '#9a9e77' : '#b5a58b');
      quilt.addColorStop(0.55, tended ? '#666f53' : '#857763');
      quilt.addColorStop(1, tended ? '#383f32' : '#51453a');
      c.save();
      c.scale(1.45, 1.45);
      for (const [x, y] of [[-21, -2], [1, 8], [23, -3]]) {
        poly(c, [[x - 2, y - 6], [x + 2, y - 5], [x + 1.4, y + 5], [x - 1.5, y + 5]],
          '#524130', '#2b231a');
      }
      poly(c, [[-25, -10], [-22, -13], [2, -24], [27, -12], [27, -3], [1, 10], [-24, -2]],
        '#604c38', '#2a221c');
      poly(c, [[-25, -10], [2, -24], [27, -12], [1, 1]], '#927658', '#382c21');
      poly(c, [[1, 1], [27, -12], [27, -3], [1, 10]], '#483a30', '#30271f');
      poly(c, [[-22, -10], [1, -22], [24, -12], [1, 3]], '#877c66', '#574c3a');
      poly(c, [[-18, -13], [-5, -20], [3, -16], [-10, -9]], '#b6a58b', '#64574a');
      poly(c, [[-11, -13], [-8, -18], [-3, -17], [-2, -14], [-5, -11], [-8, -11]],
        '#aa7b61', '#49392f');
      poly(c, [[-11, -14], [-9, -18], [-5, -18], [-7, -16], [-8, -13]],
        '#5a4538');
      poly(c, [[-9, -16], [-3, -16], [-2, -14], [-8, -14]], '#c9bea6', '#887767');
      poly(c, [[-8, -11], [-3, -15], [6, -16], [11, -13], [22, -12], [19, -8],
        [7, -1], [2, 5], [-5, 2], [-6, -6]], quilt, '#4d483b');
      for (let i = 0; i < 13; i++) {
        const x = -6 + 1.8 * i, y = -9 + (i % 3) * 0.8 - i * 0.26;
        c.strokeStyle = i % 3 ? '#ddd1ab69' : '#3f372d91';
        c.lineWidth = i % 2 ? 0.6 : 0.85;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 2, y + 2, x + 3.2, y + 5);
        c.stroke();
      }
      for (const [x, y] of [[-21, -7], [1, 7], [22, -3]]) {
        c.fillStyle = '#34312b';
        c.fillRect(x - 0.9, y - 0.5, 1.8, 1.4);
        c.fillStyle = '#a29881';
        c.fillRect(x - 0.9, y - 0.5, 0.65, 0.55);
      }
      c.strokeStyle = injured ? '#d77e68' : '#d8d3b3';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -35);
      c.lineTo(0, -24);
      c.moveTo(-5, -30);
      c.lineTo(5, -30);
      c.stroke();
      c.restore();
      return;
    }
    if (e.abAction === 'cart') {
      this.shadow(19, 6);
      c.save();
      poly(
        c,
        [
          [-19, -17],
          [7, -21],
          [20, -11],
          [3, -5]
        ],
        '#725b40',
        '#aa9370'
      );
      poly(
        c,
        [
          [-19, -17],
          [-18, -3],
          [3, 6],
          [3, -5]
        ],
        '#594331',
        '#2b2821'
      );
      poly(
        c,
        [
          [3, -5],
          [20, -11],
          [20, 2],
          [3, 6]
        ],
        '#4d3b2b',
        '#2b2821'
      );
      c.strokeStyle = '#b4a17f';
      c.lineWidth = 3;
      for (const [x, y] of [
        [-12, 0],
        [12, 2]
      ]) {
        c.beginPath();
        c.arc(x, y, 5, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
      return;
    }
    if (e.type === 'loot') {
      this.loot(e);
      return;
    }
    // v0.24 stairway pass: every stair exit is the stone stairway of stairway.js
    // (were six loose slabs between two posts).
    const stairSpec = e.type === 'exit' && C.Stairway?.specFor(g, e);
    if (stairSpec && C.Stairway.draw) {
      C.Stairway.draw(c, stairSpec);
      return;
    }
    if (e.type === 'exit') {
      const locked = !!(e.requires && !g.flags[e.requires]);
      const painted = g.area === 'village' ? C.countryEntrance?.(c, e, locked) : C.roadExit?.(c, g.map, e, locked);
      if (!painted && !atlases.buildings.ready) return oldObject.call(this, e);
      const unquiet = ['st-house-door', 'ab-hospice-door'].includes(e.id);
      const n = e.to === 'monastery' ? 5 : unquiet ? 3 : 4;
      const M = C.PropMaterials;
      if (unquiet) M.shadow(c, 0, 3, 64, 18);
      if (unquiet) {
        M.paint(c, 'unquiet-house', 156, 142, 78, 123, k => {
          sprite(k, 'buildings', n, 115, 0, 5);
          k.globalCompositeOperation = 'source-atop';
          k.fillStyle = '#222b2980';
          k.fillRect(-75, -122, 150, 131);
          k.globalCompositeOperation = 'source-over';
          for (const [x, y, dir] of [[-35, -48, -1], [-20, -35, -1], [6, -32, 1], [39, -43, 1], [25, -75, 1]]) {
            M.poly(k, [[x - 3, y - 6], [x + 4, y - 5], [x + 4, y + 6], [x - 3, y + 5]], '#232320df');
            for (const offset of [-3, 2]) {
              M.line(k, [[x - 5, y + offset + dir * 2], [x + 5, y + offset - dir * 2]], '#302820', 2.4);
              M.line(k, [[x - 5, y + offset + dir * 2 - 0.6], [x + 5, y + offset - dir * 2 - 0.6]], '#766955b5', 0.63);
            }
          }
          M.glowMist(k, 6, -31, 8, 10, '#a3926c');
        });
      } else if (!painted) {
        const paint = k => sprite(k, 'buildings', n, e.to === 'monastery' ? 145 : 115, 0, 5);
        if (locked && C.noFilter?.()) C.dimmed(c, '#24221c80', [-130, -170, 260, 200], paint);
        else {
          c.save();
          if (locked) c.filter = 'saturate(.3) brightness(.68)';
          paint(c);
          c.restore();
        }
      }
      c.strokeStyle = locked ? '#8c7f61' : '#d5bb7b';
      c.fillStyle = locked ? '#544d3c' : '#f1d599';
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(0, 4, 19, 9, 0, 0, Math.PI * 2);
      c.stroke();
      // v0.24 audit: the same gilt pointer as the objective marker (was a flat triangle).
      const sy = Math.sin(g.time * 3) * 3;
      poly(
        c,
        [
          [0, -8 + sy],
          [-5, -15 + sy],
          [-1.5, -15 + sy],
          [0, -17 + sy],
          [1.5, -15 + sy],
          [5, -15 + sy]
        ],
        locked ? '#7a6d55' : '#e7c47c',
        '#1c140b'
      );
      return;
    }
    if (e.type === 'well') return; // world-coherence-art.js paints both sizes.
    const sheetObject = { shrine: 4, borrow: 4, domain: 4, rest: 4, chest: 6, graves: 5 }[e.type];
    // v0.24 fix pass: not the flat legacy polygon while props-v02 is still loading.
    if (sheetObject !== undefined && !atlases.props.ready) return;
    if (atlases.props.ready) {
      const n = sheetObject;
      if (n !== undefined) {
        const paint = k => sprite(k, 'props', n, e.type === 'graves' ? 49 : e.type === 'chest' ? 43 : 69);
        if (e.opened && C.noFilter?.()) C.dimmed(c, '#0a080659', [-70, -90, 140, 120], paint);
        else {
          c.save();
          if (e.opened) c.filter = 'brightness(.65)';
          paint(c);
          c.restore();
        }
        return;
      }
    }
    if (e.type === 'votive') {
      // v0.24 audit: a wax candle in an iron cup with a soft glow (was a bare bar).
      const lit = !g.flags[e.id];
      this.shadow(9, 4);
      poly(c, [[-6, -2], [0, -5], [6, -2], [0, 1]], '#2b2620', '#0c0a08');
      c.fillStyle = '#0c0a08';
      c.fillRect(-4, -21, 8, 19);
      c.fillStyle = lit ? '#d8c597' : '#6a6250';
      c.fillRect(-3, -20, 6, 18);
      c.fillStyle = lit ? '#f1e4c0' : '#857b65';
      c.fillRect(-3, -20, 2, 18);
      c.fillStyle = lit ? '#b9a272' : '#4e4738';
      c.fillRect(2, -18, 1, 14);
      c.fillStyle = '#3a342b';
      c.fillRect(-5, -6, 10, 4);
      c.fillStyle = '#7d6a4a';
      c.fillRect(-5, -6, 10, 1);
      if (lit) {
        if (c.createRadialGradient) {
          const glow = c.createRadialGradient(0, -26, 0, 0, -26, 16);
          glow.addColorStop(0, '#ffd78a66');
          glow.addColorStop(1, '#ffd78a00');
          c.fillStyle = glow;
          c.fillRect(-16, -42, 32, 32);
        }
        const f = Math.sin(g.time * 7 + e.x) * 0.8;
        poly(c, [[f, -31], [-2.6, -24], [0, -20], [2.6, -24]], '#f2b95a');
        poly(c, [[f * 0.6, -28], [-1.2, -23.5], [0, -21], [1.2, -23.5]], '#fff1c4');
      }
      return;
    }
    if (e.type === 'badge') {
      // v0.24 audit: a bronze pilgrim's badge with a raised cross (was a flat hexagon).
      const taken = !!g.flags[e.id];
      this.shadow(8, 3);
      c.fillStyle = '#0c0906';
      c.beginPath();
      c.ellipse(0, -7, 7.5, 8.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = taken ? '#4d4535' : '#a0783f';
      c.beginPath();
      c.ellipse(0, -7, 6.5, 7.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = taken ? '#5c5340' : '#d1a764';
      c.beginPath();
      c.ellipse(-1, -8, 4.5, 5.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = taken ? '#3c3529' : '#6b4f2a';
      c.fillRect(-1, -12, 2, 9);
      c.fillRect(-3.5, -9, 7, 2);
      c.fillStyle = '#fff3cf';
      if (!taken) c.fillRect(-4, -11, 1, 2);
      c.fillStyle = '#0c0906';
      c.fillRect(-1, -16, 2, 2);
      return;
    }
    if (e.type === 'corven' && atlases.people.ready) {
      this.actor({ ...e, type: 'corven', npc: 'corven', hp: 1 });
      return;
    }
    oldObject.call(this, e);
  };
  // Drops share the bag atlas. Cache the downscale, ink and lighting per cell and size.
  const groundIcons = { image: null, cells: new Map() };
  const lootIconSize = g => g.settings?.quality === 'low' ? 32 : 40;
  const lootTier = o => o.tier || C.ITEMS[o.itemId]?.tier || 'common';
  function lootIconBounds(s, size) {
    const left = Math.round(s.x) - size / 2, bottom = Math.round(s.y) - 3;
    return { left, right: left + size, top: bottom - size, bottom };
  }
  function groundIcon(it, size) {
    const EV = C.EquipmentView;
    if (!EV?.iconRect || typeof Image === 'undefined' || typeof document === 'undefined') return null;
    if (!groundIcons.image) {
      groundIcons.image = new Image();
      groundIcons.image.src = EV.iconAsset;
    }
    const image = groundIcons.image;
    if (!image.complete || !image.naturalWidth) return null;
    const i = EV.iconIndex(it), key = i + ':' + size;
    if (groundIcons.cells.has(key)) return groundIcons.cells.get(key);
    const mid = document.createElement('canvas'),
      scaled = document.createElement('canvas'),
      out = document.createElement('canvas');
    mid.width = mid.height = 80;
    scaled.width = scaled.height = out.width = out.height = size;
    const m = mid.getContext('2d'), s = scaled.getContext('2d'), c = out.getContext('2d');
    m.imageSmoothingEnabled = s.imageSmoothingEnabled = true;
    m.imageSmoothingQuality = s.imageSmoothingQuality = 'high';
    const { x, y, w, h } = EV.iconRect(i, image);
    m.drawImage(image, x, y, w, h, 0, 0, 80, 80);
    s.drawImage(mid, 0, 0, size, size);
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]])
      c.drawImage(scaled, dx, dy);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = 'rgba(10,8,6,0.85)';
    c.fillRect(0, 0, size, size);
    c.globalCompositeOperation = 'source-over';
    c.filter = 'brightness(1.12)';
    c.drawImage(scaled, 0, 0);
    groundIcons.cells.set(key, out);
    return out;
  }
  const lootRing = {
    uncommon: { stroke: 0.55, fill: 0 },
    rare: { stroke: 0.85, fill: 0.18 },
    relic: { stroke: 1, fill: 0.26 }
  };
  function drawGoldPile(c, amount) {
    const tuning = C.LOOT_FEEL.goldPiles,
      size = C.goldPileSize(amount),
      radius = tuning.radii[size],
      coins = tuning.coins[size];
    for (let i = 0; i < coins; i++) {
      const a = i * 2.4, r = Math.sqrt((coins - i) / coins),
        x = Math.cos(a) * radius * r,
        y = Math.sin(a) * radius * r * 0.32 - i * 0.46;
      c.fillStyle = '#2c2115';
      c.beginPath();
      c.ellipse(x, y + 1.1, 3.8, 2.25, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = i % 3 === 0 ? '#a88348' : '#c4a061';
      c.beginPath();
      c.ellipse(x, y, 3.5, 1.65, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#705733';
      c.fillRect(x - 1, y - 0.3, 2, 0.65);
      c.fillStyle = '#e0bd79';
      c.fillRect(x - 2, y - 1, 2, 0.5);
    }
  }
  R.loot = function (o) {
    const c = this.ctx,
      gold = o.type === 'gold',
      it = C.ITEMS[o.itemId] || {},
      tier = lootTier(o),
      col = C.LOOT_COLORS[tier] || C.LOOT_COLORS.common,
      passes = gold || this.g.lootPasses?.(o) !== false,
      progress = C.dropProgress?.(o, this.g.time) ?? 1,
      flying = progress < 1,
      reduced = C.lootReducedMotion?.(),
      ring = !flying && passes && lootRing[tier],
      size = lootIconSize(this.g),
      icon = !gold && groundIcon(it, size),
      shadow = gold ? C.LOOT_FEEL.goldPiles.radii[C.goldPileSize(o.amount)] : 13;
    c.save();
    if (flying && !reduced) {
      const from = this.screen(o.flight.x, o.flight.y),
        to = this.screen(o.x, o.y);
      c.translate((from.x - to.x) * (1 - progress), (from.y - to.y) * (1 - progress));
      c.save();
      c.globalAlpha *= 0.5 + 0.5 * progress;
    } else if (flying) c.globalAlpha *= progress;
    c.fillStyle = '#050706c0';
    c.beginPath();
    c.ellipse(0, 0, shadow, shadow * 0.35, 0, 0, Math.PI * 2);
    c.fill();
    if (flying && !reduced) c.restore();
    if (ring) {
      c.beginPath();
      c.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2);
      if (ring.fill) {
        c.fillStyle = col;
        c.globalAlpha = ring.fill;
        c.fill();
      }
      c.strokeStyle = col;
      c.globalAlpha = ring.stroke;
      c.lineWidth = 1.5;
      c.stroke();
      if (tier === 'relic' && c.createLinearGradient) {
        const shaft = c.createLinearGradient(0, 0, 0, -46);
        shaft.addColorStop(0, col);
        shaft.addColorStop(1, col + '00');
        c.globalAlpha = reduced ? 0.475 : 0.475 + Math.sin(this.g.time * 2 + o.x) * 0.125;
        c.fillStyle = shaft;
        c.fillRect(-1, -46, 2, 46);
      }
    }
    c.globalAlpha = (passes ? 1 : 0.55) * (flying && reduced ? progress : 1);
    if (flying && !reduced) {
      const flight = C.LOOT_FEEL.flight, theta = Math.PI * 2 * flight.turns * progress,
        pivot = gold ? 3 : size / 2;
      c.translate(0, -4 * progress * (1 - progress) * flight.height - (1 - progress) * flight.lift);
      c.translate(0, -pivot);
      c.rotate(Math.sin(theta) * 0.7);
      c.scale(0.18 + 0.82 * Math.abs(Math.cos(theta)), 1);
      c.translate(0, pivot);
    }
    if (gold) {
      drawGoldPile(c, o.amount);
      c.restore();
      return;
    }
    if (icon) {
      const s = this.screen(o.x, o.y), bounds = lootIconBounds(s, size);
      c.drawImage(icon, bounds.left - s.x, bounds.top - s.y);
      c.restore();
      return;
    }
    // A small slot silhouette is available while the atlas loads.
    c.strokeStyle = col;
    c.fillStyle = col;
    c.lineWidth = 2;
    if (it.slot === 'weapon') {
      c.beginPath();
      c.moveTo(-7, 1);
      c.lineTo(7, -7);
      c.stroke();
      poly(
        c,
        [
          [4, -9],
          [9, -12],
          [13, -8],
          [8, -4]
        ],
        col,
        '#302d22'
      );
    } else if (['ring', 'ring2', 'amulet'].includes(it.slot)) {
      c.beginPath();
      c.ellipse(0, -3, 5, 3.5, -0.2, 0, Math.PI * 2);
      c.stroke();
      c.fillRect(3, -7, 3, 3);
    } else if (it.slot === 'offhand') {
      poly(
        c,
        [
          [-6, -9],
          [6, -9],
          [7, -3],
          [1, 2],
          [-6, -3]
        ],
        '#68634f',
        col
      );
    } else {
      poly(
        c,
        [
          [-7, -8],
          [-3, -11],
          [4, -10],
          [8, -5],
          [6, 1],
          [-6, 0]
        ],
        '#68624d',
        col
      );
    }
    c.restore();
  };
  R.visibleDrops = function () {
    const g = this.g;
    return (g.groundDrops?.() || [])
      .filter(
        o =>
          this.isEntityVisible?.(o) !== false &&
          Math.hypot(o.x - g.player.x, o.y - g.player.y) < 6.5 &&
          g.los(g.player, o)
      )
      .sort((a, b) => a.x + a.y - b.x - b.y);
  };
  R.actorScreenPosition = function (o) {
    const p = C.renderPosition(o, this.alpha ?? 1);
    return this.screen(p.x, p.y);
  };
  function canvasPoint(renderer, clientX, clientY) {
    const r = renderer.contentRect?.() || renderer.canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) * renderer.W) / r.width,
      y: ((clientY - r.top) * renderer.H) / r.height
    };
  }
  const contains = (b, x, y) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
  const overlaps = (a, b, gap = 0) =>
    a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
  function pickLoot(renderer, drops, x, y) {
    const label = (renderer.lootLabelBounds || []).find(b => contains(b, x, y));
    const named = label && drops.find(o => o.id === label.id);
    if (named) return named;
    const size = lootIconSize(renderer.g);
    let closest, distance = Infinity;
    for (const o of drops) {
      const s = renderer.screen(o.x, o.y);
      const b = lootIconBounds(s, size);
      if (!contains(b, x, y)) continue;
      const d = Math.hypot(x - (b.left + size / 2), y - (b.top + size / 2));
      if (d <= distance) {
        distance = d;
        closest = o;
      }
    }
    return closest;
  }
  R.pick = function (clientX, clientY) {
    const { x, y } = canvasPoint(this, clientX, clientY), g = this.g;
    const drop = pickLoot(this, this.visibleDrops(), x, y);
    if (drop) return drop;
    const items = [
      ...g.npcs,
      ...g.objects.filter(
        o => !(o.type === 'seal' && o.broken) && !(o.type === 'corven' && g.flags.corvenDefeated)
      ),
      ...g.enemies.filter(e => e.hp > 0)
    ];
    return (
      items
        .filter(o => this.isEntityVisible?.(o) !== false)
        .map(o => {
          const p = this.actorScreenPosition(o),
            // v0.24 stairway pass: a stair's click box comes from its own geometry.
            st = o.type === 'exit' && C.Stairway?.specFor(g, o),
            hb = st ? C.Stairway.hit(st) : null,
            stairs =
              o.type === 'exit' && g.area !== 'village' && o.to !== 'village' && o.to !== 'inn',
            h = hb ? hb.top : stairs ? 36 : o.boss ? 140 : o.type === 'exit' ? 115 : 85,
            w = hb ? hb.w : stairs ? 28 : o.type === 'exit' ? 48 : o.boss ? 42 : 25,
            cx = p.x + (hb ? hb.cx : 0),
            below = hb ? hb.bottom : 12,
            cy = hb ? p.y + (below - h) / 2 : p.y - h * 0.45;
          return { o, p, h, w, cx, below, d: Math.hypot(x - cx, y - cy) };
        })
        .filter(t => Math.abs(x - t.cx) < t.w && y > t.p.y - t.h && y < t.p.y + t.below)
        .sort((a, b) => a.d - b.d)[0]?.o || null
    );
  };
  R.labelAnchor = function (o) {
    const p = C.renderPosition(o, this.alpha ?? 1),
      stairs =
        o.type === 'exit' && this.g.area !== 'village' && o.to !== 'village' && o.to !== 'inn',
      height = o.boss
        ? 154
        : o.type === 'npc'
          ? 91
          : o.type === 'exit'
            ? stairs
              ? 42
              : 125
            : ['shrine', 'borrow', 'domain', 'rest'].includes(o.type)
              ? 78
              : 55;
    return this.screen(p.x, p.y, height);
  };
  R.labelCandidates = function () {
    const g = this.g,
      p = g.player,
      target = g.objective(),
      items = [
        ...g.npcs,
        ...g.objects.filter(
          o =>
            ['exit', 'shrine', 'borrow', 'domain', 'rest', 'corven'].includes(o.type) ||
            o.abAction === 'patient'
        )
      ];
    if (target && !items.includes(target)) items.push(target);
    return items.filter(o => {
      if (
        this.isEntityVisible?.(o) === false ||
        (Math.hypot(o.x - p.x, o.y - p.y) > 7 && o !== target)
      )
        return false;
      const s = this.labelAnchor(o);
      return s.x > 45 && s.x < this.W - 45 && s.y > 80 && s.y < this.H - 115;
    });
  };
  /** The canvas-space rectangle of a visible HUD element, or null (review fix 6). */
  R.hudRect = function (selector, rect = this.contentRect?.() || this.canvas?.getBoundingClientRect?.()) {
    if (!rect?.width || !rect.height || typeof document === 'undefined') return null;
    const node = document.querySelector?.(selector),
      b = node?.getBoundingClientRect && (C.clientRect?.(node) || node.getBoundingClientRect());
    if (!b?.height || node.hidden) return null;
    const kx = this.W / rect.width,
      ky = this.H / rect.height;
    return {
      left: (b.left - rect.left) * kx,
      right: (b.right - rect.left) * kx,
      top: (b.top - rect.top) * ky,
      bottom: (b.bottom - rect.top) * ky
    };
  };
  const labelHud = ['#foe-plate', '.quest-card', '#mini-panel', '#toast-stack:not(:empty)',
    '#captions', '#interact-hint', '#joystick', '.touch-buttons'];
  const bodyBounds = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });

  // Search just a few rows so a name stays close to the thing it describes.
  function nearbyPlate(r, at, w, h, blocked, { rows = 2, below = 0, bottom = r.H - 4 } = {}) {
    const edge = 4, gap = 5;
    if (w + 2 * edge > r.W || h + below + edge > bottom) return null;
    const left = Math.round(clamp(at.x - w / 2, edge, r.W - edge - w)),
      home = clamp(Math.round(at.y - h / 2), edge, Math.floor(bottom - h - below)),
      collisions = blocked.filter(b => left < b.right + gap && left + w > b.left - gap),
      tops = [home];
    for (const b of collisions)
      tops.push(Math.floor(b.top - gap - h - below), Math.ceil(b.bottom + gap));
    tops.sort((a, b) => Math.abs(a - home) - Math.abs(b - home) || a - b);
    for (const top of tops) {
      if (Math.abs(top - home) > rows * (h + gap)) break;
      const bounds = bodyBounds(left, top, w, h + below);
      if (bounds.top >= edge && bounds.bottom <= bottom &&
        !collisions.some(b => overlaps(bounds, b, gap)))
        return { x: left + w / 2, y: top + h / 2, bounds };
    }
    return null;
  }
  R.dropLabelPosition = function (x, above, below, w, h, icons, hudBottom, tuning) {
    const { edge, gap, hudPadding } = tuning,
      minY = hudBottom + hudPadding,
      maxY = this.H - edge - h,
      maxX = this.W - edge - w;
    if (maxX < edge || maxY < minY) return null;
    const home = Math.round(Math.max(edge, Math.min(maxX, x - w / 2))),
      blocked = [...icons, ...this.lootLabelBounds, ...(this.labelObstacles || [])];
    // Try the drop's column first, then neighbouring columns if it is full.
    const columns = [home];
    for (let step = w + gap; home - step >= edge || home + step <= maxX; step += w + gap) {
      if (home - step >= edge) columns.push(home - step);
      if (home + step <= maxX) columns.push(home + step);
    }
    for (const left of columns) {
      const right = left + w,
        collisions = blocked.filter(b => left < b.right + gap && right > b.left - gap);
      for (let top = Math.min(maxY, Math.round(above)); top >= minY;) {
        const hit = collisions.find(b => top < b.bottom + gap && top + h > b.top - gap);
        if (!hit) return { left, top };
        top = Math.floor(hit.top - gap - h);
      }
      for (let top = Math.max(minY, Math.ceil(below)); top <= maxY;) {
        const hit = collisions.find(b => top < b.bottom + gap && top + h > b.top - gap);
        if (!hit) return { left, top };
        top = Math.ceil(hit.bottom + gap);
      }
    }
    return null;
  };
  const pointer = [[0, 7], [-6, -2], [-2, -2], [0, -5], [2, -2], [6, -2]];

  function objectiveAngle(r, target, projected, origin, player) {
    const { map, time = 0 } = r.g;
    if (!map) return Math.atan2(projected.y - origin.y, projected.x - origin.x);
    const routes = r.objectiveRoutes ??= new WeakMap();
    let cached = routes.get(target);
    if (!cached || cached.map !== map) {
      cached = { map };
      routes.set(target, cached);
    }
    const x = Math.floor(r.g.player.x), y = Math.floor(r.g.player.y),
      tx = Math.floor(target.x), ty = Math.floor(target.y);
    if (cached.x !== x || cached.y !== y || cached.tx !== tx || cached.ty !== ty || time >= cached.until) {
      Object.assign(cached, { x, y, tx, ty, until: time + 0.5, path: C.route(map, r.g.player, target) });
    }
    let aim = projected;
    let from = player, remaining = 3;
    for (const point of cached.path || []) {
      const dx = point.x - from.x, dy = point.y - from.y, length = Math.hypot(dx, dy);
      if (length >= remaining) {
        aim = r.screen(from.x + dx * remaining / length, from.y + dy * remaining / length);
        break;
      }
      aim = r.screen(point.x, point.y);
      remaining -= length;
      from = point;
    }
    const dx = aim.x - origin.x, dy = aim.y - origin.y;
    if (!dx && !dy) return null;
    const angle = Math.atan2(dy, dx);
    if (cached.angle === undefined || time < cached.time) {
      cached.angle = angle;
    } else {
      // A new route can choose another side of a corner. Turn along the short arc,
      // at most 30° in one draw even if the simulation catches up several ticks.
      const delta = angle - cached.angle, turn = Math.atan2(Math.sin(delta), Math.cos(delta));
      const max = Math.min(1 / 30, time - cached.time) * Math.PI * 5;
      cached.angle += Math.max(-max, Math.min(max, turn));
    }
    cached.time = time;
    return cached.angle;
  }

  function edgePlate(r, origin, angle, w, h, blocked) {
    const dx = Math.cos(angle), dy = Math.sin(angle), gap = 3;
    const labelPadding = Math.max(0, 26 * r.H / 720 - gap),
      obstacles = blocked.map(b => r.worldLabelHud?.includes(b) ? b :
        { ...b, top: b.top - labelPadding, bottom: b.bottom + labelPadding });
    // Attach the pointer where the bearing crosses the plate's border.
    const reach = Math.min(w / (2 * Math.abs(dx)), h / (2 * Math.abs(dy))) + 6,
      px = w / 2 + reach * dx, py = h / 2 + reach * dy,
      // The unrotated pointer points down. Include its outline in the reservation.
      points = pointer.map(([x, y]) => [px + x * dy + y * dx, py - x * dx + y * dy]),
      left = Math.min(0, Math.floor(Math.min(...points.map(p => p[0])) - 1)),
      top = Math.min(0, Math.floor(Math.min(...points.map(p => p[1])) - 1)),
      right = Math.max(w, Math.ceil(Math.max(...points.map(p => p[0])) + 1)),
      bottom = Math.max(h, Math.ceil(Math.max(...points.map(p => p[1])) + 1)),
      bandTop = r.worldLabelTop ?? 0, bandBottom = r.worldLabelBottom ?? r.H,
      minX = gap - left, maxX = r.W - gap - right,
      minY = Math.ceil(bandTop + gap - top), maxY = Math.floor(bandBottom - gap - bottom);
    if (minX > maxX || minY > maxY) return null;
    const ox = clamp(origin.x - w / 2, minX, maxX), oy = clamp(origin.y - h / 2, minY, maxY),
      tx = dx > 0 ? (maxX - ox) / dx : dx < 0 ? (minX - ox) / dx : Infinity,
      ty = dy > 0 ? (maxY - oy) / dy : dy < 0 ? (minY - oy) / dy : Infinity,
      side = tx < ty, distance = Math.min(tx, ty),
      fixed = side ? (dx > 0 ? maxX : minX) : (dy > 0 ? maxY : minY),
      inward = (side ? dx : dy) > 0 ? -1 : 1,
      lo = side ? minY : minX, hi = side ? maxY : maxX,
      home = clamp(Math.round(side ? oy + dy * distance : ox + dx * distance), lo, hi),
      edgeGap = side ? (dx > 0 ? right - w : -left) : (dy > 0 ? bottom - h : -top),
      maxInset = Math.min(h, Math.floor(1.2 * h - edgeGap - gap));
    for (let inset = 0; inset <= maxInset; inset++) {
      const line = fixed + inset * inward,
        acrossStart = line + (side ? left : top), acrossEnd = line + (side ? right : bottom),
        hits = obstacles.filter(b => side
          ? acrossStart < b.right + gap && acrossEnd > b.left - gap
          : acrossStart < b.bottom + gap && acrossEnd > b.top - gap),
        stops = [home];
      for (const b of hits) {
        stops.push(Math.floor((side ? b.top - bottom : b.left - right) - gap),
          Math.ceil((side ? b.bottom - top : b.right - left) + gap));
      }
      stops.sort((a, b) => Math.abs(a - home) - Math.abs(b - home) || a - b);
      for (const along of stops) {
        if (along < lo || along > hi) continue;
        const x = side ? line : along, y = side ? along : line,
          bounds = bodyBounds(x + left, y + top, right - left, bottom - top);
        if (!hits.some(b => overlaps(bounds, b, gap)))
          return { x: x + px, y: y + py, angle, bounds, plateBounds: bodyBounds(x, y, w, h) };
      }
    }
    return null;
  }

  const guardianLineShowing = g => g.setpiece?.lineUntil > g.time;
  const showObjective = (g, target) => target && !g.paused && !guardianLineShowing(g);

  function objectiveMarker(r, target, blocked, tracked, bossbar) {
    const goal = C.renderPosition(target, r.alpha ?? 1),
      p = r.screen(goal.x, goal.y),
      onScreen = p.x >= 0 && p.x <= r.W && p.y >= 0 && p.y <= r.H;
    if (onScreen && target.boss && bossbar) return null;
    const kind = onScreen && tracked ? tracked.kind : 'objective',
      text = (target.boss
        ? C.bosses[target.type]?.name
        : target.type === 'npc'
          ? C.NPCS[target.npc]?.name
          : target.label) || 'Objective',
      name = (onScreen && tracked?.name) || text,
      st = C.Plates.style(kind),
      { w, h } = (onScreen && tracked) || C.Plates.metrics(C.Plates.measure(r.ctx, name, st), st);
    if (onScreen) {
      const reserved = tracked?.reserved,
        at = tracked?.at || { x: p.x, y: p.y - 36 },
        bottom = Math.min(r.H - 4, p.y),
        placed = reserved && reserved.bounds.bottom <= bottom && !blocked.some(b => overlaps(reserved.bounds, b, 5))
          ? reserved
          : nearbyPlate(r, at, w, h, blocked, { rows: 3, below: 14, bottom });
      if (placed && p.x >= placed.bounds.left + 7 && p.x <= placed.bounds.right - 7) {
        const plateBounds = bodyBounds(placed.bounds.left, placed.bounds.top, w, h);
        return { x: p.x, y: plateBounds.bottom + 6, angle: Math.PI / 2,
          bounds: placed.bounds, plateBounds, label: name, kind };
      }
      const alternative = objectiveNearTarget(r, p, w, h, blocked);
      return alternative && { ...alternative, label: name, kind };
    }
    const player = C.renderPosition(r.g.player, r.alpha ?? 1),
      origin = r.screen(player.x, player.y),
      angle = objectiveAngle(r, target, p, origin, player);
    if (angle === null) return null;
    const plate = edgePlate(r, origin, angle, w, h, blocked);
    return plate && { ...plate, text };
  }
  function objectiveNearTarget(r, p, w, h, blocked) {
    // Reserve room on every side for the pointer, since it can turn towards the target.
    const pad = 14, width = w + pad * 2, height = h + pad * 2,
      target = bodyBounds(p.x, p.y, 0, 0);
    function find(obstacles) {
      const columns = [p.x];
      for (const b of obstacles) columns.push(Math.floor(b.left - width / 2 - 5), Math.ceil(b.right + width / 2 + 5));
      let nearest = null, distance = Infinity;
      for (const x of columns) {
        const plate = nearbyPlate(r, { x, y: p.y }, width, height, obstacles, { rows: r.H / height });
        if (!plate) continue;
        const d = Math.hypot(p.x - plate.x, p.y - plate.y);
        if (d >= distance) continue;
        nearest = plate;
        distance = d;
      }
      return nearest;
    }
    // The objective takes priority if labels and HUD cards fill the playfield.
    const placed = find([target, ...blocked]) || find([target]);
    if (!placed) return null;
    const { x, y, bounds } = placed,
      angle = Math.atan2(p.y - y, p.x - x),
      dx = Math.cos(angle), dy = Math.sin(angle),
      reach = Math.min(w / (2 * Math.abs(dx)), h / (2 * Math.abs(dy))) + 6;
    return { x: x + reach * dx, y: y + reach * dy, angle, bounds,
      plateBounds: bodyBounds(bounds.left + pad, bounds.top + pad, w, h) };
  }
  // The set-piece actor decorator normally paints champion names in actor
  // space. Collect the visible champions during that pass so their plates can
  // share the screen-space layout after lighting.
  function renderUnderLabels(r, alpha, dt, champions, floats) {
    const showChampions = r.g.enemies?.some(e => e.champion && e.hp > 0);
    if (!showChampions && !floats?.length) return oldRender.call(r, alpha, dt);
    const ownActor = Object.hasOwn(r, 'actor'), actor = r.actor;
    if (showChampions)
      r.actor = function (e) {
        if (!e.champion || e.hp <= 0) return actor.call(this, e);
        champions.push(e);
        return actor.call(this, { ...e, champion: null });
      };
    // Floating combat callouts also need space when several foes act together.
    if (floats?.length) r.g.floats = [];
    try {
      oldRender.call(r, alpha, dt);
    } finally {
      if (showChampions) {
        if (ownActor) r.actor = actor;
        else delete r.actor;
      }
      if (floats?.length) r.g.floats = floats;
    }
  }
  function layoutFloats(r, floats, blocked) {
    const c = r.ctx;
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.strokeStyle = '#120b06e6';
    // Fresh calls keep their anchors when an older call is still fading out.
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i], word = /[A-Z]{3}/.test(f.text),
        text = word ? f.text.split('').join('\u200a') : f.text,
        h = word ? 13 : 18,
        at = r.screen(f.x, f.y, 56 + (1 - f.life) * 28);
      if (at.x < 0 || at.x > r.W || at.y < 0 || at.y > r.H) continue;
      c.font = 'bold ' + (word ? 10 : 15) + 'px ' + C.Plates.SERIF;
      const w = Math.ceil(c.measureText(text).width) + 4,
        plate = nearbyPlate(r, { x: at.x, y: at.y - h / 2 + 3 }, w, h, blocked, { rows: 3 });
      if (!plate) continue;
      c.globalAlpha = Math.min(1, f.life * 2);
      c.lineWidth = word ? 3 : 3.5;
      c.fillStyle = f.color;
      const baseline = plate.bounds.bottom - 3;
      c.strokeText(text, plate.x, baseline);
      c.fillText(text, plate.x, baseline);
      blocked.push(plate.bounds);
    }
    c.restore();
  }
  R.render = function (alpha = 1, dt = 1 / 60) {
    const champions = [], floats = this.g.floats,
      canvasRect = this.canvas?.getBoundingClientRect ? this.contentRect?.() || this.canvas.getBoundingClientRect() : undefined,
      topbar = this.hudRect('.topbar', canvasRect), bossbar = this.hudRect('#bossbar', canvasRect),
      bottomHud = this.hudRect('.bottom-hud', canvasRect);
    this.worldLabelHud = [topbar, bossbar, bottomHud, ...labelHud.map(selector => this.hudRect(selector, canvasRect))].filter(Boolean);
    this.worldLabelTop = topbar?.bottom;
    this.worldLabelBottom = bottomHud?.top;
    this.updateCameraAnchor?.(dt, topbar, bossbar, bottomHud, canvasRect);
    renderUnderLabels(this, alpha, dt, champions, floats);
    const g = this.g,
      c = this.ctx,
      target = g.objective();
    const tuning = C.LOOT_FEEL?.labels || { commonLimit: 8, hudPadding: 7, edge: 3, gap: 3, lift: 50 },
      size = lootIconSize(g),
      giftDrops = C.LOOT_FEEL ? (g.giftDrops?.() || []).filter(o =>
        Math.hypot(o.x - g.player.x, o.y - g.player.y) < 6.5 && this.isEntityVisible?.(o) !== false
      ) : [],
      entries = [...this.visibleDrops(), ...(this.visibleGoldDrops?.() || []), ...giftDrops]
        .filter(o => C.dropLanded?.(o, g.time) !== false)
        .map(o => {
          const s = this.screen(o.x, o.y),
            gift = o.type === 'gift',
            gold = o.type === 'gold',
            tier = lootTier(o),
            kind = gift || gold ? 'gift' : 'loot',
            accent = gift ? o.gift : gold ? 'gold' : tier,
            icon = gold ? C.goldPileBounds(o, s) : gift
              ? { left: s.x - 11, right: s.x + 11, top: s.y - 22, bottom: s.y + 6 }
              : lootIconBounds(s, size);
          return { o, s, icon, tier, kind, accent };
        })
        .filter(({ icon }) => icon.right >= 0 && icon.left <= this.W && icon.bottom >= 0 && icon.top <= this.H);
    let hovered;
    if (this.lootPointer && !g.paused) {
      const { x, y } = canvasPoint(this, this.lootPointer.x, this.lootPointer.y);
      hovered = pickLoot(this, entries.filter(e => e.kind === 'loot').map(e => e.o), x, y)?.id;
    }
    const nearest = entries.length ? g.nearest?.() : null,
      crowded = entries.filter(e => e.kind === 'loot').length > tuning.commonLimit,
      priority = ({ tier }) => tier === 'rare' || tier === 'relic',
      pinned = entry => priority(entry) || entry.o.id === hovered || entry.o.id === nearest?.id,
      icons = entries.map(e => e.icon),
      hudBottom = Math.ceil(Math.max(topbar?.bottom || 0, bossbar?.bottom || 0));
    entries.sort((a, b) => Number(pinned(b)) - Number(pinned(a)) || Number(priority(b)) - Number(priority(a)));
    this.labelObstacles = [...this.worldLabelHud, ...(this.objectPlateBounds || [])];
    // The story label pass may have added more plates after labels() reserved a spot.
    const marker = this.objectivePlate = showObjective(g, target)
      ? objectiveMarker(this, target, this.labelObstacles, this.trackedLabel, bossbar) : null;
    this.trackedLabel = null;
    if (marker) {
      this.labelObstacles.push(marker.bounds);
      this.objectPlateBounds?.push(marker.bounds);
    }
    this.foeLabelBounds = [];
    const order = e => (e.id === g.attackTargetId ? -1 : Math.hypot(e.x - g.player.x, e.y - g.player.y)),
      foeStyle = C.Plates.style('place', 'relic');
    champions.sort((a, b) => order(a) - order(b));
    for (const foe of champions) {
      const at = this.screen(foe.x, foe.y, 104);
      if (at.x < 0 || at.x > this.W || at.y < 0 || at.y > this.H) continue;
      const { w, h } = C.Plates.metrics(C.Plates.measure(c, foe.name, foeStyle), foeStyle),
        plate = nearbyPlate(this, at, w, h, this.labelObstacles, { rows: 1 });
      if (!plate) continue;
      const bounds = C.Plates.draw(c, foe.name, plate.x, plate.y, { kind: 'place', accent: 'relic' });
      this.labelObstacles.push(bounds);
      this.foeLabelBounds.push({ id: foe.id, ...bounds });
    }
    if (floats?.length) layoutFloats(this, floats, this.labelObstacles);
    this.lootLabelBounds = [];
    for (const entry of entries) {
      const { o, s, icon, tier, kind, accent } = entry;
      if (kind === 'loot' && tier === 'common' && crowded && !pinned(entry)) continue;
      const full = o.type === 'gift' && g.giftFull?.(o),
        text = (o.label || C.ITEMS[o.itemId]?.name || 'Equipment') + (full ? ' (full)' : ''),
        style = C.Plates.style(kind, accent),
        { w, h } = C.Plates.metrics(C.Plates.measure(c, text, style), style),
        lift = kind === 'loot' ? tuning.lift : 34,
        bounds = this.dropLabelPosition(s.x, Math.min(s.y - lift - h / 2, icon.top - 4 - h),
          icon.bottom + 4, w, h, icons, hudBottom, tuning);
      if (!bounds) continue;
      c.save();
      if (full || (kind === 'loot' && g.lootPasses?.(o) === false)) c.globalAlpha = 0.48;
      const x = bounds.left + w / 2,
        y = bounds.top + h / 2,
        plate = kind === 'loot'
          ? C.Plates.draw(c, text, x, y, { kind: 'loot', accent })
          : C.Plates.draw(c, text, x, y, { kind: 'gift', accent });
      this.lootLabelBounds.push({ id: o.id, type: o.type, ...plate });
      c.restore();
    }
    if (!target || g.paused) return;
    this.guidePath = g.guidancePath(target);
    if (g.settings.trail !== false && this.guidePath) {
      c.save();
      let from = g.player,
        distance = 0;
      for (const to of this.guidePath) {
        const length = Math.hypot(to.x - from.x, to.y - from.y);
        for (let d = 0.65; d < length; d += 1.1) {
          if (distance + d > 18) break;
          const p = this.screen(
            from.x + ((to.x - from.x) * d) / length,
            from.y + ((to.y - from.y) * d) / length
          );
          poly(
            c,
            [
              [p.x, p.y - 1.5],
              [p.x + 2, p.y],
              [p.x, p.y + 1.5],
              [p.x - 2, p.y]
            ],
            '#dbc58c70'
          );
        }
        distance += length;
        if (distance > 18) break;
        from = to;
      }
      c.restore();
    }

    if (!marker) return;
    const { x, y, angle, plateBounds } = marker;
    C.Plates.draw(c, marker.text || marker.label, (plateBounds.left + plateBounds.right) / 2,
      (plateBounds.top + plateBounds.bottom) / 2, { kind: marker.kind || 'objective' });
    c.save();
    c.translate(x, y);
    c.rotate(angle - Math.PI / 2);
    c.lineWidth = 1;
    poly(c, pointer, '#e7c47c', '#1c140b');
    c.fillStyle = '#fff1c8';
    c.fillRect(-1, -1, 1, 5);
    c.restore();
  };
  R.labels = function () {
    const c = this.ctx,
      g = this.g,
      target = g.objective(),
      candidates = this.labelCandidates(),
      blocked = [...(this.worldLabelHud || [])];
    this.trackedLabel = null;
    this.objectPlateBounds = [];
    c.textAlign = 'center';
    // Give the objective first choice of space, including the space its arrow needs.
    for (const o of target ? [target, ...candidates.filter(o => o !== target)] : candidates) {
      if (o === target && o.boss && guardianLineShowing(g)) continue;
      const showMarker = o === target && showObjective(g, target);
      const locked = o.requires && !g.flags[o.requires],
        name =
          o.type === 'npc'
            ? C.NPCS[o.npc]?.name
            : o.boss
              ? C.bosses[o.type]?.name
              : o.type === 'exit'
                ? (locked ? 'LOCKED · ' : C.Stairway?.arrow(g, o) ?? '') + o.label
                : o.label,
        kind = locked ? 'locked' : showMarker ? 'objective' : o.type === 'npc' ? 'npc' : 'place';
      if (name && (o !== target || candidates.includes(o))) {
        const anchor = this.labelAnchor(o),
          st = C.Plates.style(kind),
          { w, h } = C.Plates.metrics(C.Plates.measure(c, name, st), st),
          at = { x: anchor.x, y: anchor.y - 2.5 },
          s = nearbyPlate(this, at, w, h, blocked, { rows: 3, below: showMarker ? 14 : 0 });
        if (showMarker) this.trackedLabel = { at, name, kind, w, h, reserved: s };
        if (s) {
          if (!showMarker) {
            C.Plates.draw(c, name, s.x, s.y, { kind });
            this.objectPlateBounds.push(s.bounds);
          }
          blocked.push(s.bounds);
        }
      }
    }
  };
  const oldPortrait = R.portrait;
  R.portrait = function (canvas, id) {
    const art = npcAppearance(id),
      atlas = art.atlas,
      n = art.frame;
    if (!atlases[atlas]?.ready) {
      oldPortrait.call(this, canvas, id);
      return;
    }
    const r = atlases[atlas].regions[n];
    canvas.width = 80;
    canvas.height = 90;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    const gradient = c.createLinearGradient(0, 0, 80, 90);
    gradient.addColorStop(0, '#4a4431');
    gradient.addColorStop(1, '#151a13');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 80, 90);
    let h = r.h * 0.48,
      w = Math.min(r.w, (h * 80) / 90);
    c.drawImage(atlases[atlas].image, (r.faceX ?? r.x + r.w / 2) - w / 2, r.y, w, h, 0, 0, 80, 90);
  };
})();
