"use strict";
(() => {
  const C = globalThis.Cleric || (globalThis.Cleric = {});
  const stone = ["#929187", "#64665c", "#343b35"];
  const shadedStone = ["#676c62", "#464d46", "#262d28"];
  const dampStone = ["#788076", "#4b5a54", "#263530"];
  const timber = ["#967a59", "#634934", "#342b22"];
  const darkTimber = ["#685745", "#49392e", "#292923"];
  const opening = ["#121815", "#232822", "#40372d"];
  function face(c, r, points, colors = stone) {
    const M = C.PropMaterials;
    M.stone(c, points, r() * 65536 | 0, colors, true);
  }
  function wood(c, r, points, colors, grain = [0.35, 7]) {
    const M = C.PropMaterials;
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    M.poly(c, points, M.gradient(c, x, y, x + w * 0.7, y + h, ...colors), "#29271f");
    c.save();
    M.path(c, points);
    c.clip();
    for (let i = 0; i < Math.min(115, 10 + w * h * 0.13); i++) {
      const px = x + r() * w, py = y + r() * h, f = 0.25 + r() * 1.3;
      M.line(
        c,
        [
          [px, py],
          [px + grain[0] * f, py + grain[1] * f],
          [px + grain[0] * f * 1.3 + 0.3, py + grain[1] * f * 1.3]
        ],
        i % 4 ? "#28231bb5" : "#c0a47b82",
        0.36 + r() * 0.55
      );
    }
    c.restore();
  }
  function moss(c, r, x, y, w, h, count = 30) {
    for (let i = 0; i < count; i++)
      C.PropMaterials.oval(
        c,
        x + (r() - 0.5) * w,
        y + (r() - 0.5) * h,
        0.5 + r() * 2.4,
        0.3 + r() * 0.9,
        ["#333d2b", "#4e5941", "#71785a", "#8a8b66"][i % 4]
      );
  }
  function rubble(c, r, x, y, w, h, colors) {
    face(c, r, [
      [x - w, y],
      [x - w * 0.77, y - h * 0.66],
      [x - w * 0.3, y - h],
      [x + w * 0.23, y - h * 0.82],
      [x + w * 0.7, y - h * 0.92],
      [x + w, y - h * 0.33],
      [x + w * 0.78, y + h * 0.18],
      [x - w * 0.2, y + h * 0.28]
    ], colors);
    C.PropMaterials.line(c, [
      [x - w * 0.78, y - h * 0.66],
      [x - w * 0.29, y - h],
      [x + w * 0.23, y - h * 0.82]
    ], "#b6b19d72", 0.91);
    const M = C.PropMaterials;
    if (w >= 12) {
      const ridge = [[x - w * 0.78, y - h * 0.62], [x - w * 0.22, y - h * 0.37], [x + w * 0.22, y - h * 0.64]];
      M.poly(c, [...ridge, [x + w * 0.53, y - h * 0.29], [x + w * 0.04, y + h * 0.17]], "#2b352d56");
      M.line(c, ridge, "#c7bca479", 0.7);
      M.line(
        c,
        [[x - w * 0.22, y - h * 0.37], [x - w * 0.1, y - h * 0.12], [x - w * 0.25, y + h * 0.16]],
        "#353d32a9",
        1.05
      );
    }
  }
  function courses(c, r, outline, colors = stone, slope = 0) {
    const M = C.PropMaterials;
    face(c, r, outline, colors);
    const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    c.save();
    M.path(c, outline);
    c.clip();
    for (let y = top - 8, row = 0; y < bottom + 12; y += 7.4, row++) {
      for (let x = left - 11 + row % 2 * 6; x < right + 1; x += 10.9) {
        const yy = y + (x - left) * slope, jitter = r() - 0.5;
        const a = [x + 0.6, yy], b = [x + 10.5, yy + 10 * slope + jitter];
        M.poly(
          c,
          [a, b, [b[0] + jitter, b[1] + 6.7], [a[0] + 0.6, a[1] + 6.8]],
          M.gradient(c, x, yy, x + 3, yy + 7, colors[r() > 0.55 ? 0 : 1], colors[1], colors[2]),
          "#292f29"
        );
        M.line(c, [a, b], "#beb4a068", 0.63);
      }
    }
    for (let i = 0; i < Math.min(115, (right - left) * 2); i++) {
      const x = left + r() * (right - left), y = top + r() * (bottom - top);
      M.oval(
        c,
        x,
        y,
        0.5 + r() * 2.1,
        0.3 + r() * 0.85,
        ["#202b2881", "#a8a28a62", "#676e4b7a", "#bbb49a50"][i % 4]
      );
    }
    for (let i = 0; i < 7; i++) {
      const x = left + r() * (right - left), y = top + r() * (bottom - top);
      M.line(c, [[x, y], [x + 0.7, y + 5], [x - 0.2, y + 9 + r() * 9]], "#2b383274", 1 + r() * 1.6);
    }
    c.restore();
  }
  function roof(c, r, a, b, d, e, colors) {
    const M = C.PropMaterials;
    const pt = (u, v) => [
      (a[0] + (b[0] - a[0]) * u) * (1 - v) + (d[0] + (e[0] - d[0]) * u) * v,
      (a[1] + (b[1] - a[1]) * u) * (1 - v) + (d[1] + (e[1] - d[1]) * u) * v
    ];
    wood(c, r, [a, b, e, d], colors, [2, 1]);
    for (let row = 0; row < 5; row++) {
      const v = row / 5;
      for (let col = -1; col < 8; col++) {
        const u = Math.max(0, (col + row % 2 * 0.5) / 7);
        const end = Math.min(1, (col + 1 + row % 2 * 0.5) / 7);
        if (end <= u || u >= 1) continue;
        const p = pt(u, v + 0.19), q = pt(end, v + 0.19 + r() * 0.012);
        M.poly(
          c,
          [pt(u, v), pt(end, v), q, p],
          M.gradient(
            c,
            p[0],
            p[1] - 4,
            p[0] + 1,
            p[1] + 1,
            colors[1],
            r() < 0.24 ? colors[0] : colors[1],
            colors[2]
          ),
          "#292721"
        );
        M.line(c, [p, q], "#ab957273", 0.58);
        if (r() < 0.3) M.oval(c, p[0] + 2, p[1] - 1, 1.5, 0.5, "#666d4c");
      }
    }
    M.line(c, [a, b], "#a8967a94", 0.9);
  }
  function threshold(c, r, x, y, w, count = 4) {
    for (let i = count - 1; i >= 0; i--) {
      const yy = y - i * 4.5, l = x - w + i * 1.05, right = x + w - i * 0.75;
      face(c, r, [
        [l, yy - 3],
        [l + 6, yy - 5],
        [right + 1, yy - 6],
        [right, yy - 1],
        [right - 3, yy + 1],
        [l + 1, yy + 2]
      ], i % 2 ? shadedStone : stone);
      C.PropMaterials.line(c, [[l + 1, yy - 2], [l + 12, yy - 2.7], [right, yy - 3.2]], "#b2ab925e", 0.8);
    }
  }
  function door(c, r, x, y, w, h, isArch = false) {
    const M = C.PropMaterials;
    const top = y - h;
    const shape = isArch ? [
      [x - w, y],
      [x - w, top + 8],
      [x - w * 0.7, top + 3],
      [x, top],
      [x + w * 0.7, top + 3],
      [x + w, top + 8],
      [x + w, y]
    ] : [[x - w, y], [x - w - 0.5, top + 1], [x + w, top - 1], [x + w + 0.5, y - 1]];
    M.poly(c, shape, M.gradient(c, x - 3, top, x - 1, y + 1, ...opening), "#191d18");
    M.line(c, [[x - w + 2, y - 2], [x - w + 2, top + (isArch ? 9 : 3)], [x - w + 5, top + 3]], "#544a386f", 1.45);
    for (let i = 0; i < 5; i++)
      M.line(c, [[x - w + i * w * 0.42, y - 2], [x - w * 0.5 + i * w * 0.23, y - 9 - r() * 3]], "#665b4261", 0.72);
  }
  function barred(c, x, y, w, h) {
    const M = C.PropMaterials;
    for (const f of [-0.76, -0.39, 0, 0.39, 0.76]) {
      const xx = x + w * f, top = y - h + Math.abs(f) * 5;
      M.line(c, [[xx, top], [xx, y - 1]], "#282d29", 2.45);
      M.line(c, [[xx - 0.65, top + 2], [xx - 0.65, y - 1]], "#9a8b728e", 0.66);
    }
    M.iron(c, [[x - w, y - 17], [x + w, y - 19], [x + w, y - 15], [x - w, y - 13]]);
    M.iron(c, [[x - 3, y - 18], [x + 3, y - 18], [x + 2.5, y - 12], [x - 2, y - 12]]);
    M.rivet(c, x, y - 15);
  }
  function rockShoulders(c, r, colors = stone) {
    rubble(c, r, 25, -10, 28, 39, shadedStone);
    rubble(c, r, -21, -19, 28, 47, colors);
    rubble(c, r, 7, -28, 33, 41, colors);
    rubble(c, r, -36, 0, 14, 23, colors);
    rubble(c, r, 38, 1, 14, 28, shadedStone);
    moss(c, r, -27, -14, 25, 16, 29);
    moss(c, r, 32, -14, 20, 12, 21);
  }
  function mine(c, r, locked) {
    const M = C.PropMaterials;
    rockShoulders(c, r);
    door(c, r, 0, 1, 18, 53);
    for (const x of [-21, 21]) {
      wood(c, r, [[x - 5, 1], [x - 4, -54], [x + 1, -56], [x + 5, -52], [x + 4, 1]], x < 0 ? timber : darkTimber);
      wood(c, r, [
        [x - 6, -29],
        [x + (x < 0 ? 11 : -11), -50],
        [x + (x < 0 ? 7 : -7), -50],
        [x - 4, -39]
      ], timber, [x < 0 ? 2 : -2, -4]);
      M.rivet(c, x, -47);
      M.rivet(c, x - 0.4, -32);
    }
    wood(c, r, [[-27, -58], [-21, -61], [10, -59], [26, -60], [25, -50], [-25, -48]], timber, [5, 0.3]);
    M.line(c, [[-25, -57], [1, -57], [23, -58]], "#c5a58195", 1);
    for (const x of [-8, 8]) {
      M.line(c, [[x, -12], [x * 1.46, 9]], "#282b27", 2.8);
      M.line(c, [[x - 0.7, -12], [x * 1.46 - 0.7, 9]], "#9e826388", 0.85);
    }
    if (locked) barred(c, 0, 0, 16, 44);
  }
  function quarry(c, r, locked) {
    rockShoulders(c, r, ["#a09b86", "#797768", "#46483f"]);
    courses(c, r, [[-41, 3], [-38, -40], [-21, -45], [-14, -33], [-14, -1]], stone, 0.08);
    courses(c, r, [[15, 2], [17, -34], [27, -48], [42, -37], [42, 0]], shadedStone, -0.09);
    face(c, r, [[-23, -33], [-19, -49], [-1, -55], [20, -50], [26, -33], [15, -29], [-16, -29]], stone);
    door(c, r, 0, 0, 14, 35, true);
    threshold(c, r, 1, 6, 21, 4);
    if (locked) barred(c, 0, -9, 12, 24);
  }
  function shed(c, r, { w = 34, h = 63, rise = 24, masonry = false, slate = false, wideDoor = 12 } = {}) {
    const M = C.PropMaterials, x = -w, right = w - 13;
    const front = [[x, 1], [x, -h], [-2, -h - rise], [right, -h + 3], [right, 4]];
    const side = [[right, 4], [w + 17, -8], [w + 16, -h - 9], [right, -h + 3]];
    if (masonry) {
      courses(c, r, side, shadedStone, -0.3);
      courses(c, r, front, stone, 0.1);
    } else {
      wood(c, r, side, darkTimber);
      wood(c, r, front, timber);
      for (let x0 = x + 3; x0 < right; x0 += 5.2) {
        c.save();
        M.path(c, front);
        c.clip();
        M.line(c, [[x0, -h - rise], [x0 + 0.3, 5]], "#302820c7", 1.1);
        M.line(c, [[x0 - 0.9, -h - rise], [x0 - 0.5, 5]], "#bc9b696d", 0.62);
        c.restore();
      }
    }
    const colors = slate ? ["#767a72", "#575e56", "#363f39"] : ["#82735d", "#655440", "#3d362c"];
    roof(c, r, [-2, -h - rise - 2], [w + 23, -h - rise - 13], [right + 5, -h + 5], [w + 20, -h - 8], colors);
    wood(c, r, [
      [x - 5, -h + 1],
      [-3, -h - rise - 4],
      [0, -h - rise],
      [right + 6, -h + 5],
      [right + 1, -h + 8],
      [-3, -h - rise + 5],
      [x - 1, -h + 6]
    ], timber, [2, -3]);
    door(c, r, -1, 1, wideDoor, Math.min(39, h - 15));
    wood(c, r, [
      [-wideDoor - 3, 1],
      [-wideDoor - 3, -39],
      [wideDoor + 3, -41],
      [wideDoor + 3, 0],
      [wideDoor, 0],
      [wideDoor, -36],
      [-wideDoor, -35],
      [-wideDoor, 1]
    ], darkTimber);
    for (const xx of [-wideDoor - 1, wideDoor + 1]) M.rivet(c, xx, -37);
    moss(c, r, x + 5, -1, 14, 6, 14);
    moss(c, r, right + 9, -3, 21, 6, 16);
  }
  function floodworks(c, r, locked) {
    const M = C.PropMaterials;
    shed(c, r, { w: 40, h: 59, rise: 15, masonry: true, slate: true, wideDoor: 17 });
    for (const x of [-29, 27]) {
      courses(c, r, [[x - 5, 2], [x - 5, -46], [x - 1, -48], [x + 5, -45], [x + 5, 2]], dampStone);
      M.iron(c, [[x - 6, -43], [x + 6, -44], [x + 6, -40], [x - 6, -39]]);
    }
    M.line(c, [[-31, -42], [31, -45]], "#262f2b", 5);
    M.line(c, [[-30, -44], [29, -46.5]], "#8b8c75", 0.86);
    M.line(c, [[2, -44], [2, -15]], "#a49d80", 1.5);
    M.oval(c, 2, -44, 6.5, 2.3, "#343730");
    M.oval(c, 1.2, -45, 4.1, 1.25, "#8e8874");
    if (locked) barred(c, -1, 0, 16, 33);
    threshold(c, r, 1, 6, 20, 1);
  }
  function smokehouse(c, r, locked) {
    const M = C.PropMaterials;
    shed(c, r, { w: 34, h: 49, rise: 28 });
    courses(c, r, [[17, -59], [17, -91], [29, -93], [32, -90], [32, -64], [26, -59]], shadedStone, -0.15);
    face(c, r, [[15, -90], [15, -94], [25, -98], [35, -94], [34, -90], [25, -87]], stone);
    M.poly(c, [[18, -94], [25, -96], [31, -94], [25, -92]], "#282a24");
    for (let i = 0; i < 3; i++)
      M.glowMist(c, 23 - i * 2, -100 - i * 3.5, 4 + i * 2, 4 + i, "#a4a497");
    for (const x of [-25, -18, 16]) M.line(c, [[x, -47], [x, -36]], "#292821", 2);
    if (locked) barred(c, -1, 1, 11, 33);
  }
  function cellar(c, r, locked) {
    const M = C.PropMaterials;
    courses(c, r, [[-35, -10], [-31, -46], [-11, -56], [7, -47], [22, -28], [20, -11]], stone, 0.16);
    roof(c, r, [-13, -65], [9, -68], [-41, -42], [-14, -45], ["#82735d", "#635546", "#38332b"]);
    face(c, r, [[-22, -13], [-19, -32], [-8, -39], [11, -39], [25, -27], [28, 0], [0, 8]], shadedStone);
    const left = [[-20, -22], [-7, -33], [4, -32], [6, 2], [-15, 3]];
    const right = [[4, -32], [15, -32], [24, -23], [25, -2], [6, 2]];
    door(c, r, 4, 3, 17, 26);
    if (locked) {
      wood(c, r, left, timber);
      wood(c, r, right, darkTimber);
      for (const x of [-10, -4, 12, 18])
        M.line(c, [[x, -29 + Math.abs(x) * 0.35], [x + 0.3, 1]], "#2b251dc9", 1.1);
      M.iron(c, [[-15, -9], [18, -12], [18, -7], [-15, -4]]);
      M.rivet(c, 4, -8);
    } else {
      wood(c, r, [[-18, -25], [-34, -30], [-34, -8], [-15, 3]], timber);
      wood(c, r, [[19, -24], [33, -31], [34, -9], [23, -1]], darkTimber);
    }
    threshold(c, r, 3, 7, 21, 1);
  }
  function watch(c, r, locked) {
    const M = C.PropMaterials;
    const front = [
      [-26, -2],
      [-24, -94],
      [-22, -96],
      [-13, -95],
      [-12, -86],
      [-4, -86],
      [-3, -96],
      [5, -95],
      [6, -84],
      [16, -86],
      [19, -70],
      [20, 0]
    ];
    const side = [[20, 0], [39, -11], [39, -82], [30, -87], [22, -81], [17, -84], [19, -70]];
    courses(c, r, side, shadedStone, -0.46);
    courses(c, r, front, stone, 0.13);
    M.poly(c, [[-12, -72], [-8, -79], [-4, -73], [-5, -56], [-11, -57]], "#262b26", "#989785");
    door(c, r, 0, -7, 11, 37, true);
    if (locked) barred(c, 0, -8, 10, 31);
    threshold(c, r, 0, 7, 21, 4);
    moss(c, r, -17, -4, 11, 14);
  }
  function mill(c, r, locked) {
    const M = C.PropMaterials;
    shed(c, r, { w: 36, h: 65, rise: 24, masonry: true });
    const wheel = (x, y, radius) => Array.from({ length: 25 }, (_, i) => [x + Math.cos(i * Math.PI / 12) * radius * 0.7, y + Math.sin(i * Math.PI / 12) * radius]);
    const rim = wheel(36, -21, 23);
    M.line(c, wheel(39, -22, 23), "#282a23", 6.2);
    M.line(c, rim, "#5c4d39", 4.8);
    M.line(c, rim.slice(12, 24), "#9e896b", 1.25);
    for (let i = 0; i < 8; i++) {
      const [x, y] = rim[i * 3];
      M.line(c, [[36, -21], [x, y]], "#604c38", 3.2);
      M.line(c, [[35, -22], [x - 0.6, y - 0.6]], "#aa8f6c99", 0.65);
      M.rivet(c, x, y);
    }
    M.oval(c, 36, -21, 4.4, 4.8, "#454136");
    M.rivet(c, 35, -21);
    for (const x of [-13, 12]) M.oval(c, x, -2, 2, 0.8, "#755149b0");
    if (locked) barred(c, -1, 1, 11, 34);
  }
  function rootbound(c, r, locked) {
    rockShoulders(c, r, ["#75765d", "#4f5743", "#303b30"]);
    door(c, r, 0, 2, 17, 45, true);
    const roots = [
      [
        [-40, 4],
        [-29, -8],
        [-25, -28],
        [-19, -47],
        [-13, -61],
        [-16, -75],
        [-7, -80],
        [-7, -63],
        [-4, -60],
        [-12, -43],
        [-15, -19],
        [-22, -4],
        [-29, 3]
      ],
      [
        [-12, -59],
        [1, -76],
        [8, -92],
        [12, -88],
        [11, -72],
        [24, -65],
        [27, -49],
        [36, -29],
        [35, -14],
        [48, 1],
        [35, -1],
        [24, -14],
        [22, -33],
        [15, -50],
        [4, -59],
        [-7, -54]
      ],
      [[-29, -4], [-19, -12], [-14, -20], [-15, -5], [-8, 3], [-17, 3]],
      [[31, -24], [40, -28], [45, -32], [44, -22], [38, -16], [47, -11], [45, -4], [34, -9]]
    ];
    for (const [i, points] of roots.entries()) {
      wood(c, r, points, i % 2 ? darkTimber : timber, [1.1, 6]);
      C.PropMaterials.line(c, points.slice(0, 6), "#ab947074", 0.85);
    }
    moss(c, r, -19, -18, 13, 29, 30);
    moss(c, r, 15, -61, 14, 15, 29);
    if (locked) barred(c, 0, 1, 15, 34);
  }
  function culvert(c, r, locked) {
    const M = C.PropMaterials;
    rockShoulders(c, r, dampStone);
    courses(c, r, [
      [-44, 1],
      [-41, -28],
      [-31, -39],
      [-20, -45],
      [16, -45],
      [30, -39],
      [35, -26],
      [41, -21],
      [43, 1]
    ], dampStone);
    for (let i = 0; i < 11; i++) {
      const a = Math.PI + i * Math.PI / 11, b = a + 0.26;
      const p = (t, radius) => [Math.cos(t) * radius, -8 + Math.sin(t) * radius * 0.8];
      face(c, r, [p(a, 21), p(a, 31), p(b, 31), p(b, 21)], i < 6 ? dampStone : shadedStone);
    }
    door(c, r, 0, 2, 19, 32, true);
    M.oval(c, 4, 2.5, 24, 4, "#768e7949");
    for (const [x, y] of [[-36, -2], [-28, 2], [29, 1], [36, 0]]) {
      for (let n = 0; n < 6; n++)
        M.line(c, [[x + n * 0.72, y + 2], [x + n * 1.5 - 2, y - 8 - r() * 14]], "#828364c0", 0.81);
    }
    if (locked) barred(c, 0, 0, 17, 27);
  }
  function toll(c, r, locked) {
    const M = C.PropMaterials;
    courses(c, r, [[-39, 3], [-39, -24], [-34, -30], [-20, -28], [-17, 1]], stone);
    courses(c, r, [[18, 1], [18, -49], [24, -55], [37, -49], [38, -5]], shadedStone);
    door(c, r, 1, 0, 15, 47);
    wood(c, r, [[-19, 2], [-20, -48], [-15, -52], [-12, -49], [-14, 1]], timber);
    wood(c, r, [[-22, -50], [-8, -62], [17, -56], [34, -52], [34, -44], [-8, -54], [-20, -45]], timber, [4, 1]);
    const board = [[4, -51], [21, -52], [21, -43], [4, -42]];
    wood(c, r, board, darkTimber, [4, -0.25]);
    for (const x of [7, 12, 17]) M.line(c, [[x, -48], [x, -45]], "#b5a48aab", 0.8);
    if (locked) barred(c, 1, 0, 14, 39);
  }
  function garden(c, r, locked) {
    const M = C.PropMaterials;
    courses(c, r, [[-46, 1], [-46, -19], [-36, -27], [-31, -31], [-27, -38], [-18, -36], [-17, 2]], stone);
    courses(c, r, [[18, 2], [19, -41], [27, -44], [32, -38], [33, -28], [43, -30], [47, -21], [48, 0]], dampStone);
    M.line(c, [[-20, -34], [-13, -49], [0, -56], [14, -49], [22, -37]], "#292f29", 3.8);
    M.line(c, [[-19, -36], [-12, -50], [0, -57], [13, -51], [20, -39]], "#8b9380", 0.95);
    door(c, r, 1, 1, 17, 49, true);
    for (let i = 0; i < 37; i++) {
      const y = -r() * 37, x = -22 + Math.sin(y * 0.19) * 6 + (r() - 0.5) * 8;
      M.oval(c, x, y, 1.4 + r() * 2.6, 0.9 + r(), ["#53634a", "#728064", "#3a4536"][i % 3]);
    }
    moss(c, r, 31, -11, 20, 14);
    if (locked) {
      barred(c, 1, 1, 16, 39);
      for (const x of [-10, -3, 4, 11]) {
        M.line(c, [[x, -23], [x + 2.2, -28], [x + 4, -26], [x + 4.5, -24]], "#a2a8878c", 0.7);
      }
    } else {
      for (const side of [-1, 1]) {
        const edge = 17 * side;
        for (let i = 0; i < 4; i++) {
          const x = edge + i * 2.2 * side;
          M.line(c, [[x, -2 + i], [x, -43 + i * 4], [x + side, -45 + i * 4]], "#242926", 2);
          M.line(c, [[x - 0.6, -3 + i], [x - 0.6, -42 + i * 4]], "#8b8b73ab", 0.6);
        }
        M.line(c, [[edge, -14], [edge + side * 7, -13]], "#747663", 1);
      }
    }
  }
  function abbey(c, r, locked) {
    const M = C.PropMaterials;
    const front = [
      [-37, 3],
      [-35, -59],
      [-30, -63],
      [-26, -69],
      [-12, -76],
      [-2, -96],
      [5, -89],
      [10, -91],
      [22, -68],
      [31, -61],
      [29, 2]
    ];
    courses(c, r, [[29, 2], [47, -9], [45, -56], [36, -57], [31, -61]], shadedStone, -0.32);
    courses(c, r, front, stone, 0.12);
    for (const x of [-29, 21])
      courses(c, r, [[x - 5, 3], [x - 4, -52], [x + 3, -55], [x + 6, -50], [x + 6, 1]], shadedStone);
    M.poly(
      c,
      [[-10, -66], [-6, -75], [0, -83], [7, -76], [10, -67], [7, -61], [-5, -60]],
      "#292f29",
      "#a4a18e"
    );
    M.line(c, [[0, -79], [0, -63]], "#94917f", 0.95);
    M.line(c, [[-7, -69], [8, -69]], "#818374", 0.83);
    face(c, r, [[-20, 0], [-19, -37], [-11, -53], [0, -59], [13, -54], [20, -37], [19, 0]], stone);
    door(c, r, 0, 1, 13, 49, true);
    if (locked) barred(c, 0, 0, 12, 36);
    threshold(c, r, 0, 6, 20, 1);
  }
  function procession(c, r, locked) {
    rockShoulders(c, r, ["#777969", "#53594c", "#343e36"]);
    const M = C.PropMaterials;
    for (const [x, h] of [[-33, 51], [-20, 62], [19, 53], [32, 45]]) {
      rubble(c, r, x, 1, 6.4, h, x < 0 ? stone : shadedStone);
      M.line(c, [[x - 2, -h * 0.81], [x + 1.5, -h * 0.73], [x - 1.6, -h * 0.66]], "#b5ae93", 0.8);
    }
    face(c, r, [[-23, -43], [-24, -52], [-13, -59], [8, -57], [23, -61], [24, -47], [10, -44]], stone);
    door(c, r, 0, 1, 13, 43);
    for (const x of [-23, 24]) {
      M.glow(c, x, -14, 11, 13);
      M.flame(c, x, -12, 6, -0.8);
      M.oval(c, x, -11, 2.2, 1.15, "#766a53");
    }
    if (locked) barred(c, 0, 0, 12, 37);
  }
  function shrine(c, r, locked) {
    const M = C.PropMaterials;
    courses(c, r, [
      [-34, 2],
      [-33, -48],
      [-23, -50],
      [-21, -61],
      [-8, -68],
      [2, -75],
      [12, -68],
      [18, -57],
      [29, -55],
      [33, 2]
    ], dampStone);
    face(c, r, [
      [-23, 0],
      [-22, -37],
      [-16, -52],
      [1, -61],
      [13, -52],
      [19, -37],
      [20, 0]
    ], stone);
    door(c, r, 0, 1, 12, 48, true);
    M.oval(c, 0, -53, 4.1, 3.3, "#383e34");
    M.line(c, [[-2.6, -53], [2.4, -53]], "#b2a288", 1);
    M.line(c, [[0, -56], [0, -50]], "#b2a288", 1);
    for (const x of [-24, 22]) {
      M.glow(c, x, -11, 13, 12);
      M.flame(c, x, -9, 7, 0.8);
    }
    moss(c, r, -25, -1, 15, 7);
    if (locked) barred(c, 0, 0, 11, 35);
    threshold(c, r, 0, 6, 18, 2);
  }
  C.roadExit = function(c, map, e, locked) {
    if (!C.countryStamp || (map == null ? void 0 : map.id) !== "forest" || e.to !== "village") return false;
    C.countryStamp(c, "road:" + locked, 132, 108, 66, 83, (k, r) => {
      const M = C.PropMaterials;
      M.shadow(k, 0, 4, 51, 11);
      threshold(k, r, 0, 5, 18, 3);
      for (const sign of [-1, 1]) {
        const x = 25 * sign, end = 50 * sign;
        courses(k, r, [[x, 2], [x, -18], [x + 9 * sign, -20], [end, -9], [end, 5]], shadedStone);
        moss(k, r, x, -12, 16, 8);
        rubble(k, r, end, 3, 10, 5, shadedStone);
      }
      wood(k, r, [[-31, 1], [-29, -67], [-24, -70], [-21, -67], [-24, 2]], timber);
      wood(k, r, [[-42, -60], [-5, -63], [5, -57], [-5, -50], [-42, -47]], timber, [5, -0.5]);
      M.line(k, [[-20, -55], [-6, -56]], "#dcc89a", 2);
      M.line(k, [[-10, -59], [-5, -56], [-10, -53]], "#dcc89a", 1.6);
      if (locked) barred(k, 0, 0, 24, 20);
    });
    return true;
  };
  const facades = Object.freeze({
    forest: rootbound,
    mill,
    cellar,
    quarry,
    marshvault: culvert,
    ash_orchard: smokehouse,
    floodworks,
    watchfort: watch,
    ab_mine: mine,
    ab_road: toll,
    ab_garden: garden,
    ab_abbey: abbey,
    st_procession: procession,
    st_shrine: shrine
  });
  C.countryEntrance = function(c, e, locked) {
    var _a;
    if (!Object.hasOwn(facades, e.to) || !C.countryStamp) return false;
    const brush = facades[e.to];
    const stamp = (c2) => C.countryStamp(c2, "entrance:" + e.to + ":" + Number(locked) + ":" + (e.facing || "y"), 142, 147, 71, 122, (k, r) => {
      C.PropMaterials.shadow(k, 4, 4, 58, 17);
      brush(k, r, locked);
    });
    if (locked && ((_a = C.noFilter) == null ? void 0 : _a.call(C))) C.dimmed(c, "#24221c80", [-71, -122, 142, 147], stamp);
    else {
      c.save();
      if (locked) c.filter = "saturate(.3) brightness(.68)";
      stamp(c);
      c.restore();
    }
    return true;
  };
})();
