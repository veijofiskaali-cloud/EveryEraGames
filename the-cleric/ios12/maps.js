"use strict";
(() => {
  const C = Cleric;
  const map = (id, name, w, h, theme, spawn) => ({
    id,
    name,
    w,
    h,
    theme,
    spawn,
    grid: Array.from({ length: h }, () => Array(w).fill(1)),
    props: [],
    actors: [],
    objects: [],
    rooms: []
  });
  const room = (m2, x, y, w, h) => {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) if (m2.grid[j] && i >= 0 && i < m2.w) m2.grid[j][i] = 0;
    m2.rooms.push({ x, y, w, h });
  };
  const path = (m2, x, y, a, b, width = 2) => {
    let sx = Math.sign(a - x), sy = Math.sign(b - y);
    for (let xx = x; xx !== a + sx; xx += sx || 1) {
      roomRaw(m2, xx, y, width, width);
      if (!sx) break;
    }
    for (let yy = y; yy !== b + sy; yy += sy || 1) {
      roomRaw(m2, a, yy, width, width);
      if (!sy) break;
    }
  };
  function roomRaw(m2, x, y, w, h) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) if (m2.grid[j] && i >= 0 && i < m2.w) m2.grid[j][i] = 0;
  }
  function obj(m2, id, type, x, y, label, extra = {}) {
    m2.objects.push({ id, type, x, y, label, ...extra });
  }
  function mob(m2, id, type, x, y, extra = {}) {
    m2.actors.push({ id, type, x, y, ...extra });
  }
  function props(m2) {
    m2.rooms.forEach((r, i) => {
      m2.props.push({ type: "torch", x: r.x + 0.3, y: r.y + 0.3, seed: i });
      if (m2.theme !== "village")
        m2.props.push({
          type: m2.theme === "forest" ? "tree" : "urn",
          x: r.x + r.w - 1.1,
          y: r.y + 0.4,
          seed: i + 20
        });
    });
  }
  C.MAPS = {};
  let m = map("village", "Bellhollow", 30, 30, "village", { x: 15, y: 23 });
  room(m, 2, 2, 26, 26);
  m.rooms = [];
  const buildings = [
    { x: 5, y: 3, w: 5, h: 5, type: "chapel" },
    { x: 20, y: 7, w: 5, h: 4, type: "forge" },
    { x: 12, y: 11, w: 4, h: 4, type: "tower" },
    { x: 22, y: 17, w: 5, h: 4, type: "store" },
    { x: 4, y: 15, w: 4, h: 4, type: "house" },
    { x: 7, y: 23, w: 5, h: 3, type: "house" }
  ];
  for (const b of buildings) {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) m.grid[y][x] = 1;
    m.props.push({ ...b, type: "building", kind: b.type });
  }
  for (const [id, x, y] of [
    ["mara", 10.7, 7.8],
    ["hester", 21, 12.5],
    ["tomas", 15.7, 16],
    ["rowan", 5, 20.4],
    ["nella", 24, 22]
  ])
    mob(m, id, "npc", x, y, { npc: id });
  mob(m, "gate1", "shambler", 13, 21);
  mob(m, "gate2", "shambler", 16.6, 20.5);
  mob(m, "gate3", "shambler", 16, 24.8);
  obj(m, "chapel-shrine", "shrine", 12, 8, "Chapel shrine");
  obj(m, "crypt-door", "exit", 3.6, 11.5, "Chapel Crypt \xB7 descend", {
    to: "crypt",
    requires: "cryptOpen",
    locked: "Mara opens the crypt in her first quest conversation. Speak to her at the chapel."
  });
  obj(m, "forest-door", "exit", 2.7, 21, "Rootbound Wood \xB7 enter", {
    to: "forest",
    requires: "forestOpen",
    locked: "Rowan knows a path. Show him the root sample."
  });
  obj(m, "mill-door", "exit", 26, 25, "Mill causeway", {
    to: "mill",
    requires: "millOpen",
    locked: "Ask Nella about the pipe fitting from the crypt."
  });
  obj(m, "monastery-door", "exit", 25, 4, "Monastery stair", {
    to: "monastery",
    requires: "archiveOpen",
    locked: "Tomas must reveal the way into the archive."
  });
  obj(m, "cellar-door", "exit", 4, 25, "Old bakehouse cellar", {
    to: "cellar",
    requires: "flourStarted",
    locked: "Nella has not asked you about the missing flour yet."
  });
  obj(m, "well", "well", 17.3, 19, "Village well");
  obj(m, "grave-names", "graves", 6, 9.8, "Unmarked village graves");
  obj(m, "bell-inscription", "lore", 17, 15, "The old bell inscription", {
    title: "The three notes",
    text: "The first note calls us together. The second remembers the dead. The third asks our consent. Someone has scratched the final sentence away."
  });
  for (const [x, y] of [
    [10, 9],
    [20, 13],
    [16, 22],
    [25, 23],
    [4, 22],
    [23, 4],
    [7, 11]
  ])
    m.props.push({ type: "torch", x, y });
  for (let i = 0; i < 28; i++) {
    let x = 2 + i * 17 % 26, y = 2 + i * 11 % 26;
    if (m.grid[y][x] === 0 && Math.abs(x - y) > 4 && !m.objects.some((o) => Math.hypot(o.x - x, o.y - y) < 2))
      m.props.push({ type: "tree", x, y, seed: i });
  }
  C.MAPS.village = m;
  m = map("crypt", "The Chapel Crypt", 30, 30, "crypt", { x: 6.5, y: 25 });
  room(m, 3, 20, 8, 8);
  room(m, 3, 11, 8, 6);
  room(m, 13, 11, 8, 7);
  room(m, 21, 10, 6, 7);
  room(m, 19, 2, 9, 7);
  path(m, 6, 23, 6, 13);
  path(m, 6, 13, 16, 13);
  path(m, 16, 13, 23, 13);
  path(m, 23, 13, 23, 5);
  obj(m, "return", "exit", 6, 26, "Return to Bellhollow", { to: "village" });
  obj(m, "crypt-rest", "rest", 6, 20.5, "Pilgrim\u2019s candle");
  obj(m, "borrowed-altar", "borrow", 15, 15.2, "The broken altar");
  obj(m, "crypt-cache", "chest", 4, 12.5, "The keeper\u2019s chest", {
    items: ["warden_mail", "grave_maul"],
    gold: 20
  });
  obj(m, "crypt-lore", "lore", 18, 16, "A dead novice\u2019s letter", {
    title: "A letter never sent",
    text: "The prior ordered us to carry fragments of the bell below. I saw roots move toward them. The fitters brought a pipe marked with the miller\u2019s stamp. None of us were allowed to ask why."
  });
  for (const [id, t, x, y] of [
    ["c1", "shambler", 6, 16.5],
    ["c2", "shambler", 8, 15],
    ["c3", "guard", 15, 12],
    ["c4", "listener", 17, 13],
    ["c5", "sealer", 23, 12],
    ["c6", "shambler", 24, 14]
  ])
    mob(m, id, t, x, y);
  for (let i = 0; i < 3; i++)
    obj(m, "warden-seal" + i, "seal", 20 + i * 3, 4 + i % 2 * 3, "Grave seal", {
      boss: "warden"
    });
  mob(m, "boss-warden", "warden", 23.5, 5.5, { boss: true });
  props(m);
  for (const [x, y] of [
    [4, 21],
    [9, 22],
    [4, 14],
    [9, 12],
    [14, 16],
    [19, 12],
    [20, 4],
    [26, 3],
    [26, 7]
  ])
    m.props.push({ type: "tomb", x, y });
  C.MAPS.crypt = m;
  m = map("forest", "The Rootbound Wood", 32, 30, "forest", { x: 6, y: 25 });
  room(m, 3, 20, 9, 8);
  room(m, 4, 10, 9, 7);
  room(m, 15, 13, 10, 7);
  room(m, 19, 2, 10, 9);
  room(m, 3, 2, 8, 6);
  path(m, 6, 24, 7, 13, 3);
  path(m, 7, 13, 19, 16, 3);
  path(m, 19, 16, 23, 7, 3);
  path(m, 7, 13, 6, 5, 2);
  obj(m, "return", "exit", 6, 26, "Return to Bellhollow", { to: "village" });
  obj(m, "forest-rest", "rest", 7, 21, "Warden\u2019s camp");
  obj(m, "nature-altar", "domain", 8, 4, "Altar of Thalen", { domain: "nature" });
  obj(m, "forest-names", "names", 4.5, 5, "A memorial of lost names");
  obj(m, "forest-cache", "chest", 22, 18, "A warden\u2019s cache", {
    items: ["root_mace", "amber_amulet"],
    gold: 25
  });
  for (const [id, t, x, y] of [
    ["f1", "shambler", 8, 17],
    ["f2", "guard", 7, 12],
    ["f3", "shambler", 10, 14],
    ["f4", "fire", 17, 16],
    ["f5", "sealer", 21, 16],
    ["f6", "shambler", 23, 14],
    ["f7", "listener", 24, 10]
  ])
    mob(m, id, t, x, y);
  for (let i = 0; i < 3; i++)
    obj(m, "matron-seal" + i, "seal", 21 + i * 3, 5 + i % 2 * 3, "Root binding", {
      boss: "matron"
    });
  mob(m, "boss-matron", "matron", 24, 5.5, { boss: true });
  props(m);
  for (let y = 1; y < 29; y += 3)
    for (let x = 1; x < 31; x += 3)
      if (m.grid[y][x]) m.props.push({ type: "tree", x, y, seed: x + y });
  C.MAPS.forest = m;
  m = map("mill", "The Blood Mill", 32, 30, "mill", { x: 6, y: 25 });
  room(m, 3, 20, 9, 8);
  room(m, 3, 11, 9, 6);
  room(m, 15, 10, 10, 8);
  room(m, 21, 2, 9, 7);
  room(m, 3, 2, 9, 6);
  path(m, 6, 24, 6, 13);
  path(m, 6, 13, 19, 13);
  path(m, 19, 13, 25, 5);
  path(m, 6, 13, 6, 5);
  obj(m, "return", "exit", 6, 26, "Return to Bellhollow", { to: "village" });
  obj(m, "mill-rest", "rest", 6, 21, "Nella\u2019s lantern");
  obj(m, "brother", "prisoner", 6, 4.5, "A prisoner behind the bars");
  obj(m, "mill-valve", "valve", 16, 16, "The auxiliary pressure valve");
  obj(m, "mill-cache", "chest", 22, 15, "The miller\u2019s strongbox", {
    items: ["red_mace", "silver_bell"],
    gold: 40
  });
  for (const [id, t, x, y] of [
    ["m1", "guard", 7, 16],
    ["m2", "shambler", 9, 14],
    ["m3", "sealer", 17, 12],
    ["m4", "listener", 20, 14],
    ["m5", "shambler", 7, 7],
    ["m6", "guard", 26, 10]
  ])
    mob(m, id, t, x, y);
  for (let i = 0; i < 3; i++)
    obj(m, "miller-seal" + i, "seal", 22 + i * 3, 4 + i % 2 * 3, "Blood pump", {
      boss: "miller"
    });
  mob(m, "boss-miller", "miller", 25, 5, { boss: true });
  props(m);
  for (const [x, y] of [
    [4, 22],
    [10, 12],
    [16, 11],
    [23, 7],
    [28, 3]
  ])
    m.props.push({ type: "gear", x, y });
  C.MAPS.mill = m;
  m = map("monastery", "The Monastery of the Last Bell", 32, 32, "monastery", { x: 6, y: 27 });
  room(m, 3, 23, 8, 7);
  room(m, 3, 13, 8, 6);
  room(m, 13, 11, 9, 8);
  room(m, 22, 3, 8, 9);
  room(m, 13, 23, 8, 6);
  path(m, 6, 26, 6, 15);
  path(m, 6, 15, 16, 14);
  path(m, 16, 14, 25, 7);
  path(m, 16, 14, 16, 25);
  obj(m, "return", "exit", 6, 28, "Return to Bellhollow", { to: "village" });
  obj(m, "abbey-rest", "rest", 6, 23.5, "A candle in the storm");
  obj(m, "archive", "archive", 16, 14, "The original covenant");
  obj(m, "burial-rite", "rite", 19, 25, "The saint\u2019s burial rite");
  obj(m, "shadow-altar", "domain", 15, 26, "Altar of Neris", { domain: "shadow" });
  obj(m, "abbey-cache", "chest", 8, 14, "A prior\u2019s coffer", {
    items: ["reed_shield", "ash_robe"],
    gold: 45
  });
  obj(m, "descent", "exit", 27, 5, "Stair to the Last Bell", {
    to: "sanctum",
    requires: "finalOpen",
    locked: "Prepare the village with Hester, then speak to Mara."
  });
  obj(m, "corven-talk", "corven", 25, 7, "Prior Corven Hale");
  for (const [id, t, x, y] of [
    ["a1", "guard", 6, 19],
    ["a2", "listener", 8, 15],
    ["a3", "sealer", 15, 12],
    ["a4", "watcher", 20, 15],
    ["a5", "guard", 24, 11],
    ["a6", "listener", 17, 23]
  ])
    mob(m, id, t, x, y);
  props(m);
  for (const [x, y] of [
    [14, 12],
    [15, 12],
    [18, 12],
    [20, 12],
    [14, 17],
    [19, 27]
  ])
    m.props.push({ type: "shelf", x, y });
  C.MAPS.monastery = m;
  m = map("sanctum", "The Last Bell", 27, 27, "sanctum", { x: 13, y: 23 });
  room(m, 4, 4, 19, 17);
  room(m, 11, 20, 5, 6);
  path(m, 13, 22, 13, 17, 3);
  obj(m, "return", "exit", 13, 24, "Return to Bellhollow", { to: "village" });
  obj(m, "last-rest", "rest", 13, 22, "The final candle");
  for (let i = 0; i < 3; i++)
    obj(m, "saint-seal" + i, "seal", 7 + i * 6, 8 + i % 2 * 7, "Covenant seal", {
      boss: "saint"
    });
  mob(m, "boss-saint", "saint", 13, 9, { boss: true });
  props(m);
  m.props.push({ type: "bell", x: 13, y: 5 });
  C.MAPS.sanctum = m;
  m = map("cellar", "The Old Bakehouse", 16, 16, "crypt", { x: 8, y: 12 });
  room(m, 3, 3, 10, 11);
  obj(m, "return", "exit", 8, 13, "Return to Bellhollow", { to: "village" });
  obj(m, "flour-ledger", "flour", 6, 4, "Flour sacks and a torn ledger");
  for (let i = 0; i < 3; i++) mob(m, "rat" + i, "rat", 5 + i * 2, 7);
  m.props.push({ type: "crate", x: 4, y: 5 }, { type: "crate", x: 5, y: 5 });
  obj(m, "family-note", "lore", 11, 4, "A family\u2019s note", {
    title: "We did not steal it",
    text: "We moved the flour before the blood reached it. Two families are hiding beyond the yard. Please tell Nella. We left her the ledger."
  });
  props(m);
  C.MAPS.cellar = m;
  C.walkable = (m2, x, y) => {
    var _a;
    return ((_a = m2.grid[Math.floor(y)]) == null ? void 0 : _a[Math.floor(x)]) === 0;
  };
  C.route = function(m2, start, end) {
    const sx = Math.floor(start.x), sy = Math.floor(start.y), ex = Math.floor(end.x), ey = Math.floor(end.y);
    if (!C.walkable(m2, ex + 0.5, ey + 0.5)) return [];
    const key = (x, y) => y * m2.w + x, q = [[sx, sy]], seen = /* @__PURE__ */ new Map([[key(sx, sy), null]]);
    let at = 0;
    while (at < q.length) {
      const [x, y] = q[at++];
      if (x === ex && y === ey) {
        const out = [];
        let k = key(x, y);
        while (seen.get(k) !== null) {
          out.unshift({ x: k % m2.w + 0.5, y: Math.floor(k / m2.w) + 0.5 });
          k = seen.get(k);
        }
        return out;
      }
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (!seen.has(k) && C.walkable(m2, nx + 0.5, ny + 0.5)) {
          seen.set(k, key(x, y));
          q.push([nx, ny]);
        }
      }
    }
    return [];
  };
})();
