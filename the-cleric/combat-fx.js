'use strict';
(() => {
  const C = Cleric,
    R = C.Renderer.prototype,
    TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const noise = (i, s = 0) => {
    const v = Math.sin(i * 127.13 + s * 41.71) * 43758.5453;
    return v - Math.floor(v);
  };
  const colors = { light: '#ebcc85', blood: '#c34d45', nature: '#99b869', shadow: '#ac8acb' };
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1, 7), 16);
    return (
      'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + clamp(a) + ')'
    );
  };
  function line(c, points, color, width = 1, alpha = 1) {
    c.save();
    c.globalAlpha *= clamp(alpha);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
    c.restore();
  }
  function glow(c, x, y, r, color, alpha = 0.6) {
    if (r <= 0 || alpha <= 0) return;
    const gr = c.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(color, alpha));
    gr.addColorStop(0.22, rgba(color, alpha * 0.5));
    gr.addColorStop(1, rgba(color, 0));
    c.fillStyle = gr;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function ellipse(c, x, y, rx, ry, color, width = 1, alpha = 1, start = 0, end = TAU) {
    c.save();
    c.globalAlpha *= clamp(alpha);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.beginPath();
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, start, end);
    c.stroke();
    c.restore();
  }
  function sigil(c, r, phase, col, alpha = 0.6) {
    const rx = r * 32,
      ry = r * 16;
    for (let k = 0; k < 3; k++) {
      const a = phase + (k * TAU) / 3;
      ellipse(c, 0, 0, rx, ry, col, 1.2, alpha, a, a + 1.45);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10,
        cs = Math.cos(a),
        sn = Math.sin(a),
        t = rx * (i % 2 ? 0.86 : 0.93);
      line(
        c,
        [
          [cs * t, sn * t * 0.5],
          [cs * (t + 5), sn * (t + 5) * 0.5]
        ],
        col,
        1,
        alpha * 0.8
      );
      if (i % 2 === 0)
        line(
          c,
          [
            [cs * t - sn * 3, sn * t * 0.5 + cs * 1.5],
            [cs * t + sn * 3, sn * t * 0.5 - cs * 1.5]
          ],
          col,
          1,
          alpha * 0.65
        );
    }
  }
  function shards(c, t, col, count = 18, spread = 35, z = 46, kind = 'spark', seed = 1) {
    const fade = Math.pow(1 - t, 1.15);
    for (let i = 0; i < count; i++) {
      const a = noise(i, seed) * TAU,
        v = (0.4 + noise(i + count, seed)) * spread;
      const x = Math.cos(a) * v * t,
        y = -z + Math.sin(a) * v * t * 0.55 - 26 * Math.sin(t * Math.PI) + t * t * 32;
      if (kind === 'dust') {
        glow(c, x, y, 3 + t * 6, col, fade * 0.18);
        continue;
      }
      const size = kind === 'blood' ? 2 : 1.4;
      line(
        c,
        [
          [x - Math.cos(a) * (3 + v * 0.12) * (1 - t), y - Math.sin(a) * 3],
          [x, y]
        ],
        i % 4 === 0 && kind === 'spark' ? '#fff0c6' : col,
        size,
        fade
      );
    }
  }
  function roots(c, r, t, col, alpha = 1) {
    const growth = clamp(t * 5),
      fade = clamp((1 - t) * 3);
    c.save();
    c.globalAlpha *= alpha * fade;
    for (let i = 0; i < 9; i++) {
      const a = (i * TAU) / 9 + 0.13,
        reach = r * 27 * (0.55 + noise(i, 8) * 0.45) * growth,
        cs = Math.cos(a),
        sn = Math.sin(a),
        x = cs * reach,
        y = sn * reach * 0.5,
        h = (20 + noise(i, 2) * 37) * growth;
      c.strokeStyle = '#29291a';
      c.lineWidth = 7 * (1 - (i % 3) * 0.13);
      c.beginPath();
      c.moveTo(0, 2);
      c.bezierCurveTo(x * 0.32 + sn * 12, y * 0.1 - 2, x * 0.6 - sn * 13, y * 0.65 - 9, x, y);
      c.stroke();
      c.strokeStyle = '#665b36';
      c.lineWidth = 3;
      c.stroke();
      c.strokeStyle = rgba(col, 0.55);
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = '#57482d';
      c.beginPath();
      c.moveTo(x - 5, y + 1);
      c.bezierCurveTo(x + cs * 9, y - h * 0.2, x - cs * 13, y - h * 0.65, x + cs * 6, y - h);
      c.bezierCurveTo(x - cs * 19, y - h * 0.6, x + cs * 2, y - h * 0.2, x + 5, y + 1);
      c.fill();
      line(
        c,
        [
          [x - 1, y - 2],
          [x + cs * 2, y - h * 0.4],
          [x - cs * 3, y - h * 0.68],
          [x + cs * 6, y - h]
        ],
        '#a19a61',
        1,
        0.8
      );
      if (i % 2 === 0) {
        const lx = x - cs * 3,
          ly = y - h * 0.65;
        c.fillStyle = rgba(col, 0.7);
        c.beginPath();
        c.moveTo(lx, ly);
        c.quadraticCurveTo(lx + 10, ly - 13, lx + 13, ly - 6);
        c.quadraticCurveTo(lx + 8, ly + 1, lx, ly);
        c.fill();
      }
      glow(c, x, y - 3, 8, col, 0.1);
    }
    shards(c, t, '#8b7954', 13, r * 26, 2, 'spark', 18);
    shards(c, t, '#7b704e', 7, r * 24, 0, 'dust', 16);
    c.restore();
  }
  function vortex(c, r, t, col, alpha = 1) {
    c.save();
    c.globalAlpha *= alpha;
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 7 + t * 2.2,
        rr = r * 26 * (0.45 + noise(i, 3) * 0.45) * (1 - t * 0.35),
        x = Math.cos(a) * rr,
        y = Math.sin(a) * rr * 0.5;
      c.fillStyle = rgba(col, (1 - t) * 0.14);
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x - 28, y - 22 - t * 32, -x * 0.35, -50 - t * 45, -x * 0.55, -20 - t * 35);
      c.bezierCurveTo(x * 0.3, -20, x + 14, y - 2, x, y);
      c.fill();
      line(
        c,
        [
          [x, y],
          [x - 8, y - 9 - t * 12],
          [x * 0.4, y * 0.35 - 28 - t * 30]
        ],
        col,
        1.2,
        (1 - t) * 0.55
      );
    }
    c.restore();
  }
  function holy(c, r, t, col) {
    const rise = clamp(t * 5),
      fade = clamp((1 - t) * 2);
    glow(c, 0, -24, 94, col, (1 - t) * 0.35);
    sigil(c, r * Math.min(1, 0.7 + t), t * 0.3, col, fade * 0.8);
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 7,
        rr = r * 22 * (i ? 1 : 0),
        x = Math.cos(a) * rr,
        y = Math.sin(a) * rr * 0.5,
        h = (i ? 47 : 118) * rise;
      const gr = c.createLinearGradient(x, y - h, x, y);
      gr.addColorStop(0, rgba(col, 0));
      gr.addColorStop(0.6, rgba(col, 0.13 * fade));
      gr.addColorStop(1, rgba(col, 0.68 * fade));
      c.fillStyle = gr;
      c.beginPath();
      c.moveTo(x - 10, y);
      c.lineTo(x - 3, y - h);
      c.lineTo(x + 3, y - h);
      c.lineTo(x + 10, y);
      c.fill();
      line(
        c,
        [
          [x, y],
          [x, y - h]
        ],
        i === 0 ? '#fff1c9' : col,
        i === 0 ? 3.5 : 1.3,
        fade * 0.85
      );
      if (i) {
        line(
          c,
          [
            [x - 3, y - h * 0.4],
            [x + 3, y - h * 0.4]
          ],
          col,
          1,
          fade * 0.6
        );
      }
    }
    shards(c, t, col, 20, r * 22, 4, 'spark', 9);
  }
  function flames(c, r, t, col) {
    const fade = clamp((1 - t) * 2),
      rise = clamp(t * 7) * (1 - t * 0.4);
    glow(c, 0, -14, r * 48, col, fade * 0.5);
    for (let i = 0; i < 13; i++) {
      const a = noise(i, 6) * TAU,
        rr = Math.sqrt(noise(i, 1)) * r * 27,
        x = Math.cos(a) * rr,
        y = Math.sin(a) * rr * 0.5,
        h = (33 + noise(i, 9) * 64) * rise,
        lean = Math.sin(i * 3 + t * 13) * 15,
        w = 3 + noise(i, 4) * 5;
      const gr = c.createLinearGradient(x, y - h, x, y);
      gr.addColorStop(0, rgba('#a7452e', 0));
      gr.addColorStop(0.3, rgba('#d45b2f', fade * 0.65));
      gr.addColorStop(0.75, rgba('#f3a34f', fade * 0.85));
      gr.addColorStop(1, rgba('#ffe5a0', fade * 0.4));
      c.fillStyle = gr;
      c.beginPath();
      c.moveTo(x - w, y);
      c.bezierCurveTo(x - w * 2, y - h * 0.23, x + lean - w, y - h * 0.6, x + lean, y - h);
      c.bezierCurveTo(x + lean + w * 2, y - h * 0.55, x + w * 1.6, y - h * 0.2, x + w, y);
      c.quadraticCurveTo(x, y + 4, x - w, y);
      c.fill();
      c.fillStyle = rgba('#ffe5a5', fade * 0.65);
      c.beginPath();
      c.moveTo(x - w * 0.4, y - 3);
      c.quadraticCurveTo(x + lean * 0.3 - w, y - h * 0.15, x + lean * 0.5, y - h * 0.52);
      c.quadraticCurveTo(x + w, y - h * 0.16, x + w * 0.4, y - 3);
      c.fill();
      const ember = (t * 1.5 + noise(i, 8)) % 1;
      glow(
        c,
        x + Math.sin(i + t * 6) * 8,
        y - ember * 105,
        2.2,
        '#ffc579',
        (1 - ember) * fade * 0.7
      );
    }
    for (let i = 0; i < 5; i++) {
      const x = (noise(i, 3) - 0.5) * r * 48,
        y = -30 - t * 80 - noise(i, 4) * 25;
      glow(c, x, y, 12 + t * 13, '#78614d', (1 - t) * 0.09);
    }
  }
  function swipe(c, f, t, col) {
    const radius = (f.r || 1.5) * 29,
      face = f.face || 0,
      arc = f.arc || 1.05,
      a0 = f.move === 'whirlwind' ? face + t * 4 : face - arc + clamp(t * 3) * 0.35,
      a1 = f.move === 'whirlwind' ? a0 + Math.PI * 1.85 : face + arc * 0.8,
      z = 48;
    if (f.move === 'power') {
      const dx = (Math.cos(face) - Math.sin(face)) * radius * 0.75,
        dy = (Math.cos(face) + Math.sin(face)) * radius * 0.37;
      const points = [
        [-dx * 0.3, -96],
        [-dx * 0.08, -86],
        [dx * 0.4, dy * 0.4 - 61],
        [dx, dy - 38]
      ];
      line(c, points, '#ae703b', 9, (1 - t) * 0.4);
      line(c, points, col, 4, (1 - t) * 0.85);
      line(c, points, '#fff1ce', 1.2, (1 - t) * 0.9);
      glow(c, dx, dy - 38, 23, col, (1 - t) * 0.5);
      shards(c, t, col, 12, 34, 38, 'spark', f.x);
      return;
    }
    if (f.move === 'stun') {
      const dx = (Math.cos(face) - Math.sin(face)) * radius,
        dy = (Math.cos(face) + Math.sin(face)) * radius * 0.5;
      line(
        c,
        [
          [0, -51],
          [dx * 0.6, dy * 0.6 - 49],
          [dx, dy - 47]
        ],
        col,
        4,
        (1 - t) * 0.8
      );
      ellipse(c, dx, dy - 47, 8 + t * 18, 5 + t * 10, col, 2, (1 - t) * 0.8);
      glow(c, dx, dy - 47, 13, col, (1 - t) * 0.55);
      return;
    }
    // A tapered three-layer mace trail at torso height, sharing the strike facing.
    const segments = f.move === 'whirlwind' ? 40 : 16,
      points = (r, reverse = false) =>
        Array.from({ length: segments + 1 }, (_, i) => {
          const a = a0 + (a1 - a0) * (reverse ? 1 - i / segments : i / segments);
          return [Math.cos(a) * r - Math.sin(a) * r, (Math.cos(a) * r + Math.sin(a) * r) * 0.5 - z];
        });
    c.fillStyle = rgba(col, (1 - t) * 0.28);
    c.beginPath();
    [...points(radius), ...points(radius * 0.65, true)].forEach(([x, y], i) =>
      i ? c.lineTo(x, y) : c.moveTo(x, y)
    );
    c.closePath();
    c.fill();
    line(c, points(radius), col, f.heavy ? 3.8 : 2.7, (1 - t) * 0.8);
    line(c, points(radius * 0.91), '#fff0c7', 1.1, (1 - t) * 0.85);
    const tip = points(radius).at(-1);
    glow(c, tip[0], tip[1], f.heavy ? 15 : 10, col, (1 - t) * 0.65);
  }
  const previousEffect = R.effect;
  R.effect = function (f) {
    const pos = { x: f.x, y: f.y };
    if (!Number.isFinite(pos.x) || !Number.isFinite(pos.y) || this.isEntityVisible?.(pos) === false)
      return;
    const s = this.screen(f.x, f.y);
    if (s.x < -220 || s.x > this.W + 220 || s.y < -60 || s.y > this.H + 230) return;
    const t = clamp(1 - f.life / Math.max(0.001, f.total)),
      c = this.ctx,
      col = f.color || '#e2c58a';
    c.save();
    c.translate(s.x, s.y);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (f.type === 'swing') swipe(c, f, t, col);
    else if (f.type === 'hit' || f.type === 'hurt') {
      const material = f.material || 'flesh',
        hue =
          f.type === 'hurt'
            ? '#b24b38'
            : f.kind && f.kind !== 'mace'
              ? colors[f.kind] || col
              : material === 'metal'
                ? '#dfc397'
                : material === 'bone'
                  ? '#bfb59a'
                  : '#aa4936';
      glow(c, 0, -(f.z || 46), 24 * (1 - t) + 3, hue, (1 - t) * 0.8);
      if (t < 0.22) {
        line(
          c,
          [
            [-9, -(f.z || 46)],
            [9, -(f.z || 46)]
          ],
          '#ffe6b4',
          2,
          (0.22 - t) * 4
        );
        line(
          c,
          [
            [0, -(f.z || 46) - 10],
            [0, -(f.z || 46) + 10]
          ],
          hue,
          2,
          (0.22 - t) * 4
        );
      }
      shards(
        c,
        t,
        hue,
        material === 'metal' ? 24 : 16,
        material === 'metal' ? 49 : 33,
        f.z || 46,
        material === 'flesh' && (!f.kind || f.kind === 'mace') ? 'blood' : 'spark',
        f.x + f.y
      );
      shards(c, t, '#807365', 6, 24, 6, 'dust', f.x);
    } else if (f.type === 'beam') {
      const target = this.screen(f.tx ?? f.x, f.ty ?? f.y),
        dx = target.x - s.x,
        dy = target.y - s.y;
      if (f.spell === 'light') {
        c.save();
        c.translate(dx, dy);
        holy(c, f.r || 2.1, t, '#edcf86');
        c.restore();
      } else if (f.spell === 'blood') {
        for (let k = 0; k < 3; k++) {
          const bend = 16 + k * 5;
          c.strokeStyle = rgba(k === 1 ? '#e99274' : '#b6403e', (1 - t) * 0.8);
          c.lineWidth = k === 1 ? 1.4 : 3;
          c.beginPath();
          c.moveTo(dx, dy - 48);
          c.bezierCurveTo(dx * 0.7 + bend, dy * 0.7 - 58, dx * 0.25 - bend, dy * 0.25 - 66, 0, -53);
          c.stroke();
        }
        for (let i = 0; i < 7; i++) {
          const q = (t * 1.5 + i / 7) % 1,
            x = dx * (1 - q),
            y = dy * (1 - q) - 50 - Math.sin(q * Math.PI) * 16;
          glow(c, x, y, 5, '#df6b56', (1 - t) * 0.65);
        }
        c.save();
        c.translate(dx, dy);
        shards(c, t, '#aa4139', 15, 30, 46, 'blood', 5);
        c.restore();
      } else {
        line(
          c,
          [
            [0, -52],
            [dx, dy - 44]
          ],
          col,
          3,
          (1 - t) * 0.8
        );
        line(
          c,
          [
            [0, -52],
            [dx, dy - 44]
          ],
          '#fce3ad',
          1,
          (1 - t) * 0.9
        );
        glow(c, dx, dy - 44, 18, col, (1 - t) * 0.5);
      }
    } else if (f.type === 'roots') roots(c, f.r || 2, t, col);
    else if (f.type === 'ring' && f.spell === 'shadow') {
      sigil(c, f.r || 2, t, col, (1 - t) * 0.5);
      vortex(c, f.r || 2, t, col);
      glow(c, 0, -25, 64, col, (1 - t) * 0.22);
    } else if (f.type === 'mend') {
      const hue = colors[f.domain] || '#d7dcad';
      sigil(c, f.r || 2, -t * 0.6, hue, (1 - t) * 0.7);
      glow(c, 0, -42, 68, hue, (1 - t) * 0.23);
      for (let i = 0; i < 20; i++) {
        const a = i * 2.4 + t * 2,
          rr = 12 + noise(i, 2) * 24,
          x = Math.cos(a) * rr,
          y = Math.sin(a) * rr * 0.45 - t * 98,
          sz = i % 4 === 0 ? 4 : 2;
        line(
          c,
          [
            [x - sz * 0.5, y],
            [x + sz * 0.5, y]
          ],
          '#e8d9a7',
          1,
          (1 - t) * 0.8
        );
        if (i % 4 === 0)
          line(
            c,
            [
              [x, y - sz],
              [x, y + sz]
            ],
            hue,
            1,
            (1 - t) * 0.8
          );
      }
    } else if (f.type === 'cast') {
      const hue = colors[f.domain] || col;
      sigil(c, Math.min(1.1, f.r || 1) * (0.55 + t * 0.5), t, hue, (1 - t) * 0.65);
      glow(c, 13, -56, 24, hue, (1 - t) * 0.5);
      if (f.r > 1.5) {
        if (f.domain === 'light') holy(c, f.r, t, hue);
        else if (f.domain === 'nature') roots(c, f.r, t * 0.85, hue, 0.7);
        else if (f.domain === 'shadow') {
          sigil(c, f.r, t, hue, (1 - t) * 0.7);
          vortex(c, f.r, t, hue, 0.9);
        } else {
          sigil(c, f.r, t, hue, (1 - t) * 0.8);
          ellipse(c, 0, 0, f.r * 32 * clamp(t * 4), f.r * 16 * clamp(t * 4), hue, 3, (1 - t) * 0.7);
          shards(c, t, hue, 25, f.r * 28, 9, 'blood', 23);
        }
      }
      for (let i = 0; i < 7; i++) {
        const a = (i * TAU) / 7 + t * 3;
        glow(
          c,
          13 + Math.cos(a) * 15 * (1 - t),
          -56 + Math.sin(a) * 10 * (1 - t),
          2.7,
          hue,
          (1 - t) * 0.7
        );
      }
    } else if (f.type === 'guard') {
      const hue = f.perfect ? '#f5dc9a' : col,
        x = f.ward ? 0 : (Math.cos(f.face || 0) - Math.sin(f.face || 0)) * 15,
        y = -43;
      glow(c, x, y, f.perfect ? 55 : 31, hue, (1 - t) * 0.5);
      ellipse(
        c,
        x,
        y,
        15 + t * 25,
        26 + t * 12,
        hue,
        f.perfect ? 2.2 : 1.5,
        (1 - t) * 0.85,
        -2.6,
        0.9
      );
      shards(c, t, hue, f.perfect ? 28 : 12, f.perfect ? 63 : 32, 43, 'spark', 11);
      if (f.perfect) sigil(c, 1.1 + t, 0, hue, (1 - t) * 0.6);
    } else if (f.type === 'interrupt') {
      const z = f.z || 66;
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6,
          x = Math.cos(a) * (6 + t * 32),
          y = -z + Math.sin(a) * (6 + t * 24) + t * 10;
        line(
          c,
          [
            [x - 4, y - 4],
            [x + 3, y],
            [x, y + 5]
          ],
          col,
          1.5,
          (1 - t) * 0.9
        );
      }
      glow(c, 0, -z, 20, col, (1 - t) * 0.3);
    } else if (f.type === 'hostile') {
      const attack = f.attackKind;
      if (f.kind === 'line') {
        const target = this.screen(f.tx ?? f.x, f.ty ?? f.y),
          dx = target.x - s.x,
          dy = target.y - s.y,
          len = Math.hypot(dx, dy) || 1,
          px = -dy / len,
          py = dx / len;
        if (attack === 'chain') {
          for (let i = 0; i < Math.ceil(len / 9); i++) {
            const q = i / Math.ceil(len / 9);
            ellipse(
              c,
              dx * q,
              dy * q - 40,
              5,
              2.5,
              i % 2 ? '#cc9b74' : '#7f6a54',
              1.6,
              (1 - t) * 0.9
            );
          }
        } else {
          line(
            c,
            [
              [0, -44],
              [dx, dy - 44]
            ],
            col,
            5 * (1 - t) + 1,
            (1 - t) * 0.72
          );
          line(
            c,
            [
              [0, -44],
              [dx, dy - 44]
            ],
            '#ffebc3',
            1.2,
            (1 - t) * 0.8
          );
          for (let i = 0; i < 10; i++) {
            const q = i / 9;
            glow(
              c,
              dx * q + px * Math.sin(q * 18 + t * 9) * 3,
              dy * q - 44 + py * Math.sin(q * 18 + t * 9) * 3,
              7,
              col,
              (1 - t) * 0.4
            );
          }
        }
        c.save();
        c.translate(dx, dy);
        shards(c, t, col, 12, 35, 42, 'spark', 2);
        c.restore();
      } else if (f.kind === 'cone') {
        swipe(c, { ...f, heavy: true }, t, col);
        shards(c, t, '#b39c79', 13, (f.r || 2) * 22, 1, 'dust', 3);
      } else if (attack === 'fire') flames(c, f.r || 1.2, t, '#df894c');
      else if (attack === 'root') roots(c, f.r || 1.35, t, col);
      else if (f.kind === 'ring') {
        const rr = (f.inner || 0) + ((f.r || 3) - (f.inner || 0)) * clamp(t * 2.5);
        ellipse(c, 0, -2, rr * 32, rr * 16, col, 4 * (1 - t) + 1, (1 - t) * 0.8);
        sigil(c, f.r || 3, t * 0.2, col, (1 - t) * 0.5);
        for (let i = 0; i < 18; i++) {
          const a = (i * TAU) / 18;
          line(
            c,
            [
              [Math.cos(a) * rr * 30, Math.sin(a) * rr * 15],
              [Math.cos(a) * rr * 30, Math.sin(a) * rr * 15 - 24 * (1 - t)]
            ],
            col,
            1,
            (1 - t) * 0.55
          );
        }
      } else {
        sigil(c, f.r || 2, t, col, (1 - t) * 0.7);
        shards(c, t, col, 22, 45, 10, 'spark', 5);
      }
    } else if (f.type === 'death') {
      const weight = C.deathFeel?.(f).weight ?? (f.boss ? 1.85 : 1),
        bone = f.material === 'bone';
      if (weight > 1) {
        c.save();
        c.globalAlpha *= Math.min(1, t * 10) * (1 - t) * 0.54;
        c.fillStyle = bone ? '#2b2924' : '#36231e';
        c.beginPath();
        c.ellipse(0, 0, 15 * weight, 5 * weight, -0.07, 0, TAU);
        c.fill();
        c.restore();
      }
      shards(
        c,
        t,
        bone ? '#a29a84' : '#7b4035',
        Math.round(17 * weight),
        39 * weight,
        12 * weight,
        bone ? 'bone' : 'blood',
        7
      );
      shards(c, t, '#796e5a', Math.round(10 * weight), 29 * weight, 5, 'dust', 4);
    } else if (f.type === 'ring') {
      const rr = (f.r || 2) * clamp(t * 3);
      ellipse(c, 0, 0, rr * 32, rr * 16, col, 2.2, (1 - t) * 0.65);
      sigil(c, (f.r || 2) * (0.7 + t * 0.3), t * 0.15, col, (1 - t) * 0.45);
      shards(c, t, col, 12, (f.r || 2) * 14, 4, 'spark', 6);
    } else {
      c.restore();
      return previousEffect.call(this, f);
    }
    c.restore();
  };
  const previousZone = R.zone;
  R.zone = function (z) {
    if (z.life <= 0 || this.isEntityVisible?.(z) === false) return;
    const c = this.ctx,
      s = this.screen(z.x, z.y),
      col = {
        enemySeal: '#c16b55',
        bloodrite: colors.blood,
        sanctuary: colors.light,
        grove: colors.nature,
        wild: colors.nature,
        shadow: colors.shadow
      }[z.kind];
    if (!col) return previousZone.call(this, z);
    const time = this.g.time,
      r = z.r || 2,
      fade = Math.min(1, z.life);
    c.save();
    c.translate(s.x, s.y);
    c.globalAlpha = fade;
    sigil(c, r, time * (z.enemy ? -0.18 : 0.12), col, 0.46);
    const pool = c.createRadialGradient(0, 0, 0, 0, 0, r * 32);
    pool.addColorStop(0, rgba(col, 0.055));
    pool.addColorStop(0.7, rgba(col, 0.07));
    pool.addColorStop(1, rgba(col, 0));
    c.save();
    c.scale(1, 0.5);
    c.fillStyle = pool;
    c.fillRect(-r * 32, -r * 32, r * 64, r * 64);
    c.restore();
    if (['wild', 'grove'].includes(z.kind)) {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          x = Math.cos(a) * r * 25,
          y = Math.sin(a) * r * 12.5,
          h = 8 + Math.sin(time * 1.4 + i) * 3;
        line(
          c,
          [
            [x, y],
            [x - 3, y - h],
            [x + 2, y - h - 4]
          ],
          col,
          1.4,
          0.55
        );
        c.fillStyle = rgba(col, 0.5);
        c.beginPath();
        c.ellipse(x + 3, y - h, 4, 1.7, -0.5, 0, TAU);
        c.fill();
      }
    } else if (z.kind === 'shadow') vortex(c, r, (time * 0.19) % 1, col, 0.4);
    else if (z.kind === 'bloodrite' || z.enemy) {
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8,
          x = Math.cos(a) * r * 25,
          y = Math.sin(a) * r * 12.5;
        line(
          c,
          [
            [x, y],
            [x * 0.7 + 5, y * 0.7 - 3],
            [x * 0.4, y * 0.4],
            [0, 0]
          ],
          col,
          1,
          0.28
        );
        glow(c, x, y - 3, 7, col, 0.15 + Math.sin(time * 2 + i) * 0.08);
      }
    } else
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8,
          x = Math.cos(a) * r * 27,
          y = Math.sin(a) * r * 13.5,
          up = (time * 16 + i * 11) % 34;
        glow(c, x, y - up, 3.8, col, (1 - up / 34) * 0.38);
        line(
          c,
          [
            [x, y - 1],
            [x, y - 8]
          ],
          col,
          1,
          0.4
        );
      }
    c.restore();
  };
  const previousHazard = R.hazard;
  R.hazard = function (h) {
    previousHazard.call(this, h);
    if (h.done || !C.hazardOutline) return;
    const c = this.ctx,
      t = clamp(1 - h.left / Math.max(0.001, h.total)),
      geo = C.hazardOutline(h),
      col = h.color || '#d1a66c';
    c.save();
    for (let i = 0; i < 8; i++) {
      const index = Math.floor(((i / 8 + t * 0.12) % 1) * geo.outer.length),
        q = geo.outer[index],
        s = this.screen(q.x, q.y);
      glow(c, s.x, s.y - 2, 3 + t * 4, col, 0.16 + t * 0.34);
    }
    c.restore();
  };
  const previousActor = R.actor;
  R.actor = function (e) {
    previousActor.call(this, e);
    if (e.hp <= 0 || e.type === 'npc' || e.type === 'decoy') return;
    const c = this.ctx;
    if (e.state === 'windup') {
      const t = clamp(1 - e.wind / Math.max(0.001, e.windTotal || 1)),
        kind = e.attackKind,
        magic = !['melee', 'sweep', 'lunge'].includes(kind),
        height = e.boss ? 106 : 73;
      const col =
          kind === 'root'
            ? colors.nature
            : kind === 'fire'
              ? '#e69555'
              : kind === 'seal'
                ? colors.blood
                : kind === 'chain'
                  ? '#d1a17b'
                  : '#e1c58a',
        a = e.attackFace || 0,
        x = (Math.cos(a) - Math.sin(a)) * 15,
        y = -height * 0.62 + (Math.cos(a) + Math.sin(a)) * 6;
      c.save();
      if (magic) {
        glow(c, x, y, 13 + t * 20, col, 0.16 + t * 0.32);
        for (let i = 0; i < 6; i++) {
          const theta = (i * TAU) / 6 + this.g.time * 3,
            rr = 19 * (1 - t) + 5;
          line(
            c,
            [
              [x + Math.cos(theta) * rr, y + Math.sin(theta) * rr * 0.65],
              [x + Math.cos(theta) * rr * 0.7, y + Math.sin(theta) * rr * 0.45]
            ],
            col,
            1.2,
            0.3 + t * 0.5
          );
        }
        ellipse(c, x, y, 7 + t * 3, 7 + t * 3, col, 1, 0.5 + t * 0.3);
      } else {
        glow(c, x, y - 15, 9 + t * 7, col, t * 0.3);
        line(
          c,
          [
            [x - 4, y - 15],
            [x + 4, y - 15]
          ],
          col,
          1,
          t * 0.7
        );
      }
      c.restore();
    }
  };
  R.combatAuras = function () {
    const g = this.g,
      p = g.player,
      c = this.ctx,
      pos = C.renderPosition(p, this.alpha ?? 1),
      s = this.screen(pos.x, pos.y);
    c.save();
    c.translate(s.x, s.y);
    if (p.healCast > 0) {
      const progress = clamp(1 - p.healCast / Math.max(0.001, p.healCastTotal || 0.7)),
        col = colors[p.domain] || colors.light;
      sigil(c, 1.05, -g.time * 0.7, col, 0.45 + progress * 0.25);
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4 + g.time * 2,
          rr = 26 * (1 - progress * 0.3),
          x = Math.cos(a) * rr,
          y = Math.sin(a) * rr * 0.4 - ((g.time * 35 + i * 7) % 60);
        glow(c, x, y, 2.4, col, 0.5);
      }
      glow(c, 12, -56, 15 + progress * 12, col, 0.12 + progress * 0.18);
    }
    if (p.ward > 0) {
      const col = '#d5bd82';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI) / 4 - Math.PI,
          rx = 22 + Math.sin(g.time * 2) * 1.5,
          x = Math.cos(a) * rx,
          y = -42 + Math.sin(a) * 28;
        line(
          c,
          [
            [x - 4, y],
            [x, y - 7],
            [x + 4, y]
          ],
          col,
          1,
          0.3
        );
      }
    }
    c.restore();
  };
  C.COMBAT_FX = {
    revision: 1,
    maxEvents: 180,
    maxDrawEvents: 64,
    domains: Object.keys(colors),
    colors
  };
})();
