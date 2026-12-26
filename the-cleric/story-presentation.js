'use strict';
(() => {
  // v0.24 audit: the shared plates (plates.js loads first in the page; Node suites may not).
  if (!globalThis.Cleric?.Plates && typeof require === 'function') require('./plates.js');
  const C = Cleric;
  if (C.Sound) {
    const play = C.Sound.prototype.play;
    C.Sound.prototype.play = function (id, position = 0) {
      if (!id.startsWith('story_')) return play.call(this, id, position);
      if (!this.ctx || this.ctx.state !== 'running') return;
      const pan = typeof position === 'object' ? position.pan || 0 : position;
      if (id === 'story_toll') {
        for (const [i, f] of [220, 277.18, 329.63, 155.56].entries())
          this.bell(f, i === 3 ? 0.22 : 0.12, 'effects', i * 0.48, pan);
        this._voice('chant', { gain: 0.11, rate: 0.65, delay: 1.45, pan });
      }
      if (id === 'story_procession') {
        this._voice('drum', { gain: 0.15, rate: 0.68, pan });
        // A low funeral toll: recorded when audio-library.js has it, else the tuned synth.
        this._voice('bell_funeral', { gain: 0.12, delay: 0.7, pan, frequency: 164.81 });
        this._voice('chain', { gain: 0.1, delay: 1.1, pan });
      }
      if (id === 'story_release') {
        for (const [i, f] of [220, 277.18, 329.63].entries())
          this.bell(f, 0.12, 'effects', i * 0.6, pan);
        this._voice('heal', { gain: 0.18, delay: 1.6, pan });
      }
    };
  }
  if (!C.Renderer) return;
  const R = C.Renderer.prototype;
  function poly(c, pts, fill, stroke) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function line(c, points, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  function stud(c, x, y) {
    c.fillStyle = '#2c2922';
    c.fillRect(x - 0.9, y - 0.75, 1.8, 1.5);
    c.fillStyle = '#b4a07c';
    c.fillRect(x - 0.7, y - 0.55, 0.8, 0.6);
  }
  function wood(c, y0, y1) {
    const grain = c.createLinearGradient(-18, y0, 9, y1);
    grain.addColorStop(0, '#9d8260');
    grain.addColorStop(0.52, '#70563e');
    grain.addColorStop(1, '#4d3d31');
    return grain;
  }
  const object = R.object;
  R.object = function (e) {
    const c = this.ctx,
      g = this.g;
    if (e.id === 'st-coffin') {
      this.shadow(29, 9);
      poly(
        c,
        [
          [-30, -13],
          [-16, -23],
          [20, -13],
          [30, -3],
          [16, 7],
          [-19, -3]
        ],
        wood(c, -23, 10),
        '#514033'
      );
      poly(
        c,
        [
          [-30, -13],
          [-19, -3],
          [16, 7],
          [16, 17],
          [-19, 7],
          [-30, -3]
        ],
        '#493b31',
        '#292720'
      );
      poly(
        c,
        [
          [16, 7],
          [30, -3],
          [30, 7],
          [16, 17]
        ],
        '#382f29',
        '#292720'
      );
      line(c, [[-29, -13.1], [-16, -22.2], [20, -12.6], [28, -3]], '#ab916b', 0.95);
      for (let i = 0; i < 10; i++) {
        const x = -24 + i * 0.95, y = -13.1 - i * 0.78;
        line(c, [[x, y], [x + 12, y + 3.4], [x + 29 + i, y + 9.2]], i % 3 ? '#392d267f' : '#cbb18a99', 0.65);
      }
      for (const [x, y] of [[-19, -16.3], [9, -8.7]]) {
        poly(c, [[x - 3, y], [x + 0.5, y - 2], [x + 15.5, y + 11], [x + 11, y + 13]],
          '#4b4840', '#302922');
        line(c, [[x - 2.4, y - 0.3], [x + 11.6, y + 11.5]], '#8b8270', 0.65);
        stud(c, x, y + 0.9);
        stud(c, x + 11.5, y + 10.3);
      }
      line(c, [[-11, -11], [12, -3]], '#3d3024', 2.35);
      line(c, [[-5, -12], [-9, -4]], '#3d3024', 2.35);
      line(c, [[-11, -11.6], [12, -3.6]], '#baa383', 0.75);
      line(c, [[-5, -12.5], [-9, -4.5]], '#baa383', 0.75);
      if (g.flags.st_procession_moving && !g.flags.st_procession_done) {
        c.strokeStyle = '#c4b27c88';
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(0, 9, 36, 14, 0, 0, Math.PI * 2);
        c.stroke();
      }
      return;
    }
    if (e.stAction === 'final_station' || e.stAction === 'house_rite' || e.stAction === 'shrine') {
      this.shadow(25, 8);
      const stone = c.createLinearGradient(-19, -9, 15, 8);
      stone.addColorStop(0, '#898475');
      stone.addColorStop(0.5, '#656257');
      stone.addColorStop(1, '#4c4a40');
      poly(c, [[-24, -2], [0, -14], [24, -2], [23, 5], [0, 16], [-23, 5]],
        '#585447', '#2f2c24');
      poly(c, [[0, 10], [24, -2], [23, 5], [0, 16]], '#444138', '#342f27');
      poly(c, [[-24, -2], [0, -14], [24, -2], [0, 10]], stone, '#474337');
      line(c, [[-23.4, -2.7], [-8, -9.8], [-0.5, -13.3]], '#aba490', 0.85);
      for (const [x, y] of [[-17, -1], [-10, -4], [-4, -7], [5, -6], [14, -4], [19, -2], [9, 2], [-7, 4], [0, 8]]) {
        line(c, [[x - 1.2, y + 0.5], [x + 0.1, y - 0.5], [x + 1.6, y]], '#37362e99', 0.75);
        line(c, [[x, y + 0.3], [x + 0.9, y + 0.5]], '#b2a893', 0.55);
      }
      const done =
        e.stDone ||
        (e.stAction === 'house_rite' && g.flags.st_house_done) ||
        (e.stAction === 'shrine' && g.flags.st_shrine_done);
      c.save();
      c.scale(1, 0.5);
      c.strokeStyle = done ? '#a8bf91' : '#d1b67a';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, 19, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        c.beginPath();
        c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        c.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
        c.stroke();
      }
      c.restore();
      for (const [x, y] of [
        [-20, 0],
        [20, 0],
        [0, -11]
      ]) {
        c.fillStyle = '#b4a57c';
        c.fillRect(x - 1, y - 10, 3, 10);
        c.fillStyle = '#e1c98a';
        c.beginPath();
        c.ellipse(x, y - 13, 2, 4 + Math.sin(g.time * 4 + x), 0, 0, Math.PI * 2);
        c.fill();
      }
      if (e.station) {
        // v0.24 audit: the station number on a small plate (was bare text).
        C.Plates.draw(c, done ? '✓' : String(e.station), 0, -31, {
          kind: done ? 'place' : 'objective',
          accent: done ? 'uncommon' : 'gold'
        });
      }
      return;
    }
    if (e.stAction === 'council') {
      this.shadow(25, 8);
      poly(
        c,
        [
          [-28, -22],
          [0, -35],
          [28, -22],
          [0, -9]
        ],
        wood(c, -35, -7),
        '#5f4935'
      );
      poly(
        c,
        [
          [-28, -22],
          [-28, -16],
          [0, -3],
          [0, -9]
        ],
        '#4b3c2e'
      );
      poly(
        c,
        [
          [0, -9],
          [28, -22],
          [28, -16],
          [0, -3]
        ],
        '#392f25'
      );
      for (const x of [-21, 21]) {
        c.fillStyle = '#493a2d';
        c.fillRect(x, -17, 4, 22);
      }
      for (let i = 1; i < 7; i++) {
        const x = -28 + i * 4, y = -22 - i * 1.85;
        line(c, [[x, y], [x + 12, y + 5.3], [x + 27, y + 12.5]], '#392c21aa', 0.65);
        line(c, [[x + 0.5, y - 0.5], [x + 21, y + 9.1]], '#c09c707d', 0.55);
      }
      for (const [x, y] of [[-25, -18], [-3, -7], [5, -7], [25, -18]]) stud(c, x, y);
      poly(
        c,
        [
          [-13, -23],
          [0, -29],
          [13, -23],
          [0, -17]
        ],
        '#ccbc91',
        '#daceaf'
      );
      line(c, [[1, -28.2], [-1, -23], [0, -17.5]], '#887352', 0.8);
      for (let i = 0; i < 3; i++) {
        line(c, [[-8 + i * 2, -24.4 + i * 1.35], [-3 + i, -26.4 + i * 1.35]], '#78664d99', 0.65);
        line(c, [[4 + i * 1.5, -24.9 + i * 1.25], [2 + i * 1.5, -21.7 + i * 1.2]], '#78664d99', 0.65);
      }
      return;
    }
    object.call(this, e);
  };
  const actor = R.actor;
  R.actor = function (e) {
    actor.call(this, e);
    if (e.storyBound) {
      const c = this.ctx;
      c.save();
      c.strokeStyle = '#c4ae8888';
      c.lineWidth = 1.5;
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.ellipse(0, -32 - i * 18, 14, 5, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }
    if (e.storyWounded) {
      const c = this.ctx;
      // v0.24 audit: a small blood-red lozenge, like a plate finial (was a 7x3 bar).
      c.fillStyle = '#0a0705';
      c.fillRect(13, -47, 5, 7);
      c.fillStyle = '#b5493c';
      c.fillRect(14, -46, 3, 5);
    }
  };
  const labels = R.labels;
  R.labels = function () {
    labels.call(this);
    if (!this.g.settings.hints) return;
    const c = this.ctx,
      g = this.g,
      current = g.objective?.();
    for (const o of g.objects.filter(
      o =>
        o.stAction &&
        o.id !== current?.id &&
        Math.hypot(o.x - g.player.x, o.y - g.player.y) < 4.5 &&
        g.los(g.player, o)
    )) {
      const p = this.screen(o.x, o.y, 45);
      // v0.24 audit: the shared place plate (was a flat box).
      const bounds = C.Plates.draw(c, o.label, p.x, p.y - 3.5, { kind: 'place' });
      this.objectPlateBounds?.push(bounds);
    }
  };
  const render = R.render;
  R.render = function (alpha, dt) {
    render.call(this, alpha, dt);
    const r = this.g._stRitual;
    if (!r) return;
    const c = this.ctx,
      x = this.W / 2 - 150,
      y = 170;
    c.save();
    // v0.24 audit: a framed wood panel and gauge (was a flat box and bar).
    C.Plates.panel(c, x, y, 300, 65, { kind: 'objective' });
    c.font = '12px ' + C.Plates.SERIF;
    c.textAlign = 'center';
    c.fillStyle = '#efdcae';
    c.fillText('RELEASE ' + r.station + ' · Stay near the station', x + 150, y + 18);
    C.Plates.gauge(c, x + 16, y + 28, 268, 6, Math.min(1, r.time / 8), { kind: 'escort' });
    c.fillStyle = '#d9bb8a';
    c.fillText(
      'Ward ' + Math.ceil(r.health) + ' / ' + r.maxHealth + ' · Mend restores it',
      x + 150,
      y + 54
    );
    c.restore();
  };
})();
