'use strict';
// The chapel is the village's principal altar. Other interaction points keep
// their original mechanics, but no longer reuse the chapel's shrine image.
(() => {
  const C = Cleric,
    R = C.Renderer?.prototype;
  if (!R) return;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;
  const old = R.object;
  function candle(c, x, y, time) {
    const frame = Math.floor(time * 7 + Math.abs(x)) % 3;
    c.save();
    c.translate(x, y);
    M.paint(c, 'town-candle:' + frame, 20, 28, 10, 21, k => {
      M.ao(k, 0.6, 0, 4.2, 1.8, 0.59);
      M.oval(k, 0.5, -0.3, 3.8, 1.3, '#4d3d2c');
      M.oval(k, -0.4, -0.75, 2.8, 0.8, '#786647');
      M.poly(k, [[-2, -1], [-2, -11], [1, -12], [2, -10], [2, -1]],
        M.gradient(k, -2, -11, 3, 0, '#b0a081', '#826a4e', '#4d3a29'), '#271d14');
      M.line(k, [[-1, -10], [-1, -7], [-0.5, -6]], '#aa9167', 0.67);
      M.line(k, [[0, -11], [-0.2, -13]], '#211811', 0.7);
      M.townFlame(k, 0, -13, 4.4, frame);
    });
    c.restore();
  }
  // v0.24 fix pass: the plinth is a solid two-step block centred on the shrine's
  // ground anchor, and the reliquary's base stands on the top step's centre. Before,
  // the slab sat 9 px towards the viewer and its inner tiers were flat inlays, so the
  // reliquary (its base 13 px behind its front corner) read as hovering over the
  // back of the slab. The numbers are shared with tests-grounding.js.
  const PLINTH = {
    // Half width / half depth of each step's footprint, and each step's height.
    steps: [
      { hw: 50, hd: 25, h: 7 },
      { hw: 34, hd: 17, h: 6 }
    ],
    // The reliquary sprite: drawn 69 px tall at this scale; its opaque bottom (the
    // front corner of its base) lies `baseDepth` px below its base's centre.
    scale: 1.42,
    baseDepth: 13
  };
  C.CHAPEL_PLINTH = PLINTH;
  /** One chipped course with joints set into two exposed edges. */
  function block(c, hw, hd, top, h, seed) {
    const right = [[0, top + hd], [hw - 2, top + 1], [hw, top + h], [0, top + hd + h]];
    const left = [[-hw, top], [0, top + hd], [0, top + hd + h], [-hw + 1, top + h]];
    const face = [[-hw, top], [-hw + 4, top - 4], [-8, top - hd + 2], [0, top - hd],
      [hw - 3, top - 2], [hw, top], [13, top + hd - 4], [0, top + hd], [-7, top + hd - 3]];
    M.townStone(c, left, seed, ['#565a53', '#393d36', '#282c28']);
    M.townStone(c, right, seed + 2, ['#3e4543', '#2b2e2c', '#181b19']);
    M.townStone(c, face, seed + 3, ['#6d6d61', '#515850', '#3a3f35'], 1);
    M.rim(c, face.slice(0, 4), 'stone');
    for (const [t, direction] of [[0.38, -1], [0.61, 1], [0.77, -1]]) {
      const x = t * hw * direction, y = top + (1 - t) * hd;
      M.line(c, [[x - 3, y - 4], [x, y], [x + 0.6, y + h - 1]], '#282e28c8', 1.2);
      M.line(c, [[x + 1, y + 1.4], [x + 1.4, y + h - 1]], '#7d7f787f', 0.8);
    }
    for (const dir of [-1, 1]) {
      const corners = [[dir * hw * 0.66, top + hd * 0.34 + 2.4],
        [dir * hw * 0.41, top + hd * 0.59 + 2.4], [dir * hw * 0.28, top + hd * 0.72 + 2.4]];
      M.line(c, corners, '#14100ccb', 1.05);
      M.line(c, corners.map(([x, y]) => [x, y + 0.95]), '#6063619a', 0.65);
    }
    const r = M.rng(seed);
    for (let i = 0; i < 13; i++) {
      const t = 0.15 + r() * 0.72, x = (i % 2 ? 1 : -1) * hw * t;
      M.oval(c, x, top + hd * (1 - t) + h - r() * 2, 0.7 + r() * 1.9, 0.55,
        i % 3 ? '#2f3a24a0' : '#46552fa5');
    }
  }
  function principal(r, e) {
    const c = r.ctx,
      time = r.g.time || 0,
      [s1, s2] = PLINTH.steps,
      top1 = -s1.h,
      top2 = top1 - s2.h;
    c.save();
    // Contact shadow on the ground around the base, then a tight dark seam.
    M.ao(c, 1, 1, s1.hw + 11, s1.hd + 8);
    c.strokeStyle = 'rgba(6,8,5,0.55)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-s1.hw - 1, 0.5);
    c.lineTo(0, s1.hd + 1);
    c.lineTo(s1.hw + 1, 0.5);
    c.stroke();
    M.paint(c, 'chapel-steps', 112, 64, 56, 32, k => {
      block(k, s1.hw, s1.hd, top1, s1.h, 19);
      block(k, s2.hw, s2.hd, top2, s2.h, 31);
    });
    // The four candles stand on the lower step, clear of the reliquary's base.
    for (const [x, y] of [
      [-s1.hw + 9, top1 - 1],
      [s1.hw - 9, top1 - 1],
      [-s1.hw * 0.5 + 2, top1 + s1.hd * 0.5 - 1],
      [s1.hw * 0.5 - 2, top1 + s1.hd * 0.5 - 1]
    ])
      candle(c, x, y, time);
    c.save();
    c.translate(0, top2 + PLINTH.baseDepth);
    c.scale(PLINTH.scale, PLINTH.scale);
    old.call(r, e);
    c.restore();
    // Crosses on posts set into the lower step's sides.
    for (const x of [-s1.hw + 5, s1.hw - 5]) {
      c.fillStyle = 'rgba(6,8,5,0.5)';
      c.beginPath();
      c.ellipse(x, top1 + 1, 4.5, 1.6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#221b15';
      c.fillRect(x - 2.5, top1 - 30, 5, 30);
      c.fillStyle = '#54402f';
      c.fillRect(x - 2.5, top1 - 30, 2, 30);
      c.fillStyle = '#524d3e';
      c.fillRect(x - 3.5, top1 - 31, 7, 3);
      c.fillStyle = '#7d7f78';
      c.fillRect(x - 1, top1 - 40, 2, 10);
      c.fillRect(x - 4, top1 - 37, 8, 2);
    }
    c.restore();
  }
  function camp(r, e) {
    const c = r.ctx,
      t = r.g.time || 0;
    c.save();
    r.shadow(20, 7);
    M.paint(c, 'camp-hearth', 52, 33, 26, 19, k => {
      M.ao(k, 1, 2, 24, 9);
      M.townStone(k, [[-20, 1], [-13, -6], [4, -8], [18, -3], [21, 4], [12, 8], [-7, 8]],
        31, ['#60635a', '#41443a', '#292d25']);
      for (const [x, y] of [[-16, 1], [-11, -4], [-3, -5], [6, -5], [15, -2], [17, 3], [9, 6], [-5, 6]]) {
        M.townStone(k, [[x - 4, y], [x - 2, y - 3], [x + 2, y - 2], [x + 4, y + 1], [x, y + 2]],
          x * 41, ['#6e6e60', '#555b4d', '#3d4238']);
      }
    });
    c.strokeStyle = '#443021';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-10, 3);
    c.lineTo(8, -5);
    c.moveTo(-8, -5);
    c.lineTo(11, 4);
    c.stroke();
    const frame = Math.floor(t * 8 + Math.abs(e.x)) % 3;
    M.paint(c, 'rest-fire:' + frame, 58, 46, 29, 34, k => M.townFlame(k, 0, 0, 21, frame, 1.16));
    c.restore();
  }
  function roadLantern(r, e) {
    const c = r.ctx;
    M.paint(c, 'rest-lantern', 52, 70, 26, 59, k => {
      M.ao(k, 0, 2, 20, 7);
      M.townStone(k, [[-10, 0], [-9, -6], [-5, -9], [6, -8], [11, -2], [9, 2], [0, 6]],
        31, ['#606361', '#414942', '#313b34']);
      M.iron(k, [[-4, -2], [-3, -44], [1, -48], [4, -45], [3, -1], [0, 1]]);
      M.line(k, [[0, -44], [6, -48], [10, -45], [10, -40]], '#5d5749', 2.2);
      M.rivet(k, -1, -27);
    });
    const frame = Math.floor((r.g.time || 0) * 8 + Math.abs(e.x)) % 3;
    c.save();
    c.translate(10, -33);
    M.paint(c, 'rest-lantern-light:' + frame, 42, 44, 21, 22,
      k => M.townLantern(k, 0, 0, 1.06, frame));
    c.restore();
  }
  function waystone(r, e) {
    const c = r.ctx,
      t = r.g.time || 0,
      domain = e.domain || 'road',
      color =
        { nature: '#77815c', shadow: '#7b677f', blood: '#9b6152', light: '#b89b63' }[domain] ||
        '#968061';
    c.save();
    r.shadow(16, 6);
    M.paint(c, 'waystone', 47, 74, 23, 58, k => {
      M.ao(k, 1, 3, 21, 9);
      M.townStone(k, [[-14, 2], [-15, -27], [-7, -46], [2, -51], [14, -40], [14, 2], [0, 9]],
        12, ['#6f7369', '#4a554c', '#2b2e2c'], 1);
      M.townStone(k, [[0, 9], [14, 2], [14, -40], [8, -43], [8, -1]],
        15, ['#464d47', '#313934', '#1c211d']);
      M.rim(k, [[-13, -26], [-7, -45], [2, -50], [8, -44]], 'stone');
    });
    c.strokeStyle = '#5a5d51';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-12, -10);
    c.lineTo(-6, -16);
    c.lineTo(-9, -21);
    c.moveTo(4, -37);
    c.lineTo(0, -31);
    c.lineTo(3, -27);
    c.stroke();
    M.line(c, [[0.8, -34], [0.8, -18.4]], '#0a0705', 3.25);
    M.line(c, [[-4.6, -26.4], [5.4, -26.4]], '#0a0705', 3.25);
    c.strokeStyle = color;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, -34);
    c.lineTo(0, -19);
    c.moveTo(-5, -27);
    c.lineTo(5, -27);
    c.stroke();
    candle(c, -11, 2, t);
    c.restore();
  }
  R.object = function (e) {
    if (e.type === 'shrine' && e.id === 'chapel-shrine' && this.g.area === 'village')
      return principal(this, e);
    if (e.type === 'rest') {
      if (/lantern/i.test(e.label || '')) return roadLantern(this, e);
      return camp(this, e);
    }
    if (
      e.type === 'borrow' ||
      e.type === 'domain' ||
      e.type === 'shrine' ||
      e.stAction === 'shrine'
    )
      return waystone(this, e);
    return old.call(this, e);
  };
})();
