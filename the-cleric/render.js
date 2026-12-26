'use strict';
(() => {
  // v0.24 audit: the shared plates (plates.js loads first in the page; Node suites may not).
  if (!globalThis.Cleric?.Plates && typeof require === 'function') require('./plates.js');
  const C = Cleric,
    TW = 64,
    TH = 32,
    defaultAnchor = Object.freeze({ x: 0.52, y: 0.53 }),
    backingLevels = [1600, 1280, 1100],
    timingWindow = 90,
    trimmedWindow = timingWindow - 9,
    backingResizeTolerance = 4,
    backingWarmup = 2,
    backingRetry = 10,
    recoveryHeadroom = 0.0175,
    cameraEase = 0.3;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const palettes = {
    village: ['#394235', '#454c3b', '#303b32'],
    crypt: ['#434541', '#4b4d45', '#353a37'],
    forest: ['#3d4937', '#465139', '#303f32'],
    mill: ['#4b413a', '#564940', '#3b3731'],
    monastery: ['#535147', '#5b584b', '#41433c'],
    sanctum: ['#49423f', '#554a41', '#383c36']
  };
  const hash = (x, y, s = 0) => {
    let n = Math.sin(x * 127.1 + y * 311.7 + s * 59.3) * 43758.5453;
    return n - Math.floor(n);
  };
  function poly(ctx, points, fill, stroke) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  class Renderer {
    constructor(canvas, game) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      if (!this.ctx && globalThis.__ios12) {
        // A 1 GB iPad can refuse a new canvas context while older buffers are still held.
        try {
          for (const c of document.querySelectorAll('canvas')) {
            if (c !== canvas && c.id !== 'world' && c.width * c.height > 256 * 256) {
              c.width = 1;
              c.height = 1;
            }
          }
        } catch {}
        this.ctx = canvas.getContext('2d', { alpha: false });
      }
      if (!this.ctx) throw new Error('The world canvas could not be created.');
      this.g = game;
      this.W = 1100;
      this.H = 650;
      this.cam = { x: 0, y: 0 };
      this.area = null;
      this.floor = null;
      this.sprites = new Map();
      this.scale = 1;
      this.anchor = { ...defaultAnchor };
      this.backingStep = 0;
      this.frameIntervals = [];
      const render = this.render;
      this.render = (alpha, dt, drawDt = dt) => {
        // The interval belongs to the previous frame. Resize before drawing the next one.
        // Synchronous tools should call render(alpha, 0, drawDt) to opt out of timing.
        if (this.backingQuality !== this.g.settings?.quality) this.resize();
        else this.recordRenderTime(this.backingArea === this.g.area ? dt : 0);
        return render.call(this, alpha, drawDt);
      };
      this.resize();
    }
    resize() {
      const r = this.canvas.getBoundingClientRect(),
        ratio = r.width / Math.max(1, r.height);
      this.W = C.worldWidth?.(C.touching?.(), r.width, r.height) || 1100;
      this.H = Math.round(Math.max(530, Math.min(1700, this.W / ratio)));
      // Keep the camera and tile projection in world pixels and cap raster work.
      const density = globalThis.__ios12 ? 1 : (globalThis.devicePixelRatio || 1);
      const quality = this.g.settings?.quality, displayWidth = Math.round(r.width * density);
      if (this.backingDisplayWidth === undefined ||
        Math.abs(displayWidth - this.backingDisplayWidth) > backingResizeTolerance ||
        quality !== this.backingQuality) {
        this.backingDisplayWidth = displayWidth;
        this.backingQuality = quality;
        this.backingArea = this.g.area;
        this.backingStep = 0;
        this.resetBackingGuard();
      }
      this.lowQuality = quality === 'low';
      this.backingLevel = this.lowQuality ? this.W : backingLevels[this.backingStep];
      const width = Math.min(this.backingLevel, Math.max(this.W, displayWidth)),
        height = Math.round(this.H * width / this.W);
      if (this.canvas.width !== width) this.canvas.width = width;
      if (this.canvas.height !== height) this.canvas.height = height;
      if (this.canvas.style) this.canvas.style.imageRendering = 'auto';
      this.ctx.setTransform(this.canvas.width / this.W, 0, 0, this.canvas.height / this.H, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
      this.rasterScale = this.canvas.width / this.W;
      this.vignette = null;
      C.Plates.clear();
      const view = this.contentRect(r);
      this.updateCameraAnchor(0, this.hudRect?.('.topbar', view), this.hudRect?.('#bossbar', view),
        this.hudRect?.('.bottom-hud', view), view, true);
    }
    resetBackingGuard() {
      this.backingGuardSettled = false;
      this.backingTrial = undefined;
      this.backingWait = backingWarmup;
      this.backingWindowMean = undefined;
      this.rejectedRecoveryMean = undefined;
      this.frameIntervals.length = 0;
    }
    backingLimit(step) {
      // In wide windows, prefer 1100 when 1280 is close to the usual 26 ms limit.
      return step === 1 && this.backingDisplayWidth >= 1440 ? 0.024 : 0.026;
    }
    recordRenderTime(dt) {
      const intervals = this.frameIntervals;
      if (this.backingGuardDisabled || this.lowQuality || this.g.settings?.quality === 'low') {
        intervals.length = 0;
        this.backingWindowMean = undefined;
        return;
      }
      if (this.backingArea !== this.g.area) {
        this.backingArea = this.g.area;
        const trial = this.backingTrial;
        this.resetBackingGuard();
        if (trial) {
          this.backingStep = trial.from;
          this.resize();
        }
        return;
      }
      if (!(dt > 0 && dt <= 0.25)) return;
      if (this.backingWait > 0) {
        this.backingWait -= dt;
        return;
      }
      const maxWidth = Math.min(backingLevels[0], this.backingDisplayWidth);
      intervals.push(dt);
      if (intervals.length < timingWindow) return;
      intervals.sort((a, b) => a - b);
      const fastest = intervals[0];
      // Discard the slowest tenth. Sum differences to keep steady intervals exact at thresholds.
      let excess = 0;
      for (let i = 1; i < trimmedWindow; i++) excess += intervals[i] - fastest;
      const mean = fastest + excess / trimmedWindow;
      intervals.length = 0;

      const previous = this.backingWindowMean;
      this.backingWindowMean = mean;
      const trial = this.backingTrial, limit = this.backingLimit(this.backingStep);
      if (trial) {
        if (previous === undefined) return;
        const upward = trial.from > this.backingStep;
        const accepted = Math.max(previous, mean) <= (upward ? limit : trial.mean * 0.9);
        this.backingTrial = undefined;
        this.backingWindowMean = undefined;
        if (!accepted) {
          this.backingStep = trial.from;
          if (upward) this.rejectedRecoveryMean = trial.mean;
          this.resize();
        }
        if (upward || !accepted || Math.max(previous, mean) <= limit ||
          !backingLevels.some(level => level <= this.canvas.width * 0.9))
          this.settleBackingGuard();
        else this.evaluateBackingDown(mean, previous);
        return;
      }
      if (!this.backingGuardSettled) {
        this.evaluateBackingDown(mean, previous);
        return;
      }
      // A settled scene can become busy again. Respect the same cooldown,
      // two-window threshold and measured 10% gain as the initial trial.
      if (mean > limit && previous > limit) {
        this.rejectedRecoveryMean = undefined;
        if (backingLevels.some(level => level <= this.canvas.width * 0.9))
          this.evaluateBackingDown(mean, previous);
        return;
      }
      if (this.canvas.width >= maxWidth) return;
      // Re-arm a rejected step after load changes. This avoids periodically trying the
      // same wider canvas again when the lower canvas is already capped at refresh rate.
      if (mean > recoveryHeadroom && previous > recoveryHeadroom) this.rejectedRecoveryMean = undefined;
      const recoveryLimit = Math.min(recoveryHeadroom, (this.rejectedRecoveryMean ?? Infinity) - 0.001);
      if (mean <= recoveryLimit && previous <= recoveryLimit) {
        const step = backingLevels.findLastIndex(level => level > this.canvas.width);
        this.tryBackingStep(step, Math.max(mean, previous));
      }
    }
    evaluateBackingDown(mean, previous) {
      const next = backingLevels.findIndex(level => level <= this.canvas.width * 0.9);
      const limit = this.backingLimit(this.backingStep);
      if (previous === undefined) return;
      if (next === -1 || (this.backingStep > 0 && mean <= limit && previous <= limit)) {
        const fast = mean <= recoveryHeadroom && previous <= recoveryHeadroom;
        this.settleBackingGuard(fast ? 0 : backingRetry);
        // On a new area the two fast windows already qualify as recovery samples.
        if (fast && this.canvas.width < Math.min(backingLevels[0], this.backingDisplayWidth)) {
          const step = backingLevels.findLastIndex(level => level > this.canvas.width);
          this.tryBackingStep(step, Math.max(mean, previous));
        }
      } else if (mean > limit && previous > limit) {
        this.tryBackingStep(next, Math.min(mean, previous));
      }
    }
    tryBackingStep(step, mean) {
      this.backingGuardSettled = false;
      this.backingTrial = { from: this.backingStep, mean };
      this.backingStep = step;
      this.backingWindowMean = undefined;
      this.resize();
    }
    settleBackingGuard(wait = backingRetry) {
      this.backingGuardSettled = true;
      this.backingWait = wait;
      this.backingWindowMean = undefined;
    }
    updateCameraAnchor(dt, topbar, bossbar, bottomHud, rect, resized = false) {
      // Latch the tallest panel during the opening ease. Dialogue changes after that
      // point leave the framing steady until the panel closes or the viewport changes.
      const newBossBand = bossbar && (!this.bossBandVisible || rect?.width !== this.bossBandWidth ||
        rect?.height !== this.bossBandHeight);
      if (!bossbar || newBossBand) {
        this.bossBandTop = bossbar?.bottom;
        this.bossBandElapsed = 0;
      } else if (this.bossBandElapsed < cameraEase) {
        this.bossBandTop = Math.max(this.bossBandTop, bossbar.bottom);
      }
      this.bossBandWidth = rect?.width;
      this.bossBandHeight = rect?.height;
      const band = bottomHud && rect?.height
        ? [Math.max(topbar?.bottom || 0, this.bossBandTop ?? 0) * rect.height / this.H,
            bottomHud.top * rect.height / this.H]
        : null;
      const previous = this.anchorBand;
      if (resized || !!bossbar !== this.bossBandVisible || !!band !== !!previous ||
        band?.some((y, i) => Math.abs(y - previous[i]) > 2)) {
        this.anchorBand = band;
        this.bossBandVisible = !!bossbar;
        const lowerLimit = bossbar ? (bottomHud?.top - 3.67 * TH) / this.H : defaultAnchor.y;
        const target = band
          ? Math.max(0.40, Math.min(defaultAnchor.y, lowerLimit, (band[0] + band[1]) / (2 * rect.height)))
          : defaultAnchor.y;
        if (target !== this.anchorTarget || newBossBand) {
          if (!bossbar || newBossBand || this.bossBandElapsed >= cameraEase) {
            this.anchorFrom = this.anchor.y;
            this.anchorElapsed = 0;
          }
          this.anchorTarget = target;
        }
      }
      this.bossBandElapsed += dt;
      if (this.anchorElapsed >= cameraEase) return;
      this.anchorElapsed = Math.min(cameraEase, this.anchorElapsed + dt);
      const t = this.anchorElapsed / cameraEase;
      this.anchor.y = this.anchorFrom + (this.anchorTarget - this.anchorFrom) * t * t * (3 - 2 * t);
    }
    project(x, y, z = 0) {
      return { x: (x - y) * 32, y: (x + y) * 16 - z };
    }
    screen(x, y, z = 0) {
      const q = this.project(x, y, z);
      return { x: q.x - this.cam.x + this.W * this.anchor.x, y: q.y - this.cam.y + this.H * this.anchor.y };
    }
    /**
     * Review F12: the client rectangle the world is actually painted in. The canvas
     * uses object-fit: contain, so a window taller or wider than the world's
     * 1100 x 530..1700 frame has bars; picking and HUD anchoring map through this
     * rectangle, not the whole element.
     */
    contentRect(r = this.canvas.getBoundingClientRect()) {
      if (!r?.width || !r.height || !this.W || !this.H) return r;
      const k = Math.min(r.width / this.W, r.height / this.H),
        width = this.W * k,
        height = this.H * k;
      // H is rounded to whole pixels, so an ordinary window has sub-pixel bars: none.
      if (r.width - width < 1 && r.height - height < 1) return r;
      const left = (r.left ?? r.x ?? 0) + (r.width - width) / 2,
        top = (r.top ?? r.y ?? 0) + (r.height - height) / 2;
      return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top };
    }
    /** True when a client point lies on the painted world, not on the contain bars. */
    onWorld(cx, cy) {
      const v = this.contentRect();
      if (!v?.width) return true;
      const left = v.left ?? v.x ?? 0, top = v.top ?? v.y ?? 0;
      return cx >= left && cx <= left + v.width && cy >= top && cy <= top + v.height;
    }
    fromScreen(cx, cy) {
      const r = this.contentRect(),
        sx = ((cx - r.left) / r.width) * this.W,
        sy = ((cy - r.top) / r.height) * this.H;
      let a = sx - this.W * this.anchor.x + this.cam.x,
        b = sy - this.H * this.anchor.y + this.cam.y;
      return { x: (a / 32 + b / 16) / 2, y: (b / 16 - a / 32) / 2 };
    }
    isEntityVisible(e) {
      const g = this.g,
        p = C.renderPosition(g.player, this.alpha ?? 1),
        q = C.renderPosition(e, this.alpha ?? 1);
      if (Math.hypot(q.x - p.x, q.y - p.y) > g.vision() + 1) return false;
      return g.area === 'village' || g.los(p, q);
    }
    render(alpha = 1, dt = 1 / 60) {
      this.alpha = alpha;
      const g = this.g,
        c = this.ctx,
        outdoor = g.area === 'village' || g.map.theme === 'forest',
        p = { ...g.player, ...C.renderPosition(g.player, alpha) };
      if (!this.floor || this.area !== g.area) {
        this.makeFloor();
        let q = this.project(p.x, p.y);
        this.cam = { x: q.x, y: q.y };
      }
      let q = this.project(p.x, p.y);
      if (g.cameraSnap) {
        this.cam = { x: q.x, y: q.y };
        g.cameraSnap = false;
      }
      // A new 'hurt' effect means the paladin actually lost health this frame (not a guard or ward).
      this.damagePulse = Math.max(0, (this.damagePulse || 0) - dt);
      const hurtFx = g.fx.findLast?.(f => f.type === 'hurt');
      if (hurtFx && hurtFx !== this.lastHurtFx && hurtFx.life >= hurtFx.total - 0.05)
        this.damagePulse = 0.45;
      this.lastHurtFx = hurtFx;
      const smoothing = 1 - Math.exp(-11 * Math.min(0.1, dt));
      this.cam.x += (q.x - this.cam.x) * smoothing;
      this.cam.y += (q.y - this.cam.y) * smoothing;
      c.fillStyle = outdoor ? C.biomeOf?.(g.map) ? '#090c0a' : '#080b0a' : '#0a0908';
      c.fillRect(0, 0, this.W, this.H);
      c.save();
      if (g.hitShake && g.settings.shake)
        c.translate(
          (Math.random() - 0.5) * g.hitShake * 40 * g.settings.shake,
          (Math.random() - 0.5) * g.hitShake * 30 * g.settings.shake
        );
      this.drawFloor();
      this.bloodStains(outdoor);
      for (const z of g.zones) this.zone(z);
      for (const h of g.hazards) this.hazard(h);
      let layers = [];
      const seen = g.seen,
        bounds = this.bounds(5);
      for (let y = bounds.y0; y < bounds.y1; y++)
        for (let x = bounds.x0; x < bounds.x1; x++) {
          if (g.map.grid[y][x] !== 1) continue;
          if (
            ![
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1]
            ].some(([a, b]) => g.map.grid[y + b]?.[x + a] === 0)
          )
            continue;
          if (
            g.area !== 'village' &&
            !(C.ENVIRONMENT_ART?.wallKnown(g, x, y) ?? seen.has(y * g.map.w + x)) &&
            Math.hypot(x - p.x, y - p.y) > g.vision() + 1
          )
            continue;
          layers.push({ x: x + 0.5, y: y + 0.5, type: 'wall', depth: x + y + 1 });
        }
      for (const o of g.map.props)
        if (
          o.x >= bounds.x0 - 8 &&
          o.x <= bounds.x1 + 8 &&
          o.y >= bounds.y0 - 8 &&
          o.y <= bounds.y1 + 8
        )
          layers.push({
            ...o,
            depth:
              o.x + o.y + (['building', 'ub_structure'].includes(o.type) ? (o.w + o.h) * 0.5 : 0),
            prop: true
          });
      // v0.24 vegetation: tall ground cover joins the depth sort (vegetation-art.js).
      if (this.vegetationLayers) this.vegetationLayers(layers);
      for (const o of g.objects)
        if (
          !(o.type === 'seal' && o.broken) &&
          !(o.type === 'corven' && g.flags.corvenDefeated) &&
          this.isEntityVisible(o)
        )
          layers.push({ ...o, depth: o.x + o.y, object: true });
      for (const o of [...(g.groundDrops?.() || []), ...(g.goldDrops?.() || [])])
        if (this.isEntityVisible(o)) layers.push({ ...o, depth: o.x + o.y, object: true });
      const outdoorGrade = outdoor && this.outdoorActorGrade !== false;
      const groundLuma = outdoorGrade ? C.foeGroundLuma?.(g.map) : undefined;
      for (const a of [...g.enemies, ...g.npcs]) {
        if (!this.isEntityVisible(a)) continue;
        const pos = C.renderPosition(a, alpha);
        layers.push({ ...a, ...pos, depth: pos.x + pos.y, actor: true,
          outdoorGrade: outdoorGrade && !(a.hp <= 0), groundLuma: a.npc ? undefined : groundLuma });
      }
      layers.push({ ...p, type: 'player', depth: p.x + p.y, actor: true });
      for (const d of g.decoys)
        layers.push({ ...p, ...d, type: 'decoy', depth: d.x + d.y, actor: true });
      layers.sort((a, b) => a.depth - b.depth);
      for (const e of layers) {
        if (g.area !== 'village' && Math.hypot(e.x - p.x, e.y - p.y) > 11) continue;
        let s = this.screen(e.x, e.y);
        if (s.x < -220 || s.x > this.W + 220 || s.y < -200 || s.y > this.H + 220) continue;
        c.save();
        c.translate(s.x, s.y);
        if (e.type === 'wall') this.wall(e);
        else if (e.actor) this.actor(e);
        else if (e.veg) this.vegetation(e);
        else if (e.prop) this.prop(e);
        else this.object(e);
        c.restore();
      }
      for (const f of g.fx.slice(-64)) this.effect(f);
      if (this.combatAuras) this.combatAuras();
      this.fog(seen);
      this.light();
      for (const f of g.floats) {
        let s = this.screen(f.x, f.y, 56 + (1 - f.life) * 28);
        c.globalAlpha = Math.min(1, f.life * 2);
        // v0.24 audit: serif numbers with a dark ink outline (was a 1px black offset).
        const word = /[A-Z]{3}/.test(f.text);
        c.font = word
          ? 'bold 10px Georgia, "Times New Roman", serif'
          : 'bold 15px Georgia, "Times New Roman", serif';
        c.textAlign = 'center';
        c.lineJoin = 'round';
        c.lineWidth = word ? 3 : 3.5;
        c.strokeStyle = '#120b06e6';
        c.strokeText(word ? f.text.split('').join(String.fromCharCode(8202)) : f.text, s.x, s.y);
        c.fillStyle = f.color;
        c.fillText(word ? f.text.split('').join(String.fromCharCode(8202)) : f.text, s.x, s.y);
        c.globalAlpha = 1;
      }
      this.labels();
      c.restore();
      if (this.damagePulse > 0) this.damageVignette();
    }
    bloodStains(outdoor) {
      const g = this.g, c = this.ctx;
      if (outdoor) {
        const stains = C.outdoorBloodStains?.(g);
        if (!stains?.length) return;
        c.save();
        for (const stain of stains) {
          const { x, y } = this.screen(stain.x, stain.y);
          if (x + stain.radius < 0 || x - stain.radius > this.W ||
              y + stain.radius < 0 || y - stain.radius > this.H || !this.isEntityVisible(stain)) continue;
          C.drawOutdoorBloodStain(c, stain, x, y, g.time);
        }
        c.restore();
        return;
      }
      for (const e of g.enemies) {
        if (!(e.hp <= 0) || g.bloodless?.(e) || !this.isEntityVisible(e)) continue;
        const { x, y } = this.screen(e.x, e.y);
        const direction = hash(e.x, e.y) * Math.PI * 2;
        const spread = e.boss ? 20 : e.type === 'rat' ? 8 : 13;
        c.save();
        c.translate(x, y + 2);
        c.scale(1, 0.5);
        c.rotate(direction);
        c.fillStyle = '#53242190';
        c.beginPath();
        c.ellipse(0, 0, spread * 0.68, spread * 0.39, 0, 0, Math.PI * 2);
        c.fill();
        for (let i = 0; i < 9; i++) {
          const reach = hash(e.x, e.y, i + 1), radius = 0.6 + (1 - reach) * 1.7;
          c.fillStyle = i % 3 === 0 ? '#782f28a8' : '#40191abc';
          c.beginPath();
          c.ellipse(spread * (0.32 + reach), (hash(e.y, i, 19) - 0.5) * spread,
            radius, radius * 0.72, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
    }
    /** Brief red pulse at the screen edges when the paladin takes damage. */
    damageVignette() {
      const c = this.ctx;
      if (!c.createRadialGradient) return;
      const t = Math.min(1, this.damagePulse / 0.45),
        r = Math.hypot(this.W, this.H) / 2,
        grad = c.createRadialGradient(this.W / 2, this.H / 2, r * 0.55, this.W / 2, this.H / 2, r);
      grad.addColorStop(0, 'rgba(150,20,10,0)');
      grad.addColorStop(1, 'rgba(150,20,10,' + (0.38 * t).toFixed(3) + ')');
      c.save();
      c.fillStyle = grad;
      c.fillRect(0, 0, this.W, this.H);
      c.restore();
    }
    shadow(w = 14, h = 6) {
      const c = this.ctx;
      c.fillStyle = '#070c09aa';
      c.beginPath();
      c.ellipse(0, 1, w, h, 0, 0, Math.PI * 2);
      c.fill();
    }
    actor(e) {
      const c = this.ctx,
        g = this.g,
        p = g.player,
        dead = e.hp !== undefined && e.hp <= 0;
      if (dead) {
        c.globalAlpha = 0.6;
        c.fillStyle = '#4d2820';
        c.beginPath();
        c.ellipse(0, 0, e.boss ? 25 : 13, e.boss ? 9 : 5, -0.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#756956';
        c.fillRect(-8, -3, 10, 3);
        return;
      }
      if (e.type === 'decoy') c.globalAlpha = 0.42;
      this.shadow(e.boss ? 25 : 13, e.boss ? 9 : 5);
      if (e.type === 'rat' || e.type === 'hound') {
        const hound = e.type === 'hound', step = e.moving ? C.walkFrame(e.step, 4) : 0;
        const face = (e.state === 'windup' ? e.attackFace : e.face) || 0;
        const flip = Math.cos(face) - Math.sin(face) < 0;
        const key = e.type + ':' + step, width = 38, height = 23, x = -24, y = -17;
        let source = this.sprites?.get(key);
        if (!source && typeof ImageData === 'function') {
          source = document.createElement('canvas');
          source.width = width * 2;
          source.height = height * 2;
          const brush = source.getContext('2d', { willReadFrequently: true });
          brush.scale(2, 2);
          brush.translate(-x, -y);
          const stride = [0, 2.4, 0.55, -2.4][step];
          const rise = [0, -1, -0.45, 0.6][step];
          const dark = '#1d1712', shade = '#33291f', fur = '#4c3d2e', light = '#6b5a45';
          const oval = (cx, cy, rx, ry, angle, colour) => {
            brush.fillStyle = colour;
            brush.beginPath();
            brush.ellipse(cx, cy, rx, ry, angle, 0, Math.PI * 2);
            brush.fill();
          };
          const stroke = (colour, line, ax, ay, bx, by, cx, cy) => {
            brush.strokeStyle = colour;
            brush.lineWidth = line;
            brush.beginPath();
            brush.moveTo(ax, ay);
            brush.quadraticCurveTo(bx, by, cx, cy);
            brush.stroke();
          };
          brush.lineCap = 'round';
          const rump = hound ? -9 : -8, shoulder = hound ? 3 : 1;
          const tail = hound ? -20 : -21;
          stroke(dark, 2.5, rump, -8, -23, -10, tail, (hound ? -1 : 4) + stride / 2);
          stroke(hound ? '#69524d' : '#8c6e67', hound ? 1.4 : 1, rump, -8.5, -23, -10.5, tail, (hound ? -1 : 4) + stride / 2);
          // The far legs pass behind the belly before the lit legs cross it.
          for (const [leg, direction] of [[rump, -1], [shoulder, 1]]) {
            const foot = leg - stride * direction + 1;
            stroke(dark, 2.8, leg + 1, -8, leg, -4, foot, -1);
            oval(foot + 0.7, -0.75, 1.9, 0.8, 0, shade);
          }
          const coat = brush.createLinearGradient(-5, -15, 1, -2);
          coat.addColorStop(0, light);
          coat.addColorStop(0.35, fur);
          coat.addColorStop(0.72, shade);
          coat.addColorStop(1, dark);
          oval(-3, -8.4 + rise, hound ? 10 : 9.7, hound ? 5.3 : 5.8, -0.19, coat);
          oval(rump, -7.3 + rise, hound ? 4.2 : 4.8, 4.2, 0.32, coat);
          oval(shoulder, -8.6 + rise, hound ? 4.3 : 3.8, 4.5, -0.35, coat);
          for (const [leg, direction] of [[rump, 1], [shoulder, -1]]) {
            const foot = leg + stride * direction;
            stroke(fur, 2.8, leg, -8 + rise, leg + 2, -4, foot, 0.5);
            stroke(shade, 1.4, leg + 0.7, -6.5 + rise, leg + 2, -3, foot + 0.5, 0.5);
            oval(foot + 0.8, 0.55, 2.1, 0.95, 0, shade);
          }
          for (let j = 0; j < 22; j++) {
            const tx = -11 + hash(j, 2) * 16;
            const spine = -13 + Math.pow((tx + 4) / 8, 2) * 2.3;
            const ty = spine + hash(j, 3) * 6 + rise;
            stroke(j % 4 ? '#81705aab' : '#161613d0', j % 4 ? 0.75 : 0.95,
              tx, ty, tx - 0.8, ty + 0.45, tx - 2.2, ty + 1.35);
          }
          const head = -10.6 + rise;
          oval(7.5, head + 1, hound ? 5.4 : 4.9, hound ? 3.5 : 3.15, 0.44, coat);
          oval(10.3, head + 2.7, 3.1, hound ? 1.9 : 1.35, 0.34, shade);
          oval(12.5, head + 3.1, 1.05, 0.77, 0.1, dark);
          oval(6, head - 2, hound ? 1.3 : 1.85, hound ? 2.7 : 2, -0.43, fur);
          oval(6, head - 2.2, hound ? 0.65 : 1.05, hound ? 1.6 : 1.15, -0.43, '#8c6e67');
          stroke('#a6836b', 0.55, 5.2, head - 3.5, 6, head - 3.4, 6.7, head - 2.3);
          oval(9, head + 0.6, 1.05, 0.88, 0, '#100b08');
          oval(9.2, head + 0.36, 0.52, 0.46, 0, '#cfab7c');
          for (let j = 0; j < 3; j++)
            stroke('#9186759c', 0.42, 10.1, head + 2.5 + j * 0.33,
              12.2, head + 1.9 + j * 0.79, 14.4, head + 1.55 + j * 1.3);
          this.sprites?.set(key, source);
        }
        if (source) {
          const rect = { x: 0, y: 0, w: source.width, h: source.height };
          const tone = e.hit > 0 ? 'saturate(.5) brightness(1.7)' : '';
          const painted = C.ActorGrade?.frame(source, rect, width + 2, height + 2,
            { flip, outdoor: e.outdoorGrade, groundLuma: e.groundLuma, tone, scale: this.rasterScale });
          c.save();
          c.imageSmoothingEnabled = true;
          if (painted) c.drawImage(painted, (flip ? -x - width : x) - 1, y - 1, width + 2, height + 2);
          else {
            if (flip) c.scale(-1, 1);
            c.drawImage(source, x, y, width, height);
          }
          c.restore();
        }
        return;
      }
      const npc = e.type === 'npc' || (e.type === 'corven' && e.object),
        n = C.NPCS[e.npc || e.type];
      let boss = e.boss,
        scale = boss ? (e.type === 'saint' ? 1.65 : 1.3) : 1;
      c.scale(scale, scale);
      let walking = e.active || (e.type === 'player' && this.lastStep !== p.step),
        step = Math.sin((e.type === 'player' ? p.step : g.time * 6) + e.x) * (walking ? 2.3 : 0.35);
      if (e.type === 'player') this.lastStep = p.step;
      let robe =
        e.type === 'player'
          ? { light: '#b9ab8c', blood: '#8c6561', nature: '#68744e', shadow: '#696176' }[p.domain]
          : n?.color ||
            {
              shambler: '#616650',
              guard: '#777769',
              listener: '#8c7f66',
              sealer: '#794b48',
              watcher: '#726786',
              fire: '#977052',
              warden: '#8a8d78',
              matron: '#788757',
              miller: '#956a51',
              corven: '#a08b62',
              saint: '#b0a38b'
            }[e.type] ||
            '#62594a';
      let skin =
        n?.face ||
        (['shambler', 'warden', 'saint', 'guard'].includes(e.type) ? '#a1a88b' : '#b6a186');
      if (e.type === 'matron') {
        for (let j = 0; j < 5; j++) {
          c.strokeStyle = j % 2 ? '#52623e' : '#827146';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(j * 4 - 8, -15);
          c.lineTo((j - 2) * 17, 2 + Math.abs(j - 2) * 2);
          c.lineTo((j - 2) * 22, -1);
          c.stroke();
        }
      }
      if (e.type === 'saint') {
        c.strokeStyle = '#8e886b';
        c.lineWidth = 2;
        for (let j = -1; j <= 1; j += 2) {
          c.beginPath();
          c.moveTo(j * 7, -34);
          c.lineTo(j * 24, -41);
          c.lineTo(j * 31, -28);
          c.moveTo(j * 5, -26);
          c.lineTo(j * 21, -22);
          c.lineTo(j * 27, -10);
          c.stroke();
        }
        c.strokeStyle = '#b8a46b';
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(0, -55, 18, 7, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = '#14100c';
      c.fillRect(-7, -12 + step, 6, 12);
      c.fillRect(2, -12 - step, 6, 12);
      c.fillStyle = '#4f463a';
      c.fillRect(-8, -2 + step, 8, 3);
      c.fillRect(2, -2 - step, 8, 3);
      poly(
        c,
        [
          [-9, -12],
          [-10, -28],
          [-7, -37],
          [7, -37],
          [11, -27],
          [9, -12],
          [12, -8],
          [-12, -8]
        ],
        robe,
        '#0a0705'
      );
      poly(
        c,
        [
          [-9, -12],
          [-7, -34],
          [-2, -36],
          [-1, -10]
        ],
        '#d8b08028'
      );
      poly(
        c,
        [
          [4, -35],
          [10, -28],
          [9, -11],
          [12, -8],
          [3, -9]
        ],
        '#10141a62'
      );
      c.fillStyle = '#5b4933';
      c.fillRect(-10, -19, 20, 3);
      c.fillStyle = '#9a7448';
      c.fillRect(-1, -19, 4, 3);
      if (e.type === 'guard' || e.type === 'warden' || e.type === 'player') {
        poly(
          c,
          [
            [-10, -34],
            [-5, -38],
            [4, -37],
            [9, -33],
            [7, -27],
            [-8, -27]
          ],
          '#74786a',
          '#b3b39b77'
        );
        c.fillStyle = '#d1a764';
        c.fillRect(-1, -34, 2, 7);
      }
      poly(
        c,
        [
          [-7, -35],
          [-9, -43],
          [-6, -51],
          [1, -54],
          [7, -49],
          [9, -41],
          [5, -35]
        ],
        robe,
        '#0a0705'
      );
      poly(
        c,
        [
          [-4, -43],
          [-3, -48],
          [3, -48],
          [6, -43],
          [4, -36],
          [-3, -37]
        ],
        skin
      );
      c.fillStyle = '#30352c';
      c.fillRect(-2, -44, 2, 2);
      c.fillRect(3, -44, 2, 2);
      c.fillStyle = '#8c7a5f';
      c.fillRect(0, -40, 4, 1);
      if (e.type === 'shambler' || e.type === 'warden' || e.type === 'saint') {
        c.fillStyle = '#27362b';
        c.fillRect(-3, -40, 7, 2);
        c.fillRect(1, -45, 2, 5);
        c.fillStyle = e.type === 'saint' ? '#ddb787' : '#b2bf87';
        c.fillRect(-2, -44, 2, 1);
        c.fillRect(3, -44, 2, 1);
      }
      if (npc) {
        c.fillStyle = skin;
        c.fillRect(-14, -28, 5, 11);
        c.fillRect(10, -28, 4, 11);
        if (e.npc === 'hester') {
          c.fillStyle = '#614936';
          c.fillRect(-6, -29, 12, 17);
          c.fillStyle = '#b99e76';
          c.fillRect(12, -21, 3, 10);
        }
        if (e.npc === 'mara') {
          c.fillStyle = '#d1c9b0';
          c.fillRect(-7, -50, 14, 4);
        }
        return;
      }
      let attack = e.type === 'player' ? p.attack > 0 : e.state === 'windup',
        right = Math.cos(e.face || 0) - Math.sin(e.face || 0) > 0;
      let side = right ? 1 : -1;
      if (e.type === 'player' && p.guard) {
        poly(
          c,
          [
            [-20, -32],
            [-9, -35],
            [-7, -20],
            [-13, -11],
            [-20, -18]
          ],
          '#746e58',
          '#c4ae70'
        );
        c.fillStyle = '#cab270';
        c.fillRect(-15, -29, 2, 10);
      } else {
        c.fillStyle = skin;
        c.fillRect(-14, -29 + step, 5, 13);
        if (e.type === 'player' || e.type === 'guard')
          poly(
            c,
            [
              [-20, -29],
              [-10, -31],
              [-7, -20],
              [-13, -13],
              [-20, -18]
            ],
            '#5f6455',
            '#aaa080'
          );
      }
      c.save();
      c.translate(10 * side, -29);
      c.rotate(attack ? side * -1.3 : side * -0.18);
      c.fillStyle = skin;
      c.fillRect(-2, -1, 5, 13);
      c.fillStyle = '#6f5334';
      c.fillRect(-1, -19, 3, 29);
      c.fillStyle = '#858b7a';
      poly(
        c,
        [
          [-6, -19],
          [-5, -26],
          [3, -29],
          [8, -24],
          [7, -17]
        ],
        e.type === 'sealer' ? '#9e5751' : '#9b9e8a',
        '#14100c'
      );
      c.fillStyle = '#b9ab8c';
      c.fillRect(-4, -26, 6, 2);
      if (e.type === 'player' && g.flags.altar) {
        c.fillStyle = C.DOMAINS[p.domain].color;
        c.fillRect(-2, -23, 3, 4);
      }
      c.restore();
      if (e.mark > 0) {
        c.strokeStyle = '#e4c478';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(0, -63, 5, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#e8d6a2';
        c.fillRect(-1, -67, 2, 8);
        c.fillRect(-4, -64, 8, 2);
      }
      if (e.root > 0 || e.slow > 0) {
        c.strokeStyle = '#96a36b';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-15, 0);
        c.lineTo(-4, -12);
        c.lineTo(5, 2);
        c.lineTo(13, -10);
        c.stroke();
      }
      if (e.state === 'windup') {
        c.strokeStyle = '#d6b56f';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(
          0,
          -61,
          7,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * (1 - e.wind / (e.boss ? 1.05 : 0.8))
        );
        c.stroke();
      }
      if (e.hit > 0) {
        c.globalCompositeOperation = 'screen';
        c.fillStyle = '#ffc98b55';
        c.fillRect(-10, -50, 20, 40);
      }
      if (!e.boss && e.hp !== undefined && e.hp < e.maxHP) {
        c.globalCompositeOperation = 'source-over';
        if (C.Plates) C.Plates.gauge(c, -14, -65, 28, 3, e.hp / e.maxHP, { kind: 'health', elite: e.elite });
      }
    }
    prop(e) {
      const c = this.ctx;
      if (e.type === 'building') {
        this.building(e);
        return;
      }
      if (e.type === 'tree') return;
      this.shadow(12, 5);
      if (e.type === 'torch') return; // Standing, cemetery and camp lights have dedicated painters.
      if (e.type === 'tomb') {
        poly(
          c,
          [
            [-16, -5],
            [6, -14],
            [19, -6],
            [-4, 5]
          ],
          '#656656',
          '#343d30'
        );
        poly(
          c,
          [
            [-12, -7],
            [-13, -28],
            [-6, -34],
            [2, -30],
            [3, -12]
          ],
          '#757866',
          '#414b3b'
        );
        c.strokeStyle = '#424e3b';
        c.beginPath();
        c.moveTo(-8, -28);
        c.lineTo(-7, -14);
        c.moveTo(-12, -22);
        c.lineTo(-3, -22);
        c.stroke();
        return;
      }
      if (e.type === 'shelf') {
        const M = C.PropMaterials;
        M.paint(c, 'monastery-bookcase', 54, 60, 27, 49, k => {
          M.shadow(k, 0, 0, 24, 8);
          M.poly(k, [[-17, -42], [13, -45], [19, -40], [18, 0], [13, 3], [-16, 0]],
            M.gradient(k, -18, -38, 18, 1, '#8a6e53', '#503d2c', '#32271e'), '#211c16');
          const r = M.rng(181);
          for (let row = 0; row < 3; row++) {
            const y = -38 + row * 12;
            M.poly(k, [[-13, y], [13, y - 1], [13, y + 9], [-13, y + 9]], '#28201b');
            for (let i = 0, x = -12; i < 7; i++) {
              const w = 2.8 + r(), h = 5 + r() * 4;
              M.poly(k, [[x, y + 9], [x - 0.6, y + 9 - h], [x + w, y + 9 - h], [x + w, y + 9]],
                M.gradient(k, x, y, x + w, y, '#8c7d68', ['#493330', '#4b4c37', '#514233'][i % 3]));
              if (i % 2) M.line(k, [[x + 0.3, y + 6], [x + w - 0.4, y + 6]], '#a89a7370', 0.55);
              x += w;
            }
            M.line(k, [[-15, y + 10], [14, y + 10]], '#a493725f', 1);
          }
          M.iron(k, [[13, -36], [17, -37], [17, -29], [13, -28]]);
          M.rivet(k, 15, -33);
        });
        return;
      }
      if (e.type === 'gear') {
        const M = C.PropMaterials;
        M.shadow(c, 0, 5, 28, 8);
        c.save();
        c.translate(0, -18);
        c.rotate(this.g.time * 0.25);
        M.paint(c, 'mill-wheel', 62, 62, 31, 31, k => {
          for (let i = 0; i < 12; i++) {
            k.save();
            k.rotate((i * Math.PI) / 6);
            M.iron(k, [[-2.4, -26], [3, -26], [4, -18], [-3.6, -18]]);
            if (i % 2 === 0) M.iron(k, [[-3, -20], [3, -20], [2, -3], [-2, -3]]);
            k.restore();
          }
          k.beginPath();
          k.ellipse(0, 0, 20, 20, 0, 0, Math.PI * 2);
          k.strokeStyle = M.gradient(k, -20, -20, 20, 20, '#a18c6c', '#534c40', '#252a27');
          k.lineWidth = 6;
          k.stroke();
          M.oval(k, 0, 0, 7, 7, '#2b2c26');
          M.rivet(k, 0, 0);
          for (let i = 0; i < 13; i++) {
            const angle = i * Math.PI / 6.5;
            M.oval(k, Math.cos(angle) * 20, Math.sin(angle) * 20, 1.7, 0.9, '#926745a3');
          }
        });
        c.restore();
        return;
      }
      if (e.type === 'bell') {
        const M = C.PropMaterials;
        M.paint(c, 'last-bell-frame', 94, 129, 47, 114, k => {
          M.shadow(k, 0, 4, 42, 12);
          for (const x of [-30, 30]) {
            M.stone(k, [[x - 8, 0], [x - 8, -8], [x, -12], [x + 8, -7], [x + 8, 0], [x, 5]],
              x * 41, ['#787d70', '#53594f', '#343d35']);
            M.poly(k, [[x - 4, -6], [x - 5, -103], [x + 5, -103], [x + 4, -6]],
              M.gradient(k, x - 5, -100, x + 5, -25, '#7e6950', '#483d30', '#302922'), '#1a1b18');
            M.line(k, [[x, -8], [x - 1, -56], [x, -94]], '#9b876655', 1);
            M.iron(k, [[x - 6, -96], [x + 6, -96], [x + 6, -90], [x - 6, -91]]);
          }
          M.iron(k, [[-36, -106], [36, -106], [34, -95], [-34, -95]]);
          for (const x of [-27, -17, 0, 17, 27]) M.rivet(k, x, -100);
          M.line(k, [[0, -96], [0, -83], [0, -71]], '#3d3932', 4);
          M.poly(k, [[-22, -42], [-14, -52], [-11, -74], [-8, -79], [8, -79], [11, -74], [14, -52], [22, -42]],
            M.gradient(k, -17, -64, 20, -48, '#635945', '#9c8860', '#504b38', '#262921'), '#27241e');
          M.oval(k, 0, -42, 22, 4.7, '#373129');
          M.oval(k, 0, -42.1, 18, 2.7, '#171816');
          M.line(k, [[0, -43], [0, -36]], '#635945', 2);
          M.oval(k, 0, -34, 3, 2.7, '#685a41');
          M.line(k, [[-14, -51], [-6, -49], [10, -50], [15, -52]], '#aea080a0', 0.85);
        });
        return;
      }
      if (e.type === 'crate') {
        C.PropMaterials.timberBox(c, 'crate');
        return;
      }
      // A low chipped block gives unclassified map props a grounded silhouette.
      c.lineWidth = 0.7;
      poly(c, [[-11, -4], [-10, -17], [-4, -21], [5, -20], [11, -15], [10, -3], [2, 2], [-8, 1]],
        '#555249', '#343027');
      poly(c, [[-10, -17], [-4, -21], [5, -20], [11, -15], [2, -12], [-6, -13]],
        '#878171', '#534c40');
      poly(c, [[2, -12], [11, -15], [10, -3], [2, 2]], '#433f35');
      for (let i = 0; i < 17; i++) {
        const x = -8.5 + hash(i, 2) * 10, y = -2 - hash(i, 8) * 13;
        c.fillStyle = i % 3 ? '#bfb39a72' : '#2f2c267f';
        c.fillRect(x, y, 0.7 + hash(i, 3), 0.6);
      }
      c.fillStyle = '#526041bb';
      c.fillRect(-8, -1.5, 5, 1.3);
    }
    building(e) {
      const c = this.ctx,
        w = e.w * 32,
        h = e.h * 16,
        kind = e.kind,
        tower = kind === 'tower',
        height = tower ? 130 : kind === 'chapel' ? 90 : 58;
      const near =
        Math.hypot(this.g.player.x - (e.x + e.w * 0.5), this.g.player.y - (e.y + e.h * 0.5)) < 4;
      if (near) c.globalAlpha = 0.65;
      // Isometric footprint expands toward the two grid axes.
      const a = { x: 0, y: 0 },
        b = { x: w, y: e.w * 16 },
        d = { x: -e.h * 32, y: h },
        z = { x: w - e.h * 32, y: e.w * 16 + h };
      poly(
        c,
        [
          [a.x, a.y - height],
          [b.x, b.y - height],
          [z.x, z.y - height],
          [d.x, d.y - height]
        ],
        '#8c8369',
        '#262f24'
      );
      poly(
        c,
        [
          [d.x, d.y],
          [z.x, z.y],
          [z.x, z.y - height],
          [d.x, d.y - height]
        ],
        '#5d6250',
        '#30392b'
      );
      poly(
        c,
        [
          [b.x, b.y],
          [z.x, z.y],
          [z.x, z.y - height],
          [b.x, b.y - height]
        ],
        '#404c3d',
        '#283225'
      );
      c.strokeStyle = '#2b3024';
      c.lineWidth = 4;
      for (let i = 0; i <= e.w; i++) {
        let px = i * 32 - e.h * 32,
          py = i * 16 + h;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(px, py - height);
        c.stroke();
      }
      c.lineWidth = 2;
      let ridgeX = (w - e.h * 32) / 2,
        ridgeY = (e.w * 16 + h) / 2 - height - 35;
      poly(
        c,
        [
          [a.x - 8, a.y - height],
          [b.x + 8, b.y - height],
          [ridgeX + w * 0.5, ridgeY],
          [ridgeX - w * 0.5, ridgeY]
        ],
        '#45483a',
        '#242e22'
      );
      poly(
        c,
        [
          [d.x - 8, d.y - height],
          [z.x + 8, z.y - height],
          [ridgeX + w * 0.5, ridgeY],
          [ridgeX - w * 0.5, ridgeY]
        ],
        '#555240',
        '#282f24'
      );
      for (let i = 1; i < 7; i++) {
        c.strokeStyle = '#242f2455';
        c.beginPath();
        c.moveTo(
          d.x + (i * (ridgeX - w * 0.5 - d.x)) / 7,
          d.y - height + (i * (ridgeY - d.y + height)) / 7
        );
        c.lineTo(
          z.x + (i * (ridgeX + w * 0.5 - z.x)) / 7,
          z.y - height + (i * (ridgeY - z.y + height)) / 7
        );
        c.stroke();
      }
      const wx = z.x - 30,
        wy = z.y - height * 0.55;
      c.fillStyle = '#b69a5c';
      c.fillRect(wx - 9, wy - 12, 16, 21);
      c.fillStyle = '#eed099';
      c.fillRect(wx - 7, wy - 10, 12, 17);
      c.fillStyle = '#454936';
      c.fillRect(wx - 2, wy - 11, 2, 20);
      c.fillRect(wx - 8, wy - 2, 14, 2);
      c.fillStyle = '#242b21';
      c.fillRect(z.x - 64, z.y - 34, 22, 36);
      c.strokeStyle = '#7d795e';
      c.strokeRect(z.x - 64, z.y - 34, 22, 36);
      if (kind === 'chapel') {
        c.strokeStyle = '#c8bc8b';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(ridgeX, -height - 65);
        c.lineTo(ridgeX, -height - 30);
        c.moveTo(ridgeX - 10, -height - 52);
        c.lineTo(ridgeX + 10, -height - 52);
        c.stroke();
      }
      if (tower) {
        c.fillStyle = '#1d291d';
        c.fillRect(ridgeX - 17, ridgeY + 10, 34, 34);
        poly(
          c,
          [
            [ridgeX - 13, ridgeY + 38],
            [ridgeX - 7, ridgeY + 24],
            [ridgeX + 7, ridgeY + 24],
            [ridgeX + 13, ridgeY + 38]
          ],
          '#a5915f'
        );
      }
      if (kind === 'forge') {
        c.fillStyle = '#c58a45';
        c.fillRect(z.x - 24, z.y - 24, 12, 17);
        c.fillStyle = '#f2c06f';
        c.fillRect(z.x - 21, z.y - 18, 6, 10);
      }
    }
    object(e) {
      const c = this.ctx,
        g = this.g;
      this.shadow(e.type === 'exit' ? 16 : 12, 5);
      if (e.type === 'exit') {
        let locked = e.requires && !g.flags[e.requires];
        poly(
          c,
          [
            [-16, 0],
            [-18, -35],
            [-12, -48],
            [0, -53],
            [12, -48],
            [18, -35],
            [16, 0]
          ],
          '#4f5947',
          '#92997b'
        );
        poly(
          c,
          [
            [-11, 0],
            [-12, -33],
            [-8, -41],
            [0, -45],
            [8, -41],
            [12, -33],
            [11, 0]
          ],
          locked ? '#1d2921' : '#263f33'
        );
        c.fillStyle = locked ? '#706748' : '#c3a568';
        c.fillRect(-2, -36, 4, 28);
        for (let i = 0; i < 3; i++) {
          c.fillStyle = locked ? '#383c2c' : '#bda87888';
          c.fillRect(-8 + i * 7, -30, 2, 16);
        }
        return;
      }
      if (e.type === 'shrine' || e.type === 'borrow' || e.type === 'domain' || e.type === 'rest') {
        poly(
          c,
          [
            [-17, 0],
            [0, 8],
            [18, 0],
            [0, -9]
          ],
          '#6b6b55',
          '#9a9779'
        );
        poly(
          c,
          [
            [-12, -2],
            [-12, -16],
            [12, -16],
            [12, -2],
            [0, 4]
          ],
          '#686c54',
          '#a2a384'
        );
        let col = C.DOMAINS[e.domain || g.player.domain].color;
        c.strokeStyle = col;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, -28, 7, 0, Math.PI * 2);
        c.moveTo(0, -39);
        c.lineTo(0, -17);
        c.moveTo(-10, -28);
        c.lineTo(10, -28);
        c.stroke();
        c.fillStyle = '#eedca4';
        c.fillRect(-12, -24, 2, 9);
        c.fillRect(10, -24, 2, 9);
        return;
      }
      if (e.type === 'seal') {
        // v0.24 audit: a carved stone stele on a plinth with a glowing sigil (was a
        // ring, a flat diamond and a bar).
        const tint = e.boss === 'matron' ? '#a7b974' : '#d0806a';
        c.save();
        c.globalAlpha = 0.55;
        c.strokeStyle = tint;
        c.lineWidth = 1.5;
        c.beginPath();
        c.ellipse(0, -2, 22, 10.5, 0, 0, Math.PI * 2);
        c.stroke();
        c.globalAlpha = 1;
        this.shadow(15, 6);
        poly(c, [[-14, -4], [0, -11], [14, -4], [0, 3]], '#5e5a4e', '#1b1915');
        poly(c, [[-14, -4], [0, 3], [0, 6], [-14, -1]], '#3c392f');
        poly(c, [[0, 3], [14, -4], [14, -1], [0, 6]], '#2e2b24');
        const stone = c.createLinearGradient ? c.createLinearGradient(-7, 0, 7, 0) : null;
        if (stone?.addColorStop) {
          stone.addColorStop(0, '#8a8471');
          stone.addColorStop(0.55, '#5b5648');
          stone.addColorStop(1, '#35322a');
        }
        poly(c, [[-7, -5], [-7, -31], [0, -38], [7, -31], [7, -5], [0, -2]], stone || '#5b5648', '#15130f');
        c.fillStyle = '#ffffff14';
        c.fillRect(-6, -30, 1, 24);
        if (c.createRadialGradient) {
          const glow = c.createRadialGradient(0, -21, 0, 0, -21, 13);
          glow.addColorStop(0, tint + 'aa');
          glow.addColorStop(1, tint + '00');
          c.fillStyle = glow;
          c.fillRect(-13, -34, 26, 26);
        }
        c.strokeStyle = tint;
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(0, -30);
        c.lineTo(4, -21);
        c.lineTo(0, -12);
        c.lineTo(-4, -21);
        c.closePath();
        c.moveTo(0, -27);
        c.lineTo(0, -15);
        c.moveTo(-3, -21);
        c.lineTo(3, -21);
        c.stroke();
        c.restore();
        return;
      }
      if (e.type === 'chest') {
        C.PropMaterials.timberBox(c, 'chest', e.opened);
        return;
      }
      if (e.type === 'corven') {
        this.actor({ ...e, type: 'corven', npc: 'corven' });
        return;
      }
      if (e.type === 'prisoner') {
        const M = C.PropMaterials;
        M.paint(c, 'mill-prisoner', 58, 60, 29, 48, k => {
          M.shadow(k, 0, 2, 24, 7);
          M.poly(k, [[-10, 0], [-4, -12], [-9, -15], [-6, -26], [6, -26], [12, -14],
            [6, -9], [10, 0], [2, -2], [-3, 1]],
            M.gradient(k, -8, -25, 10, 2, '#797168', '#514940', '#2d2823'), '#2a2824');
          M.oval(k, 1, -30, 5.2, 7, M.gradient(k, -4, -35, 7, -25, '#b7a08a', '#8e7463', '#65594c'));
          M.line(k, [[-4, -29], [-4, -35], [0, -36], [5, -32]], '#50473d', 1.5);
          M.line(k, [[-0.8, -30], [1.4, -29.8], [4.1, -30.4]], '#594638', 0.7);
          for (let x = -16; x <= 16; x += 8)
            M.iron(k, [[x - 2, 3], [x - 1.5, -42], [x + 1.1, -42], [x + 1.5, 3]]);
          for (const y of [-40, -8])
            M.iron(k, [[-20, y], [20, y], [19, y + 3], [-19, y + 3]]);
          M.rivet(k, 15, -6);
        });
        return;
      }
      if (e.type === 'graves') {
        this.prop({ type: 'tomb' });
        return;
      }
      if (e.type === 'valve') {
        // v0.24 audit: an iron pipe with a bronze-rimmed wheel (was a stroked circle).
        this.shadow(11, 4);
        c.fillStyle = '#1b1915';
        c.fillRect(-4, -16, 8, 17);
        c.fillStyle = '#3b3731';
        c.fillRect(-3, -16, 6, 16);
        c.fillStyle = '#6b6457';
        c.fillRect(-2, -16, 1, 16);
        c.fillStyle = '#7b4a2a';
        c.fillRect(1, -9, 2, 3);
        c.lineCap = 'round';
        c.strokeStyle = '#120f0c';
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(0, -19, 12, 9, 0, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = '#8c6a42';
        c.lineWidth = 2.6;
        c.stroke();
        c.strokeStyle = '#d0a865';
        c.lineWidth = 0.9;
        c.beginPath();
        c.ellipse(0, -19.6, 12, 9, 0, Math.PI * 1.05, Math.PI * 1.75);
        c.stroke();
        c.strokeStyle = '#4c3b28';
        c.lineWidth = 2;
        c.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI) / 3 + 0.3;
          c.moveTo(Math.cos(a) * 11, -19 + Math.sin(a) * 8);
          c.lineTo(-Math.cos(a) * 11, -19 - Math.sin(a) * 8);
        }
        c.stroke();
        c.fillStyle = '#1a140e';
        c.beginPath();
        c.arc(0, -19, 3.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#c09a5a';
        c.beginPath();
        c.arc(-0.6, -19.6, 1.5, 0, Math.PI * 2);
        c.fill();
        c.lineCap = 'butt';
        return;
      }
      // v0.24 audit: lore with a story or Afterbell action (registers, rites, ledgers,
      // testimonies…) is a wooden lectern with an open book (was a flat box with a
      // paper rectangle). The flour ledger keeps a sack beside it.
      this.shadow(17, 6);
      if (e.type === 'flour') C.PropMaterials.sack(c, -15, 1, 8);
      poly(c, [[-8, -1], [0, -5], [8, -1], [0, 3]], '#3a2a1b', '#0e0905');
      c.fillStyle = '#0e0905';
      c.fillRect(-3, -19, 6, 18);
      c.fillStyle = '#4a3522';
      c.fillRect(-2, -19, 4, 17);
      c.fillStyle = '#6e5133';
      c.fillRect(-2, -19, 1, 17);
      poly(c, [[-16, -19], [-2, -28], [17, -21], [3, -12]], '#4d3723', '#0e0905');
      poly(c, [[-16, -19], [3, -12], [3, -10], [-16, -17]], '#2e2014');
      poly(c, [[3, -12], [17, -21], [17, -19], [3, -10]], '#22170e');
      poly(c, [[-13, -19.5], [-3, -26], [1, -24.5], [-9, -17.5]], '#dcc59c', '#6b5638');
      poly(c, [[1, -24.5], [12, -21.5], [2, -15], [-9, -17.5]], '#cdb487', '#6b5638');
      c.strokeStyle = '#8c7557';
      c.lineWidth = 0.7;
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        c.moveTo(-10 + i * 1.5, -19.5 - i * 1.2);
        c.lineTo(-3 + i * 1.5, -24 - i * 0.4 + i * 0.6);
        c.moveTo(3 + i * 0.5, -22.5 + i * 1.6);
        c.lineTo(9 + i * 0.3, -21.2 + i * 1.4);
      }
      c.stroke();
      c.fillStyle = '#8e2f28';
      c.fillRect(1, -15, 1, 7);
      c.fillStyle = '#b08a50';
      c.fillRect(-16, -19, 2, 2);
      c.fillRect(15, -21, 2, 2);
    }
    zone(z) {
      const c = this.ctx,
        s = this.screen(z.x, z.y),
        col =
          {
            enemySeal: '#bd5d55',
            bloodrite: '#c7796a',
            sanctuary: '#dfc981',
            grove: '#a5bd87',
            wild: '#8da568',
            shadow: '#aa9ac4'
          }[z.kind] || '#b1b77d';
      c.save();
      c.translate(s.x, s.y);
      c.strokeStyle = col;
      c.globalAlpha = Math.min(0.65, z.life * 0.6);
      c.lineWidth = 1;
      c.fillStyle = col + '18';
      c.beginPath();
      c.ellipse(0, 0, z.r * 32, z.r * 16, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      for (let i = 0; i < 8; i++) {
        let a = (i * Math.PI) / 4 + this.g.time * 0.15,
          x = Math.cos(a) * z.r * 28,
          y = Math.sin(a) * z.r * 14;
        c.fillStyle = col;
        c.fillRect(x - 1, y - 3, 2, 6);
      }
      c.restore();
    }
    effect(f) {
      const c = this.ctx,
        s = this.screen(f.x, f.y);
      let progress = 1 - f.life / f.total;
      c.save();
      c.globalAlpha = Math.min(1, (f.life / f.total) * 2);
      c.strokeStyle = f.color;
      c.fillStyle = f.color;
      c.lineWidth = 2;
      if (f.type === 'beam') {
        let t = this.screen(f.tx, f.ty, 25);
        c.shadowColor = f.color;
        c.shadowBlur = 10;
        c.lineWidth = 5 * (1 - progress) + 1;
        c.beginPath();
        c.moveTo(s.x, s.y - 30);
        c.lineTo(t.x, t.y);
        c.stroke();
      } else if (f.type === 'swing') {
        c.beginPath();
        let vx = Math.cos(f.face) - Math.sin(f.face),
          vy = (Math.cos(f.face) + Math.sin(f.face)) * 0.5,
          a = Math.atan2(vy, vx);
        c.globalAlpha *= 0.55;
        c.lineWidth = 1.4;
        c.ellipse(s.x, s.y - 45, 31, 13, 0, a - 0.8 + progress * 1.2, a + 0.15 + progress * 1.2);
        c.stroke();
      } else if (f.type === 'ring' || f.type === 'roots') {
        c.beginPath();
        c.ellipse(s.x, s.y, progress * f.r * 32, progress * f.r * 16, 0, 0, Math.PI * 2);
        c.stroke();
      } else
        for (let i = 0; i < 8; i++) {
          let a = (i * Math.PI) / 4,
            rr = progress * (f.type === 'death' ? 38 : 20);
          c.fillRect(s.x + Math.cos(a) * rr, s.y - (f.z || 35) + Math.sin(a) * rr * 0.6, 2, 3);
        }
      c.restore();
    }
    light() {
      const c = this.ctx,
        g = this.g,
        outdoor = g.area === 'village' || g.map.theme === 'forest',
        L = C.GFX28_LIGHT;
      const shadeX = this.W * this.anchor.x, shadeY = this.H * (this.anchor.y - 0.02);
      const key = this.W + ',' + this.H + ',' + outdoor + ',' + shadeX + ',' + shadeY;
      if (this.vignette?.key !== key) {
        const gr = c.createRadialGradient(shadeX, shadeY, Math.min(this.W, this.H) * L.vignetteStart,
          shadeX, shadeY, Math.max(this.W, this.H) * 0.57);
        const edge = outdoor ? L.outdoorEnd : L.indoorEnd;
        gr.addColorStop(0, edge.slice(0, 7) + '00');
        gr.addColorStop(0.57, outdoor ? '#01040332' : '#04030228');
        gr.addColorStop(1, edge);
        this.vignette = { key, gr };
      }
      c.fillStyle = this.vignette.gr;
      c.fillRect(0, 0, this.W, this.H);
      c.save();
      c.globalCompositeOperation = 'screen';
      const sources = [
        ...g.map.props.filter(o => o.type === 'torch'),
        ...g.objects.filter(o => ['rest', 'shrine', 'domain', 'borrow'].includes(o.type))
      ];
      for (const t of sources) {
        if (!this.isEntityVisible(t)) continue;
        const ground = this.screen(t.x, t.y),
          flame = this.screen(t.x, t.y, t.type === 'torch' ? 43 : 38);
        if (
          ground.x < -156 ||
          ground.x > this.W + 156 ||
          ground.y < -80 ||
          ground.y > this.H + 98
        )
          continue;
        const f = g.settings.quality === 'low' ? 1 :
          1 + Math.sin(g.time * 6.1 + t.x) * 0.028 + Math.sin(g.time * 10.7 + t.y) * 0.012;
        const r = (t.type === 'torch' ? (outdoor ? L.outdoorTorchRadius : L.torchRadius) : 104) * f;
        c.save();
        c.translate(ground.x, ground.y);
        c.scale(1, 0.5);
        const pool = c.createRadialGradient(0, 0, 0, 0, 0, r);
        pool.addColorStop(0, outdoor ? '#f0b46788' : '#f0ad5a55');
        pool.addColorStop(0.28, outdoor ? '#db974f50' : '#d9884438');
        pool.addColorStop(0.56, '#c35e2920');
        pool.addColorStop(1, '#c35e2900');
        c.fillStyle = pool;
        c.fillRect(-r, -r, r * 2, r * 2);
        c.restore();
        const hr = 67 * f;
        const halo = c.createRadialGradient(flame.x, flame.y, 0, flame.x, flame.y, hr);
        halo.addColorStop(0, '#f0a04064');
        halo.addColorStop(0.32, '#d4813232');
        halo.addColorStop(1, '#c35e2900');
        c.fillStyle = halo;
        c.fillRect(flame.x - hr, flame.y - hr, hr * 2, hr * 2);
      }
      const p = C.renderPosition(g.player, this.alpha ?? 1);
      const { x, y } = this.screen(p.x, p.y, 15), r = L.heroRadius;
      const fill = c.createRadialGradient(x, y, r * 0.18, x, y, r);
      const colour = outdoor ? L.outdoorHeroFill : L.heroFill;
      fill.addColorStop(0, colour);
      fill.addColorStop(1, colour.slice(0, 7) + '00');
      c.fillStyle = fill;
      c.fillRect(x - r, y - r, r * 2, r * 2);
      c.restore();
      if (g.settings.brightness < 1) {
        c.fillStyle = `rgba(0,0,0,${1 - g.settings.brightness})`;
        c.fillRect(0, 0, this.W, this.H);
      } else if (g.settings.brightness > 1) {
        c.fillStyle = `rgba(190,180,158,${(g.settings.brightness - 1) * 0.2})`;
        c.fillRect(0, 0, this.W, this.H);
      }
    }
    portrait(canvas, id) {
      canvas.width = 80;
      canvas.height = 90;
      const c = canvas.getContext('2d');
      c.fillStyle = '#2a3527';
      c.fillRect(0, 0, 80, 90);
      let n = C.NPCS[id] || C.NPCS.mara;
      c.fillStyle = n.color;
      poly(
        c,
        [
          [4, 90],
          [11, 56],
          [30, 47],
          [55, 49],
          [72, 68],
          [78, 90]
        ],
        n.color
      );
      poly(
        c,
        [
          [20, 55],
          [17, 28],
          [26, 10],
          [45, 7],
          [61, 24],
          [62, 47],
          [51, 61],
          [29, 62]
        ],
        n.hair
      );
      poly(
        c,
        [
          [29, 24],
          [49, 23],
          [56, 39],
          [50, 55],
          [37, 59],
          [27, 47]
        ],
        n.face
      );
      c.fillStyle = '#2d3227';
      c.fillRect(30, 35, 6, 3);
      c.fillRect(46, 35, 5, 3);
      c.fillStyle = '#7d6951';
      c.fillRect(37, 47, 11, 2);
      c.fillStyle = '#c9b57f';
      c.fillRect(37, 67, 4, 16);
      c.fillRect(31, 72, 16, 3);
    }
  }
  C.GFX28_LIGHT = Object.freeze({
    get nightMultiply() { return C.NIGHT_GROUND_TINT; },
    vignetteStart: 0.30,
    outdoorEnd: '#010403e6',
    indoorEnd: '#040302e0',
    torchRadius: 150,
    outdoorTorchRadius: 175,
    heroRadius: 70,
    heroFill: '#ffe3bd19',
    outdoorHeroFill: '#ffe3bd1e'
  });
  Renderer.prototype.anchor = defaultAnchor;
  C.Renderer = Renderer;
})();
