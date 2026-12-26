"use strict";
(() => {
  const C = Cleric;
  if (!C.Renderer) return;
  const R = C.Renderer.prototype;
  if (!C.PropMaterials && typeof require === "function") require("./prop-materials.js");
  const M = C.PropMaterials;
  function poly(c, pts, fill, stroke) {
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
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
  function cairn(r, e) {
    var _a, _b;
    const c = r.ctx, g = r.g, lit = g.activityTrial && g.activityTrial.area === g.area, held = (((_a = g.activityProgress) == null ? void 0 : _a.call(g, g.area).trials) || 0) > 0;
    c.scale(1.3, 1.3);
    M.paint(c, "vigil-cairn", 64, 56, 32, 43, (k) => {
      M.shadow(k, 0, 2, 31, 10);
      const stones = [
        [-15, -2, 12, 8],
        [12, -3, 11, 6],
        [-2, -9, 15, 8],
        [-9, -18, 11, 7],
        [6, -19, 10, 6],
        [-1, -27, 9, 6]
      ];
      for (const [x, y, w, h] of stones) {
        M.stone(
          k,
          [
            [x - w, y],
            [x - w * 0.8, y - h],
            [x - w * 0.2, y - h - 2],
            [x + w * 0.64, y - h + 1],
            [x + w, y - 1],
            [x + w * 0.59, y + 3],
            [x - w * 0.52, y + 3]
          ],
          x * 31 + y,
          ["#777e71", "#5a6457", "#363d35"]
        );
        M.line(k, [[x - w * 0.3, y - h], [x - 1, y - 3], [x - 2, y + 1]], "#303b31", 0.75);
        M.oval(k, x + 3, y - h * 0.68, w * 0.24, 1.25, "#89967680");
      }
    });
    const t = g.time || 0, f = 1 + Math.sin(t * 9) * 0.12 + Math.sin(t * 5.3) * 0.08, size = lit ? 1.7 : held ? 1 : 0.7;
    c.save();
    c.globalCompositeOperation = "lighter";
    const halo = (_b = c.createRadialGradient) == null ? void 0 : _b.call(c, 0, -38, 0, 0, -38, 30 * size);
    if (halo) {
      halo.addColorStop(0, lit ? "#ff9a3c66" : "#f5c26a40");
      halo.addColorStop(1, "#00000000");
      c.fillStyle = halo;
      c.fillRect(-40, -78, 80, 80);
    }
    c.restore();
    poly(
      c,
      [
        [0, -32 - 14 * size * f],
        [5 * size, -34],
        [0, -30],
        [-5 * size, -34]
      ],
      lit ? "#ffb057" : "#f0cf7e"
    );
  }
  function board(r, e) {
    var _a;
    const c = r.ctx, g = r.g, p = ((_a = g.activityProgress) == null ? void 0 : _a.call(g, g.area)) || {};
    c.scale(1.5, 1.5);
    M.paint(c, "notice-board:" + !!p.bountyDone, 58, 68, 29, 60, (k) => {
      M.shadow(k, 0, 1, 25, 8);
      for (const x of [-12, 11]) {
        M.poly(
          k,
          [[x - 2, 0], [x - 2, -42], [x + 2, -44], [x + 2, 0]],
          M.gradient(k, x - 2, -28, x + 2, 0, "#7b6c56", "#433729", "#2e2c23"),
          "#28251d"
        );
        M.line(k, [[x - 0.8, -23], [x - 0.9, -3]], "#9b8a696e", 0.55);
      }
      const wood = [[-18, -46], [-14, -47], [17, -52], [18, -28], [5, -27], [-17, -22]];
      M.poly(k, wood, M.gradient(k, -12, -48, 10, -24, "#746550", "#594938", "#382e24"), "#2a2017");
      M.line(k, [[-17, -37], [17, -44]], "#302820", 0.75);
      M.line(k, [[-17, -31], [17, -36]], "#9d8c6f88", 0.7);
      for (const [x, y, light, dark] of [
        [-13, -43, p.bountyDone ? "#a59f89" : "#ac6150", p.bountyDone ? "#716956" : "#6d4035"],
        [2, -46, "#b9b29a", "#827864"]
      ]) {
        M.poly(
          k,
          [[x, y], [x + 11, y - 2], [x + 10, y + 10], [x + 1, y + 13]],
          M.gradient(k, x, y, x + 11, y + 11, light, dark),
          "#594b3b"
        );
        for (let i = 1; i <= 3; i++)
          M.line(k, [[x + 2, y + i * 2.7], [x + 8.6, y + i * 2.7 - 1]], "#534339a9", 0.53);
        M.rivet(k, x + 5, y - 0.1);
      }
    });
    if (!p.bountyTaken) {
      const t = g.time || 0;
      c.fillStyle = "#f2d38a";
      c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
      c.fillRect(-1, -64, 2, 8);
      c.fillRect(-1, -54, 2, 2);
      c.globalAlpha = 1;
    }
  }
  function keepsake(r, e) {
    const c = r.ctx, t = (r.g.time || 0) + e.index * 0.8;
    C.countryStamp(c, "keepsake", 46, 34, 23, 23, (k, rnd) => {
      M.shadow(k, 1, 2, 15, 6.4);
      const rim = [[-8, -2], [-6, -6], [-2, -9], [3, -9], [7, -6], [8, -3], [4, 0], [-2, 2], [-6, 0]];
      M.poly(k, rim, M.gradient(k, -6, -8, 4, 1, "#c1aa7d", "#927851", "#605043", "#42392f"), "#38362a");
      M.oval(k, -0.2, -4.1, 5.2, 3.3, M.gradient(k, -4, -6, 5, -3, "#6d7762", "#4b594b", "#31382e"));
      M.line(k, [[-6, -4], [-3, -6.5], [1.7, -7.5], [5.1, -6.4]], "#d0b782", 0.8);
      M.line(k, [[-5.3, -1], [-1, 0.3], [4, -1.4]], "#a58a69", 0.73);
      M.line(k, [[0, -2.2], [0.2, -6.1], [2.4, -4.8], [-1.9, -4.1]], "#b0a789a6", 0.67);
      M.iron(k, [[5, -7], [7, -10], [9, -9.7], [8, -7]]);
      for (let i = 0; i < 14; i++)
        M.oval(
          k,
          rnd() * 12 - 6,
          -1.5 - rnd() * 5,
          0.38 + rnd() * 0.31,
          0.32,
          i % 3 ? "#344e3e7d" : "#c4b38b9c"
        );
      for (let i = 0; i < 4; i++) {
        const x = 8.5 + i * 2, y = -8.5 + i * 1.25;
        k.beginPath();
        k.ellipse(x, y, 1.5, 0.75, 0.65, 0, Math.PI * 2);
        k.strokeStyle = i % 2 ? "#766349" : "#9d8b69";
        k.lineWidth = 0.65;
        k.stroke();
      }
    });
    const pulse = (Math.sin(t * 3) + 1) * 0.5;
    M.glow(c, -2, -6, 16 + pulse * 8, 12 + pulse * 6);
    M.glint(c, -2.5, -8, t);
    M.oval(c, -2.5 + pulse, -9.5 - pulse * 4, 0.69, 0.95, "rgba(235,209,153," + pulse * 0.69 + ")");
  }
  const oldObject = R.object;
  R.object = function(e) {
    if (e.type === "act_cairn") return cairn(this, e);
    if (e.type === "act_board") return board(this, e);
    if (e.type === "act_keepsake") return keepsake(this, e);
    return oldObject.call(this, e);
  };
})();
