'use strict';
(() => {
  const C = globalThis.Cleric;
  if (!C?.Renderer || typeof Image === 'undefined') return;
  const R = C.Renderer.prototype,
    previous = R.object,
    art = new Image();
  let ready = false;
  art.onload = () => {
    ready = true;
  };
  if (!globalThis.ClericBoot?.deferArt?.(art, 'assets/relic-shelf-v18.png')) art.src = 'assets/relic-shelf-v18.png';
  R.object = function (e) {
    if (e.abAction !== 'relic_shelf' || !ready) return previous.call(this, e);
    // Draw the same interactive object the player can click, aligned with the floor.
    const h = 90,
      w = (h * 526) / 1417;
    this.ctx.drawImage(art, 249, 65, 526, 1417, -w / 2, -h, w, h);
  };
})();
