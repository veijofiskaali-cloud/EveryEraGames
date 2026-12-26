'use strict';
// Drawing for the penances (penances.js): the Short Candle in the HUD. While the
// Short Candle burns on a toll's floors, a candle stands at the left edge of the
// screen. Its wax burns down with the time left, and in the last minute the flame
// gutters: it leans and flickers, shrinks and reddens, and the time under it turns
// red. Procedural, no image assets.
(() => {
  // v0.24 audit: the shared plates (plates.js loads first in the page; Node suites may not).
  if (!globalThis.Cleric?.Plates && typeof require === 'function') require('./plates.js');
  const C = Cleric;
  if (!C.Renderer || !C.TOLL_PENANCES) return;
  const R = C.Renderer.prototype,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /** Where the candle stands on the 1100-wide canvas, and its full wax height. */
  C.SHORT_CANDLE_VIEW = { x: 58, bottom: 0.7, wax: 92, width: 16 };

  /**
   * How the Short Candle looks at a moment: the wax left in pixels, the flame's
   * height, lean and colour, and the label under it. `candle` is G.shortCandle().
   */
  C.shortCandleLook = function (candle, t = 0) {
    const v = C.SHORT_CANDLE_VIEW,
      k = clamp(candle.k),
      gutter = candle.guttering,
      // In the last minute, how far into the guttering: 0 at the warning, 1 at the end.
      g = gutter ? clamp(1 - candle.left / C.TOLL_PENANCES.haste.warn) : 0,
      flicker =
        Math.sin(t * 9.1) * 0.5 + Math.sin(t * 23.7 + 1.3) * 0.3 + Math.sin(t * 4.3) * 0.2,
      wax = Math.max(4, Math.round(v.wax * k));
    return {
      wax,
      flame: (gutter ? 13 - g * 6 : 15) * (1 + flicker * (gutter ? 0.32 : 0.08)),
      lean: flicker * (gutter ? 3.2 : 0.8),
      color: gutter ? '#e0643c' : '#f2c46a',
      glow: gutter ? 0.18 + 0.12 * (1 - g) : 0.32,
      label: C.clock(candle.left),
      labelColor: gutter ? '#f0a090' : '#e9dfca'
    };
  };

  /** Draws the candle with its base at (x, y). */
  C.drawShortCandle = function (c, candle, x, y, t = 0) {
    const v = C.SHORT_CANDLE_VIEW,
      look = C.shortCandleLook(candle, t),
      w = v.width,
      top = y - look.wax;
    c.save();
    // A dark plate behind it, so it reads over any floor.
    // v0.24 audit: the shared wood-and-bronze panel (was a translucent flat box).
    if (C.Plates) {
      c.globalAlpha = 0.9;
      C.Plates.panel(c, x - 32, y - v.wax - 40, 64, v.wax + 72, { kind: 'place', finials: false });
      c.globalAlpha = 1;
    } else {
      c.fillStyle = 'rgba(12,14,12,0.62)';
      c.fillRect(x - 32, y - v.wax - 40, 64, v.wax + 72);
    }
    // Glow around the flame.
    if (c.createRadialGradient) {
      const gr = c.createRadialGradient(x, top - 8, 0, x, top - 8, 34);
      gr.addColorStop(0, 'rgba(255,200,110,' + look.glow + ')');
      gr.addColorStop(1, 'rgba(255,200,110,0)');
      c.fillStyle = gr;
      c.fillRect(x - 34, top - 42, 68, 68);
    }
    // The dish.
    c.fillStyle = '#6d5532';
    c.fillRect(x - 15, y, 30, 4);
    c.fillStyle = '#3a2c18';
    c.fillRect(x - 15, y + 4, 30, 2);
    // The wax that is left, with a drip down one side.
    c.fillStyle = '#e8dcc0';
    c.fillRect(x - w / 2, top, w, look.wax);
    c.fillStyle = 'rgba(0,0,0,0.16)';
    c.fillRect(x + w / 2 - 4, top, 4, look.wax);
    c.fillStyle = '#f4ead2';
    c.fillRect(x - w / 2 + 2, top + 2, 3, Math.min(look.wax - 2, 14));
    // The wick and the flame.
    c.strokeStyle = '#2a2016';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x, top - 4);
    c.stroke();
    c.fillStyle = look.color;
    c.beginPath();
    c.moveTo(x - 4, top - 3);
    const tip = top - 3 - look.flame,
      mid = top - look.flame * 0.6;
    c.quadraticCurveTo(x - 4 + look.lean, mid, x + look.lean, tip);
    c.quadraticCurveTo(x + 4 + look.lean, mid, x + 4, top - 3);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,248,220,0.85)';
    c.beginPath();
    c.ellipse?.(x + look.lean * 0.3, top - 6, 1.6, 3, 0, 0, Math.PI * 2);
    c.fill();
    // The time left.
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.font = 'bold 15px Georgia';
    c.fillStyle = 'rgba(0,0,0,0.75)';
    c.fillText(look.label, x + 1, y + 23);
    c.fillStyle = look.labelColor;
    c.fillText(look.label, x, y + 22);
    c.font = '8px Georgia, "Times New Roman", serif';
    c.fillStyle = '#d1a764';
    c.fillText('SHORT CANDLE', x, y - v.wax - 28);
    c.restore();
    return look;
  };

  const render = R.render;
  R.render = function (alpha, dt = 1 / 60) {
    const out = render.call(this, alpha, dt),
      candle = this.g?.shortCandle?.();
    if (candle && this.ctx) {
      const v = C.SHORT_CANDLE_VIEW;
      C.drawShortCandle(this.ctx, candle, v.x, Math.round(this.H * v.bottom), this.g.time || 0);
    }
    return out;
  };
})();
