"use strict";
self.Cleric = { groundAt: (m, x, y) => {
  var _a, _b, _c;
  return (_c = (_b = (_a = m.ground) == null ? void 0 : _a[y]) == null ? void 0 : _b[x]) != null ? _c : m.theme === "forest" ? 0 : 1;
} };
importScripts("terrain.js");
let map = null, epoch = 0;
self.onmessage = (event) => {
  const request = event.data;
  if (request.type === "map") {
    map = request.map;
    epoch = request.epoch;
    Cleric.prepareTerrain(map);
    return;
  }
  if (request.type !== "chunk" || !map) return;
  if (request.epoch !== epoch) {
    self.postMessage({
      type: "chunk",
      epoch: request.epoch,
      key: request.key,
      width: 0,
      height: 0,
      pixels: new ArrayBuffer(0)
    });
    return;
  }
  const { step, width, height, pixels } = Cleric.terrainChunk(map, request.cx, request.cy, request.step);
  self.postMessage(
    { type: "chunk", epoch, key: request.key, step, width, height, pixels: pixels.buffer },
    [pixels.buffer]
  );
};
