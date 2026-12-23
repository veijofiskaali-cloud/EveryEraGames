'use strict';
/* Kuvien lataus. Puretut kuvat pidetään LRU-välimuistissa, jonka koko on rajattu (muistibudjetti). */
(function () {
  const ART = window.KK_ART, LIMIT = 40 * 1024 * 1024;
  const cache = {}; let used = 0, tick = 0, waiting = [];
  KK.ART = ART;
  KK.asset = function (path) {
    const inl = window.KK_INLINE; if (!inl || !inl[path]) return path;
    if (inl[path].slice(0, 5) !== 'data:') return inl[path];
    const p = inl[path].split(','), bin = atob(p[1]), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    inl[path] = URL.createObjectURL(new Blob([arr], { type: p[0].slice(5).split(';')[0] }));
    return inl[path];
  };
  function evict() {
    if (used <= LIMIT) return;
    Object.keys(cache).filter(function (k) { return cache[k].ready && !cache[k].hold; }).sort(function (a, b) { return cache[a].t - cache[b].t; }).some(function (k) {
      used -= cache[k].bytes; cache[k].img.onload = cache[k].img.onerror = null; cache[k].img.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='; delete cache[k]; return used <= LIMIT;
    });
  }
  function flush() {
    waiting = waiting.filter(function (w) { if (!w.names.every(function (n) { return cache[n] && cache[n].ready; })) return true; w.names.forEach(function (n) { if (cache[n]) cache[n].t = ++tick; }); setTimeout(function () { w.cb(); evict(); }, 0); return false; });
  }
  function load(name, tries) {
    const meta = ART[name]; if (!meta) throw new Error('Kuva puuttuu: ' + name);
    const e = cache[name] = { img: new Image(), ready: false, t: ++tick, bytes: 0, failed: false };
    e.img.onload = function () { e.ready = true; e.bytes = e.img.naturalWidth * e.img.naturalHeight * 4; used += e.bytes; flush(); };
    e.img.onerror = function () { if ((tries || 0) < 3) setTimeout(function () { if (cache[name] === e) load(name, (tries || 0) + 1); }, 400 * ((tries || 0) + 1)); else delete cache[name]; };
    e.img.src = KK.asset(meta.f);
    return e;
  }
  /* Palauttaa kuvan jos se on valmis, muuten käynnistää latauksen ja palauttaa null */
  KK.sprite = function (name) { const e = cache[name] || load(name); e.t = ++tick; return e.ready ? e.img : null; };
  KK.need = function (names, cb) {
    let all = true; names.forEach(function (n) { if (!KK.sprite(n)) all = false; });
    if (all) { cb(); evict(); } else waiting.push({ names: names, cb: cb });
  };
  KK.ready = function (names) { return names.map(KK.sprite).every(Boolean); };
  KK.memory = function () { return used; };

  /* Piirtää kuvan näkymän koordinaatistoon (600 x 440). */
  KK.blit = function (g, name, o) {
    const img = KK.sprite(name); if (!img) return false;
    const m = ART[name], p = o || {};
    if (p.alpha !== undefined) { if (p.alpha <= 0) return true; g.save(); g.globalAlpha *= p.alpha; }
    g.drawImage(img, m.x + (p.dx || 0), m.y + (p.dy || 0), m.w, m.h);
    if (p.alpha !== undefined) g.restore();
    return true;
  };
})();
