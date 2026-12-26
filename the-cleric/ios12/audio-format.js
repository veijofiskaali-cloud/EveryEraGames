"use strict";
(() => {
  const C = globalThis.Cleric = globalThis.Cleric || {};
  C.prefersAac = function(vendor, canPlay) {
    const aac2 = canPlay('audio/mp4; codecs="mp4a.40.2"');
    if (!aac2) return false;
    return /^Apple/.test(vendor || "") || !canPlay('audio/ogg; codecs="vorbis"');
  };
  let aac = null;
  function usesAac() {
    if (aac !== null) return aac;
    if (typeof document === "undefined" || typeof navigator === "undefined") return false;
    try {
      const probe = document.createElement("audio");
      aac = typeof probe.canPlayType === "function" && C.prefersAac(navigator.vendor, (t) => probe.canPlayType(t));
    } catch {
      aac = false;
    }
    return aac;
  }
  C.aacUrl = (url) => String(url).replace(/^audio\/(.*)\.ogg$/, "audio-aac/$1.m4a").replace(/^assets\/intro\/(.*)\.ogg$/, "audio-aac/intro/$1.m4a");
  C.audioUrl = (url) => usesAac() ? C.aacUrl(url) : url;
})();
