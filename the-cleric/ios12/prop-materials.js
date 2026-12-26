"use strict";
(() => {
  const C = Cleric;
  const TAU = Math.PI * 2;
  function path(c, points) {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
  }
  function poly(c, points, fill, edge) {
    path(c, points);
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = 0.75;
      c.stroke();
    }
  }
  function line(c, points, color, width = 1) {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function oval(c, x, y, rx, ry, fill) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fillStyle = fill;
    c.fill();
  }
  function gradient(c, x, y, ex, ey, ...colors) {
    const g = c.createLinearGradient(x, y, ex, ey);
    if (!(g == null ? void 0 : g.addColorStop)) return colors[0];
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function wash(c, x, y, rx, ry, color, middle, clear) {
    c.save();
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    if (g == null ? void 0 : g.addColorStop) {
      g.addColorStop(0, color);
      g.addColorStop(0.42, middle);
      g.addColorStop(1, clear);
    }
    oval(c, 0, 0, rx, rx, (g == null ? void 0 : g.addColorStop) ? g : middle);
    c.restore();
  }
  const shadow = (c, x, y, rx, ry) => wash(c, x, y, rx, ry, "#070907cb", "#090c08a0", "#090c0800");
  const glow = (c, x, y, rx, ry) => wash(c, x, y, rx, ry, "#ffc37465", "#e49d4535", "#a6541900");
  const glowMist = (c, x, y, rx, ry, color) => wash(c, x, y, rx, ry, color + "34", color + "21", color + "00");
  const TOWN = C.GFX28_TOWN = {
    ink: "#0a0705",
    timber: ["#1d1510", "#2c2017", "#4a3524", "#6b5338"],
    stone: ["#2b2e2c", "#3e4543", "#606361", "#7d7f78"],
    moss: ["#2f3a24", "#46552f"],
    lichen: "#5c6248",
    iron: ["#15130f", "#333631", "#57534a"],
    rust: "#4a2c1a",
    cloth: "#8c7a5a",
    vellum: "#8a7a5c",
    ember: "#c35e29",
    flame: "#f0a040",
    core: "#ffd98a"
  };
  function ao(c, x, y, rx, ry, k = 0.8) {
    wash(c, x, y, rx, ry, `rgba(10,7,5,${k})`, `rgba(10,7,5,${k * 0.68})`, "#0a070500");
  }
  function rim(c, points, side = "timber") {
    line(c, points, side === "stone" ? "#7d7f78b0" : side === "iron" ? "#686454b8" : "#6b5338d0", 0.85);
  }
  function value(x, y, seed) {
    let n = Math.imul(x ^ seed, 73244475) ^ Math.imul(y, 668265261);
    n = Math.imul(n ^ n >>> 16, 73244475);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  }
  function grain(c, [x, y, w, h], seed, k = 1) {
    const r = rng(seed);
    const n = Math.min(115, Math.ceil(w * h / 8 * k));
    for (let i = 0; i < n; i++) {
      const u = r() * w, v = r() * h, gx = Math.floor(u / 4), gy = Math.floor(v / 4);
      const fx = u / 4 - gx, fy = v / 4 - gy;
      const a = value(gx, gy, seed) * (1 - fx) + value(gx + 1, gy, seed) * fx;
      const b = value(gx, gy + 1, seed) * (1 - fx) + value(gx + 1, gy + 1, seed) * fx;
      const t = a * (1 - fy) + b * fy;
      c.fillStyle = t < 0.4 ? "#0a070560" : t < 0.53 ? "#14100c3d" : t < 0.64 ? "#5c62483d" : "#7d7f7850";
      c.fillRect(x + u, y + v, 0.45 + r() * 1.5, 0.35 + r() * 0.7);
    }
  }
  function weather(c, points, seed, material = "stone") {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    const r = rng(seed);
    c.save();
    path(c, points);
    c.clip();
    grain(c, [x, y, w, h], seed);
    for (let i = 0; i < Math.min(18, 2 + w * h / 50); i++) {
      const u = x + w * r(), v = y + h * r();
      const length = (1 + r() * 4) * (material === "timber" ? 2 : 1);
      line(
        c,
        [[u, v], [u + 0.35, v + length * 0.55], [u - 0.2, v + length]],
        i % 3 ? "#14100c82" : "#0a0705bc",
        0.55
      );
      if (i % 3 === 0) line(c, [[u - 0.6, v], [u - 0.3, v + length * 0.6]], "#7d7f7866", 0.55);
      if (material === "cloth") continue;
      const low = y + h * (0.66 + r() * 0.34);
      oval(
        c,
        u,
        low,
        0.65 + r() * 1.6,
        0.3 + r() * 0.65,
        material === "iron" ? TOWN.rust : i % 3 ? "#2f3a248f" : "#46552fb5"
      );
    }
    c.restore();
  }
  function townStone(c, points, seed, tones, soot = 0) {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    poly(c, points, gradient(c, x + w * 0.13, y, x + w * 0.76, y + h, ...tones), "#0a0705d9");
    weather(c, points, seed);
    if (soot && w && h) {
      c.save();
      path(c, points);
      c.clip();
      wash(
        c,
        x + w * 0.54,
        y + h * 0.31,
        w * 0.48,
        h * 0.56,
        "#14100cbc",
        "#14100c57",
        "#14100c00"
      );
      c.restore();
    }
  }
  function rng(seed) {
    return () => {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    };
  }
  const sprites = /* @__PURE__ */ new Map();
  function paint(c, key, w, h, ax, ay, brush) {
    if (typeof document === "undefined") return brush(c);
    let s = sprites.get(key);
    if (!s) {
      s = document.createElement("canvas");
      s.width = w * 2;
      s.height = h * 2;
      const k = s.getContext("2d");
      k.scale(2, 2);
      k.translate(ax, ay);
      brush(k);
      sprites.set(key, s);
    }
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(s, -ax, -ay, w, h);
    c.restore();
  }
  function rivet(c, x, y) {
    oval(c, x, y, 1.3, 1, "#161817");
    oval(c, x - 0.23, y - 0.28, 0.66, 0.48, "#949286");
  }
  function iron(c, points) {
    const y = Math.min(...points.map((p) => p[1]));
    poly(c, points, gradient(
      c,
      points[0][0],
      y,
      points[0][0] + 8,
      y + 9,
      "#8a8b7e",
      "#414644",
      "#202524",
      "#111514"
    ), "#131515");
  }
  function flame(c, x, y, height, sway = 0) {
    c.save();
    c.translate(x, y);
    for (const [w, h, top, base] of [
      [0.39, 1, "#822d19", "#ef8b37"],
      [0.28, 0.81, "#ca5222", "#ffbf63"],
      [0.17, 0.52, "#ff9e43", "#ffedbb"]
    ]) {
      c.beginPath();
      c.moveTo(-height * w, 0);
      c.bezierCurveTo(
        -height * w * 1.1,
        -height * h * 0.47,
        sway - 2,
        -height * h * 0.55,
        sway,
        -height * h
      );
      c.bezierCurveTo(
        sway + 1,
        -height * h * 0.6,
        height * w * 1.3,
        -height * h * 0.28,
        height * w,
        0
      );
      c.quadraticCurveTo(0, height * 0.14, -height * w, 0);
      c.fillStyle = gradient(c, 0, -height * h, 0, 1, top, base);
      c.fill();
    }
    c.restore();
  }
  function townFlame(c, x, y, height, frame, halo = 1) {
    const [rise, sway] = [[0.92, -0.23], [1.08, 0.11], [1, -0.04]][frame];
    const h = height * rise;
    if (halo) glow(c, x - 1, y - h * 0.38, height * 0.85 * halo, height * 0.82 * halo);
    c.save();
    c.translate(x, y);
    const fork = height * (frame === 1 ? 0.21 : 0.16);
    c.beginPath();
    c.moveTo(-height * 0.41, 0);
    c.bezierCurveTo(-height * 0.46, -h * 0.27, -fork * 1.65, -h * 0.54, -fork, -h * 0.7);
    c.quadraticCurveTo(-fork * 0.82, -h * 0.52, -fork * 0.19, -h * 0.39);
    c.bezierCurveTo(-fork * 0.6, -h * 0.61, height * (sway - 0.07), -h * 0.82, height * sway, -h);
    c.bezierCurveTo(height * (sway - 0.15), -h * 0.69, fork * 1.8, -h * 0.57, fork, -h * 0.32);
    c.quadraticCurveTo(fork * 1.8, -h * 0.36, fork * 1.85, -h * 0.52);
    c.quadraticCurveTo(height * 0.47, -h * 0.2, height * 0.34, 0);
    c.quadraticCurveTo(-1, height * 0.12, -height * 0.41, 0);
    c.fillStyle = gradient(c, 0, -h, -height * 0.1, 0, "#7628199a", "#b74721", TOWN.ember);
    c.fill();
    for (const [w, k, x0, lean, top, base] of [
      [0.19, 0.75, -0.07, sway * 0.8, "#d14a21", TOWN.flame],
      [0.1, 0.52, 0.14, 0.14, "#d86629", TOWN.flame],
      [0.11, 0.43, -0.08, sway * 0.25, TOWN.flame, TOWN.core]
    ]) {
      c.beginPath();
      c.moveTo(height * (x0 - w), 0);
      c.bezierCurveTo(
        height * (x0 - w * 1.3),
        -h * k * 0.37,
        height * (lean + 0.04),
        -h * k * 0.58,
        height * lean,
        -h * k
      );
      c.bezierCurveTo(
        height * (lean + 0.16),
        -h * k * 0.63,
        height * (x0 + w * 1.45),
        -h * k * 0.28,
        height * (x0 + w),
        0
      );
      c.quadraticCurveTo(height * x0, height * 0.1, height * (x0 - w), 0);
      c.fillStyle = gradient(c, height * lean, -h * k, height * x0, 0, top, base);
      c.fill();
    }
    if (height > 18) {
      oval(c, height * (-0.28 + frame * 0.15), -h * (0.83 - frame * 0.07), 0.62, 0.82, "#f0a040c0");
      oval(c, height * (0.25 - frame * 0.11), -h * 0.64, 0.52, 0.7, "#c35e29c0");
    }
    c.restore();
  }
  function townLantern(c, x, y, scale = 1, frame = 1) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    glow(c, 0, -0.7, 17, 18);
    const glass = [[-5.8, -6], [5.8, -6], [4.5, 6], [-4.5, 6]];
    poly(c, glass, gradient(c, -3, 5, 5, -5, "#ab6d3b", "#77472a", "#32231a"), TOWN.ink);
    c.save();
    path(c, glass);
    c.clip();
    townFlame(c, -0.4, 5, 11, frame, 0);
    c.restore();
    const hood = [[-7.5, -5], [-5, -8], [-1, -11], [3, -10], [7, -5]];
    poly(c, hood, gradient(c, -4, -11, 4, -5, TOWN.iron[2], TOWN.iron[0]), TOWN.ink);
    rim(c, hood.slice(0, 3), "iron");
    weather(c, hood, 93, "iron");
    poly(c, [[-6, 5], [6, 5], [4, 8], [-4, 8]], TOWN.iron[1], TOWN.ink);
    for (const z of [-5, -1.6, 4.7])
      line(c, [[z, -5], [z * 0.8, 6]], TOWN.iron[0], 1.3);
    oval(c, -1.2, 6.5, 0.7, 0.6, TOWN.rust);
    c.restore();
  }
  function lantern(c, x, y, scale = 1, lit = true) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    if (lit) glow(c, 0, 0, 16, 19);
    poly(
      c,
      [[-5, -6], [5, -6], [4, 6], [-4, 6]],
      gradient(c, -5, -3, 5, 6, ...lit ? ["#d0a364", "#674429", "#331e17"] : ["#55584a", "#252b26"]),
      "#151614"
    );
    if (lit) flame(c, 0, 4, 7, -0.5);
    iron(c, [[-7, -5], [-4, -9], [0, -11], [4, -9], [7, -5]]);
    iron(c, [[-5, 5], [5, 5], [4, 8], [-4, 8]]);
    line(c, [[-5, -5], [-4, 6], [4, 6], [5, -5]], "#171918", 1.4);
    line(c, [[-1.6, -5], [-1, 5]], "#45423a", 1.2);
    line(c, [[3.5, -5], [2.8, 5]], "#252622", 1.2);
    rivet(c, 0, -7);
    c.restore();
  }
  function stone(c, points, seed, tones, wear = 0) {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const l = Math.min(...xs), t = Math.min(...ys), w = Math.max(...xs) - l, h = Math.max(...ys) - t;
    poly(c, points, gradient(c, l + w * 0.18, t, l + w * 0.56, t + h, ...tones), "#1b211e");
    c.save();
    path(c, points);
    c.clip();
    const r = rng(seed);
    if (wear) wash(
      c,
      l + w * 0.49,
      t + h * 0.61,
      w * 0.43,
      h * 0.31,
      "#b0aaa244",
      "#a5aa9730",
      "#92988700"
    );
    for (let i = 0; i < Math.min(115, 10 + w * h / 20); i++) {
      const x = l + r() * w, y = t + r() * h;
      oval(
        c,
        x,
        y,
        0.5 + r() * 2.2,
        0.25 + r() * 0.68,
        ["#121a1644", "#afb0a43b", "#666f493e", "#282c2580"][i % 4]
      );
    }
    c.restore();
  }
  function timberBox(c, kind, opened = false) {
    const cache = kind === "cache", crate = kind === "crate";
    paint(c, kind + ":" + opened, 68, 64, 34, 52, (k) => {
      k.save();
      const scale = cache ? 0.96 : crate ? 1 : 1.16;
      k.scale(scale, scale);
      shadow(k, 1, 4, 25, 10);
      const left = [[-18, -16], [1, -8], [1, 8], [-15, 1]];
      const right = [[1, -8], [19, -17], [17, 0], [1, 8]];
      const top = [[-18, -16], [-1, -26], [18, -21], [19, -17], [1, -8]];
      const r = rng(125);
      for (const [pts, tones] of [
        [left, ["#8c6b4c", "#543b2c", "#3d3128"]],
        [right, ["#685142", "#43342a", "#25261f"]],
        [top, ["#988065", "#755842", "#47352c"]]
      ]) {
        poly(k, pts, gradient(k, -13, -25, 12, 6, ...tones), "#251b16");
        k.save();
        path(k, pts);
        k.clip();
        for (let i = 0; i < 44; i++) {
          const x = r() * 38 - 19, y = r() * 35 - 27;
          const dy = pts === left ? 0.4 : -0.46;
          line(
            k,
            [[x, y], [x + 4, y + 4 * dy], [x + 11, y + 11 * dy + 0.2]],
            i % 3 ? "#21191485" : "#cda87784",
            i % 8 ? 0.42 : 0.86
          );
        }
        k.restore();
      }
      if (opened) {
        poly(k, [[-17, -16], [-2, -24], [17, -20], [1, -10]], "#211b18", "#85694d");
        poly(
          k,
          [[-17, -17], [-1, -26], [1, -43], [-15, -34]],
          gradient(k, -15, -37, 1, -16, "#795b47", "#553e31", "#33291e"),
          "#211b18"
        );
      }
      for (const t of [0.19, 0.83]) {
        const x = -18 + 19 * t, y = -16 + 8 * t;
        if (!opened) iron(k, [[x - 1.6, y], [x + 14, y - 9], [x + 17, y - 8], [x + 1.3, y + 1]]);
        iron(k, [[x - 1.6, y], [x + 1.3, y + 1], [x + 1.2, y + 16], [x - 1.2, y + 15]]);
        rivet(k, x, y + 4);
        rivet(k, x, y + 12);
      }
      if (!crate) {
        iron(k, [[-11, -12], [-5, -9], [-5, -4], [-11, -6]]);
        oval(k, -8, -8, 1, 1.25, "#151918");
      }
      if (cache) {
        for (let i = 0; i < 20; i++) {
          const x = r() * 38 - 19, y = 2 - Math.abs(x) * 0.26 + r() * 4;
          oval(k, x, y, 0.9 + r() * 2.4, 0.6 + r() * 0.75, i % 2 ? "#46513b" : "#69744b");
        }
      }
      k.restore();
    });
  }
  function sack(c, x, y, s, pale = false, townCloth) {
    c.save();
    c.translate(x, y);
    c.scale(s / 10, s / 10);
    if (townCloth) ao(c, 0, 0, 13, 5);
    else shadow(c, 0, 0, 13, 5);
    const cloth = [
      [-11, -1],
      [-10, -8],
      [-5, -13],
      [1, -14],
      [6, -11],
      [10, -6],
      [12, -3],
      [10, 0],
      [1, 2],
      [-6, 1]
    ];
    poly(c, cloth, gradient(
      c,
      -7,
      -13,
      7,
      2,
      townCloth || (pale ? "#948775" : "#796b5b"),
      "#574c3e",
      "#352f28"
    ), townCloth ? TOWN.ink : "#2c2721");
    if (townCloth) weather(c, cloth, 56, "cloth");
    const r = rng(56);
    c.save();
    path(c, cloth);
    c.clip();
    for (let i = 0; i < 54; i++) {
      const px = r() * 22 - 11, py = r() * 16 - 14;
      line(
        c,
        [[px, py], [px + 1.1, py + 0.18]],
        i % 3 ? "#302b2565" : townCloth ? "#8c7a5a95" : "#c9b59495",
        0.44
      );
    }
    c.restore();
    line(c, [[-6, -11], [-1, -7], [3, -7], [8, -8]], "#302820", 0.95);
    line(c, [[8, -6], [10, -7], [12, -6]], townCloth || "#aa9477", 1.1);
    c.restore();
  }
  function glint(c, x, y, phase) {
    const pulse = 0.26 + 0.15 * Math.sin(phase * 2.8);
    c.save();
    c.globalAlpha *= pulse;
    line(c, [[x - 2, y], [x + 2, y]], "#dec3a0", 0.7);
    line(c, [[x, y - 1.5], [x, y + 1.5]], "#dec3a0", 0.65);
    c.restore();
  }
  function skull(c, x, y, s = 1, turn = 0) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shadow(c, 0, 3.5, 7, 3.5);
    const cranium = [
      [-4.8, 1],
      [-5.7, -2.6],
      [-4.3, -5.7],
      [-1.4, -7],
      [2.4, -6.7],
      [4.8, -4.7],
      [5.4, -1.3],
      [3.8, 2.4],
      [2.8, 3.2],
      [2.7, 5],
      [-2.7, 4.9],
      [-3.6, 2.9]
    ];
    poly(c, cranium, gradient(c, -3, -6, 4, 5, "#d3c9b0", "#a29980", "#655c4a"), "#514a3c");
    oval(c, -1.9 + turn, -0.5, 1.53, 1.65, "#2b271f");
    oval(c, 2.2 + turn, -0.35, 1.42, 1.63, "#211e19");
    poly(c, [[turn, 0.9], [turn + 1, 2.9], [turn - 0.9, 2.8]], "#2e281f");
    line(c, [[-3.1, -5], [-2.1, -3.8], [-2.5, -2.8]], "#665b4cab", 0.55);
    line(c, [[-2.6, 3.7], [2.5, 3.9]], "#40382b", 0.55);
    for (const tx of [-1.6, -0.5, 0.6, 1.7]) line(c, [[tx, 3.6], [tx, 4.7]], "#5b503f", 0.45);
    c.restore();
  }
  function bone(c, x0, y0, x1, y1, width = 1.7) {
    c.save();
    c.translate(x0, y0);
    c.rotate(Math.atan2(y1 - y0, x1 - x0));
    const l = Math.hypot(x1 - x0, y1 - y0), w = width;
    line(c, [[0, 1], [l, 1.2]], "#1817139c", w * 1.9);
    const color = gradient(c, 0, -w * 1.2, 0, w * 1.25, "#c2b9a1", "#a1977d", "#5c5649");
    poly(c, [
      [0, -w * 0.64],
      [l * 0.47, -w * 0.32],
      [l, -w * 0.72],
      [l, w * 0.52],
      [l * 0.44, w * 0.46],
      [0, w * 0.6]
    ], color, "#665d4c");
    for (const x of [0, l]) {
      oval(c, x, -w * 0.47, w * 0.75, w * 0.6, color);
      oval(c, x, w * 0.38, w * 0.7, w * 0.66, color);
      line(c, [[x - w * 0.45, 0], [x + w * 0.45, -0.13]], "#594d3d", 0.45);
    }
    c.restore();
  }
  C.PropMaterials = {
    path,
    poly,
    line,
    oval,
    gradient,
    shadow,
    glow,
    glowMist,
    rng,
    paint,
    rivet,
    iron,
    flame,
    lantern,
    stone,
    timberBox,
    sack,
    glint,
    skull,
    bone,
    ao,
    rim,
    grain,
    weather,
    townStone,
    townFlame,
    townLantern
  };
})();
