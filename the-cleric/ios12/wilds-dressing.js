"use strict";
(() => {
  const C = Cleric;
  const sites = {
    forest: {
      0: [["camp", -2, -2], ["bedroll", 2, -2]],
      2: [["splitTrunk", -2, -2], ["bedroll", 2, -2]],
      3: [["hideRack", -2, -2], ["embers", 2, -1]],
      4: [["rootStair", -2, -2], ["splitTrunk", 2, 1]],
      5: [["spring", -2, -2], ["splitTrunk", 2, -1]],
      7: [["camp", -2, -2], ["provisions", 2, -2], ["embers", -1, 2]]
    },
    forest_roots: {
      0: [["rootStair", -2, -2]],
      2: [["splitTrunk", -2, -2], ["splitTrunk", 2, -1]],
      4: [["spring", -2, -2]],
      6: [["memoryBark", -2, -2], ["memoryBark", 2, -2]],
      7: [["memoryBark", -2, -2], ["rootStair", 2, -2]]
    },
    forest_heart: {
      2: [["splitTrunk", -2, -2], ["memoryBark", 2, -2]],
      4: [["heartTree", -2, -2], ["spring", 2, -1]],
      7: [["rootStair", -2, -2], ["memoryBark", 2, -2]]
    },
    ash_orchard: {
      0: [["provisions", -2, -2], ["embers", 2, -2]],
      1: [["hive", -2, -2], ["hive", -2, 1], ["hive", -2, 3]],
      2: [["burnedTree", -3, -2], ["burnedTree", -1, -2], ["burnedTree", 1, -2], ["burnedTree", 3, -2]],
      3: [["hive", -2, -2], ["hive", -2, 1], ["hive", -2, 3]],
      4: [["spring", -2, -2], ["burnedTree", 2, -1]],
      5: [["fruitStore", -2, -2], ["provisions", 2, -1]],
      6: [["shelter", -2, -2], ["provisions", 2, -1]]
    }
  };
  const footprints = {
    camp: 0.94,
    bedroll: 0.34,
    splitTrunk: 0.83,
    hideRack: 0.8,
    embers: 0.43,
    rootStair: 1.17,
    spring: 1.12,
    provisions: 0.58,
    memoryBark: 0.56,
    heartTree: 1.48,
    hive: 0.55,
    burnedTree: 0.53,
    fruitStore: 1.26,
    shelter: 1.16
  };
  const layouts = /* @__PURE__ */ new WeakMap();
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function hasFloor(m, p, radius) {
    var _a, _b, _c;
    for (let y = Math.floor(p.y - radius); y <= Math.floor(p.y + radius); y++)
      for (let x = Math.floor(p.x - radius); x <= Math.floor(p.x + radius); x++)
        if (((_a = m.grid[y]) == null ? void 0 : _a[x]) !== 0 || ((_c = (_b = m.ground) == null ? void 0 : _b[y]) == null ? void 0 : _c[x]) === 3) return false;
    return true;
  }
  const offsets = [];
  for (let y = -4; y <= 4; y++)
    for (let x = -4; x <= 4; x++) offsets.push({ x, y });
  offsets.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  C.wildsDressing = function(m) {
    var _a;
    const spec = sites[m == null ? void 0 : m.id];
    if (!spec) return null;
    if (layouts.has(m)) return layouts.get(m);
    const pieces = [], keep = [];
    const reserve = (p, r) => p && keep.push({ ...p, r });
    reserve(m.spawn, 1.65);
    for (const p of Object.values(m.spawnPoints || {})) reserve(p, 1.65);
    for (const o of m.objects) reserve(o, o.type === "exit" ? 1.85 : 1.3);
    for (const a of m.actors) reserve(a, a.boss ? 2 : 0.85);
    for (const p of m.props) reserve(p, p.type === "tree" ? 0.75 : 0.85);
    if ((_a = C.hasDungeonFinds) == null ? void 0 : _a.call(C, m))
      for (const p of Object.values(C.findPlaces(m))) reserve(p, 1.45);
    for (const c of m.corridors || []) {
      reserve(c.points[0], 1.2);
      reserve(c.points.at(-1), 1.2);
    }
    const byLandmark = /* @__PURE__ */ new Map();
    for (const [index, group] of Object.entries(spec)) {
      const mark = m.landmarks[index];
      if (!mark) continue;
      const placed = [];
      byLandmark.set(mark.id, placed);
      for (const [kind, dx, dy] of group) {
        const radius = footprints[kind];
        for (const offset of offsets) {
          const p = {
            x: Math.floor(mark.x + dx + offset.x) + 0.5,
            y: Math.floor(mark.y + dy + offset.y) + 0.5
          };
          if (distance(p, mark) > 5.7 || !hasFloor(m, p, radius)) continue;
          if (keep.some((k) => distance(k, p) < k.r + radius)) continue;
          if (C.roadEdgeDistance && C.roadEdgeDistance(m, p.x, p.y) < radius * 0.55) continue;
          const piece = { ...p, kind, radius, type: "wildsPiece", depth: p.x + p.y, prop: true, variant: pieces.length % 3 };
          placed.push(piece);
          pieces.push(piece);
          reserve(p, radius + 0.36);
          break;
        }
      }
    }
    const layout = { pieces, byLandmark };
    layouts.set(m, layout);
    return layout;
  };
})();
