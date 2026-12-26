"use strict";
(() => {
  var _a, _b, _c, _d, _e;
  if (!((_a = globalThis.Cleric) == null ? void 0 : _a.Renderer) || typeof Image === "undefined") return;
  const C = Cleric;
  if (!C.PropMaterials && typeof require === "function") require("./prop-materials.js");
  const M = C.PropMaterials;
  const R = C.Renderer.prototype, drawObject = R.object, drawProp = R.prop;
  let closed = new Image(), props = new Image();
  let chestReady = false, propsReady = false;
  closed.onload = () => {
    if (globalThis.__ios12 && globalThis.__ios12Shrink) closed = globalThis.__ios12Shrink(closed);
    chestReady = true;
  };
  props.onload = () => {
    if (globalThis.__ios12 && globalThis.__ios12Shrink) props = globalThis.__ios12Shrink(props);
    propsReady = true;
  };
  if (!((_c = (_b = globalThis.ClericBoot) == null ? void 0 : _b.deferArt) == null ? void 0 : _c.call(_b, closed, "assets/chest-closed-v18.png"))) closed.src = "assets/chest-closed-v18.png";
  if (!((_e = (_d = globalThis.ClericBoot) == null ? void 0 : _d.deferArt) == null ? void 0 : _e.call(_d, props, "assets/props-v02.png"))) props.src = "assets/props-v02.png";
  R.object = function(e) {
    var _a2;
    if (e.type !== "chest") return drawObject.call(this, e);
    const c = this.ctx;
    const cache = /cache|stash|strongbox/i.test(e.id || "") || e.find;
    if (cache) {
      M.timberBox(c, "cache", e.opened);
      if (!e.opened) M.glint(c, -9, -9, ((_a2 = this.g) == null ? void 0 : _a2.time) || 0);
      return;
    }
    if (e.opened) {
      M.shadow(c, 1, 1, 28, 10);
      return drawObject.call(this, e);
    }
    if (chestReady) {
      M.shadow(c, 1, 1, 28, 10);
      c.drawImage(closed, 304, 101, 923, 853, -23.3, -43, 46.6, 43);
    } else {
      M.timberBox(c, "chest");
    }
    if (this.g) M.glint(c, 0, -15, this.g.time || 0);
  };
  R.prop = function(e) {
    if (e.type !== "tomb" || !propsReady) return drawProp.call(this, e);
    const c = this.ctx, height = 49, w = height * 393 / 395;
    c.save();
    c.translate(0, -4);
    c.scale(1, 0.24);
    const r = height * 0.37;
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, "#080b0766");
    gr.addColorStop(0.55, "#080b0738");
    gr.addColorStop(1, "#080b0700");
    c.fillStyle = gr;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.drawImage(props, 372, 564, 393, 395, -w / 2, -height, w, height);
  };
})();
