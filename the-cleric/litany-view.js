'use strict';
// Drawing for litany.js: the litany panel in the HUD (its verses), the glow a high verse
// lends the cleric, technique and canticle banners, the longer techniques' and
// canticles' effects, and the Book of Hours in the Development screen.
(() => {
  const C = Cleric;
  if (!C.Renderer || !C.FLOW_DRAW) return;
  const R = C.Renderer.prototype,
    { rgba, stroke, glow, ring, bell, along, ease, clamp } = C.FLOW_DRAW,
    U = 29; // pixels per world unit on the ground

  /** A ground point at world offset (dx, dy) from the effect's centre, lifted by z. */
  const iso = (dx, dy, z = 0) => [(dx - dy) * U, (dx + dy) * U * 0.5 - z];

  function mace(c, x, y, size, color, alpha, tilt = 0) {
    if (alpha <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    stroke(
      c,
      [
        [0, -size * 1.6],
        [0, 0]
      ],
      color,
      size * 0.28,
      alpha
    );
    glow(c, 0, -size * 1.7, size * 1.3, color, alpha * 0.7);
    c.fillStyle = rgba('#fff6dc', alpha);
    c.beginPath();
    c.arc(0, -size * 1.7, size * 0.42, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      stroke(
        c,
        [
          [Math.cos(a) * size * 0.3, -size * 1.7 + Math.sin(a) * size * 0.3],
          [Math.cos(a) * size * 0.75, -size * 1.7 + Math.sin(a) * size * 0.75]
        ],
        color,
        2,
        alpha
      );
    }
    c.restore();
  }
  function lance(c, face, length, color, a) {
    const [x, y] = along(face, length);
    const pts = [
      [0, -40],
      [x, y - 40]
    ];
    stroke(c, pts, color, 12, a * 0.18);
    stroke(c, pts, color, 4, a * 0.8);
    stroke(c, pts, '#ffffff', 1.4, a);
    glow(c, x, y - 40, 18, color, a * 0.8);
  }
  function rays(c, n, r0, r1, spin, color, a, z = 0) {
    for (let i = 0; i < n; i++) {
      const ang = spin + (i / n) * Math.PI * 2,
        [x0, y0] = iso(Math.cos(ang) * r0, Math.sin(ang) * r0, z),
        [x1, y1] = iso(Math.cos(ang) * r1, Math.sin(ang) * r1, z);
      stroke(
        c,
        [
          [x0, y0],
          [x1, y1]
        ],
        color,
        i % 2 ? 2 : 4,
        a * (i % 2 ? 0.5 : 0.8)
      );
    }
  }
  function pillar(c, height, width, color, a) {
    if (a <= 0 || !c.createLinearGradient) return;
    const g = c.createLinearGradient(0, -height, 0, 0);
    g.addColorStop(0, rgba(color, 0));
    g.addColorStop(0.7, rgba(color, a * 0.55));
    g.addColorStop(1, rgba('#ffffff', a * 0.85));
    c.fillStyle = g;
    c.fillRect(-width / 2, -height, width, height);
    glow(c, 0, 0, width * 1.6, color, a * 0.7);
  }
  function saint(c, h, color, a) {
    if (a <= 0) return;
    c.fillStyle = rgba(color, a * 0.45);
    c.beginPath();
    c.moveTo(-6, -h);
    c.quadraticCurveTo(0, -h - 14, 6, -h);
    c.lineTo(16, -h * 0.2);
    c.quadraticCurveTo(0, 6, -16, -h * 0.2);
    c.closePath();
    c.fill();
    c.strokeStyle = rgba('#ffffff', a * 0.7);
    c.lineWidth = 1.2;
    c.stroke();
    glow(c, 0, -h - 4, 16, '#ffffff', a * 0.8);
    ring(c, 12, '#ffffff', 1.4, a * 0.8, h + 14); // halo
    stroke(
      c,
      [
        [14, -h * 0.9],
        [18, 2]
      ],
      '#fff2c8',
      2,
      a
    );
  }
  function wisp(c, x, y, a, color) {
    glow(c, x, y, 10, color, a);
    c.fillStyle = rgba('#ffffff', a);
    c.beginPath();
    c.arc(x, y, 2.2, 0, Math.PI * 2);
    c.fill();
  }

  /** Effects for the longer techniques and the canticles. Returns false if not ours. */
  function draw(r, c, f, t) {
    const col = f.color || '#fff2c8',
      R0 = (f.r || 1) * U,
      a = 1 - t;
    switch (f.technique) {
      case 'lauds': {
        const grow = ease(clamp(t / 0.2)),
          n = C.TECHNIQUE_TUNING.lauds.lances,
          spread = C.TECHNIQUE_TUNING.lauds.spread;
        for (let i = 0; i < n; i++)
          lance(c, f.face + (i - (n - 1) / 2) * spread, R0 * grow, col, a);
        glow(c, 0, -40, 40, col, a * 0.7);
        return true;
      }
      case 'shepherds_crook': {
        const k = 1 - ease(clamp(t / 0.5));
        ring(c, R0 * (0.3 + 0.7 * k), col, 3, a * 0.8);
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2 + t * 2,
            [x0, y0] = iso(Math.cos(ang) * f.r * k, Math.sin(ang) * f.r * k),
            [x1, y1] = iso(Math.cos(ang) * f.r * k * 0.55, Math.sin(ang) * f.r * k * 0.55);
          stroke(
            c,
            [
              [x0, y0 - 10],
              [x1, y1 - 10]
            ],
            col,
            2.4,
            a * 0.7
          );
        }
        glow(c, 0, -20, 44, col, a * 0.6);
        return true;
      }
      case 'vespers': {
        ring(c, R0 * 0.9, col, 2, a * 0.7);
        ring(c, R0 * 0.55, '#fff2c8', 1.2, a * 0.7);
        rays(c, 6, f.r * 0.55, f.r * 0.9, t * 2, col, a * 0.8);
        return true;
      }
      case 'vespers_mace': {
        const fall = clamp(t / 0.35),
          after = clamp((t - 0.35) / 0.65),
          size = f.last ? 22 : 15;
        if (t < 0.35) {
          mace(c, 0, -190 * (1 - ease(fall)) - 8, size, col, 0.4 + fall * 0.6, Math.PI);
          stroke(
            c,
            [
              [0, -230 * (1 - fall) - 60],
              [0, -190 * (1 - ease(fall)) - 30]
            ],
            col,
            6,
            0.25
          );
        } else {
          ring(c, 10 + after * R0, col, f.last ? 4 : 2.5, (1 - after) * 0.9);
          ring(c, 6 + after * R0 * 0.6, '#ffffff', 1.5, (1 - after) * 0.8);
          glow(c, 0, -14, f.last ? 70 : 40, col, (1 - after) * 0.7);
          mace(c, 0, -8, size, col, (1 - after) * 0.6, Math.PI);
        }
        return true;
      }
      case 'compline': {
        for (let k = 0; k < 2; k++) {
          const u = clamp((t - k * 0.15) / 0.8);
          ring(c, 10 + u * R0, col, 3 - k, (1 - u) * 0.8);
        }
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2,
            d = f.r * (0.3 + ((i * 37) % 10) / 14),
            [x, y] = iso(Math.cos(ang) * d, Math.sin(ang) * d, t * 60 * (1 + (i % 3) * 0.4));
          wisp(c, x, y, a * 0.8, col);
        }
        // A pale crescent over the cleric.
        c.save();
        c.globalAlpha = a;
        glow(c, 0, -120, 36, col, 0.6);
        c.fillStyle = rgba('#eef8ff', 0.9);
        c.beginPath();
        c.arc(0, -120, 14, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = rgba('#0c1218', 0.85);
        c.beginPath();
        c.arc(6, -124, 12, 0, Math.PI * 2);
        c.fill();
        c.restore();
        return true;
      }
      case 'kyrie': {
        const o = r.g.litany?.orbit,
          left = o ? clamp((o.until - r.g.time) / 0.6) : 0,
          start = clamp(t * f.total * 3);
        if (!o) return true;
        const n = C.TECHNIQUE_TUNING.kyrie.maces,
          rad = C.TECHNIQUE_TUNING.kyrie.radius,
          al = Math.min(left, start);
        ring(c, rad * U, col, 1.6, al * 0.55, 34);
        ring(c, rad * U, col, 1, al * 0.3);
        for (let i = 0; i < n; i++) {
          const ang = o.angle + (i * Math.PI * 2) / n;
          for (let k = 7; k >= 0; k--) {
            const b = ang - k * 0.09,
              [x, y] = iso(Math.cos(b) * rad, Math.sin(b) * rad, 40);
            if (k) glow(c, x, y - 20, 16 - k, col, al * (0.75 - k * 0.09));
            else {
              glow(c, x, y - 20, 30, col, al * 0.6);
              mace(c, x, y + 4, 16, col, al, ang * 0.5);
            }
          }
        }
        return true;
      }
      case 'matins': {
        const every = C.TECHNIQUE_TUNING.matins.every,
          rings = C.TECHNIQUE_TUNING.matins.rings,
          el = t * f.total,
          drop = clamp(el / 0.4),
          fade = clamp((f.total - el) / 0.4);
        // The great bell falls, then swings with each toll.
        const swing = el > 0.4 ? Math.sin((el - 0.4) * Math.PI * 2.6) * 0.18 : 0;
        c.save();
        c.translate(0, -230 + ease(drop) * 150);
        c.rotate(swing);
        glow(c, 0, 30, 90, col, 0.5 * fade);
        bell(c, 0, 70, 78, col, (0.35 + drop * 0.55) * fade);
        c.restore();
        for (let i = 0; i < rings; i++) {
          const u = clamp((el - 0.4 - i * every) / 0.7);
          if (u <= 0 || u >= 1) continue;
          ring(c, 14 + u * R0, col, 5 - i, (1 - u) * 0.95);
          ring(c, 8 + u * R0 * 0.75, '#ffffff', 2, (1 - u) * 0.8);
          for (let k = 0; k < 12; k++) {
            const ang = (k / 12) * Math.PI * 2 + i,
              [x, y] = iso(Math.cos(ang) * f.r * u, Math.sin(ang) * f.r * u, u * 40);
            glow(c, x, y, 5, '#ffe3a3', (1 - u) * 0.9);
          }
        }
        return true;
      }
      case 'gloria': {
        const u = ease(clamp(t / 0.4));
        pillar(c, 260, 46 * (1 - t * 0.5), col, a);
        rays(c, 16, 0.3, f.r * u, t * 1.4, col, a);
        rays(c, 16, 0.2, f.r * u * 0.6, -t * 1.1 + 0.2, '#ffffff', a * 0.7, 2);
        ring(c, R0 * u, col, 4, a * 0.9);
        ring(c, R0 * u * 0.92, '#ffffff', 1.5, a * 0.8);
        glow(c, 0, -60, 120, col, a * 0.35);
        return true;
      }
      case 'requiem': {
        const el = t * f.total;
        ring(c, R0, '#8fb4e0', 2, a * 0.8);
        ring(c, R0 * 0.98, '#e8f2ff', 1, a * 0.6);
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2,
            d = f.r * (0.35 + (i % 4) * 0.18),
            [x, y] = iso(Math.cos(ang) * d, Math.sin(ang) * d);
          // A grave of light opens, and a soul climbs out of it.
          c.fillStyle = rgba('#cfe6ff', a * 0.55);
          c.fillRect(x - 7, y - 2, 14, 4);
          const rise = clamp((el - 0.15 - (i % 5) * 0.06) / 1.1);
          if (rise > 0)
            wisp(c, x + Math.sin(rise * 9 + i) * 6, y - rise * 120, (1 - rise) * a, col);
        }
        glow(c, 0, -40, 90, '#bcd6f5', a * 0.4);
        return true;
      }
      case 'requiem_soul': {
        const u = ease(t);
        pillar(c, 120 * (1 - t), 18, col, a);
        wisp(c, 0, -20 - u * 60, a, col);
        ring(c, 6 + u * 30, col, 2, a * 0.8);
        return true;
      }
      case 'harvest_bell': {
        const el = t * f.total;
        // Golden sheaves gather inwards, then the bell comes down.
        if (el < 0.3) {
          const k = 1 - ease(el / 0.3);
          for (let i = 0; i < 18; i++) {
            const ang = (i / 18) * Math.PI * 2,
              [x, y] = iso(Math.cos(ang) * f.r * k, Math.sin(ang) * f.r * k);
            stroke(
              c,
              [
                [x, y],
                [x * 0.8, y * 0.8 - 18]
              ],
              col,
              3,
              0.8
            );
          }
          bell(c, 0, -200 + ease(el / 0.3) * 180, 60, col, 0.3 + (el / 0.3) * 0.6);
        } else {
          const u = clamp((el - 0.3) / (f.total - 0.3));
          bell(c, 0, -20, 60, col, (1 - u) * 0.7);
          ring(c, 14 + u * R0, col, 5, (1 - u) * 0.95);
          ring(c, 8 + u * R0 * 0.8, '#ffffff', 2, (1 - u) * 0.8);
          for (let i = 0; i < 20; i++) {
            const ang = (i / 20) * Math.PI * 2,
              d = u * f.r * (0.6 + (i % 4) * 0.12),
              [x, y] = iso(Math.cos(ang) * d, Math.sin(ang) * d, u * 30 * ((i % 3) + 1));
            glow(c, x, y, 5, '#ffcf80', (1 - u) * 0.9);
          }
          glow(c, 0, -20, 110, col, (1 - u) * 0.4);
        }
        return true;
      }
      case 'great_peal': {
        const el = t * f.total - (f.delay || 0),
          span = f.total - (f.delay || 0);
        if (el < 0) return true;
        const u = clamp(el / span),
          drop = clamp(el / 0.25);
        if (el < 0.25) bell(c, 0, -170 + ease(drop) * 150, 50, col, 0.3 + drop * 0.6);
        else {
          bell(c, 0, -20, 50, col, (1 - u) * 0.8);
          ring(c, 12 + u * R0, col, 4, (1 - u) * 0.9);
          ring(c, 6 + u * R0 * 0.7, '#fff0c8', 2, (1 - u) * 0.8);
          glow(c, 0, -20, 70, col, (1 - u) * 0.5);
        }
        return true;
      }
      case 'unbroken_vigil': {
        const u = ease(clamp(t / 0.3));
        // A dome of white light, crossed by ribs.
        c.save();
        c.globalAlpha = a;
        if (c.createRadialGradient) {
          const g = c.createRadialGradient(0, -20, 0, 0, -20, R0 * 1.1 * u);
          g.addColorStop(0, 'rgba(255,255,255,0)');
          g.addColorStop(0.8, 'rgba(255,250,235,0.18)');
          g.addColorStop(1, 'rgba(255,255,255,0.45)');
          c.fillStyle = g;
          c.beginPath();
          c.ellipse(0, 0, R0 * u, R0 * u * 1.05, 0, Math.PI, 0);
          c.ellipse(0, 0, R0 * u, R0 * u * 0.5, 0, 0, Math.PI);
          c.fill();
        }
        for (let i = -2; i <= 2; i++) {
          c.strokeStyle = 'rgba(255,255,255,0.55)';
          c.lineWidth = 1.2;
          c.beginPath();
          c.ellipse(
            0,
            0,
            Math.abs(i) === 2 ? 1 : R0 * u * (1 - Math.abs(i) * 0.33),
            R0 * u * 1.05,
            0,
            Math.PI,
            0
          );
          c.stroke();
        }
        c.restore();
        ring(c, R0 * (0.6 + t * 0.6), '#ffffff', 3, a);
        return true;
      }
      case 'divine_office': {
        const el = t * f.total,
          fade = Math.min(clamp(el / 0.5), clamp((f.total - el) / 0.8));
        c.save();
        if (c.createRadialGradient) {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, R0);
          g.addColorStop(0, rgba(col, 0.05 * fade));
          g.addColorStop(1, rgba(col, 0.22 * fade));
          c.fillStyle = g;
          c.beginPath();
          c.ellipse(0, 0, R0, R0 * 0.5, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
        ring(c, R0, col, 2.5, fade * 0.9);
        ring(c, R0 * 0.86, '#ffffff', 1, fade * 0.6);
        for (let i = 0; i < 8; i++) {
          const ang = el * 0.6 + (i / 8) * Math.PI * 2,
            [x, y] = iso(Math.cos(ang) * f.r * 0.93, Math.sin(ang) * f.r * 0.93);
          stroke(
            c,
            [
              [x, y - 9],
              [x, y + 3]
            ],
            '#ffffff',
            2,
            fade * 0.8
          );
          stroke(
            c,
            [
              [x - 4, y - 5],
              [x + 4, y - 5]
            ],
            '#ffffff',
            2,
            fade * 0.8
          );
        }
        for (let i = 0; i < 10; i++) {
          const ang = (i * 2.4) % (Math.PI * 2),
            d = f.r * ((i * 0.37) % 1),
            rise = (el * 0.5 + i * 0.1) % 1,
            [x, y] = iso(Math.cos(ang) * d, Math.sin(ang) * d, rise * 70);
          wisp(c, x, y, fade * (1 - rise) * 0.7, col);
        }
        return true;
      }
      case 'saint': {
        const rise = ease(clamp(t / 0.3)),
          slam = clamp((t - 0.3) / 0.6);
        saint(c, 30 + rise * 46, col, a * (0.4 + rise * 0.6));
        if (slam > 0) {
          ring(c, 8 + slam * R0, col, 3, (1 - slam) * 0.9);
          glow(c, 18, 0, 30, '#ffffff', (1 - slam) * 0.7);
        }
        return true;
      }
      case 'te_deum': {
        const u = ease(clamp(t / 0.5));
        ring(c, R0 * u, col, 5, a * 0.9);
        ring(c, R0 * u * 0.96, '#ffffff', 2, a * 0.7);
        rays(c, 24, 0.5, f.r * u, t * 0.8, col, a * 0.6);
        pillar(c, 320, 60 * (1 - t * 0.6), col, a);
        return true;
      }
      case 'pillar': {
        const drop = clamp(t / 0.3);
        pillar(c, 340 * drop, 22, col, a);
        if (t > 0.3) ring(c, 8 + ((t - 0.3) / 0.7) * 40, col, 3, a);
        return true;
      }
    }
    return false;
  }

  const effect = R.effect;
  R.effect = function (f) {
    const ours =
      (f.type === 'technique' && f.technique && !C.FLOW_OWN?.has(f.technique)) ||
      f.type === 'verse' ||
      f.type === 'amen';
    if (!ours) {
      const out = effect.call(this, f);
      if (f.type === 'swing' && f.verse) verseSparks(this, f);
      return out;
    }
    if (this.isEntityVisible?.({ x: f.x, y: f.y }) === false) return;
    const s = this.screen(f.x, f.y),
      t = clamp(1 - f.life / Math.max(0.001, f.total)),
      c = this.ctx;
    c.save();
    c.translate(s.x, s.y);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    try {
      if (f.type === 'verse') {
        ring(c, 14 + ease(t) * 60, f.color, 3, (1 - t) * 0.9);
        ring(c, 8 + ease(t) * 40, '#ffffff', 1.5, (1 - t) * 0.8, 8);
        for (let i = 0; i < 6 + f.verse * 3; i++) {
          const ang = (i / (6 + f.verse * 3)) * Math.PI * 2,
            [x, y] = iso(Math.cos(ang) * t * 1.4, Math.sin(ang) * t * 1.4, t * 60 + (i % 3) * 10);
          glow(c, x, y, 5, f.color, 1 - t);
        }
      } else if (f.type === 'amen') {
        pillar(c, 160, 26 * (1 - t), f.color, (1 - t) * 0.8);
        ring(c, 12 + t * 50, f.color, 2, 1 - t);
      } else if (!draw(this, c, f, t)) {
        c.restore();
        return effect.call(this, f);
      }
    } finally {
      c.restore();
    }
  };
  // The first file's techniques, which melee-flow-view.js draws itself.
  C.FLOW_OWN = new Set([
    'overhead',
    'tolling_bell',
    'pilgrims_cross',
    'reapers_circle',
    'answering_stroke',
    'bellfall',
    'hollow_echo'
  ]);
  /** Sparks along a strike's path, brighter and more numerous in a higher verse. */
  function verseSparks(r, f) {
    const c = r.ctx,
      s = r.screen(f.x, f.y),
      t = clamp(1 - f.life / Math.max(0.001, f.total)),
      col = C.VERSE_COLORS[f.verse - 1],
      [x, y] = along(f.face || 0, (f.r || 1.4) * U);
    c.save();
    c.translate(s.x, s.y);
    c.globalCompositeOperation = 'lighter';
    glow(c, x, y - 44, 14 + f.verse * 5, col, (1 - t) * (0.25 + f.verse * 0.1));
    for (let i = 0; i < f.verse * 3; i++) {
      const ang = i * 2.39 + (f.face || 0),
        d = t * (16 + (i % 4) * 7);
      glow(c, x + Math.cos(ang) * d, y - 44 + Math.sin(ang) * d * 0.6 - t * 20, 3.5, col, 1 - t);
    }
    c.restore();
  }

  // ---- The cleric in a high verse ----------------------------------------------------------
  const actor = R.actor;
  R.actor = function (e) {
    const L = e.type === 'player' && this.g.litany,
      v = L?.verse || 0;
    if (!v) return actor.call(this, e);
    const c = this.ctx,
      col = C.VERSE_COLORS[v - 1],
      time = this.g.time,
      pulse = 0.75 + Math.sin(time * 6) * 0.25;
    // A turning ring of light marks under the feet; more marks for each verse.
    ring(c, 20 + v * 3, col, 1.4, 0.35 + v * 0.08);
    for (let i = 0; i < v * 4; i++) {
      const ang = time * (0.8 + v * 0.2) + (i / (v * 4)) * Math.PI * 2,
        rad = 20 + v * 3,
        x = Math.cos(ang) * rad,
        y = Math.sin(ang) * rad * 0.5;
      glow(c, x, y, 3 + v * 0.6, col, (0.5 + v * 0.08) * pulse);
    }
    const out = actor.call(this, e);
    if (v >= 3)
      for (let i = 0; i < (v - 2) * 5; i++) {
        const rise = (time * 0.7 + i * 0.37) % 1,
          x = Math.sin(i * 7.3 + time) * 16;
        glow(c, x, -10 - rise * 80, 3, col, (1 - rise) * 0.8);
      }
    if (v >= 5) {
      ring(c, 13, '#fff6dc', 2.2, 0.85 * pulse, 86);
      glow(c, 0, -86, 26, '#fff6dc', 0.35 * pulse);
    }
    return out;
  };

  // ---- Screen overlay: the counter, banners, flashes ---------------------------------------
  const render = R.render;
  R.render = function (alpha, dt = 1 / 60) {
    const out = render.call(this, alpha, dt),
      L = this.g.litany;
    if (!L) return out;
    const c = this.ctx,
      W = this.W,
      H = this.H;
    c.save();
    if (L.dark && c.createRadialGradient) {
      const k = Math.sin(clamp(1 - L.dark.life / L.dark.total) * Math.PI);
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.15, W / 2, H / 2, W * 0.7);
      g.addColorStop(0, 'rgba(8,14,24,0)');
      g.addColorStop(1, 'rgba(8,14,24,' + 0.6 * k + ')');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
    if (L.flash && c.createRadialGradient) {
      const k = L.flash.life / L.flash.total,
        g = c.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, W * 0.6);
      g.addColorStop(0, rgba(L.flash.color, 0.32 * k));
      g.addColorStop(1, rgba(L.flash.color, 0.06 * k));
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
    }
    counter(this, L);
    if (L.banner) titleBanner(c, L.banner, W, H);
    c.restore();
    return out;
  };
  // ---- The litany panel (HUD) ------------------------------------------------------------
  // A small gothic plaque under the minimap: the count in an arched window that fills
  // with light towards the next verse, a diamond for each verse reached, and the sill
  // under the window drains as the time for the next blow runs out. It pulses on each
  // blow, flares when a verse is reached and fades out with "Amen" (or "Broken" after
  // a wound) when the litany ends. It is HTML in #hud, so it stays crisp and follows
  // the interface size; the stylesheet is in vestry.css (".litany-panel").
  const PANEL_SVG =
    '<svg class="lp-frame" viewBox="0 0 150 136" aria-hidden="true"><defs>' +
    '<linearGradient id="lp-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1f15"/><stop offset=".55" stop-color="#1a120c"/><stop offset="1" stop-color="#100b07"/></linearGradient>' +
    '<linearGradient id="lp-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8c987"/><stop offset=".35" stop-color="#9a7442"/><stop offset=".6" stop-color="#d7b06a"/><stop offset="1" stop-color="#6c4d2b"/></linearGradient>' +
    '<linearGradient id="lp-light" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="var(--lp-col)" stop-opacity=".62"/><stop offset=".7" stop-color="var(--lp-col)" stop-opacity=".22"/><stop offset="1" stop-color="var(--lp-col)" stop-opacity=".05"/></linearGradient>' +
    '<clipPath id="lp-window"><path d="M34 94V56C34 42 58 31 75 24C92 31 116 42 116 56V94Z"/></clipPath></defs>' +
    // The finial: a small cross over the arch.
    '<path class="lp-finial" d="M75 1V15M70 6H80"/>' +
    '<path class="lp-plate" d="M6 128V64C6 38 40 24 75 11C110 24 144 38 144 64V128L138 134H12Z"/>' +
    '<path class="lp-inner" d="M12 126V65C12 43 44 31 75 18C106 31 138 43 138 65V126Z"/>' +
    '<rect class="lp-window-back" x="34" y="20" width="82" height="74" clip-path="url(#lp-window)"/>' +
    '<rect class="lp-fill" x="34" y="20" width="82" height="74" clip-path="url(#lp-window)"/>' +
    '<path class="lp-window-edge" d="M34 94V56C34 42 58 31 75 24C92 31 116 42 116 56V94"/>' +
    // Flourishes in the lower corners and on the springing of the arch.
    '<path class="lp-flourish" d="M14 120c6 0 9-4 9-9M136 120c-6 0-9-4-9-9M18 66c4-3 9-3 12 1M132 66c-4-3-9-3-12 1"/>' +
    '<circle class="lp-stud" cx="22" cy="112" r="1.6"/><circle class="lp-stud" cx="128" cy="112" r="1.6"/>' +
    '</svg>';
  function buildPanel() {
    const host = document.querySelector('#mini-panel');
    if (!host) return null;
    let el = document.querySelector('#litany-panel');
    if (!el) {
      el = document.createElement('div');
      el.id = 'litany-panel';
      el.className = 'litany-panel';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML =
        PANEL_SVG +
        '<b class="lp-num">0</b><span class="lp-sill"><i></i></span><span class="lp-label">Litany</span><span class="lp-verses">' +
        '<i></i>'.repeat(C.VERSE_NUMERALS.length) +
        '</span>';
      host.append(el);
    }
    return {
      el,
      num: el.querySelector('.lp-num'),
      label: el.querySelector('.lp-label'),
      sill: el.querySelector('.lp-sill i'),
      fill: el.querySelector('.lp-fill'),
      pips: [...el.querySelectorAll('.lp-verses i')],
      count: -1,
      verse: -1,
      progress: -1,
      left: -1,
      on: false,
      peak: 0
    };
  }
  /** Restarts a one-shot CSS animation class. */
  function retrigger(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  /** Progress from the current verse's threshold to the next one (1 at verse V). */
  C.litanyProgress = function (count, verse) {
    const next = C.LITANY.verses[verse],
      prev = verse ? C.LITANY.verses[verse - 1] : 0;
    return next ? clamp((count - prev) / (next - prev)) : 1;
  };
  function counter(r, L) {
    if (typeof document === 'undefined') return;
    const P = (r._litanyPanel ??= buildPanel());
    if (!P) return;
    const live = L.count >= 2;
    if (live) {
      const v = L.verse || 0;
      if (!P.on) {
        P.on = true;
        P.el.classList.remove('lp-amen', 'lp-broken', 'lp-falter');
        P.el.classList.add('on');
      }
      if (v !== P.verse) {
        P.el.style.setProperty('--lp-col', v ? C.VERSE_COLORS[v - 1] : '#cdbb98');
        P.el.dataset.verse = v;
        P.label.textContent = v ? 'Verse ' + C.VERSE_NUMERALS[v - 1] : 'Litany';
        P.pips.forEach((p, i) => p.classList.toggle('lit', i < v));
        if (v > P.verse && P.verse >= 0) retrigger(P.el, 'lp-rise');
        P.verse = v;
      }
      if (L.count !== P.count) {
        P.num.textContent = L.count;
        if (L.count > P.count && P.count >= 0) retrigger(P.num, 'lp-tick');
        // A wound dropped it a verse.
        else if (L.count < P.count) retrigger(P.el, 'lp-falter');
        P.count = L.count;
        P.peak = Math.max(P.peak, L.count);
        const k = C.litanyProgress(L.count, v);
        if (Math.abs(k - P.progress) > 0.001) {
          P.fill.style.transform = 'scaleY(' + k.toFixed(3) + ')';
          P.progress = k;
        }
      }
      const left = clamp(1 - (r.g.time - L.last) / C.LITANY.window);
      if (Math.abs(left - P.left) > 0.004) {
        P.sill.style.transform = 'scaleX(' + left.toFixed(3) + ')';
        P.left = left;
      }
    } else if (P.on) {
      // The litany ended: an Amen if it was long enough and ran out on its own,
      // otherwise broken by a wound.
      P.on = false;
      const broken = L.faltered != null && r.g.time - L.faltered < 0.5;
      P.label.textContent = broken ? 'Broken' : P.peak >= C.LITANY.amenMin ? 'Amen' : P.label.textContent;
      P.el.classList.add(broken ? 'lp-broken' : 'lp-amen');
      P.el.classList.remove('on');
      P.count = -1;
      P.peak = 0;
      P.verse = -1;
      P.progress = -1;
    }
  }
  function titleBanner(c, b, W, H) {
    const el = b.total - b.life,
      a = Math.min(clamp(el / 0.15), clamp(b.life / 0.5)),
      canticle = b.rank === 'Canticle',
      y = H * (canticle ? 0.3 : 0.32),
      grow = 0.92 + ease(clamp(el / 0.25)) * 0.08,
      big = canticle ? 40 : b.rank.startsWith('Lesser') ? 24 : 30;
    c.globalAlpha = a;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    glow(c, W / 2, y - big * 0.35, canticle ? 260 : 190, b.color, canticle ? 0.28 : 0.18);
    c.font = '600 11px Georgia';
    const rank = b.rank.toUpperCase().split('').join(' ');
    c.fillStyle = 'rgba(0,0,0,0.7)';
    c.fillText(rank, W / 2 + 1, y - big - 7);
    c.fillStyle = '#d9c39a';
    c.fillText(rank, W / 2, y - big - 8);
    c.save();
    c.translate(W / 2, y);
    c.scale(grow, grow);
    c.font = (canticle ? 'bold ' : '') + big + 'px Georgia';
    c.fillStyle = 'rgba(0,0,0,0.8)';
    c.fillText(b.title, 2, 2);
    c.fillStyle = b.color;
    c.fillText(b.title, 0, 0);
    const w = c.measureText?.(b.title).width || 200;
    c.restore();
    // Ornament lines either side of the name.
    for (const s of [-1, 1]) {
      const x0 = W / 2 + s * (w / 2 + 16),
        x1 = x0 + s * (canticle ? 90 : 60);
      c.strokeStyle = rgba(b.color, 0.8);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x0, y - big * 0.33);
      c.lineTo(x1, y - big * 0.33);
      c.stroke();
      c.fillStyle = rgba(b.color, 0.9);
      c.beginPath();
      c.arc(x0, y - big * 0.33, 2.4, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  // ---- The Book of Hours (Development screen) -------------------------------------------------
  const esc = s =>
    String(s).replace(
      /[&<>"]/g,
      ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]
    );
  const steps = seq =>
    seq.map(s => '<span>' + esc(C.TECHNIQUE_STEP_NAMES[s] || s) + '</span>').join('<i>›</i>');
  /** Adds the Book of Hours to the Development screen. */
  C.drawBookOfHours = function (host, game) {
    const p = game.player,
      known = new Set(p.techniques || []),
      sung = new Set(p.canticles || []),
      list = Object.entries(C.TECHNIQUES).sort((a, b) => a[1].seq.length - b[1].seq.length),
      section = document.createElement('section');
    section.className = 'book-of-hours';
    let html =
      '<div class="development-section-heading"><div><h3>Book of Hours</h3><p>Weave strikes, guards and prayers into techniques. Longer sequences are stronger. Chain techniques into canticles. Unknown entries show only a hint.</p></div><div class="hours-tally"><strong>' +
      known.size +
      ' / ' +
      list.length +
      '</strong><span>techniques</span><strong>' +
      sung.size +
      ' / ' +
      Object.keys(C.CANTICLES).length +
      '</strong><span>canticles</span><strong>' +
      (p.bestLitany || 0) +
      '</strong><span>longest litany</span></div></div><div class="hours-grid">';
    for (const [id, t] of list) {
      const rank = C.techniqueRank(id).rank,
        have = known.has(id);
      html +=
        '<article class="hours-entry' +
        (have ? ' known' : '') +
        '" style="--hours:' +
        t.color +
        '"><small>' +
        esc(rank + ' technique · ' + t.seq.length + ' steps') +
        '</small><h4>' +
        esc(have ? t.name : 'Unknown') +
        '</h4>' +
        (have
          ? '<p class="hours-steps">' + steps(t.seq) + '</p>'
          : '<p class="hours-riddle">' + esc(C.TECHNIQUE_RIDDLES[id] || '') + '</p>') +
        '</article>';
    }
    for (const [id, k] of Object.entries(C.CANTICLES)) {
      const have = sung.has(id);
      html +=
        '<article class="hours-entry canticle' +
        (have ? ' known' : '') +
        '" style="--hours:' +
        k.color +
        '"><small>Canticle · ' +
        k.seq.length +
        ' techniques</small><h4>' +
        esc(have ? k.name : 'Unknown') +
        '</h4><p class="' +
        (have ? 'hours-steps' : 'hours-riddle') +
        '">' +
        (have
          ? k.seq
              .map(
                w =>
                  '<span>' +
                  esc(
                    w === '*'
                      ? 'Any technique'
                      : w.startsWith('rank:')
                        ? 'Any ' + w.slice(5) + '+ step technique'
                        : known.has(w)
                          ? C.TECHNIQUES[w].name
                          : 'An unknown technique'
                  ) +
                  '</span>'
              )
              .join('<i>›</i>')
          : esc(k.riddle)) +
        '</p></article>';
    }
    section.innerHTML = html + '</div>';
    host.append(section);
  };
})();
