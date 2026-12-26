"use strict";
(() => {
  const C = Cleric;
  if (!C.Renderer) return;
  const R = C.Renderer.prototype;
  if (!C.PropMaterials && typeof require === "function") require("./prop-materials.js");
  const M = C.PropMaterials;
  function cloth(c, r, points, colors, fold) {
    M.poly(c, points, M.gradient(c, ...fold, ...colors), "#302b23");
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const l = Math.min(...xs), t = Math.min(...ys), w = Math.max(...xs) - l, h = Math.max(...ys) - t;
    c.save();
    M.path(c, points);
    c.clip();
    for (let i = 0; i < 13 + w * h * 0.21; i++) {
      const x = l + r() * w, y = t + r() * h;
      M.line(
        c,
        [[x, y], [x + 0.6 + r() * 1.8, y + 0.35 + r()]],
        i % 4 ? "#28261d75" : "#cbb79480",
        0.34 + r() * 0.27
      );
    }
    c.restore();
  }
  function seatedTraveller(c, r, tended) {
    const wool = ["#9a8b71", "#665b49", "#423d34", "#2c2d27"];
    const leather = ["#877256", "#594837", "#302b24"];
    const trousers = ["#827b62", "#5a5747", "#32342c"];
    const skin = M.gradient(c, -8, -39, 3, -27, "#b39b7d", "#93765d", "#503a31");
    M.shadow(c, 4, 4, 28, 8);
    M.sack(c, 14, -5, 10.5);
    cloth(
      c,
      r,
      [[-19, 2], [-14, -4], [4, -7], [15, -3], [18, 2], [9, 6], [-8, 8]],
      leather,
      [-13, -5, 8, 6]
    );
    M.line(c, [[-14, -1], [-7, 3], [12, 0]], "#9a816284", 0.85);
    cloth(c, r, [
      [-8, -12],
      [0, -26],
      [5, -31],
      [12, -30],
      [15, -24],
      [16, -18],
      [19, -10],
      [16, -3],
      [4, -1],
      [-7, -7]
    ], wool, [-4, -29, 13, -9]);
    cloth(c, r, [
      [6, -6],
      [3, -15],
      [-3, -18],
      [-8, -18],
      [-15, -13],
      [-14, -7],
      [-9, -6],
      [-7, -1],
      [1, 0],
      [8, -1]
    ], trousers, [-11, -16, 5, -2]);
    cloth(
      c,
      r,
      [[-6, -15], [-13, -14], [-19, -6], [-17, -2], [-10, -5], [-8, -9], [-4, -10]],
      trousers,
      [-12, -14, -7, -6]
    );
    cloth(
      c,
      r,
      [[-19, -8], [-15, -6], [-16, -1], [-23, 3], [-28, 2], [-28, -0.5], [-22, -4]],
      leather,
      [-22, -6, -16, 1]
    );
    M.line(c, [[-27, 1.1], [-23, 1.6], [-18, -1.7]], "#2b2721", 1.35);
    cloth(c, r, [
      [-9, -8],
      [-5, -6],
      [-6, 0],
      [-9, 3],
      [-15, 5],
      [-19, 4.5],
      [-17, 1.8],
      [-12, -0.8]
    ], leather, [-13, -5, -8, 2]);
    M.line(c, [[-18, 4], [-14, 3.6], [-7, 0.1]], "#252520", 1);
    for (const [x, y] of [[-21, -2], [-19, -3.2], [-12, 0.5], [-10.5, -0.5]])
      M.line(c, [[x - 1, y - 0.55], [x + 1, y + 0.25]], "#b6a3859e", 0.62);
    cloth(c, r, [
      [-11, -29],
      [-10, -36],
      [-6, -42],
      [-1, -45],
      [5, -44],
      [9, -40],
      [10, -34],
      [7, -30],
      [3, -25],
      [-3, -26],
      [-7, -28]
    ], wool, [-7, -43, 6, -29]);
    M.poly(c, [[-10, -33], [-7, -38], [-2, -40], [1, -37], [1.5, -32], [-1, -29], [-4, -27], [-8, -29]], "#382e27");
    M.poly(c, [
      [-8, -35],
      [-5, -38],
      [-0.75, -38.5],
      [-0.4, -32.4],
      [-2.7, -28.1],
      [-6, -28.4],
      [-7.6, -30.4],
      [-10.1, -31.3],
      [-8.4, -32.7]
    ], skin);
    M.poly(c, [[-8, -32.6], [-6.6, -32.4], [-5.7, -31.2], [-8.9, -31.1]], "#b7987a");
    M.line(c, [[-7.6, -34.4], [-4.6, -34.9], [-3.6, -34.3]], "#49372e", 0.72);
    M.poly(c, [[-7.7, -30.1], [-6.4, -30.7], [-3.3, -30.3], [-2.7, -28.7], [-4, -26], [-7, -27.8]], "#5a5141");
    M.line(c, [[-7.5, -29], [-5.5, -28.7]], "#b19a7e", 0.58);
    M.line(c, [[-10, -35.9], [-5.8, -41], [-0.5, -42.1], [4.1, -40.5]], "#b0a081", 1.07);
    M.line(c, [[-2, -25.6], [4, -24.4], [8, -27.7]], "#ab9274a0", 0.9);
    cloth(c, r, [
      [4, -26],
      [10, -27],
      [13, -23],
      [12, -17],
      [7, -13],
      [0, -13],
      [-3, -16],
      [2, -19]
    ], wool, [3, -25, 10, -15]);
    const forearm = [[-4, -16], [2, -17], [6.8, -13.6], [6, -10], [1.2, -9.2], [-3.9, -12.1]];
    cloth(
      c,
      r,
      forearm,
      tended ? ["#cec3a7", "#9c9076", "#6b5c48"] : ["#b2a288", "#8f765d", "#645046"],
      [-2, -16, 5, -10]
    );
    for (let i = 0; i < 5; i++)
      M.line(c, [[-3 + i * 1.7, -15.5 + i * 0.4], [-2 + i * 1.65, -12 + i * 0.46]], "#d4c6a78b", 0.68);
    if (!tended) M.oval(c, 2.8, -12.4, 2.4, 1.35, "#875e52");
    M.poly(c, [[-4.1, -16], [-2.5, -15.5], [-3.6, -14], [-6, -13.1], [-9, -13.5], [-8, -15]], skin, "#46382f");
    M.poly(c, [[5.6, -17], [5.4, -14.2], [2.4, -13.1], [1.5, -14.8], [2.2, -16.3]], skin, "#513a2d");
    M.rivet(c, 11, -22.3);
    M.line(c, [[11, -22], [8.6, -18.3]], "#b19e7f91", 0.7);
  }
  function traveller(r, e) {
    const c = r.ctx;
    c.save();
    c.translate(-30, 2);
    c.scale(0.7, 0.7);
    C.countryFire(c, r.g, e.x * 3.1 + e.y, e.opened);
    c.restore();
    c.save();
    c.translate(5, 0);
    c.scale(1.13, 1.13);
    C.countryStamp(
      c,
      "traveller:" + Number(!!e.opened),
      90,
      77,
      45,
      59,
      (k, rnd) => seatedTraveller(k, rnd, e.opened)
    );
    c.restore();
    M.glow(c, -22, -3, 32, 16);
  }
  function cart(r, e) {
    const c = r.ctx;
    c.save();
    c.scale(1.16, 1.16);
    C.countryWreck(c, r.g);
    c.restore();
    c.save();
    c.scale(1.7, 1.7);
    for (const [x, y, s] of [[-22, 4, 6], [-14, 8, 5], [18, 6, 5]])
      M.sack(c, x, y, s, !e.opened);
    c.restore();
    if (!e.opened) M.glint(c, -25, -5, (r.g.time || 0) + e.x);
  }
  function soulBody(c, r) {
    const outline = [
      [-6, -64],
      [0, -70],
      [7, -66],
      [10, -57],
      [9, -48],
      [16, -42],
      [18, -31],
      [22, -21],
      [16, -12],
      [14, -4],
      [12, -15],
      [6, -8],
      [1, 1],
      [-3, -11],
      [-8, -5],
      [-12, -18],
      [-18, -13],
      [-15, -25],
      [-18, -33],
      [-14, -44],
      [-8, -50],
      [-9, -57]
    ];
    M.poly(c, outline, M.gradient(c, -10, -62, 12, -6, "#c5d6cdcc", "#849d97bc", "#657e786e", "#76938b00"));
    c.save();
    M.path(c, outline);
    c.clip();
    for (const [x, y, lean, color] of [
      [-7, -57, -1, "#e1e7d8b8"],
      [5, -53, 5, "#465c59c5"],
      [-10, -43, -3, "#d3e2d6a5"],
      [-2, -37, 5, "#4b6264aa"],
      [6, -43, -1, "#c4d6c784"],
      [14, -34, 3, "#b1c9c389"],
      [-12, -27, 0, "#566e6e9a"],
      [5, -26, 4, "#a8c2bb8a"]
    ]) {
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + 5, y + 9, x + lean - 4, y + 21, x + lean, y + 32);
      c.bezierCurveTo(x + lean - 7, y + 19, x - 3, y + 11, x, y);
      c.fillStyle = M.gradient(c, x, y, x + lean, y + 32, color, "#a0bab000");
      c.fill();
    }
    for (let i = 0; i < 140; i++) {
      const x = (r() - 0.5) * 40, y = -66 + r() * 59;
      M.line(c, [[x, y], [x + 0.36, y + 0.7 + r() * 2.4]], i % 3 ? "#c1d9cf41" : "#536f6d69", 0.45);
    }
    c.restore();
    const hood = [[-8, -55], [-4, -64], [2, -66], [8, -62], [8.5, -55], [4, -48], [-1, -46], [-6, -50]];
    M.poly(c, hood, M.gradient(c, -5, -63, 7, -49, "#cdd8c9c3", "#879e96bd", "#48615d72"));
    M.poly(
      c,
      [[-5, -56], [-2, -62], [2, -63], [5, -58], [4, -53], [1, -50], [-3, -51]],
      M.gradient(c, 0, -62, 1, -48, "#344747df", "#3b5251d4", "#53716c35")
    );
    M.line(c, [[-8, -55], [-4, -64], [2, -66], [6, -63]], "#d9e3d2c2", 1.1);
  }
  function soul(r, e) {
    const c = r.ctx, t = r.g.time || 0;
    const fade = e.fadeAt != null ? Math.max(0, 1 - (t - e.fadeAt) / 2.5) : 1;
    if (fade <= 0) return;
    const lift = Math.sin(t * 1.6 + e.x) * 4 - (1 - fade) * 30;
    M.shadow(c, 0, 2, 16 * fade, 4 * fade);
    c.save();
    c.translate(0, lift);
    c.globalAlpha *= fade * 0.88;
    M.glowMist(c, 0, -38, 29, 38, "#9cb9ae");
    C.countryStamp(c, "wandering-soul", 72, 90, 36, 76, soulBody);
    for (let i = 0; i < 11; i++) {
      const phase = (t * 0.28 + i * 0.143) % 1;
      const x = Math.sin(i * 2.27 + t * 1.05) * (8 + 14 * phase);
      const y = -7 - phase * 54;
      const a = Math.sin(phase * Math.PI) * 0.6;
      M.oval(c, x, y, 0.35 + 0.6 * phase, 0.5 + 0.45 * phase, "rgba(190,216,205," + a + ")");
    }
    c.restore();
  }
  const object = R.object;
  R.object = function(e) {
    if (e.type === "road_traveller") return traveller(this, e);
    if (e.type === "road_cart") return cart(this, e);
    if (e.type === "road_soul") return soul(this, e);
    return object.call(this, e);
  };
})();
