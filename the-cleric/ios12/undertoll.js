"use strict";
(() => {
  const C = Cleric, G = C.Game.prototype, floorCount = 12, waymarks = [4, 7, 10], preparation = {
    1: [5, 0, "Bring a shield and learn to guard."],
    4: [6, 75, "Upgrade armour and sidestep the hook."],
    7: [8, 100, "Keep Stun ready for the Bishop."],
    10: [10, 125, "Read rare finds and bring holy water."]
  }, entryId = "undertoll-stair", journalTitle = "The Undertoll", finalRoom = 4;
  const themes = [
    {
      id: "ossuary",
      name: "The Ossuary",
      template: "crypt_depths",
      rooms: ["Bone niches", "The name wall", "The bone stair", "Votive niches", "The sealed shelves", "The grave clock"],
      foes: [["shambler"], ["guard", "bone_brute"], ["listener", "grave_wisp"], ["sealer"]],
      floors: [
        ["The Bone Niches", "Each niche holds a bone and a name. The oldest name slates leave room for a household to refuse the bell\u2019s protection.", "Search the bone niches for the stair below."],
        ["The Shirt of Stone", "Empty grave clothes hang from the walls. The living pledged to mend them each winter, and the dead pledged to keep the names of those who refused.", "Pass the hanging grave clothes and find the Sexton\u2019s stair."],
        ["The Sexton\u2019s Ledger", "A single cut runs through the words \u201Cby their own will\u201D on every slate the Sexton has touched. The stair beyond his desk carries the sound of water.", "Break the Sexton\u2019s hold on the stair to the cisterns."]
      ]
    },
    {
      id: "cisterns",
      name: "The Drowned Cisterns",
      template: "mill_cells",
      rooms: ["The high-water stair", "The headrace", "The sluice walk", "The settling tanks", "The overflow", "The water gate"],
      foes: [["shambler", "hm_walker"], ["guard", "drowned_hauler"], ["listener", "hm_founder"], ["sealer", "pump_priest"]],
      floors: [
        ["The Blackwater Landing", "Clay pipes once carried water to quench the founders\u2019 moulds. Someone has bricked up their mouths from this side.", "Head past the blocked pipes to the sluice walk."],
        ["The Sluice Walk", "Water climbs the sluice boards at each toll. On the gatehouse wall a founder scratched the height it had reached on the day the covenant was recut.", "Follow the sluice walk to the stair above the weir."],
        ["The Mother\u2019s Weir", "The last regulator is wedged open with a grave marker. Behind it the water pours through a crack wide enough to take a man.", "Defeat the Sluice-Mother to reach the caverns under the weir."]
      ]
    },
    {
      id: "caverns",
      name: "The Root Caverns",
      template: "forest_roots",
      terrain: "cavern",
      rooms: ["The root stair", "The clay seam", "The root arch", "The split bedrock", "The wet hollow", "The buried bough"],
      foes: [["shambler", "thorn_crawler"], ["listener", "root_archer"], ["rat"], ["sealer"]],
      floors: [
        ["The Buried Orchard", "Roots have carried a line of boundary stones down into the clay. The stones mark the homes that stood here before Bellhollow had a bell.", "Follow the roots through the rock to the next stair."],
        ["The Split Bedrock", "The founders set their first mould on bedrock. A root has split the trial casting along the old inscription, leaving the word \u201Cconsent\u201D intact.", "Cross the split bedrock and find the stair to the Bishop\u2019s cavern."],
        ["The Bishop\u2019s Roots", "A crozier has grown into the roots. Beneath it, smoke from the casting pit rises through a cleft in the rock.", "Defeat the Rootbound Bishop to reach the foundry."]
      ]
    },
    {
      id: "casting",
      name: "The First Casting",
      template: "monastery",
      rooms: ["The ash stair", "The slag beds", "The mould store", "The bronze walk", "The cooling trench", "The charcoal vault"],
      foes: [["guard"], ["shambler", "penitent"], ["listener", "bell_acolyte"], ["fire"]],
      floors: [
        ["The Slag Beds", "The founders cast their first bell in this pit and sent its pattern to their abbey. A smear of bronze still holds the print of a founder\u2019s thumb.", "Cross the slag beds to the furnace hall stair."],
        ["The Furnace Hall", "The master\u2019s notes tell the caster to leave a space in the mould for a question. The space in the last mould was packed with clay.", "Find the stair below the furnaces to the casting pit."],
        ["The Casting Pit", "A bell of rough bronze hangs above the casting pit. Its lip still holds the question the founders learned to cast. Something beneath it has waited through every toll.", "Defeat the Unrung beneath the first bell."]
      ]
    }
  ];
  const bosses = {
    3: ["ut_sexton", "utSextonDefeated", "The Sexton"],
    6: ["ut_sluice_mother", "utSluiceMotherDefeated", "The Sluice-Mother"],
    9: ["ut_rootbound_bishop", "utRootboundBishopDefeated", "The Rootbound Bishop"],
    12: ["ut_unrung", "utUnrungDefeated", "The Unrung"]
  };
  for (const [type, , name] of Object.values(bosses)) C.bosses[type] = C.bosses[type] || { name };
  const idAt = (depth) => "ut_" + depth, floorIds = Array.from({ length: floorCount }, (_, i) => idAt(i + 1)), at = (m, i, dx = 0, dy = 0) => {
    const { x, y, w, h } = m.rooms[i];
    return { x: x + w / 2 + dx, y: y + h / 2 + dy };
  };
  for (const [i, id] of floorIds.entries()) {
    const depth = i + 1, theme = themes[Math.floor(i / 3)], [roomName, story, goal] = theme.floors[i % 3], [boss, completionFlag] = bosses[depth] || [], base = C.MAPS[depth === floorCount ? "sanctum" : theme.template], areaLevel = Math.round(4 + i * 14 / (floorCount - 1)), m = {
      ...base,
      id,
      theme: theme.terrain || base.theme,
      name: journalTitle + " \xB7 Depth " + depth + " \xB7 " + roomName,
      descent: true,
      depth,
      utTheme: theme.id,
      undertollThemeName: theme.name,
      undertollRoomName: roomName,
      dungeonGroup: "undertoll",
      floorNo: depth,
      floorCount,
      areaLevel,
      danger: areaLevel,
      completionFlag,
      goal,
      story,
      grid: base.grid.map((row) => row.slice()),
      ground: base.ground.map((row) => row.slice()),
      rooms: base.rooms.map((r) => ({ ...r })),
      connections: base.connections.map((edge) => edge.slice()),
      spawn: { ...base.spawn },
      props: [],
      objects: [],
      actors: [],
      sanctuaries: [],
      landmarks: []
    };
    const add = (id2, type, room, dx, dy, label, extra) => m.objects.push({ id: id2, type, ...at(m, room, dx, dy), label, ...extra });
    add(
      "return",
      "exit",
      0,
      0,
      3,
      depth === 1 ? "Ascend to the Oath Chamber" : "Ascend to depth " + i,
      { to: depth === 1 ? "crypt_oath" : idAt(i), routeRole: "back" }
    );
    add(
      id + "-rest",
      "rest",
      0,
      -3,
      -2,
      waymarks.includes(depth) ? "Waymark candle \xB7 Depth " + depth : "A sheltered pilgrim\u2019s candle"
    );
    m.sanctuaries.push({ ...at(m, 0, -3, -2), r: 4.5 });
    if (depth < floorCount)
      add("descent", "exit", finalRoom, 4, -4, "Descend to depth " + (depth + 1), {
        to: idAt(depth + 1),
        routeRole: "forward",
        ...boss && { requires: completionFlag, locked: "The guardian still holds this stair." }
      });
    add(id + "-cache", "chest", 6, -2, -2, "An Undertoll cache", {
      loot: true,
      items: [],
      gold: 12 + areaLevel * 3
    });
    add(id + "-lore", "lore", 7, -3, -1, "Words left behind", { title: m.name, text: story });
    const packRooms = [1, 2, 3, 5, 6, 7];
    if (!boss) packRooms.push(finalRoom);
    for (const [pack, room] of packRooms.entries()) {
      const count = pack === 2 ? 3 : 2;
      for (let j = 0; j < count; j++) {
        const [type, variant] = theme.foes[(i + pack + j) % theme.foes.length];
        m.actors.push({
          id: id + "-pack" + pack + "-" + j,
          type,
          variant,
          ...at(m, room, [-2, 1, 2][j], [0, -2, 2][j]),
          patrol: j === 0,
          elite: pack === 5 && j === 0
        });
      }
    }
    if (boss) {
      m.rooms[finalRoom].arena = true;
      m.actors.push({ id: "boss-" + boss, type: boss, boss: true, ...at(m, finalRoom) });
    }
    if (depth === floorCount) m.props.push({ type: "bell", ...at(m, finalRoom, 0, -5) });
    const names = [
      theme.name + " \xB7 " + theme.rooms[0],
      ...theme.rooms.slice(1, 4),
      roomName,
      ...theme.rooms.slice(4),
      "The candle recess"
    ];
    m.landmarks = names.map((name, room) => ({ id: id + "-room" + room, name, ...at(m, room) }));
    C.MAPS[id] = m;
  }
  const oath = C.MAPS.crypt_oath;
  const storyChapter = G.storyChapter;
  G.storyChapter = function() {
    const m = this.map;
    if (!(m == null ? void 0 : m.undertollThemeName)) return storyChapter == null ? void 0 : storyChapter.call(this);
    return (journalTitle + " \xB7 Depth " + m.depth + " \xB7 " + m.undertollThemeName).toUpperCase();
  };
  const objectiveBeforeUndertoll = G.objective;
  G.objective = function() {
    const base = objectiveBeforeUndertoll.call(this), m = this.map;
    if (!(m == null ? void 0 : m.undertollThemeName) || this.flags.trackedAdventure || (base == null ? void 0 : base.routeRole) !== "back") return base;
    const down = this.objects.find((o) => o.id === "descent" && o.type === "exit");
    if (!down) return base;
    if (down.requires && !this.flags[down.requires]) {
      const guardian = this.enemies.find((e) => e.boss && e.hp > 0);
      if (guardian) return guardian;
    }
    return down;
  };
  const areaQuest = G.areaQuest;
  G.areaQuest = function() {
    const m = this.map;
    if (!(m == null ? void 0 : m.undertollThemeName)) return areaQuest.call(this);
    const defeated = m.completionFlag && this.flags[m.completionFlag];
    return {
      title: m.undertollRoomName,
      hint: () => defeated ? m.depth === floorCount ? "The Unrung has fallen. Return to the Oath Chamber to begin another expedition." : "The guardian has fallen. Take the open stair to depth " + (m.depth + 1) + "." : m.goal,
      floor: m.depth,
      total: floorCount
    };
  };
  oath.objects.push({
    id: entryId,
    type: "exit",
    ...at(oath, finalRoom, -4.5, 1),
    label: "Descend \xB7 The Undertoll",
    to: idAt(1),
    routeRole: "forward",
    requires: "graveDefeated",
    locked: "The Grave Warden\u2019s oath seals this stair."
  });
  C.DUNGEONS.areas.push(...floorIds);
  const generate = C.DUNGEONS.generate;
  C.DUNGEONS.generate = function(id, ...args) {
    var _a;
    const m = generate.call(this, id, ...args);
    if (m.descent) {
      if (m.completionFlag) m.rooms[finalRoom].arena = true;
      (_a = C.dressUndertoll) == null ? void 0 : _a.call(C, m);
    }
    return m;
  };
  const mapForArea = G.mapForArea;
  G.mapForArea = function(id) {
    var _a;
    if (!((_a = C.MAPS[id]) == null ? void 0 : _a.descent)) return mapForArea.call(this, id);
    const run = this.flags.undertollExpedition || 0, key = id + ":" + run + ":2";
    if (!this.dungeonMaps.has(key)) {
      const seed = (this.dungeonRun.seed ^ Math.imul(run, 2654435769)) >>> 0;
      this.dungeonMaps.set(key, C.DUNGEONS.generate(id, seed, 2));
    }
    if (run && this.area === id) this.worldState().run = run;
    return this.dungeonMaps.get(key);
  };
  const loadArea = G.loadArea;
  G.loadArea = function(id, notify = true) {
    const result = loadArea.call(this, id, notify);
    if (!result || !this.map.descent) return result;
    const depth = this.map.depth, deepest = this.flags.undertollDeepest || 0, unlocked = this.flags.undertollWaymarks || [], newWaymark = waymarks.includes(depth) && !unlocked.includes(depth);
    if (depth > deepest) {
      const text = "The Undertoll: deepest depth " + depth + "/" + floorCount, note = this.notes.find((n) => n.title === journalTitle);
      if (note) note.text = text;
      else this.addNote(journalTitle, text);
      this.flags.undertollDeepest = depth;
    }
    if (newWaymark) {
      this.flags.undertollWaymarks = waymarks.filter((mark) => mark === depth || unlocked.includes(mark));
      const [level, waymarkXP, tip] = preparation[depth];
      this.gainXP(waymarkXP);
      if (notify) this.toast("Waymark lit \xB7 Depth " + depth + " \xB7 +" + waymarkXP + " XP", "Aim for level " + level + ". " + tip);
    }
    if (notify && (depth > deepest || newWaymark)) this.emit("save");
    return result;
  };
  const load = G.load;
  G.load = function(data) {
    if ((data == null ? void 0 : data.flags) && Object.hasOwn(data.flags, "undertollWaymarks")) {
      const saved = data.flags.undertollWaymarks;
      data = { ...data, flags: {
        ...data.flags,
        undertollWaymarks: waymarks.filter((mark) => Array.isArray(saved) && saved.includes(mark))
      } };
    }
    if (!load.call(this, data)) return false;
    for (const [depth, [boss, flag]] of Object.entries(bosses)) {
      const state = this.world[idAt(Number(depth))];
      if (state && (state.run || 0) === (this.flags.undertollExpedition || 0) && state.dead.includes("boss-" + boss)) {
        this.flags[flag] = true;
        if (Number(depth) === floorCount) this.flags.undertollCleared = true;
      }
    }
    return true;
  };
  function restart(g) {
    var _a;
    const awards = new Set(Object.values(C.SETPIECES || {}).map((s) => s.uniqueId));
    for (const id of floorIds) for (const d of ((_a = g.world[id]) == null ? void 0 : _a.drops) || []) {
      if (d.claimed || d.type !== "loot" || !awards.has(d.itemId) || !d.id.startsWith("loot:setpiece")) continue;
      const stash = g.storedItems();
      if (stash.includes(d.itemId) || g.inventory.includes(d.itemId)) continue;
      stash.push(d.itemId);
      g.toast("Relic saved in the pilgrim\u2019s chest", C.ITEMS[d.itemId].name);
    }
    for (const id of floorIds) delete g.world[id];
    for (const key of g.dungeonMaps.keys())
      if (floorIds.includes(key.split(":", 1)[0])) g.dungeonMaps.delete(key);
    for (const [, flag] of Object.values(bosses)) delete g.flags[flag];
    g.flags.undertollExpedition = (g.flags.undertollExpedition || 0) + 1;
    const purse = g.gravePurse;
    if (purse && floorIds.includes(purse.area)) {
      const m = g.mapForArea(purse.area);
      Object.assign(purse, { x: m.spawn.x, y: m.spawn.y });
      g.toast("Your grave purse was carried up", "It waits at the foot of the stair on depth " + C.MAPS[purse.area].depth + ".");
    }
  }
  const interact = G.interact;
  G.interact = function(o = this.nearest(), ...args) {
    const unlocked = this.flags.undertollWaymarks || [], cleared = this.flags.utUnrungDefeated;
    if (this.area !== oath.id || (o == null ? void 0 : o.id) !== entryId || !this.flags.graveDefeated || this.paused || Math.hypot(o.x - this.player.x, o.y - this.player.y) > 3 || !unlocked.length && !cleared) return interact.call(this, o, ...args);
    return this.offerChoice({
      title: journalTitle,
      text: "The old stair opens beneath the Oath Chamber. Danger rates the floor, not your required level. Lit waymarks recall the landings below.",
      options: [
        ...[1, ...unlocked].map((depth) => ({
          id: idAt(depth),
          label: "Descend to depth " + depth,
          detail: themes[Math.floor((depth - 1) / 3)].name + " \xB7 Level " + preparation[depth][0] + " suggested. " + preparation[depth][2]
        })),
        ...cleared ? [{
          id: "undertoll-restart",
          label: "Begin a new expedition",
          detail: "Start at depth 1 with fresh halls and guardians. Waymarks stay lit. Unclaimed guardian relics go to your chest."
        }] : []
      ],
      resolve: (choice) => {
        if (this.area !== oath.id || !this.flags.graveDefeated || Math.hypot(o.x - this.player.x, o.y - this.player.y) > 3) return;
        if (choice === "undertoll-restart") restart(this);
        this.sound("door");
        return this.loadArea(choice === "undertoll-restart" ? idAt(1) : choice);
      }
    });
  };
  const kill = G.kill;
  G.kill = function(enemy) {
    const [boss, flag] = this.map.descent ? bosses[this.map.depth] || [] : [], defeated = enemy.boss && enemy.type === boss && !this.worldState().dead.includes(enemy.id), result = kill.call(this, enemy);
    if (defeated && this.worldState().dead.includes(enemy.id)) {
      this.flag(flag);
      if (this.map.depth === floorCount) this.flag("undertollCleared");
      this.toast(
        this.map.depth === floorCount ? "The Undertoll is cleared" : "The lower stair is open",
        this.map.depth === floorCount ? "The Unrung has fallen. The way back is lit." : "The guardian\u2019s oath is broken."
      );
      this.emit("save");
    }
    return result;
  };
})();
