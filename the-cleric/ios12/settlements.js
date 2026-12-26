"use strict";
(() => {
  const C = Cleric;
  C.WORLD_REVISION = 3;
  const world = C.MAPS.village, oldWidth = world.w, oldHeight = world.h;
  world.previousSize = { w: oldWidth, h: oldHeight };
  world.w = 144;
  world.h = 128;
  world.grid = Array.from(
    { length: world.h },
    (_, y) => Array.from({ length: world.w }, (_2, x) => {
      var _a, _b;
      return (_b = (_a = world.grid[y]) == null ? void 0 : _a[x]) != null ? _b : 1;
    })
  );
  world.ground = Array.from(
    { length: world.h },
    (_, y) => Uint8Array.from({ length: world.w }, (_2, x) => {
      var _a, _b;
      return (_b = (_a = world.ground[y]) == null ? void 0 : _a[x]) != null ? _b : 0;
    })
  );
  world.actors = world.actors.filter((o) => !/^gate[123]$/.test(o.id));
  world.safeZones = [
    { x: 100, y: 34, w: 27, h: 20 },
    { x: 54, y: 52, w: 14, h: 14 }
  ];
  function carve(m2, x, y, w, h) {
    for (let j = Math.max(1, y); j < Math.min(m2.h - 1, y + h); j++)
      for (let i = Math.max(1, x); i < Math.min(m2.w - 1, x + w); i++) m2.grid[j][i] = 0;
  }
  function path(m2, points, width = 4) {
    var _a, _b;
    if (m2.id === "village") {
      m2.roads = m2.roads || [];
      m2.roads.push({ points, width: 3, surface: 2 });
    }
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
      for (let j = 0; j <= steps; j++) {
        const x = Math.round(a[0] + (b[0] - a[0]) * j / steps), y = Math.round(a[1] + (b[1] - a[1]) * j / steps);
        carve(m2, x - 2, y - 2, width + 1, width + 1);
        for (let yy = y - 1; yy <= y + 1; yy++)
          for (let xx = x - 1; xx <= x + 1; xx++)
            if (((_b = (_a = m2.ground) == null ? void 0 : _a[yy]) == null ? void 0 : _b[xx]) !== void 0) m2.ground[yy][xx] = 2;
      }
    }
  }
  function object(m2, id, type, x, y, label, extra = {}) {
    m2.objects.push({ id, type, x, y, label, ...extra });
  }
  function landmark(m2, id, name, x, y) {
    m2.landmarks.push({ id, name, x, y });
    object(m2, "sign-" + id, "sign", x, y, name, {
      text: name + ". Roads connect this place to Bellhollow and Riverford."
    });
  }
  function building(m2, x, y, w, h, kind = "house") {
    carve(m2, x - 2, y - 2, w + 5, h + 5);
    m2.props.push({ type: "building", kind, x, y, w, h });
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m2.grid[j][i] = 1;
  }
  function group(m2, id, x, y, types) {
    for (let i = 0; i < types.length; i++) {
      const px = x + [0, 2, -1, 1][i % 4] + 0.5, py = y + [0, 1, 2, -2][i % 4] + 0.5;
      if (C.walkable(m2, px, py))
        m2.actors.push({
          id: id + "-" + i,
          type: types[i],
          x: px,
          y: py,
          roamer: true,
          patrol: !["listener", "fire", "sealer"].includes(types[i])
        });
    }
  }
  const districts = [
    { id: "riverford", name: "Riverford", x: 101, y: 31, w: 33, h: 25 },
    { id: "hillwatch", name: "Hillwatch outpost", x: 105, y: 5, w: 29, h: 19 },
    { id: "sedgefen", name: "The Sedgefen", x: 101, y: 67, w: 37, h: 31 },
    { id: "old-quarry", name: "The old stone quarry", x: 65, y: 96, w: 37, h: 25 },
    { id: "pilgrim-way", name: "The pilgrim\u2019s way", x: 30, y: 98, w: 27, h: 24 },
    { id: "crofter-fields", name: "The crofters\u2019 fields", x: 5, y: 94, w: 20, h: 24 }
  ];
  for (const r of districts) {
    carve(world, r.x, r.y, r.w, r.h);
    world.rooms.push(r);
    landmark(world, r.id, r.name, r.x + 4, r.y + 5);
  }
  for (let y = 5; y < 121; y++) {
    const x = 94 + Math.round(Math.sin(y * 0.08) * 2);
    for (let i = x - 1; i <= x + 1; i++) {
      world.grid[y][i] = 2;
      world.ground[y][i] = 3;
    }
  }
  path(
    world,
    [
      [70, 40],
      [85, 40],
      [112, 44]
    ],
    5
  );
  path(
    world,
    [
      [112, 44],
      [117, 14]
    ],
    5
  );
  path(
    world,
    [
      [112, 44],
      [118, 83],
      [82, 110],
      [43, 110],
      [14, 107]
    ],
    5
  );
  path(
    world,
    [
      [44, 75],
      [43, 110]
    ],
    5
  );
  path(
    world,
    [
      [16, 72],
      [14, 107]
    ],
    4
  );
  path(
    world,
    [
      [70, 67],
      [82, 110]
    ],
    4
  );
  path(
    world,
    [
      [113, 88],
      [132, 110],
      [82, 110]
    ],
    4
  );
  carve(world, 54, 52, 15, 13);
  building(world, 58, 54, 5, 4);
  object(world, "inn-door", "exit", 63.8, 57.5, "The Wayfarer\u2019s Rest", { to: "inn" });
  landmark(world, "wayfarer-inn", "The Wayfarer\u2019s Rest", 64, 60);
  building(world, 122, 36, 5, 4);
  building(world, 106, 46, 4, 4);
  building(world, 123, 8, 4, 4);
  building(world, 126, 76, 4, 4);
  object(world, "riverford-candle", "rest", 112, 48, "Riverford\u2019s lantern");
  object(world, "pilgrim-candle", "rest", 43, 113, "The pilgrim\u2019s shelter");
  object(world, "marsh-candle", "rest", 120, 87, "The herbalist\u2019s candle");
  object(world, "quarry-door", "exit", 92, 102, "The quarry burial chambers", { to: "quarry" });
  object(world, "fen-door", "exit", 131, 88, "The sunken archive", { to: "marshvault" });
  object(world, "pilgrim-history", "lore", 47, 109, "An older pilgrim\u2019s vow", {
    title: "The road before the bell",
    text: "We gave shelter before we built a chapel. No pilgrim was asked which god listened. Auren\u2019s oldest vow was a bed, a meal, and a road kept open."
  });
  for (const [id, x, y, types] of [
    ["quarry-road", 72, 101, ["guard", "shambler", "shambler"]],
    ["quarry-east", 98, 114, ["guard", "listener", "shambler"]],
    ["fen-west", 105, 76, ["shambler", "sealer", "shambler"]],
    ["fen-east", 134, 94, ["guard", "listener", "shambler"]],
    ["fen-road", 125, 105, ["shambler", "shambler", "guard"]],
    ["old-croft", 18, 114, ["shambler", "shambler"]],
    ["north-watch", 130, 21, ["guard", "guard"]],
    ["pilgrim-edge", 53, 119, ["shambler", "listener"]]
  ])
    group(world, id, x, y, types);
  for (const r of districts) {
    world.props.push(
      { type: "torch", x: r.x + 2, y: r.y + 2 },
      { type: "tree", x: r.x + r.w - 2, y: r.y + 1, seed: r.x }
    );
    if (r.id !== "riverford")
      object(world, "cache-" + r.id, "chest", r.x + r.w - 5, r.y + r.h - 4, "A traveller\u2019s cache", {
        gold: 30,
        items: []
      });
  }
  for (let y = 7; y < 123; y += 5)
    for (let x = 90; x < 141; x += 5) {
      if (world.grid[y][x] === 1 && [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ].some(([a, b]) => C.walkable(world, x + a, y + b)))
        world.props.push({ type: "tree", x: x + 0.5, y: y + 0.5, seed: x + y });
    }
  const people = [
    [
      "ivo",
      "Ivo Fen",
      "Innkeeper \xB7 the Wayfarer\u2019s Rest",
      0,
      "The road is long enough without asking travellers to sleep in the rain. Take a seat. There is no toll for a quiet minute.",
      "inn",
      8,
      7
    ],
    [
      "elian",
      "Elian Vale",
      "Archivist \xB7 the chapel yard",
      1,
      "A map tells you where someone went. Its missing corners tell you where they were afraid to go.",
      "village",
      42,
      32
    ],
    [
      "sera",
      "Sera Thorn",
      "Beekeeper \xB7 the abandoned orchard",
      2,
      "The bees came back before the people did. I trust them to know when a place is worth saving.",
      "village",
      68,
      63
    ],
    [
      "branna",
      "Branna Holt",
      "Ferrymaster \xB7 Riverford",
      3,
      "Bridges, a ferry, and a river that takes no notice of our troubles. Cross while the lamps are lit.",
      "village",
      113,
      43
    ],
    [
      "ansel",
      "Ansel Reed",
      "Hermit \xB7 the pilgrim\u2019s way",
      4,
      "There were people on this road before the bell. Sit long enough and you will remember what a village is for.",
      "village",
      42,
      111
    ],
    [
      "petra",
      "Petra Vale",
      "Stone mason \xB7 the old quarry",
      5,
      "We cut the stone for the chapel here. We stopped when the old burial chamber opened beneath the face.",
      "village",
      82,
      111
    ],
    [
      "ysra",
      "Wenna Fen",
      "Herbalist \xB7 the Sedgefen",
      6,
      "Keep to the dry stones. The old archive sank because its keepers trusted the floor more than the water.",
      "village",
      118,
      83
    ],
    [
      "garran",
      "Garran Dusk",
      "Watch captain \xB7 Hillwatch",
      7,
      "The village is safe. The roads are another matter. We keep the lamps burning for whoever is still trying to reach us.",
      "village",
      116,
      14
    ]
  ];
  for (const [id, name, role, frame, intro, area, x, y] of people) {
    C.NPCS[id] = {
      name,
      role,
      intro,
      color: "#7d8064",
      face: "#c5ad8b",
      hair: "#5b4e38",
      art: { atlas: "villagers", frame }
    };
    if (area === "village") {
      carve(world, x - 2, y - 2, 5, 5);
      world.actors.push({ id, type: "npc", npc: id, x, y });
      world.safeZones.push({ x: x - 6, y: y - 6, w: 12, h: 12 });
    }
  }
  world.actors = world.actors.filter(
    (o) => o.type === "npc" || !world.safeZones.some((r) => o.x >= r.x && o.x < r.x + r.w && o.y >= r.y && o.y < r.y + r.h)
  );
  function makeMap(id, name, w, h, theme, spawn) {
    return {
      id,
      name,
      w,
      h,
      theme,
      spawn,
      grid: Array.from({ length: h }, () => Array(w).fill(1)),
      ground: Array.from({ length: h }, () => new Uint8Array(w).fill(1)),
      objects: [],
      actors: [],
      props: [],
      rooms: [],
      landmarks: []
    };
  }
  function room(m2, x, y, w, h) {
    carve(m2, x, y, w, h);
    m2.rooms.push({ x, y, w, h });
    m2.props.push(
      { type: "torch", x: x + 1, y: y + 1 },
      { type: "torch", x: x + w - 2, y: y + h - 2 }
    );
  }
  let m = makeMap("inn", "The Wayfarer\u2019s Rest", 24, 22, "monastery", { x: 12, y: 18 });
  m.safeEntire = true;
  room(m, 2, 2, 20, 18);
  object(m, "return", "exit", 12, 19, "Return to Bellhollow", { to: "village" });
  object(m, "inn-fire", "rest", 5, 6, "The common-room hearth");
  m.actors.push({ id: "ivo", type: "npc", npc: "ivo", x: 8, y: 7 });
  for (const [x, y] of [
    [15, 6],
    [16, 6],
    [15, 11],
    [16, 11],
    [6, 14]
  ]) {
    m.props.push({ type: "crate", x, y });
    m.grid[y][x] = 1;
  }
  object(m, "inn-register", "lore", 19, 5, "The guest book", {
    title: "An open door",
    text: "The same promise appears beside three generations of signatures: a bed for the weary, a meal for the hungry, and no questions at the door."
  });
  C.MAPS.inn = m;
  m = makeMap("quarry", "The Quarry Burial Chambers", 42, 40, "crypt", { x: 7, y: 34 });
  room(m, 3, 29, 11, 9);
  room(m, 3, 15, 13, 10);
  room(m, 22, 15, 15, 11);
  room(m, 25, 3, 14, 9);
  path(
    m,
    [
      [8, 33],
      [9, 20],
      [28, 20],
      [31, 8]
    ],
    4
  );
  path(
    m,
    [
      [12, 20],
      [14, 6],
      [28, 6]
    ],
    3
  );
  object(m, "return", "exit", 7, 35, "Return to the quarry", { to: "village" });
  object(m, "quarry-candle", "rest", 7, 30, "The stonecutters\u2019 candle");
  object(m, "quarry-survey", "parcel", 35, 5, "A survey map sealed in wax", {
    flag: "surveyQuarry"
  });
  object(m, "quarry-hoard", "chest", 34, 23, "The mason\u2019s coffer", {
    gold: 55,
    items: ["iron_coif"]
  });
  for (const [id, x, y, t] of [
    ["q1", 8, 23, ["guard", "shambler"]],
    ["q2", 12, 17, ["shambler", "listener"]],
    ["q3", 27, 22, ["guard", "sealer", "shambler"]],
    ["q4", 30, 14, ["guard", "shambler"]],
    ["q5", 14, 8, ["listener", "shambler"]]
  ])
    group(m, id, x, y, t);
  C.bosses.quarry = {
    name: "The Stonebound Warden",
    hp: 420,
    damage: 17,
    xp: 140,
    color: "#9b9a80",
    phaseText: "Break the burial seals. Strike after the stonebound mace falls."
  };
  m.actors.push({ id: "boss-quarry", type: "quarry", boss: true, x: 32, y: 7 });
  for (let i = 0; i < 3; i++)
    object(m, "quarry-seal" + i, "seal", 27 + i * 4, 5 + i % 2 * 4, "A stone burial seal", {
      boss: "quarry"
    });
  landmark(m, "stonecutters", "The stonecutters\u2019 hall", 7, 20);
  C.MAPS.quarry = m;
  m = makeMap("marshvault", "The Sunken Archive", 44, 42, "mill", { x: 7, y: 35 });
  room(m, 3, 30, 12, 10);
  room(m, 3, 14, 14, 11);
  room(m, 24, 15, 16, 11);
  room(m, 25, 3, 15, 9);
  path(
    m,
    [
      [8, 34],
      [9, 19],
      [31, 20],
      [32, 7]
    ],
    4
  );
  path(
    m,
    [
      [10, 19],
      [11, 6],
      [31, 7]
    ],
    3
  );
  object(m, "return", "exit", 7, 37, "Return to the Sedgefen", { to: "village" });
  object(m, "archive-candle", "rest", 8, 31, "A dry archivist\u2019s ledge");
  object(m, "marsh-survey", "parcel", 36, 6, "The second survey folio", { flag: "surveyMarsh" });
  object(m, "marsh-box", "chest", 37, 23, "A watertight strongbox", {
    gold: 65,
    items: ["reed_shield"]
  });
  object(m, "marsh-testimony", "lore", 9, 6, "A keeper\u2019s last entry", {
    title: "The names we kept",
    text: "The prior asked us to erase the names of those who refused his covenant. We moved the records below the ferry house. Water took the building. It did not take the names."
  });
  for (const [id, x, y, t] of [
    ["v1", 9, 26, ["shambler", "guard"]],
    ["v2", 11, 18, ["listener", "sealer", "shambler"]],
    ["v3", 27, 21, ["guard", "shambler", "listener"]],
    ["v4", 33, 13, ["guard", "sealer"]],
    ["v5", 30, 7, ["listener", "shambler"]],
    ["v6", 12, 8, ["guard", "shambler"]]
  ])
    group(m, id, x, y, t);
  landmark(m, "drowned-books", "The drowned records", 31, 20);
  C.MAPS.marshvault = m;
  C.ITEMS.survey_medallion = {
    name: "The Wayfinder\u2019s Medallion",
    slot: "amulet",
    tier: "rare",
    health: 12,
    faith: 15,
    desc: "A small compass engraved with the roads between two villages."
  };
  C.ITEMS.stonebound_mace = {
    name: "Stonebound Mace",
    slot: "weapon",
    tier: "relic",
    damage: 27,
    speed: 0.68,
    range: 1.65,
    desc: "The quarry keeper\u2019s iron mace, restored to a living hand."
  };
  const safeBefore = C.safeAt;
  C.safeAt = (map, x, y) => map.safeEntire || safeBefore(map, x, y) || map.id === "village" && map.safeZones.some((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
  const migrateBefore = C.migrateWorldSave;
  C.migrateWorldSave = function(save) {
    if ((save.worldRevision || 0) >= 3) return save;
    const rev = save.worldRevision || 0, s = rev < 2 ? migrateBefore(save) : JSON.parse(JSON.stringify(save));
    if (rev === 2 && s.world.village) {
      s.world.village.seen = (s.world.village.seen || []).map(
        (i) => Math.floor(i / oldWidth) * world.w + i % oldWidth
      );
    }
    s.flags.gateSaved = true;
    s.flags.peacefulArrival = true;
    s.worldRevision = 3;
    return s;
  };
  C.extendGame("interact", "settlements", function(next, o) {
    if ((o == null ? void 0 : o.type) === "parcel" && !this.paused && Math.hypot(o.x - this.player.x, o.y - this.player.y) <= 3) {
      if (!this.flags[o.flag]) {
        this.flag(o.flag);
        this.addNote(o.label, "Elian at the chapel can restore this survey map.");
        this.reward("A lost map recovered", "Show both folios to Elian at the chapel.", 20);
      } else this.toast("The folio is safe", "It is already recorded in your journal.");
      return true;
    }
    return next(o);
  });
  const killBefore = C.Game.prototype.kill;
  C.Game.prototype.kill = function(e) {
    killBefore.call(this, e);
    if (e.type === "quarry") {
      this.flag("quarryWardenDefeated");
      this.acquire("stonebound_mace");
      this.reward(
        "The quarry falls silent",
        "Tell Petra and Garran the burial keeper is free.",
        45
      );
    }
  };
  const objectiveBefore = C.Game.prototype.objective;
  C.Game.prototype.objective = function() {
    if (this.area === "inn" && !this.flags.innWelcome) return this.npcs.find((o) => o.npc === "ivo");
    if (this.area === "marshvault" && !this.flags.surveyMarsh)
      return this.objects.find((o) => o.type === "parcel");
    if (this.area === "quarry" && this.flags.quarryWardenDefeated && !this.flags.surveyQuarry)
      return this.objects.find((o) => o.type === "parcel");
    return objectiveBefore.call(this);
  };
  const dialogueBefore = C.dialogue;
  C.dialogue = function(g, id, reply) {
    const d = dialogueBefore(g, id, reply);
    if (!d) return d;
    const f = g.flags, add = (label, action) => d.options.push({ label, action });
    if (id === "ivo") {
      add("Ask for a place to rest.", () => {
        g.flag("innWelcome");
        g.player.hp = g.maxHP();
        g.player.faith = g.maxFaith();
        g.emit("save");
        return "The hearth is yours. Rest here, and speak to Mara at the chapel before you take the cemetery stair.";
      });
      add(
        "Who still travels these roads?",
        () => "Branna keeps Riverford\u2019s crossings open. Petra stays at the quarry. Wenna knows the dry paths through the fen. Each of them has kept someone alive this week."
      );
    }
    if (id === "elian" && !f.surveyQuest)
      add("Ask about the missing survey maps.", () => {
        g.flag("surveyQuest");
        g.addNote(
          "The lost survey maps",
          "Two folios went missing: one in the quarry burial chambers and one in the sunken archive east of Riverford. Return both to Elian."
        );
        g.reward(
          "Roads worth remembering",
          "Find the two survey folios in the quarry and the fen.",
          15
        );
        return "One folio went with the stonecutters. The other stayed in the ferry archive when it sank. Bring both back. The roads on those pages still lead to living people.";
      });
    if (id === "elian" && f.surveyQuarry && f.surveyMarsh && !f.surveyReturned)
      add("Return both recovered survey folios.", () => {
        g.flag("surveyReturned");
        g.acquire("survey_medallion");
        g.player.gold += 50;
        g.reward(
          "The roads are remembered",
          "Elian restores the survey. The wayfinder\u2019s medallion is yours.",
          60
        );
        return "These marks were made by people walking home. I will make copies for both villages. Take the medallion. You have earned the right to choose your next road.";
      });
    if (id === "sera") {
      add(
        "Ask about the people beyond the orchard.",
        () => "Follow the east road across the bridge to Riverford. Branna knows every crossing. South of her village, Wenna keeps a lamp above the marsh."
      );
      add(
        "How do you keep the hives alive?",
        () => "Smoke, clean water, and a place the wind cannot reach. Small work, repeated every morning. It serves us better than promises from the prior."
      );
    }
    if (id === "branna") {
      add(
        "Ask for directions through Riverford.",
        () => "The northern road climbs to Garran\u2019s watch. The south road reaches Wenna in the fen. The old stonecutters\u2019 track turns west to Petra. The bridges are open to you."
      );
      add(
        "Ask what happened to the old archive.",
        () => "The water came through the cellar wall. The keepers saved people first and books second. Some records stayed dry in the upper vault. Elian would know what was lost."
      );
    }
    if (id === "ansel") {
      add(
        "Ask about the pilgrim\u2019s shelter.",
        () => "No oath is needed here. Use the candle when you need it. If you fall on the road, its light will guide you back."
      );
      add(
        "What was the covenant before Corven?",
        () => "A promise between people who could refuse one another. Ask yourself who still has the right to say no. You will find the altered word soon enough."
      );
    }
    if ((id === "petra" || id === "garran") && !f.quarryQuest)
      add("Ask about the burial chamber beneath the quarry.", () => {
        g.flag("quarryQuest");
        g.addNote(
          "The stonebound keeper",
          "Petra and Garran ask you to free the keeper beneath the old quarry. The entrance lies at the north-east corner of the quarry."
        );
        g.reward("The stonebound keeper", "Descend into the quarry burial chambers.", 15);
        return id === "garran" ? "The quarry road has been shut since the bell changed. Petra\u2019s people ran. The burial stair is at the north-east edge of the quarry. Break the three old seals, then let the keeper rest." : "The keeper rose when the bell changed. Our people left their tools and ran. The burial stair is at the north-east edge of the quarry. Break the three old seals, then let the keeper rest.";
      });
    if ((id === "petra" || id === "garran") && f.quarryWardenDefeated && !f.quarryReported)
      add("The burial keeper is at rest.", () => {
        g.flag("quarryReported");
        g.player.gold += 45;
        g.reward("A road made safe", "The stonecutters can return to their work.", 55);
        return id === "garran" ? "Then the quarry road is open. I will send word to Petra. Thank you." : "We will carry the names back before we carry another stone. Thank you. There is work here again, and a reason to come home.";
      });
    if (id === "ysra") {
      add(
        "Ask how to cross the fen.",
        () => "Watch the reeds. Where they bend against the current, the stones hold. The sunken archive is east of my shelter. Rest at my candle before going below."
      );
      add(
        "Ask about her herbs.",
        () => "Feverfew for the head, willow for the pain, clean linen for the wound. Keep your healing prayer. Keep the linen as well."
      );
    }
    return d;
  };
})();
