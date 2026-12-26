'use strict';
// Drawing for the bestiary's support traits: an etched ward around shielded foes
// and a violet shimmer on called foes, so both read at a glance in a crowd.
(() => {
  const C = Cleric;
  if (!C.Renderer) return;
  const R = C.Renderer.prototype;
  const WARD_STROKE_ALPHA = 0.45, WARD_FILL_ALPHA = 0.045;
  const actor = R.actor;
  R.actor = function (e) {
    const g = this.g,
      c = this.ctx,
      warded = (e.warded || 0) > g.time && e.hp > 0,
      called = e.summoned && e.hp > 0;
    const out = actor.call(this, e);
    if (!warded && !called) return out;
    const t = g.time || 0;
    c.save();
    if (warded) {
      const left = Math.min(1, ((e.warded || 0) - g.time) / 0.6),
        pulse = 0.5 + 0.5 * Math.sin(t * 5 + e.x);
      const opacity = (0.78 + 0.22 * pulse) * left;
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = 'rgba(143,163,184,' + WARD_STROKE_ALPHA * opacity + ')';
      c.fillStyle = 'rgba(143,163,184,' + WARD_FILL_ALPHA * left + ')';
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(0, -40, 24, 44, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = t * 0.32 + i * Math.PI * 2 / 3;
        c.moveTo(24 * Math.cos(a), -40 + 44 * Math.sin(a));
        c.ellipse(0, -40, 24, 44, 0, a, a + 1.42);
        const rune = a + 0.69, x = Math.cos(rune), y = Math.sin(rune);
        c.moveTo(x * 24, -40 + y * 44);
        c.lineTo(x * 20 - y * 2, -40 + y * 40 + x * 2);
        c.lineTo(x * 19 + y * 2, -40 + y * 39 - x * 2);
        c.lineTo(x * 24, -40 + y * 44);
      }
      c.stroke();
    }
    if (called) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const a = t * 2.4 + (i * Math.PI * 2) / 3;
        c.fillStyle = 'rgba(180,154,216,0.55)';
        c.beginPath();
        c.arc(Math.cos(a) * 14, -8 + Math.sin(a) * 5, 1.8, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
    return out;
  };
})();
