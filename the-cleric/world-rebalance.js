'use strict';
// Separate distant destinations and make each one reachable along a country road.
(() => {
  const C = Cleric,
    m = C.MAPS.village;
  if (!m) return;
  const moves = [
    ['ab-hospice-door', 5.5, 6.5, [12.5, 29.5]],
    ['st-house-door', 30.5, 7.5, [43, 13]],
    ['ub-road-ub_border', 5.5, 53.5, [17, 39]],
    ['st-shrine-door', 94.5, 27.5, [117, 14]],
    ['watchfort-door', 98.5, 5.5, [117, 14]],
    ['ab-abbey-door', 113.5, 44.5, [128.5, 24.5]],
    ['ub-road-ub_pass', 139.5, 4.5, [128.5, 24.5]],
    ['ub-road-ub_marsh', 139.5, 110.5, [131, 88]],
    ['ab-garden-door', 25.5, 88.5, [9.5, 75.5]],
    ['ab-mine-door', 77.5, 116.5, [92, 102]],
    ['st-procession-door', 46.5, 89.5, [62.5, 101.5]]
  ];
  function clear(x, y, r) {
    for (let yy = Math.floor(y - r); yy <= y + r; yy++)
      for (let xx = Math.floor(x - r); xx <= x + r; xx++)
        if (xx > 1 && yy > 1 && xx < m.w - 2 && yy < m.h - 2 && m.ground[yy]?.[xx] !== 3) {
          m.grid[yy][xx] = 0;
          m.ground[yy][xx] = 2;
        }
  }
  for (const [id, x, y, from] of moves) {
    const o = m.objects.find(o => o.id === id);
    if (!o) continue;
    const old = { x: o.x, y: o.y };
    o.x = x;
    o.y = y;
    for (const mark of m.landmarks)
      if (
        mark.id === id + '-mark' ||
        mark.id === id + '-landmark' ||
        (mark.name === o.label && Math.hypot(mark.x - old.x, mark.y - old.y) < 5)
      ) {
        mark.x = x;
        mark.y = y;
      }
    const dx = x - from[0],
      dy = y - from[1],
      steps = Math.ceil(Math.hypot(dx, dy) * 2);
    for (let i = 0; i <= steps; i++)
      clear(from[0] + (dx * i) / steps, from[1] + (dy * i) / steps, 1);
    clear(x, y, 2);
    m.roads.push({ points: [from, [x, y]], width: 2.6, surface: 2 });
    m.props = m.props.filter(p => p.type !== 'tree' || Math.hypot(p.x - x, p.y - y) > 3);
  }
  // These ordinary roadside markers repeat the settlement altar's visual and
  // make the countryside cluttered. Named shelters and indoor rests stay usable.
  const roadside = new Set([
    'south-meadow-rest',
    'old-graves-rest',
    'west-copse-rest',
    'rest-cemetery-road',
    'rest-mill-bank',
    'rest-abbey-road'
  ]);
  m.objects = m.objects.filter(o => !roadside.has(o.id));
})();
