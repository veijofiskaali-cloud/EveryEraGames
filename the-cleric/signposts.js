'use strict';
// v0.24 fix pass: signposts that point the way. Veijo found a signpost by the
// locked road to the Grey Borderlands pointing at empty grass: every signpost was
// drawn with the same fixed arm (two mirrored for the gate signs), whatever the
// road did. Here every sign gets:
//   - a place on a road verge (outdoors, outside the walled town): within
//     SPEC.verge of the road edge and never on the road surface;
//   - one or two arms, each with a destination, pointing ALONG THE ROAD towards it:
//     the direction of the first stretch of the shortest road path from the sign to
//     the destination (a sampled road graph). Signs away from roads (in the town
//     square, in dungeon halls) point along the walking route (C.route) instead.
// Node-safe: runs on every map at load, after world-coherence.js (which moved the
// far-off signs to a verge) and before vegetation.js (which keeps growth off
// objects). Drawn by waymark-art.js; checked by tests-signposts.js.
(() => {
  const C = Cleric;
  const SPEC = {
    revision: 1,
    // Outdoors a sign stands 0.3–1.9 tiles outside the road edge.
    verge: [0.3, 1.9],
    // The road graph: samples every `step` tiles; samples of two roads this close join.
    step: 0.5,
    join: 1.1,
    // How far along the path the arm looks (tiles): long enough to read the road's
    // direction, short enough to stay on the sign's own stretch.
    look: 2.5,
    // A second arm only if it points clearly elsewhere.
    split: Math.cos((50 * Math.PI) / 180),
    // Destinations per sign (ids of objects, landmarks or village gates). Signs not
    // listed point to the village (or the area's entrance) and to the nearest door.
    arms: {
      'village-gate-sign-west': ['crypt-door', 'forest-door'],
      'village-gate-sign-north': ['north-road', 'riverford'],
      'village-gate-sign-east': ['riverford', 'mill-door'],
      'village-gate-sign-south': ['south-meadow', 'orchard'],
      'sign-bellhollow': ['bellhollow', 'south-meadow'],
      'sign-wayfarer-inn': ['inn-door', 'bellhollow'],
      'signpost-crypt-door': ['crypt-door', 'bellhollow'],
      'signpost-forest-door': ['forest-door', 'bellhollow'],
      'signpost-mill-door': ['mill-door', 'riverford'],
      'signpost-monastery-door': ['monastery-door', 'hillwatch'],
      'signpost-cellar-door': ['cellar-door', 'crofter-fields'],
      // v0.25, the Hallowmere: each fork names the two places it parts for.
      'hm-sign-borderlands': ['ub-road-hm_fells', 'ub_border-shelter'],
      'hm-sign-west': ['hm_fells-shelter', 'ub-road-ub_border'],
      'hm-sign-north': ['hm_fells-landmark-0', 'hm_fells-landmark-1'],
      'hm-sign-south': ['hm_fells-landmark-2', 'hm_fells-landmark-3'],
      'hm-sign-causeway': ['hm_abbey-door', 'hm_fells-shelter']
    }
  };
  C.SIGNPOSTS = SPEC;

  const inRect = (r, x, y, pad = 0) => r && x >= r.x - pad && y >= r.y - pad && x < r.x + r.w + pad && y < r.y + r.h + pad;
  const edgeAt = (m, x, y) => (m.roads?.length && C.roadEdgeDistance ? C.roadEdgeDistance(m, x, y) : Infinity);

  /** A sampled graph of a map's roads (cached on the map): points, links, nearest(). */
  function roadGraph(m) {
    if (m._signRoads?.n === (m.roads || []).length) return m._signRoads;
    const pts = [],
      width = [],
      owner = [],
      links = [];
    const link = (a, b) => {
      const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]);
      links[a].push([b, d]);
      links[b].push([a, d]);
    };
    (m.roads || []).forEach((road, ri) => {
      let prev = -1;
      for (let i = 0; i + 1 < road.points.length; i++) {
        const [x0, y0] = road.points[i],
          [x1, y1] = road.points[i + 1],
          n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / SPEC.step));
        for (let k = i ? 1 : 0; k <= n; k++) {
          pts.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
          width.push(road.width || 1);
          owner.push(ri);
          links.push([]);
          if (prev >= 0) link(prev, pts.length - 1);
          prev = pts.length - 1;
        }
      }
    });
    // Junctions: samples of different roads that lie together (a bucket grid).
    const B = new Map(),
      key = (x, y) => Math.floor(x / 2) + ',' + Math.floor(y / 2);
    pts.forEach(([x, y], i) => {
      const k = key(x, y);
      if (!B.has(k)) B.set(k, []);
      B.get(k).push(i);
    });
    pts.forEach(([x, y], i) => {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          for (const j of B.get(Math.floor(x / 2) + dx + ',' + (Math.floor(y / 2) + dy)) || []) {
            if (j <= i || links[i].some(l => l[0] === j)) continue;
            // Two roads meet where their surfaces overlap (a path ending at a wide road's side).
            const reach = Math.max(SPEC.join, (width[i] + width[j]) * 0.45);
            if (Math.hypot(pts[j][0] - x, pts[j][1] - y) <= reach && (owner[i] !== owner[j] || Math.abs(i - j) > 8)) link(i, j);
          }
    });
    const nearest = (x, y) => {
      let best = -1,
        bd = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const d = (pts[i][0] - x) ** 2 + (pts[i][1] - y) ** 2;
        if (d < bd) (bd = d), (best = i);
      }
      return best;
    };
    /** Road distance from every sample to sample `t` (Dijkstra; small graphs). */
    const from = t => {
      const dist = new Float64Array(pts.length).fill(Infinity),
        done = new Uint8Array(pts.length);
      dist[t] = 0;
      const heap = [[0, t]];
      while (heap.length) {
        let bi = 0;
        for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[bi][0]) bi = i;
        const [d, a] = heap[bi];
        heap[bi] = heap[heap.length - 1];
        heap.pop();
        if (done[a]) continue;
        done[a] = 1;
        for (const [b, w] of links[a])
          if (d + w < dist[b]) {
            dist[b] = d + w;
            heap.push([dist[b], b]);
          }
      }
      return dist;
    };
    return (m._signRoads = { n: (m.roads || []).length, pts, links, nearest, from, cache: new Map() });
  }
  C.signRoadGraph = roadGraph;

  /** Where a destination id is on a map: an object, a landmark, a village gate, or null. */
  function place(m, id) {
    const o = m.objects?.find(q => q.id === id) || m.landmarks?.find(q => q.id === id) || m.villageGates?.find(q => q.id === id);
    if (!o) return null;
    return { id, x: o.x, y: o.y, name: o.label || o.name || id };
  }
  /** The default destinations: home (the village square or the area's entrance) and the nearest door. */
  function defaults(m, o) {
    const out = [];
    const home = place(m, 'bellhollow') || (m.spawn ? { id: 'entrance', x: m.spawn.x, y: m.spawn.y, name: 'The way out' } : null);
    if (home) out.push(home);
    let best = null;
    for (const e of m.objects || []) {
      if (e.type !== 'exit' || e === o || /^ub-road-|inn-door/.test(e.id)) continue;
      const d = Math.hypot(e.x - o.x, e.y - o.y);
      if (d > 3 && (!best || d < best.d)) best = { d, id: e.id, x: e.x, y: e.y, name: e.label || e.id };
    }
    if (best) out.push(best);
    return out;
  }

  /** A unit direction (world tiles) from the sign towards `to` along the road, or null. */
  function roadDirection(m, o, to) {
    const G = roadGraph(m);
    if (!G.pts.length) return null;
    const s = G.nearest(o.x, o.y),
      t = G.nearest(to.x, to.y),
      k = to.id + '@' + t;
    // A destination off the road (a door up a path, the town square) is reached by
    // the road to its nearest point; one with no road near at all has no road arm.
    if (Math.hypot(G.pts[t][0] - to.x, G.pts[t][1] - to.y) > 15) return null;
    if (!G.cache.has(k)) G.cache.set(k, G.from(t));
    const dist = G.cache.get(k);
    if (!Number.isFinite(dist[s])) return null;
    // Walk downhill on the road distance until `look` tiles from the sign's sample.
    let a = s,
      walked = 0;
    while (walked < SPEC.look && dist[a] > 0) {
      let next = -1;
      for (const [b] of G.links[a]) if (dist[b] < dist[a] && (next < 0 || dist[b] < dist[next])) next = b;
      if (next < 0) break;
      walked += Math.hypot(G.pts[next][0] - G.pts[a][0], G.pts[next][1] - G.pts[a][1]);
      a = next;
    }
    let dx = G.pts[a][0] - G.pts[s][0],
      dy = G.pts[a][1] - G.pts[s][1];
    // The sign is at its destination's own road end: point at the destination.
    if (dist[s] < 1.5 || Math.hypot(dx, dy) < 0.4) {
      const l = Math.hypot(to.x - o.x, to.y - o.y) || 1;
      return { dx: (to.x - o.x) / l, dy: (to.y - o.y) / l, roadDistance: dist[s], mode: 'here' };
    }
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    // The arm lies along the road itself: the tangent of the road segment at the
    // sign that best matches the way the path goes, turned to go that way.
    const [sx, sy] = G.pts[s];
    let best = null;
    for (const road of m.roads || [])
      for (let i = 0; i + 1 < road.points.length; i++) {
        const [x0, y0] = road.points[i],
          [x1, y1] = road.points[i + 1],
          L = Math.hypot(x1 - x0, y1 - y0);
        if (!L) continue;
        const t = Math.max(0, Math.min(1, ((sx - x0) * (x1 - x0) + (sy - y0) * (y1 - y0)) / (L * L)));
        if (Math.hypot(x0 + (x1 - x0) * t - sx, y0 + (y1 - y0) * t - sy) > road.width / 2 + 0.6) continue;
        const tx = (x1 - x0) / L,
          ty = (y1 - y0) / L,
          dot = tx * dx + ty * dy;
        if (!best || Math.abs(dot) > Math.abs(best.dot)) best = { tx, ty, dot };
      }
    if (best && Math.abs(best.dot) > 0.5) {
      const k = Math.sign(best.dot);
      dx = best.tx * k;
      dy = best.ty * k;
    }
    return { dx, dy, roadDistance: dist[s], mode: 'road' };
  }
  /** A unit direction along the walking route (no road there), or null. */
  function routeDirection(m, o, to) {
    let path = null;
    try {
      path = C.route ? C.route(m, { x: o.x, y: o.y }, { x: to.x, y: to.y }) : null;
    } catch {
      path = null;
    }
    let dx = to.x - o.x,
      dy = to.y - o.y;
    if (path?.length) {
      // The route's point about `look` tiles out.
      let pick = path[path.length - 1];
      for (const q of path)
        if (Math.hypot(q.x - o.x, q.y - o.y) >= SPEC.look) {
          pick = q;
          break;
        }
      dx = pick.x - o.x;
      dy = pick.y - o.y;
    }
    const l = Math.hypot(dx, dy) || 1;
    return { dx: dx / l, dy: dy / l, mode: 'route' };
  }

  /** Moves an outdoor sign onto its road verge (off the surface, near the edge). */
  function verge(m, o) {
    if (inRect(m.town, o.x, o.y, 1) || !m.roads?.length) return false;
    const e = edgeAt(m, o.x, o.y);
    if (e >= SPEC.verge[0] && e <= SPEC.verge[1]) return false;
    if (e > 3.5) return false; // far from every road: not a road sign (world-coherence handles those)
    let best = null;
    for (let dy = -3; dy <= 3; dy += 0.5)
      for (let dx = -3; dx <= 3; dx += 0.5) {
        const x = Math.floor(o.x + dx) + 0.5,
          y = Math.floor(o.y + dy) + 0.5,
          d = edgeAt(m, x, y);
        if (d < SPEC.verge[0] + 0.25 || d > SPEC.verge[1] - 0.3) continue;
        if (C.canStand && !C.canStand(m, x, y)) continue;
        if ((m.objects || []).some(p => p !== o && Math.hypot(p.x - x, p.y - y) < 1.6)) continue;
        if ((m.props || []).some(p => p.type !== 'building' && Math.hypot(p.x - x, p.y - y) < 1)) continue;
        const score = Math.hypot(x - o.x, y - o.y);
        if (!best || score < best.score) best = { x, y, score };
      }
    if (!best) return false;
    o.signMoved = { from: [o.x, o.y] };
    o.x = best.x;
    o.y = best.y;
    return true;
  }

  /** The arms of a sign: [{ dx, dy, to, name, mode }], one or two, along roads. */
  C.signArms = function (m, o) {
    const ids = SPEC.arms[o.id];
    const targets = (ids ? ids.map(id => place(m, id)) : defaults(m, o)).filter(t => t && Math.hypot(t.x - o.x, t.y - o.y) > 1.2);
    const onRoad = edgeAt(m, o.x, o.y) <= SPEC.verge[1] + 0.6;
    const arms = [];
    for (const t of targets) {
      const d = (onRoad && roadDirection(m, o, t)) || routeDirection(m, o, t);
      if (!d) continue;
      if (arms.some(a => a.dx * d.dx + a.dy * d.dy > SPEC.split)) continue;
      arms.push({ ...d, to: t.id, name: t.name });
      if (arms.length === 2) break;
    }
    return arms;
  };

  /**
   * A road gate's waymark board (world-coherence-art.js paints an arrow on it):
   * along the gate's road, out towards the map edge the road leaves by, which is
   * where its destination lies.
   */
  C.waymarkDirection = function (m, o) {
    // The road world-coherence ran on past the gate towards the map edge.
    for (const r of m.roads || []) {
      if (!r.beyond || r.points.length < 2) continue;
      const [x0, y0] = r.points[0],
        [x1, y1] = r.points[1];
      if (Math.hypot(x0 - o.x, y0 - o.y) > 1.2) continue;
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      return { dx: (x1 - x0) / l, dy: (y1 - y0) / l };
    }
    const edges = [
        [-1, 0, o.x],
        [1, 0, m.w - o.x],
        [0, -1, o.y],
        [0, 1, m.h - o.y]
      ].sort((a, b) => a[2] - b[2]),
      [ex, ey] = edges[0];
    const out = { x: o.x + ex * 6, y: o.y + ey * 6, id: 'edge' };
    const d = (m.roads?.length && roadDirection(m, o, out)) || null;
    // roadDirection snaps to the tangent; outward means along the edge normal.
    let dx = d && d.mode === 'road' ? d.dx : ex,
      dy = d && d.mode === 'road' ? d.dy : ey;
    if (dx * ex + dy * ey < 0) (dx = -dx), (dy = -dy);
    return { dx, dy };
  };

  /** Places every sign of a map and gives it its arms. Returns a log. */
  C.buildSignposts = function (m) {
    const log = [];
    for (const o of m.objects || []) {
      if (o.type !== 'sign') continue;
      if (verge(m, o)) log.push('moved ' + o.id + ' from ' + o.signMoved.from + ' to the verge at ' + o.x + ',' + o.y);
      o.arms = C.signArms(m, o);
      log.push(o.id + ': ' + o.arms.map(a => a.to + ' (' + a.mode + ')').join(', '));
    }
    for (const o of m.objects || [])
      if (o.type === 'exit' && /^ub-road-/.test(o.id || '')) {
        o.waymark = C.waymarkDirection(m, o);
        log.push(o.id + ': waymark ' + o.waymark.dx.toFixed(2) + ',' + o.waymark.dy.toFixed(2));
      }
    m.signposts = { revision: SPEC.revision, log };
    return log;
  };
  for (const m of Object.values(C.MAPS || {})) C.buildSignposts(m);
})();
