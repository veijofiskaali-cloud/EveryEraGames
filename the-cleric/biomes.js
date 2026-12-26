'use strict';
// Regional biome presentation: tree tint and screen-space weather.
// The ground and wall colours come from the same table in terrain.js
// (C.BIOMES / C.biomeOf), which the terrain worker also loads.
(() => {
  const C = Cleric;
  // Headless suites skip the renderer; the biome table itself lives in terrain.js.
  if (!C.Renderer) return;
  const R = C.Renderer.prototype;
  const hash = (i, s) => {
    const n = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const outdoorMap = g => g.area === 'village' || g.map?.theme === 'forest';
  // Weather that only makes sense under open sky becomes fine dust indoors.
  const SKY_ONLY = new Set(['snow', 'leaves', 'ash']);

  /** The weather drawn in the current area, or null. Indoor halls get a calmer version. */
  C.biomeWeather = function (g) {
    const b = C.biomeOf?.(g.map);
    if (!b?.weather || g.settings?.weather === false) return null;
    const w = b.weather;
    if (!outdoorMap(g) && SKY_ONLY.has(w.kind))
      return { ...w, kind: 'dust', n: Math.round(w.n * 0.35), fall: 4, drift: 3, size: 1.2 };
    return w;
  };

  // v0.24 fix pass: trees take their biome from tree-art.js's palettes (painted
  // once per biome), not a canvas filter over a sheet tree.

  function particles(r, w, time) {
    const c = r.ctx,
      W = r.W + 60,
      H = r.H + 60,
      cam = r.cam || { x: 0, y: 0 };
    c.save();
    for (let i = 0; i < w.n; i++) {
      const a = hash(i, 1),
        b = hash(i, 2),
        k = 0.6 + hash(i, 3) * 0.8,
        sway = Math.sin(time * (0.7 + hash(i, 4)) + i) * 7 * w.size;
      const x = ((((a * W + time * w.drift * k - cam.x * 0.9 + sway) % W) + W) % W) - 30,
        y = ((((b * H + time * w.fall * k - cam.y * 0.9) % H) + H) % H) - 30;
      const ember = w.embers && hash(i, 5) < w.embers;
      let alpha = 0.35 + hash(i, 6) * 0.45;
      if (w.kind === 'motes' || w.kind === 'spores')
        alpha *= 0.55 + 0.45 * Math.sin(time * (1.3 + hash(i, 7)) + i * 2.1);
      c.globalAlpha = Math.max(0, alpha);
      c.fillStyle = ember ? '#e0883a' : w.color;
      if (w.kind === 'drip') {
        c.fillRect(x, y, 1, 7);
      } else if (w.kind === 'leaves') {
        c.save();
        c.translate(x, y);
        c.rotate(time * (1 + hash(i, 8)) + i);
        c.fillRect(-w.size, -w.size * 0.45, w.size * 2, w.size * 0.9);
        c.restore();
      } else {
        const s = w.size * (0.6 + hash(i, 9) * 0.8);
        c.beginPath();
        c.arc(x, y, s, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }
  function mist(r, w, time) {
    const c = r.ctx,
      cam = r.cam || { x: 0, y: 0 },
      W = r.W + 400;
    if (!c.createRadialGradient) return;
    c.save();
    for (let i = 0; i < w.n; i++) {
      const rad = 160 + hash(i, 2) * 140,
        x = ((((hash(i, 1) * W + time * 9 * (0.5 + hash(i, 3)) - cam.x * 0.6) % W) + W) % W) - 200,
        y = r.H * (0.15 + hash(i, 4) * 0.8) + Math.sin(time * 0.2 + i) * 18;
      const gr = c.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(' + w.color + ',' + w.alpha + ')');
      gr.addColorStop(1, 'rgba(' + w.color + ',0)');
      c.fillStyle = gr;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    c.restore();
  }

  const oldLight = R.light;
  R.light = function () {
    const b = C.biomeOf?.(this.g.map),
      w = C.biomeWeather(this.g),
      time = this.g.time || 0;
    // v0.23: graphics quality thins or removes the weather (C.QUALITY, vestry.js).
    const share = C.renderQuality ? C.renderQuality(this.g).weather : 1,
      thinned = w && share < 1 ? { ...w, n: Math.round(w.n * share) } : w;
    if (thinned?.n) thinned.kind === 'mist' ? mist(this, thinned, time) : particles(this, thinned, time);
    if (b?.grade) {
      const c = this.ctx;
      c.save();
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = b.grade;
      c.fillRect(0, 0, this.W, this.H);
      c.restore();
    }
    return oldLight.call(this);
  };
})();
