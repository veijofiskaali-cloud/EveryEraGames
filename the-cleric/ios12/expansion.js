"use strict";
(() => {
  const C = Cleric;
  C.bosses.candle = {
    name: "The Candle Eater",
    hp: 285,
    damage: 15,
    color: "#b59c68",
    xp: 105,
    phaseText: "Its prayer marks the ground. Step aside, then interrupt."
  };
  C.bosses.drowned = {
    name: "The Drowned Bellkeeper",
    hp: 390,
    damage: 17,
    color: "#859d93",
    xp: 125,
    phaseText: "Watch the rising circles. Break the drowned bindings."
  };
  Object.assign(C.ITEMS, {
    vigil_mace: {
      name: "Mace of the Last Vigil",
      slot: "weapon",
      tier: "relic",
      damage: 25,
      speed: 0.58,
      range: 1.6,
      desc: "Recovered from the ossuary. Its head bears the names of those who kept watch."
    },
    dawn_lantern: {
      name: "The Warden\u2019s Lantern",
      slot: "amulet",
      tier: "relic",
      health: 12,
      faith: 20,
      vision: 2,
      desc: "A steady light. Reveals more of the dungeon around its bearer."
    },
    drowned_shield: {
      name: "The Bellkeeper\u2019s Aegis",
      slot: "offhand",
      tier: "relic",
      armor: 4,
      faith: 10,
      desc: "A perfect guard leaves an additional protective ward."
    }
  });
  function make(id, name, w, h, theme, spawn) {
    return {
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
    };
  }
  function room(m2, x, y, w, h) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m2.grid[j][i] = 0;
    m2.rooms.push({ x, y, w, h });
    m2.props.push({ type: "torch", x: x + 0.5, y: y + 0.5 });
  }
  function link(m2, x, y, a, b) {
    for (let i = Math.min(x, a); i <= Math.max(x, a); i++)
      for (let t = 0; t < 2; t++) m2.grid[y + t][i] = 0;
    for (let j = Math.min(y, b); j <= Math.max(y, b); j++)
      for (let t = 0; t < 2; t++) m2.grid[j][a + t] = 0;
  }
  const object = (m2, id, type, x, y, label, extra = {}) => m2.objects.push({ id, type, x, y, label, ...extra });
  const enemy = (m2, id, type, x, y, boss = false) => m2.actors.push({ id, type, x, y, boss });
  let m = make("ossuary", "The Ossuary of Small Lights", 28, 26, "crypt", { x: 6, y: 22 });
  room(m, 3, 18, 8, 7);
  room(m, 3, 8, 8, 6);
  room(m, 15, 12, 9, 7);
  room(m, 17, 2, 9, 7);
  link(m, 6, 21, 6, 10);
  link(m, 6, 10, 18, 15);
  link(m, 18, 15, 21, 5);
  object(m, "return", "exit", 6, 23.5, "\u2191 Cemetery Crypt", { to: "crypt" });
  object(m, "ossuary-rest", "rest", 6, 18.7, "The last votive candle");
  for (const [id, x, y] of [
    ["votive-a", 5, 10],
    ["votive-b", 21, 17],
    ["votive-c", 24, 5]
  ])
    object(m, id, "votive", x, y, "A stolen votive candle");
  object(m, "ossuary-cache", "chest", 8, 12, "A mourner\u2019s offering", {
    items: ["silver_bell"],
    gold: 28
  });
  object(m, "ossuary-history", "lore", 16, 17, "Names on the wall", {
    title: "A light for each name",
    text: "We lit a candle for every person we could not bring home. The keeper took them one by one. The names remained in the dark."
  });
  for (const [id, t, x, y] of [
    ["o1", "guard", 7, 15],
    ["o2", "listener", 7, 10],
    ["o3", "sealer", 17, 14],
    ["o4", "shambler", 21, 13]
  ])
    enemy(m, id, t, x, y);
  enemy(m, "boss-candle", "candle", 22, 5.5, true);
  m.props.push(
    { type: "tomb", x: 4, y: 20 },
    { type: "tomb", x: 9, y: 9 },
    { type: "tomb", x: 24, y: 3 }
  );
  C.MAPS.ossuary = m;
  C.MAPS.crypt.objects.push({
    id: "ossuary-entry",
    type: "exit",
    x: 3.8,
    y: 15.5,
    label: "\u2193 Ossuary of Small Lights",
    to: "ossuary"
  });
  m = make("cistern", "The Drowned Cistern", 28, 28, "mill", { x: 6, y: 24 });
  room(m, 3, 20, 8, 7);
  room(m, 3, 10, 8, 6);
  room(m, 15, 10, 9, 8);
  room(m, 17, 2, 9, 7);
  link(m, 6, 23, 6, 12);
  link(m, 6, 12, 19, 13);
  link(m, 19, 13, 21, 5);
  object(m, "return", "exit", 6, 25, "\u2191 The Blood Mill", { to: "mill" });
  object(m, "cistern-rest", "rest", 6, 20.5, "A dry ledge");
  for (let i = 0; i < 3; i++)
    object(m, "drowned-seal" + i, "seal", 19 + i * 2.5, 4 + i % 2 * 3, "Drowned binding", {
      boss: "drowned"
    });
  object(m, "cistern-cache", "chest", 22, 15, "The ferryman\u2019s chest", {
    items: ["iron_coif"],
    gold: 32
  });
  object(m, "cistern-record", "lore", 4.5, 11.5, "The bellkeeper\u2019s register", {
    title: "Beneath the mill",
    text: "The old bellkeeper kept water from the village graves. Corven flooded his watchroom after the man refused the new covenant. The water remembers his refusal."
  });
  for (const [id, t, x, y] of [
    ["d1", "guard", 6, 17],
    ["d2", "shambler", 8, 13],
    ["d3", "sealer", 17, 12],
    ["d4", "listener", 22, 15],
    ["d5", "guard", 22, 10]
  ])
    enemy(m, id, t, x, y);
  enemy(m, "boss-drowned", "drowned", 22, 5.5, true);
  m.props.push({ type: "gear", x: 4, y: 22 }, { type: "gear", x: 24, y: 3 });
  C.MAPS.cistern = m;
  C.MAPS.mill.objects.push({
    id: "cistern-entry",
    type: "exit",
    x: 3.7,
    y: 13.7,
    label: "\u2193 Drowned Cistern",
    to: "cistern"
  });
  C.MAPS.forest.objects.push(
    { id: "badge-a", type: "badge", x: 5.5, y: 6, label: "A lost warden\u2019s badge" },
    { id: "badge-b", type: "badge", x: 23, y: 18, label: "A lost warden\u2019s badge" }
  );
  C.extendGame("interact", "expansion", function(next, o) {
    if (o && o.type === "votive" && !this.paused && Math.hypot(o.x - this.player.x, o.y - this.player.y) <= 3) {
      if (!this.flags[o.id]) {
        this.flag(o.id);
        this.reward("A small light recovered", "Return the three votive candles to Tomas.", 15);
      } else this.toast("The candle is safe", "It is already in your quest satchel.");
      return true;
    }
    if (o && o.type === "badge" && !this.paused && Math.hypot(o.x - this.player.x, o.y - this.player.y) <= 3) {
      if (!this.flags[o.id]) {
        this.flag(o.id);
        this.reward("A warden remembered", "Rowan will recognise this badge.", 15);
      } else this.toast("Badge recovered", "Show your finds to Rowan.");
      return true;
    }
    return next(o);
  });
  const oldKill = C.Game.prototype.kill;
  C.Game.prototype.kill = function(e) {
    oldKill.call(this, e);
    if (e.type === "candle") {
      this.flag("candleDefeated");
      this.acquire("vigil_mace");
      this.reward(
        "The lights are yours again",
        "The Candle Eater is defeated. Bring the candles to Tomas.",
        40
      );
    }
    if (e.type === "drowned") {
      this.flag("drownedDefeated");
      this.acquire("drowned_shield");
      this.reward(
        "A watch finally ended",
        "The bellkeeper is free. Tell Nella what happened below.",
        45
      );
    }
  };
  const originalDialogue = C.dialogue;
  C.dialogue = function(game, id, reply) {
    let d = originalDialogue(game, id, reply);
    if (!d) return d;
    const f = game.flags, add = (label, action) => d.options.push({ label, action });
    if (id === "tomas" && f.maraIntro && !f.votiveQuest)
      add("Ask about the missing votive candles.", () => {
        game.flag("votiveQuest");
        game.addNote(
          "The stolen votive candles",
          "Three votive candles were taken into the ossuary. Its stair is in the keeper\u2019s store on the first floor of the Cemetery Crypt. Return all three to Tomas."
        );
        game.reward("Small lights in the dark", "Search the ossuary beneath the Cemetery Crypt.", 15);
        return "Three candles, for three missing people. The thing below the crypt took them. The ossuary stair is in the keeper\u2019s store, on the first floor. Bring them back if you can.";
      });
    if (id === "tomas" && ["votive-a", "votive-b", "votive-c"].every((k) => f[k]) && !f.votivesReturned)
      add("Return the three votive candles.", () => {
        game.flag("votivesReturned");
        game.player.gold += 35;
        game.reward("The small lights return", "Three candles burn in the square again.", 45);
        return "They are small things. Tonight, small things are enough. I will light them where everyone can see them.";
      });
    if (id === "nella" && f.millOpen && !f.cisternQuest)
      add("Ask about the stairs below the pump hall.", () => {
        game.flag("cisternQuest");
        game.addNote(
          "The drowned watch",
          "A side stair in the first mill floor leads to the cistern. The old bellkeeper refused Corven\u2019s covenant. Find what remains of his watch."
        );
        game.reward("The drowned watch", "Descend beneath the mill\u2019s first hall.", 15);
        return "The old bellkeeper was drowned below the pump hall. He refused the new words. The side stair still leads down there. If anything of him remains, let him know someone remembers.";
      });
    if (id === "nella" && f.drownedDefeated && !f.waterRestored)
      add("The bellkeeper\u2019s watch is over.", () => {
        game.flag("waterRestored");
        game.player.gold += 40;
        game.reward("Clear water", "The village well runs clear again.", 45);
        return "I will open the clean-water gate. A well should give water, not carry a threat. You have given us that much back.";
      });
    if (id === "rowan" && f.forestOpen && !f.badgeQuest)
      add("Ask about the missing wardens.", () => {
        game.flag("badgeQuest");
        game.addNote(
          "The lost wardens",
          "Two wardens never returned. One reached Thalen\u2019s shrine, the other a supply camp in the Memory Hollows. Rowan asks for their badges."
        );
        game.reward("A light left burning", "Find both badges in the Rootbound Wood.", 15);
        return "Two of my people stayed behind. One near Thalen\u2019s shrine. One at the supply camp in the Memory Hollows. Bring me their badges if you find them. I will keep their lantern lit.";
      });
    if (id === "rowan" && f["badge-a"] && f["badge-b"] && !f.badgesReturned)
      add("Return the wardens\u2019 badges.", () => {
        game.flag("badgesReturned");
        game.acquire("dawn_lantern");
        game.reward("The warden\u2019s lantern", "A steady light is yours to carry.", 45);
        return "I know these marks. I will tell their families. Take the lantern. They would want the path ahead of you to be clear.";
      });
    return d;
  };
})();
