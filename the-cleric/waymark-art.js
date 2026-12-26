'use strict';
// Each sign arm follows the direction supplied by signposts.js. Signs bake at 2×.
(() => {
  const C = Cleric;
  if (!C.Renderer || typeof document === 'undefined') return;
  const R = C.Renderer.prototype;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rgb = (c, d = 0, a = 1) => 'rgba(' + clamp(Math.round(c[0] + d), 0, 255) + ',' + clamp(Math.round(c[1] + d), 0, 255) + ',' + clamp(Math.round(c[2] + d), 0, 255) + ',' + a + ')';
  function rng(seed) {
    let a = seed >>> 0 || 1;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const keyHash = s => Array.from(String(s)).reduce((n, ch) => (Math.imul(n, 33) + ch.charCodeAt(0)) | 0, 5381);
  const OAK = [67, 47, 32];
  /** World direction (tiles) -> screen vector, for an arm `len` tiles long. */
  const screenOf = (dx, dy, len) => ({ x: (dx - dy) * 32 * len, y: (dx + dy) * 16 * len });

  /** Paints `fn` once at 2x into an anchored canvas: { canvas, ax, ay }. */
  function bake(w, h, ax, ay, fn) {
    const big = document.createElement('canvas');
    big.width = w * 2;
    big.height = h * 2;
    const b = big.getContext('2d');
    b.translate(ax * 2, ay * 2);
    b.scale(2, 2);
    b.lineCap = 'round';
    b.lineJoin = 'round';
    fn(b);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(big, 0, 0, w * 2, h * 2, 0, 0, w, h);
    big.width = big.height = 1;
    return { canvas, ax, ay };
  }
  function quad(c, pts, fill, stroke, lw = 0.8) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  /** Stones and grass at the foot of a post. */
  function foot(c, r) {
    M.ao(c, 1, 0.6, 12, 4.5);
    for (let i = 0; i < 4; i++) {
      const x = (r() - 0.5) * 12,
        y = (r() - 0.3) * 3;
      c.fillStyle = rgb([54, 57, 48], (r() - 0.5) * 24);
      c.beginPath();
      c.ellipse(x, y, 1.8 + r() * 1.4, 1.1 + r() * 0.6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#7d7f7880';
      c.beginPath();
      c.ellipse(x - 0.6, y - 0.5, 0.9, 0.4, 0, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 9; i++) {
      const x = (r() - 0.5) * 14;
      c.strokeStyle = rgb([47, 58, 36], (r() - 0.5) * 30, 0.9);
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(x, 0.8);
      c.quadraticCurveTo(x + (r() - 0.5) * 2, -2, x + (r() - 0.5) * 4, -3 - r() * 4);
      c.stroke();
    }
  }
  function stroke(c, pts, fill, width) {
    c.strokeStyle = fill;
    c.lineWidth = width;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  function nail(c, x, y) {
    quad(c, [[x - 1.15, y - 0.6], [x + 0.7, y - 0.9], [x + 1.1, y + 0.7], [x - 0.6, y + 1.1]],
      '#15130f', '#4a2c1a', 0.65);
    stroke(c, [[x - 0.65, y - 0.5], [x + 0.5, y - 0.65]], '#686454', 0.55);
  }
  /** Split oak, with a damp foot and an iron collar below the arms. */
  function signPost(c, r) {
    const face = [[-4, 0], [-4.3, -17], [-3.6, -52], [-0.5, -55], [2, -54], [1, -28], [0.8, 1]];
    const g = c.createLinearGradient(-5, -45, 2, 1);
    g.addColorStop(0, '#6b5338');
    g.addColorStop(0.55, '#483322');
    g.addColorStop(1, '#1d1510');
    quad(c, [[0.8, 1], [1, -28], [2, -54], [4.6, -52], [4.4, -26], [3.8, -1]], '#2c2017', '#0a0705');
    quad(c, face, g, '#0a0705');
    M.weather(c, face, 518, 'timber');
    M.rim(c, [face[1], face[2], face[3]]);
    for (let i = 0; i < 17; i++) {
      const x = -3.4 + r() * 3.8, y = -2 - r() * 48;
      stroke(c, [[x, y], [x - 0.3, Math.min(-1, y + 2 + r() * 8)]],
        i % 3 ? '#31271d99' : '#82654788', 0.4 + r() * 0.35);
    }
    stroke(c, [[-3.1, -34], [-2.4, -40], [-2.7, -47]], '#37291c', 0.85);
    stroke(c, [[-2.5, -53.1], [0, -54.7], [2, -53.8]], '#6b5338', 0.65);
    quad(c, [[-4, -23], [0.7, -22.4], [4.4, -23.6], [4.3, -20.6], [0.7, -19.2], [-4, -19.8]],
      '#24221c', '#2a231b', 0.55);
    stroke(c, [[-3.8, -22.6], [0.5, -22], [3.8, -23]], '#686454', 0.6);
    nail(c, -1.6, -21);
    for (let i = 0; i < 7; i++) {
      const x = -3.5 + r() * 4, y = -0.5 - r() * 6;
      stroke(c, [[x, y], [x + 0.4 + r(), y - 0.6]], i % 2 ? '#46552fb0' : '#2f3a24cc', 0.75);
    }
  }

  /** A split plank in the direction of the route, with readable paint on the broad face. */
  function arm(c, r, a, y) {
    const v = screenOf(a.dx, a.dy, 1.28);
    const dir = Math.sign(v.x) || 1;
    const width = Math.abs(v.x);
    const tip = [v.x, y + v.y];
    const h = 12;
    if (width < 10) {
      // The end grain is visible when the route points into or out of the screen.
      const edge = y + v.y * 0.78;
      quad(c, [[-4, y - 4], [3, y - 5], [tip[0] + 4, edge - 4], tip,
        [tip[0] - 4, edge + 1], [-4, y + 4]], '#4a3524', '#2b2118');
      for (let i = 0; i < 3; i++)
        stroke(c, [[-2 + i * 0.8, y - 3], [tip[0] - 1 + i * 0.75, edge - i * 0.8]],
          i % 2 ? '#22170f' : '#6b5338', 0.55);
      const label = a.name?.split(' · ')[0];
      if (label) {
        const board = [[-21, y - 7], [19, y - 8], [21, y - 5], [20, y + 4], [-20, y + 6]];
        quad(c, board, '#3b2b1d', '#0a0705');
        M.weather(c, board, 89, 'timber');
        stroke(c, [board[0], board[1], board[2]], '#6b5338', 0.7);
        c.font = 'bold 8px Georgia, serif';
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.fillStyle = '#b9ab8c';
        c.fillText(label, 0, y - 0.8, 34);
        nail(c, -18, y - 1);
        nail(c, 17, y - 2);
      } else nail(c, 0, y);
      return;
    }
    const root = -dir * Math.min(20, width * 0.6);
    const shoulder = v.x - dir * Math.min(8, width * 0.35);
    const slope = v.y / v.x;
    const at = (x, z) => [x, y + x * slope + z];
    const face = [at(root, -h / 2 + 1), at(root + dir * 4, -h / 2), at(shoulder, -h / 2),
      tip, at(shoulder - dir * 0.6, h / 2), at(root + dir * 3, h / 2 - 0.8), at(root, h / 2 - 2)];
    const light = 5 - Math.sign(v.x) * 8 - Math.sign(v.y) * 4;
    const g = c.createLinearGradient(0, y - 8, 0, y + 9);
    g.addColorStop(0, rgb(OAK, 28 + light));
    g.addColorStop(0.4, rgb(OAK, 4 + light));
    g.addColorStop(1, rgb(OAK, -27 + light));
    quad(c, face.map(([x, y]) => [x + 0.6, y + 1.6]), '#1d1510', '#0a0705');
    quad(c, face, g, '#0a0705');
    c.save();
    quad(c, face);
    c.clip();
    for (let i = 0; i < 25; i++) {
      const x = root + (shoulder - root) * r(), z = (r() - 0.5) * h;
      const len = 2 + r() * 11;
      stroke(c, [at(x, z), at(x + dir * len * 0.4, z - 0.3), at(x + dir * len, z + 0.3)],
        i % 3 ? '#362a2088' : '#80634488', 0.35 + r() * 0.45);
    }
    M.rim(c, [face[0], face[1], at(shoulder - dir, -h / 2 + 0.5), tip]);
    stroke(c, [at(root, 3.4), at(root + dir * 8, 3.2), at(root + dir * 13, 4.3)], '#30251a', 0.8);
    const label = a.name?.split(' · ')[0];
    const left = Math.min(root, shoulder) + 2, right = Math.max(root, shoulder) - 2;
    if (label && right - left >= 18) {
      const mid = (left + right) / 2;
      c.save();
      c.translate(...at(mid, 0.2));
      c.transform(1, slope, 0, 1, 0, 0);
      c.font = 'bold 9px Georgia, serif';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.lineWidth = 1.25;
      c.strokeStyle = '#382b21';
      c.fillStyle = '#b9ab8c';
      c.strokeText(label, 0, 0.25, right - left);
      c.fillText(label, 0, 0, right - left);
      for (let i = 0; i < 7; i++) {
        const x = (r() - 0.5) * (right - left);
        c.fillStyle = '#2c201767';
        c.fillRect(x, -2.6 + r() * 5, 0.7 + r(), 0.55);
      }
      c.restore();
    }
    c.restore();
    nail(c, 0, y - 4.6);
    nail(c, 0, y + 4.7);
  }
  const signs = new Map();
  function signSprite(e) {
    const arms = e.arms?.length ? e.arms : e.waymark ? [{ ...e.waymark, name: e.label }] : [];
    const key = JSON.stringify([e.id, arms.map(({ dx, dy, name }) => [dx, dy, name])]);
    let s = signs.get(key);
    if (s) return s;
    const r = rng(keyHash(e.id || key));
    s = bake(136, 94, 68, 84, c => {
      foot(c, r);
      const stake = arms.length === 1;
      c.save();
      if (stake) c.scale(1.13, 1);
      signPost(c, r);
      c.restore();
      // Top and bottom arms keep their own height even when the directions change.
      arms.forEach((a, i) => arm(c, r, a, -48 + i * 18));
    });
    signs.set(key, s);
    if (signs.size > 120) signs.delete(signs.keys().next().value);
    return s;
  }
  C.signpostSprite = signSprite;

  const oldObject = R.object;
  R.object = function (e) {
    if (e.type === 'sign' || (e.type === 'exit' && this.g.area === 'village' && e.id?.startsWith('ub-road-') && !e.surround)) {
      const s = signSprite(e),
        c = this.ctx;
      c.save();
      c.imageSmoothingEnabled = true;
      c.drawImage(s.canvas, -s.ax, -s.ay);
      c.restore();
      return;
    }
    return oldObject.call(this, e);
  };
})();
