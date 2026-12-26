'use strict';
(() => {
  // v0.24 audit: the shared plates (plates.js loads first in the page; Node suites may not).
  if (!globalThis.Cleric?.Plates && typeof require === 'function') require('./plates.js');
  const C = Cleric,
    R = C.Renderer.prototype,
    defaultAnchor = R.anchor || { x: 0.52, y: 0.53 },
    CHUNK = 16;
  const noise = (x, y, s = 0) => {
    let n = Math.sin(x * 127.1 + y * 311.7 + s * 74.3) * 43758.5453;
    return n - Math.floor(n);
  };
  function poly(c, p, fill, stroke) {
    c.beginPath();
    for (let i = 0; i < p.length; i++) i ? c.lineTo(...p[i]) : c.moveTo(...p[i]);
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
  R.bounds = function (pad = 5) {
    const anchor = this.anchor || defaultAnchor;
    const points = [
      [-100, -160],
      [this.W + 100, -160],
      [-100, this.H + 120],
      [this.W + 100, this.H + 120]
    ].map(([x, y]) => {
      const a = x - this.W * anchor.x + this.cam.x,
        b = y - this.H * anchor.y + this.cam.y;
      return { x: (a / 32 + b / 16) / 2, y: (b / 16 - a / 32) / 2 };
    });
    return {
      x0: Math.max(0, Math.floor(Math.min(...points.map(p => p.x))) - pad),
      y0: Math.max(0, Math.floor(Math.min(...points.map(p => p.y))) - pad),
      x1: Math.min(this.g.map.w, Math.ceil(Math.max(...points.map(p => p.x))) + pad),
      y1: Math.min(this.g.map.h, Math.ceil(Math.max(...points.map(p => p.y))) + pad)
    };
  };
  const workerURL =
    typeof document !== 'undefined' && document.currentScript?.src
      ? new URL('terrain-worker.js', document.currentScript.src).href
      : 'terrain-worker.js';
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const targetStep = r => r.terrainWorker && r.g.settings?.quality === 'high' && !globalThis.__ios12 ? 1 : 2;
  const nextStep = (r, canvas) => canvas._terrainReady && targetStep(r) === 1 ? 1 : 2;
  function releaseChunk(canvas) {
    if (canvas._underlay) {
      canvas._underlay.width = 1;
      canvas._underlay.height = 1;
      canvas._underlay = null;
    }
    canvas.width = 1;
    canvas.height = 1;
  }
  function placeholder(m, cx, cy) {
    const canvas = document.createElement('canvas');
    canvas.width = 272;
    canvas.height = 144;
    canvas._terrainReady = false;
    const c = canvas.getContext('2d'),
      outdoor = m.id === 'village' || m.theme === 'forest';
    const night = outdoor && !C.biomeOf?.(m);
    const woodland = m.theme === 'forest' ? 19 : 0;
    const nightBases = [[30 + woodland, 37 + woodland, 28 + woodland], [38, 38, 34], [44, 36, 29], [20, 33, 31]];
    for (let y = cy * CHUNK; y < (cy + 1) * CHUNK; y++)
      for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
        const cell = (m.dungeonArt?.floorGrid || m.grid)[y]?.[x];
        if (!outdoor && cell !== 0 && cell !== 2) continue;
        const material = C.groundAt(m, x, y),
          q = (noise(x, y) - 0.5) * 5,
          base = night
            ? nightBases[material] || nightBases[0]
            : outdoor
            ? material === 3
              ? [35, 57, 51]
              : material === 2
                ? [88, 75, 51]
                : material === 1
                  ? [72, 74, 62]
                  : [58, 68, 49]
            : m.theme === 'mill' || m.plankFloor
              ? [47, 37, 29]
              : [48, 47, 41];
        const px = (x - cx * CHUNK - (y - cy * CHUNK)) * 8 + 136,
          py = (x - cx * CHUNK + (y - cy * CHUNK)) * 4 + 4;
        poly(
          c,
          [
            [px, py],
            [px + 8.2, py + 4.1],
            [px, py + 8.2],
            [px - 8.2, py + 4.1]
          ],
          'rgb(' + base.map(v => Math.round(v + q)).join(',') + ')'
        );
      }
    return canvas;
  }
  function acceptTexture(r, key, result) {
    const previous = r.floor.get(key);
    if (!previous) return;
    if (previous._underlay) {
      releaseChunk(previous._underlay);
      previous._underlay = null;
    }
    const canvas = document.createElement('canvas');
    canvas.width = result.width;
    canvas.height = result.height;
    const c = canvas.getContext('2d');
    const pixels = result.pixels instanceof Uint8ClampedArray ? result.pixels : new Uint8ClampedArray(result.pixels);
    const image = typeof ImageData === 'function' ? new ImageData(pixels, result.width, result.height) :
      c.createImageData(result.width, result.height);
    if (image.data !== pixels) image.data.set(pixels);
    c.putImageData(image, 0, 0);
    // v0.24 dungeon art: the floor's painted marks (ledger slabs, drains, stains…) are
    // drawn into the chunk once, so they cost nothing per frame (dungeon-art.js).
    if (C.paintFloorChunk) {
      const [cx, cy] = key.split(',').map(Number);
      C.paintFloorChunk(r, c, cx, cy, 1088 / result.width);
    }
    canvas._terrainReady = true;
    canvas._terrainStep = result.step || 1088 / result.width;
    canvas._loadedAt = now();
    if (previous._terrainReady) {
      // The refined texture replaces the coarse one on the same pixel grid.
      releaseChunk(previous);
    } else canvas._underlay = previous;
    r.floor.set(key, canvas);
  }
  R.disposeTerrain = function () {
    if (this.terrainWorker) {
      this.terrainWorker.terminate();
      this.terrainWorker = null;
    }
    if (this.floor instanceof Map) for (const canvas of this.floor.values()) releaseChunk(canvas);
    this.floor = null;
    this.floorMap = null;
    this.terrainQueue = [];
    this.terrainBusy = null;
    this.terrainEpoch = (this.terrainEpoch || 0) + 1;
  };
  R.makeFloor = function () {
    if (this.floor instanceof Map) for (const canvas of this.floor.values()) releaseChunk(canvas);
    this.floor = new Map();
    this.area = this.g.area;
    this.floorMap = this.g.map;
    this.floorRevision = this.floorMap.procedural?.revision;
    this.terrainEpoch = (this.terrainEpoch || 0) + 1;
    this.terrainQueue = [];
    this.terrainVisible = new Set();
    if (!this.terrainWorker && !this.terrainWorkerFailed && typeof Worker !== 'undefined') {
      try {
        this.terrainWorker = new Worker(workerURL);
        this.terrainWorker.onmessage = event => {
          const result = event.data;
          if (result.type !== 'chunk') return;
          this.terrainBusy = null;
          if (result.epoch === this.terrainEpoch && this.terrainVisible.has(result.key) &&
            (result.step !== 1 || targetStep(this) === 1))
            acceptTexture(this, result.key, result);
          this.pumpTerrain();
        };
        this.terrainWorker.onerror = () => {
          this.terrainWorkerFailed = true;
          this.terrainWorker?.terminate();
          this.terrainWorker = null;
          this.terrainBusy = null;
        };
      } catch {
        this.terrainWorkerFailed = true;
        this.terrainWorker = null;
      }
    }
    const m = this.g.map;
    if (this.terrainWorker)
      this.terrainWorker.postMessage({
        type: 'map',
        epoch: this.terrainEpoch,
        map: {
          id: m.id,
          w: m.w,
          h: m.h,
          theme: m.theme,
          grid: m.dungeonArt?.floorGrid || m.grid,
          floorStyle: m.dungeonArt?.style || C.dungeonStyle?.(m) || null,
          plankFloor: !!m.plankFloor,
          ground: m.ground,
          town: m.town || (m.id === 'hm_fells' ? m.safeZones?.[0] : null),
          roads: m.roads || [],
          terrainBiome: C.biomeOf?.(m) || null,
          props: (m.id === 'village' || m.theme === 'forest') && !C.biomeOf?.(m)
            ? (m.props || []).filter(p => p.type === 'tree').map(({ type, x, y, scale }) => ({ type, x, y, scale }))
            : []
        }
      });
  };
  R.pumpTerrain = function () {
    if (this.terrainBusy || !this.terrainWorker) return;
    while (this.terrainQueue.length) {
      const job = this.terrainQueue.shift(),
        canvas = this.floor.get(job.key);
      if (!canvas || canvas._terrainStep === targetStep(this) ||
        job.step !== nextStep(this, canvas) || !this.terrainVisible.has(job.key)) continue;
      this.terrainBusy = job;
      this.terrainWorker.postMessage({ type: 'chunk', epoch: this.terrainEpoch, ...job });
      break;
    }
  };
  R.drawFloor = function () {
    // Restarting an expedition can replace the grid without changing area.
    if (this.floorMap !== this.g.map || this.floorRevision !== this.g.map.procedural?.revision)
      this.makeFloor();
    const m = this.g.map,
      c = this.ctx,
      anchor = this.anchor || defaultAnchor,
      outdoor = m.id === 'village' || m.theme === 'forest';
    let b = this.bounds(1);
    if (outdoor) {
      const corners = [
        [-64, -64],
        [this.W + 64, -64],
        [-64, this.H + 64],
        [this.W + 64, this.H + 64]
      ].map(([sx, sy]) => {
        const a = (sx - this.W * anchor.x + this.cam.x) / 32,
          b = (sy - this.H * anchor.y + this.cam.y) / 16;
        return { x: (a + b) / 2, y: (b - a) / 2 };
      });
      b = {
        x0: Math.floor(Math.min(...corners.map(p => p.x))),
        y0: Math.floor(Math.min(...corners.map(p => p.y))),
        x1: Math.ceil(Math.max(...corners.map(p => p.x))),
        y1: Math.ceil(Math.max(...corners.map(p => p.y)))
      };
    }
    const visible = new Set(),
      queue = [],
      step = targetStep(this);
    // Keep every chunk on the same pixel grid while the camera interpolates.
    const left = Math.round(this.W * anchor.x - this.cam.x) - 544;
    const top = Math.round(this.H * anchor.y - this.cam.y) - 16;
    c.save();
    for (let cy = Math.floor(b.y0 / CHUNK); cy < Math.ceil(b.y1 / CHUNK); cy++)
      for (let cx = Math.floor(b.x0 / CHUNK); cx < Math.ceil(b.x1 / CHUNK); cx++) {
        const origin = this.project(cx * CHUNK, cy * CHUNK),
          sx = origin.x + left,
          sy = origin.y + top;
        if (sx > this.W || sx + 1088 < 0 || sy > this.H || sy + 576 < 0) continue;
        const key = cx + ',' + cy;
        visible.add(key);
        let canvas = this.floor.get(key);
        if (!canvas) {
          canvas = placeholder(m, cx, cy);
          this.floor.set(key, canvas);
        } else {
          this.floor.delete(key);
          this.floor.set(key, canvas);
        }
        if (canvas._terrainStep !== step && this.terrainBusy?.key !== key)
          queue.push({ key, cx, cy, step: nextStep(this, canvas) });
        if (canvas._underlay) {
          const alpha = Math.min(1, (now() - canvas._loadedAt) / 180);
          if (alpha < 1) {
            c.imageSmoothingEnabled = canvas._underlay._terrainStep !== 1;
            c.drawImage(canvas._underlay, sx, sy, 1088, 576);
            c.save();
            c.globalAlpha = alpha;
            c.imageSmoothingEnabled = canvas._terrainStep !== 1;
            c.drawImage(canvas, sx, sy, 1088, 576);
            c.restore();
            continue;
          } else {
            releaseChunk(canvas._underlay);
            canvas._underlay = null;
          }
        }
        c.imageSmoothingEnabled = canvas._terrainStep !== 1;
        if (canvas._terrainStep === 1) c.drawImage(canvas, sx, sy);
        else c.drawImage(canvas, sx, sy, 1088, 576);
      }
    c.restore();
    while (this.floor.size > 20) {
      const key = this.floor.keys().next().value,
        canvas = this.floor.get(key);
      this.floor.delete(key);
      releaseChunk(canvas);
    }
    this.terrainVisible = visible;
    this.terrainQueue = queue.sort(
      (a, b) =>
        b.step - a.step ||
        Math.hypot(a.cx * CHUNK + 8 - this.g.player.x, a.cy * CHUNK + 8 - this.g.player.y) -
        Math.hypot(b.cx * CHUNK + 8 - this.g.player.x, b.cy * CHUNK + 8 - this.g.player.y)
    );
    if (this.terrainWorker) this.pumpTerrain();
    else if (this.terrainQueue.length) {
      C.prepareTerrain(m);
      const job = this.terrainQueue.shift();
      acceptTexture(this, job.key, C.terrainChunk(m, job.cx, job.cy, job.step));
    }
    // The chunk texture carries the shore and swell at every quality. Two
    // batches of sparse highlights drift over ready water on Medium and High.
    if (outdoor && this.g.settings?.quality !== 'low') {
      const glints = C.waterGlints?.(m);
      if (glints?.size) this.drawWaterGlints(glints);
    }
  };
  R.drawWaterGlints = function (glints) {
    const c = this.ctx, time = this.g.time;
    const anchor = this.anchor || defaultAnchor;
    const bx = this.W * anchor.x - this.cam.x, by = this.H * anchor.y - this.cam.y;
    c.save();
    c.lineWidth = 1.2;
    for (let group = 0; group < 2; group++) {
      const phase = time * 0.78 + group * Math.PI;
      const drift = Math.sin(phase) * 3;
      c.strokeStyle = 'rgba(170,192,178,' + (0.13 + Math.cos(phase) * 0.085) + ')';
      c.beginPath();
      for (const key of this.terrainVisible) {
        const points = glints.get(key);
        if (!points || !this.floor.get(key)?._terrainReady) continue;
        for (let i = group; i < points.length; i += 2) {
          const p = points[i], x = p.x + bx + drift, y = p.y + by + drift * 0.2;
          if (x < -p.length || x > this.W + p.length || y < 0 || y > this.H) continue;
          c.moveTo(x - p.length * 0.5, y);
          c.lineTo(x + p.length * 0.5, y + 0.55);
        }
      }
      c.stroke();
    }
    c.restore();
  };
  R.fog = function (seen) {
    const c = this.ctx,
      g = this.g,
      m = g.map,
      p = C.renderPosition(g.player, this.alpha ?? 1),
      w = Math.ceil(this.W / 12),
      h = Math.ceil(this.H / 12);
    if (!this.fogCanvas) {
      this.fogCanvas = document.createElement('canvas');
    }
    const can = this.fogCanvas;
    can.width = w;
    can.height = h;
    const ctx = can.getContext('2d'),
      im = ctx.createImageData(w, h),
      data = im.data,
      radius = g.vision() - 2,
      exterior = C.backdropFor?.(m),
      anchor = this.anchor || defaultAnchor,
      ox = this.W * anchor.x - this.cam.x,
      oy = this.H * anchor.y - this.cam.y;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = (x * 12 - ox) / 32,
          b = (y * 12 - oy) / 16,
          wx = (a + b) / 2,
          wy = (b - a) / 2,
          d = Math.hypot(wx - p.x, wy - p.y),
          known = seen.has(Math.floor(wy) * m.w + Math.floor(wx));
        let opacity = Math.max(0, Math.min(known ? 0.76 : 0.93, (d - radius) * 0.16));
        if (C.safeAt(m, wx, wy)) opacity = 0;
        // Elevated wall faces inherit visibility from their supporting boundary, not
        // from the floor position behind their top edge in screen space.
        if (opacity > 0 && m.grid[Math.floor(wy)]?.[Math.floor(wx)] === 1 && C.ENVIRONMENT_ART) {
          for (let z = 0.5; z <= 2.5; z += 0.5) {
            const bx = Math.floor(wx + z),
              by = Math.floor(wy + z);
            if (m.grid[by]?.[bx] === 1 && C.ENVIRONMENT_ART.wallKnown(g, bx, by)) {
              const bd = Math.hypot(bx + 0.5 - p.x, by + 0.5 - p.y);
              opacity = Math.min(opacity, Math.max(0, Math.min(0.76, (bd - radius) * 0.16)));
            }
          }
        }
        if (exterior && (wx < 0 || wy < 0 || wx >= m.w || wy >= m.h))
          opacity = Math.min(opacity, 0.52);
        const i = (y * w + x) * 4;
        data[i] = m.id === 'village' || m.theme === 'forest' ? 5 : 9;
        data[i + 1] = m.id === 'village' || m.theme === 'forest' ? 10 : 8;
        data[i + 2] = 7;
        data[i + 3] = opacity * 255;
      }
    ctx.putImageData(im, 0, 0);
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(can, 0, 0, this.W, this.H);
    c.restore();
  };
  R.drawMap = function (canvas) {
    const c = canvas.getContext('2d'),
      g = this.g,
      m = g.map,
      mini = canvas.id === 'mini-map',
      ink = {
        vellum: '#17130d',
        unseen: '#1f1b14',
        floor: '#4a4334',
        road: '#5c4f38',
        water: '#22373a',
        outline: '#0a0705',
        bevel: '#6b5d44',
        route: '#c5ac73',
        ...C.MAP_INK
      },
      known = (x, y) => C.safeAt(m, x + 0.5, y + 0.5) || g.seen.has(y * m.w + x),
      open = (x, y) => m.grid[y]?.[x] === 0 || m.grid[y]?.[x] === 2,
      shown = (x, y) => open(x, y) && known(x, y);
    const span = Math.max(m.w, m.h);
    let scale = mini ? 160 / 42 : Math.min(640, span * 8) / span,
      x0 = mini ? g.player.x - 21 : 0,
      y0 = mini ? g.player.y - 21 : 0,
      width = mini ? 160 : Math.ceil(m.w * scale),
      height = mini ? 160 : Math.ceil(m.h * scale);
    let view;
    if (!mini && canvas.style) {
      let left = g.player.x, right = left, top = g.player.y, bottom = top;
      function include(x, y, margin = 0.5) {
        left = Math.min(left, x - margin);
        right = Math.max(right, x + margin);
        top = Math.min(top, y - margin);
        bottom = Math.max(bottom, y + margin);
      }
      for (let y = 0; y < m.h; y++)
        for (let x = 0; x < m.w; x++)
          if (shown(x, y)) include(x + 0.5, y + 0.5);
      if (m.id === 'village')
        for (const o of m.landmarks || []) include(o.x, o.y);
      if (g.gravePurse && g.gravePurse.area === g.area) include(g.gravePurse.x, g.gravePurse.y);

      const exploredWidth = Math.max(1, right - left) / 0.80,
        exploredHeight = Math.max(1, bottom - top) / 0.84,
        panelWidth = canvas.parentElement?.clientWidth;
      if (panelWidth) {
        // Fit the explored cells to the pane. Paint labels and markers at
        // display size while scaling the rooms underneath them.
        // A tablet's wide pane gets a map drawn at its own size (sharp names, more of
        // them finding room) instead of a 640-pixel one stretched.
        width = Math.min(C.touching?.() ? 960 : 640, panelWidth);
        const maxHeight = parseFloat(globalThis.getComputedStyle?.(canvas).maxHeight);
        height = Math.round(Math.min(width * 0.70, maxHeight || Infinity));
        scale = Math.min(width / exploredWidth, height / exploredHeight, 40);
        x0 = (left + right - width / scale) / 2;
        y0 = (top + bottom - height / scale) / 2;
        canvas.style.objectViewBox = '';
      } else {
        // A standalone canvas keeps its full-map projection. A display crop
        // also lets callers mount it later without shifting its marker coordinates.
        const zoom = Math.max(1, Math.min(width / (exploredWidth * scale),
          height / (exploredHeight * scale), 40 / scale)),
          w = width / zoom, h = height / zoom,
          x = Math.max(0, Math.min(width - w, (left + right) * scale / 2 - w / 2)),
          y = Math.max(0, Math.min(height - h, (top + bottom) * scale / 2 - h / 2));
        view = { left: x, top: y, right: x + w, bottom: y + h };
        canvas.style.objectViewBox = `inset(${y}px ${Math.max(0, width - x - w)}px ${Math.max(0, height - y - h)}px ${x}px)`;
      }
    }
    canvas.width = width;
    canvas.height = height;
    view ??= { left: 0, top: 0, right: width, bottom: height };

    c.fillStyle = ink.vellum;
    c.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 2; y < canvas.height; y += 5)
      for (let x = 1; x < canvas.width; x += 7) {
        const grain = (x * 29 ^ y * 43 ^ (x * y >>> 3)) & 15;
        if (grain > 8) {
          c.fillStyle = grain > 13 ? '#292218' : '#1f1a13';
          c.fillRect(x + grain % 3, y + grain % 4, grain > 13 ? 2 : 1, 1);
        }
      }
    const xy = o => ({ x: (o.x - x0) * scale, y: (o.y - y0) * scale }),
      startX = Math.max(0, Math.floor(x0)),
      startY = Math.max(0, Math.floor(y0)),
      endX = Math.min(m.w, Math.ceil(x0 + canvas.width / scale)),
      endY = Math.min(m.h, Math.ceil(y0 + canvas.height / scale));
    for (let y = startY; y < endY; y++)
      for (let x = startX; x < endX; x++) {
        const visible = shown(x, y);
        if (!visible && (m.id !== 'village' || !open(x, y))) continue;
        const l = Math.round((x - x0) * scale),
          t = Math.round((y - y0) * scale),
          r = Math.round((x + 1 - x0) * scale),
          b = Math.round((y + 1 - y0) * scale),
          w = r - l,
          h = b - t,
          water = m.grid[y][x] === 2,
          road = C.groundAt(m, x, y) === 2;
        c.fillStyle = !visible ? ink.unseen : water ? ink.water : road ? ink.road : ink.floor;
        c.fillRect(l, t, w, h);
        if (!visible) continue;

        // Ink follows the visible boundary, leaving open cells connected.
        const n = !shown(x, y - 1), e = !shown(x + 1, y),
          s = !shown(x, y + 1), west = !shown(x - 1, y);
        c.fillStyle = water ? '#3d5452' : ink.bevel;
        if (n) c.fillRect(l + 1, t + 1, w - 1, 1);
        if (west) c.fillRect(l + 1, t + 1, 1, h - 1);
        if (e) c.fillRect(r - 2, t + Math.floor(h / 2), 1, Math.ceil(h / 2));
        if (s) c.fillRect(l + Math.floor(w / 2), b - 2, Math.ceil(w / 2), 1);
        c.fillStyle = ink.outline;
        if (n) c.fillRect(l, t, w, 1);
        if (e) c.fillRect(r - 1, t, 1, h);
        if (s) c.fillRect(l, b - 1, w, 1);
        if (west) c.fillRect(l, t, 1, h);

        const fleck = (x * 41 ^ y * 67 ^ (x * y >>> 1)) & 7;
        if (w >= 4 && h >= 4 && fleck < 4) {
          c.fillStyle = water ? '#334b49' : road ? '#75654b' : '#38342a';
          c.fillRect(l + 2 + fleck % Math.max(1, w - 4), t + 2, water ? Math.max(1, w / 4) : 1, 1);
          if (!mini && w >= 12) {
            c.fillStyle = water ? '#1a2b2d' : '#554c39';
            c.fillRect(l + 4, b - 4, Math.floor(w / 4), 1);
          }
        }
      }
    const target = g.objective(),
      path = g.guidancePath(target);
    if (target) {
      const p = xy(g.player);
      c.strokeStyle = ink.route;
      c.lineWidth = mini ? 1 : 1.5;
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(p.x, p.y);
      for (const node of path) {
        const q = xy(node);
        c.lineTo(q.x, q.y);
      }
      c.stroke();
      c.setLineDash([]);
      const q = xy(target);
      c.fillStyle = ink.objective;
      c.fillRect(q.x - 2, q.y - 2, 5, 5);
    }
    for (const o of [
      ...g.npcs,
      ...g.objects.filter(o => ['exit', 'rest', 'shrine'].includes(o.type))
    ]) {
      if (!known(Math.floor(o.x), Math.floor(o.y))) continue;
      const p = xy(o);
      c.fillStyle = o.type === 'npc' ? ink.npc : o.type === 'rest' ? ink.rest : ink.exit;
      c.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    for (const e of g.enemies)
      if (
        e.hp > 0 &&
        g.los(g.player, e) &&
        Math.hypot(e.x - g.player.x, e.y - g.player.y) < 10 &&
        g.seen.has(Math.floor(e.y) * m.w + Math.floor(e.x))
      ) {
        const p = xy(e);
        c.fillStyle = ink.foe;
        c.fillRect(p.x - 1, p.y - 1, 3, 3);
      }
    if (!mini) {
      // Place landmark names without overlap: try several spots around each landmark and
      // keep only a marker dot when none is free. Names nearest the player get first pick.
      const placed = [],
        pad = 2,
        overlaps = r =>
          r.x < view.left ||
          r.y < view.top ||
          r.x + r.w > view.right ||
          r.y + r.h > view.bottom ||
          placed.some(
            q =>
              r.x < q.x + q.w + pad &&
              q.x < r.x + r.w + pad &&
              r.y < q.y + q.h + pad &&
              q.y < r.y + r.h + pad
          ),
        landmarks = (m.landmarks || [])
          .filter(o => m.id === 'village' || known(Math.floor(o.x), Math.floor(o.y)))
          .sort(
            (a, b) =>
              Math.hypot(a.x - g.player.x, a.y - g.player.y) -
              Math.hypot(b.x - g.player.x, b.y - g.player.y)
          );
      // v0.24 audit: landmark names on the shared map plate (was a flat box).
      const plate = C.Plates.style('map');
      for (const o of landmarks) {
        const p = xy(o),
          size = C.Plates.metrics(C.Plates.measure(c, o.name, plate), plate),
          w = size.w,
          h = size.h,
          spots = [
            [4, -h - 1],
            [4, 2],
            [-w - 4, -h - 1],
            [-w - 4, 2],
            [-w / 2, -h - 5],
            [-w / 2, 5]
          ];
        c.fillStyle = '#d7caa7';
        c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
        for (const [dx, dy] of spots) {
          const r = { x: p.x + dx, y: p.y + dy, w, h };
          if (overlaps(r)) continue;
          placed.push(r);
          C.Plates.draw(c, o.name, r.x, r.y + h / 2, { kind: 'map', align: 'left' });
          break;
        }
      }
    }
    const p = xy(g.player);
    c.fillStyle = ink.player;
    c.strokeStyle = ink.outline;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(p.x, p.y, mini ? 3 : 4, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    if (mini) {
      c.font = '8px Georgia';
      c.fillStyle = '#d2c29b';
      c.textAlign = 'left';
      c.fillText('N', 77, 12);
      c.fillStyle = ink.bevel;
      c.fillRect(79, 3, 1, 2);
      c.fillRect(79, 150, 1, 4);
      c.fillRect(6, 79, 4, 1);
      c.fillRect(150, 79, 4, 1);
    }
    if (g.gravePurse && g.gravePurse.area === g.area) {
      const point = xy(g.gravePurse);
      if (!mini || (point.x >= 0 && point.y >= 0 && point.x < width && point.y < height))
        this.drawPurseMarker?.(c, point);
    }
  };
  C.MAP_INK = {
    player: '#e9c27a', foe: '#a8452f', exit: '#7fa89a', npc: '#ead7aa',
    rest: '#d9af72', objective: '#f4d391', purse: '#f1d49a'
  };
})();
