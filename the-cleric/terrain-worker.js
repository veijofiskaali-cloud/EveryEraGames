'use strict';
// Terrain is calculated off the main thread. Only one requested chunk is in flight.
self.Cleric = { groundAt: (m, x, y) => m.ground?.[y]?.[x] ?? (m.theme === 'forest' ? 0 : 1) };
importScripts('terrain.js');
let map = null,
  epoch = 0;
self.onmessage = event => {
  const request = event.data;
  if (request.type === 'map') {
    map = request.map;
    epoch = request.epoch;
    Cleric.prepareTerrain(map);
    return;
  }
  if (request.type !== 'chunk' || !map) return;
  if (request.epoch !== epoch) {
    self.postMessage({
      type: 'chunk',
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
    { type: 'chunk', epoch, key: request.key, step, width, height, pixels: pixels.buffer },
    [pixels.buffer]
  );
};
