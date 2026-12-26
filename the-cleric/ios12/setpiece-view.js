"use strict";
(() => {
  var _a, _b, _c;
  const C = Cleric;
  if (!C.Renderer) return;
  const R = C.Renderer.prototype, reduced = (_a = globalThis.matchMedia) == null ? void 0 : _a.call(globalThis, "(prefers-reduced-motion: reduce)");
  C.setpieceLine = function(bar, arena, time) {
    let line = bar.querySelector(".setpiece-line");
    const words = (arena == null ? void 0 : arena.lineUntil) > time ? arena.spec.line : "";
    if (!line && words) {
      line = document.createElement("p");
      line.className = "setpiece-line";
      line.setAttribute("role", "status");
      Object.assign(line.style, {
        margin: "9px auto 0",
        padding: "7px 10px",
        maxWidth: "max-content",
        color: "#f3ddb0",
        background: "#170f0ce8",
        borderBottom: "1px solid #82623a",
        font: "italic bold clamp(16px, 2.4vw, 26px)/1.2 Georgia, serif"
      });
      bar.querySelector("#boss-health").parentElement.after(line);
    }
    if (!line) return;
    if (line.textContent !== words) line.textContent = words;
    line.hidden = !words;
  };
  let visibleGame;
  (_b = globalThis.addEventListener) == null ? void 0 : _b.call(globalThis, "keydown", (e) => {
    if (e.repeat || (visibleGame == null ? void 0 : visibleGame.paused) || !(visibleGame == null ? void 0 : visibleGame.skipSetpieceIntro())) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  (_c = globalThis.addEventListener) == null ? void 0 : _c.call(globalThis, "pointerdown", () => {
    if (!(visibleGame == null ? void 0 : visibleGame.paused)) visibleGame == null ? void 0 : visibleGame.skipSetpieceIntro();
  }, true);
  const project = R.project;
  R.project = function(x, y, z) {
    const focus = this.encounterFocus;
    if (focus && arguments.length === 2 && x === focus.player.x && y === focus.player.y)
      return project.call(this, focus.boss.x, focus.boss.y, 48);
    return project.call(this, x, y, z);
  };
  const render = R.render;
  R.render = function(alpha = 1, dt = 1 / 60) {
    const g = this.g, a = g.setpiece, c = this.ctx, hold = (a == null ? void 0 : a.hold) > 0 && g.player.hp > 0;
    visibleGame = g;
    if (hold) {
      this.encounterFocus = {
        boss: a.enemy,
        player: C.renderPosition(g.player, alpha),
        drawn: false
      };
    }
    try {
      render.call(this, alpha, dt);
    } finally {
      this.encounterFocus = null;
    }
    const target = hold ? this.H * 0.045 : 0;
    this.encounterBars = (reduced == null ? void 0 : reduced.matches) ? target : (this.encounterBars || 0) + (target - (this.encounterBars || 0)) * Math.min(1, dt * 13);
    if (this.encounterBars < 0.5) return;
    c.save();
    c.fillStyle = "#100a08";
    c.fillRect(0, 0, this.W, this.encounterBars);
    c.fillRect(0, this.H - this.encounterBars, this.W, this.encounterBars);
    c.restore();
  };
  const light = R.light;
  R.light = function() {
    light.call(this);
    const focus = this.encounterFocus;
    if (!focus) return;
    const c = this.ctx, { x, y } = this.screen(focus.boss.x, focus.boss.y), glow = c.createRadialGradient(x, y - 40, 4, x, y - 40, 145);
    glow.addColorStop(0, "#d3975644");
    glow.addColorStop(1, "#d3975600");
    c.save();
    c.globalCompositeOperation = "screen";
    c.fillStyle = glow;
    c.fillRect(x - 145, y - 185, 290, 290);
    c.restore();
    if (!focus.drawn) {
      c.save();
      c.translate(x, y);
      this.actor(focus.boss);
      c.restore();
    }
  };
  const vegetation = R.vegetationLayers;
  R.vegetationLayers = function(layers) {
    vegetation == null ? void 0 : vegetation.call(this, layers);
    const a = this.g.setpiece;
    if (!(a == null ? void 0 : a.entered) || !a.spec.seal) return;
    const seconds = 0.34, progress = a.sealed ? (this.g.time - a.closedAt + a.heldTime) / seconds : 1 - (this.g.time - a.openedAt) / seconds, height = (reduced == null ? void 0 : reduced.matches) ? Number(a.sealed) : Math.max(0, Math.min(1, progress));
    if (height <= 0) return;
    for (const gate of a.doors)
      if (this.isEntityVisible(gate))
        layers.push({ ...gate, depth: gate.x + gate.y + 0.05, prop: true, type: "arenaGrate", grate: a.spec.grate, height });
  };
  const iron = C.ARENA_GRATE_PALETTE = Object.freeze({
    ink: "#0a0705",
    bar: "#15130f",
    band: "#24231f",
    rust: "#4a2c1a",
    rim: "#5a5f60"
  });
  const prop = R.prop;
  R.prop = function(e) {
    if (e.type !== "arenaGrate") return prop.call(this, e);
    const c = this.ctx, bone = e.grate === "bone", half = e.tiles * 16, slope = e.vertical ? -0.5 : 0.5, drop = 81 * (1 - e.height), path = (x1, y1, x2, y2, width, color) => {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    };
    c.save();
    c.lineCap = "butt";
    const bars = Math.max(2, Math.ceil(half / 4.5));
    for (let i = 0; i <= bars; i++) {
      const x = -half + i * (2 * half / bars);
      const y = x * slope - drop;
      path(x, y - 74, x, y - 10, 6, iron.ink);
      path(x - 0.6, y - 74, x - 0.6, y - 10, 4.4, iron.bar);
      path(x - 2.4, y - 72, x - 2.4, y - 10, 0.9, iron.rim);
      const rust = 19 + i * 13 % 38;
      path(x - 1, y - rust, x - 1, y - rust + 4 + i % 4, 1.4, iron.rust);
      if (bone) {
        path(x - 0.6, y - 59, x - 0.5, y - 35, 3.2, "#54493a");
        path(x - 1.7, y - 58, x - 1.7, y - 40, 0.75, "#9a8769");
        path(x - 1.8, y - 43 - i % 4, x + 0.8, y - 42 - i % 4, 1.1, "#241d17");
      }
      c.fillStyle = iron.bar;
      c.beginPath();
      c.moveTo(x - 3.3, y - 12);
      c.lineTo(x + 2.9, y - 12);
      c.lineTo(x - 0.9, y + 2);
      c.fill();
      path(x - 2.8, y - 11.6, x - 0.9, y + 1.1, 0.8, iron.rim);
    }
    for (const z of [-65, -27]) {
      const y = z - drop, left = y - half * slope, right = y + half * slope;
      path(-half - 2, left, half + 2, right, 8.5, iron.ink);
      path(-half - 2, left - 0.9, half + 2, right - 0.9, 5.2, iron.band);
      path(-half - 2, left - 3, half + 2, right - 3, 0.9, iron.rim);
      for (let i = 0; i <= bars; i++) {
        const x = -half + i * (2 * half / bars), bolt = y + x * slope;
        c.fillStyle = iron.rust;
        c.fillRect(x - 1.85, bolt - 1.8, 3.7, 3.5);
        c.fillStyle = iron.rim;
        c.fillRect(x - 1.3, bolt - 1.6, 1.25, 1);
      }
    }
    c.restore();
  };
  const art = C.FoeArt, frames = /* @__PURE__ */ new WeakMap();
  if (art && typeof document !== "undefined") {
    const { key, frame } = art;
    art.key = (e) => {
      var _a2;
      return (e == null ? void 0 : e.boss) && e.hp > 0 && ((_a2 = C.SETPIECES[e.type]) == null ? void 0 : _a2.paint) ? e.type : key(e);
    };
    art.frame = (id, atlas, n, kind) => {
      var _a2, _b2;
      const paint = (_a2 = C.SETPIECES[kind]) == null ? void 0 : _a2.paint;
      if (!paint || id !== "boss_walk" || !(atlas == null ? void 0 : atlas.ready) || !((_b2 = atlas.regions) == null ? void 0 : _b2[n]))
        return frame(id, atlas, n, kind);
      const r = atlas.regions[n];
      if (!frames.has(atlas)) frames.set(atlas, /* @__PURE__ */ new Map());
      const cache = frames.get(atlas), k = kind + ":" + n;
      if (cache.has(k)) return cache.get(k);
      const canvas = document.createElement("canvas");
      canvas.width = r.w;
      canvas.height = r.h;
      const c = canvas.getContext("2d");
      c.drawImage(r.isolatedImage || atlas.image, r.isolatedImage ? 0 : r.x, r.isolatedImage ? 0 : r.y, r.w, r.h, 0, 0, r.w, r.h);
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = paint.tint + "63";
      c.fillRect(0, 0, r.w, r.h);
      c.lineWidth = Math.max(1.5, r.w * 0.027);
      c.lineCap = c.lineJoin = "round";
      c.strokeStyle = paint.seam + "bd";
      c.beginPath();
      paint.mark.forEach(([x, y], i) => i ? c.lineTo(x * r.w, y * r.h) : c.moveTo(x * r.w, y * r.h));
      c.stroke();
      const painted = { image: canvas, region: { ...r, x: 0, y: 0, isolatedImage: canvas } };
      cache.set(k, painted);
      return painted;
    };
  }
  const actor = R.actor;
  R.actor = function(e) {
    const out = actor.call(this, e);
    const focus = this.encounterFocus;
    if (focus && focus.boss.id === e.id) focus.drawn = true;
    if (!e.champion || e.hp <= 0) return out;
    C.Plates.draw(this.ctx, e.name, 0, -104, { kind: "place", accent: "relic" });
    return out;
  };
  const zone = R.zone;
  R.zone = function(z) {
    if (z.kind !== "championCinder") return zone.call(this, z);
    const { x, y } = this.screen(z.x, z.y), c = this.ctx, radius = z.r * 32;
    c.save();
    c.translate(x, y);
    c.scale(1, 0.5);
    c.globalAlpha = Math.min(1, z.life * 1.6);
    const ember = c.createRadialGradient(0, 0, 1, 0, 0, radius);
    ember.addColorStop(0, "#aa4926cc");
    ember.addColorStop(0.65, "#d46b3588");
    ember.addColorStop(1, "#54251800");
    c.fillStyle = ember;
    c.fillRect(-radius, -radius, radius * 2, radius * 2);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, r = radius * (0.25 + 0.055 * i), h = Math.sin(i + this.g.time * 9) * 4;
      c.fillStyle = i % 2 ? "#eea553" : "#cc552e";
      c.fillRect(Math.cos(a) * r, Math.sin(a) * r + h, 2, 4);
    }
    c.restore();
  };
})();
