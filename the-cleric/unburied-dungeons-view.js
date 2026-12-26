'use strict';
// The wreck support is an identifiable target during the captain's chain warning.
(() => {
  const R = Cleric.Renderer?.prototype;
  if (!Cleric.Plates && typeof require === 'function') require('./plates.js');
  if (!R) return;
  function line(c, pts, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  function spar(c, x0, y0, x1, y1, width) {
    const color = c.createLinearGradient(x0 - width, y0, x1, y1);
    color.addColorStop(0, '#41332b');
    color.addColorStop(0.55, '#765a42');
    color.addColorStop(1, '#9b7d58');
    c.fillStyle = color;
    c.strokeStyle = '#32271e';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(x0 - width, y0);
    c.lineTo(x1 - width * 0.75, y1);
    c.lineTo(x1 + width * 0.8, y1 + 1.4);
    c.lineTo(x0 + width, y0 + 1.6);
    c.closePath();
    c.fill();
    c.stroke();
    line(c, [[x0 - width + 0.5, y0 - 0.3], [x1 - width * 0.65, y1 + 0.6]], '#a98b678c', 0.75);
    for (let i = 0; i < 5; i++) {
      const t = 0.1 + i * 0.14, u = t + 0.18;
      const x = x0 + (x1 - x0) * t + (i % 3 - 1) * 1.8, y = y0 + (y1 - y0) * t;
      line(c, [[x, y], [x + (x1 - x0) * (u - t) + 0.2, y + (y1 - y0) * (u - t)]],
        i % 3 ? '#38281fb3' : '#c5a27588', 0.65);
    }
  }
  const object = R.object;
  R.object = function (e) {
    if (!e.ubChainSupport) return object.call(this, e);
    const c = this.ctx,
      broken = !!this.g.flags.ub_ship_support_broken;
    this.shadow(23, 8);
    c.save();
    if (broken) {
      spar(c, -21, 0, -9, -6, 3.4);
      spar(c, -8, 1, 5, -4, 3.6);
      spar(c, 9, 1, 23, -8, 3);
      line(c, [[-10, -6], [-8, -8], [-5, -7]], '#ba9366', 0.95);
      line(c, [[18, -6], [22, -9], [24, -9]], '#a5845f', 0.8);
    } else {
      spar(c, -19, 3, -12, -43, 4.1);
      spar(c, 20, 4, 14, -43, 3.9);
      spar(c, -15, -43, 17, -43, 2.8);
      spar(c, -15, -19, 16, -23, 2.6);
      for (const [x, y] of [[-13, -41], [13, -40], [-15, -20], [16, -22]]) {
        line(c, [[x - 3.8, y + 1], [x + 0.5, y + 1.5], [x + 3.3, y + 0.8]], '#403b33', 2.6);
        line(c, [[x - 3.5, y], [x + 1.3, y + 0.55]], '#918773', 0.65);
      }
      for (let i = 0; i < 5; i++) {
        const x = Math.sin(i * 0.7) * 0.8, y = -40 + i * 4;
        c.beginPath();
        c.ellipse(x, y, i % 2 ? 1.4 : 2.45, 2.9, -0.12, 0, 2 * Math.PI);
        c.strokeStyle = '#342d26';
        c.lineWidth = 1.7;
        c.stroke();
        c.strokeStyle = '#908677';
        c.lineWidth = 0.65;
        c.stroke();
      }
      c.strokeStyle = '#bda27bc2';
      c.lineWidth = 1.25;
      c.beginPath();
      c.ellipse(0, 3, 26, 10, 0, 0, Math.PI * 2);
      c.stroke();
      Cleric.Plates.draw(c, '×', 0, -54, { kind: 'place' });
    }
    c.restore();
  };
})();
