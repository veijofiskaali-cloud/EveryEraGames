'use strict';
// Landmark scenery for the Hallowmere. Padded cells for the pieces that rise
// above the ground, separate cached decals for water and traversable decking.
(() => {
  const C = Cleric;
  const plans = new WeakMap();
  const upper = ['nightStair', 'chapter', 'patternLoft', 'waterGate', 'cloister', 'lowerSluice'];
  const depths = ['mouldStore', 'furnaceHall', 'tuningGallery', 'pitStair', 'castingFloor', 'bellPit'];

  function outdoor(m, add) {
    for (const l of m.landmarks) {
      const put = (kind, x = 0, y = 0, flat = false) => add(l, kind, l.x + x, l.y + y, flat);
      switch (l.id) {
        case 'hm_fells-landmark-0':
          put('reedFrame', -0.5, -2.4);
          put('stook', -1.2, -1.2);
          put('stook', -2.1, -2.2);
          put('stook', 0.2, -3.2);
          break;
        case 'hm_fells-landmark-1':
          put('quay', 5.2, -0.6, true);
          put('quaySteps', 6.7, -0.6, true);
          put('mooring', 5.2, -1.9);
          put('mooring', 6.9, 0.45);
          put('mooring', 3.7, 0.45);
          put('punt', 7.5, 1.5);
          break;
        case 'hm_fells-landmark-2':
          put('reedFrame', -1.4, -0.5);
          put('stook', -1.3, 0.6);
          put('stook', -2.4, -0.4);
          put('reedBoat', 1.5, 3.0);
          break;
        case 'hm_fells-landmark-3':
          put('race', 5.7, -1.4, true);
          put('raceWall', 4.3, -2.5);
          put('raceWall', 4.3, -0.3);
          put('raceWall', 6.6, -2.5);
          put('raceWall', 6.6, -0.3);
          break;
        case 'hm-station-high':
        case 'hm-station-reed':
        case 'hm-station-low': {
          const index = ['hm-station-high', 'hm-station-reed', 'hm-station-low'].indexOf(l.id);
          const lamp = m.objects.find(o => o.id === 'hm-lamp-' + index);
          if (!lamp) break;
          add(l, 'lampNiche', lamp.x - 0.6, lamp.y - 0.5);
          add(l, 'wayBell', lamp.x + 0.85, lamp.y - 0.5);
          add(l, 'bench', lamp.x + 1.65, lamp.y + 0.5);
          add(l, 'foundersMark', lamp.x - 1.45, lamp.y + 0.25, true);
          break;
        }
        case 'hm_abbey-landmark':
          add(l, 'gatehouse', l.x, l.y);
          // The last authored road segment: use its alignment and keep the bank
          // finish flush at the west end and below the gate sill at the east.
          const approach = m.roads.find(r => {
            const [x, y] = r.points.at(-1);
            return Math.hypot(x - l.x, y - l.y) < 2;
          }).points;
          for (let x = 82.5; x < l.x; x++) {
            const i = approach.findIndex(([end]) => end > x);
            const [x0, y0] = approach[i - 1], [x1, y1] = approach[i];
            const y = y0 + (y1 - y0) * (x - x0) / (x1 - x0);
            add(l, 'causeway', x, y, true);
            for (const side of [-1, 1])
              add(l, x % 3 === 1.5 ? 'marker' : 'kerb', x, y + side * 1.55);
          }
          break;
      }
    }
    for (const { kind, landmark, x, y, w, h } of m.hallowmereBuildings || []) {
      const l = m.landmarks.find(l => l.id === landmark);
      if (l) add(l, kind, x + w / 2, y + h / 2);
    }
  }

  function abbey(m, add) {
    const flooded = m.id === 'hm_abbey_depths';
    const rooms = flooded ? depths : upper;
    const occupied = [...m.objects, ...m.actors, ...m.props, m.spawn,
      ...(m.dungeonArt?.pieces || [])];
    for (const [i, l] of m.landmarks.entries()) {
      // The landmark order is shared by the authored maps and both generators.
      const kind = rooms[i], r = m.rooms.find(r =>
        l.x >= r.x && l.x < r.x + r.w && l.y >= r.y && l.y < r.y + r.h);
      if (!kind || !r) continue;
      const best = (x, y, min = 1.25, radius = 3) => {
        let q = null, score = Infinity;
        for (let yy = Math.floor(y - radius); yy <= y + radius; yy++)
          for (let xx = Math.floor(x - radius); xx <= x + radius; xx++) {
            const px = xx + 0.5, py = yy + 0.5, d = Math.hypot(x - px, y - py);
            if (d >= score || xx < r.x || xx >= r.x + r.w || yy < r.y || yy >= r.y + r.h ||
                m.grid[yy]?.[xx] !== 0 || occupied.some(p => Math.hypot(p.x - px, p.y - py) < min)) continue;
            q = { x: px, y: py };
            score = d;
          }
        return q;
      };
      const put = (brush, x, y, space) => {
        const q = best(x, y, space);
        if (!q) return;
        add(l, brush, q.x, q.y);
        occupied.push(q);
      };
      const flat = (brush, x = l.x, y = l.y) => add(l, brush, x, y, true);
      const x = l.x, y = l.y;
      switch (kind) {
        case 'nightStair':
        case 'pitStair': {
          // A separate stair monument at the named room. The floor's actual
          // entrance and its route metadata still belong to the stock stairs.
          put(kind, x - 1, y - 2, 1.8);
          flat('foundersMark', x, y);
          break;
        }
        case 'chapter':
          flat('chapter', x, y);
          for (let j = 0; j < 8; j++) {
            const a = j * Math.PI / 4;
            put('seat', x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4);
          }
          break;
        case 'patternLoft':
        case 'mouldStore': {
          const book = m.objects.find(o => o.hmKind === 'book') || l;
          put(kind, book.x - 1.8, book.y - 1, 1.5);
          put('moulds', x + 1.2, y - 2, 1.5);
          put('moulds', x - 1.5, y + 1.8);
          break;
        }
        case 'waterGate':
        case 'lowerSluice':
          flat('channel', x, y);
          put(kind, x - 1, y - 1, 1.7);
          break;
        case 'cloister': {
          // Pick a continuous wall-backed stretch, clear of the doors. Give the
          // walk an inlay at its centre so it reads even at the edge of vision.
          flat('cloister', x, y);
          const rows = [], grid = m.dungeonArt?.floorGrid || m.grid;
          for (const axis of [0, 1]) {
            const dx = 1 - axis, dy = axis;
            for (let yy = r.y; yy + 4 * dy < r.y + r.h; yy++)
              for (let xx = r.x; xx + 4 * dx < r.x + r.w; xx++) {
                if (Array.from({ length: 5 }, (_, j) =>
                  grid[yy + dy * j]?.[xx + dx * j] === 0 &&
                  grid[yy + dy * j - dx]?.[xx + dx * j - dy] === 1).every(Boolean)) {
                  rows.push({ x: xx + 2 * dx + 0.5, y: yy + 2 * dy + 0.5, axis });
                }
              }
            }
          rows.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
          const edge = rows[0];
          if (edge) for (const step of [-1.6, 0, 1.6]) {
            add(l, 'arcade', edge.x + step * (1 - edge.axis), edge.y + step * edge.axis, false, edge.axis);
          }
          else put('arcade', x, y - 3);
          break;
        }
        case 'furnaceHall':
          put(kind, x - 1, y - 2, 1.8);
          flat('channel', x + 1, y + 1);
          break;
        case 'tuningGallery':
          put(kind, x - 1, y - 1, 1.8);
          put('moulds', x + 2, y - 1);
          break;
        case 'castingFloor':
          flat('castingPit', x, y);
          put(kind, x - 2, y - 1.5);
          put('moulds', x + 1.3, y - 2);
          break;
        case 'bellPit': {
          const bell = m.objects.find(o => o.id === 'hm-witness-bell') || l;
          flat('pitWater', bell.x - 1.3, bell.y + 0.3);
          flat('castingPit', x - 1.25, y + 1.25);
          add(l, 'gantry', bell.x, bell.y - 0.25);
          add(l, 'fallenBell', bell.x - 2.5, bell.y + 0.8);
          break;
        }
      }
      if (flooded && kind !== 'bellPit') {
        flat('pool', x + 1.7, y + 1);
        flat('pool', x - 2.9, y - 2.7);
      }
    }
  }

  C.hallowmereSites = function (m) {
    let list = plans.get(m);
    if (list) return list;
    list = [];
    const add = (l, kind, x, y, flat = false, variant = 0) => list.push({ landmark: l.id, kind, x, y, flat, variant });
    if (m.id === 'hm_fells') outdoor(m, add);
    if (m.id === 'hm_abbey' || m.id === 'hm_abbey_depths') abbey(m, add);
    plans.set(m, list);
    return list;
  };

  if (!C.Renderer) return;
  const R = C.Renderer.prototype, M = C.PropMaterials;
  const { poly, line, oval, gradient, stone, shadow, rivet, iron } = M;
  const P = (x, y, z = 0) => [x - y, (x + y) / 2 - z];
  const face = (c, vertices, fill, edge) => poly(c, vertices.map(p => P(...p)), fill, edge);
  const mineral = ['#9a9e88', '#667a70', '#394b45'];
  const darkStone = ['#647b71', '#41554d', '#273934'];
  const oak = ['#a28b64', '#695840', '#382e25'];
  const darkOak = ['#766349', '#4b4033', '#2c2d25'];
  const edge = '#20302b';
  function beam(c, x1, y1, x2, y2, w, seed = 12) {
    const a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
    c.save();
    c.translate(x1, y1);
    c.rotate(a);
    poly(c, [[0, -w / 2], [len, -w / 2], [len - 1, w / 2], [0, w / 2]],
      gradient(c, 0, -w / 2, 0, w / 2, ...oak), '#282720');
    const rand = M.rng(seed);
    for (let i = 0; i < 10; i++) {
      const x = rand() * len * 0.9, y = rand() * w * 0.66 - w * 0.33;
      line(c, [[x, y], [Math.min(len - 1, x + 4 + rand() * len * 0.28), y + 0.4]],
        i % 2 ? '#c1a68465' : '#31291fba', 0.5 + rand() * 0.55);
    }
    c.restore();
  }

  function block(c, x, y, w, d, z, h, seed, wood = false) {
    const surf = (points, offset, tones) => stone(c, points, seed + offset, tones, wood ? 0 : 0.7);
    const a = P(x, y, z), b = P(x + w, y, z), e = P(x, y + d, z), f = P(x + w, y + d, z);
    const top = ([u, v]) => [u, v - h];
    surf([e, f, top(f), top(e)], 0, wood ? oak : mineral);
    surf([b, f, top(f), top(b)], 4, wood ? darkOak : darkStone);
    surf([top(a), top(b), top(f), top(e)], 10, wood ? oak : mineral);
    line(c, [top(e), top(f)], wood ? '#bf9c7566' : '#c1c5a861', 1);
  }

  function masonry(c, w, d, h) {
    const x = -w / 2, y = -d / 2;
    block(c, x - 2, y - 2, w + 4, d + 4, 0, 6, 42);
    block(c, x, y, w, d, 4, h, 65);
    c.save();
    M.path(c, [P(x, y + d, 4), P(x + w, y + d, 4), P(x + w, y + d, h + 4), P(x, y + d, h + 4)]);
    c.clip();
    for (let j = 1; j * 9 < h; j++) {
      const z = 3 + j * 9;
      line(c, [P(x, y + d, z), P(x + w, y + d, z)], '#2d3b34', 1.25);
      line(c, [P(x, y + d, z - 1), P(x + w, y + d, z - 1)], '#b4b39650', 0.7);
      for (let i = (j % 2) * 7; i < w; i += 14)
        line(c, [P(x + i, y + d, z), P(x + i - 1, y + d, z - 9)], '#313e37', 1);
    }
    c.restore();
  }

  function pitchedRoof(c, w, d, wall, rise, turf) {
    const x = w / 2, y = d / 2;
    const tones = turf ? ['#849261', '#536545', '#344837'] : ['#777f76', '#465954', '#303c38'];
    stone(c, [P(-x, -y, wall), P(x, -y, wall), P(x, 0, wall + rise), P(-x, 0, wall + rise)], 83,
      turf ? ['#687a50', '#485b41', '#304131'] : darkStone);
    stone(c, [P(-x, 0, wall + rise), P(x, 0, wall + rise), P(x, y, wall), P(-x, y, wall)], 89, tones, 0.6);
    face(c, [[x, -y, wall], [x, 0, wall + rise], [x, y, wall]], turf ? '#43553d' : '#384943', edge);
    const rand = M.rng(430);
    for (let j = 1; j <= 5; j++) {
      const v = y * j / 5, z = wall + rise * (1 - j / 5);
      line(c, [P(-x, v, z), P(x, v, z)], turf ? '#30443564' : '#202e2aa8', 1);
      for (let i = -x + 4; i < x; i += 6 + rand() * 5) {
        const q = P(i, v - y / 12, z + rise / 12);
        line(c, [[q[0], q[1]], [q[0] + (turf ? 1 : -2), q[1] - (turf ? 3 + rand() * 4 : 3)]],
          turf ? '#a3a9768c' : '#b4b7a56a', 0.85);
      }
    }
    line(c, [P(-x, 0, wall + rise), P(x, 0, wall + rise)], turf ? '#a4a8748f' : '#b3b9a17d', 1.7);
  }

  function arch(c, x, y, w, h, closed = false, grate = false) {
    const spring = y - h + w / 2;
    c.save();
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.lineTo(x - w / 2, spring);
    c.arc(x, spring, w / 2, Math.PI, 0);
    c.lineTo(x + w / 2, y);
    c.closePath();
    c.fillStyle = gradient(c, x - w / 2, y - h, x + w / 2, y, '#243e38', '#121d1b', '#080f10');
    c.fill();
    c.clip();
    if (closed || grate) {
      for (let i = -w / 2; i < w / 2; i += 5) {
        if (closed && !grate) beam(c, x + i + 2, y - h, x + i + 2, y + 1, 5, i + 36);
        else line(c, [[x + i + 2, y - h], [x + i + 2, y - 1]], '#738780', 2);
      }
      line(c, [[x - w / 2, y - 8], [x + w / 2, y - 13]], '#262f2c', 4);
      rivet(c, x - w / 4, y - 9);
      rivet(c, x + w / 4, y - 12);
    }
    c.restore();
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + i * Math.PI / 9, b = a + Math.PI / 9 - 0.02;
      const at = (r, a) => [x + Math.cos(a) * r, spring + Math.sin(a) * r];
      stone(c, [at(w / 2, a), at(w / 2 + 5, a), at(w / 2 + 6, b), at(w / 2, b)], i + 19, mineral);
    }
    for (const sign of [-1, 1])
      for (let z = y; z > spring; z -= 8)
        stone(c, [[x + sign * w / 2, z], [x + sign * (w / 2 + 5), z - 1],
          [x + sign * (w / 2 + 5), Math.max(spring, z - 8)], [x + sign * w / 2, Math.max(spring, z - 8)]],
        z | 0, sign < 0 ? mineral : darkStone);
  }

  function gear(c, x, y, r) {
    oval(c, x + 2, y + 2, r + 2, r + 2, '#1b2926');
    oval(c, x, y, r, r, gradient(c, x - r, y - r, x + r, y + r, '#acac87', '#68746a', '#2b3a36'));
    oval(c, x, y, r - 3, r - 3, '#202e2a');
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, v = [Math.cos(a), Math.sin(a)];
      line(c, [[x + v[0] * (r - 1), y + v[1] * (r - 1)], [x + v[0] * (r + 2), y + v[1] * (r + 2)]], '#65766d', 2.5);
      if (i % 4 === 0) line(c, [[x, y], [x + v[0] * r, y + v[1] * r]], '#839087', 2);
    }
    rivet(c, x, y);
  }

  function ripples(c, rx, ry, seed, count, level = 1) {
    const rand = M.rng(seed);
    for (let i = 0; i < count; i++) {
      const y = (rand() * 2 - 1) * ry, width = rx * Math.sqrt(1 - (y / ry) ** 2);
      const x = (rand() * 2 - 1) * width * 0.74, len = Math.min(7 + rand() * 21, width - x);
      const color = i % 4 === 0 ? 'rgba(177,219,207,' + 0.29 * level + ')' : 'rgba(111,170,164,' + 0.23 * level + ')';
      line(c, [[x, y], [x + len * 0.55, y - 0.5], [x + len, y]], color, i % 5 === 0 ? 1.4 : 0.65);
    }
  }

  function pool(c, rx, ry, seed) {
    const rand = M.rng(seed);
    c.save();
    const banks = [];
    for (let i = 0; i < 36; i++) {
      const a = i * Math.PI / 18, d = (0.91 + 0.07 * Math.cos(a * 3 + seed) + rand() * 0.12);
      banks.push([Math.cos(a) * rx * d, Math.sin(a) * ry * d]);
    }
    c.beginPath();
    c.moveTo((banks.at(-1)[0] + banks[0][0]) / 2, (banks.at(-1)[1] + banks[0][1]) / 2);
    for (let i = 0; i < banks.length; i++) {
      const [x, y] = banks[i], [nx, ny] = banks[(i + 1) % banks.length];
      c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    c.closePath();
    c.strokeStyle = '#29434375';
    c.lineWidth = 3;
    c.stroke();
    c.clip();
    c.save();
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, '#173f44bd');
    g.addColorStop(0.7, '#30595ca8');
    g.addColorStop(1, '#446d6b66');
    c.fillStyle = g;
    c.fillRect(-rx * 1.15, -rx * 1.15, rx * 2.3, rx * 2.3);
    c.restore();
    ripples(c, rx, ry * 0.97, seed, Math.round(rx / 2));
    c.restore();
  }

  function stook(c, seed, size) {
    const rand = M.rng(seed);
    shadow(c, 1, 3, size * 0.45, 6);
    for (let i = 0; i < 35; i++) {
      const a = rand() * 2 - 1, h = size * (0.68 + rand() * 0.31), u = a * size * 0.27;
      line(c, [[u, rand() * 4 - 1], [u * 0.46, -h * 0.56], [u * 0.72 - 2, -h]],
        ['#605535', '#878055', '#beb17a', '#aa9665', '#cab982'][i % 5], 0.6 + rand() * 0.9);
    }
    line(c, [[-size * 0.13, -size * 0.44], [1, -size * 0.4], [size * 0.12, -size * 0.46]], '#443f2a', 2.1);
    line(c, [[-size * 0.13, -size * 0.46], [1, -size * 0.42], [size * 0.12, -size * 0.48]], '#c7a86f', 0.8);
  }

  function boards(c, x, y, w, d, z, step = 9) {
    for (let i = 0; i < d; i += step) {
      const j = Math.min(i + step - 0.5, d);
      const pts = [P(x, y + i, z), P(x + w, y + i, z), P(x + w, y + j, z), P(x, y + j, z)];
      stone(c, pts, i + 38, i % 2 ? darkOak : oak);
      const [a, b] = [P(x + 3, y + i + 2, z), P(x + w - 3, y + i + 3, z)];
      line(c, [a, b], '#412f2599', 0.8);
      rivet(c, ...P(x + 2, y + i + 3, z));
      rivet(c, ...P(x + w - 2, y + i + 3, z));
    }
  }

  function boat(c, sunken) {
    const hull = [[-53, -3], [-31, -15], [20, -14], [52, -1], [31, 13], [-25, 12]];
    shadow(c, 0, 4, 55, 16);
    stone(c, hull, 84, sunken ? darkOak : oak);
    poly(c, [[-45, -3], [-28, -10], [19, -10], [43, 0], [28, 8], [-24, 7]], '#2e362b', '#182520');
    for (const x of [-24, -4, 16]) beam(c, x, -10, x + 5, 7, 4, x + 36);
    line(c, [[-53, -3], [-25, 12], [31, 13], [52, -1]], sunken ? '#918264' : '#b2a072', 2);
    if (sunken) {
      oval(c, 12, 4, 42, 10, '#385a5bba');
      ripples(c, 63, 18, 83, 21);
    } else {
      for (const x of [-15, 2, 17]) line(c, [[x - 10, 4], [x + 17, -7]], '#a39c5e', 1.2);
      beam(c, -31, 12, 25, -13, 2.7, 9);
    }
  }

  function castBell(c, w, h, clay = false) {
    c.save();
    c.beginPath();
    c.moveTo(-w, 0);
    c.bezierCurveTo(-w * 0.58, -h * 0.34, -w * 0.74, -h, 0, -h);
    c.bezierCurveTo(w * 0.74, -h, w * 0.58, -h * 0.34, w, 0);
    c.quadraticCurveTo(0, h * 0.17, -w, 0);
    c.closePath();
    const tones = clay ? ['#b5a488', '#7f705c', '#443d32'] : ['#c5a575', '#8f976c', '#526e5d', '#283934'];
    c.fillStyle = gradient(c, -w, -h, w, -h * 0.7, ...tones);
    c.fill();
    c.strokeStyle = '#26362e';
    c.lineWidth = 1.2;
    c.stroke();
    c.clip();
    const rand = M.rng(14);
    for (let i = 0; i < 65; i++)
      oval(c, (rand() * 2 - 1) * w, rand() * h * 1.16 - h, 0.7 + rand() * 3, 0.5 + rand() * 2,
        (clay ? ['#c2af8c5e', '#3b362e9a'] : ['#bcab797d', '#4a877b9c', '#233d367b'])[i % (clay ? 2 : 3)]);
    for (const k of [0.26, 0.68, 0.93])
      line(c, [[-w, -h * (1 - k)], [0, -h * (0.92 - k)], [w, -h * (1 - k)]], '#c1b58a99', 1.3);
    c.restore();
    oval(c, 0, 0, w * 0.92, h * 0.12, '#5e5942');
    oval(c, 0, 0, w * 0.79, h * 0.077, clay ? '#3d362c' : '#1a2622');
    oval(c, 0, -h + 1, w * 0.17, h * 0.08, clay ? '#9a8265' : '#80917a');
  }

  function mark(c, x = 0, y = 0, w = 12, h = 16) {
    line(c, [[x - w, y + h * 0.35], [x - w * 0.55, y - h * 0.12], [x - w * 0.32, y - h * 0.63],
      [x, y - h], [x + w * 0.32, y - h * 0.63], [x + w * 0.55, y - h * 0.12], [x + w, y + h * 0.35], [x - w, y + h * 0.35]], '#223630', 2.6);
    line(c, [[x - w + 0.8, y + h * 0.43], [x + w, y + h * 0.43]], '#b6b495', 1.15);
    oval(c, x, y + h * 0.59, 2.1, 1.5, '#a39e7a');
  }

  function chain(c, x, y, n) {
    for (let j = 0; j < n; j++) {
      const yy = y + j * 5.4, xx = x + j * 0.26;
      c.beginPath();
      c.ellipse(xx, yy, j % 2 ? 1.7 : 3, 4, -0.15, 0, Math.PI * 2);
      c.strokeStyle = '#202926';
      c.lineWidth = 2.4;
      c.stroke();
      c.strokeStyle = j % 2 ? '#839087' : '#5c7168';
      c.lineWidth = 1.1;
      c.stroke();
    }
  }

  function gatehouse(c, locked) {
    shadow(c, 2, 3, 95, 29);
    masonry(c, 80, 57, 78);
    // The arch is a recess on the broad face; the sill meets the original exit.
    c.save();
    c.transform(1, 0.5, 0, 1, -28, 19);
    arch(c, 0, -16, 31, 54, locked);
    if (locked) {
      c.save();
      c.translate(-11, -45);
      c.rotate(-1.1);
      chain(c, 0, 0, 5);
      c.restore();
      iron(c, [[-3, -32], [4, -32], [5, -25], [-3, -24]]);
    }
    c.restore();
    pitchedRoof(c, 94, 72, 81, 31, false);
    for (const x of [-38, 28]) {
      block(c, x, 20, 11, 12, 0, 91, x + 98);
      block(c, x - 2, 18, 15, 16, 90, 6, x + 25);
    }
    c.save();
    c.transform(1, -0.5, 0, 1, 40, 20);
    arch(c, 3, -28, 8, 24);
    arch(c, 22, -30, 7, 22);
    c.restore();
    block(c, -11, 26, 22, 6, 70, 8, 63);
    mark(c, -32, -51, 5.5, 8);
  }

  const PAINT = {
    stook: c => stook(c, 30, 32),
    reedFrame(c) {
      shadow(c, 1, 3, 53, 18);
      beam(c, -39, -5, -35, -57, 7);
      beam(c, 40, 10, 39, -42, 7);
      beam(c, -40, -54, 43, -39, 7);
      beam(c, -38, -20, 40, -4, 4);
      for (let i = 0; i < 6; i++) {
        const x = -29 + 12 * i, y = -13 + i * 2.3;
        c.save();
        c.translate(x, y);
        c.scale(0.65, 1);
        stook(c, 11 + i, 29 + i % 3 * 3);
        c.restore();
      }
      rivet(c, -35, -53);
      rivet(c, 39, -39);
    },
    turfHut(c) {
      shadow(c, 0, 4, 78, 35);
      masonry(c, 57, 54, 33);
      c.save();
      c.transform(1, 0.5, 0, 1, -26, 11);
      arch(c, -5, 0, 16, 27, true);
      c.restore();
      pitchedRoof(c, 69, 64, 36, 22, true);
      block(c, 11, -17, 7, 8, 49, 17, 76);
    },
    reedBoat: c => boat(c, false),
    punt: c => boat(c, true),
    quay(c) {
      shadow(c, 0, 1, 111, 44);
      for (const [x, y] of [[-45, 27], [0, 27], [43, 27], [43, -32]]) {
        const [u, v] = P(x, y);
        beam(c, u, v + 6, u, v - 21, 8, x + 58);
        oval(c, u, v + 1, 10, 2.9, '#6d969079');
      }
      block(c, -50, -37, 100, 74, 3, 8, 52, true);
      boards(c, -51, -38, 102, 76, 11, 8);
      const [a, b] = [P(-50, 37, 11), P(51, 37, 11)];
      line(c, [a, b], '#baa5819f', 1.6);
    },
    quaySteps(c) {
      for (let i = 3; i >= 0; i--)
        block(c, -18 + i * 9, -15, 10, 30, 0, 10 - i * 2, 88 + i, true);
      ripples(c, 46, 19, 52, 13);
    },
    mooring(c) {
      shadow(c, 0, 1, 16, 7);
      beam(c, 0, 1, -1, -30, 10);
      oval(c, -1, -30, 5.8, 3.2, '#ad9873');
      oval(c, -1, -30, 3.5, 1.7, '#70614a');
      for (let j = 0; j < 3; j++) line(c, [[-6, -16 + j * 2], [0, -14 + j * 2], [5, -16 + j * 2]], '#b69e6c', 1.55);
      line(c, [[4, -11], [10, -5], [15, -3], [25, 3]], '#968962', 1.9);
    },
    sluiceHouse(c) {
      shadow(c, 0, 6, 84, 36);
      masonry(c, 60, 59, 55);
      c.save();
      c.transform(1, -0.5, 0, 1, 30, 14);
      arch(c, 0, 1, 27, 38, false, true);
      c.restore();
      pitchedRoof(c, 72, 69, 59, 22, false);
      gear(c, 54, -30, 13);
      chain(c, 51, -21, 4);
    },
    race(c) {
      shadow(c, 3, 0, 93, 34);
      face(c, [[-65, -33], [73, -33], [73, 33], [-65, 33]], '#203f42', '#254945');
      face(c, [[-65, -25], [73, -25], [73, 26], [-65, 26]], '#426d6d', '#203a3d');
      c.save();
      M.path(c, [P(-65, -24), P(73, -24), P(73, 25), P(-65, 25)]);
      c.clip();
      ripples(c, 101, 48, 73, 74);
      c.restore();
    },
    raceWall(c) {
      for (let i = 0; i < 4; i++) block(c, -37 + i * 20, -5, 19, 10, 0, 8 + i % 2, 22 + i);
    },
    lampNiche(c) {
      shadow(c, 0, 2, 30, 12);
      masonry(c, 29, 22, 43);
      arch(c, -8, -8, 15, 26);
      block(c, -19, -13, 37, 28, 45, 5, 98);
      block(c, -6, 11, 12, 3, 10, 3, 93);
      mark(c, -10, -37, 3.5, 5);
    },
    wayBell(c) {
      shadow(c, 0, 1, 18, 6);
      block(c, -6, -6, 12, 12, 0, 4, 11);
      beam(c, -5, 0, -5, -53, 8);
      beam(c, -9, -51, 22, -45, 8);
      beam(c, -5, -33, 11, -47, 4);
      rivet(c, -5, -49);
      rivet(c, 14, -46);
      c.save();
      c.translate(15, -28);
      castBell(c, 10, 14);
      c.restore();
      chain(c, 15, -27, 3);
    },
    bench(c) {
      shadow(c, 0, 1, 30, 10);
      for (const x of [-16, 12]) block(c, x, 0, 6, 11, 0, 13, x + 55);
      block(c, -22, -3, 46, 15, 13, 4, 62, true);
    },
    foundersMark(c) {
      block(c, -14, -11, 27, 22, 0, 3, 73);
      c.save();
      c.scale(1, 0.49);
      mark(c, 0, -2, 9, 13);
      c.restore();
    },
    causeway(c, variant) {
      face(c, [[-16, -50, 0], [16, -50, 0], [16, 50, 0], [-16, 50, 0]], '#314c45');
      const joints = [[-49, -32, -11, 12, 31, 49], [-47, -26, -6, 14, 33, 48], [-49, -29, -7, 8, 29, 49]][variant];
      for (let i = 0; i < joints.length - 1; i++) {
        const y = joints[i], d = joints[i + 1] - y - 0.5;
        block(c, -16, y, 31.6, d, 0, 4, 23 + i + variant * 17);
      }
      const y = [-17, 8, -9][variant];
      line(c, [P(-15, y, 4), P(-5, y + 1.7, 4), P(1, y - 0.3, 4)], '#596a5c', 0.8);
    },
    kerb(c) { block(c, -15, -4, 29, 8, 0, 6, 48); },
    marker(c) {
      shadow(c, 0, 2, 19, 7);
      block(c, -15, -5, 29, 10, 0, 7, 39);
      block(c, -5, -5, 10, 10, 6, 24, 41);
      mark(c, -3, -15, 3.7, 5);
    },
    chapter(c) {
      c.save();
      c.scale(1, 0.51);
      oval(c, 0, 0, 106, 106, '#55786c40');
      for (const r of [78, 85, 104]) {
        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);
        c.strokeStyle = r === 85 ? '#828f775e' : '#314c46bb';
        c.lineWidth = r === 104 ? 5 : 2;
        c.stroke();
      }
      mark(c, 0, 2, 31, 45);
      c.restore();
    },
    seat(c) {
      shadow(c, 0, 0, 28, 11);
      block(c, -15, -11, 30, 23, 0, 15, 97);
      block(c, -16, -12, 32, 25, 15, 4, 102);
      block(c, -16, -12, 32, 6, 19, 19, 22);
    },
    nightStair(c) {
      shadow(c, 0, 2, 66, 26);
      masonry(c, 43, 35, 57);
      arch(c, -13, 4, 25, 50);
      for (let i = 0; i < 5; i++) block(c, -17, 8 + i * 7, 30, 8, 0, 14 - i * 2.5, 54 + i);
      mark(c, -12, -52, 5, 7);
    },
    pitStair(c) {
      PAINT.nightStair(c);
      chain(c, 23, -26, 8);
      chain(c, -27, -20, 7);
    },
    patternLoft(c) {
      shadow(c, 0, 3, 64, 21);
      for (const x of [-42, 40]) {
        beam(c, x, 2, x, -63, 8);
        beam(c, x - 6, 2, x + 7, 2, 6);
      }
      beam(c, -47, -58, 46, -58, 10);
      beam(c, -45, -13, 45, -13, 8);
      for (const [i, x] of [-27, -1, 26].entries()) {
        c.save();
        c.translate(x, -24);
        castBell(c, 9 + i * 2, 18 + i * 4, true);
        c.restore();
      }
      for (const [x, y] of [[-35, -50], [10, -48]]) {
        poly(c, [[x, y], [x + 16, y + 1], [x + 15, y + 17], [x + 1, y + 18]],
          gradient(c, x, y, x + 14, y + 16, '#c6bf99', '#9d9677', '#655e4a'), '#564d3a');
        mark(c, x + 8, y + 11, 4, 6);
      }
    },
    mouldStore(c) { PAINT.patternLoft(c); },
    moulds(c) {
      shadow(c, 0, 3, 48, 15);
      for (const [x, y, w] of [[-23, -5, 14], [16, 4, 20]]) {
        c.save();
        c.translate(x, y);
        castBell(c, w, w * 1.3, true);
        c.restore();
      }
    },
    channel(c) {
      pool(c, 93, 27, 84);
      for (const side of [-1, 1])
        for (let i = -2; i <= 2; i++)
          block(c, i * 25, side * 22, 24, 7, 0, 3, 54 + i);
    },
    waterGate(c) {
      shadow(c, 0, 4, 51, 20);
      masonry(c, 52, 17, 42);
      arch(c, -8, 7, 38, 43, false, true);
      chain(c, 22, -26, 6);
    },
    lowerSluice(c) {
      PAINT.waterGate(c);
      gear(c, 29, -30, 13);
      beam(c, 27, -30, 45, -18, 4);
      rivet(c, 44, -18);
    },
    cloister(c) {
      for (let i = -3; i <= 3; i++) {
        block(c, i * 23, -28, 22, 9, 0, 2.5, 118 + i);
        block(c, i * 23, 24, 22, 9, 0, 2.5, 128 + i);
      }
    },
    arcade(c, mirror) {
      shadow(c, 1, 0, 49, 16);
      // A sloping bay follows the x-axis of the northern wall.
      c.save();
      if (mirror) c.scale(-1, 1);
      c.transform(1, 0.5, 0, 1, 0, 0);
      for (const x of [-26, 26]) {
        stone(c, [[x - 5, 0], [x + 5, 0], [x + 4, -44], [x - 4, -44]], x + 28, mineral);
        stone(c, [[x - 7, 1], [x + 7, 1], [x + 6, -6], [x - 6, -6]], x + 46, darkStone);
      }
      const spring = -42;
      const at = (r, a) => [Math.cos(a) * r, spring + Math.sin(a) * r];
      for (let j = 0; j < 12; j++) {
        const a = Math.PI + j * Math.PI / 12, b = a + Math.PI / 12 - 0.014;
        stone(c, [at(24, a), at(31, a), at(31, b), at(24, b)], 93 + j, j % 3 ? mineral : darkStone);
      }
      c.restore();
    },
    pool: c => pool(c, 88, 31, 229),
    pitWater: c => pool(c, 182, 63, 112),
    castingPit(c) {
      pool(c, 100, 42, 113);
      c.save();
      c.scale(1, 0.49);
      oval(c, 0, 0, 57, 55, '#101f20e8');
      oval(c, 0, 7, 44, 37, '#274d50');
      for (let i = 0; i < 18; i++) {
        const a = i * Math.PI / 9, b = a + Math.PI / 9 - 0.02;
        const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
        stone(c, [at(53, a), at(64, a), at(65, b), at(53, b)], i + 35, i > 8 ? mineral : darkStone);
      }
      c.restore();
      ripples(c, 47, 19, 30, 17);
    },
    fallenBell(c) {
      pool(c, 70, 24, 20);
      c.save();
      c.rotate(-0.88);
      castBell(c, 34, 52);
      c.restore();
      oval(c, -11, 6, 53, 11, '#3c7b7bbb');
      ripples(c, 61, 14, 33, 25, 1.4);
      chain(c, 15, 0, 2);
    },
    gantry(c) {
      shadow(c, 0, 5, 100, 30);
      for (const [x, y] of [[-67, -11], [68, 12]]) {
        block(c, x + y, y, 15, 15, 0, 6, 77);
        beam(c, x, y, x + 4, y - 124, 13, x + 90);
        beam(c, x, y - 46, x * 0.63, y - 115, 8, x + 100);
        chain(c, x * 0.66, y - 108, 13);
      }
      beam(c, -78, -134, 83, -108, 17, 93);
      for (const [x, y] of [[-62, -131], [-43, -128], [53, -112], [73, -110]]) rivet(c, x, y);
    },
    castingFloor(c) {
      shadow(c, 0, 3, 60, 19);
      beam(c, -43, 2, -41, -48, 8);
      beam(c, 44, 8, 42, -39, 8);
      beam(c, -47, -46, 50, -36, 9);
      gear(c, -20, -41, 12);
      chain(c, 14, -39, 7);
    },
    tuningGallery(c) {
      PAINT.castingFloor(c);
      for (const [i, x] of [-27, -5, 16, 34].entries()) {
        c.save();
        c.translate(x, -20 + i * 2);
        castBell(c, 5 + i * 2, 10 + i * 3);
        c.restore();
      }
    },
    furnaceHall(c) {
      shadow(c, 0, 2, 62, 24);
      masonry(c, 55, 49, 61);
      arch(c, -12, 0, 25, 34);
      M.glowMist(c, -11, -8, 23, 12, '#c4713f');
      for (const [x, y] of [[-17, -4], [-9, -6], [-3, -2]]) oval(c, x, y, 2.8, 1.1, '#cb8454');
      block(c, -13, -12, 24, 24, 64, 29, 80);
      block(c, -15, -14, 28, 28, 93, 4, 81);
    },
    gatehouse
  };

  // Foot anchors and padding are in logical screen pixels. Most pieces need
  // only the default cell; the longest spans have room for their shadows.
  const cells = {
    quay: [224, 120, 112, 66], pitWater: [384, 144, 192, 72],
    gatehouse: [250, 202, 125, 157], gantry: [222, 194, 111, 156],
    chapter: [234, 138, 117, 69], causeway: [154, 90, 77, 45], race: [240, 126, 117, 61],
    furnaceHall: [176, 174, 88, 137]
  };
  function draw(c, kind, state = 0) {
    const size = cells[kind] || [224, 160, 112, 111];
    M.paint(c, 'hallowmere-site:' + kind + ':' + state, ...size, k => PAINT[kind](k, state));
  }

  const nearby = (g, p) => Math.hypot(p.x - g.player.x, p.y - g.player.y) < 11;
  const floor = R.drawFloor;
  R.drawFloor = function () {
    floor.call(this);
    for (const p of C.hallowmereSites(this.g.map)) {
      if (!p.flat || !nearby(this.g, p)) continue;
      const s = this.screen(p.x, p.y), c = this.ctx;
      c.save();
      c.translate(s.x, s.y);
      draw(c, p.kind, p.kind === 'causeway' ? Math.floor(p.x) % 3 : 0);
      c.restore();
    }
  };
  const layers = R.vegetationLayers;
  R.vegetationLayers = function (list) {
    const start = list.length;
    layers?.call(this, list);
    const sites = C.hallowmereSites(this.g.map);
    const quay = sites.find(p => p.kind === 'quay');
    if (quay && nearby(this.g, quay)) {
      for (let i = list.length - 1; i >= start; i--) {
        const p = list[i];
        if (p.veg && Math.abs(p.x - quay.x) < 1.6 && Math.abs(p.y - quay.y) < 1.17) list.splice(i, 1);
      }
    }
    for (const p of sites) {
      if (p.flat || p.kind === 'gatehouse' || !nearby(this.g, p)) continue;
      list.push({ ...p, type: 'hm_site', prop: true, depth: p.x + p.y });
    }
  };
  const prop = R.prop;
  R.prop = function (p) {
    if (p.type === 'hm_site') return draw(this.ctx, p.kind, p.variant);
    return prop.call(this, p);
  };
  const object = R.object;
  R.object = function (e) {
    if (this.g.area === 'hm_fells' && e.id === 'hm_abbey-door' && e.type === 'exit')
      return draw(this.ctx, 'gatehouse', Boolean(e.requires && !this.g.flags[e.requires]));
    return object.call(this, e);
  };
})();
