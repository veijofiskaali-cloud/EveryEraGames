'use strict';
/* Walking grid and way finding. A distance field from the goal gives the golden arrow a walkable direction from anywhere. */
(function () {
  const LH = window.LH, W = LH.WORLD, C = W.cell, CO = W.cols, RO = W.rows, N = CO * RO, FAR = 1e9;
  const G = new Uint8Array(N); let k = 0;
  W.grid.split(',').forEach(function (t) { const v = +t[0], n = +t.slice(1); G.fill(v, k, k + n); k += n; });
  const nav = LH.nav = { grid: G, version: 0, pass: new Uint8Array(N) };
  nav.cell = function (x, y) { return Math.max(0, Math.min(RO - 1, Math.floor(y / C))) * CO + Math.max(0, Math.min(CO - 1, Math.floor(x / C))); };
  nav.type = function (x, y) { return G[nav.cell(x, y)]; };
  nav.refresh = function (s, full) {
    const ok = [1, 0, s.up.boat && full, 0, s.up.boots && full, s.gates.river, s.up.lantern && full, s.gates.farm]; let ch = false;
    for (let i = 0; i < N; i++) { const p = ok[G[i]] ? 1 : 0; if (nav.pass[i] !== p) { nav.pass[i] = p; ch = true; } }
    if (ch) nav.version++;
  };
  nav.free = function (x, y) { return x > 0 && y > 0 && x < W.w && y < W.h && nav.pass[nav.cell(x, y)] === 1; };
  nav.fits = function (x, y) { return nav.free(x - 11, y - 7) && nav.free(x + 11, y - 7) && nav.free(x - 11, y + 5) && nav.free(x + 11, y + 5); };
  /* closest cell centre where one can stand; land = not on the sea */
  nav.nearest = function (x, y, land) {
    let best = null, bd = FAR; const cx = Math.floor(x / C), cy = Math.floor(y / C);
    for (let r = 0; r < 40 && (!best || r * C < bd + C); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = cx + i, b = cy + j; if (a < 0 || b < 0 || a >= CO || b >= RO) continue;
      const q = b * CO + a; if (!nav.pass[q] || (land && G[q] === 2)) continue; const px = (a + .5) * C, py = (b + .5) * C, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = [px, py]; }
    }
    return best || W.start.slice();
  };
  const near = function (q) { return !nav.pass[q - 1] || !nav.pass[q + 1] || !nav.pass[q - CO] || !nav.pass[q + CO]; };
  /* Dial's algorithm: whole-map distances to one goal */
  nav.field = function (x, y, out) {
    const D = out || new Int32Array(N); D.fill(FAR); const p = nav.nearest(x, y), s = nav.cell(p[0], p[1]); D[s] = 0; const B = [[s]]; const M = [-1, 1, -CO, CO, -CO - 1, -CO + 1, CO - 1, CO + 1];
    for (let d = 0; d < B.length; d++) {
      const b = B[d]; if (!b) continue;
      for (let i = 0; i < b.length; i++) {
        const q = b[i]; if (D[q] !== d) continue; const c = q % CO; if (c === 0 || c === CO - 1 || q < CO || q >= N - CO) continue;
        for (let m = 0; m < 8; m++) {
          const n = q + M[m]; if (!nav.pass[n]) continue; if (m > 3 && (!nav.pass[q + (M[m] > 0 ? CO : -CO)] || !nav.pass[q + (m === 4 || m === 6 ? -1 : 1)])) continue;
          const e = d + (m > 3 ? 14 : 10) + (near(n) ? 9 : 0); if (e < D[n]) { D[n] = e; (B[e] || (B[e] = [])).push(n); }
        }
      }
      B[d] = null;
    }
    return D;
  };
  nav.los = function (x, y, a, b) { const n = Math.ceil(Math.hypot(a - x, b - y) / 12); for (let i = 1; i <= n; i++) if (!nav.fits(x + (a - x) * i / n, y + (b - y) * i / n)) return false; return true; };
  /* a point some steps further along the way, as far as one can walk straight */
  nav.ahead = function (D, x, y, steps) {
    let q = nav.cell(x, y); if (D[q] >= FAR) { const p = nav.nearest(x, y); q = nav.cell(p[0], p[1]); if (D[q] >= FAR) return null; if (!nav.fits(x, y)) return p; }
    const M = [-1, 1, -CO, CO, -CO - 1, -CO + 1, CO - 1, CO + 1]; let best = null;
    for (let i = 0; i < steps && D[q] > 0; i++) {
      let n = q; for (let m = 0; m < 8; m++) { const e = q + M[m]; if (e >= 0 && e < N && D[e] < D[n] && !(m > 3 && (!nav.pass[q + (M[m] > 0 ? CO : -CO)] || !nav.pass[q + (m === 4 || m === 6 ? -1 : 1)]))) n = e; }
      if (n === q) break; q = n; const px = (q % CO + .5) * C, py = (Math.floor(q / CO) + .5) * C; if (i < 1 || nav.los(x, y, px, py)) best = [px, py]; else break;
    }
    return best;
  };
  /* one step of st units in direction v: straight, else along the obstacle, else around its corner; small obstacles never hold a child */
  nav.move = function (p, v, st) {
    const dx = v[0] * st, dy = v[1] * st, ox = p.x, oy = p.y;
    if (nav.fits(p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; } else { if (dx && nav.fits(p.x + dx, p.y)) p.x += dx; else if (dy && nav.fits(p.x, p.y + dy)) p.y += dy; }
    if (Math.hypot(p.x - ox, p.y - oy) < st * .3) round(p, v, st);
    if (!nav.fits(p.x, p.y) && !nav.free(p.x, p.y)) { const q = nav.nearest(p.x, p.y); p.x = q[0]; p.y = q[1]; }
  };
  function round(p, v, st) { const h = Math.abs(v[0]) > Math.abs(v[1]); for (let o = 10; o <= 60; o += 10) for (let g = -1; g <= 1; g += 2) { const x = h ? p.x + Math.sign(v[0]) * 14 : p.x + g * o, y = h ? p.y + g * o : p.y + Math.sign(v[1]) * 14; if (nav.fits(x, y)) { const nx = h ? p.x : p.x + g * st * .8, ny = h ? p.y + g * st * .8 : p.y; if (nav.fits(nx, ny)) { p.x = nx; p.y = ny; return; } } } }
  nav.dist = function (D, x, y) { return D[nav.cell(x, y)]; };
  nav.region = function (x, y) { if (y > 3200) return 'islands'; if (y < 1460) return x < 2400 ? 'farm' : 'forest'; return x < 2050 ? 'meadow' : x < 4170 ? 'village' : 'river'; };
  nav.FAR = FAR;
})();
