"use strict";
(() => {
  var _a, _b;
  const C = globalThis.Cleric;
  if (!(C == null ? void 0 : C.Renderer) || typeof Image === "undefined") return;
  const R = C.Renderer.prototype, previous = R.object;
  let art = new Image();
  let ready = false;
  art.onload = () => {
    if (globalThis.__ios12 && globalThis.__ios12Shrink) art = globalThis.__ios12Shrink(art);
    ready = true;
  };
  if (!((_b = (_a = globalThis.ClericBoot) == null ? void 0 : _a.deferArt) == null ? void 0 : _b.call(_a, art, "assets/relic-shelf-v18.png"))) art.src = "assets/relic-shelf-v18.png";
  R.object = function(e) {
    if (e.abAction !== "relic_shelf" || !ready) return previous.call(this, e);
    const h = 90, w = h * 526 / 1417;
    this.ctx.drawImage(art, 249, 65, 526, 1417, -w / 2, -h, w, h);
  };
})();
