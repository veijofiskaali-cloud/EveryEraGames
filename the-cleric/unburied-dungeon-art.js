'use strict';
// Landmark scenery sits over the furnished map. The original dressing cells
// still govern walking and suppress the wall painter, including in old saves.
(() => {
  const C = Cleric;
  const rooms = {
    ub_cellar: ['bins', 'seeds', 'farmStair', 'cellarDoor', 'furrows', 'threshing'],
    ub_bandit: ['wagonYard', 'splitCrates', 'badges', 'axle', 'reaver', 'strongbox'],
    ub_grove: ['warden', 'ring', 'gallery', 'groveMouth', 'boundary', 'heart'],
    ub_fort: ['guardroom', 'relief', 'armoury', 'gatehouse', 'parade', 'marshal'],
    ub_catacombs: ['niches', 'rolls', 'shelves', 'catStair', 'ossuary', 'registrar'],
    ub_court: ['witness', 'clerks', 'archive', 'courtStair', 'claims', 'judgment'],
    ub_sunken: ['lane', 'keeper', 'chapel', 'floodLine', 'yard', 'crossing'],
    ub_ship: ['berths', 'chart', 'hold', 'gangway', 'mast', 'captain'],
  };
  // Short, walkable compositions scaled to the generated landmarks, with
  // headroom around exits and interactables rather than fixed template cells.
  const sets = {
    bins: [['bin', -2, -1], ['bin', .4, -2], ['bin', 2.2, -1], ['sacks', -2.1, 1]],
    seeds: [['seedRack', 0, -2], ['sacks', -2.4, -.5], ['bin', 2, -.8], ['sacks', 2.7, 1.3]],
    farmStair: [['bin', -1.6, -1.7], ['sacks', 1.8, -.4]],
    cellarDoor: [['seedRack', -1.8, -2.3], ['bin', 1.8, -1.4], ['sacks', -2.5, .9]],
    furrows: [['bin', -2, -1.5], ['sacks', 2, 1.3]],
    threshing: [['thresh', 1, -1.6], ['sacks', 2, 1.7], ['bin', -2.4, -1.6]],
    wagonYard: [['wagon', -2, -1.6], ['wagon', 2, -1.7, 1], ['split', 1.8, 1.9]],
    splitCrates: [['split', -2, -1.4], ['split', 1.3, -1.9, 1], ['split', 2.6, .6, 2]],
    badges: [['badgePile', 0, -1.2], ['split', 2, -2.7], ['wagon', -2.3, -1.9, 2]],
    axle: [['wagon', -2, -1.9, 2], ['split', 1.9, -1.1]],
    reaver: [['split', -1.8, -2.2], ['wagon', 2, -1.7, 1], ['badgePile', 1.9, 1.6]],
    strongbox: [['pit', 0, -1.6], ['split', -2.8, -1.4], ['split', 2.6, -2.3]],
    warden: [['stump', -2, -1.7], ['roots', 1.4, -1.7], ['stump', 2.7, .3, 2]],
    gallery: [['roots', -2, -2], ['roots', 0, -2.8, 1], ['roots', 2, -1.9, 2], ['roots', 2.3, 1.4]],
    groveMouth: [['roots', -2.3, -1.4], ['stump', 1.5, -1.5], ['stump', -1.7, 1.5, 2]],
    boundary: [['roots', -2.2, -1.6], ['boundarySlab', 1, -1.9], ['roots', 2.7, .3, 1]],
    heart: [['heart', 0, -2.1], ['roots', -2.7, -1.4], ['roots', 2.6, -1, 1]],
    guardroom: [['bunk', -2, -1.8], ['bunk', .1, -2.5], ['rack', 2.1, -1.4]],
    relief: [['relief', 0, -1.9], ['bunk', -2.4, -.6], ['rack', 2.1, -1]],
    armoury: [['rack', -2, -1.6], ['rack', 1, -2.3, 1], ['bench', 2, 1.1]],
    gatehouse: [['rack', -2, -1.8], ['bunk', 1.8, -1.7]],
    parade: [['standard', -2, -1.5], ['standard', 0, -2.4, 1], ['standard', 2, -1.5, 2]],
    marshal: [['standard', -2.1, -1.5], ['relief', 0, -2.4], ['rack', 2.5, -1.9, 1]],
    niches: [['niches', -2.2, -1.8], ['niches', 1, -2, 1], ['urns', 2, 1.2]],
    rolls: [['rollRack', -2, -1.8], ['rollRack', 1.1, -2.4], ['registry', 1.5, .9]],
    shelves: [['niches', -2.2, -1.4], ['urns', 0, -1.6], ['urns', 2.1, .4]],
    catStair: [['niches', -2, -2.1], ['urns', 2, -1.7]],
    ossuary: [['niches', -2, -2.3, 2], ['niches', 1.8, -2.1, 1], ['urns', 2.5, .5]],
    registrar: [['registry', 0, -2.1], ['rollRack', -2.8, -1.5], ['niches', 2.5, -1.6, 2]],
    witness: [['bench', -2.1, -1.6], ['bench', 0, -2.3, 1], ['bench', 2, -1.7], ['bench', 1.9, .8]],
    clerks: [['registry', -2, -1.4], ['registry', 1, -2.2, 1], ['rollRack', 2.3, .5]],
    archive: [['rollRack', -2.2, -1.7], ['rollRack', 1.4, -2.2, 1], ['registry', 2, 1.4]],
    courtStair: [['standard', -2, -1.5, 1], ['bench', 2, -1.7]],
    claims: [['claims', -2.3, -1.7], ['claims', .2, -2.2, 1], ['claims', 2.5, -1.4, 2]],
    judgment: [['seat', 0, -2.7], ['bench', -2.7, -.7], ['bench', 2.6, -.9, 1], ['standard', -2.5, -2.3, 1]],
    lane: [['sunkRoof', -2.4, -1.1], ['stilt', 1.8, -1.6], ['sunkRoof', 2.1, .9, 1]],
    keeper: [['keeper', 0, -2.3], ['piles', -2.9, -.6], ['sunkRoof', 2.4, 1.4, 2]],
    chapel: [['gable', .1, -2.3], ['sunkRoof', -3, -.4], ['piles', 2.8, -1.2]],
    floodLine: [['stilt', -1.9, -2.1], ['piles', 1.7, -1.4], ['sunkRoof', 2.7, .9]],
    yard: [['sunkRoof', -2.2, -1.7], ['sunkRoof', 1, -2.5, 1], ['piles', 2.5, .7]],
    crossing: [['piles', -2.6, -1.7], ['piles', 2.7, -1], ['stilt', -2.3, 1.4], ['stilt', 2.2, 1.6, 2]],
    berths: [['bunk', -2.4, -1.4], ['bunk', .1, -2.1], ['bunk', 2.4, -1.4, 1], ['shipRib', -3.1, -3.3]],
    chart: [['chart', 0, -1.9], ['shipRib', -2.7, -1.9], ['cargo', 2.2, -1.5]],
    hold: [['cargo', -2.5, -1.5], ['cargo', 0, -2.2, 1], ['cargo', 2.1, -1.3, 2], ['shipRib', -3.1, -2.9], [
      'shipRib',
      2.6,
      1,
      1,
    ]],
    gangway: [['shipRib', -2.2, -2.1], ['shipRib', 2.4, -1.6, 1], ['cargo', 2.4, 1]],
    mast: [['mast', 0, -1.8], ['shipRib', -2.7, -1.2], ['cargo', 2.3, -1.9]],
    captain: [['helm', 0, -2.3], ['shipRib', -2.7, -1], ['chart', 2.4, -1.1], ['cargo', -2.2, 1.3]],
  };
  // The disabled pieces keep their reserved cells. An anchor with a real
  // footprint gets scenery from the new scene so a solid cell stays visible.
  const replaced = {
    ub_cellar: { pillar: 'bin', sarcophagus: 'bin', altar: 'bin', pew: 'bench' },
    ub_bandit: {
      pillar: 'split',
      post: 'split',
      millstone: 'split',
      cart: 'wagon',
      crates: 'split',
      barrel: 'split',
    },
    ub_grove: {},
    ub_fort: { pillar: 'rack', sarcophagus: 'bench', altar: 'relief' },
    ub_catacombs: {},
    ub_court: { pew: 'bench', lectern: 'claims', shelf: 'rollRack', altar: 'registry', pillar: 'standard' },
    ub_sunken: {
      pillar: 'piles',
      post: 'piles',
      pump: 'stilt',
      pipe: 'stilt',
      valve: 'piles',
      pew: 'sunkRoof',
      pool: 'floodPool',
      barrel: 'piles',
      crates: 'sunkRoof',
    },
    ub_ship: {
      pillar: 'shipRib',
      post: 'shipRib',
      millstone: 'cargo',
      cart: 'cargo',
      crates: 'cargo',
      barrel: 'cargo',
      pew: 'bunk',
      drum: 'cargo',
    },
  };
  function addScenery(m, d) {
    const id = m.id.replace(/_depths$/, ''), named = rooms[id];
    if (!named || m.ubSetPieces) return;
    const updated = new Map();
    for (const p of d?.pieces || []) {
      if (!Object.hasOwn(replaced[id], p.kind)) continue;
      const kind = replaced[id][p.kind];
      updated.set(p, { ...p, type: 'ub_set_piece', kind, biome: id, variant: p.seed % 3 });
      d.counts[p.kind]--;
      d.counts[kind] = (d.counts[kind] || 0) + 1;
    }
    if (updated.size) {
      m.props = m.props.filter((p) => !updated.has(p));
      d.pieces = d.pieces.map((p) => updated.get(p) || p);
    }
    const marks = m.landmarks || [];
    m.ubFloor = new Map();
    m.ubSetPieces = [];
    function add(mark, kind, x, y, variant = 0) {
      const col = Math.floor(x), row = Math.floor(y);
      if (
        (d?.floorGrid || m.grid)[row]?.[col] !== 0 ||
        m.objects.some((o) => Math.hypot(o.x - x, o.y - y) < 1.15)
      ) return;
      m.ubSetPieces.push({ type: 'ub_set_piece', kind, x, y, variant, biome: id, landmark: mark.id });
    }
    for (const [i, mark] of marks.entries()) {
      const scene = named[i], r = m.rooms[i];
      if (!scene || !r) continue;
      const { x, y } = mark;
      if (scene === 'ring') {
        for (let j = 0; j < 11; j++) {
          const a = j * Math.PI * 2 / 11;
          add(mark, 'stump', x + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2, j % 3);
        }
      } else {
        const interactiveSeat = scene === 'judgment' && m.objects.some((o) => o.id === 'ub-judge-seat');
        for (const [kind, dx, dy, v] of sets[scene]) {
          if (interactiveSeat && kind === 'seat') continue;
          add(mark, kind, x + dx, y + dy, v);
        }
      }
      if (!m.ubSetPieces.some((p) => p.landmark === mark.id)) {
        const fallback = scene === 'judgment' ? 'bench' : sets[scene]?.[0][0] || 'stump';
        add(mark, fallback, x, y);
      }
      const floor = id === 'ub_sunken'
        ? 'flood'
        : id === 'ub_ship'
        ? 'deck'
        : scene === 'parade' || scene === 'judgment' || scene === 'claims'
        ? 'inlay'
        : scene === 'ring' || scene === 'heart'
        ? 'groveEarth'
        : scene === 'threshing' ||
            scene === 'furrows' || scene === 'wagonYard'
        ? 'ruts'
        : null;
      for (let row = r.y; row < r.y + r.h; row++) {
        for (let col = r.x; col < r.x + r.w; col++) {
          const cell = (d?.floorGrid || m.grid)[row]?.[col];
          if (!floor || (cell !== 0 && !(cell === 2 && floor === 'flood'))) continue;
          const kind = scene === 'crossing' && (Math.abs(col + .5 - x) < 1 || Math.abs(row + .5 - y) < 1)
            ? 'boardwalk'
            : floor;
          if (floor === 'flood' || floor === 'deck' || Math.hypot(col + .5 - x, row + .5 - y) < 4.7) {
            m.ubFloor.set(row * m.w + col, { x: col, y: row, kind });
          }
        }
      }
      if (id === 'ub_ship') {
        for (let col = r.x + 2; col < r.x + r.w - 2; col += 3) add(mark, 'shipRib', col + .5, r.y + 1.5, 1);
        for (let row = r.y + 3; row < r.y + r.h - 2; row += 3) add(mark, 'shipRib', r.x + 1.5, row + .5, 2);
      }
    }
    m.props.push(...m.ubSetPieces, ...updated.values());
  }
  if (C.dressDungeon) {
    const dress = C.dressDungeon;
    C.dressDungeon = function (m) {
      const d = dress(m);
      if (m?.id?.startsWith('ub_')) addScenery(m, d);
      return d;
    };
  }
  const game = C.Game?.prototype;
  if (game?.mapForArea) {
    const mapForArea = game.mapForArea;
    game.mapForArea = function (id) {
      const m = mapForArea.call(this, id);
      if (m?.id?.startsWith('ub_')) addScenery(m, m.dungeonArt);
      return m;
    };
  }
  if (!C.Renderer) return;
  const R = C.Renderer.prototype, M = C.PropMaterials, { iso, timber, block } = C.UnburiedBrush;
  function groundTile(c, kind, v) {
    M.paint(c, ['unburied-tile', kind, v].join(':'), 72, 40, 36, 4, (brush) => {
      const corners = (a, b, w, h) => [iso(a, b), iso(a + w, b), iso(a + w, b + h), iso(a, b + h)];
      const surface = corners(0, 0, 1.005, 1.005), rand = M.rng(573 + v * 111);
      const paint = (a, b, w, h, color) => M.poly(brush, corners(a, b, w, h), color);
      const seam = (a, b, x, y, color, width) => M.line(brush, [iso(a, b), iso(x, y)], color, width);
      if (['setts', 'flagstones', 'kerb', 'inlay'].includes(kind)) {
        const flags = kind === 'flagstones', kerb = kind === 'kerb';
        M.poly(brush, surface, kerb ? '#393a33' : '#383831');
        const rows = flags || kerb ? 2 : 4;
        for (let j = 0; j < rows; j++) {
          const columns = kerb ? 1 : flags ? 2 : 3;
          for (let i = -1; i < columns; i++) {
            const x = Math.max(0, (i + (j % 2) * .5) / columns),
              end = Math.min(1, (i + 1 + (j % 2) * .5) / columns);
            if (end - x < .12) continue;
            const y = j / rows,
              fill = ['#67665b', '#777367', '#555951', '#818074', '#6f7266', '#555550'][Math.floor(rand() * 6)];
            const q = [
              iso(x + .014, y + .026),
              iso(end - .059, y + .025),
              iso(end - .013, y + .078),
              iso(end - .014, y + 1 / rows - .021),
              iso(x + .039, y + 1 / rows - .021),
              iso(x + .014, y + 1 / rows - .06),
            ];
            M.stone(brush, q, v * 23 + j * 7 + i, [kerb ? '#949084' : fill, fill, '#454940']);
            M.line(brush, [q[4], q[3], q[2]], '#a59f8559', .65);
          }
        }
        if (kind === 'inlay') {
          seam(0, .15, 1, .15, '#aea48094', 1.25);
          seam(0, .85, 1, .85, '#272b27', 1.1);
        }
      } else if (kind === 'boardwalk' || kind === 'deck') {
        M.poly(brush, surface, kind === 'deck' ? '#302c27' : '#413e30');
        for (let i = 0; i < 5; i++) {
          const y = i / 5,
            color = ['#635848', '#4c473a', '#746754', '#535044', '#676350'][Math.floor(rand() * 5)];
          paint(.003, y + .02, .997, .167, color);
          seam(0, y + .031, 1, y + .031, '#bbad835a', .6);
          seam(.05, y + .12, .84, y + .104, '#211f18a5', .65);
          if ((v + i) % 3 === 0) seam(.59, y + .02, .59, y + .182, '#24221c', 1);
          M.rivet(brush, ...iso(.11, y + .09));
          M.rivet(brush, ...iso(.88, y + .09));
        }
      } else if (kind === 'flood') {
        const colors = ['#304b4bdb', '#395555da', '#314a4cdb', '#385052df', '#344c4cda'];
        M.poly(brush, surface, colors[v % colors.length]);
        for (let i = 0; i < 5; i++) {
          const a = .1 + rand() * .45, b = rand() * .87, d = Math.min(.96, a + .08 + rand() * .38);
          seam(a, b, d, b + .02, i % 2 ? '#91b0a96c' : '#192e306e', i % 2 ? .78 : 1.2);
        }
      } else {
        const base = kind === 'ash' ? '#2828228b' : kind === 'groveEarth' ? '#323d2c75' : '#63523b94';
        M.poly(brush, surface, base);
        for (let i = 0; i < 10; i++) {
          const a = rand() * .77, b = rand() * .88;
          seam(a, b, a + .12, b + .06, i % 2 ? '#98917165' : '#27241c80', .55 + rand());
        }
        if (kind === 'ruts') {
          for (let i = 0; i < 3; i++) {
            seam(0, .15 + i * .29, 1, .15 + i * .29, '#302b215c', 3.3);
            seam(0, .21 + i * .29, 1, .21 + i * .29, '#aa8e5c70', 1.25);
          }
        }
      }
    });
  }
  // The terrain texture is downsampled. Composite this native-resolution
  // floor art separately so sett joints, deck seams and ripples stay legible.
  C.drawUnburiedFloor = function (r) {
    const m = r.g.map;
    if (!m.ubFloor?.size || typeof document === 'undefined') return;
    if (r.ubFloorMap !== m) {
      r.ubFloorMap = m;
      r.ubFloorChunks = new Map();
    }
    const chunks = r.ubFloorChunks, b = r.bounds(1);
    const size = 8, width = size * 64 + 2, height = size * 32 + 2, center = size * 32 + 1;
    const c = r.ctx;
    for (let cy = Math.floor(b.y0 / size); cy * size < b.y1; cy++) {
      for (let cx = Math.floor(b.x0 / size); cx * size < b.x1; cx++) {
        const x0 = cx * size, y0 = cy * size, k = cy * m.w + cx;
        const origin = r.screen(x0, y0);
        if (
          origin.x + center < 0 || origin.x - center > r.W ||
          origin.y + height < 0 || origin.y - 1 > r.H
        ) continue;
        let art = chunks.get(k);
        if (art === undefined) {
          art = null;
          for (let y = y0; y < y0 + size; y++) {
            for (let x = x0; x < x0 + size; x++) {
              const tile = m.ubFloor.get(y * m.w + x);
              if (!tile || tile.x !== x || tile.y !== y) continue;
              if (!art) {
                art = document.createElement('canvas');
                art.width = width;
                art.height = height;
              }
              const brush = art.getContext('2d');
              brush.save();
              brush.translate(center, 1);
              brush.translate(...iso(x - x0, y - y0));
              groundTile(brush, tile.kind, (x * 23 + y * 19 + x * y * 7) % 7);
              brush.restore();
            }
          }
        }
        chunks.delete(k);
        chunks.set(k, art);
        if (art) c.drawImage(art, Math.round(origin.x - center), Math.round(origin.y - 1));
      }
    }
    while (chunks.size > 32) chunks.delete(chunks.keys().next().value);
  };

  const stone = ['#979386', '#666456', '#41463d'];
  const iron = ['#858d86', '#4b5553', '#2e3534'];
  const wetStone = ['#74877a', '#505e50', '#343f38'];
  function woodBox(c, x, y, w, h, z, wet) {
    const [a, b, d, e] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((pt) => iso(...pt, z));
    const drop = (p) => [p[0], p[1] + z];
    M.poly(c, [e, d, drop(d), drop(e)], '#544738', '#282a20');
    M.poly(c, [b, d, drop(d), drop(b)], '#36352b', '#252821');
    for (let i = 4; i < z; i += 5) {
      M.line(c, [[e[0], e[1] + i], [d[0], d[1] + i]], '#99856779', .8);
      M.line(c, [[d[0], d[1] + i], [b[0], b[1] + i]], '#222822', .85);
    }
    M.poly(c, [a, b, d, e], wet ? '#4a5546' : '#65543d', '#292b23');
    const boards = Math.ceil(h * 6);
    for (let i = 0; i < boards; i++) {
      const v = y + h * (i + .5) / boards;
      timber(c, iso(x + .02, v, z), iso(x + w - .02, v, z), Math.min(w < .5 ? 4 : 6, h * 32 / boards), wet);
    }
  }
  function paper(c, x, y, color, tone = '#614c38') {
    M.poly(
      c,
      [[x - 9, y - 5], [x + 5, y - 8], [x + 12, y - 2], [x + 9, y + 6], [x - 8, y + 7], [x - 12, y + 1]],
      color,
      '#362f24',
    );
    for (let i = 0; i < 4; i++) {
      M.line(c, [[x - 6 + i * .15, y - 2 + i * 1.6], [x + 5 - i * .8, y - 4 + i * 1.6]], tone, 0.65);
    }
  }
  function table(c, w, h, top, mode) {
    for (const [x, y] of [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]]) {
      timber(c, iso(x, y), iso(x, y, top), 6);
    }
    c.save();
    c.translate(0, -top + 5);
    woodBox(c, -w / 2, -h / 2, w, h, 5, mode === 'chart');
    c.restore();
    const [x, y] = iso(-w * .1, -h * .1, top);
    if (mode === 'chart') {
      c.save();
      c.translate(x, y);
      c.scale(1.75, 1.12);
      paper(c, 0, 0, '#ada589', '#625b49');
      M.line(c, [[-8, -1], [-3, 1], [0, -2], [6, -4], [8, 1]], '#365956', 1.05);
      M.oval(c, 4, 0, 3.8, 2.1, '#5d856c78');
      c.restore();
      M.oval(c, x + 25, y + 4, 4, 3, '#b39a67');
      M.rivet(c, x + 25, y + 4);
    } else {
      paper(c, x + 8, y, '#b8a78a');
      paper(c, x - 13, y - 4, '#a0957a');
      M.oval(c, x + 5, y + 4, 2.3, 1.45, '#884642');
      M.oval(c, x - 28, y + 1, 3.5, 2.5, '#272821');
      M.line(c, [[x - 29, y], [x - 25, y - 13]], '#9f9e89', 1.3);
    }
  }
  function shield(c, x, y, v) {
    const metal = ['#505c5a', '#67584e', '#676952'][v % 3];
    M.poly(
      c,
      [[x - 12, y - 11], [x + 10, y - 12], [x + 13, y - 4], [x + 8, y + 9], [x, y + 15], [x - 9, y + 9], [
        x - 13,
        y - 2,
      ]],
      M.gradient(c, x - 10, y - 10, x + 12, y + 12, metal, '#3c4038', '#262b25'),
      '#262722',
    );
    M.line(c, [[x - 10, y - 9], [x + 8, y - 10], [x + 10, y - 4]], '#a4a28d', 1.1);
    M.oval(c, x, y, 3.3, 4, '#999989');
    M.oval(c, x + 1, y + 1, 2.1, 2.6, '#535857');
  }
  function stump(c, v, large = false) {
    const s = large ? 2.15 : 1, r = M.rng(83 + v * 123);
    c.save();
    c.scale(s, s);
    const crown = [[-18, -20], [-14, -36 + v * 4], [-6, -26], [0, -31], [9, -27], [14, -34 + v * 3], [18, -19]];
    M.poly(
      c,
      [[-30, 8], [-19, -1], ...crown, [18, -5], [30, 4], [12, 11], [4, 6], [-8, 10], [-17, 7]],
      M.gradient(c, -14, -30, 18, 9, '#81765c', '#4d4735', '#30362a'),
      '#222d24',
    );
    M.oval(c, 0, -22, 13, 5, '#a08d62');
    M.oval(c, 0, -22, 10, 3.4, '#6d624a');
    M.oval(c, 1, -22, 6, 2.1, '#403d2e');
    for (let i = 0; i < 12; i++) {
      const x = (r() - .5) * 29, y = r() * 12 - 17;
      M.line(c, [[x, y], [x + 1, y + 8], [x * 1.2, y + 16]], i % 2 ? '#2a2b239a' : '#a58c567f', .75);
    }
    M.oval(c, large ? 0 : -14, large ? -9 : 3, large ? 8 : 10, large ? 12 : 3, large ? '#16231e' : '#647746a0');
    c.restore();
  }
  function ribs(c, v) {
    const f = v === 2 ? -1 : 1;
    const shape = [[-43, 12], [-28, 8], [-11, 1], [1, -9], [11, -24], [20, -48], [23, -74]].map((
      [x, y],
    ) => [x * f, y]);
    for (let i = 1; i < shape.length; i++) timber(c, shape[i - 1], shape[i], i > 4 ? 12 : 15, true);
    timber(c, shape[4], [(24 + v * 3) * f, -20], 8, true);
    timber(c, [(24 + v * 3) * f, -20], [(30 + v * 3) * f, -55], 9, true);
    M.line(c, shape, '#b19b745d', 1.2);
    for (let i = 2; i < shape.length; i++) M.rivet(c, ...shape[i]);
  }
  function sunken(c, kind, v) {
    M.oval(c, 0, 7, 67, 21, '#22393c91');
    const gable = kind === 'gable', keeper = kind === 'keeper', tall = gable || keeper;
    const lift = gable ? 70 : keeper ? 53 : 27 + v * 4;
    if (tall) {
      const face = [[-35, 3], [-32, -lift * .52], [-5, -lift], [30, -lift * .54], [30, 1], [8, 15]];
      M.stone(c, face, 282 + v, wetStone);
      for (let j = 0; j < 4; j++) {
        const y = -j * 9 + 1, reach = 32 - Math.max(0, j - 2) * 7;
        M.line(c, [[-reach, y], [reach - 2, y + 1]], '#273432', 1.2);
        for (let i = -1; i < 2; i++) {
          M.line(c, [[i * 13 + j % 2 * 4, y], [i * 13 + j % 2 * 4, y - 8]], '#2f3c35', .9);
        }
      }
      M.poly(
        c,
        [[-9, 7], [-9, -lift * .36], [-2, -lift * .56], [7, -lift * .36], [7, 9]],
        '#192823',
        '#94a083',
      );
      if (gable) {
        M.oval(c, -3, -lift * .73, 5.4, 6.6, '#222d28');
        M.line(c, [[-5, -lift * .86], [-5, -lift - 18]], '#9c9b81', 2.55);
        M.line(c, [[-13, -lift - 12], [3, -lift - 12]], '#9c9b81', 2);
      } else {
        timber(c, [-33, -20], [-26, -50], 7, true);
        timber(c, [30, -15], [17, -40], 7, true);
        M.lantern(c, 24, -33, .63, true);
      }
    }
    if (!gable) {
      if (kind === 'piles' || kind === 'stilt') {
        for (let i = -2; i <= 2; i++) {
          const x = i * 15, y = i * 3;
          timber(c, [x, y + 4], [x + i, y - (12 + (i + v + 3) % 3 * 8)], 7, true);
        }
        if (kind === 'stilt') timber(c, [-44, 1], [39, -8], 8, true);
      } else {
        const a = [-34, -lift * .54], b = [-9, -lift], d = [46, -lift * .49];
        M.poly(c, [a, b, d, [41, -5], [-5, 4]], '#4e5747', '#29362c');
        for (let i = 0; i < 8; i++) {
          timber(c, [-36 + i * 9, -3 - i * .43], [-10 + i * 7, -lift + i * 1.75], 5, true);
        }
        timber(c, b, d, 7, true);
      }
    }
    for (const [x, y, len] of [[-62, 11, 30], [-38, 20, 34], [7, 16, 24], [38, 6, 23], [-53, -3, 19]]) {
      M.line(c, [[x, y], [x + len * .5, y + 2], [x + len, y]], '#a6bab17d', .9);
      M.line(c, [[x + 5, y + 3], [x + len * .73, y + 4]], '#1b3435', 1.4);
    }
  }
  function setPiece(c, kind, v) {
    const rand = M.rng(137 + v * 87);
    M.shadow(c, 0, 3, 69, 20);
    if (['sunkRoof', 'piles', 'stilt', 'keeper', 'gable'].includes(kind)) {
      sunken(c, kind, v);
    } else if (kind === 'shipRib') {
      ribs(c, v);
    } else if (kind === 'stump' || kind === 'heart') {
      if (kind === 'heart') {
        ribs(c, 0);
        ribs(c, 2);
      }
      stump(c, v, kind === 'heart');
    } else if (kind === 'roots') {
      for (let i = 0; i < 5; i++) {
        const a = [-51 + i * 11, 12 + i * 2], b = [-19 + i * 11, -11 - i * 3], d = [4 + i * 12, -54 + v * 4];
        timber(c, a, b, 10 + i, true);
        timber(c, b, d, 10 + i, true);
        M.line(c, [a, b, d], '#918c5890', 1.25);
        M.oval(c, b[0], b[1] + 4, 6, 2.4, '#68794ba3');
      }
    } else if (kind === 'mast') {
      timber(c, [20, 6], [-15, -101], 15, true);
      timber(c, [-47, -40], [37, -14], 8, true);
      timber(c, [-4, -55], [-23, -108], 4);
      M.line(c, [[-45, -40], [-24, -88], [38, -14]], '#aa967693', 1.4);
      for (let j = 0; j < 4; j++) M.oval(c, 19 + j, 3 - j, 11, 3, '#9b8659bb');
      M.poly(c, [[1, -6], [27, -5], [39, 9], [19, 19], [-5, 12]], '#222822', '#9b895d');
    } else if (kind === 'helm') {
      woodBox(c, -.54, -.48, 1.08, .96, 13, true);
      timber(c, [0, 3], [0, -55], 12, true);
      M.oval(c, 0, -53, 25, 24, '#392c20');
      M.oval(c, 0, -53, 21, 20, '#9c7951');
      M.oval(c, 0, -53, 17, 17, '#48382c');
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        timber(c, [0, -53], [Math.cos(a) * 28, -53 + Math.sin(a) * 26], 3);
      }
      M.oval(c, 0, -53, 6, 6, '#83795e');
      M.rivet(c, 0, -53);
      timber(c, [-50, -3], [47, 16], 5, true);
      for (const x of [-39, 36]) timber(c, [x, 10], [x, -19], 6, true);
    } else if (kind === 'chart' || kind === 'registry') {
      table(c, 1.45, .94, 29, kind);
    } else if (kind === 'seat') {
      block(c, -.9, -.64, 1.8, 1.28, 8, stone, 314);
      c.save();
      c.translate(0, -8);
      block(c, -.5, -.4, 1, .8, 17, stone, 221);
      c.restore();
      M.stone(c, [[-25, -24], [-25, -74], [-16, -87], [3, -91], [16, -78], [17, -36], [14, -26]], 31, stone);
      M.poly(c, [[-20, -30], [-19, -71], [-11, -80], [6, -82], [11, -72], [11, -34]], '#514341', '#8c7764');
      M.line(c, [[-13, -32], [-13, -71], [-2, -75], [5, -71], [5, -34]], '#a4937394', 1.2);
      M.oval(c, -3, -57, 5, 7, '#322c2b');
      for (const [x, y] of [[-25, -21], [18, -14]]) {
        M.stone(
          c,
          [[x - 5, y], [x - 5, y - 23], [x + 5, y - 27], [x + 8, y - 22], [x + 7, y + 3]],
          18 + x,
          stone,
        );
      }
    } else if (kind === 'bench' || kind === 'bunk') {
      const bunk = kind === 'bunk', w = bunk ? 1.45 : 1.75, h = bunk ? .88 : .51;
      for (const x of [-w * .42, w * .42]) timber(c, iso(x, h * .32), iso(x, h * .32, 18), 6);
      c.save();
      c.translate(0, -14);
      woodBox(c, -w / 2, -h / 2, w, h, 7, bunk);
      c.restore();
      if (bunk) {
        const linen = [
          iso(-w * .36, -h * .35, 24),
          iso(w * .31, -h * .35, 24),
          iso(w * .39, h * .37, 22),
          iso(-w * .32, h * .35, 22),
        ];
        M.poly(c, linen, M.gradient(c, ...linen[0], ...linen[2], '#8b8b69', '#69674a', '#484a34'), '#3a3b2b');
        M.oval(c, ...iso(-w * .32, 0, 25), 11, 4, '#9d9680');
        for (let i = 0; i < 4; i++) {
          M.line(c, [iso(.14 + i * .08, -h * .34, 24), iso(.18 + i * .06, h * .33, 23)], '#a79c705f', .75);
        }
      } else {
        for (const x of [-w * .44, w * .44]) timber(c, iso(x, -h * .43, 15), iso(x, -h * .43, 37), 6);
        timber(c, iso(-w * .53, -h * .43, 34), iso(w * .52, -h * .43, 34), 8);
      }
    } else if (['seedRack', 'rollRack', 'rack', 'relief', 'claims', 'niches'].includes(kind)) {
      const wall = kind === 'niches', frame = wall ? stone : null, w = kind === 'claims' ? 1.25 : 1.72;
      if (wall) {
        M.stone(c, [iso(-w / 2, 0), iso(w / 2, 0), iso(w / 2, 0, 67), iso(-w / 2, 0, 67)], 177 + v, frame);
        for (let z = 9; z < 68; z += 9) M.line(c, [iso(-w / 2, 0, z), iso(w / 2, 0, z)], '#30352d', 1);
      } else {
        for (const x of [-w / 2, w / 2]) timber(c, iso(x, 0), iso(x, 0, 57), 7);
        timber(c, iso(-w / 2, 0, 56), iso(w / 2, 0, 56), 8);
      }
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * .52;
        if (wall) {
          const at = (u, z) => iso(x + u, 0, z);
          M.poly(c, [at(-.23, 9), at(.23, 9), at(.23, 42), at(0, 55), at(-.23, 42)], '#282d27', '#a4a08d');
          M.poly(c, [at(-.15, 9), at(.15, 9), at(.15, 40), at(0, 46), at(-.15, 40)], '#171f1b');
          const [sx, sy] = at(0, 14);
          M.oval(c, sx, sy, 4.6, 6.6, '#8e8367');
          M.oval(c, sx, sy - 5, 3.8, 2, '#827760');
        } else if (kind === 'rack') {
          const [sx, sy] = iso(x, 0, 32);
          timber(c, [sx - 5, sy + 19], [sx + 8, sy - 21], 3);
          M.iron(c, [[sx - 12, sy + 4], [sx + 11, sy + 7]]);
          if (i % 2 === v % 2) shield(c, sx, sy, v);
        } else if (kind === 'rollRack' || kind === 'seedRack') {
          for (const z of [16, 34, 48]) {
            if (i === 0) timber(c, iso(-w / 2, 0, z - 4), iso(w / 2, 0, z - 4), 5);
            const [sx, sy] = iso(x, 0, z);
            M.oval(c, sx, sy, 6.4, 5.6, kind === 'rollRack' ? '#9c8b6e' : '#8c7654');
            M.oval(c, sx - 2, sy - 1, 2.1, 2.1, kind === 'rollRack' ? '#4c4434' : '#c3a271');
            M.line(c, [[sx + 2, sy - 4], [sx + 2, sy + 4]], '#41392f', 1.2);
          }
        } else {
          const [sx, sy] = iso(x, 0, 35);
          paper(c, sx, sy + rand() * 9, kind === 'claims' ? '#b8a58d' : '#b8a47a');
          M.rivet(c, sx, sy - 4);
        }
      }
      if (!wall && !['seedRack', 'rollRack'].includes(kind)) {
        timber(c, iso(-w / 2, 0, 8), iso(w / 2, 0, 8), 5);
      }
    } else if (kind === 'standard') {
      block(c, -.24, -.24, .48, .48, 5, iron, 282);
      timber(c, [0, -2], [0, -70], 5);
      timber(c, [-15, -64], [14, -60], 4);
      M.poly(
        c,
        [[-13, -63], [11, -60], [12, -25], [3, -34], [-9, -27]],
        v % 2 ? '#66594d' : '#6d4543',
        '#302d29',
      );
      M.line(c, [[-10, -61], [-7, -31], [3, -39], [9, -30]], '#ada07783', .85);
      M.oval(c, -1, -50, 4, 5, '#b0a0818a');
    } else if (kind === 'badgePile') {
      M.oval(c, 0, 2, 37, 12, '#342c24');
      for (let i = 0; i < 15; i++) {
        const x = (rand() - .5) * 57, y = (rand() - .5) * 17;
        M.poly(
          c,
          [[x - 4, y - 2], [x, y - 4], [x + 4, y - 1], [x + 2, y + 4], [x - 2, y + 3]],
          i % 2 ? '#a99a78' : '#7b765f',
          '#383b30',
        );
        M.rivet(c, x, y);
      }
    } else if (kind === 'wagon') {
      woodBox(c, -1, -.56, 2, 1.12, v === 2 ? 9 : 22, false);
      timber(c, iso(-.75, -.39, 7), iso(-1.75, -.42, 3), 5);
      timber(c, iso(-.75, .39, 7), iso(-1.75, .42, 3), 5);
      for (const [x, y] of [[-24, -5], [28, 9]]) {
        M.oval(c, x, y, 14, 17, '#282820');
        M.oval(c, x, y, 11.8, 14, '#897254');
        M.oval(c, x, y, 9.6, 11.6, '#3b362a');
        for (let i = 0; i < 7; i++) {
          const a = i * Math.PI * 2 / 7;
          M.line(c, [[x, y], [x + Math.cos(a) * 11, y + Math.sin(a) * 13]], '#9c8461', 1.5);
        }
        M.rivet(c, x, y);
      }
    } else if (kind === 'pit') {
      M.oval(c, 0, 4, 54, 24, '#171c19');
      M.line(c, [[-49, 3], [-32, -11], [1, -19], [28, -11], [48, 0]], '#71644e', 4);
      woodBox(c, -.48, -.4, .96, .8, 17, false);
      M.iron(c, [iso(-.3, -.4, 18), iso(-.3, .4, 18), iso(-.3, .4, 3)]);
      M.iron(c, [iso(.28, -.4, 18), iso(.28, .4, 18), iso(.28, .4, 3)]);
      M.oval(c, ...iso(0, .43, 11), 3, 3, '#af9b74');
    } else if (kind === 'thresh') {
      M.oval(c, 0, 0, 55, 18, '#8e775479');
      for (let i = 0; i < 35; i++) {
        const x = (rand() - .5) * 86, y = (rand() - .5) * 21;
        M.line(c, [[x, y], [x + rand() * 13, y - 4]], i % 2 ? '#bfaa707a' : '#5c4d34', .85);
      }
      timber(c, [-30, 12], [25, -12], 4);
      timber(c, [25, -12], [49, 1], 4);
      M.line(c, [[20, -12], [29, -13]], '#c5ad84', 2);
    } else if (kind === 'boundarySlab') {
      block(c, -.46, -.32, .92, .64, 9, wetStone, 411);
      M.stone(c, [[-20, -9], [-19, -32], [-13, -46], [6, -55], [17, -46], [18, -11], [3, -5]], 309, wetStone);
      M.line(c, [[-13, -24], [-5, -34], [2, -29], [10, -43]], '#b2a680', 1.4);
      M.line(c, [[-10, -19], [-3, -26], [4, -23], [13, -36]], '#282e27', 1.4);
    } else if (kind === 'urns' || kind === 'sacks') {
      for (const [x, y] of [[-14, 4], [12, 7], [1, -9], [-27, 12]]) {
        if (kind === 'sacks') M.sack(c, x, y, .64 + rand() * .28, v === 1);
        else {
          M.oval(c, x, y - 6, 9, 11, M.gradient(c, x - 8, y - 14, x + 7, y, '#a39473', '#726349', '#443d32'));
          M.oval(c, x, y - 15, 4, 2, '#302d26');
          M.line(c, [[x - 6, y - 9], [x + 1, y - 6], [x + 7, y - 9]], '#b9aa887a', .9);
        }
      }
    } else {
      const bin = kind === 'bin', cargo = kind === 'cargo', broken = kind === 'split';
      for (
        const [x, y, z] of [[-.83, -.35, bin ? 18 : 23], [.08, .04, bin ? 15 : 16], [.09, -.63, bin ? 14 : 28]]
      ) {
        woodBox(c, x, y, .7, .62, z, cargo);
        const [px, py] = iso(x + .31, y + .3, z);
        if (cargo) {
          M.iron(c, [iso(x + .13, y, z), iso(x + .13, y + .62, z), iso(x + .13, y + .62, 1)]);
          M.sack(c, px - 9, py + 16, .7);
        } else if (broken) {
          timber(c, [px - 10, py + 23], [px + 20, py + 11], 7);
          timber(c, [px + 8, py], [px - 15, py - 10 - v * 3], 5);
        } else if (bin) {
          M.oval(c, px, py, 12, 5, '#373428');
          for (let i = 0; i < 8; i++) {
            M.oval(c, px + (rand() - .5) * 18, py + (rand() - .5) * 6, 2.25, 1.4, '#92815b');
          }
        }
      }
    }
  }

  const questProps = {
    'ub-border-record': 'lock',
    'ub-forest-stone': 'boundarySlab',
    'ub-pass-roster': 'relief',
    'ub-city-map': 'maps',
    'ub-marsh-record': 'slate',
    'ub-coast-marker': 'marker',
    'ub-evidence-grove': 'rootRecord',
    'ub-evidence-catacombs': 'testimony',
    'ub-evidence-ship': 'order',
    'ub-judge-seat': 'seat',
    'ub-side-record-farm': 'boundaryPeg',
    'ub-side-record-offering': 'bowl',
    'ub-side-record-homes': 'doubleDoor',
    'ub-side-record-vows': 'vows',
    'ub-side-record-lantern': 'lantern',
    'ub-side-record-log': 'logbook',
    'ub-side-after-farm': 'farmDecision',
    'ub-side-after-offering': 'offeringDecision',
    'ub-side-after-homes': 'homesDecision',
    'ub-side-after-vows': 'vowsDecision',
    'ub-side-after-lantern': 'lanternDecision',
    'ub-side-after-log': 'logDecision',
    'ub-caravan-home': 'caravanAccount',
    'ub-verdict': 'verdict',
  };
  const decisions = {
    farmDecision: ['#aa9b76', '#77734b', -8],
    offeringDecision: ['#baaa87', '#706b50', 9],
    homesDecision: ['#b2a288', '#8d5a48', -4],
    vowsDecision: ['#a39175', '#8a4c46', 5],
    lanternDecision: ['#9ea389', '#627c67', -9],
    logDecision: ['#aa9e86', '#496a63', 10],
  };
  function questPaint(c, kind) {
    if (['seat', 'boundarySlab', 'relief'].includes(kind)) return setPiece(c, kind, 0);
    M.shadow(c, 0, 2, 41, 12);
    if (kind === 'lantern') {
      M.lantern(c, 0, -2, 1.3, false);
    } else if (kind === 'lock') {
      timber(c, [-29, 3], [28, -8], 13);
      M.iron(c, [[-11, 1], [-9, -13], [1, -16], [11, -11], [10, -4]]);
      M.stone(c, [[-13, 2], [-12, -11], [7, -14], [17, -5], [14, 2], [0, 6]], 45, iron);
      M.oval(c, 1, -5, 2.4, 3.2, '#211d19');
      M.poly(c, [[13, -6], [28, -4], [20, 5], [30, 11], [17, 9], [9, 4]], '#805859', '#443435');
    } else if (kind === 'marker' || kind === 'boundaryPeg') {
      block(c, -.4, -.36, .8, .72, 7, kind === 'marker' ? wetStone : stone, 41);
      if (kind === 'marker') {
        M.stone(c, [[-12, -5], [-11, -37], [1, -49], [12, -39], [14, -8], [0, -2]], 112, wetStone);
        M.line(c, [[-6, -27], [0, -21], [6, -27], [0, -17], [0, -32]], '#b6ab8e', 1.15);
      } else {
        timber(c, [0, 1], [-4, -38], 8);
        M.line(c, [[-8, -26], [2, -25], [-7, -20], [0, -20]], '#b3a079', 1.2);
      }
    } else if (kind === 'doubleDoor') {
      for (let i = -2; i <= 2; i++) timber(c, [i * 8, i * 2], [i * 8 - 2, i * 2 - 48 + Math.abs(i) * 3], 8);
      timber(c, [-18, -20], [17, -13], 6);
      for (const x of [-8, 7]) {
        M.oval(c, x, -25, 3, 4, '#b3a07e');
        M.line(c, [[x, -22], [x, -15], [x + 4, -15]], '#beb090', 1);
      }
    } else if (kind === 'bowl') {
      block(c, -.36, -.31, .72, .62, 8, wetStone, 90);
      M.oval(c, 0, -10, 17, 8, '#7e7561');
      M.oval(c, 0, -12, 14, 5.8, '#242c23');
      for (const [x, y] of [[-5, -12], [1, -11], [5, -14]]) M.oval(c, x, y, 3, 1.9, '#b09a66');
    } else if (kind === 'rootRecord') {
      timber(c, [-33, 8], [25, -19], 13, true);
      M.line(c, [[-18, 1], [-9, -2], [-8, -7], [2, -7], [5, -11], [16, -13]], '#c4af75', 1.4);
      M.line(c, [[-19, 5], [-11, 2], [-9, -1], [0, -1], [10, -6], [15, -7]], '#a99467', 1.1);
    } else if (kind === 'slate') {
      M.stone(c, [[-24, 0], [-20, -16], [12, -20], [27, -5], [20, 6], [-10, 9]], 193, wetStone);
      for (let i = 0; i < 5; i++) M.line(c, [[-17 + i, 2 - i * 2.7], [10 + i, -1 - i * 2.7]], '#c1bba17e', .9);
      M.line(c, [[-27, 8], [14, 10], [31, 6]], '#779e9280', 1.1);
    } else if (decisions[kind]) {
      const [sheet, seal, x] = decisions[kind];
      timber(c, [-26, -2], [23, -10], 13);
      c.save();
      c.translate(0, -8);
      c.scale(1.47, 1.16);
      paper(c, -3, 0, sheet);
      M.line(c, [[-7, 2], [1, 2], [6, 1]], '#564436', 0.9);
      M.oval(c, x, 3, 3.6, 2.8, seal);
      M.oval(c, x - 1, 2, 1.25, 1, '#ccb389');
      c.restore();
    } else if (kind === 'caravanAccount') {
      woodBox(c, -.39, -.36, .8, .72, 15, false);
      paper(c, 1, -17, '#ac9977');
      M.oval(c, 9, -11, 3.4, 2.5, '#85564a');
    } else if (kind === 'verdict') {
      timber(c, [-22, 6], [-22, -42], 7);
      timber(c, [18, 8], [18, -36], 7);
      timber(c, [-30, -37], [25, -30], 26);
      paper(c, -12, -32, '#b8a986');
      paper(c, 7, -29, '#b7a284');
      M.oval(c, 4, -22, 4, 2.7, '#8a4640');
    } else if (kind === 'maps') {
      table(c, 1.28, .87, 22, 'chart');
      paper(c, 11, -22, '#ac8c68');
      M.line(c, [[4, -19], [10, -23], [17, -26]], '#6b4744', 1.1);
    } else {
      const cover = { testimony: '#655b4c', order: '#6c5843', vows: '#594342', logbook: '#40554e' }[kind];
      block(c, -.35, -.3, .7, .6, 6, kind === 'testimony' ? wetStone : stone, 77);
      M.poly(c, [[-23, -5], [-19, -23], [9, -27], [23, -16], [19, -5], [-11, 1]], cover, '#282b25');
      if (kind === 'testimony' || kind === 'vows') {
        paper(c, -9, -14, '#b7a785');
        paper(c, 9, -15, '#c1ad8c');
        M.line(c, [[0, -23], [2, -15], [0, -8]], '#695442', 1);
      } else {
        paper(c, 0, -14, kind === 'order' ? '#b7a88a' : '#8f9174');
        M.oval(c, kind === 'order' ? 9 : -9, -9, 4, 3, kind === 'order' ? '#9d5244' : '#b3a279');
        if (kind === 'logbook') M.iron(c, [[-21, -8], [16, -17]]);
      }
    }
  }
  const prop = R.prop, object = R.object;
  R.prop = function (e) {
    if (e.ubHidden && this.g.area === 'ub_coast') return;
    if (e.type !== 'ub_set_piece') return prop.call(this, e);
    if (e.kind === 'floodPool') return; // The flood floor painter covers these water cells.
    const c = this.ctx, p = this.g.player, v = e.variant || 0;
    c.save();
    if (
      p && e.x + e.y > p.x + p.y && Math.abs(e.x - e.y - p.x + p.y) < 1.15 &&
      Math.hypot(e.x - p.x, e.y - p.y) < 2.7
    ) c.globalAlpha *= .48;
    M.paint(
      c,
      ['unburied-room', e.kind, v, e.biome].join(':'),
      222,
      187,
      111,
      144,
      (brush) => setPiece(brush, e.kind, v),
    );
    c.restore();
  };
  R.object = function (e) {
    const kind = questProps[e.id];
    if (e.type !== 'lore' || !kind) return object.call(this, e);
    M.paint(this.ctx, 'unburied-record:' + e.id, 144, 148, 72, 109, (c) => questPaint(c, kind));
  };
})();
