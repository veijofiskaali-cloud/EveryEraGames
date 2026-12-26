'use strict';
// Drawing for dungeon discoveries (dungeon-finds.js): the prayer niche, a
// traveller's remains and the sealed reliquary. The hidden cache uses the
// game's own chest art. Procedural, no image assets.
(() => {
  const C = Cleric;
  if (!C.Renderer) return;
  const R = C.Renderer.prototype;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;
  function halo(c, x, y, r, rgb, a) {
    if (!c.createRadialGradient || a <= 0) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  function niche(r, e) {
    const c = r.ctx, t = r.g.time || 0;
    c.scale(1.35, 1.35);
    M.paint(c, 'prayer-niche', 51, 65, 25, 55, k => {
      M.shadow(k, 0, 0, 23, 8);
      M.stone(k, [[-14, 0], [-13, -7], [-8, -9], [10, -9], [14, -5], [14, 0], [1, 3]],
        42, ['#777d70', '#535a4e', '#333b32']);
      M.stone(k, [[-11, -7], [-11, -34], [-8, -41], [0, -46], [7, -42], [11, -35], [11, -7]],
        31, ['#878a7e', '#5a6255', '#3f463e']);
      M.poly(k, [[-6, -9], [-6, -33], [0, -39], [6, -33], [6, -9]],
        M.gradient(k, 0, -39, 0, -9, '#161b18', '#313731', '#57594e'), '#343b33');
      M.line(k, [[-9, -35], [-5, -40], [0, -43], [7, -38]], '#b6b7a283', 0.8);
      M.line(k, [[7, -23], [9, -20], [8, -13]], '#272e26', 0.86);
      M.iron(k, [[-5, -12], [5, -12], [4, -8], [-4, -8]]);
      M.poly(k, [[-1.6, -12], [-1.6, -19], [1.5, -19], [1.5, -12]], '#a69b83');
    });
    if (!e.opened) {
      M.glow(c, 0, -21, 17, 18);
      M.flame(c, 0, -19, 5 + Math.sin(t * 9) * 0.8, Math.sin(t * 6) * 0.8);
    }
  }
  function remains(r, e) {
    const c = r.ctx;
    c.scale(1.35, 1.35);
    M.paint(c, 'traveller-remains:' + !!e.opened, 52, 33, 26, 22, k => {
      M.shadow(k, 0, 1, 22, 7);
      const cloth = [[-16, 0], [-10, -4], [-4, -7], [10, -4], [15, 2], [2, 4], [-7, 3]];
      M.poly(k, cloth, M.gradient(k, -12, -7, 11, 3, '#66635a', '#45453d', '#2c2d27'), '#282b26');
      for (let i = 0; i < 7; i++) M.line(k, [[-12 + i * 2, -2], [-3 + i, -3], [0 + i * 1.7, 2]],
        i % 2 ? '#7e7b6c66' : '#272b25ba', 0.55);
      M.sack(k, 9, -2, 6, !e.opened);
      M.skull(k, -8, -6, 0.85, 0.6);
      M.bone(k, -3, -2, 6, 2, 1.2);
      M.bone(k, -12, 2, -5, 4, 1.35);
    });
    if (!e.opened) M.glint(c, 7, -12, (r.g.time || 0) + e.x);
  }
  function reliquary(r, e) {
    const c = r.ctx,
      g = r.g,
      t = g.time || 0,
      warden = g.enemies.some(x => x.reliquary === e.id && x.hp > 0);
    M.shadow(c, 0, 1, 29, 11);
    c.scale(1.2, 1.2);
    M.paint(c, 'reliquary-base', 55, 24, 27, 15, k => {
      M.stone(k, [[-21, 1], [-17, -8], [-4, -12], [14, -9], [20, -3], [18, 3], [1, 7]],
        44, ['#7f8374', '#555e53', '#343d33']);
    });
    c.save();
    c.translate(0, -8);
    c.scale(0.78, 0.81);
    M.timberBox(c, 'reliquary', e.opened);
    c.restore();
    if (!e.opened) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (warden ? 7 : 2.5));
      c.strokeStyle = warden
        ? 'rgba(230,110,80,' + (0.5 + pulse * 0.4) + ')'
        : 'rgba(232,200,120,' + (0.4 + pulse * 0.4) + ')';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, -15, 6, 0, Math.PI * 2);
      c.stroke();
      halo(c, 0, -15, 24, warden ? '230,110,80' : '232,200,120', 0.18 + pulse * 0.14);
    }
  }
  const object = R.object;
  R.object = function (e) {
    if (e.type === 'find_niche') return niche(this, e);
    if (e.type === 'find_remains') return remains(this, e);
    if (e.type === 'find_reliquary') return reliquary(this, e);
    return object.call(this, e);
  };
})();
