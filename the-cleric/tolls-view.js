'use strict';
// Drawing for the Tolls (tolls.js): the old bell-rope beside Bellhollow's bell
// tower, the ward over warded elites, the peal that carries the cleric into a
// toll and answers it, and the Tolls section of the Development screen.
// Procedural, no image assets.
(() => {
  const C = Cleric;
  if (!C.Renderer || !C.TOLLS) return;
  const R = C.Renderer.prototype,
    U = 29, // pixels per world unit on the ground
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => 1 - Math.pow(1 - t, 3),
    iso = (dx, dy, z = 0) => [(dx - dy) * U, (dx + dy) * U * 0.5 - z];
  const esc = s =>
    String(s).replace(
      /[&<>"]/g,
      ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]
    );
  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function glow(c, x, y, r, hex, a) {
    if (!c.createRadialGradient || a <= 0) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(hex, a));
    g.addColorStop(1, rgba(hex, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  /** An ellipse on the ground, radius in pixels. */
  function ground(c, r, hex, width, a, z = 0) {
    if (a <= 0) return;
    c.strokeStyle = rgba(hex, a);
    c.lineWidth = width;
    c.beginPath();
    c.ellipse(0, -z, r, r * 0.5, 0, 0, Math.PI * 2);
    c.stroke();
  }
  function poly(c, pts, fill, stroke) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.stroke();
    }
  }

  // ---- The old bell-rope ------------------------------------------------------------
  function rope(r) {
    const c = r.ctx,
      g = r.g,
      t = g.time || 0,
      ringing = g.fx.some(f => f.type === 'tollpeal'),
      sway = Math.sin(t * 1.3) * (ringing ? 0.5 : 0.08);
    r.shadow(24, 8);
    // Two weathered posts and a crossbeam with a little roof.
    c.lineCap = 'round';
    for (const x of [-15, 15]) {
      poly(
        c,
        [
          [x - 3, 0],
          [x + 3, 0],
          [x + 2.5, -62],
          [x - 2.5, -62]
        ],
        '#5a4430',
        '#2b2118'
      );
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(x + 0.5, -60, 2, 58);
    }
    poly(
      c,
      [
        [-21, -60],
        [21, -60],
        [21, -66],
        [-21, -66]
      ],
      '#6a5038',
      '#2b2118'
    );
    poly(
      c,
      [
        [-24, -66],
        [24, -66],
        [14, -76],
        [-14, -76]
      ],
      '#4a3a2c',
      '#241b14'
    );
    // The bell, swinging on its yoke.
    c.save();
    c.translate(0, -60);
    c.rotate(sway);
    c.fillStyle = '#2b2118';
    c.fillRect(-2, 0, 4, 5);
    const bell = c.createLinearGradient ? c.createLinearGradient(-9, 0, 9, 0) : '#a77c3e';
    if (bell.addColorStop) {
      bell.addColorStop(0, '#6d4f27');
      bell.addColorStop(0.45, '#c9994e');
      bell.addColorStop(1, '#5d4120');
    }
    c.fillStyle = bell;
    c.beginPath();
    c.moveTo(-5, 5);
    c.quadraticCurveTo(-6, 13, -10, 19);
    c.lineTo(10, 19);
    c.quadraticCurveTo(6, 13, 5, 5);
    c.closePath();
    c.fill();
    c.strokeStyle = '#3a2814';
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = '#3a2814';
    c.beginPath();
    c.arc(0, 20, 2, 0, Math.PI * 2);
    c.fill();
    // The rope, frayed at the end, falls from the bell.
    c.strokeStyle = '#c8b089';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 21);
    c.quadraticCurveTo(2 + Math.sin(t * 1.7) * 2, 34, 1, 46);
    c.stroke();
    c.strokeStyle = '#9c8662';
    c.lineWidth = 1;
    for (const dx of [-2, 0, 2]) {
      c.beginPath();
      c.moveTo(1, 46);
      c.lineTo(1 + dx, 51);
      c.stroke();
    }
    c.restore();
    // A warm light under the roof: brighter while a toll rings.
    const pulse = 0.6 + Math.sin(t * 2.2) * 0.2;
    glow(c, 0, -50, ringing ? 60 : 34, '#e6c27d', (ringing ? 0.4 : 0.16) * pulse);
    if (g.tollState?.().best) {
      // Notches cut in the left post, one for each toll answered (up to ten shown).
      const n = Math.min(10, g.tollState().best);
      c.strokeStyle = 'rgba(233,210,160,0.75)';
      c.lineWidth = 1;
      for (let i = 0; i < n; i++) {
        c.beginPath();
        c.moveTo(-17, -12 - i * 4);
        c.lineTo(-13, -13 - i * 4);
        c.stroke();
      }
    }
    // Ribbons tied to the right post, one for each penance kept (penances.js).
    const kept = g.tollState ? g.tollState().penances || {} : {};
    let row = 0;
    for (const [id, pen] of Object.entries(C.TOLL_PENANCES || {})) {
      if (!kept[id]) continue;
      const y = -46 + row++ * 9,
        flutter = Math.sin(t * 2.4 + row * 1.3) * (ringing ? 2.2 : 0.9);
      c.fillStyle = pen.color;
      c.strokeStyle = 'rgba(30,22,16,0.8)';
      c.lineWidth = 0.8;
      // The knot around the post.
      c.fillRect(12, y - 1.5, 6, 3);
      c.strokeRect(12, y - 1.5, 6, 3);
      // Two tails in the wind.
      for (const k of [0, 1])
        poly(
          c,
          [
            [18, y - 1 + k * 2],
            [26 + flutter, y + 2 + k * 3],
            [24 + flutter, y + 5 + k * 3],
            [18, y + 1 + k * 2]
          ],
          pen.color,
          'rgba(30,22,16,0.6)'
        );
    }
  }
  const object = R.object;
  R.object = function (e) {
    if (e.type === 'tollrope') return rope(this);
    return object.call(this, e);
  };

  // ---- Warded elites ----------------------------------------------------------------
  function ward(r, e) {
    const c = r.ctx,
      t = r.g.time || 0,
      big = e.boss ? 1.4 : 1;
    const pulse = 0.8 + Math.sin(t * 4) * 0.2;
    c.save();
    // A turning hexagon on the ground, filled faintly and edged in gold.
    c.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = t * 0.9 + (i / 6) * Math.PI * 2,
        x = Math.cos(a) * 27 * big,
        y = Math.sin(a) * 13.5 * big;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.fillStyle = 'rgba(240,215,154,' + 0.16 * pulse + ')';
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.55)';
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = 'rgba(246,224,164,' + 0.95 * pulse + ')';
    c.lineWidth = 2.2;
    c.stroke();
    // A shell of light over the body, shimmering along its edge.
    c.globalCompositeOperation = 'lighter';
    c.beginPath();
    c.ellipse(0, -36 * big, 23 * big, 42 * big, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(240,215,154,' + 0.07 * pulse + ')';
    c.fill();
    c.setLineDash?.([7, 5]);
    c.lineDashOffset = -t * 30;
    c.strokeStyle = 'rgba(246,224,164,' + 0.7 * pulse + ')';
    c.lineWidth = 1.8;
    c.stroke();
    c.setLineDash?.([]);
    // Three runes circling at chest height, brighter in front.
    for (let i = 0; i < 3; i++) {
      const a = -t * 1.6 + (i / 3) * Math.PI * 2,
        x = Math.cos(a) * 24 * big,
        y = Math.sin(a) * 10 * big - 36 * big,
        front = Math.sin(a) > 0;
      c.globalAlpha = front ? 1 : 0.5;
      c.fillStyle = '#fff0c4';
      c.beginPath();
      c.moveTo(x, y - 7);
      c.lineTo(x + 4.5, y);
      c.lineTo(x, y + 7);
      c.lineTo(x - 4.5, y);
      c.closePath();
      c.fill();
      glow(c, x, y, 14, '#f0d79a', 0.55);
    }
    c.restore();
  }
  const actor = R.actor;
  R.actor = function (e) {
    const out = actor.call(this, e);
    if (e.type !== 'player' && this.g.tollWardUp?.(e)) ward(this, e);
    return out;
  };

  // ---- The peal and the broken ward -------------------------------------------------
  function peal(r, f, t) {
    const c = r.ctx,
      col = f.color || '#e6c27d';
    // Three rings of bronze light run out along the ground, one after another.
    for (let i = 0; i < 3; i++) {
      const k = clamp((t - i * 0.14) / 0.7);
      if (k > 0 && k < 1) {
        ground(c, 18 + ease(k) * (f.answered ? 230 : 180), col, 3 - i * 0.6, (1 - k) * 0.9);
        ground(c, 10 + ease(k) * 120, '#ffffff', 1, (1 - k) * 0.5);
      }
    }
    // A column of light, and the sound rising off the bell as arcs.
    const a = Math.sin(clamp(t * 1.4) * Math.PI);
    if (c.createLinearGradient && a > 0) {
      const g = c.createLinearGradient(0, -220, 0, 0);
      g.addColorStop(0, rgba(col, 0));
      g.addColorStop(1, rgba(col, 0.32 * a));
      c.fillStyle = g;
      c.globalCompositeOperation = 'lighter';
      c.fillRect(-16 - a * 10, -220, 32 + a * 20, 220);
      c.globalCompositeOperation = 'source-over';
    }
    for (let i = 0; i < 5; i++) {
      const k = clamp((t - i * 0.1) / 0.8);
      if (k <= 0 || k >= 1) continue;
      c.strokeStyle = rgba(col, (1 - k) * 0.8);
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, -70 - k * 110, 10 + k * 34, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    }
    if (f.answered)
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2,
          k = ease(clamp(t / 0.9)),
          [x, y] = iso(Math.cos(ang) * k * 3.2, Math.sin(ang) * k * 3.2, 30 + k * 30);
        glow(c, x, y, 7, '#fff3cf', (1 - t) * 0.9);
      }
    glow(c, 0, -40, 90, col, (1 - t) * 0.35);
  }
  function wardBreak(r, f, t) {
    const c = r.ctx;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3,
        k = ease(t),
        [x, y] = iso(Math.cos(ang) * k * 1.3, Math.sin(ang) * k * 1.3, 34 - t * 20);
      c.save();
      c.translate(x, y);
      c.rotate(ang + t * 4);
      c.fillStyle = rgba(f.color || '#f0d79a', 1 - t);
      c.fillRect(-4, -1.5, 8, 3);
      c.restore();
    }
    ground(c, 14 + t * 30, f.color || '#f0d79a', 2, 1 - t);
  }
  const effect = R.effect;
  R.effect = function (f) {
    if (f.type !== 'tollpeal' && f.type !== 'tollward') return effect.call(this, f);
    if (this.isEntityVisible?.({ x: f.x, y: f.y }) === false) return;
    const s = this.screen(f.x, f.y),
      t = clamp(1 - f.life / Math.max(0.001, f.total)),
      c = this.ctx;
    c.save();
    c.translate(s.x, s.y);
    try {
      if (f.type === 'tollpeal') peal(this, f, t);
      else wardBreak(this, f, t);
    } finally {
      c.restore();
    }
  };

  // ---- The Development screen ---------------------------------------------------------
  /** The penances kept, with the highest toll answered under each (penances.js). */
  function penances(game, T) {
    const P = C.TOLL_PENANCES;
    if (!P || !game.penancesOpen?.()) return '';
    const kept = T.penances || {},
      ids = Object.keys(P),
      a = game.activeToll()?.penances || [],
      k = C.TOLLS;
    return (
      '<div class="ledger-columns"><div class="ledger-column penances"><h4>Penances kept<strong>' +
      ids.filter(id => kept[id]).length +
      ' / ' +
      ids.length +
      '</strong></h4><ul>' +
      ids
        .map(
          id =>
            '<li' +
            (kept[id] ? '' : ' class="unkept"') +
            '><b style="color:' +
            P[id].color +
            '">' +
            esc(P[id].name) +
            (kept[id] ? ' · Toll ' + C.roman(kept[id]) : ' · not yet kept') +
            (a.includes(id) ? ' · kept now' : '') +
            '.</b> ' +
            esc(P[id].rule) +
            ' <i>Reward: ' +
            esc(C.penanceReward(id)) +
            '.</i></li>'
        )
        .join('') +
      (k.pairFrom
        ? '<li class="paired"><b>Two penances together' +
          (T.paired ? ' · Toll ' + C.roman(T.paired) : ' · not yet kept') +
          (a.length > 1 ? ' · kept now' : '') +
          '.</b> From Toll ' +
          C.roman(k.pairFrom) +
          ' a second penance can be bound to the first. Every rule holds, the rewards stack' +
          ' and the bell adds +' +
          k.pairItems +
          ' rare ' +
          (k.pairItems === 1 ? 'piece' : 'pieces') +
          '.</li>'
        : '') +
      '</ul></div></div>'
    );
  }
  /** Adds the Tolls to the Development screen once the bell-rope is untied. */
  C.drawTolls = function (host, game) {
    const T = game.tollState(),
      active = game.activeToll();
    if (!C.tollsOpen(game.flags) && !T.best) return;
    const next = game.tollPreview(game.tollLimit()),
      answered = Object.values(T.answered).reduce((a, n) => a + n, 0),
      note = id => C.TOLL_NOTES[id],
      section = document.createElement('section');
    section.className = 'book-of-hours ledger tolls';
    const heard = Object.keys(C.TOLL_NOTES).filter(id => T.heard.includes(id));
    section.innerHTML =
      '<div class="development-section-heading"><div><h3>The Tolls</h3><p>Ring the old bell-rope beside Bellhollow’s bell tower. Each toll is a fresh expedition with stronger dead and a bell-note that changes the fight. Answer a toll by silencing its guardian, and the next one opens.</p></div></div><p class="ledger-standing"><strong>' +
      (T.best ? 'Highest toll answered: Toll ' + C.roman(T.best) + '.' : 'No toll answered yet.') +
      '</strong> ' +
      (answered ? 'Answered ' + answered + (answered === 1 ? ' time' : ' times') + '. ' : '') +
      (T.broken ? 'Broken ' + T.broken + (T.broken === 1 ? ' time.' : ' times.') : '') +
      (active ? ' Toll ' + C.roman(active.tier) + ' is ringing now.' : '') +
      '</p><div class="ledger-columns"><div class="ledger-column leads"><h4>Next: ' +
      esc(next.name) +
      '<strong>' +
      next.danger +
      '</strong></h4><ul><li>' +
      esc(next.place) +
      ' · danger ' +
      next.danger +
      ' · equipment up to level ' +
      next.itemLevel +
      '</li>' +
      next.notes
        .map(id => '<li><b>' + esc(note(id).name) + '.</b> ' + esc(note(id).text) + '</li>')
        .join('') +
      '</ul></div><div class="ledger-column"><h4>Bell-notes heard<strong>' +
      heard.length +
      ' / ' +
      Object.keys(C.TOLL_NOTES).length +
      '</strong></h4><ul>' +
      (heard.length
        ? heard
            .map(id => '<li><b>' + esc(note(id).name) + '.</b> ' + esc(note(id).text) + '</li>')
            .join('')
        : '<li class="none">No bell-note heard yet.</li>') +
      '</ul></div></div>' +
      penances(game, T);
    host.append(section);
  };
})();
