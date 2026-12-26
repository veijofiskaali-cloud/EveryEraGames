'use strict';
// v0.35 iPad: which copy of a sound this browser can play. Safari and WKWebView play no
// Ogg Vorbis before iPadOS 18.4, and only partly from 17.4, so every .ogg has an AAC
// copy in audio-aac/ (tools/make-apple-audio.js). WebKit always gets that copy; every
// other browser keeps the masters.
(() => {
  const C = (globalThis.Cleric = globalThis.Cleric || {});
  /**
   * Whether to use the AAC copies. Pure.
   * @param {string} vendor navigator.vendor ("Apple Computer, Inc." in WebKit)
   * @param {(type:string)=>string} canPlay HTMLMediaElement.canPlayType
   */
  C.prefersAac = function (vendor, canPlay) {
    const aac = canPlay('audio/mp4; codecs="mp4a.40.2"');
    if (!aac) return false;
    return /^Apple/.test(vendor || '') || !canPlay('audio/ogg; codecs="vorbis"');
  };
  let aac = null;
  function usesAac() {
    if (aac !== null) return aac;
    if (typeof document === 'undefined' || typeof navigator === 'undefined') return false;
    try {
      const probe = document.createElement('audio');
      aac = typeof probe.canPlayType === 'function' && C.prefersAac(navigator.vendor, t => probe.canPlayType(t));
    } catch {
      aac = false;
    }
    return aac;
  }
  /** The AAC copy of a master's path; any other path is returned as it is. */
  C.aacUrl = url =>
    String(url)
      .replace(/^audio\/(.*)\.ogg$/, 'audio-aac/$1.m4a')
      .replace(/^assets\/intro\/(.*)\.ogg$/, 'audio-aac/intro/$1.m4a');
  /** The file to load for a master's path on this device. */
  C.audioUrl = url => (usesAac() ? C.aacUrl(url) : url);
})();
