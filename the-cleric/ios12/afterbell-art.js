"use strict";
(() => {
  var _a;
  const C = globalThis.Cleric;
  if (!C) return;
  const byId = Object.freeze({
    "ab-register-one": "register",
    "ab-register-two": "register",
    "ab-mine-ledger-a": "debtLedger",
    "ab-mine-ledger-b": "debtLedger",
    "ab-mine-vent": "vent",
    "ab-account-1": "miracleAccount",
    "ab-account-2": "miracleAccount",
    "ab-account-3": "miracleAccount",
    "st-house-diary": "houseAccount",
    "st-house-lock": "joinerBench",
    "st-procession-cloth": "abandonedCart",
    "st-procession-orders": "collectorPost",
    "st-shrine-name": "keeperName",
    "st-shrine-vow": "firstVow",
    "st-shrine-failure": "lockedThreshold"
  });
  const afterbell = Object.freeze({
    portion: "familyTable",
    valve: "feverValve",
    medicine: "dispensary",
    rite: "bedsideRite",
    release_keeper: "releaseRite",
    support: "pitProp",
    cart: "oreCart",
    mine_free: "freedTally",
    shelter: "leanTo",
    memory: "memoryBed",
    roots: "rootKnot",
    garden_seed: "seedAltar",
    abbey_hearing: "hearingBench",
    map_table: "mapTable",
    vow: "prieDieu"
  });
  const story = Object.freeze({ house_rite: "wardCircle", house_anchor: "bellCupboard" });
  function objectKind(e) {
    return byId[e.id] || afterbell[e.abAction] || story[e.stAction];
  }
  const ward = [
    ["cot", -2, 0],
    ["cot", 0, 3],
    ["cot", 2, 5],
    ["screen", -2, 1.5],
    ["screen", 0, 4.5],
    ["basinStand", 2, 1]
  ];
  const vigil = [
    ["shroudedCot", -3, 0],
    ["shroudedCot", -1, 3],
    ["shroudedCot", 1, 5],
    ["basinStand", 2, -2]
  ];
  const rooms = {
    ab_hospice: {
      "Eda\u2019s kitchen": [["range", -3, 1], ["basinStand", 0, 4]],
      "The register room": [["screen", -3, 1], ["basinStand", 1, 3]],
      "The quiet ward": ward,
      "The conduit room": [["conduit", -2, 2]],
      "The night stair": [["nightStair", -2, 2]]
    },
    ab_hospice_wards: {
      "The register alcove": [["screen", -3, 1], ["basinStand", 2, 2]],
      "The conduit hall": [["conduit", -2, 2], ["basinStand", 2, 3]],
      "The fever beds": ward,
      "The medicine room": [["basinStand", -2, 2], ["screen", 2, 4]],
      "The rite chapel": [["screen", -3, 1], ["cot", -1, 3]]
    },
    ab_hospice_vigil: {
      "The keeper\u2019s antechamber": [["screen", -3, 0], ["shroudedCot", 0, 3]],
      "The watchers\u2019 gallery": vigil,
      "The basin room": [["basinStand", -2, 1], ["basinStand", 0, 3], ["screen", 1, 5]],
      "The bed of borrowed breath": vigil,
      "The keeper\u2019s sickbed": [["shroudedCot", -4, 0], ["screen", -4, 2], ["basinStand", 2, 2]]
    },
    ab_mine: {
      "The tally office": [["scalesDesk", -2, 2], ["lampProp", 2, 3]],
      "The ledger cut": [["lampProp", -3, 1], ["loadedCart", 2, 3]],
      "The vent shaft": [["shaft", -2, 2], ["lampProp", 2, 2]],
      "The pithead": [["hoist", -3, 2], ["lampProp", 1, 3]],
      "The cart run": [["lampProp", -2, 3], ["loadedCart", 3, 1]],
      "The overseer\u2019s seam": [["hoist", -4, 1], ["lampProp", 1, 4]]
    },
    ab_road: {
      "Sela\u2019s turning": [["pilgrimBaggage", -2, 3]],
      "The roadside shrine": [["shrineOfferings", -2, 2], ["pilgrimBaggage", 1, 3]],
      "The milestone": [["milestone", -2, 1]],
      "The toll ditch": [["ditchCrossing", 0, 1], ["ditch", 3, 1], ["ditch", -3, 1]],
      "The shelter crossroads": [["pilgrimBaggage", 0, 3], ["pilgrimBaggage", 3, 0]]
    },
    ab_garden: {
      "The lullaby bed": [["lullabyCradle", -2, 2], ["flowerBorder", 1, 3]],
      "The wedding arbour": [["arbour", -1.5, -2], ["flowerBorder", -2, 2], ["flowerBorder", 2, 1]],
      "The hedge of last words": [["wordHedge", -2, 0], ["wordHedge", 0, -2], ["flowerBorder", 2, 2]],
      "The root knot": [["flowerBorder", -2, 1], ["wordHedge", -1, -3]],
      "The seed altar": [["flowerBorder", -2, 1], ["flowerBorder", 2, -2]]
    },
    ab_abbey: {
      "Sister Vale\u2019s cell": [["houseBed", -2, 2]],
      "The miracle hall": [["exVotos", -3, 0, "wall"], ["crutches", 3, 0, "wall"], ["votiveRack", -2, 1]],
      "The locked scriptorium": [["scriptorium", 0, 0, "wall"], ["scribeTable", -2, 2]],
      "The donors\u2019 cloister": [["donorBench", -2, 0], ["donorBench", 2, 3], ["votiveRack", -2, 3]],
      "The prioress\u2019s chancel": [["chancel", -2, 2], ["votiveRack", 2, 3]]
    },
    st_house: {
      "The shuttered bedroom": [["houseBed", -2, 2], ["shutter", 1, 0, "wall"]],
      "The joiner\u2019s room": [["joinerTools", -2, 2]],
      "The ringing cupboard": [["shutter", -1, 0, "wall"], ["basinStand", 1, 3]],
      "The broken kitchen": [["range", -2, 2], ["washTable", 2, 2]],
      "The cold hearth": [["coldHearth", -2, 2], ["ashBucket", 2, 1]]
    },
    st_procession: {
      "The abandoned cart": [["mourningLantern", -2, 2]],
      "The willow track": [["mourningLantern", -3, 0], ["mourningLantern", 2, 1]],
      "The collector\u2019s post": [["mourningLantern", -2, 2]],
      "The waiting procession": [
        ["bier", -3, 1],
        ["bier", 1, 3],
        ["mournersCart", 2, -2],
        ["mourningLantern", -3, -1],
        ["mourningLantern", 2, 2]
      ],
      "The burial-road crossing": [["mourningLantern", -3, 0], ["mourningLantern", 2, 1]]
    },
    st_shrine: {
      "The keeper\u2019s bed": [["houseBed", -2, 2], ["basinStand", 2, 1]],
      "The first vow": [["votiveRack", -2, 2]],
      "The locked threshold": [["votiveRack", -2, 2]],
      "The divided sanctuary": [["screen", -2, 2], ["votiveRack", 2, 2]],
      "The fourfold altar": [
        ["altarVotive", -2, 0],
        ["altarVotive", 0, -2],
        ["altarVotive", 2, 0],
        ["altarVotive", 0, 2]
      ]
    }
  };
  const reservedFurniture = {
    ab_hospice: ["cot", "basinStand"],
    ab_hospice_wards: ["cot", "basinStand"],
    ab_hospice_vigil: ["shroudedCot", "basinStand"],
    ab_abbey: ["donorBench", "votiveRack"],
    st_house: ["washTable", "ashBucket"],
    st_shrine: ["donorBench", "votiveRack"]
  };
  const floorKinds = /* @__PURE__ */ new Set(["rails", "ditch", "ditchCrossing"]);
  const mapDressing = /* @__PURE__ */ new WeakMap(), emptyDressing = Object.freeze([]);
  const offsets = Array.from({ length: 49 }, (_, i) => [i % 7 - 3, Math.floor(i / 7) - 3]).sort(([ax, ay], [bx, by]) => ax * ax + ay * ay - bx * bx - by * by);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const furniture = (kind, x, y, landmark, extra) => ({ type: "afterbellSet", kind, x, y, landmark, ...extra });
  function roomAt(m, p) {
    return m.rooms.find((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h);
  }
  const lampLight = {
    lampProp: [85, 34],
    nightStair: [64, 46],
    votiveRack: [68, 34],
    altarVotive: [53, 26],
    range: [60, 13]
  };
  function dress(m) {
    var _a2;
    const plan = m && rooms[m.id];
    if (!plan || mapDressing.has(m)) return;
    const d = m.dungeonArt, props = [];
    const marks = new Map(m.landmarks.filter((mark) => plan[mark.name]).map((mark) => [roomAt(m, mark), mark]));
    if (d && reservedFurniture[m.id]) {
      const replacements = /* @__PURE__ */ new Map();
      for (const p of d.pieces) {
        if (p.kind !== "shelf" && p.kind !== "pew") continue;
        const mark = marks.get(roomAt(m, p));
        if (!mark) continue;
        const kind = reservedFurniture[m.id][p.kind === "pew" ? 0 : 1];
        const replacement = furniture(kind, p.x, p.y, mark.id, { block: true, w: p.w, h: p.h, fit: Math.min(1, Math.max(p.w, p.h) * 0.6) });
        replacements.set(p, replacement);
      }
      d.pieces = d.pieces.filter((p) => !replacements.has(p));
      m.props = m.props.map((p) => replacements.get(p) || p);
      props.push(...replacements.values());
      for (const kind of ["pew", "shelf"])
        d.counts[kind] = d.pieces.filter((p) => p.kind === kind).length;
    }
    const excluded = [
      m.spawn,
      ...m.objects,
      ...m.actors.filter((a) => a.boss || a.type === "npc"),
      ...m.props.filter((p) => p.type === "torch" || p.block),
      ...Object.values(((_a2 = C.findPlaces) == null ? void 0 : _a2.call(C, m)) || {}).filter(Boolean)
    ];
    const floor2 = (x, y) => {
      var _a3;
      return ((_a3 = m.grid[Math.floor(y)]) == null ? void 0 : _a3[Math.floor(x)]) === 0;
    };
    for (const [room, mark] of marks) {
      const add = (kind, x, y, extra) => {
        const prop2 = furniture(kind, x, y, mark.id, extra);
        props.push(prop2);
        m.props.push(prop2);
        const light = lampLight[kind];
        if (d && light) d.lights.push({ kind: "lamp", x, y, r: light[0], z: light[1], tier: 0, seed: x + y });
      };
      for (const [kind, dx, dy, placement] of plan[mark.name]) {
        if (placement === "wall" && room) {
          const wallGrid = (d == null ? void 0 : d.floorGrid) || m.grid;
          const wall = [0, -1, 1, -2, 2, -3, 3].flatMap((shift) => {
            const x = mark.x + dx + shift;
            return Array.from({ length: Math.floor(room.h / 2) }, (_, i) => ({ x, y: room.y + i + 0.5 }));
          }).find((p) => {
            var _a3;
            return floor2(p.x, p.y) && ((_a3 = wallGrid[Math.floor(p.y) - 1]) == null ? void 0 : _a3[Math.floor(p.x)]) === 1 && [...excluded, ...props].every((o) => distance(o, p) >= 1.5);
          });
          if (wall) {
            add(kind, wall.x, wall.y - 0.27);
            continue;
          }
        }
        const flat = floorKinds.has(kind);
        const point = offsets.map(([x, y]) => ({ x: mark.x + dx + x, y: mark.y + dy + y })).find((p) => floor2(p.x, p.y) && floor2(p.x + 0.55, p.y) && floor2(p.x, p.y + 0.55) && floor2(p.x - 0.55, p.y) && floor2(p.x, p.y - 0.55) && (!room || roomAt(m, p) === room) && (flat || [...excluded, ...props].every((o) => distance(o, p) >= 1.35)));
        if (point) add(kind, point.x, point.y);
      }
      if (m.id === "ab_mine" && ["The cart run", "The ledger cut", "The pithead"].includes(mark.name)) {
        const cart = m.objects.find((o) => o.id === "ab-mine-cart" && distance(o, mark) < 8) || props.find((p) => p.landmark === mark.id && p.kind === "loadedCart") || { x: mark.x, y: mark.y + 1 };
        for (let dx = -5; dx <= 5; dx++)
          if (floor2(cart.x + dx, cart.y)) add("rails", cart.x + dx, cart.y);
      }
    }
    mapDressing.set(m, props);
  }
  if ((_a = C.Game) == null ? void 0 : _a.prototype.mapForArea) {
    const mapForArea = C.Game.prototype.mapForArea;
    C.Game.prototype.mapForArea = function(id) {
      const m = mapForArea.call(this, id);
      dress(m);
      return m;
    };
  }
  C.AfterbellArt = { objectKind, dressing: (m) => mapDressing.get(m) || emptyDressing };
  if (!C.Renderer) return;
  const M = C.PropMaterials, { poly, line, oval, gradient, shadow, glow, rng, rivet, flame, lantern } = M;
  const wood = ["#a0815c", "#57412f", "#694f37", "#382b21", "#372a20", "#d2ad79"];
  const oak = ["#755e46", "#463627", "#524033", "#302722", "#29211b", "#a28c65"];
  const stone = ["#969785", "#53594f", "#66695c", "#3b413b", "#333830", "#c4bca3"];
  const iron = ["#888a78", "#444944", "#4b5048", "#262d28", "#202620", "#b6b29a"];
  const brass = ["#b2a46e", "#665131", "#7f693e", "#4b3b27", "#483824", "#ded69a"];
  const linen = ["#c5bf9e", "#827e66", "#a9a385", "#666451", "#66614b", "#e1d6b1"];
  const plum = ["#8c6263", "#45353b", "#66494c", "#342b33", "#36282c", "#b18479"];
  const earth = ["#61513a", "#39362a", "#454133", "#2b2c24", "#262920", "#927858"];
  const green = ["#7d8261", "#454f39", "#5b6547", "#333b2c", "#303628", "#9c9b73"];
  const pale = ["#bab59b", "#716759", "#91866e", "#544b3c", "#67604d", "#e2d4b0"];
  const at = (x, y, z = 0) => [x - y, (x + y) * 0.5 - z];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function face(c, a, b, d, e, light, dark, edge, worn, grain) {
    poly(c, [a, b, d, e], gradient(c, a[0], a[1], d[0], d[1], light, dark), edge);
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const depth = Math.hypot(a[0] - e[0], a[1] - e[1]);
    if (length < 4 || depth < 3) return;
    const random = rng(Math.round((a[0] + 120) * 771 + (e[1] + 150) * 95));
    for (let i = 0; i < Math.min(30, length * depth / 28); i++) {
      const v = 0.08 + random() * 0.84, u = 0.08 + random() * 0.66;
      const from = mix(mix(a, e, v), mix(b, d, v), u);
      const to = mix(
        mix(a, e, v + 0.025),
        mix(b, d, v + 0.025),
        Math.min(0.94, u + (grain ? 0.12 + random() * 0.3 : random() * 0.08))
      );
      line(c, [from, to], i % 3 ? edge + "92" : worn + "99", grain ? 0.55 : 0.8);
    }
    line(c, [mix(a, b, 0.06), mix(a, b, 0.71), mix(a, b, 0.93)], worn + "a0", 0.8);
  }
  function box(c, x0, y0, x1, y1, lo, hi, material) {
    const [light, top, front, side, edge, worn] = material, a = at(x0, y0, hi), b = at(x1, y0, hi), d = at(x1, y1, hi), e = at(x0, y1, hi);
    const timber = material === wood || material === oak || material === plum;
    face(c, e, d, at(x1, y1, lo), at(x0, y1, lo), front, top, edge, worn, timber);
    face(c, d, b, at(x1, y0, lo), at(x1, y1, lo), side, edge, edge, front, false);
    face(c, a, b, d, e, light, top, edge, worn, timber);
  }
  function ink(c, points, color = "#5c4d39", width = 0.7) {
    line(c, points.map((p) => at(...p)), color, width);
  }
  function feet(c, w, d, z, material = oak) {
    for (const x of [-w, w - 3])
      for (const y of [-d, d - 3]) box(c, x, y, x + 3.5, y + 3.5, 0, z, material);
  }
  function table(c, w = 22, d = 13, z = 27, material = wood) {
    shadow(c, 1, 4, w + d + 6, (w + d) * 0.44);
    feet(c, w - 2, d - 2, z - 2, oak);
    box(c, -w + 1, -d + 2, w - 1, d - 1, z - 8, z - 3, oak);
    box(c, -w, -d, w, d, z - 4, z, material);
    for (const y of [-d / 3, d / 3]) ink(c, [[-w, y, z + 0.15], [w, y, z + 0.15]], "#352a20", 0.85);
  }
  function cloth(c, x, y, w, d, z, material = linen) {
    box(c, x, y, x + w, y + d, z, z + 1.8, material);
    const points = [
      at(x, y + d, z + 1.8),
      at(x + w, y + d, z + 1.8),
      at(x + w - 1, y + d, z - 6),
      at(x + w / 2, y + d, z - 4),
      at(x + 1, y + d, z - 7)
    ];
    poly(c, points, gradient(c, ...points[0], ...points[2], material[0], material[3]), material[4]);
    for (let i = 2; i < w; i += 3)
      ink(c, [[x + i, y + d, z], [x + i - 0.6, y + d, z - 4]], i % 2 ? material[1] : material[5]);
  }
  function book(c, x, y, w, d, z, cover = plum, open = true) {
    box(c, x - 1, y - 0.5, x + w + 1, y + d + 0.5, z, z + 1.5, cover);
    box(c, x, y, x + w, y + d, z + 1.3, z + 4, pale);
    if (!open) {
      box(c, x - 0.7, y - 0.5, x + w + 0.7, y + d + 0.5, z + 3.9, z + 5.3, cover);
      ink(c, [[x + 2, y + 0.5, z + 5.5], [x + 2, y + d - 0.5, z + 5.5]], "#c09965", 0.9);
      return;
    }
    ink(c, [[x + w / 2, y, z + 4.1], [x + w / 2, y + d, z + 4.1]], "#655344", 1);
    for (let row = 2; row < d - 1; row += 2)
      for (const start of [x + 1, x + w / 2 + 1.7])
        ink(c, [[start, y + row, z + 4.2], [start + w / 2 - 3, y + row, z + 4.2]], row === 2 ? "#915e46" : "#6a5a48");
  }
  function candle(c, x, y, z, h = 10) {
    const [u, v] = at(x, y, z);
    oval(c, u, v, 4.8, 2.4, "#322f23");
    oval(c, u, v - 1, 4.1, 1.4, "#938368");
    c.fillStyle = gradient(c, u - 2, v, u + 2, v, "#ddd1a9", "#8e7c56");
    c.fillRect(u - 1.9, v - h, 3.8, h);
    line(c, [[u - 0.6, v - h], [u - 0.9, v - h + 4]], "#e4dab3", 0.7);
    glow(c, u, v - h - 1, 13, 12);
    flame(c, u, v - h, 6, 0.5);
  }
  function bowl(c, x, y, z, size = 8, metal = false) {
    const [u, v] = at(x, y, z);
    const rim = metal ? "#c1ab72" : "#c79b75";
    oval(c, u, v + 1, size, size * 0.52, "#29241d");
    oval(c, u, v - 0.6, size, size * 0.53, gradient(c, u - size, v - 3, u + size, v + 3, rim, "#594336"));
    oval(c, u, v - 1.9, size * 0.84, size * 0.32, "#3a3027");
    oval(c, u + 0.5, v - 1.2, size * 0.6, size * 0.21, metal ? "#6d7765" : "#8a7256");
  }
  function bottle(c, x, y, z, color, h = 13) {
    const [u, v] = at(x, y, z);
    oval(c, u + 0.4, v + 0.3, 4.5, 2, "#1c211d");
    poly(
      c,
      [
        [u - 4, v - 1],
        [u - 4.5, v - h + 5],
        [u - 2, v - h + 2],
        [u - 2, v - h - 1],
        [u + 2, v - h - 1],
        [u + 2, v - h + 2],
        [u + 4, v - h + 5],
        [u + 4, v - 1]
      ],
      gradient(c, u - 4, v - h, u + 4, v, "#b7b687", color, "#232922"),
      "#30342a"
    );
    c.fillStyle = "#ac9065";
    c.fillRect(u - 2.1, v - h - 2, 4.2, 2.5);
    c.fillStyle = "#c9b686";
    c.fillRect(u - 2.8, v - h + 6, 4.6, 3.7);
    line(c, [[u - 3.1, v - 2], [u - 3.4, v - h + 6]], "#d5d4a0a4", 0.65);
  }
  function cracks(c, x, y, z, size, color = "#4d4b3d") {
    ink(c, [[x, y, z], [x + size * 0.4, y + 2, z], [x + size * 0.6, y + 1, z], [x + size, y + 4, z]], color);
    ink(c, [[x + size * 0.4, y + 2, z], [x + size * 0.3, y + 5, z]], color);
  }
  function tally(c, x, y, z, rows = 3) {
    for (let j = 0; j < rows; j++) {
      const h = z - j * 6;
      for (let i = 0; i < 4; i++)
        ink(c, [[x + i * 2.7, y, h], [x + i * 2.7 - 0.7, y, h - 3.4]], "#c0a482", 0.8);
      ink(c, [[x - 1, y, h - 3], [x + 9.5, y, h - 0.2]], "#987459");
    }
  }
  function chain(c, x, y, z, n, dx, dy, dz = 0) {
    c.save();
    const [u, v] = at(x, y, z), [du, dv] = at(dx, dy, dz);
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.ellipse(u + i * du, v + i * dv, 3.1, i % 2 ? 1.25 : 2.2, i % 2 ? 0.6 : -0.5, 0, Math.PI * 2);
      c.lineWidth = 2;
      c.strokeStyle = "#262723";
      c.stroke();
      c.lineWidth = 0.75;
      c.strokeStyle = "#a49d83";
      c.stroke();
    }
    c.restore();
  }
  function cot(c, cover, enclosed = false) {
    shadow(c, 1, 4, 49, 19);
    feet(c, 24, 11, 12);
    box(c, -25, -12, 25, 12, 9, 15, oak);
    box(c, -23, -10, 23, 10, 15, 20, linen);
    box(c, -24, -12, -20, 12, 4, enclosed ? 36 : 26, wood);
    box(c, 21, -12, 25, 12, 4, enclosed ? 25 : 19, wood);
    box(c, -19, -8, -9, 8, 20, 24, linen);
    if (enclosed) {
      box(c, -23, -12, 24, -10, 21, 22.8, wood);
      box(c, -24, -12, -21, -9, 12, 40, oak);
    }
    cloth(c, -7, -10, 26, 20, 20, cover);
    if (cover === pale) {
      const folds = [
        [-16, -5, 23],
        [-16, 3, 23],
        [-8, 7, 26],
        [3, 7, 25],
        [18, 5, 23],
        [20, 1, 23],
        [15, -5, 24],
        [0, -7, 28],
        [-9, -6, 27]
      ];
      const silhouette = folds.map((p) => at(...p));
      const [x, y] = at(0, 0, 24);
      poly(c, silhouette, gradient(c, x - 12, y - 10, x + 7, y + 9, "#c6bda5", "#a8a28b", "#645f51"), "#746957");
      ink(c, [[-14, -4, 24], [-8, -4, 27], [0, -4, 28], [7, -2, 26], [18, 1, 24]], "#dad0b6", 0.9);
      ink(c, [[-10, 5, 25], [-3, 3, 26], [6, 5, 25], [17, 4, 24]], "#7e7664", 0.75);
    }
  }
  function screen(c) {
    shadow(c, 0, 3, 43, 13);
    for (const x of [-22, 21]) {
      box(c, x - 1, -6, x + 3, 7, 0, 3.5, oak);
      box(c, x, -1, x + 3, 2, 2, 53, wood);
    }
    box(c, -22, -1, 24, 3, 48, 52, wood);
    const a = at(-19, 3, 48), b = at(22, 3, 48), d = at(21, 3, 8), e = at(-19, 3, 7);
    face(c, a, b, d, e, "#b6af93", "#625e4f", "#584e3f", "#e0cfaa", false);
    for (let x = -17; x < 22; x += 5) {
      ink(c, [[x, 3, 47], [x + 1.2, 3.1, 33], [x - 0.6, 3.1, 9]], "#514c3ec4", 1.5);
      ink(c, [[x + 1.2, 3, 47], [x + 2.2, 3.1, 29], [x + 0.5, 3.1, 10]], "#d7c6a48c");
    }
    ink(c, [[-18, 3.2, 9], [0, 3.2, 8], [21, 3.2, 10]], "#895f54", 1.4);
  }
  function cabinet(c, stocked) {
    shadow(c, 0, 4, 44, 18);
    feet(c, 19, 10, 12);
    box(c, -22, -11, 22, 11, 4, stocked ? 19 : 58, oak);
    if (stocked) {
      box(c, -21, -11, 21, -7, 19, 62, oak);
      box(c, -22, -11, -18, 11, 19, 62, wood);
      for (const z of [20, 35, 51]) {
        box(c, -21, -10, 21, 11, z - 2, z, wood);
        for (let i = 0; i < 5; i++)
          bottle(c, -14 + i * 7, z === 35 ? 4 : 2, z, ["#556752", "#7e573f", "#767649"][i % 3], 8 + (i * 3 + z) % 6);
      }
      box(c, -23, -12, 23, 12, 62, 65, wood);
      box(c, 18, 8, 22, 12, 19, 62, wood);
    } else {
      box(c, -24, -13, 24, 13, 56, 61, wood);
      for (const [x0, x1] of [[-20, -1], [1, 20]]) {
        box(c, x0, 11, x1, 13, 7, 55, wood);
        box(c, x0 + 2, 13, x1 - 2, 13.7, 13, 49, oak);
        for (const z of [16, 45])
          box(c, x0 + 1, 13, x0 + 7, 14.4, z, z + 2.5, iron);
      }
      for (const z of [21, 29, 37]) ink(c, [[-2, 14, z], [2, 14, z - 2]], "#2b231e", 1.2);
      const [u, v] = at(0, 15, 31);
      oval(c, u, v + 1, 11, 10, "#241c19");
      poly(c, [
        [u - 10, v - 6],
        [u - 3, v - 13],
        [u + 7, v - 11],
        [u + 9, v - 1],
        [u + 12, v + 6],
        [u + 2, v + 11],
        [u - 10, v + 6]
      ], gradient(c, u - 9, v - 12, u + 9, v + 8, "#b6a48c", "#685847"), "#50443c");
      line(c, [[u - 7, v + 2], [u - 4, v - 5], [u + 3, v - 8], [u + 6, v + 1], [u + 10, v + 6]], "#c4ae8c", 0.9);
      oval(c, u + 0.5, v + 7, 5.8, 2.5, "#a08a58");
      oval(c, u + 1, v + 7.7, 3.7, 1, "#453a2b");
    }
  }
  function pipe(c, points, width) {
    ink(c, points, "#202621", width + 2.5);
    ink(c, points, "#56594c", width);
    ink(c, points.map(([x, y, z]) => [x - 1, y - 0.6, z + 1.4]), "#8c8d70", width * 0.24);
  }
  function valve(c, step, done) {
    shadow(c, 0, 4, 42, 17);
    box(c, -14, -11, 15, 11, 0, 5, stone);
    pipe(c, [[-19, 0, 2], [-19, 0, 15], [-14, 0, 20], [10, 0, 20], [17, 0, 12], [17, 0, 2]], 9);
    for (const x of [-14, 11]) box(c, x - 2, -6, x + 2, 6, 13, 26, iron);
    box(c, -6, -7, 7, 6, 15, 28, brass);
    box(c, -3, -3, 3, 3, 26, 34, iron);
    const [u, v] = at(0, 0, 36);
    c.save();
    c.translate(u, v);
    c.rotate(step === 2 ? 0.23 : -0.22);
    c.beginPath();
    c.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
    c.lineWidth = 5;
    c.strokeStyle = "#292a22";
    c.stroke();
    c.lineWidth = 2.7;
    c.strokeStyle = gradient(c, -14, -7, 13, 7, done ? "#a1a982" : "#c08e5b", "#51432f");
    c.stroke();
    for (const a of [0, Math.PI / 3, Math.PI * 2 / 3])
      line(c, [[Math.cos(a) * -12, Math.sin(a) * -7], [Math.cos(a) * 12, Math.sin(a) * 7]], "#937654", 1.4);
    rivet(c, 0, 0);
    c.restore();
  }
  function rail(c) {
    for (const x of [-10.5, 5.5]) box(c, x, -12, x + 5, 12, 0, 2.2, oak);
    for (const y of [-8, 7]) {
      box(c, -16.1, y, 16.1, y + 1.8, 2, 3.8, iron);
      ink(c, [[-16.2, y + 0.3, 3.9], [16.2, y + 0.3, 3.9]], "#a39c80", 0.85);
      for (const x of [-8, 8]) rivet(c, ...at(x, y, 3.7));
    }
  }
  function wheel(c, x, y, z, size, woodWheel) {
    const [u, v] = at(x, y, z);
    c.save();
    c.translate(u, v);
    c.rotate(-0.2);
    const w = size * 0.77;
    oval(c, 0.6, 1, w + 1.6, size + 1.4, "#211f1a");
    oval(c, 0, 0, w, size, gradient(c, -w, -size, w, size, "#8e8976", "#3b3c33"));
    oval(c, 0, 0, w - 1.8, size - 1.8, "#2b251e");
    for (let i = 0; i < 6; i++) {
      const t = i * Math.PI / 3;
      line(c, [[0, 0], [Math.cos(t) * (w - 1), Math.sin(t) * (size - 1)]], woodWheel ? "#9a7951" : "#686957", 1.7);
    }
    oval(c, 0, 0, w * 0.37, size * 0.29, "#82755c");
    rivet(c, 0, 0);
    c.restore();
  }
  function ore(c, x, y, z, size, n) {
    const [u, v] = at(x, y, z);
    const points = [
      [u - size, v],
      [u - size * 0.7, v - size * 0.56],
      [u + size * 0.1, v - size * 0.78],
      [u + size * 0.76, v - size * 0.43],
      [u + size, v],
      [u + size * 0.29, v + size * 0.3],
      [u - size * 0.4, v + size * 0.26]
    ];
    poly(c, points, gradient(c, u - size, v - size, u + size, v, "#918c74", "#3f4139"), "#33352c");
    poly(c, [points[2], points[3], points[4], points[5], [u, v - size * 0.2]], n % 2 ? "#4c4a3e" : "#62604f");
    line(c, [points[1], points[2], [u + size * 0.2, v - 1]], n % 3 ? "#a19c83" : "#b0a378", 0.65);
  }
  function mineCart(c, loaded) {
    shadow(c, 1, 4, 46, 17);
    c.save();
    c.translate(-15, -7.5);
    rail(c);
    c.translate(30, 15);
    rail(c);
    c.restore();
    for (const x of [-15, 15]) {
      wheel(c, x, -8, 7, 7, false);
      box(c, x - 2, -10, x + 2, 10, 5, 9, iron);
    }
    box(c, -20, -9, 20, 9, 10, 15, oak);
    const lip = [at(-24, -12, 33), at(24, -12, 33), at(24, 12, 33), at(-24, 12, 33)];
    const front = [lip[3], lip[2], at(17, 8, 14), at(-17, 8, 14)];
    face(c, lip[2], lip[1], at(17, -8, 14), front[2], "#56594e", "#292e27", "#252922", "#938e75", false);
    poly(c, lip, gradient(c, ...lip[0], ...lip[2], "#41413a", "#252821"), "#504b3a");
    if (loaded) {
      for (let i = 0; i < 13; i++)
        ore(c, -17 + i % 6 * 6.8, -8 + Math.floor(i / 6) * 6, 28 + i % 4, 4 + i * 3 % 4, i);
    } else {
      poly(c, [lip[0], lip[1], at(17, -3, 21), at(-18, -3, 21)], "#645649", "#4b4638");
      ore(c, 4, -5, 24, 4, 2);
      ore(c, -6, -4, 25, 4, 1);
    }
    face(c, ...front, "#87816b", "#41463c", "#30352b", "#b0a78b", false);
    ink(c, [[-24, 12, 33], [24, 12, 33], [24, -12, 33]], "#a39b80", 1.7);
    for (const x of [-17, -9, 9, 17]) rivet(c, ...at(x, 12, 29));
    for (const x of [-15, 15]) wheel(c, x, 10, 7, 7, false);
  }
  function pitProp(c, lamp) {
    shadow(c, 0, 4, 44, 17);
    box(c, -11, -9, 11, 9, 0, 5, stone);
    box(c, -6, -5, 6, 5, 5, 66, wood);
    box(c, -28, -6, 24, 6, 64, 73, oak);
    box(c, -9, -6, 8, 6, 56, 61, iron);
    const brace = [at(-24, 5, 10), at(-18, 5, 9), at(3, 5, 56), at(-4, 5, 55)];
    face(c, ...brace, "#957450", "#4f3927", "#403223", "#bd9662", true);
    for (const z of [11, 55, 59, 68]) rivet(c, ...at(z === 11 ? -20 : 2, 6, z));
    ink(c, [[0, 5.2, 55], [2, 5.2, 42], [-1, 5.2, 35], [0, 5.2, 31]], "#3a2a21", 1.35);
    if (lamp) {
      ink(c, [[6, 5, 49], [13, 5, 48], [13, 5, 42]], "#b6a47b", 1.5);
      lantern(c, ...at(13, 5, 34), 0.9);
    } else {
      for (let i = 0; i < 4; i++) ore(c, -19 + i * 10, i % 2 * 5, 74, 6 + i % 3, i);
    }
  }
  function grate(c, shaft = false) {
    shadow(c, 0, 3, 45, 18);
    if (shaft) {
      box(c, -24, -18, 24, 18, 0, 7, stone);
      const points = [at(-18, -13, 7.3), at(18, -13, 7.3), at(18, 13, 7.3), at(-18, 13, 7.3)];
      poly(c, points, "#1a1e19", "#453e34");
      for (let x = -17; x <= 17; x += 6) box(c, x, -13, x + 2, 13, 7, 8, iron);
      box(c, -23, -18, -18, 18, 8, 29, oak);
      box(c, -23, 14, 22, 18, 23, 29, wood);
      return;
    }
    box(c, -18, -10, 18, 10, 0, 5, stone);
    box(c, -15, -7, 15, 6, 4, 36, stone);
    box(c, -19, -10, 19, 9, 35, 40, iron);
    const hole = [at(-12, 7, 30), at(12, 7, 30), at(12, 7, 9), at(-12, 7, 9)];
    poly(c, hole, "#181e1a", "#3c3b30");
    for (let x = -10; x < 12; x += 5) box(c, x, 7, x + 2, 8, 9, 30, iron);
    const [u, v] = at(11, 10, 20);
    line(c, [[u, v + 3], [u + 6, v - 9], [u + 9, v - 10]], "#b89c72", 3);
    rivet(c, u + 8, v - 10);
  }
  function timberRoof(c, w, d, z) {
    const a = at(-w, -d, z), b = at(0, -d, z + 15), p = at(0, d, z + 15), q = at(-w, d, z);
    const a2 = at(w, -d, z - 7), q2 = at(w, d, z - 7);
    face(c, b, p, q, a, "#8b7660", "#4a4838", "#39362c", "#ad946b", true);
    face(c, b, p, q2, a2, "#5b5744", "#343629", "#323227", "#867956", true);
    for (let u = -w + 4; u < w; u += 5) {
      const h = z + 15 - Math.abs(u / w) * (u < 0 ? 15 : 22);
      ink(c, [[u, -d, h], [u, d, h]], "#312f24b0", 0.8);
      ink(c, [[u + 0.7, -d, h], [u + 0.7, d, h]], "#b29b6a69", 0.65);
    }
    ink(c, [[-w, d, z], [0, d, z + 15], [w, d, z - 7]], "#a28660", 1.8);
  }
  function planting(c, w, d, marked, hedge = false) {
    shadow(c, 2, 5, w + d + 6, (w + d) * 0.53);
    box(c, -w, -d, w, d, 0, hedge ? 8 : 4, hedge ? earth : stone);
    box(c, -w + 2, -d + 2, w - 2, d - 2, 4, 5.2, earth);
    for (const y of [-d + 1, d - 1])
      for (let x = -w + 5; x < w - 2; x += 7) cracks(c, x, y, 4.2, 2, "#524b3b");
    const random = rng(991);
    for (let i = 0; i < (hedge ? 68 : 31); i++) {
      const x = (random() * 2 - 1) * (w - 3), y = (random() * 2 - 1) * (d - 2);
      const [u, v] = at(x, y, 5);
      const h = (hedge ? 13 : 4) + random() * (hedge ? 20 : 9);
      const lean = -3 + random() * 7;
      line(c, [[u, v], [u + lean * 0.37, v - h * 0.65], [u + lean, v - h]], "#555940", hedge ? 1.6 : 1);
      const colors = ["#7a8060", "#525f47", "#6b7451", "#99916a", "#414e38"];
      oval(c, u + lean - 1, v - h * 0.62, hedge ? 5 : 2, hedge ? 3 : 1.3, colors[i % 5]);
      oval(c, u + lean + 1, v - h * 0.86, hedge ? 4 : 2, hedge ? 2.6 : 1.2, colors[(i + 2) % 5]);
      if (i % (hedge ? 11 : 4) === 0) {
        oval(c, u + lean, v - h, 2.4, 1.8, i % 3 ? "#afaaa0" : "#a06865");
        oval(c, u + lean - 0.6, v - h - 0.2, 1.1, 0.6, "#d7c6a5");
      }
    }
    if (marked) {
      box(c, -11, -7, -8, 8, 4, 25, stone);
      box(c, -10, -5, -8, 5, 19, 28, stone);
      for (const z of [14, 17, 20]) ink(c, [[-8, -4, z], [-8, 5, z]], "#b0a58a");
    }
    if (hedge)
      for (const [x, y, z] of [[-13, 6, 22], [2, -2, 30], [19, 7, 22]]) {
        const [u, v] = at(x, y, z);
        poly(c, [[u, v], [u + 5, v + 1], [u + 3, v + 11], [u, v + 8], [u - 3, v + 11]], "#b0a383", "#544d3d");
      }
  }
  function woodenCart(c, waiting) {
    shadow(c, 0, 6, 56, 23);
    for (const y of [-13, 13]) box(c, -37, y, 26, y + 3, 3, 9, oak);
    wheel(c, 0, -17, 12, 13, true);
    box(c, -23, -15, 24, 15, 9, 13, wood);
    for (const y of [-15, 14]) {
      for (const x of [-24, -2, 23]) box(c, x - 1, y, x + 2, y + 3, 9, 28, oak);
      box(c, -24, y, 25, y + 2, 19, 23, wood);
    }
    if (waiting) {
      for (const [x, y, z] of [[-12, -6, 13], [1, -3, 16], [11, -3, 13]])
        box(c, x - 5, y - 4, x + 6, y + 6, z, z + 6, linen);
      cloth(c, -15, -4, 33, 17, 21, plum);
    } else {
      cloth(c, -17, -6, 26, 22, 14, linen);
      ink(c, [[-21, 17, 22], [-19, 18, 18], [-10, 18, 20]], "#d1a378", 1.1);
    }
    box(c, -24, 14, 25, 16, 20, 23, wood);
    wheel(c, 0, 17, 12, 13, true);
  }
  function prieDieu(c) {
    shadow(c, 0, 4, 37, 16);
    box(c, -18, -13, 18, -7, 0, 39, oak);
    box(c, -19, -13, 19, -4, 32, 38, wood);
    box(c, -18, -9, 18, 15, 0, 5, oak);
    cloth(c, -15, 1, 30, 12, 5, plum);
    line(c, [
      at(-10, -7, 12),
      at(-10, -7, 23),
      at(-7, -7, 26),
      at(0, -7, 31),
      at(7, -7, 26),
      at(10, -7, 23),
      at(10, -7, 12)
    ], "#9c8260", 1);
    book(c, -14, -12, 20, 8, 38, plum, false);
    candle(c, 13, -9, 38, 8);
  }
  function hearth(c, lit) {
    shadow(c, 0, 3, 58, 24);
    box(c, -30, -15, 30, 16, 0, 4, stone);
    box(c, -27, -13, 27, -6, 4, 51, stone);
    for (const x of [-26, 15]) {
      box(c, x, -12, x + 11, 10, 4, 44, stone);
      for (const z of [13, 23, 33])
        ink(c, [[x, 10.1, z], [x + 11, 10.1, z - 0.3]], "#403e34", 1.25);
    }
    box(c, -29, -14, 29, 13, 39, 45, stone);
    const [u, v] = at(0, 7, 7);
    oval(c, u, v, 14, 5, "#272522");
    for (let i = 0; i < 9; i++) {
      const x = u - 11 + i * 2.5, y = v - 2 + i % 4;
      oval(c, x, y, 2.4, 1.35, lit && i % 3 ? "#95572e" : "#57554a");
    }
    if (lit) {
      glow(c, u, v - 4, 27, 21);
      for (const [dx, h] of [[-7, 8], [1, 13], [7, 7]]) flame(c, u + dx, v, h);
      box(c, -19, -8, 20, 8, 45, 48, iron);
      bowl(c, -8, 1, 49, 8, true);
      bowl(c, 9, 0, 49, 7, true);
    } else {
      for (let x = -14; x < 16; x += 7) cracks(c, x, 10, 45.3, 5, "#49473b");
      ink(c, [[-13, -5.7, 34], [0, -5.7, 38], [12, -5.7, 34]], "#312e28", 2);
    }
  }
  function barrier(c, grille) {
    shadow(c, 0, 5, 64, 22);
    box(c, -35, -7, 35, 12, 0, 5, stone);
    for (const x of [-34, 24]) {
      box(c, x, -8, x + 10, 7, 5, 68, stone);
      box(c, x - 1, -9, x + 11, 8, 65, 70, stone);
      for (const z of [16, 28, 40, 54])
        ink(c, [[x, 7.1, z], [x + 10, 7.1, z - 0.4]], "#3a413a", 1.1);
    }
    box(c, -24, -4, 24, 5, 4, 64, oak);
    for (let x = -20; x < 24; x += 7)
      ink(c, [[x, 5.2, 5], [x - 0.4, 5.2, 64]], "#2e281f", 1.35);
    for (const z of [18, 51]) box(c, -24, 5, 24, 8, z, z + 4, iron);
    if (grille) {
      box(c, -14, 8, 15, 11, 33, 54, iron);
      box(c, -12, 11, 13, 12, 35, 51, ["#252a25", "#141b17", "#262a24", "#242620", "#1b201a", "#515548"]);
      for (let x = -10; x < 13; x += 5) box(c, x, 12, x + 1.6, 13, 35, 52, iron);
    }
    chain(c, -24, 9, 38, 10, 5.1, 0, -0.5);
    chain(c, -24, 9, 30, 10, 5.1, 0, 1.1);
    box(c, -4, 9, 6, 13, 24, 36, brass);
    oval(c, ...at(1, 13.3, 30), 1.5, 2.3, "#272520");
  }
  function wardCircle(c, done) {
    shadow(c, 0, 3, 50, 26);
    const color = done ? "#bfc6a2" : "#cbb68b";
    oval(c, 0, 0, 39, 19.5, gradient(c, -31, -15, 29, 13, "#696456", "#3e3a32", "#565044"));
    c.save();
    c.scale(1, 0.5);
    for (const [radius, width, tint] of [
      [38, 4.5, "#464238"],
      [34, 3.8, "#312d26"],
      [34, 1.65, color],
      [27, 0.8, "#9d8b73"]
    ]) {
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.lineWidth = width;
      c.strokeStyle = tint;
      c.stroke();
    }
    const random = rng(991);
    for (let i = 0; i < 69; i++) {
      const t = random() * Math.PI * 2, r = 10 + random() * 27;
      oval(
        c,
        r * Math.cos(t),
        r * Math.sin(t),
        0.4 + random(),
        0.5 + random() * 1.3,
        i % 3 ? "#aa9e816b" : "#252722a8"
      );
    }
    for (let i = 0; i < 8; i++) {
      const t = i * Math.PI / 4;
      c.save();
      c.rotate(t);
      poly(c, [[23, 0], [17, 7], [10, 0], [17, -7]], "#524d40", color);
      line(c, [[9, 0], [0, 0]], color, 0.9);
      line(c, [[27, -2], [33, 3]], color, 1.5);
      c.restore();
    }
    c.restore();
    for (const [x, y, h] of [[-21, -21, 12], [20, -20, 7], [-19, 17, 9], [19, 20, 13]]) {
      const [u2, v2] = at(x, y, 0);
      oval(c, u2, v2, 7, 3.7, "#c2aa7e");
      oval(c, u2 - 3, v2 + 2, 3, 1.2, "#877657");
      candle(c, x, y, 1.5, h);
    }
    const [u, v] = at(0, 0);
    oval(c, u, v, 7, 3, "#332c23");
    bowl(c, 0, 0, 2, 6, true);
  }
  function bedsideRite(c, release) {
    table(c, release ? 27 : 19, 11, 20, release ? stone : wood);
    cloth(c, -15, -6, 22, 16, 20, release ? plum : linen);
    bowl(c, release ? -14 : -4, 3, 23, release ? 10 : 8, true);
    candle(c, release ? 19 : 12, -5, 21, 9);
    if (release) {
      candle(c, -21, -6, 21, 14);
      const [u, v] = at(8, 0, 22);
      oval(c, u, v, 6.5, 2, "#3a3023");
      poly(c, [
        [u - 6, v - 0.5],
        [u - 3, v - 6],
        [u - 2, v - 11],
        [u + 2, v - 11],
        [u + 3, v - 6],
        [u + 6, v - 0.5]
      ], gradient(c, u - 6, v - 8, u + 6, v, "#d4bd7d", "#6d5336"), "#574730");
      oval(c, u, v - 11, 1.8, 2.4, "#a08a5b");
      oval(c, u, v + 1, 1.7, 1.2, "#c49f63");
    }
  }
  function ashBucket(c, x = 0, y = 0) {
    const [u, v] = at(x, y);
    shadow(c, u, v, 16, 6);
    poly(
      c,
      [[u - 10, v - 13], [u + 10, v - 13], [u + 7, v], [u - 6, v + 2]],
      gradient(c, u - 10, v - 13, u + 10, v, "#938775", "#413b32"),
      "#42392d"
    );
    oval(c, u, v - 13, 9.8, 3.5, "#7b7261");
    oval(c, u, v - 13, 7.8, 2.3, "#3c3b35");
    for (let i = 0; i < 7; i++) oval(c, u - 6 + i * 1.8, v - 13 + i % 3 * 0.5, 1.1, 0.7, "#948974");
    c.beginPath();
    c.moveTo(u - 9, v - 13);
    c.quadraticCurveTo(u - 2, v - 31, u + 8, v - 13);
    c.lineWidth = 1.1;
    c.strokeStyle = "#aaa194";
    c.stroke();
  }
  function scales(c) {
    table(c, 24, 13, 28);
    book(c, -19, 3, 15, 8, 28, oak, false);
    const [u, v] = at(9, -1, 28);
    oval(c, u, v, 8, 3, "#7c663e");
    line(c, [[u, v], [u, v - 27]], "#b6a170", 2);
    line(c, [[u - 15, v - 22], [u, v - 25], [u + 14, v - 20]], "#bfac78", 1.6);
    for (const [x, y] of [[u - 15, v - 12], [u + 14, v - 9]]) {
      line(c, [[x - 5, y], [x, y - 10], [x + 5, y]], "#a39a77");
      oval(c, x, y + 0.7, 6, 2.5, "#665137");
      oval(c, x, y, 6, 1.7, "#bda56b");
    }
  }
  function carpentry(c, lock) {
    table(c, 30, 12, 31, oak);
    box(c, -21, -3, 11, 5, 31, 35, wood);
    box(c, -16, -10, -5, -4, 31, 36, wood);
    const [u, v] = at(lock ? 12 : 7, 5, 33);
    if (lock) {
      poly(c, [
        [u - 9, v - 5],
        [u + 7, v - 12],
        [u + 12, v - 5],
        [u + 7, v + 4],
        [u - 9, v + 4]
      ], gradient(c, u - 8, v - 6, u + 10, v + 2, "#959283", "#4b4a40"), "#3e3b32");
      oval(c, u + 1, v - 2, 1.6, 2.6, "#2c2921");
      rivet(c, u - 6, v + 1);
      rivet(c, u + 8, v - 6);
      line(c, [[u + 7, v + 3], [u + 12, v - 4], [u + 12, v - 9]], "#ad9f80", 1.1);
    } else {
      poly(c, [[u - 10, v], [u + 12, v - 9], [u + 15, v - 5], [u - 8, v + 3]], "#8b897a", "#3e423a");
      oval(c, u - 11, v + 1, 4, 2.8, "#9b744b");
      for (let i = 0; i < 8; i++) line(c, [[u - 19 + i * 3, v + i % 3], [u - 21 + i * 3, v + 3 + i % 3]], "#c2a376", 0.65);
    }
    box(c, 23, 7, 30, 15, 22, 34, oak);
    box(c, 25, 13, 28, 17, 21, 32, iron);
  }
  function devotionalPanel(c, crutches) {
    shadow(c, 0, 0, 47, 8);
    box(c, -37, -2, 37, 2, 20, 25, oak);
    box(c, -36, -2, 36, 2, 56, 61, oak);
    for (const x of [-35, 33]) box(c, x, -2, x + 3, 2, 20, 61, wood);
    for (let i = 0; i < 5; i++) {
      const x = -26 + i * 13, z = 49 - i * 3 % 4 * 2;
      if (crutches) {
        ink(c, [[x, 4, 11], [x + 3, 3, 25], [x + 1, 3, 45], [x - 3, 3, 56]], "#4e3a2a", 3.6);
        ink(c, [[x - 0.8, 4, 12], [x + 2, 3, 25], [x, 3, 44]], "#b2976c", 1.2);
        box(c, x - 7, 2, x + 4, 6, 52, 56, wood);
        box(c, x - 3, 2, x + 4, 6, 35, 38, oak);
        continue;
      }
      const [u, v] = at(x, 3, z);
      ink(c, [[x + 1, 3, 57], [x + 1, 3, z + 1]], "#b9a17c", 0.7);
      if (i % 2) {
        box(c, x - 4, 3, x + 5, 5, z - 14, z, brass);
        for (const d of [4, 7, 10]) ink(c, [[x - 3, 5, z - d], [x + 3, 5, z - d]], "#d5c899", 0.7);
      } else {
        poly(
          c,
          [
            [u, v + 12],
            [u - 6, v + 5],
            [u - 5, v],
            [u - 2, v - 1],
            [u + 1, v + 3],
            [u + 5, v],
            [u + 7, v + 3],
            [u + 5, v + 8]
          ],
          gradient(c, u - 5, v, u + 6, v + 10, "#cdb179", "#786344"),
          "#584a33"
        );
      }
    }
  }
  function votives(c, single = false) {
    if (single) {
      shadow(c, 0, 4, 21, 9);
      box(c, -10, -10, 10, 10, 0, 4, stone);
      box(c, -8, -8, 8, 8, 4, 15, stone);
      candle(c, 0, 0, 15, 13);
    } else {
      table(c, 26, 10, 22, oak);
      for (const [x, y, h] of [[-18, -2, 12], [-9, 2, 6], [1, -3, 16], [9, 4, 9], [18, -2, 11]])
        candle(c, x, y, 22, h);
    }
  }
  function monument(c, marker) {
    shadow(c, 1, 4, 39, 17);
    box(c, -18, -14, 18, 14, 0, 5, stone);
    box(c, -13, -10, 13, 10, 4, marker ? 45 : 23, stone);
    const z = marker ? 43 : 24;
    box(c, -15, -12, 15, 12, z - 2, z + 4, stone);
    if (marker) {
      box(c, -10, -9, 10, 8, z + 3, z + 10, stone);
      ink(c, [[-7, 10.1, 28], [5, 10.1, 28], [2, 10.1, 33]], "#c3b89a", 1.4);
      ink(c, [[5, 10.1, 28], [2, 10.1, 24]], "#c3b89a", 1.4);
      for (let i = 0; i < 5; i++) oval(c, ...at(-11 + i * 3, 10.4, 13 + i % 3 * 2), 2.5, 1.2, "#767756");
    } else {
      bowl(c, 0, 0, z + 4, 11, true);
      ore(c, 2, 0, z + 10, 4, 0);
      const [x, y] = at(2, 0, z + 13);
      line(c, [[x, y + 4], [x - 1, y - 3], [x + 1, y - 9]], "#a4a574", 1.2);
      oval(c, x - 3, y - 5, 3.3, 1.35, "#7e875c");
      oval(c, x + 3, y - 8, 2.8, 1.2, "#a1a074");
      candle(c, -11, 6, z + 4, 6);
      candle(c, 11, -6, z + 4, 7);
    }
  }
  function leanTo(c, wedding) {
    shadow(c, 0, 6, wedding ? 91 : 61, wedding ? 35 : 23);
    const w = wedding ? 41 : 31, d = wedding ? 25 : 19, h = wedding ? 80 : 54;
    for (const x of [-w + 5, w - 5])
      for (const y of [-d + 4, d - 4]) {
        box(c, x - 4, y - 4, x + 4, y + 4, 0, 5, stone);
        box(c, x - 2.5, y - 2.5, x + 2.5, y + 2.5, 4, h, wood);
      }
    if (wedding) {
      for (const x of [-w + 3, w - 4]) box(c, x, -d - 4, x + 4, d + 6, h - 4, h + 1, wood);
      for (let y = -d; y <= d; y += 9) box(c, -w - 5, y, w + 5, y + 3, h + 1, h + 4, oak);
      for (const x of [-w + 5, w - 5]) {
        const [u, v] = at(x, d - 4);
        for (let i = 0; i < 16; i++) {
          const y = v - 6 - i * 4.8, dx = Math.sin(i * 1.4) * 3;
          line(c, [[u + dx, y], [u + Math.sin((i + 1) * 1.4) * 3, y - 5]], "#757853", 1.45);
          oval(c, u + dx + 2, y + 1, 3.4, 1.7, i % 2 ? "#7e8964" : "#505b43");
          if (i % 3 === 0) oval(c, u + dx - 3, y, 2.6, 2, "#b19087");
        }
      }
      const [x0, y0] = at(-w + 7, d - 3, h), [x1, y1] = at(w - 7, d - 3, h);
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 23, x1, y1);
      c.strokeStyle = "#aa9677";
      c.lineWidth = 1.4;
      c.stroke();
      for (let i = 1; i < 7; i++) {
        const t = i / 7, x = x0 + t * (x1 - x0), y = y0 + t * (y1 - y0) + 46 * t * (1 - t);
        poly(
          c,
          [[x - 2, y], [x + 4, y + 1], [x + 2, y + 10], [x, y + 7], [x - 3, y + 9]],
          i % 2 ? "#ad9380" : "#8b625e",
          "#66564b"
        );
      }
    } else {
      for (const z of [8, 17, 26, 35, 44])
        box(c, -w + 4, -d + 4, w - 3, -d + 7, z, z + 8.6, oak);
      box(c, -23, -12, 21, 2, 7, 12, wood);
      for (const x of [-21, 16]) box(c, x, -11, x + 4, 0, 0, 7, oak);
      lantern(c, ...at(w - 6, d - 3, 31), 0.85);
      timberRoof(c, w + 3, d + 4, h);
    }
  }
  function ditch(c, bridge) {
    const points = [at(-48, -16), at(-48, 16), at(48, 16), at(48, -16)];
    poly(c, points, gradient(c, ...points[0], ...points[2], "#5c5140", "#242b25", "#4a4834"), "#635b44");
    const water = [at(-47, -8), at(-47, 8), at(47, 8), at(47, -8)];
    poly(c, water, gradient(c, ...water[0], ...water[2], "#34463e", "#1d302d", "#485547"), "#2b332d");
    for (let i = 0; i < 16; i++) {
      const x = -44 + i * 5.7, y = i % 5 * 2.9 - 6;
      ink(c, [[x, y, 0.2], [x + 3 + i % 5, y, 0.2]], i % 3 ? "#76817280" : "#97927a98");
      ore(c, x, i % 2 ? -13 : 13, 1, 3 + i % 3, i);
    }
    if (bridge) {
      for (let x = -16; x < 16; x += 5) box(c, x, -18, x + 4.3, 18, 0.5, 2.6, wood);
      for (const x of [-17, 17]) {
        box(c, x - 2, -18, x + 2, 18, 2, 5, oak);
        for (const y of [-14, 14]) rivet(c, ...at(x, y, 5));
      }
    }
  }
  const painters = {
    familyTable(c) {
      table(c, 27, 16, 29);
      cloth(c, -7, -15, 13, 30, 29, plum);
      for (const [x, y] of [[-17, -8], [-15, 8], [17, -8], [16, 8]]) bowl(c, x, y, 30, 6);
      bowl(c, 0, 0, 32, 8);
      ore(c, -1, 0, 36, 5, 1);
    },
    register(c) {
      table(c, 23, 14, 33, oak);
      box(c, -21, 12, 21, 14, 21, 29, wood);
      book(c, -17, -8, 24, 15, 33, plum);
      book(c, 8, -8, 10, 8, 33, green, false);
      bottle(c, 15, 5, 33, "#383d37", 7);
    },
    debtLedger(c) {
      table(c, 16, 11, 22, oak);
      book(c, -12, -9, 23, 16, 22, oak);
      chain(c, -7, 9, 23, 6, 3.8, 0, 0);
    },
    miracleAccount(c) {
      shadow(c, 0, 2, 27, 12);
      box(c, -8, -6, 8, 6, 0, 27, stone);
      box(c, -17, -10, 17, 10, 26, 30, oak);
      book(c, -13, -8, 23, 15, 30, plum);
      oval(c, ...at(7, 5, 35), 2.8, 1.4, "#a86952");
    },
    dispensary: (c) => cabinet(c, true),
    bedsideRite: (c) => bedsideRite(c, false),
    releaseRite: (c) => bedsideRite(c, true),
    feverValve: (c, state) => valve(c, state.includes("drain") ? 2 : 1, state.includes("done")),
    pitProp: (c) => pitProp(c, false),
    lampProp: (c) => pitProp(c, true),
    oreCart: (c) => mineCart(c, false),
    loadedCart: (c) => mineCart(c, true),
    vent: (c) => grate(c),
    shaft: (c) => grate(c, true),
    rails: rail,
    scalesDesk: scales,
    hoist(c) {
      shadow(c, 0, 5, 62, 24);
      box(c, -26, -15, 26, 15, 0, 5, stone);
      for (const x of [-24, 21]) {
        box(c, x - 3, -6, x + 3, 5, 4, 69, wood);
        box(c, x - 4, -7, x + 4, 6, 51, 56, iron);
      }
      box(c, -30, -8, 30, 7, 65, 73, oak);
      wheel(c, 4, 6, 53, 12, true);
      chain(c, 4, 8, 50, 8, 0, 0, -4.1);
      box(c, -8, 5, 15, 18, 12, 16, oak);
      box(c, -7, 6, 14, 17, 15, 20, iron);
    },
    freedTally(c) {
      shadow(c, 0, 4, 41, 15);
      for (const x2 of [-17, 15]) box(c, x2, -4, x2 + 4, 1, 0, 48, oak);
      for (const z of [18, 27, 36]) box(c, -24, -2, 24, 2, z, z + 8.5, wood);
      tally(c, -19, 2, 42, 4);
      tally(c, -2, 2, 40, 4);
      tally(c, 12, 2, 42, 4);
      chain(c, -22, 8, 3, 6, 3.1, 1);
      chain(c, 11, 9, 2, 4, 3.5, -0.5);
      const [x, y] = at(0, 10, 4);
      line(c, [[x - 3, y + 3], [x, y], [x + 3, y - 3]], "#b6a58a", 1.5);
    },
    leanTo: (c) => leanTo(c, false),
    milestone: (c) => monument(c, true),
    ditch: (c) => ditch(c, false),
    ditchCrossing: (c) => ditch(c, true),
    shrineOfferings(c) {
      shadow(c, 0, 3, 38, 13);
      box(c, -24, -11, 24, 11, 0, 3, stone);
      bowl(c, -9, 0, 3, 9, true);
      for (const [x, y, h] of [[-18, -6, 7], [5, -3, 12], [15, 3, 8]]) candle(c, x, y, 3, h);
    },
    pilgrimBaggage(c) {
      shadow(c, 0, 4, 30, 12);
      cloth(c, -14, -8, 23, 14, 7, plum);
      ashBucket(c, 12, -4);
      line(c, [at(-17, 5), at(16, 4, 34)], "#43362a", 3.3);
      line(c, [at(-17, 5, 1), at(16, 4, 35)], "#a88e6b", 1.4);
    },
    memoryBed: (c) => planting(c, 26, 13, true),
    flowerBorder: (c) => planting(c, 28, 8, false),
    wordHedge: (c) => planting(c, 34, 13, false, true),
    arbour: (c) => leanTo(c, true),
    lullabyCradle(c) {
      shadow(c, 0, 5, 37, 15);
      for (const y of [-8, 8]) {
        ink(c, [[-19, y, 7], [-12, y, 3], [9, y, 3], [18, y, 8]], "#5b4330", 4);
        ink(c, [[-19, y, 8], [-12, y, 4], [9, y, 4], [18, y, 9]], "#a78a63", 1);
      }
      box(c, -17, -9, 16, 9, 7, 11, wood);
      box(c, -16, -9, -11, 9, 9, 24, wood);
      cloth(c, -8, -7, 21, 14, 12, pale);
      box(c, -14, 8, 15, 11, 12, 16, oak);
      for (let x = -12; x < 15; x += 3)
        ink(c, [[x, 11, 13], [x, 11, 6]], "#ad9672", 0.9);
    },
    rootKnot(c) {
      shadow(c, 0, 5, 59, 24);
      box(c, -16, -12, 16, 11, 0, 12, earth);
      const roots = [
        [[-42, 12], [-23, 20], [-19, -31], [4, -31], [28, -29], [8, 16], [40, 12]],
        [[39, 3], [22, 4], [17, -33], [-1, -22], [-19, -8], [4, 14], [-36, 19]],
        [[-31, -3], [-16, 15], [12, -15], [5, -36], [-2, -46], [-13, -19], [7, 1]],
        [[36, 19], [7, 23], [-1, -6], [-12, -10], [-46, -16], [-8, -35], [15, -28]]
      ];
      c.save();
      c.lineCap = "round";
      roots.forEach(([a, b, d, e, f, g, h], i) => {
        c.beginPath();
        c.moveTo(...a);
        c.bezierCurveTo(...b, ...d, ...e);
        c.bezierCurveTo(...f, ...g, ...h);
        c.lineWidth = 12 - i * 1.4;
        c.strokeStyle = "#363228";
        c.stroke();
        c.lineWidth -= 3;
        c.strokeStyle = gradient(c, -20, -35, 18, 16, "#a08a60", "#665641", "#4b4133");
        c.stroke();
        c.lineWidth = 0.85;
        c.strokeStyle = i % 2 ? "#ccb18077" : "#3a3428bd";
        c.stroke();
        for (const p of [e, h])
          line(c, [[p[0] - 4, p[1]], [p[0] - 10, p[1] + 4]], "#8b7954", 1.3);
      });
      c.restore();
      for (const [x, y] of [[-10, -15], [15, 5], [-27, 11], [17, -25], [5, -18], [32, 12]]) {
        line(c, [[x - 3, y + 2], [x, y], [x + 2, y - 5]], "#555744", 1.1);
        oval(c, x + 3, y - 3, 4, 1.8, gradient(c, x, y - 5, x + 5, y, "#999769", "#575e45"));
      }
    },
    seedAltar: (c) => monument(c, false),
    hearingBench(c) {
      shadow(c, 0, 5, 54, 22);
      feet(c, 32, 10, 21);
      box(c, -34, -12, 34, 12, 17, 23, wood);
      box(c, -34, -13, 34, -8, 22, 40, oak);
      box(c, -35, -14, 35, -7, 38, 43, wood);
      cloth(c, -17, -4, 28, 13, 23, plum);
      book(c, -15, -3, 24, 12, 25, green);
      candle(c, 25, 6, 23, 10);
    },
    mapTable(c) {
      table(c, 29, 17, 30, oak);
      const a = at(-22, -13, 31), b = at(24, -12, 31), d = at(21, 14, 31), e = at(-23, 13, 31);
      face(c, a, b, d, e, "#c5b790", "#938260", "#655440", "#e3d3a6", false);
      ink(c, [
        [-20, -5, 32],
        [-13, -8, 32],
        [-6, -2, 32],
        [1, -6, 32],
        [9, -2, 32],
        [9, 5, 32],
        [15, 8, 32],
        [21, 3, 32]
      ], "#64766e", 1.4);
      for (const [xs, ys] of [[-18, 9], [-6, 4], [2, -1], [12, 0], [18, -8]]) {
        ink(c, [[xs - 2, ys, 32], [xs + 2, ys, 32]], "#985e45", 1.05);
        ink(c, [[xs, ys - 2, 32], [xs, ys + 2, 32]], "#985e45", 1.05);
      }
      for (const p of [a, b, d, e]) rivet(c, ...p);
      box(c, 21, 2, 24, 12, 30, 33, brass);
    },
    prieDieu,
    firstVow(c) {
      shadow(c, 0, 5, 42, 16);
      box(c, -22, -13, 23, 13, 0, 5, stone);
      box(c, -18, -9, 18, -3, 4, 38, stone);
      box(c, -19, -10, 19, -2, 36, 41, pale);
      const points = [at(-15, -2, 33), at(15, -2, 33), at(15, -2, 13), at(-15, -2, 13)];
      face(c, ...points, "#a29980", "#766d58", "#474438", "#d2c49f", false);
      for (const z of [29, 25, 21, 17])
        ink(c, [[-11, -1.6, z], [0, -1.7, z], [10 - z % 3, -1.7, z - 0.3]], "#50493b", 1);
      box(c, -19, -2, 19, 12, 5, 10, stone);
      candle(c, -14, 7, 10, 12);
      candle(c, 15, 6, 10, 9);
      bowl(c, 1, 5, 10, 6, true);
    },
    keeperName(c) {
      table(c, 17, 12, 22, oak);
      candle(c, -10, -4, 22, 8);
      book(c, -6, 1, 14, 9, 22, green, false);
      ink(c, [[-4, 5, 27.5], [6, 5, 27.5]], "#c5a77c", 1);
    },
    houseAccount(c) {
      table(c, 17, 11, 19);
      cloth(c, -8, -6, 18, 14, 19, plum);
      book(c, -9, -8, 17, 15, 21, oak);
      bottle(c, 10, -2, 20, "#514f3f", 7);
    },
    joinerBench: (c) => carpentry(c, true),
    joinerTools: (c) => carpentry(c, false),
    bellCupboard: (c) => cabinet(c, false),
    wardCircle: (c, state) => wardCircle(c, state === "done"),
    collectorPost(c) {
      shadow(c, 0, 3, 37, 15);
      box(c, -10, -9, 10, 9, 0, 4, stone);
      box(c, -5, -5, 5, 5, 4, 59, wood);
      box(c, -23, -4, 23, 4, 52, 59, oak);
      box(c, -16, 3, 15, 6, 24, 53, oak);
      cloth(c, -8, 5, 16, 7, 48, pale);
      const points = [at(-10, 6, 49), at(10, 6, 49), at(8, 6, 28), at(-10, 6, 27)];
      face(c, ...points, "#beae8b", "#847057", "#68563f", "#d2bd97", false);
      for (const z of [43, 40, 37, 34])
        ink(c, [[-7, 6.1, z], [5 - z % 3, 6.1, z]], "#6d553c", 0.8);
      oval(c, ...at(2, 6.2, 31), 2.5, 2, "#8a5546");
      chain(c, 13, 5, 51, 5, 0.4, 0, -4);
    },
    abandonedCart: (c) => woodenCart(c, false),
    mournersCart: (c) => woodenCart(c, true),
    lockedThreshold: (c) => barrier(c, false),
    scriptorium: (c) => barrier(c, true),
    cot: (c) => cot(c, plum),
    shroudedCot: (c) => cot(c, pale),
    houseBed: (c) => cot(c, green, true),
    screen,
    basinStand(c) {
      table(c, 14, 12, 27);
      cloth(c, -8, -7, 12, 13, 27);
      bowl(c, 1, 0, 29, 12, true);
      bottle(c, 10, -7, 27, "#526250", 8);
    },
    washTable(c) {
      table(c, 23, 12, 25);
      bowl(c, -10, 2, 26, 11, true);
      cloth(c, 5, 0, 13, 10, 25, pale);
    },
    range: (c) => hearth(c, true),
    coldHearth: (c) => hearth(c, false),
    ashBucket: (c) => ashBucket(c),
    conduit(c) {
      shadow(c, 0, 5, 49, 18);
      box(c, -21, -14, 21, 14, 0, 5, stone);
      for (const y of [-7, 7])
        pipe(c, [[-20, y, 38], [-13, y, 28], [-13, y, 12], [14, y, 12], [22, y, 20]], 8);
      for (const x of [-8, 8]) box(c, x, -13, x + 4, 13, 3, 16, iron);
    },
    nightStair(c) {
      shadow(c, 0, 6, 57, 28);
      box(c, -24, -16, 24, 16, 0, 3, stone);
      for (let i = 0; i < 6; i++)
        box(c, -24, 11 - i * 5, 24, 16 - i * 5, 2, 5 + i * 5, stone);
      for (const x of [-26, 24]) {
        box(c, x, -16, x + 4, -12, 2, 45, oak);
        box(c, x, 12, x + 4, 16, 2, 20, oak);
        ink(c, [[x + 2, -16, 43], [x + 2, 16, 19]], "#775f44", 4);
        ink(c, [[x + 1, -16, 45], [x + 1, 16, 21]], "#ad956f", 1.1);
      }
      lantern(c, ...at(-23, -13, 48), 0.85);
    },
    exVotos: (c) => devotionalPanel(c, false),
    crutches: (c) => devotionalPanel(c, true),
    votiveRack: (c) => votives(c),
    altarVotive: (c) => votives(c, true),
    scribeTable(c) {
      table(c, 22, 12, 30);
      book(c, -18, 0, 20, 10, 30, plum, false);
      candle(c, 13, 3, 30, 8);
      bottle(c, 2, -7, 31, "#4e4a42", 8);
    },
    donorBench(c) {
      shadow(c, 0, 5, 48, 16);
      feet(c, 25, 9, 17);
      box(c, -27, -10, 27, 10, 15, 20, oak);
      box(c, -28, -11, 28, -7, 19, 32, wood);
      ink(c, [[-23, -7, 29], [23, -7, 29]], "#9a805e", 0.9);
    },
    chancel(c) {
      shadow(c, 0, 4, 56, 23);
      box(c, -31, -19, 31, 19, 0, 4, stone);
      box(c, -27, -16, 27, 14, 4, 7, stone);
      cloth(c, -12, -15, 24, 26, 7, plum);
      for (const x of [-24, 24]) {
        box(c, x - 4, -12, x + 4, -6, 7, 42, iron);
        candle(c, x, -9, 42, 11);
      }
    },
    shutter(c) {
      shadow(c, 0, -1, 36, 9);
      box(c, -26, -4, 26, 4, 22, 59, stone);
      box(c, -21, 3, 21, 5, 26, 54, oak);
      for (let x = -17; x < 20; x += 6)
        ink(c, [[x, 5.2, 27], [x, 5.2, 53]], "#2b2721", 1.5);
      ink(c, [[-23, 6, 28], [23, 6, 49]], "#654e38", 4);
      ink(c, [[-23, 6, 30], [23, 6, 51]], "#aa8c66", 1.2);
    },
    bier(c) {
      table(c, 32, 11, 14, oak);
      cloth(c, -20, -8, 36, 17, 14, plum);
      for (const x of [-31, 29]) {
        box(c, x, -10, x + 2.5, 10, 14, 17, wood);
        rivet(c, ...at(x + 1, 7, 17));
      }
    },
    mourningLantern(c) {
      shadow(c, 0, 4, 24, 9);
      box(c, -9, -9, 9, 9, 0, 4, stone);
      box(c, -2, -2, 2, 2, 3, 35, iron);
      ink(c, [[-1, 0, 34], [4, 0, 39], [9, 0, 36], [9, 0, 32]], "#a69a73", 1.25);
      lantern(c, ...at(9, 0, 25), 0.95);
    }
  };
  function draw(c, kind, state = "") {
    const large = kind === "arbour" || kind === "leanTo" || floorKinds.has(kind);
    const w = large ? 228 : 162, h = large ? 171 : 145;
    M.paint(c, "afterbell:" + kind + ":" + state, w, h, w / 2, h - 36, (k) => painters[kind](k, state));
  }
  const R = C.Renderer.prototype, object = R.object, prop = R.prop, floor = R.drawFloor;
  R.object = function(e) {
    const kind = objectKind(e);
    if (!kind) return object.call(this, e);
    const flags = this.g.flags;
    let state = "";
    if (kind === "wardCircle") state = flags.st_house_done || e.stDone ? "done" : "";
    if (kind === "feverValve") state = (e.step === 2 ? "drain" : "inlet") + (flags[e.flag] ? ":done" : "");
    draw(this.ctx, kind, state);
  };
  R.prop = function(e) {
    if (e.type !== "afterbellSet") return prop.call(this, e);
    if (floorKinds.has(e.kind) && e.prop) return;
    const c = this.ctx, p = this.g.player;
    c.save();
    if (p && e.x + e.y > p.x + p.y && Math.abs(e.x - e.y - p.x + p.y) < 1.3 && distance(e, p) < 2)
      c.globalAlpha *= 0.54;
    if (e.fit && e.fit !== 1) c.scale(e.fit, e.fit);
    draw(c, e.kind);
    c.restore();
  };
  R.drawFloor = function() {
    floor.call(this);
    const c = this.ctx, p = this.g.player;
    for (const e of C.AfterbellArt.dressing(this.g.map)) {
      if (!floorKinds.has(e.kind) || distance(e, p) > 11) continue;
      const s = this.screen(e.x, e.y);
      c.save();
      c.translate(s.x, s.y);
      draw(c, e.kind);
      c.restore();
    }
  };
})();
