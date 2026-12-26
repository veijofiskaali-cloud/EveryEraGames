"use strict";
(() => {
  var _a;
  const C = globalThis.Cleric;
  if (!((_a = C == null ? void 0 : C.MAPS) == null ? void 0 : _a.village)) return;
  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
  const same = (p, q) => Math.abs(p[0] - q[0]) < 0.01 && Math.abs(p[1] - q[1]) < 0.01;
  const SPEC = {
    revision: 1,
    // The wall runs along these cell lines; the interior is x0+1..x1-1, y0+1..y1-1.
    wall: { x0: 6, y0: 21, x1: 21, y1: 37 },
    // Open cells in the wall line (each gate's jambs are the cells either side).
    gates: [
      { id: "lych", name: "Cemetery lych gate", axis: "x", line: 37, from: 11, to: 13, arch: true },
      { id: "back", name: "Cemetery back gate", axis: "x", line: 21, from: 7, to: 8, arch: false }
    ],
    // A pillar every `pillarEvery` cells along the wall, at corners and at gate jambs.
    pillarEvery: 4,
    // The crypt's masonry behind its door (cells). The door cell itself stays open.
    crypt: { x0: 10, y0: 27, x1: 12, y1: 28 },
    // The crypt is drawn this much larger than the atlas default (graveyard-art.js).
    cryptScale: 1.3,
    // Grave rows (headstone cells; the mound is the cell in front, +y) and the blocks
    // along each row (gaps between blocks are cross-aisles).
    rows: [23, 26, 29, 32, 35],
    blocks: [
      [9, 10],
      [11, 13],
      [15, 17],
      [19, 20]
    ],
    // Family tombs flank the avenue in front of the crypt; two obelisks mark the
    // old families' plots.
    featured: { "10,32": "sarcophagus", "15,32": "sarcophagus", "19,29": "obelisk", "9,23": "obelisk" },
    // Plot kinds (weights). `mound` is an old grave whose stone is gone: walkable.
    kinds: { headstone: 50, cross: 13, celtic: 7, obelisk: 5, wooden: 7, sarcophagus: 9, broken: 7, mound: 6 },
    shapes: ["round", "gothic", "shoulder", "slab", "tablet"],
    trees: [
      { x: 20.4, y: 22.4, variant: 4, scale: 1.12, kind: "yew" },
      { x: 7.5, y: 35.5, variant: 0, scale: 0.95, kind: "dead" }
    ],
    // Lanterns: free-standing posts (drawn as lanterns) and lamps on the gate pillars
    // (the pillar draws the lamp; the prop only carries the light), and the crypt's
    // braziers (painted in its sprite; the props carry their light).
    lanterns: [
      { x: 11.15, y: 33.6, mount: "post" },
      { x: 13.85, y: 33.6, mount: "post" },
      // The crypt's own braziers (painted in its sprite) cast light on the forecourt.
      { x: 11.7, y: 29.4, mount: "brazier" },
      { x: 10.5, y: 37.5, mount: "pillar" },
      { x: 14.5, y: 37.5, mount: "pillar" },
      { x: 9.5, y: 21.5, mount: "pillar" }
    ],
    // Dead or dull ground cover that may grow inside (vegetation.js).
    cover: ["tuft", "deadbush", "moss", "pebbles"]
  };
  C.GRAVEYARD = SPEC;
  const onWallLine = (x, y, w = SPEC.wall) => (x === w.x0 || x === w.x1) && y >= w.y0 && y <= w.y1 || (y === w.y0 || y === w.y1) && x >= w.x0 && x <= w.x1;
  const gateAt = (x, y) => SPEC.gates.find((g) => g.axis === "x" ? y === g.line && x >= g.from && x <= g.to : x === g.line && y >= g.from && y <= g.to);
  const inside = (x, y, pad = 0, w = SPEC.wall) => x > w.x0 - pad && x < w.x1 + pad && y > w.y0 - pad && y < w.y1 + pad;
  C.graveyardInside = (m, x, y) => !!(m == null ? void 0 : m.graveyard) && inside(Math.floor(x), Math.floor(y));
  function pick(table, r) {
    let total = 0;
    for (const k in table) total += table[k];
    let t = r * total;
    for (const k in table) if ((t -= table[k]) < 0) return k;
    return Object.keys(table).at(-1);
  }
  C.buildGraveyard = function(m) {
    var _a2, _b, _c, _d, _e;
    if (!m || m.graveyard) return m == null ? void 0 : m.graveyard;
    const W = SPEC.wall, door = m.objects.find((o) => o.id === "crypt-door");
    if (!door) return null;
    const box = { x0: W.x0 - 1, y0: W.y0 - 1, x1: W.x1 + 1, y1: W.y1 + 1 }, inBox = (p) => p.x >= box.x0 && p.x < box.x1 + 1 && p.y >= box.y0 && p.y < box.y1 + 1;
    const removed = m.props.filter((p) => inBox(p) && ["tomb", "torch", "tree"].includes(p.type));
    for (const p of removed) if (p.type === "tree" && ((_a2 = m.grid[Math.floor(p.y)]) == null ? void 0 : _a2[Math.floor(p.x)]) === 1) m.grid[Math.floor(p.y)][Math.floor(p.x)] = 0;
    m.props = m.props.filter((p) => !removed.includes(p));
    const doorXY = [door.x, door.y], stale = [], kept = [];
    for (const r of m.roads) {
      const p = r.points;
      if (r.surface === 2 && p.length === 2 && same(p[0], doorXY) && !m.objects.some((o) => near(o, { x: p[1][0], y: p[1][1] }, 1.5))) {
        stale.push(r);
        continue;
      }
      if (r.surface === 2 && p.length === 2 && same(p[0], doorXY)) {
        r.points = [[7.6, 21.4], [7.6, 18.5], p[1]];
        r.width = 2.4;
        kept.push(r);
        continue;
      }
      if (r.surface === 2 && same(p.at(-1), doorXY)) {
        r.points = [...p.filter((q) => q[1] > 41 || q[0] > 23), [18, 40.2], [12.5, 39.8], [12.5, 37.6]];
        r.width = 3;
      } else if (r.surface === 2 && p.length === 3 && same(p[1], [17, 39]) && same(p[2], [17, 32])) r.points = [p[0], [18, 40.2]];
      else if (r.surface === 2 && same(p[0], [17, 39])) r.points = [[18, 40.2], ...p.slice(1)];
      kept.push(r);
    }
    m.roads = kept;
    const paths = [
      { points: [[12.5, 37.6], [12.5, 30.4]], width: 2.4, surface: 2, graveyard: true },
      { points: [[11, 30.5], [7.6, 30.5], [7.6, 21.4]], width: 1.3, surface: 2, graveyard: true }
    ];
    m.roads.push(...paths);
    delete m.terrainField;
    (_b = C.prepareTerrain) == null ? void 0 : _b.call(C, m);
    const field = (x, y) => C.roadEdgeDistance ? C.roadEdgeDistance(m, x, y) : 20;
    for (let y = box.y0 - 4; y <= box.y1 + 4; y++)
      for (let x = box.x0 - 3; x <= box.x1 + 6; x++) {
        if (((_c = m.ground[y]) == null ? void 0 : _c[x]) === void 0 || m.ground[y][x] === 3 || m.ground[y][x] === 1) continue;
        const d = field(x + 0.5, y + 0.5), inBoxCell = x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1;
        if (inBoxCell) m.ground[y][x] = d < 0.25 ? 2 : 0;
        else if (m.ground[y][x] === 2 && d > 1.6) m.ground[y][x] = 0;
        else if (m.ground[y][x] === 0 && d < -0.3) m.ground[y][x] = 2;
      }
    const sign = m.objects.find((o) => o.id === "sign-old-graves"), mark = m.landmarks.find((l) => l.id === "old-graves");
    if (sign) Object.assign(sign, { x: 9.6, y: 38.6 });
    if (mark) Object.assign(mark, { x: 9.6, y: 38.6 });
    const keep = /* @__PURE__ */ new Set(), key = (x, y) => y * m.w + x, keepAround = (o, r) => {
      for (let y = Math.floor(o.y - r); y <= Math.floor(o.y + r); y++)
        for (let x = Math.floor(o.x - r); x <= Math.floor(o.x + r); x++) keep.add(key(x, y));
    };
    for (const o of m.objects) if (inside(Math.floor(o.x), Math.floor(o.y))) keepAround(o, o.type === "exit" ? 1.2 : 0.8);
    keepAround({ x: door.x + 1.2, y: door.y + 0.6 }, 0.5);
    for (let y = 29; y <= 31; y++) for (let x = 10; x <= 14; x++) keep.add(key(x, y));
    const props = [], flats = [], plots = [], walls = [];
    const block = (x, y) => {
      m.grid[y][x] = 1;
    };
    const pillarRaw = (x, y) => {
      const corner = (x === W.x0 || x === W.x1) && (y === W.y0 || y === W.y1);
      if (corner) return true;
      for (const g of SPEC.gates)
        if (g.axis === "x" && y === g.line && (x === g.from - 1 || x === g.to + 1)) return true;
      return (y === W.y0 || y === W.y1 ? x - W.x0 : y - W.y0) % SPEC.pillarEvery === 0;
    };
    const pillarAt = (x, y) => {
      if (!pillarRaw(x, y)) return false;
      const strong = (a, b) => (a === W.x0 || a === W.x1) && (b === W.y0 || b === W.y1) || SPEC.gates.some((g) => g.axis === "x" && b === g.line && (a === g.from - 1 || a === g.to + 1));
      if (strong(x, y)) return true;
      const along = y === W.y0 || y === W.y1 ? [[x - 1, y], [x + 1, y]] : [[x, y - 1], [x, y + 1]];
      return !along.some(([a, b]) => strong(a, b));
    };
    for (let y = W.y0; y <= W.y1; y++)
      for (let x = W.x0; x <= W.x1; x++) {
        if (!onWallLine(x, y) || gateAt(x, y)) continue;
        if (keep.has(key(x, y))) continue;
        const corner = (x === W.x0 || x === W.x1) && (y === W.y0 || y === W.y1), axis = corner ? "corner" : y === W.y0 || y === W.y1 ? "x" : "y", jamb = SPEC.gates.find((g) => g.axis === "x" && y === g.line && (x === g.from - 1 || x === g.to + 1)), r = hash(x, y, 501), wall = {
          type: "gravewall",
          x: x + 0.5,
          y: y + 0.5,
          axis,
          side: y === W.y0 ? "n" : y === W.y1 ? "s" : x === W.x0 ? "w" : "e",
          pillar: pillarAt(x, y),
          gate: jamb ? jamb.id : null,
          jamb: jamb ? x === jamb.from - 1 ? "left" : "right" : null,
          arch: !!((jamb == null ? void 0 : jamb.arch) && x === jamb.from - 1),
          lamp: !!SPEC.lanterns.find((l) => l.mount === "pillar" && Math.floor(l.x) === x && Math.floor(l.y) === y),
          // A few lengths have lost their railing or their coping.
          ruin: !corner && !jamb && r < 0.16 ? r < 0.07 ? "railing" : "coping" : null,
          seed: Math.floor(hash(x, y, 503) * 1e3),
          graveyard: true
        };
        block(x, y);
        props.push(wall);
        walls.push(wall);
      }
    for (const g of SPEC.gates)
      props.push({ type: "gravegate", id: g.id, x: (g.from + g.to + 1) / 2, y: g.line + 0.5, width: g.to - g.from + 1, arch: g.arch, graveyard: true });
    const cr = SPEC.crypt;
    for (let y = cr.y0; y <= cr.y1; y++) for (let x = cr.x0; x <= cr.x1; x++) block(x, y);
    for (let y = cr.y0 - 1; y <= cr.y1 + 1; y++) for (let x = cr.x0 - 1; x <= cr.x1 + 1; x++) keep.add(key(x, y));
    for (const t of SPEC.trees) {
      const x = Math.floor(t.x), y = Math.floor(t.y);
      props.push({ type: "tree", x: t.x, y: t.y, seed: x + y, variant: t.variant, scale: t.scale, graveyard: t.kind });
      block(x, y);
      keep.add(key(x, y));
    }
    const pathClear = (x, y) => field(x + 0.5, y + 0.5) > 0.55;
    for (const row of SPEC.rows)
      for (const [a, b] of SPEC.blocks)
        for (let x = a; x <= b; x++) {
          const y = row;
          if (keep.has(key(x, y)) || keep.has(key(x, y + 1))) continue;
          if (!pathClear(x, y) || !pathClear(x, y + 1) || m.grid[y][x] !== 0 || m.grid[y + 1][x] !== 0) continue;
          const forced = SPEC.featured[x + "," + y], kind = forced || pick(SPEC.kinds, hash(x, y, 513)), skip = !forced && hash(x, y, 511) < 0.08, r = hash(x, y, 517), plot = {
            x,
            y,
            kind,
            shape: SPEC.shapes[Math.floor(hash(x, y, 519) * SPEC.shapes.length)],
            // Old stones lean: sideways in the face's plane, and back or forward.
            tilt: kind === "sarcophagus" || kind === "obelisk" ? 0 : r < 0.28 ? Math.round((hash(x, y, 521) - 0.5) * 30) : 0,
            lean: kind === "sarcophagus" || kind === "obelisk" ? 0 : r > 0.82 ? Math.round((hash(x, y, 523) - 0.4) * 20) : 0,
            tone: Math.floor(hash(x, y, 527) * 4),
            moss: Math.round(hash(x, y, 529) * 10) / 10,
            size: Math.round((0.86 + hash(x, y, 531) * 0.3) * 20) / 20,
            jx: Math.round((hash(x, y, 533) - 0.5) * 0.2 * 100) / 100,
            seed: Math.floor(hash(x, y, 537) * 1e3)
          };
          if (skip) continue;
          plots.push(plot);
          const mound = kind === "sarcophagus" ? null : hash(x, y, 541);
          if (mound !== null)
            flats.push({
              kind: "mound",
              x: x + 0.5 + plot.jx,
              y: y + 1.35,
              v: mound < 0.18 ? "sunken" : mound < 0.34 ? "ledger" : mound < 0.48 ? "kerb" : mound < 0.8 ? "grassed" : "fresh",
              seed: plot.seed,
              tier: 0
            });
          if (kind === "mound") continue;
          block(x, y);
          props.push({
            type: "grave",
            x: x + 0.5 + plot.jx,
            y: y + 0.45,
            kind,
            shape: plot.shape,
            tilt: plot.tilt,
            lean: plot.lean,
            tone: plot.tone,
            moss: plot.moss,
            size: plot.size,
            seed: plot.seed,
            graveyard: true
          });
          if (kind === "broken")
            flats.push({ kind: "shard", x: x + 0.9 + plot.jx, y: y + 1.05, seed: plot.seed, tone: plot.tone, tier: 1 });
        }
    for (const l of SPEC.lanterns)
      props.push({ type: "torch", x: l.x, y: l.y, lantern: l.mount, graveyard: true });
    for (let y = 29; y <= 31; y++)
      for (let x = 11; x <= 13; x++) {
        const r = hash(x, y, 551);
        if (y === 31 && x !== 12 && r < 0.6) continue;
        if (x === 12 || r > 0.15) flats.push({ kind: "flag", x: x + 0.5, y: y + 0.5, seed: Math.floor(r * 1e3), tier: 0 });
      }
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, pts = paths[0].points, seg = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), u = t * (pts.length - 1) - seg, x = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * u, y = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * u;
      if (hash(i, 7, 553) < 0.75) flats.push({ kind: "step", x, y, seed: Math.floor(hash(i, 9, 555) * 1e3), tier: 1 });
    }
    for (const wall of walls) {
      if (hash(Math.floor(wall.x), Math.floor(wall.y), 561) < 0.55) {
        const inward = { n: [0, 0.62], s: [0, -0.62], w: [0.62, 0], e: [-0.62, 0] }[wall.side];
        flats.push({ kind: "litter", x: wall.x + inward[0], y: wall.y + inward[1], seed: wall.seed, tier: 2 });
      }
    }
    for (const p of plots)
      if (p.kind !== "sarcophagus" && hash(p.x, p.y, 563) < 0.7)
        flats.push({ kind: "straw", x: p.x + 0.5 + p.jx + (hash(p.x, p.y, 565) - 0.5) * 0.5, y: p.y + 0.8, seed: p.seed, tier: hash(p.x, p.y, 567) < 0.5 ? 1 : 2 });
    for (let y = W.y0 + 1; y < W.y1; y++)
      for (let x = W.x0 + 1; x < W.x1; x++) {
        if (m.grid[y][x] !== 0 || field(x + 0.5, y + 0.5) < 0.2) continue;
        const r = hash(x, y, 571);
        if (r < 0.45)
          flats.push({ kind: "straw", x: x + 0.2 + hash(x, y, 573) * 0.6, y: y + 0.2 + hash(x, y, 575) * 0.6, seed: Math.floor(r * 1e3), tier: r < 0.15 ? 0 : r < 0.3 ? 1 : 2 });
      }
    m.props.push(...props);
    for (const a of m.actors)
      if (inBox(a) && a.type !== "npc" && !((_d = C.canStand) == null ? void 0 : _d.call(C, m, a.x, a.y))) {
        let best = null;
        for (let r = 1; r <= 3 && !best; r++)
          for (let dy = -r; dy <= r; dy++)
            for (let dx = -r; dx <= r; dx++) {
              const q = { x: Math.floor(a.x) + dx + 0.5, y: Math.floor(a.y) + dy + 0.5 };
              if (((_e = C.canStand) == null ? void 0 : _e.call(C, m, q.x, q.y)) && (!best || Math.hypot(q.x - a.x, q.y - a.y) < Math.hypot(best.x - a.x, best.y - a.y))) best = q;
            }
        if (best) Object.assign(a, best);
      }
    m.vegetationZones = [...m.vegetationZones || [], { x: box.x0, y: box.y0, w: box.x1 - box.x0 + 1, h: box.y1 - box.y0 + 1, cover: SPEC.cover, pad: 1 }];
    const counts = {
      walls: walls.length,
      pillars: walls.filter((w) => w.pillar).length,
      gates: SPEC.gates.length,
      plots: plots.length,
      headstones: plots.filter((p) => ["headstone", "broken"].includes(p.kind)).length,
      crosses: plots.filter((p) => ["cross", "celtic", "wooden"].includes(p.kind)).length,
      obelisks: plots.filter((p) => p.kind === "obelisk").length,
      sarcophagi: plots.filter((p) => p.kind === "sarcophagus").length,
      mounds: flats.filter((f) => f.kind === "mound").length,
      lanterns: SPEC.lanterns.filter((l) => l.mount !== "brazier").length,
      lights: SPEC.lanterns.length,
      trees: SPEC.trees.length,
      flats: flats.length
    };
    flats.sort((a, b) => a.x + a.y - (b.x + b.y));
    m.graveyard = {
      revision: SPEC.revision,
      wall: { ...W },
      gates: SPEC.gates.map((g) => ({
        ...g,
        x: (g.from + g.to + 1) / 2,
        y: g.line + 0.5,
        outside: { x: (g.from + g.to + 1) / 2, y: g.line + (g.line === W.y1 ? 1.6 : -1.6) },
        inside: { x: (g.from + g.to + 1) / 2, y: g.line + (g.line === W.y1 ? -1.4 : 1.4) }
      })),
      crypt: { ...cr },
      plots,
      flats,
      counts
    };
    return m.graveyard;
  };
  C.buildGraveyard(C.MAPS.village);
})();
