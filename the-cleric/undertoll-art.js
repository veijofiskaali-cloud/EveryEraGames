'use strict';
(() => {
  const C = Cleric,
    styles = C.DUNGEON_DRESSING;
  styles.areas.push(
    [/^ut_[1-3]$/, 'catacomb'],
    [/^ut_[4-6]$/, 'cistern'],
    // The First Casting: brick foundry halls (the mill's masonry) furnished by
    // the castingFloor plan in dungeon-dressing.js, never pews or shelves.
    [/^ut_1[0-2]$/, 'mill']
  );

  if (C.BIOME_AREAS) {
    C.BIOMES.undertollCaverns = {
      key: 'undertollCaverns',
      name: 'The Root Caverns',
      ground: [0, 0, 0],
      wall: [-4, 1, 5],
      moss: [43, 62, 49],
      weather: { kind: 'drip', n: 20, color: '#809c9a', size: 1, fall: 68, drift: 0 },
      grade: 'rgba(24,41,43,0.07)'
    };
    C.BIOMES.undertollCasting = {
      key: 'undertollCasting',
      name: 'The First Casting',
      ground: [10, -5, -12],
      wall: [22, -4, -12],
      moss: [53, 38, 29],
      indoor: { s: 0.21, t: 0.46, k: 0.5, c: [69, 42, 30] },
      weather: { kind: 'motes', n: 24, color: '#b5815e', size: 1.1, fall: -6, drift: 2 },
      grade: 'rgba(144,64,28,0.07)'
    };
    C.BIOME_AREAS.push(
      [/^ut_[1-3]$/, 'bone'],
      [/^ut_[4-6]$/, 'drowned'],
      [/^ut_[7-9]$/, 'undertollCaverns'],
      [/^ut_1[0-2]$/, 'undertollCasting']
    );
  }

  function dressCaverns(m) {
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
      wallSides = [[0, 1, 'y'], [1, 0, 'x'], [0, -1], [-1, 0]],
      seed = m.procedural.seed,
      ground = [], pieces = m.props.filter(p => p.kind === 'stalagmites');
    for (const [i, room] of m.rooms.entries()) {
      const edge = [];
      for (let y = room.y; y < room.y + room.h; y++)
        for (let x = room.x; x < room.x + room.w; x++) {
          const q = { x: x + 0.5, y: y + 0.5 };
          if (!C.canStand(m, q.x, q.y)) continue;
          for (const [dx, dy, run] of wallSides) {
            if (m.grid[y - dy]?.[x - dx] !== 1 || !C.canStand(m, q.x + dx, q.y + dy)) continue;
            edge.push({ ...q, run, dx, dy });
          }
        }
      const stair = m.objects.find(o => o.type === 'exit' &&
        o.x >= room.x && o.x < room.x + room.w && o.y >= room.y && o.y < room.y + room.h);
      if (stair) {
        const clear = p => C.canStand(m, p.x + 1.2, p.y + 0.6) &&
          m.actors.every(a => distance(a, p) > 5) &&
          [...m.props, ...m.objects].every(o => o === stair || distance(o, p) >= 1.75);
        const cut = edge.filter(p => p.run && clear(p)).sort((a, b) => distance(a, stair) - distance(b, stair))[0];
        if (cut) Object.assign(stair, { x: cut.x, y: cut.y, stairRun: cut.run });
      }
      const occupied = [m.spawn, ...m.objects, ...m.actors],
        ledges = edge.filter(p => occupied.every(o => distance(o, p) >= 2.1));
      if (!ledges.length) continue;
      const offset = (seed >>> 0) % ledges.length;
      for (let j = 0, placed = 0; j < ledges.length && placed < 5; j++) {
        const { x, y, dx, dy } = ledges[(j + offset) % ledges.length], p = { x, y };
        if (pieces.some(o => distance(o, p) < 3.4)) continue;
        const variant = seed + i * 29 + j;
        const kind = (i + placed) % 3 === 0 ? 'stalagmites' : 'stones';
        pieces.push({ type: 'dungeon', kind, x, y, tier: 0, seed: variant });
        const wet = { x: x + dx * 0.85, y: y + dy * 0.85 };
        if (occupied.every(o => distance(o, wet) > 1.4))
          ground.push({ ...wet, kind: (i + placed) % 3 === 2 ? 'moss' : 'puddle', seed: variant });
        placed++;
      }
    }
    m.props = m.props.filter(p => p.kind !== 'stalagmites').concat(pieces);
    m.dungeonArt = { style: 'cavern', pieces, flats: [], ground, lights: [], cells: new Set(), reverted: 0 };
  }

  C.dressUndertoll = function (m) {
    if (m.utTheme === 'caverns') {
      dressCaverns(m);
      return;
    }
    const d = m.dungeonArt;
    if (!d || d.reverted) return;
    // Reuse already placed furniture and its clearance. Dressings here only
    // change the painted prop and light, so the generator keeps its collision.
    const replace = (piece, kind) => {
      d.counts[piece.kind]--;
      d.counts[kind] = (d.counts[kind] || 0) + 1;
      piece.kind = kind;
    };
    if (m.utTheme === 'ossuary' && !d.counts.ossuary) {
      const tomb = d.pieces.find(p => p.kind === 'sarcophagus' && p.w * p.h === 2);
      if (tomb) replace(tomb, 'ossuary');
    }
    if (m.utTheme === 'cisterns') {
      const gear = m.props.find(p => p.type === 'gear');
      if (gear) Object.assign(gear, { type: 'dungeon', kind: 'sluice', tier: 0 });
      else {
        const pillar = d.pieces.find(p => p.kind === 'pillar');
        if (pillar) replace(pillar, 'sluice');
      }
    }
    if (m.utTheme === 'casting') {
      // Every furnace glows red. The hall plan's own ovens keep their place;
      // up to three braziers or candelabra become furnaces as well, and if a
      // floor still has fewer than two, posts or pillars are taken next.
      const glow = oven => {
        oven.lit = true;
        const light = d.lights.find(p => p.x === oven.x && p.y === oven.y);
        if (light) Object.assign(light, { kind: 'redEngine', r: 170, z: 12 });
        else d.lights.push({ kind: 'redEngine', x: oven.x, y: oven.y, r: 170, z: 12, tier: 0, seed: oven.seed });
      };
      for (const oven of d.pieces.filter(p => p.kind === 'oven')) glow(oven);
      const swap = kinds => d.pieces.filter(p => kinds.includes(p.kind) && p.w === 1 && p.h === 1);
      const furnaces = swap(['brazier', 'candelabrum']).slice(0, 3);
      const ovens = () => d.pieces.filter(p => p.kind === 'oven').length + furnaces.length;
      for (const p of swap(['post', 'pillar', 'drum'])) {
        if (ovens() >= 2) break;
        furnaces.push(p);
      }
      for (const furnace of furnaces) {
        replace(furnace, 'oven');
        glow(furnace);
        for (const [dx, dy] of [[0, 1], [1, 0], [1, 1]]) {
          const x = furnace.x + dx, y = furnace.y + dy;
          if (C.walkable(m, x, y))
            d.ground.push({ kind: 'engineSpill', x, y, dx, dy, seed: furnace.seed });
        }
      }
    }
  };
})();
