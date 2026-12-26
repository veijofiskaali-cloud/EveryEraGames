"use strict";
(() => {
  var _a, _b;
  const C = Cleric;
  const kinds = {
    ub_border: "border",
    ub_forest: "forest",
    ub_pass: "pass",
    ub_city: "city",
    ub_marsh: "marsh",
    ub_coast: "coast",
    // v0.25: the Hallowmere's reed ground (hallowmere-world.js).
    hm_fells: "marsh"
  };
  const noise = (x, y, s = 0) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.3) * 43758.5453;
    return n - Math.floor(n);
  };
  const fallenBlocks = (w, h) => [
    [0.09 * w, h + 0.26],
    [0.22 * w, h + 0.38],
    [0.35 * w, h + 0.17],
    [0.48 * w, h + 0.47],
    [0.59 * w, h + 0.19],
    [0.71 * w, h + 0.4],
    [0.86 * w, h + 0.12],
    [0.98 * w, h + 0.31]
  ];
  function addRegionalArt(m, biome) {
    const marks = (m.landmarks || []).filter((l) => l.id.startsWith(m.id + "-landmark-"));
    if (marks.length !== 4) return;
    m.ubFloor = /* @__PURE__ */ new Map();
    const tile = (x, y, kind) => {
      var _a2;
      x = Math.floor(x);
      y = Math.floor(y);
      if (((_a2 = m.grid[y]) == null ? void 0 : _a2[x]) === 0) m.ubFloor.set(y * m.w + x, { x, y, kind });
    };
    const rect = (x, y, w, h, kind) => {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) tile(x + dx, y + dy, kind);
      }
    };
    const site = (mark, list) => {
      var _a2;
      const { x, y, id } = marks[mark];
      for (const [kind, dx, dy, variant = 0] of list) {
        m.props.push({ type: "ub_landmark", kind, x: x + dx, y: y + dy, variant, biome, landmark: id });
        (_a2 = m.vegetationKeep) == null ? void 0 : _a2.push({ x: x + dx, y: y + dy, r: 1.4 });
      }
    };
    const dressedRuin = (x, y, kind, w, h, variant) => {
      var _a2;
      m.props.push({ type: "ub_structure", kind, x, y, w, h, variant, biome, scenic: true });
      (_a2 = m.vegetationKeep) == null ? void 0 : _a2.push({ x: x + w / 2, y: y + h / 2, r: Math.max(w, h) * 0.6 });
    };
    const [gate, market, court, avenue] = marks;
    if (biome === "city") {
      for (const road of m.roads || []) {
        for (let i = 1; i < road.points.length; i++) {
          const [ax, ay] = road.points[i - 1], [bx, by] = road.points[i];
          const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy || 1;
          const radius = 4;
          for (let y = Math.floor(Math.min(ay, by)) - radius; y < Math.max(ay, by) + radius; y++) {
            for (let x = Math.floor(Math.min(ax, bx)) - radius; x < Math.max(ax, bx) + radius; x++) {
              const t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / length));
              const dist = Math.hypot(x + 0.5 - ax - dx * t, y + 0.5 - ay - dy * t);
              if (dist < 2.45) tile(x, y, "setts");
              else if (dist < 3.35 && !m.ubFloor.has(y * m.w + x)) tile(x, y, "kerb");
            }
          }
        }
      }
      for (const { x, y } of [gate, market, court, avenue, m.spawn]) {
        rect(x - 6, y - 5, 13, 11, "flagstones");
        rect(x - 5, y - 4, 11, 9, "setts");
      }
      rect(53, 5, 8, 83, "flagstones");
      rect(54, 5, 6, 83, "setts");
      rect(52, 5, 1, 83, "kerb");
      rect(61, 5, 1, 83, "kerb");
      rect(56, 74, 42, 6, "flagstones");
      rect(57, 75, 39, 4, "setts");
      for (const [x, y, w, h, v] of [
        [48, 42, 3, 2, 1],
        [63, 45, 3, 2, 0],
        [47, 51, 3, 2, 2],
        [63, 52, 4, 2, 1],
        [79, 69, 3, 2, 2],
        [91, 70, 3, 2, 0],
        [89, 76, 3, 2, 2],
        [83, 66, 2, 2, 1],
        [79, 17, 3, 2, 1],
        [90, 18, 3, 2, 2],
        [93, 24, 3, 2, 0],
        [17, 69, 3, 2, 1],
        [27, 67, 3, 2, 2]
      ]) {
        dressedRuin(x, y, "ruined_house", w, h, v);
      }
      for (const [x, y, v] of [[51, 43, 0], [61, 43, 2], [51, 51, 1], [61, 51, 0], [81, 69, 1], [91, 72, 2]]) {
        dressedRuin(x, y, "gatepost", 1, 1, v);
      }
      site(0, [["statue", -2, 2], ["statue", 3, -3, 1]]);
      site(1, [["marketCross", 2, -1], ["statue", -2, 3], ["statue", 3, 2, 2]]);
      site(2, [["statue", -2, 1, 2], ["statue", 3, -2, 1]]);
      site(3, [["statue", -3, 0], ["statue", 2, 1, 1], ["statue", -1, 4, 2]]);
      for (const { x, y } of m.ubFloor.values()) m.ground[y][x] = 2;
      return;
    }
    if (biome === "marsh") {
      for (const p of m.props) {
        if (p.type === "building" && p.kind === "house") {
          p.type = "ub_structure";
          p.kind = "ruined_house";
          p.biome = "marsh";
        }
      }
      dressedRuin(market.x + 2, market.y - 4, "ruined_house", 3, 2, 1);
      dressedRuin(market.x - 5, market.y - 2, "ruined_house", 3, 2, 2);
      site(1, [["roof", 1, 1], ["roof", -2, 3, 1], ["piles", 4, 0]]);
      site(2, [["piles", -3, -1], ["piles", 2, 0, 1], ["piles", 3, 4, 2]]);
      site(3, [["landing", -3, 1], ["piles", 1, 3], ["roof", 3, -3, 2]]);
      rect(court.x - 5, court.y - 1, 10, 3, "boardwalk");
      rect(avenue.x - 3, avenue.y - 1, 3, 6, "boardwalk");
    } else if (biome === "coast") {
      for (const p of m.props) {
        if (["cart", "ribs", "crate"].includes(p.type) && Math.hypot(p.x - avenue.x, p.y - avenue.y) < 8) p.ubHidden = true;
      }
      dressedRuin(avenue.x - 3, avenue.y - 5, "shipwreck", 8, 3, 2);
      site(3, [["piles", -1, 3], ["drift", 3, 2], ["drift", -3, 3, 1]]);
      site(0, [["drift", 3, -2], ["drift", -3, 2, 1]]);
      site(1, [["drift", 2, -2], ["drift", -1, 2, 2]]);
    } else if (biome === "pass") {
      dressedRuin(market.x + 1, market.y - 3, "ruined_wall", 3, 1, 2);
      dressedRuin(market.x - 5, market.y - 3, "broken_tower", 2, 2, 2);
      site(1, [["barricade", 3, 2], ["barricade", -3, 1, 1]]);
      site(2, [["bridge", -3, -1], ["bridge", 2, 1, 1], ["piles", 1, -2]]);
      rect(court.x - 5, court.y - 1, 4, 2, "boardwalk");
      rect(court.x + 2, court.y - 1, 4, 2, "boardwalk");
      site(0, [["barricade", 3, -3, 2]]);
    } else if (biome === "forest") {
      site(1, [["kiln", -2, -1], ["kiln", 3, -2, 1], ["drift", -1, 3]]);
      site(3, [["hollow", -3, -1], ["hollow", 2, -2, 1], ["hollow", -1, 3, 2]]);
      rect(market.x - 4, market.y - 4, 9, 8, "ash");
    } else if (biome === "border") {
      site(1, [["wagon", 0, -2], ["drift", 1, 1], ["wagon", -2, 3, 1]]);
      site(3, [["toll", -2, -1], ["barricade", 3, -2, 1]]);
      for (const [dx, dy] of [[-1, -1], [0, 0], [1, 1], [2, 2]]) tile(market.x + dx, market.y + dy, "ruts");
      dressedRuin(avenue.x + 1, avenue.y - 4, "ruined_house", 3, 2, 2);
    }
  }
  for (const [id, kind] of Object.entries(kinds)) {
    const m = (_a = C.MAPS) == null ? void 0 : _a[id];
    if (!m || m._ubDetails) continue;
    m._ubDetails = true;
    if (id !== "hm_fells") addRegionalArt(m, kind);
    for (const p of m.props || []) {
      if (p.type === "ub_structure" && /ruined_house|ruined_wall|broken_tower/.test(p.kind))
        p.ubDebris = fallenBlocks(p.w, p.h);
    }
    m._ubPropCells = new Set(
      (m.props || []).filter((p) => ["tree", "rock", "tomb"].includes(p.type)).map((p) => Math.floor(p.x) + "," + Math.floor(p.y))
    );
    const spacing = id === "hm_fells" ? 8 : 5;
    for (let y = 9; y < m.h - 9; y += spacing)
      for (let x = 9; x < m.w - 9; x += spacing) {
        if (noise(x, y, id.length) < 0.61 || ((_b = m.grid[y]) == null ? void 0 : _b[x]) !== 0) continue;
        const px = x + 0.5, py = y + 0.5;
        if ((m.objects || []).some((o) => Math.hypot(o.x - px, o.y - py) < 3) || (m.actors || []).some((o) => Math.hypot(o.x - px, o.y - py) < 2))
          continue;
        m.props.push({
          type: "ub_ground_detail",
          x: px,
          y: py,
          kind,
          variant: Math.floor(noise(y, x, 7) * 3)
        });
      }
  }
  if (C.Renderer) {
    let timber = function(c, a, b, width, wet = false) {
      const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1;
      const p = (t, u) => [a[0] + dx * t - dy * u / length, a[1] + dy * t + dx * u / length];
      M.poly(
        c,
        [
          p(0, -width / 2),
          p(0.94, -width / 2),
          p(1, -width * 0.12),
          p(0.96, width * 0.19),
          p(1.02, width / 2),
          p(0.04, width / 2)
        ],
        M.gradient(
          c,
          ...p(0.5, -width / 2),
          ...p(0.5, width / 2),
          ...wet ? ["#6c7460", "#454c3d", "#262f2b"] : ["#82715a", "#504234", "#272820"]
        ),
        "#222821"
      );
      for (let i = 1; i < 6; i++) {
        const u = (i / 6 - 0.5) * width;
        M.line(
          c,
          [p(0.05 + i * 0.02, u), p(0.45, u + 0.7), p(0.83 + i * 0.018, u)],
          i % 2 ? "#231e1c91" : "#cbb38a60",
          0.6
        );
      }
    }, block = function(c, x, y, w, h, z, tones, seed) {
      const [a, b, d, e] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((pt) => iso(...pt, z));
      const down = (p) => [p[0], p[1] + z];
      M.poly(c, [e, d, down(d), down(e)], tones[1], "#252a23");
      M.poly(c, [b, d, down(d), down(b)], tones[2], "#262c27");
      M.stone(c, [a, b, d, [e[0] + 1, e[1] - 1]], seed, tones.slice(0, 3));
      M.line(c, [e, d, b], tones[0] + "a0", 0.8);
    }, masonryGrain = function(c, dark) {
      if (typeof document === "undefined" || typeof c.createPattern !== "function") return null;
      let patterns = grain.get(c);
      if (!patterns) grain.set(c, patterns = /* @__PURE__ */ new Map());
      if (!patterns.has(dark)) {
        const tile = document.createElement("canvas");
        tile.width = tile.height = 36;
        const t = tile.getContext("2d"), rand = M.rng(dark ? 931 : 566);
        for (let i = 0; i < 75; i++) {
          t.fillStyle = i % 3 ? "#141c1938" : "#c6bda244";
          t.fillRect(rand() * 35, rand() * 35, 1 + rand(), 0.5 + rand() * 0.7);
        }
        patterns.set(dark, c.createPattern(tile, "repeat"));
      }
      return patterns.get(dark);
    }, masonry = function(c, a, b, heights, biome, side, seed, opening) {
      const hues = palettes[biome], rand = M.rng(seed);
      const at = (u, z) => iso(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z);
      const crest = heights.map((z, i) => at(i / (heights.length - 1), z));
      const top = Math.max(...heights);
      const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2.4);
      const face = [at(0, 0), at(1, 0), ...crest.slice().reverse()];
      c.save();
      M.poly(c, face, side ? "#2b302b" : "#35332f", "#252924");
      c.clip();
      for (let row = 0; row * 12 < top; row++) {
        for (let col = -1; col < count; col++) {
          const u = (col + row % 2 * 0.47) / count, span = 1 / count, z = row * 12, crack = rand(), n = rand();
          const stone = [
            at(u + span * 0.04, z + 1),
            at(u + span * 0.94, z + 1),
            at(u + span * 0.98, z + 4),
            at(u + span * 0.93, z + 10),
            at(u + span * 0.15, z + 11),
            at(u + span * 0.03, z + 8)
          ];
          const highlight = hues[side && n < 0.84 ? 1 : 0], middle = hues[n < 0.17 || side ? 2 : 1];
          M.poly(c, stone, M.gradient(c, ...stone[4], ...stone[1], highlight, middle, hues[2]));
          M.line(c, [stone[5], stone[4], stone[3]], highlight + "9c", 0.75);
          for (let i = 0; i < 6; i++) {
            const pt = at(u + span * (0.22 + rand() * 0.56), z + 3 + rand() * 5);
            M.oval(c, ...pt, 0.35 + rand(), 0.55, i % 3 ? "#24282364" : "#c5c6ab65");
          }
          if (crack > 0.78) {
            M.line(
              c,
              [
                at(u + span * 0.6, z + 11),
                at(u + span * 0.49, z + 7),
                at(u + span * 0.63, z + 5),
                at(u + span * 0.52, z + 1)
              ],
              "#292d25a8",
              0.8
            );
          }
          if ((row < 2 || crack > 0.92) && biome !== "pass") {
            const pt = at(u + span * 0.6, z + 2);
            M.oval(c, ...pt, 2 + n * 6, 1 + n, hues[3] + "b0");
            M.line(c, [pt, [pt[0] + 2, pt[1] + 4 + n * 7]], hues[4] + "69", 1.6);
          }
        }
      }
      M.poly(
        c,
        [at(0, 0), at(1, 0), at(1, 27), at(0, 27)],
        M.gradient(
          c,
          ...at(0.45, 28),
          ...at(0.45, 0),
          hues[4] + "00",
          hues[4] + (biome === "marsh" ? "da" : "83")
        )
      );
      const texture = masonryGrain(c, side);
      if (texture) {
        const xs = face.map((p) => p[0]), ys = face.map((p) => p[1]);
        c.fillStyle = texture;
        c.fillRect(
          Math.min(...xs),
          Math.min(...ys),
          Math.max(...xs) - Math.min(...xs),
          Math.max(...ys) - Math.min(...ys)
        );
      }
      if (opening) {
        const [u, z, size] = opening;
        const arch = (s, v) => [at(u - s, z), at(u + s, z), at(u + s, z + v * 0.7), at(u, z + v), at(u - s, z + v * 0.7)];
        M.poly(c, arch(size, 36), hues[0], "#363831");
        M.poly(c, arch(size * 0.76, 31), "#171e1c", hues[2]);
        M.line(c, [at(u - size * 0.75, z + 9), at(u + size * 0.7, z + 17)], hues[4], 3);
        M.line(c, [at(u - size, z), at(u + size, z)], hues[0], 1.2);
      }
      M.line(c, crest, hues[0], 2.6);
      for (let i = 1; i < crest.length; i++) {
        const [x, y] = crest[i];
        if (i % 2 || biome === "pass") {
          M.line(c, [[x - 4, y + 1], [x - 1, y - 1], [x + 5, y + 1]], hues[3], biome === "pass" ? 3.3 : 1.3);
        }
      }
      c.restore();
    }, wreck = function(c, w, h, v) {
      const rand = M.rng(619 + v), rim = [[0, h * 0.5], [w * 0.22, 0], [w * 0.72, 0.06], [w, h * 0.42], [w * 0.77, h], [w * 0.23, h]];
      const deck = rim.map(([x, y]) => iso(x, y, 9));
      const rail = rim.map(([x, y], i) => iso(x, y, [24, 43, 31, 53, 24, 31][(i + v) % 6]));
      M.poly(c, deck, "#272e2a", "#141b18");
      for (let i = 0; i < 3; i++) {
        timber(c, rail[i], rail[i + 1], 12, true);
      }
      for (let i = 0; i < 11; i++) {
        const u = (i + 0.5) / 11, inset = Math.abs(u - 0.5) * h * 0.64;
        const a = iso(u * w, inset, 15 + Math.sin(u * 3) * 11);
        const b = iso(u * w, h * 0.53, 10);
        const d = iso(u * w, h - inset, 12 + rand() * 19);
        timber(c, a, b, 4 + rand() * 3, true);
        timber(c, b, d, 4 + rand() * 3, true);
        if (i % 3 === v) timber(c, a, [a[0] + 3, a[1] - 16 - rand() * 12], 9, true);
      }
      for (const [j, k] of [[5, 0], [4, 5], [3, 4]]) {
        for (let i = 0; i < 4; i++) {
          const a = rail[j], b = rail[k], t = i * 0.22;
          const p = [a[0], a[1] + i * 6], q = [b[0] + (a[0] - b[0]) * t, b[1] + i * 6 + (a[1] - b[1]) * t];
          timber(c, p, q, 8, true);
          M.line(c, [[p[0], p[1] - 3], [q[0], q[1] - 3]], "#92998182", 0.9);
          M.rivet(c, q[0] + (p[0] - q[0]) * 0.25, q[1] + (p[1] - q[1]) * 0.25);
          M.oval(c, ...q, 3 + rand() * 5, 1.4, "#607553a0");
          for (let fleck = 0; fleck < 7; fleck++) {
            const t2 = rand(), x = p[0] + (q[0] - p[0]) * t2, y = p[1] + (q[1] - p[1]) * t2;
            M.oval(c, x, y - 1 + rand() * 3, 0.45 + rand(), 0.55, "#c4c6a792");
          }
        }
      }
      const foot = iso(w * 0.45, h * 0.48, 9), top = [foot[0] - 25 + v * 13, foot[1] - 97 + v * 9];
      timber(c, foot, top, 12, true);
      timber(c, [top[0] - 16, top[1] + 13], [top[0] + 34, top[1] + 29], 6);
      M.line(c, [top, [top[0] + 28, top[1] + 56], rail[3]], "#9c8b65a9", 1.25);
      for (let i = 0; i < 13; i++) {
        const x = foot[0] + (rand() - 0.5) * w * 31, y = foot[1] + rand() * 43;
        M.line(
          c,
          [[x, y], [x + 4, y - 4], [x + 10, y - 2], [x + 14, y - 5]],
          i % 2 ? "#576d41" : "#8c94659a",
          1.1
        );
      }
    }, ruin = function(c, kind, w, h, biome, v) {
      const tones = palettes[biome], seed = 775 + v * 31, rand = M.rng(seed);
      const [sx, sy] = iso(w / 2, h / 2);
      M.shadow(c, sx + 9, sy + 9, (w + h) * 18, (w + h) * 8);
      M.poly(c, [iso(0, 0), iso(w, 0), iso(w, h), iso(0, h)], tones[4] + "aa");
      if (kind === "shipwreck") return wreck(c, w, h, v);
      const post = kind === "gatepost", tower = kind === "broken_tower", wall = kind === "ruined_wall", flooded = biome === "marsh";
      const height = post ? 64 : tower ? 103 : flooded ? 44 : wall ? 54 : 67;
      const profile = (length, rise, flank) => Array.from({ length: Math.max(4, Math.ceil(length * 3)) }, (_, i) => {
        let loss = rand() * 19 + ((i + v + flank) % 5 === 2 ? 17 : 0);
        if (!tower && !post && flank === 3 && i > 1 && i < length * 1.9) loss += 18;
        return Math.max(12, rise - loss);
      });
      const face = (a, b, rise, flank, dark, window) => masonry(
        c,
        a,
        b,
        profile(Math.hypot(a[0] - b[0], a[1] - b[1]), rise, flank),
        biome,
        dark,
        seed + flank * 97,
        window
      );
      for (let i = 0; i < 6; i++) {
        block(
          c,
          rand() * w,
          rand() * h,
          0.13 + rand() * 0.32,
          0.15 + rand() * 0.27,
          3 + rand() * 9,
          tones,
          seed + i
        );
      }
      if (post) {
        block(c, -0.06, -0.06, w + 0.12, h + 0.12, 12, tones, seed);
        face([w, 0], [w, h], height, 0, true);
        face([0, h], [w, h], height, 3, false, [0.52, 25, 0.22]);
        const cap = [
          iso(0.08, 0.08, height - 9),
          iso(w - 0.08, 0.08, height - 17),
          iso(w - 0.13, h - 0.08, height - 14),
          iso(0.11, h - 0.06, height - 13)
        ];
        M.stone(c, cap, seed + 2, tones.slice(0, 3));
      } else if (wall) {
        face([0, h * 0.31], [w, h * 0.31], height, 0, true);
        face([w, h * 0.31], [w, h * 0.68], height * 0.74, 1, true);
        face([0, h * 0.68], [w, h * 0.68], height * 0.87, 2, false);
      } else {
        face([0, 0], [w, 0], height, 0, true, tower ? [0.5, 38, 0.1] : null);
        face([0, 0], [0, h], height - 4, 1, false);
        if (!tower) {
          const gable = [
            iso(0, 0, height * 0.72),
            iso(w * (v === 1 ? 0.36 : 0.53), 0, height + (v === 1 ? 34 : 18)),
            iso(w, 0, height * 0.64)
          ];
          if (v !== 2) {
            M.poly(c, gable, tones[2], tones[4]);
            timber(c, gable[0], gable[1], 5, flooded);
            timber(c, gable[1], gable[2], 7, flooded);
            timber(c, gable[1], iso(w * 0.72, h * 0.72, height * 0.52), 8, flooded);
          } else {
            face([w * 0.69, 0.03], [w * 0.93, 0.03], height + 27, 4, false);
            face([w * 0.93, 0.03], [w * 0.93, h * 0.35], height + 22, 5, true);
            timber(c, iso(w * 0.18, 0, height * 0.58), iso(w * 0.71, h * 0.86, height * 0.28), 7, flooded);
          }
          timber(c, iso(w * 0.23, 0, height * 0.58), iso(w * 0.32, h, height * 0.35), 6, flooded);
        }
        face([w, 0], [w, h], height * 0.9, 2, true, tower ? [0.48, 35, 0.11] : null);
        face([0, h], [w, h], height * 0.8, 3, false, tower ? [0.35, 22, 0.12] : [0.27, 2, 0.14]);
        if (flooded) {
          const [x, y] = iso(w * 0.53, h * 0.83);
          M.oval(c, x, y + 14, (w + h) * 15, 8, "#2c49447e");
          M.line(c, [[x - 46, y + 6], [x - 24, y + 12], [x + 4, y + 12]], "#96a69b7a", 1.1);
          M.line(c, [[x + 2, y + 20], [x + 21, y + 21], [x + 34, y + 19]], "#77999186", 1.2);
        }
      }
      const debris = post ? fallenBlocks(w, h).slice(0, 4) : fallenBlocks(w, h);
      for (const [i, [x, y]] of debris.entries()) {
        block(c, x, y, 0.12 + rand() * 0.28, 0.13 + rand() * 0.29, 2 + rand() * 11, tones, seed + i * 3);
        block(c, x + 0.16, y + 0.11, 0.09 + rand() * 0.14, 0.11 + rand() * 0.13, 2 + rand() * 4, tones, seed + i * 5);
      }
      if (!post) timber(c, iso(w * 0.45, h + 0.55, 2), iso(w * 0.8, h - 0.08, 14), 4, flooded);
    }, detail = function(c, e) {
      const k = e.kind, v = e.variant || 0, tones = palettes[k];
      M.paint(c, ["unburied-ground", k, v].join(":"), 100, 65, 50, 42, (brush) => {
        const rand = M.rng(615 + v * 73);
        M.shadow(brush, 0, 2, 38, 12);
        for (let i = 0; i < 8; i++) {
          const x = (rand() - 0.5) * 1.8, y = (rand() - 0.5) * 0.8;
          if (k === "city" || k === "pass" || k === "border" && v === 2) {
            const span = 0.1 + rand() * 0.19;
            block(brush, x, y, span, span * 0.7, 2 + rand() * 5, tones, 403 + i);
            if (k === "city" && v !== 1) {
              const shard = [
                iso(x, y, 4),
                iso(x + 0.28, y - 0.08, 4),
                iso(x + 0.38, y + 0.18, 2),
                iso(x + 0.1, y + 0.27, 2)
              ];
              M.stone(brush, shard, 82 + i, ["#62696a", "#424b4d", "#303536"]);
            }
          } else if (k === "marsh" || k === "coast" || k === "forest") {
            const at = iso(x, y, 2), end = iso(x + 0.23 + rand() * 0.36, y + 0.15, 3 + rand() * 5);
            if (i % 2 || v === 2) timber(brush, at, end, 2 + rand() * 5, k !== "forest");
            const [px, py] = at;
            for (let j = 0; j < 3; j++) {
              M.line(
                brush,
                [[px + j * 2, py + 4], [px - 1 + j * 2, py - 2], [px + 5 + j * 2, py - 5 - rand() * 3]],
                ["#52603a", "#787554", "#887d55"][j] + "a2",
                1
              );
            }
            if (k === "marsh" && v === 1 && i % 2) timber(brush, at, [px - 2, py - 11 - rand() * 8], 5, true);
          } else if (v === 1 && i % 2) {
            const [px, py] = iso(x, y, 2);
            M.bone(brush, px, py, px + 5 + rand() * 7, py - 3, 1.3);
          } else {
            const a = iso(x, y), b = iso(x + 0.75, y + 0.03);
            M.line(brush, [a, b], "#29241bb5", 3);
            M.line(brush, [[a[0], a[1] + 2], [b[0], b[1] + 2]], "#93806873", 1.8);
          }
        }
      });
    }, landmark = function(c, e) {
      const { kind, biome, variant: v } = e, tones = palettes[biome];
      M.paint(c, ["unburied-landmark", kind, biome, v].join(":"), 194, 161, 97, 128, (brush) => {
        const rand = M.rng(252 + v * 121);
        M.shadow(brush, 0, 4, 63, 18);
        if (kind === "statue" || kind === "marketCross") {
          block(brush, -0.48, -0.4, 0.96, 0.8, 10, tones, 51);
          brush.save();
          brush.translate(-1, -10);
          block(brush, -0.28, -0.26, 0.56, 0.52, 8, tones, 58);
          brush.restore();
          if (kind === "marketCross") {
            M.stone(brush, [[-6, -15], [-7, -61], [1, -65], [8, -61], [8, -16]], 72, tones.slice(0, 3));
            M.stone(
              brush,
              [
                [-20, -48],
                [-18, -57],
                [-7, -58],
                [-7, -75],
                [1, -80],
                [8, -75],
                [8, -61],
                [19, -63],
                [22, -53],
                [8, -48],
                [7, -37],
                [0, -34],
                [-7, -37],
                [-7, -49]
              ],
              278,
              tones.slice(0, 3)
            );
            M.oval(brush, 0, -53, 7, 9, "#29292594");
            M.line(brush, [[-4, -52], [3, -58], [5, -49]], "#a19a82", 1.4);
          } else {
            const x = 18 + v * 3, shape = [[x - 5, -7], [x + 5, -22], [x + 22, -19], [x + 32, -9], [x + 16, 4], [x + 3, 4]];
            M.stone(brush, shape, 54 + v, tones.slice(0, 3));
            M.stone(
              brush,
              [[x + 26, -2], [x + 40, 0], [x + 43, 9], [x + 38, 15], [x + 28, 12], [x + 24, 7]],
              121,
              tones.slice(0, 3)
            );
            M.line(brush, [[x + 4, -13], [x + 12, -7], [x + 22, -9]], tones[2], 2);
            M.line(brush, [[x + 30, 4], [x + 36, 6], [x + 33, 9]], tones[2], 1.3);
          }
        } else if (kind === "wagon") {
          const a = [-48, -14], b = [35, v ? 10 : 24];
          for (let j = 0; j < 6; j++) {
            timber(brush, [a[0] + j * 4, a[1] - j * 3], [b[0] + j * 3, b[1] - j * 3], 8);
          }
          timber(brush, [-37, 9], [28, -20], 6);
          timber(brush, [-33, -7], [-58, 12], 5);
          for (const [x, y] of [[-23, 5], [29, -10]]) {
            M.oval(brush, x, y, 16, 19, "#211d18");
            M.oval(brush, x, y, 12, 15, "#505044");
            M.oval(brush, x, y, 10, 13, "#232a22");
            for (let i = 0; i < 8; i++) {
              const a2 = i * Math.PI / 4;
              M.line(brush, [[x, y], [x + Math.cos(a2) * 12, y + Math.sin(a2) * 15]], "#877255", 2);
            }
            M.rivet(brush, x, y);
          }
        } else if (kind === "hollow") {
          const trunk = [
            [-27, 8],
            [-14, -9],
            [-13, -46],
            [-21, -75],
            [-13, -89],
            [1, -73],
            [11, -81],
            [21, -62],
            [14, -30],
            [20, -10],
            [34, 6],
            [13, 13],
            [1, 8],
            [-13, 14]
          ];
          M.poly(
            brush,
            trunk,
            M.gradient(brush, -19, -54, 19, -27, "#81765a", "#4d4432", "#292d23"),
            "#222b23"
          );
          const hollow = [[-11, 1], [-9, -33], [-3, -51], [6, -43], [12, -13], [9, 4]];
          M.poly(brush, hollow, "#111d18", "#897357");
          for (let i = 0; i < 16; i++) {
            const x = (i % 2 ? -1 : 1) * (9 + rand() * 8), y = 4 - rand() * 59;
            M.line(brush, [[x + 3, y], [x, y - 8], [x - 3, y - 17]], i % 2 ? "#272820a0" : "#b29b6a60", 1.1);
          }
          M.oval(brush, -15, 4, 9, 3, "#617146a0");
        } else if (kind === "kiln") {
          M.oval(brush, 0, 6, 52, 17, "#28282391");
          M.poly(
            brush,
            [[-38, 5], [-31, -11], [-21, -22], [-13, -37], [12, -35], [26, -20], [41, 2], [15, 13], [-11, 14]],
            M.gradient(brush, -23, -34, 23, 9, "#716052", "#4b3b33", "#252623"),
            "#262722"
          );
          for (let i = 0; i < 22; i++) {
            const x = (rand() - 0.5) * 58, y = -rand() * (26 - Math.abs(x) * 0.64);
            M.oval(brush, x, y, rand() * 3 + 1, 1 + rand(), i % 2 ? "#242724" : "#826852");
          }
          M.poly(brush, [[-15, 5], [-12, -7], [-6, -17], [3, -18], [11, -9], [14, 6]], "#181a18", "#30251e");
          M.line(brush, [[-14, -3], [-8, -16], [2, -19], [12, -9]], "#aa7c61ab", 2);
        } else if (kind === "roof") {
          const ridge = [[-25, -25], [18, -41]], edge = [[-45, 3], [-15, 14], [44, -11]];
          M.poly(
            brush,
            [edge[0], ridge[0], ridge[1], edge[2], edge[1]],
            M.gradient(brush, 0, -41, 0, 13, "#757958", "#454f39", "#293930"),
            "#252d24"
          );
          for (let i = 0; i < 7; i++) {
            M.line(
              brush,
              [[edge[0][0] + i * 9, edge[0][1] - i * 1.7], [ridge[0][0] + i * 6, ridge[0][1] - i * 2.35]],
              i % 2 ? "#9d9a6473" : "#292e24",
              1.5
            );
          }
          timber(brush, ...ridge, 5, true);
          M.line(brush, [[-44, 9], [-20, 16], [7, 14], [37, 4]], "#a6b0a36d", 1.1);
        } else if (kind === "toll") {
          timber(brush, [-28, 6], [-25, -42], 9);
          timber(brush, [24, 14], [27, -35], 9);
          timber(brush, [-34, -31], [29, -26], 12);
          timber(brush, [25, -8], [-6, -20], 5);
          for (let i = 0; i < 4; i++) M.rivet(brush, -23 + i * 15, -28 + 1.25 * i);
          M.line(brush, [[-16, -30], [-12, -30], [-13, -25], [6, -24], [10, -28], [17, -26]], "#9c8b69", 1);
          block(brush, -0.36, 0.42, 0.68, 0.35, 8, tones, 31);
        } else {
          const wet = biome === "marsh" || biome === "coast";
          const length = kind === "landing" || kind === "bridge" ? 50 : 28;
          for (let i = 0; i < 6; i++) {
            const x = -length * 0.8 + i * length * 0.29, y = x * 0.39 + 5;
            if (kind === "piles") {
              timber(brush, [x, y + 4], [x + (i % 3 - 1) * 3, y - 9 - rand() * 17], 6, true);
            } else timber(brush, [x - length * 0.49, y + 11], [x + length * 0.45, y - 12], 7 + rand() * 3, wet);
          }
          if (kind === "bridge" || kind === "landing" || kind === "barricade") {
            timber(brush, [-length * 0.9, 6], [-length * 0.8, -24], 8, wet);
            timber(brush, [length * 0.74, 20], [length * 0.59, 1], 8, wet);
            timber(brush, [-length * 0.9, -7], [length * 0.43, 9], 6, wet);
          }
          if (wet) M.line(brush, [[-42, 12], [-15, 18], [10, 17], [40, 9]], "#78988d77", 1.1);
        }
      });
    }, structure = function(r, e) {
      var _a2;
      const c = r.ctx, w = e.w || 1, h = e.h || 1, k = e.kind, p = r.g.player || { x: -100, y: -100 }, screen = iso(p.x - e.x, p.y - e.y), width = (w + h) * 32, center = (w - h) * 16, front = (w + h) * 16, behind = p.x + p.y < e.x + e.y + (w + h) * 0.5;
      const covered = behind && Math.abs(screen[0] - center) < width * 0.5 + 12 && screen[1] > front - 145 && screen[1] < front + 12;
      c.save();
      if (covered) c.globalAlpha = 0.32;
      if (k === "palisade") {
        M.paint(
          c,
          "regional-palisade:" + w + ":" + h,
          Math.ceil(width + 32),
          Math.ceil(front + 90),
          Math.ceil(h * 32 + 16),
          67,
          (timber2) => {
            const count = Math.max(4, Math.round(w * 2)), r2 = M.rng(457 + w);
            for (let i = 0; i < count; i++) {
              const [x, y] = iso((i + 0.5) * w / count, h * 0.5);
              const top = y - 41 - r2() * 13, lean = (r2() - 0.5) * 5;
              M.shadow(timber2, x + 1, y + 1, 10, 4);
              M.poly(
                timber2,
                [
                  [x - 6, y],
                  [x + lean - 5, top + 4],
                  [x + lean - 1, top - 4],
                  [x + lean + 5, top + 2],
                  [x + 5, y],
                  [x, y + 2]
                ],
                M.gradient(timber2, x - 5, top, x + 5, y, "#827560", "#514738", "#292e24"),
                "#27271e"
              );
              for (let j = 0; j < 11; j++) {
                const px = x - 4 + r2() * 8, py = y - 4 - r2() * 30;
                M.line(
                  timber2,
                  [[px, py], [px + lean * 0.21, py - 4 - r2() * 8]],
                  j % 3 ? "#272821a0" : "#aa9c8388",
                  0.58
                );
              }
              M.oval(timber2, x - 2, y - 1, 4, 1.4, "#69724f8b");
            }
            const a = iso(0, h * 0.5, 20), b = iso(w, h * 0.5, 20);
            M.line(timber2, [a, b], "#2b271f", 5);
            M.line(timber2, [a, b], "#67604e", 2.2);
            for (let i = 0; i < count; i++) {
              const [x, y] = iso((i + 0.5) * w / count, h * 0.5, 20);
              if (i % 3) M.rivet(timber2, x, y);
              else for (let j = 0; j < 3; j++)
                M.line(timber2, [[x - 6, y - 2 + j], [x + 6, y + j]], "#83775d", 0.69);
            }
          }
        );
      } else {
        const biome = e.biome || kinds[r.g.area] || "border", v = (_a2 = e.variant) != null ? _a2 : Math.floor(noise(e.x, e.y, 3) * 3);
        M.paint(
          c,
          ["unburied-structure", k, w, h, v, biome].join(":"),
          Math.ceil(width + 116),
          Math.ceil(front + 192),
          Math.ceil(h * 32 + 58),
          151,
          (brush) => ruin(brush, k, w, h, biome, v)
        );
      }
      c.restore();
    };
    const R = C.Renderer.prototype, prop = R.prop, previousWall = R.wall;
    if (!C.PropMaterials && typeof require === "function") require("./prop-materials.js");
    const M = C.PropMaterials;
    const floor = R.drawFloor;
    R.drawFloor = function() {
      var _a2;
      floor.call(this);
      (_a2 = C.drawUnburiedFloor) == null ? void 0 : _a2.call(C, this);
    };
    R.wall = function(e) {
      var _a2, _b2;
      const m = this.g.map, key = Math.floor(e.x) + "," + Math.floor(e.y);
      if (kinds[this.g.area] && (((_a2 = m._ubStructureSet) == null ? void 0 : _a2.has(key)) || ((_b2 = m._ubPropCells) == null ? void 0 : _b2.has(key)))) return;
      return previousWall.call(this, e);
    };
    const iso = (x, y, z = 0) => [(x - y) * 32, (x + y) * 16 - z];
    const palettes = {
      border: ["#888171", "#645b4e", "#3e3931", "#575835", "#302b24"],
      forest: ["#778373", "#546053", "#323e36", "#536837", "#302d25"],
      pass: ["#9ca8a7", "#697575", "#495458", "#c4d2d0", "#343e42"],
      city: ["#8c897e", "#615d57", "#403d3a", "#4d5040", "#302c2c"],
      marsh: ["#72796a", "#515949", "#313d35", "#607043", "#222e28"],
      coast: ["#909387", "#65695c", "#404943", "#627553", "#353b32"]
    };
    const grain = /* @__PURE__ */ new WeakMap();
    C.UnburiedBrush = { iso, timber, block };
    R.prop = function(e) {
      var _a2;
      if (e.type === "ub_structure") {
        structure(this, e);
        return;
      }
      if (e.type === "rock" && kinds[this.g.area]) {
        const variant = Math.floor(noise(e.x, e.y) * 7), tall = variant * 0.95;
        M.paint(this.ctx, "regional-boulder:" + variant, 78, 70, 39, 50, (c2) => {
          M.shadow(c2, 1, 4, 35, 12);
          const edge = [
            [-24, 2],
            [-19, -17],
            [-8, -31 - tall],
            [10, -32],
            [23, -14],
            [21, 4],
            [0, 9],
            [-15, 7]
          ];
          M.stone(c2, edge, 41 + variant, ["#8c9487", "#626d61", "#343e36"]);
          M.stone(
            c2,
            [[-19, -17], [-8, -31 - tall], [10, -32], [5, -19], [-9, -11]],
            78 + variant,
            ["#9ca198", "#757f70", "#535e52"]
          );
          M.line(c2, [[9, -29], [5, -19], [6.9, -14], [1, -8], [-0.5, 0]], "#303b33", 1.15);
          M.line(c2, [[8, -29], [4, -19], [5.9, -14], [0.2, -8]], "#8e9b86a0", 0.59);
          const rand = M.rng(16 + variant);
          for (let i = 0; i < 21; i++) {
            const x = rand() * 34 - 16, y = -rand() * 12 + 1 - Math.abs(x) * 0.18;
            M.oval(c2, x, y, 0.8 + rand() * 3, 0.6 + rand() * 1.2, i % 4 ? "#57664a8a" : "#9da38878");
          }
        });
        return;
      }
      if (e.type === "ub_landmark") return landmark(this.ctx, e);
      if (e.type !== "ub_ground_detail") return prop.call(this, e);
      if (((_a2 = this.g) == null ? void 0 : _a2.area) !== "hm_fells") return detail(this.ctx, e);
      const c = this.ctx;
      c.save();
      M.oval(c, 0, 2, 13, 4, "#10140d66");
      c.strokeStyle = "#677650";
      c.lineWidth = 1.5;
      for (let i = -2; i <= 2; i++) {
        const x = i * 4;
        c.beginPath();
        c.moveTo(x, 2);
        c.quadraticCurveTo(x - 2, -8, x + ((i + 3) % 3 - 1) * 5, -17 - Math.abs(i) * 2);
        c.stroke();
        c.fillStyle = "#68573b";
        c.fillRect(x - 1, -18 - Math.abs(i) * 2, 3, 5);
      }
      c.restore();
    };
  }
  if (C.Sound) {
    const update = C.Sound.prototype.update;
    const phrases = {
      ub_border: ["creak", "owl"],
      ub_forest: ["owl", "roots"],
      ub_pass: ["stone", "chain"],
      ub_city: ["bell", "creak"],
      ub_marsh: ["water", "drip"],
      ub_coast: ["water", "creak"]
    };
    C.Sound.prototype.update = function(game, dt) {
      var _a2;
      const result = update.call(this, game, dt), id = game == null ? void 0 : game.area, now = (_a2 = this.ctx) == null ? void 0 : _a2.currentTime;
      if (!phrases[id] || !this.ctx || this.ctx.state !== "running" || this.paused || game.paused) {
        this._ubSoundArea = null;
        return result;
      }
      if (this._ubSoundArea !== id) {
        this._ubSoundArea = id;
        this._ubNextSound = now + 5;
        this._ubSoundStep = 0;
      }
      if (now >= this._ubNextSound && this.settings.ambient > 0) {
        const i = this._ubSoundStep++;
        this._voice(phrases[id][i % 2], {
          group: "ambient",
          gain: 0.055,
          pan: i % 2 ? 0.45 : -0.45,
          variant: i % 3,
          rate: id === "ub_pass" ? 0.8 : 1
        });
        this._ubNextSound = now + 12 + i % 3 * 2;
      }
      return result;
    };
  }
})();
