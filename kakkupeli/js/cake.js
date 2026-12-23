'use strict';
/* Kakun piirtäminen canvasille ja kakun pinnan osumatestaus. */
(function () {
  const MARK = { rose: 84, star: 76, sprinkle: 88, paint: 66 };
  const DECO = KK.DECO_SIZE = 58;
  const ICONS = window.KK_ICONS;           // {cols, rows, cell, f, map}

  KK.shapeOf = function (a) {
    if (a.type === 1) return a.layers === 3 ? 'tiers3' : 'tiers2';
    return a.mold === 1 ? 'heart' : a.mold === 2 ? 'star' : a.type === 0 ? 'ring' : 'round';
  };
  /* Kuvat, joista kakun runko koostuu, alimmasta ylimpään */
  KK.cakeLayers = function (a, o) {
    const s = KK.shapeOf(a), out = [], naked = o && o.naked;
    if (!(o && o.noPlate)) out.push('plate_' + (a.plate ? KK.colorIndex(a.plate) + 1 : 0));
    const color = naked ? null : a.color || (o && o.preview && a.type !== 0 ? KK.defaultColor(a.type) : null);
    if (a.type === 0) { out.push('dry_' + s + '_' + (a.flavor || 0)); if (color) out.push('glaze_' + s + '_' + KK.colorIndex(color)); }
    else {
      out.push(color ? 'frost_' + s + '_' + KK.colorIndex(color) : 'sponge_' + s + '_' + (a.flavor || 0));
      if (a.fill) out.push('fill_' + s + '_' + (a.filling || 0));
      if (color && a.type === 2) out.push('roses_' + s);
      if (color && a.type === 3) out.push('sand_' + s);
    }
    if (a.cut) out.push('cut_' + s);
    return out;
  };
  /* Näkymärajaus: kerroskakut tarvitsevat enemmän korkeutta */
  KK.cakeView = function (a) { return a.type === 1 ? [30, 44, 540, 392] : [30, 84, 540, 352]; };

  KK.inCake = function (x, y, a) {
    const h = window.KK_HIT[KK.shapeOf(a)], row = h.rows[Math.floor(y / h.step)];
    if (!row) return false;
    for (let i = 0; i < row.length; i += 2) if (x >= row[i] && x <= row[i + 1]) return true;
    return false;
  };
  /* Korjattavan kakun valmiit koristepaikat */
  KK.repairSpots = function (a) {
    return { ring: [[204, 236], [398, 240]], round: [[232, 224], [368, 238]], heart: [[222, 214], [378, 216]], star: [[238, 226], [362, 226]], tiers2: [[206, 292], [394, 292]], tiers3: [[206, 292], [394, 292]] }[KK.shapeOf(a)];
  };
  KK.keyboardSpot = function (a) {
    const n = a.decos.length;
    for (let i = 0; i < 200; i++) { const x = 190 + ((n + i) * 47) % 221, y = 215 + (Math.floor((n + i) / 5) * 23) % 110; if (KK.inCake(x, y, a)) return { x: x, y: y }; }
    return { x: 300, y: 300 };
  };

  function vx(a, x) { return a.rotation ? 600 - x : x; }
  KK.drawMark = function (g, a, m) {
    const s = MARK[m.kind] || 60, img = KK.sprite('mark_' + m.kind + '_' + KK.colorIndex(m.color));
    if (img) g.drawImage(img, vx(a, m.x) - s / 2, m.y - s / 2, s, s);
  };
  KK.drawIcon = function (g, emoji, x, y, size) {
    const i = ICONS.map[emoji], img = KK.sprite('icons'); if (i === undefined || !img) return;
    g.drawImage(img, (i % ICONS.cols) * ICONS.cell, Math.floor(i / ICONS.cols) * ICONS.cell, ICONS.cell, ICONS.cell, x - size / 2, y - size / 2, size, size);
  };
  KK.drawDeco = function (g, a, d, lift) {
    const x = vx(a, d.x), y = d.y, z = lift ? DECO * 1.16 : DECO;
    g.save();
    g.translate(x + 3, y + DECO * .4); g.scale(1, .34);
    const r = DECO * .46, gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(70,40,25,' + (lift ? .26 : .42) + ')'); gr.addColorStop(1, 'rgba(70,40,25,0)');
    g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
    KK.drawIcon(g, KK.DECOS[d.id].emoji, x, y - (lift ? 12 : 3), z);
  };
  KK.markNames = function (a) {
    const n = {}; a.marks.forEach(function (m) { n['mark_' + m.kind + '_' + KK.colorIndex(m.color)] = 1; }); return Object.keys(n);
  };
  KK.sortedDecos = function (a) { return a.decos.map(function (d, i) { return { d: d, i: i }; }).sort(function (p, q) { return p.d.y - q.d.y || p.i - q.i; }); };
  KK.decoAt = function (a, x, y) {
    const l = KK.sortedDecos(a);
    for (let i = l.length - 1; i >= 0; i--) if (Math.abs(l[i].d.x - x) < 26 && Math.abs(l[i].d.y - 3 - y) < 27) return l[i].i;
    return -1;
  };

  /* Valmis kakku erilliselle canvasille (kortit, albumi, ikkunat, kuvan lataus) */
  KK.paintCake = function (cv, a, o, done) {
    const names = KK.cakeLayers(a, o).concat(KK.markNames(a), ['icons']);
    KK.need(names, function () {
      const g = cv.getContext('2d'), v = KK.cakeView(a), k = Math.min(cv.width / v[2], cv.height / v[3]);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      if (o && o.background) { g.fillStyle = o.background; g.fillRect(0, 0, cv.width, cv.height); }
      g.setTransform(k, 0, 0, k, (cv.width - v[2] * k) / 2 - v[0] * k, (cv.height - v[3] * k) / 2 - v[1] * k);
      g.imageSmoothingQuality = 'high';
      KK.cakeLayers(a, o).forEach(function (n) { KK.blit(g, n); });
      a.marks.forEach(function (m) { KK.drawMark(g, a, m); });
      KK.sortedDecos(a).forEach(function (q) { KK.drawDeco(g, a, q.d); });
      if (done) done();
    });
  };
})();
