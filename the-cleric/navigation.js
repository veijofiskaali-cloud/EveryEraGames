'use strict';
(() => {
  const C = Cleric;
  C.canStand = (m, x, y, r = 0.22) =>
    C.walkable(m, x - r, y - r) &&
    C.walkable(m, x + r, y - r) &&
    C.walkable(m, x - r, y + r) &&
    C.walkable(m, x + r, y + r);
  C.clearRoute = function (m, a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 8);
    for (let i = 1; i <= n; i++)
      if (!C.canStand(m, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  };
  // Eight directions, physical clearance and string pulling: tiles are collision data,
  // never a sequence of mandatory stops. A binary heap keeps long country routes cheap.
  C.route = function (m, start, end) {
    const goal = C.canStand(m, end.x, end.y)
      ? { x: end.x, y: end.y }
      : { x: Math.floor(end.x) + 0.5, y: Math.floor(end.y) + 0.5 };
    if (!C.canStand(m, goal.x, goal.y)) return [];
    if (C.clearRoute(m, start, goal))
      return Math.hypot(goal.x - start.x, goal.y - start.y) > 0.005 ? [goal] : [];
    const sx = Math.floor(start.x),
      sy = Math.floor(start.y),
      ex = Math.floor(goal.x),
      ey = Math.floor(goal.y),
      size = m.w * m.h,
      cost = new Float32Array(size).fill(Infinity),
      prev = new Int32Array(size).fill(-1),
      heap = [],
      closed = new Uint8Array(size),
      sk = sy * m.w + sx,
      gk = ey * m.w + ex;
    const push = n => {
      heap.push(n);
      let i = heap.length - 1;
      while (i) {
        const p = (i - 1) >> 1;
        if (heap[p].f <= n.f) break;
        heap[i] = heap[p];
        i = p;
      }
      heap[i] = n;
    };
    const pop = () => {
      const top = heap[0],
        n = heap.pop();
      if (heap.length) {
        let i = 0;
        while (i * 2 + 1 < heap.length) {
          let j = i * 2 + 1;
          if (j + 1 < heap.length && heap[j + 1].f < heap[j].f) j++;
          if (heap[j].f >= n.f) break;
          heap[i] = heap[j];
          i = j;
        }
        heap[i] = n;
      }
      return top;
    };
    cost[sk] = 0;
    push({ k: sk, f: 0 });
    while (heap.length) {
      const { k } = pop();
      if (closed[k]) continue;
      closed[k] = 1;
      if (k === gk) {
        const raw = [goal];
        let p = k;
        while (p !== sk && p >= 0) {
          raw.unshift({ x: (p % m.w) + 0.5, y: Math.floor(p / m.w) + 0.5 });
          p = prev[p];
        }
        const startCenter = { x: sx + 0.5, y: sy + 0.5 };
        if (Math.hypot(startCenter.x - start.x, startCenter.y - start.y) > 0.005)
          raw.unshift(startCenter);
        const out = [];
        let anchor = start,
          i = 0;
        while (i < raw.length) {
          let j = i;
          while (j + 1 < raw.length && C.clearRoute(m, anchor, raw[j + 1])) j++;
          if (!C.clearRoute(m, anchor, raw[j])) return [];
          out.push(raw[j]);
          anchor = raw[j];
          i = j + 1;
        }
        return out;
      }
      const x = k % m.w,
        y = Math.floor(k / m.w);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1]
      ]) {
        const xx = x + dx,
          yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= m.w || yy >= m.h || !C.canStand(m, xx + 0.5, yy + 0.5))
          continue;
        if (
          dx &&
          dy &&
          (!C.walkable(m, x + dx + 0.5, y + 0.5) || !C.walkable(m, x + 0.5, y + dy + 0.5))
        )
          continue;
        const nk = yy * m.w + xx,
          v = cost[k] + (dx && dy ? Math.SQRT2 : 1);
        if (v >= cost[nk]) continue;
        cost[nk] = v;
        prev[nk] = k;
        push({ k: nk, f: v + Math.hypot(ex - xx, ey - yy) });
      }
    }
    return [];
  };
  C.renderPosition = (e, alpha = 1) => ({
    x: e.prevX === undefined ? e.x : e.prevX + (e.x - e.prevX) * alpha,
    y: e.prevY === undefined ? e.y : e.prevY + (e.y - e.prevY) * alpha
  });
  C.walkFrame = (step, count) =>
    Math.floor((((((step || 0) % 2.15) + 2.15) % 2.15) / 2.15) * count) % count;
})();
