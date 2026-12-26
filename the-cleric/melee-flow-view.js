'use strict';
// Drawing for melee-flow.js: the paladin's body motion through a Fast string
// (step, lift and lean on top of the four combat frames), the string's own
// trail shapes and the hidden techniques' effects.
(() => {
  const C = Cleric;
  if (!C.Renderer) return;
  const R = C.Renderer.prototype,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    ease = t => 1 - Math.pow(1 - clamp(t), 3);
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1, 7), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + clamp(a) + ')';
  };
  // Screen offset of one world unit along a facing, in the isometric projection.
  const along = (face, k) => [
    (Math.cos(face) - Math.sin(face)) * k,
    (Math.cos(face) + Math.sin(face)) * k * 0.5
  ];

  // The art module asks for the combat frame with only the player; the
  // renderer knows the game, so it is passed through here.
  let currentGame = null;
  const combatFrame = C.combatFrame;
  C.combatFrame = function (player, g = currentGame) {
    const s = g?.flow;
    if (s?.move && player.attack > 0 && player.attackTotal && player.meleeKind === 'fast') {
      const phase = 1 - player.attack / player.attackTotal,
        impact = C.MELEE_ATTACKS.fast.impact,
        f = s.move.frames;
      return phase < impact * 0.85 ? f[0] : phase < impact + 0.17 ? f[1] : f[2];
    }
    if (s?.hold && player.attack <= 0) return s.hold.frame;
    return combatFrame(player);
  };

  /** Body offset, lift, lean and squash for the current moment of a string. */
  function bodyMotion(g) {
    const p = g.player,
      s = g.flow;
    if (!s) return null;
    const side = Math.cos(p.attackFace ?? p.face) - Math.sin(p.attackFace ?? p.face) > 0 ? 1 : -1;
    if (s.move && p.attack > 0 && p.meleeKind === 'fast') {
      const m = s.move,
        phase = 1 - p.attack / p.attackTotal,
        impact = C.MELEE_ATTACKS.fast.impact,
        pre = clamp(phase / impact),
        post = clamp((phase - impact) / (1 - impact));
      // Draw back a little, drive through the blow, then settle forward.
      const drive = phase < impact ? -0.3 * pre : 1 - post * 0.55,
        lift =
          m.id === 'overhead'
            ? m.lift * (phase < impact ? ease(pre) : 1 - ease(post * 2))
            : m.lift * Math.sin(Math.PI * phase),
        squash = m.id === 'overhead' && phase >= impact ? Math.max(0, 1 - post * 3) * 0.07 : 0;
      return {
        face: p.attackFace,
        lunge: m.lunge * drive,
        lift,
        tilt: side * m.tilt * (phase < impact ? -pre * 0.6 : 1 - post),
        squash
      };
    }
    if (s.hold && s.move) {
      const left = clamp((s.hold.until - g.time) / C.FLOW_WINDOW);
      return {
        face: p.attackFace,
        lunge: s.move.lunge * 0.45 * left,
        lift: 0,
        tilt: side * s.move.tilt * 0.4 * left,
        squash: 0
      };
    }
    return null;
  }
  const actor = R.actor;
  R.actor = function (e) {
    currentGame = this.g;
    if (e.type !== 'player') return actor.call(this, e);
    const m = bodyMotion(this.g);
    if (!m) return actor.call(this, e);
    const c = this.ctx,
      [dx, dy] = along(m.face || 0, m.lunge * 0.035);
    c.save();
    c.translate(dx * 29, dy * 29);
    c.translate(0, -m.lift);
    c.rotate(m.tilt);
    if (m.squash) c.scale(1 + m.squash, 1 - m.squash);
    try {
      return actor.call(this, e);
    } finally {
      c.restore();
    }
  };

  // ---- Drawing helpers -----------------------------------------------------------
  function stroke(c, pts, color, width, alpha) {
    if (alpha <= 0) return;
    c.strokeStyle = rgba(color, alpha);
    c.lineWidth = width;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  function glow(c, x, y, r, color, alpha) {
    if (alpha <= 0 || !c.createRadialGradient) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function ring(c, r, color, width, alpha, z = 0) {
    if (alpha <= 0) return;
    c.strokeStyle = rgba(color, alpha);
    c.lineWidth = width;
    c.beginPath();
    c.ellipse(0, -z, r, r * 0.5, 0, 0, Math.PI * 2);
    c.stroke();
  }
  // A ribbon along a horizontal arc around the paladin, from angle a0 to a1.
  function arcTrail(c, a0, a1, radius, z, color, t, width) {
    const n = 18,
      pts = (r, rev) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = a0 + (a1 - a0) * (rev ? 1 - i / n : i / n);
          return [Math.cos(a) * r - Math.sin(a) * r, (Math.cos(a) * r + Math.sin(a) * r) * 0.5 - z];
        });
    c.fillStyle = rgba(color, (1 - t) * 0.26);
    c.beginPath();
    [...pts(radius), ...pts(radius * 0.62, true)].forEach(([x, y], i) =>
      i ? c.lineTo(x, y) : c.moveTo(x, y)
    );
    c.closePath();
    c.fill();
    stroke(c, pts(radius), color, width, (1 - t) * 0.85);
    stroke(c, pts(radius * 0.9), '#fff3d2', 1.1, (1 - t) * 0.85);
    const tip = pts(radius).at(-1);
    glow(c, tip[0], tip[1], 11, color, (1 - t) * 0.6);
  }
  // A ribbon in the vertical plane of the facing, from height z0 to z1.
  function verticalTrail(c, face, reach, z0, z1, color, t, width) {
    const n = 16,
      pts = Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n,
          a = Math.PI * (0.15 + 0.7 * u),
          k = reach * (0.35 + 0.65 * Math.sin(a)),
          [x, y] = along(face, k);
        return [x, y - (z0 + (z1 - z0) * u) - Math.sin(Math.PI * u) * 14];
      });
    stroke(c, pts, color, width + 5, (1 - t) * 0.22);
    stroke(c, pts, color, width, (1 - t) * 0.85);
    stroke(c, pts, '#fff3d2', 1.1, (1 - t) * 0.9);
    glow(c, pts.at(-1)[0], pts.at(-1)[1], 13, color, (1 - t) * 0.6);
  }

  function flowSwing(c, f, t) {
    const face = f.face || 0,
      radius = (f.r || 1.5) * 29,
      arc = f.arc || 1.05,
      col = f.color || '#d9cbb0',
      sweep = clamp(t * 3) * 0.35;
    switch (f.flow) {
      case 'backhand':
        arcTrail(c, face + arc - sweep, face - arc * 0.8, radius, 50, col, t, 2.8);
        return true;
      case 'thrust': {
        const [x, y] = along(face, radius * 1.05),
          [x0, y0] = along(face, radius * 0.2);
        stroke(
          c,
          [
            [x0, y0 - 46],
            [x, y - 44]
          ],
          col,
          7,
          (1 - t) * 0.25
        );
        stroke(
          c,
          [
            [x0, y0 - 46],
            [x, y - 44]
          ],
          col,
          3,
          (1 - t) * 0.85
        );
        stroke(
          c,
          [
            [x0, y0 - 46],
            [x, y - 44]
          ],
          '#fff3d2',
          1,
          1 - t
        );
        c.save();
        c.translate(x, y - 44);
        ring(c, 5 + t * 14, col, 1.6, (1 - t) * 0.8);
        c.restore();
        glow(c, x, y - 44, 12, col, (1 - t) * 0.6);
        return true;
      }
      case 'rising':
        verticalTrail(c, face, radius, 8, 88, col, t, 2.8);
        return true;
      case 'overhead':
        verticalTrail(c, face, radius, 98, 6, '#e8c486', t, 3.8);
        return true;
    }
    return false;
  }

  function bell(c, x, y, size, color, alpha) {
    if (alpha <= 0) return;
    c.fillStyle = rgba(color, alpha);
    c.beginPath();
    c.moveTo(x - size * 0.18, y - size);
    c.quadraticCurveTo(x - size * 0.45, y - size * 0.9, x - size * 0.48, y - size * 0.3);
    c.lineTo(x - size * 0.62, y);
    c.lineTo(x + size * 0.62, y);
    c.lineTo(x + size * 0.48, y - size * 0.3);
    c.quadraticCurveTo(x + size * 0.45, y - size * 0.9, x + size * 0.18, y - size);
    c.closePath();
    c.fill();
    c.strokeStyle = rgba('#fff2c8', alpha);
    c.lineWidth = 1.2;
    c.stroke();
  }
  function technique(c, f, t) {
    const r = (f.r || 1) * 29,
      col = f.color || '#f1cf7a';
    switch (f.technique) {
      case 'overhead':
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.4,
            l = 10 + (i % 3) * 6;
          stroke(
            c,
            [
              [0, 0],
              [Math.cos(a) * l * (0.4 + t), Math.sin(a) * l * 0.5 * (0.4 + t)]
            ],
            '#3a2a1c',
            1.6,
            1 - t
          );
        }
        ring(c, 6 + t * r, col, 2, (1 - t) * 0.6);
        return;
      case 'tolling_bell':
        for (let k = 0; k < 3; k++) {
          const u = clamp((t - k * 0.12) / 0.75);
          ring(c, 10 + u * r, col, 3 - k * 0.7, (1 - u) * 0.85, 4);
        }
        // The bell swings once as it tolls, haloed so it reads against any ground.
        c.save();
        c.translate(0, -150);
        c.rotate(Math.sin(t * Math.PI * 3) * 0.25 * (1 - t));
        glow(c, 0, 22, 46, col, (1 - t) * 0.55);
        bell(c, 0, 40 + t * 8, 40, col, (1 - t) * 0.85);
        c.restore();
        glow(c, 0, -40, 60, col, (1 - t) * 0.45);
        return;
      case 'pilgrims_cross': {
        const h = 70 + t * 30,
          w = 34 + t * 20,
          a = (1 - t) * 0.9;
        stroke(
          c,
          [
            [0, 4],
            [0, -h]
          ],
          '#fffbe8',
          8,
          a * 0.35
        );
        stroke(
          c,
          [
            [0, 4],
            [0, -h]
          ],
          col,
          3,
          a
        );
        stroke(
          c,
          [
            [-w, -h * 0.62],
            [w, -h * 0.62]
          ],
          '#fffbe8',
          8,
          a * 0.35
        );
        stroke(
          c,
          [
            [-w, -h * 0.62],
            [w, -h * 0.62]
          ],
          col,
          3,
          a
        );
        glow(c, 0, -h * 0.62, 36, col, a * 0.6);
        ring(c, 8 + t * r, col, 1.8, a * 0.7);
        return;
      }
      case 'reapers_circle':
        ring(c, r * (1.1 - t * 0.35), col, 2.4, (1 - t) * 0.8, 20);
        for (let i = 0; i < 3; i++) {
          const a = t * 7 + (i * Math.PI * 2) / 3,
            rr = r * (1 - t * 0.5),
            x = Math.cos(a) * rr - Math.sin(a) * rr * 0.2,
            y = Math.sin(a) * rr * 0.5 - 30;
          c.save();
          c.translate(x, y);
          c.rotate(a + Math.PI / 2);
          c.fillStyle = rgba(col, (1 - t) * 0.8);
          c.beginPath();
          c.arc(0, 0, 11, -1.2, 1.2);
          c.arc(4, 0, 9, 1.1, -1.1, true);
          c.closePath();
          c.fill();
          c.restore();
        }
        return;
      case 'answering_stroke': {
        const s = 20 + t * 8,
          a = 1 - t;
        for (const [x0, y0, x1, y1] of [
          [-s, -60 - s, s, -60 + s],
          [s, -60 - s, -s, -60 + s]
        ]) {
          stroke(
            c,
            [
              [x0, y0],
              [x1, y1]
            ],
            '#ffffff',
            7,
            a * 0.3
          );
          stroke(
            c,
            [
              [x0, y0],
              [x1, y1]
            ],
            '#ffffff',
            2.2,
            a
          );
        }
        glow(c, 0, -60, 40, '#fff6dc', a * 0.7);
        return;
      }
      case 'bellfall': {
        const drop = clamp(t / 0.35),
          after = clamp((t - 0.35) / 0.65);
        if (t < 0.35) {
          bell(c, 0, -170 + ease(drop) * 150, 46, col, 0.25 + drop * 0.5);
          c.fillStyle = rgba('#000000', drop * 0.35);
          c.beginPath();
          c.ellipse(0, 0, 26 * drop, 13 * drop, 0, 0, Math.PI * 2);
          c.fill();
        } else {
          bell(c, 0, -20, 46, col, (1 - after) * 0.6);
          ring(c, 12 + after * r, col, 4, (1 - after) * 0.9);
          ring(c, 6 + after * r * 0.7, '#fff0c8', 2, (1 - after) * 0.8);
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2,
              d = after * r * (0.6 + (i % 4) * 0.12);
            glow(
              c,
              Math.cos(a) * d,
              Math.sin(a) * d * 0.5 - after * 30 * ((i % 3) + 1),
              4,
              '#ffcf80',
              (1 - after) * 0.9
            );
          }
          glow(c, 0, -20, 70, col, (1 - after) * 0.4);
        }
        return;
      }
      case 'hollow_echo': {
        const face = f.face || 0;
        c.save();
        c.globalCompositeOperation = 'lighter';
        arcTrail(c, face - 1.1 + t * 0.5, face + 0.9, 40, 46, col, t, 2.2);
        c.restore();
        glow(c, 0, -40, 26, col, (1 - t) * 0.6);
        return;
      }
    }
  }

  /** Shared drawing helpers for the other technique views (litany-view.js). */
  C.FLOW_DRAW = { rgba, stroke, glow, ring, arcTrail, verticalTrail, bell, along, ease, clamp };

  const effect = R.effect;
  R.effect = function (f) {
    if (!(f.type === 'technique' || (f.type === 'swing' && f.flow && f.flow !== 'forehand')))
      return effect.call(this, f);
    if (this.isEntityVisible?.({ x: f.x, y: f.y }) === false) return;
    const s = this.screen(f.x, f.y),
      t = clamp(1 - f.life / Math.max(0.001, f.total)),
      c = this.ctx;
    c.save();
    c.translate(s.x, s.y);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (f.type === 'swing') flowSwing(c, f, t);
    else technique(c, f, t);
    c.restore();
  };
})();
