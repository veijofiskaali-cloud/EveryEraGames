'use strict';
/* Kakun piirtäminen canvasille ja kakun pinnan osumatestaus. */
(function () {
  const MARK = { rose: 84, star: 76, sprinkle: 88, paint: 66, pearl: 82, heart: 88, mix: 90, gold: 88 };
  /* Iso koriste ja kynttilä: kuvan leveys kakulla, jalan paikka kuvassa (0-1) ja sydämen etäisyys jalasta */
  const TOP = { w: 124, foot: .893 }, CAN = { w: 96, foot: .847, wick: 63 };
  const DECO = KK.DECO_SIZE = 58;
  const ICONS = window.KK_ICONS;           // {cols, rows, cell, f, map}

  KK.shapeOf = function (a) {
    const t = KK.TYPES[a.type]; if (t.special) return 'sp_' + t.key;
    if (a.type === 1) return a.layers === 3 ? 'tiers3' : 'tiers2';
    return a.mold === 1 ? 'heart' : a.mold === 2 ? 'star' : a.type === 0 ? 'ring' : 'round';
  };
  /* Kuvat, joista kakun runko koostuu, alimmasta ylimpään */
  KK.cakeLayers = function (a, o) {
    const sp = KK.TYPES[a.type].special, naked = o && o.naked, s = sp && naked ? 'round' : KK.shapeOf(a), out = [];
    if (!(o && o.noPlate)) out.push('plate_' + (a.plate ? KK.colorIndex(a.plate) + 1 : 0));
    const color = naked ? null : a.color || (o && o.preview && a.type !== 0 ? KK.defaultColor(a.type) : null);
    if (sp && !naked) out.push(s + '_' + KK.colorIndex(color || KK.defaultColor(a.type)));
    else if (a.type === 0) { out.push('dry_' + s + '_' + (a.flavor || 0)); if (color) out.push('glaze_' + s + '_' + KK.colorIndex(color)); }
    else {
      out.push(color ? 'frost_' + s + '_' + KK.colorIndex(color) : 'sponge_' + s + '_' + (a.flavor || 0));
      if (a.fill) out.push('fill_' + s + '_' + (a.filling || 0));
      if (color && a.type === 2) out.push('roses_' + s);
      if (color && a.type === 3) out.push('sand_' + s);
    }
    if (a.cut && !sp) out.push('cut_' + s);
    return out;
  };
  /* Näkymärajaus: kerroskakut tarvitsevat enemmän korkeutta */
  KK.cakeView = function (a) { return KK.TYPES[a.type].special ? [30, 12, 540, 424] : a.type === 1 ? [30, 44, 540, 392] : [30, 84, 540, 352]; };

  KK.inCake = function (x, y, a) {
    const h = window.KK_HIT[KK.shapeOf(a)], row = h.rows[Math.floor(y / h.step)];
    if (!row) return false;
    for (let i = 0; i < row.length; i += 2) if (x >= row[i] && x <= row[i + 1]) return true;
    return false;
  };
  /* Pienen sormen osuma: vähän kakun ohi mennyt napautus siirtyy lähimpään kohtaan kakun pinnalla. Palauttaa null, jos kakku on kauempana kuin r. */
  KK.nearCake = function (x, y, a, r) {
    if (KK.inCake(x, y, a)) return { x: x, y: y };
    for (let d = 6; d <= r; d += 6) for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, px = Math.round(x + Math.cos(t) * d), py = Math.round(y + Math.sin(t) * d); if (KK.inCake(px, py, a)) return { x: px, y: py }; }
    return null;
  };
  /* Korjattavan kakun valmiit koristepaikat */
  KK.repairSpots = function (a) {
    return { ring: [[204, 236], [398, 240]], round: [[232, 224], [368, 238]], heart: [[222, 214], [378, 216]], star: [[238, 226], [362, 226]], tiers2: [[206, 292], [394, 292]], tiers3: [[206, 292], [394, 292]] }[KK.shapeOf(a)] || surfaceSpots(a);
  };
  /* Erikoiskakku: kaksi paikkaa pinnalta alhaalta reunoilta */
  function surfaceSpots(a) {
    for (let y = 330; y > 200; y -= 6) for (let dx = 110; dx > 40; dx -= 10) if (KK.inCake(300 - dx, y, a) && KK.inCake(300 + dx, y, a)) return [[300 - dx, y], [300 + dx, y]];
    return [[270, 300], [330, 300]];
  }
  /* Kynttilöiden paikat kaarella kakun päällä: n kappaletta vasemmalta oikealle */
  KK.ARC = { ring: [170, 430, 277, 226], round: [172, 428, 262, 222], heart: [176, 424, 246, 214], star: [206, 394, 262, 236], tiers2: [226, 374, 208, 190], tiers3: [250, 350, 156, 146] };
  KK.candleSpots = function (a, n) {
    const q = KK.TYPES[a.type].arc || KK.ARC[KK.shapeOf(a)], out = [];
    for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : (i / (n - 1) * 2 - 1) * Math.min(1, .3 + n * .12); out.push({ x: Math.round((q[0] + q[1]) / 2 + u * (q[1] - q[0]) / 2), y: Math.round(q[2] + (q[3] - q[2]) * u * u) }); }
    return out;
  };
  KK.keyboardSpot = function (a) {
    const n = a.decos.length;
    for (let i = 0; i < 200; i++) { const x = 190 + ((n + i) * 47) % 221, y = 215 + (Math.floor((n + i) / 5) * 23) % 110; if (KK.inCake(x, y, a)) return { x: x, y: y }; }
    return { x: 300, y: 300 };
  };

  function vx(a, x) { return a.rotation ? 600 - x : x; }
  KK.markName = function (m) { return 'mark_' + m.kind + '_' + (m.kind === 'mix' || m.kind === 'gold' ? 0 : KK.colorIndex(m.color)); };
  KK.drawMark = function (g, a, m) {
    const s = MARK[m.kind] || 60, img = KK.sprite(KK.markName(m));
    if (img) g.drawImage(img, vx(a, m.x) - s / 2, m.y - s / 2, s, s);
  };
  KK.drawIcon = function (g, emoji, x, y, size) {
    const i = ICONS.map[emoji], img = KK.sprite('icons'); if (i === undefined || !img) return;
    g.drawImage(img, (i % ICONS.cols) * ICONS.cell, Math.floor(i / ICONS.cols) * ICONS.cell, ICONS.cell, ICONS.cell, x - size / 2, y - size / 2, size, size);
  };
  KK.drawDeco = function (g, a, d, lift) {
    const x = vx(a, d.x), y = d.y, z = lift ? DECO * 1.16 : DECO;
    if (d.top || d.can) {
      const q = d.top ? TOP : CAN, w = q.w * (lift ? 1.1 : 1), im = KK.sprite(KK.decoName(d)), r2 = d.top ? 34 : 13;
      g.save(); g.translate(x + 2, y); g.scale(1, .36); const sh = g.createRadialGradient(0, 0, 0, 0, 0, r2); sh.addColorStop(0, 'rgba(70,40,25,.45)'); sh.addColorStop(1, 'rgba(70,40,25,0)'); g.fillStyle = sh; g.fillRect(-r2, -r2, r2 * 2, r2 * 2); g.restore();
      if (im) g.drawImage(im, x - w / 2, y + 3 - w * q.foot - (lift ? 9 : 0), w, w); return;
    }
    g.save();
    g.translate(x + 3, y + DECO * .4); g.scale(1, .34);
    const r = DECO * .46, gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(70,40,25,' + (lift ? .26 : .42) + ')'); gr.addColorStop(1, 'rgba(70,40,25,0)');
    g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
    KK.drawIcon(g, KK.DECOS[d.id].emoji, x, y - (lift ? 12 : 3), z);
  };
  KK.decoName = function (d) { return d.top ? 'top_' + d.top : d.can ? 'can_' + d.can + '_' + (d.c || 0) : 'icons'; };
  /* Kynttilän liekin paikka */
  KK.wick = function (a, d) { return { x: vx(a, d.x), y: d.y + 3 - CAN.wick }; };
  KK.markNames = function (a) {
    const n = {}; a.marks.forEach(function (m) { n[KK.markName(m)] = 1; }); a.decos.forEach(function (d) { n[KK.decoName(d)] = 1; }); return Object.keys(n);
  };
  KK.sortedDecos = function (a) { return a.decos.map(function (d, i) { return { d: d, i: i }; }).sort(function (p, q) { return p.d.y - q.d.y || p.i - q.i; }); };
  KK.decoAt = function (a, x, y) {
    const l = KK.sortedDecos(a);
    for (let i = l.length - 1; i >= 0; i--) { const d = l[i].d, dx = Math.abs(d.x - x), up = d.y - y; if (d.top ? dx < 34 && up > -10 && up < 86 : d.can ? dx < 17 && up > -10 && up < 66 : dx < 26 && Math.abs(up - 3) < 27) return l[i].i; }
    return -1;
  };

  /* Valmis kakku erilliselle canvasille (kortit, albumi, ikkunat, kuvan lataus) */
  KK.drawCake = function (g, a, o) {
    KK.cakeLayers(a, o).forEach(function (n) { KK.blit(g, n); }); a.marks.forEach(function (m) { KK.drawMark(g, a, m); }); KK.sortedDecos(a).forEach(function (q) { KK.drawDeco(g, a, q.d); });
  };
  KK.cakeNames = function (a, o) { return KK.cakeLayers(a, o).concat(KK.markNames(a)); };
  KK.paintCake = function (cv, a, o, done) {
    const names = KK.cakeNames(a, o);
    KK.need(names, function () {
      const g = cv.getContext('2d'), v = KK.cakeView(a), k = Math.min(cv.width / v[2], cv.height / v[3]);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      if (o && o.background) { g.fillStyle = o.background; g.fillRect(0, 0, cv.width, cv.height); }
      g.setTransform(k, 0, 0, k, (cv.width - v[2] * k) / 2 - v[0] * k, (cv.height - v[3] * k) / 2 - v[1] * k);
      g.imageSmoothingQuality = 'high';
      KK.drawCake(g, a, o);
      if (done) done();
    });
  };
})();
