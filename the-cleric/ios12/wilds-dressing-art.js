"use strict";
(() => {
  const C = Cleric;
  if (!C.Renderer) return;
  const R = C.Renderer.prototype;
  const { poly, line, oval, gradient, shadow, stone, timberBox, sack, rng, paint, rivet } = C.PropMaterials;
  const bark = ["#867962", "#514333", "#2a241d"], roots = ["#695d48", "#473c2c", "#251e19"];
  const beam = (c, a, b, w, tone = "#584633") => {
    line(c, [a, b], "#211c17", w + 2.2);
    line(c, [a, b], tone, w);
    line(c, [[a[0] - w * 0.21, a[1]], [b[0] - w * 0.21, b[1]]], "#9185706e", 0.9);
  };
  function crate(c, x, y, scale) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    timberBox(c, "crate");
    c.restore();
  }
  function hive(c, variant, cleared) {
    shadow(c, 1, 0, 27, 9);
    beam(c, [-17, 0], [-16, -14], 4);
    beam(c, [10, 4], [11, -11], 4);
    beam(c, [21, -1], [20, -14], 3);
    poly(c, [[-19, -11], [11, -4], [25, -12], [-6, -19]], "#504632", "#221e17");
    const wax = ["#9a8154", "#695637", "#403326"];
    poly(c, [[-16, -35], [12, -28], [12, -7], [-16, -14]], gradient(c, -14, -34, 10, -10, ...wax), "#211b15");
    poly(c, [[12, -28], [21, -35], [21, -14], [12, -7]], "#463a27", "#201b16");
    for (let i = 0; i < 5; i++) {
      const y = -31 + i * 4;
      line(c, [[-16, y], [12, y + 7], [21, y]], "#211b159e");
      line(c, [[-14, y + 1.1], [8 - i % 2, y + 6.7]], "#b49a616d", 0.85);
    }
    poly(
      c,
      [[-21, -35], [-9, -49], [19, -44], [25, -34], [12, -26]],
      gradient(c, -12, -46, 15, -29, "#898475", "#5b5850", "#383a33"),
      "#242622"
    );
    poly(c, [[-21, -35], [-9, -49], [19, -44], [4, -38], [12, -26]], "#69665c", "#302e28");
    for (let i = 0; i < 5; i++) line(c, [[-13 + i * 5, -46 + i], [-17 + i * 6, -35 + i * 1.5]], "#32352d", 0.9);
    poly(c, [[-11, -17], [4, -13.6], [4, -11.2], [-11, -14.6]], "#211b16");
    poly(c, [[-12, -14.5], [5, -10.6], [3, -8.5], [-14, -12.4]], "#807354");
    rivet(c, -12.5, -22);
    rivet(c, 9, -17);
    if (!cleared) {
      const rand = rng(891 + variant);
      for (let i = 0; i < 14; i++)
        oval(c, -10 + rand() * 14, -17 + rand() * 4, 0.5 + rand() * 1.7, 0.42, ["#a19a82", "#75695a", "#52493c"][i % 3]);
    }
  }
  function sprungRoots(c, spread, height, blackened, variant) {
    const random = rng(261 + variant * 47), k = spread / 50;
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.45) * 13.8 * k, y = 1 + random() * 12 * k;
      poly(
        c,
        [[-7 * k, -9 * k], [11 * k, -5 * k], [x * 0.49, y * 0.32], [x, y], [x * 0.69, y - 2 * k], [0, 6 * k]],
        gradient(c, 0, -8 * k, x, y, ...blackened ? ["#51443b", "#302b25", "#23211c"] : roots),
        "#26221c"
      );
      line(c, [[x, y - 0.7 * k], [x * 0.65, y * 0.38], [x * 0.22, -2 * k]], "#9b87654f", 1);
    }
    for (const [direction, sy, width, end] of [[-1, 0.6, 0.29, 0.92], [1, 0.69, 0.5, 0.94], [-1, 0.82, 0.39, 1.08], [1, 0.39, 0.45, 0.66]]) {
      const x = spread * width * direction, y = -height * sy;
      c.beginPath();
      c.moveTo(-2 * k, y + 10 * k);
      c.bezierCurveTo(x * 0.48, y - 10 * k, x * 0.83, -height * (end - 0.07), x, -height * end);
      c.quadraticCurveTo(x * 0.76, -height * (end - 0.19), 4 * k, y - 8 * k);
      c.closePath();
      c.fillStyle = gradient(c, x, -height * end, 0, y, ...blackened ? ["#393131", "#272320"] : bark);
      c.fill();
      line(c, [[x * 0.43, -height * (sy + end) / 2], [x * 0.93, -height * (end + 0.06)]], blackened ? "#382e29" : "#655746", Math.max(1, k * 2.5));
    }
    poly(
      c,
      [
        [-15 * k, 4 * k],
        [-8 * k, -19 * k],
        [-4 * k, -height * 0.62],
        [-7 * k, -height * 0.88],
        [1 * k, -height * 0.85],
        [4 * k, -height],
        [7 * k, -height * 0.89],
        [4 * k, -height * 0.62],
        [9 * k, -16 * k],
        [15 * k, 2 * k],
        [1 * k, 7 * k]
      ],
      gradient(c, -10 * k, 0, 9 * k, 0, ...blackened ? ["#594c40", "#362c27", "#1d1b19"] : bark),
      "#25201a"
    );
    for (let i = 0; i < 19; i++) {
      const x = (random() - 0.5) * 8.5 * k, y = -random() * height * 0.84;
      line(c, [[x - 1 * k, y + 6 * k], [x, y], [x - 0.6 * k, y - 2.8 * k]], blackened ? "#ad795755" : ["#a9987260", "#251e18af"][i % 2], 0.55 + random());
    }
  }
  const char = (c, v) => {
    shadow(c, 0, 1, 37, 13);
    const r = rng(v + 4148);
    for (let i = 0; i < 34; i++) {
      const x = (r() - 0.5) * 55, y = (r() - 0.5) * 13;
      oval(c, x, y, 0.7 + r() * 3, 0.38 + r(), ["#29231f", "#50483e", "#65534a", "#7f6d5f"][i % 4]);
    }
    sprungRoots(c, 34 + v * 3, 55 + v * 9, true, v);
  };
  function pitch(c, shelter, v) {
    const lean = shelter ? 12 : 0, width = shelter ? 62 : 51;
    shadow(c, 3, -1, width * 0.8, 13);
    const floor = [[-width * 0.57, -1], [9, 9], [width * 0.58, -5], [-5, -15]];
    poly(c, floor, "#332d24", "#242019");
    beam(c, [-width * 0.49, -1], [-width * 0.49, -27 - lean], 5);
    beam(c, [width * 0.42, -4], [width * 0.42, -30 - lean], 5);
    beam(c, [8, 7], [8, -29 - lean], 4);
    if (shelter) {
      for (let i = 0; i < 4; i++) beam(c, [-24, -23 + i * 5], [7, -13 + i * 5], 4);
      sack(c, -3, -4, 7.9, v === 1);
    }
    const roof = [[-width * 0.64, -23 - lean], [-12, -50 - lean], [20, -48 - lean], [width * 0.63, -28 - lean], [10, -23 - lean]];
    poly(c, roof, gradient(c, -19, -51 - lean, 5, -19 - lean, ...shelter ? ["#827b62", "#64604a", "#424232"] : ["#90826a", "#68614c", "#463d30"]), "#29271f");
    poly(c, [[-width * 0.64, -23 - lean], [-12, -50 - lean], [10, -23 - lean], [1, -28 - lean], [-9, -31 - lean], [-19, -24 - lean]], "#605446", "#322b23");
    for (let i = 0; i < 8; i++)
      line(c, [[-10 + i * 3.9, -49 - lean + i * 0.15], [12 + i * 3, -25 - lean - i * 0.47]], "#302b265e", 0.75);
    line(c, [[-12, -50 - lean], [20, -48 - lean]], "#a193759c", 1.2);
    line(c, [[-width * 0.57, -24 - lean], [-15, -37 - lean], [-9, -34 - lean], [-2, -38 - lean]], "#b5a68772", 0.85);
    if (!shelter) line(c, [[12, -28], [16, -35], [21, -29], [23, -32]], "#3d3128", 1.4);
  }
  function fruitStore(c) {
    shadow(c, 0, 0, 65, 16);
    const front = [[-40, -52], [21, -41], [21, 5], [-40, -9]], side = [[21, -41], [44, -60], [44, -10], [21, 5]];
    poly(c, front, gradient(c, -37, -51, 24, 0, "#736751", "#564735", "#33291f"), "#202019");
    poly(c, side, gradient(c, 23, -44, 44, -8, "#5e5141", "#3d3228", "#27241d"), "#201f17");
    for (let i = 1; i < 12; i++) {
      const x = -40 + i * 5.2;
      line(c, [[x, -51 + i], [x, -9 + i * 1.16]], "#2c251d", 1.05);
      line(c, [[x + 1, -44 + i], [x + 1, -11 + i * 1.16]], "#ad98715a", 0.85);
    }
    poly(c, [[-18, -35], [8, -29], [8, 1], [-18, -5]], "#241f1a", "#9d8b63");
    beam(c, [-18, -11], [11, -24], 3);
    poly(c, [[-47, -49], [-23, -73], [28, -66], [51, -57], [23, -35]], gradient(c, -19, -75, 35, -39, "#777b6e", "#56594d", "#303630"), "#222721");
    for (let i = 0; i < 9; i++) {
      const x = i * 5;
      line(c, [[-20 + x, -71 + i * 0.64], [-45 + x * 1.48, -49 + i * 1.45]], "#363a35", 1.25);
    }
    line(c, [[-47, -49], [23, -35], [51, -57]], "#a49d856e", 1.5);
    crate(c, -26, 2, 0.7);
    for (let i = 0; i < 6; i++) oval(c, -32 + i * 2, -2 - i % 2 * 1.5, 1.65, 1.45, ["#784f39", "#8a603e", "#5a5134"][i % 3]);
  }
  function spring(c, v) {
    shadow(c, 0, 2, 52, 18);
    oval(c, 0, -3, 38, 13, gradient(c, -21, -11, 11, 7, "#252b24", "#536c58", "#23362f"));
    const rand = rng(1951 + v);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, x = Math.cos(a) * 38, y = Math.sin(a) * 13 - 3, s = 4 + rand() * 4;
      stone(c, [[x - s, y], [x - s * 0.65, y - s * 0.65], [x + 3, y - s], [x + s, y], [x + 3, y + 3], [x - s * 0.6, y + 2]], 1947 + i, ["#989080", "#6a6957", "#373b30"], 0.4);
    }
    beam(c, [-24, -2], [17, -17], 6, "#514433");
    beam(c, [-6, -14], [15, 3], 3.5, "#65604a");
    for (let i = 0; i < 9; i++) {
      const x = (rand() - 0.5) * 54, y = 1 - rand() * 7;
      line(c, [[x, y], [x + 3 + rand() * 8, y - 0.3]], "#929e7473", 0.75);
    }
  }
  function rootThreshold(c, v) {
    shadow(c, 0, 3, 53, 14);
    for (const dir of [-1, 1]) {
      c.save();
      c.translate(dir * 31, -8);
      c.scale(dir, 1);
      sprungRoots(c, 27, 38, false, v);
      c.restore();
    }
    const r = rng(301 + v);
    for (let i = 0; i < 23; i++) {
      const x = (r() - 0.5) * 94, y = 8 - r() * 18;
      if (Math.abs(x) > 18) oval(c, x, y, 0.9 + r() * 3, 0.6 + r() * 1.1, ["#8c8268", "#5a5847", "#35372c"][i % 3]);
    }
  }
  function heartTree(c, v) {
    shadow(c, 0, 4, 95, 24);
    const r = rng(3871 + v);
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const foot = 9 + r() * 35, x = side * (19 + r() * 81), y = -67 - r() * 87;
      c.beginPath();
      c.moveTo(-side * 8, -foot);
      c.bezierCurveTo(x * 0.13, -foot - 64, x * 0.71, y + 32, x, y);
      c.quadraticCurveTo(x * 0.66, y + 21, x * 0.19, -foot - 33);
      c.lineTo(side * 7, -foot + 12);
      c.closePath();
      c.fillStyle = gradient(c, x, y, side * 4, -foot, "#514434", "#715844", "#2b251e");
      c.fill();
      line(c, [[x * 0.72, y + 21], [x * 0.83, y + 10], [x * 0.89, y - 9]], "#77634c", 0.85);
    }
    sprungRoots(c, 118, 127, false, v);
    const trunk = [
      [-40, 12],
      [-19, -10],
      [-17, -36],
      [-11, -61],
      [-21, -83],
      [-12, -81],
      [-4, -61],
      [6, -77],
      [18, -120],
      [21, -117],
      [18, -88],
      [11, -59],
      [22, -37],
      [20, -17],
      [45, 3],
      [16, 5],
      [11, 15],
      [-3, 8],
      [-19, 15]
    ];
    poly(c, trunk, gradient(c, -31, -65, 36, -21, "#4e3e30", "#8c7557", "#614b37", "#2d251e"), "#2b241d");
    for (let i = 0; i < 28; i++) {
      const y = -r() * 44, x = (r() - 0.52) * (y < -29 ? 25 : 35);
      line(c, [[x - 3, y + 10], [x + 2, y + 5], [x, y]], i % 2 ? "#b3946c7d" : "#2c211ab3", 0.65 + r() * 1.3);
    }
    poly(
      c,
      [[-12, -19], [-14, -36], [-7, -51], [3, -61], [9, -57], [13, -36], [8, -18], [-3, -7]],
      gradient(c, -12, -46, 10, -22, "#251e18", "#3a2a23", "#201b17"),
      "#927754"
    );
    line(c, [[-11, -38], [-7, -29], [-8, -17], [-2, -10]], "#b0986c88", 1.25);
    line(c, [[14, -17], [22, -10], [34, -3], [50, 3]], "#9e806156", 1.8);
  }
  function bedroll(c, v) {
    shadow(c, 0, 1, 26, 9);
    poly(c, [[-19, -4], [-5, -15], [19, -8], [6, 4]], gradient(c, -8, -14, 7, 3, "#837967", "#635b4b", "#453b31"), "#2b261f");
    for (let i = 0; i < 7; i++) line(c, [[-15 + i * 3, -5 + i], [-3 + i * 3, -13 + i]], "#c1ab8541", 0.75);
    sack(c, 11, -10, 5.3, v === 1);
  }
  const sprites = {
    hive: [62, 65, 30, 54, hive],
    burnedTree: [83, 106, 41, 90, char],
    fruitStore: [138, 108, 66, 83, fruitStore],
    shelter: [122, 91, 61, 71, (c, v) => pitch(c, true, v)],
    camp: [107, 81, 53, 60, (c, v) => pitch(c, false, v)],
    spring: [124, 54, 62, 32, spring],
    rootStair: [136, 79, 68, 60, rootThreshold],
    bedroll: [62, 38, 31, 24, bedroll],
    heartTree: [234, 205, 117, 177, heartTree],
    splitTrunk: [106, 88, 53, 68, (c, v) => {
      shadow(c, 0, 1, 43, 13);
      beam(c, [-28, 1], [25, -9], 10);
      sprungRoots(c, 48, 47, false, v);
    }],
    memoryBark: [68, 77, 34, 59, (c, v) => {
      shadow(c, 0, 1, 29, 8);
      sprungRoots(c, 29, 49, false, v);
      poly(c, [[-5, -30], [3, -33], [7, -28], [4, -12], [-4, -13]], "#9a815a", "#433627");
      for (let i = 0; i < 5; i++) line(c, [[-3, -26 + i * 2.7], [i % 2 ? 2 : 0, -24 + i * 2.7], [4, -27 + i * 2.7]], "#493526", 0.9);
    }],
    hideRack: [93, 72, 46, 58, (c, v) => {
      shadow(c, 0, 0, 38, 10);
      beam(c, [-23, 1], [-22, -42], 4);
      beam(c, [23, 1], [23, -47], 4);
      beam(c, [-24, -38], [25, -43], 4);
      poly(
        c,
        [[-15, -36], [14, -40], [18, -29], [15, -21], [11, -14], [4, -14], [0, -20], [-11, -14], [-15, -23]],
        gradient(c, -15, -36, 14, -14, "#96816a", "#695443", "#44342c"),
        "#322920"
      );
      for (let i = 0; i < 4; i++) {
        line(c, [[-16 + 9 * i, -37 - i], [-15 + 8 * i, -31 - i]], "#b2a183", 0.85);
        line(c, [[-12 + 7 * i, -34 - i], [i * 5 - 9, -22]], "#ab927256", 0.8);
      }
      sack(c, 18, -4, 5.8, v === 1);
    }],
    provisions: [76, 52, 38, 38, (c, v) => {
      shadow(c, 2, 0, 34, 10);
      crate(c, -8, 0, 0.93);
      sack(c, 14, 0, 7, v === 1);
      beam(c, [-11, -9], [9, -15], 2.6);
    }],
    embers: [67, 33, 33, 20, (c, v) => {
      shadow(c, 0, 0, 28, 12);
      oval(c, 0, -1, 19, 8, "#2e2a24");
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * i / 4, x = Math.cos(a) * 18, y = Math.sin(a) * 7;
        poly(c, [[x - 4, y], [x - 3, y - 3], [x + 2, y - 3], [x + 5, y], [x + 1, y + 2]], "#6a6457", "#393831");
      }
      beam(c, [-11, -1], [9, -4], 3, "#4d3c32");
      beam(c, [1, -6], [5, 4], 2, "#4d3c32");
      const rand = rng(578 + v);
      for (let i = 0; i < 13; i++) oval(c, (rand() - 0.5) * 22, (rand() - 0.5) * 8, 0.6 + rand(), 0.55, "#a5987b81");
    }]
  };
  function draw(c, kind, variant = 0, cleared = false) {
    const [w, h, ax, ay, brush] = sprites[kind];
    paint(c, "wilds-" + kind + "-" + variant + (cleared ? "-cleared" : ""), w, h, ax, ay, (k) => brush(k, variant, cleared));
  }
  const layers = R.vegetationLayers;
  R.vegetationLayers = function(list) {
    var _a;
    layers == null ? void 0 : layers.call(this, list);
    const pieces = (_a = C.wildsDressing(this.g.map)) == null ? void 0 : _a.pieces;
    if (!pieces) return;
    list.push(...pieces);
    if (this.g.area === "forest") {
      const descent = this.g.objects.find((o) => o.type === "exit" && o.to === "forest_roots");
      if (descent && this.isEntityVisible(descent)) {
        const { x, y } = descent;
        list.push({ x, y, depth: x + y - 0.01, type: "wildsPiece", kind: "rootStair", prop: true });
      }
    }
  };
  const prop = R.prop, object = R.object;
  R.prop = function(e) {
    if (e.type === "wildsPiece") return draw(this.ctx, e.kind, e.variant);
    return prop.call(this, e);
  };
  R.object = function(e) {
    if (e.adventureAction === "hive") return draw(this.ctx, "hive", 0, !!this.g.flags[e.flag]);
    return object.call(this, e);
  };
})();
