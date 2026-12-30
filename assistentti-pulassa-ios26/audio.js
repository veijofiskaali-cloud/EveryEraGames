// Musiikki (Web Audio -voimakkuus, koska iOS ei salli volume-asetusta) ja pienet ääniefektit.
import { TRACKS } from './data.js';

let ctx, gain, el, wanted = 'none', unlocked = false;
let sfxOn = true;

function context() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!ctx && AC) ctx = new AC();
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
function apply() {
  const t = TRACKS.find(x => x.id === wanted);
  if (!t) { el?.pause(); return; }
  if (!unlocked) return;
  if (!el) {
    el = new Audio(); el.loop = true; el.preload = 'auto';
    try {
      const c = context();
      gain = c.createGain(); gain.gain.value = 0.22;
      c.createMediaElementSource(el).connect(gain).connect(c.destination);
    } catch { el.volume = 0.22; }
  }
  if (el.dataset.id !== t.id) { el.dataset.id = t.id; el.src = t.file; }
  el.play().catch(() => {});
}
export function setTrack(id) { wanted = id; apply(); }
export function setSfx(on) { sfxOn = on; }
export function unlock() {
  if (unlocked) { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  unlocked = true; context(); apply();
}
export const playing = () => !!el && !el.paused;
document.addEventListener('visibilitychange', () => {
  if (!el) return;
  if (document.hidden) el.pause(); else if (wanted !== 'none') apply();
});

function tone(freq, at, dur, type = 'sine', vol = 0.12) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export function sfx(name) {
  if (!sfxOn || !unlocked || !context()) return;
  try {
    if (name === 'clink') { tone(1850, 0, .25, 'sine', .08); tone(2630, .03, .18, 'sine', .05); }
    else if (name === 'stamp') { tone(130, 0, .16, 'square', .1); tone(660, .12, .25, 'triangle', .07); tone(990, .22, .3, 'triangle', .06); }
    else if (name === 'pencil') { tone(320, 0, .07, 'triangle', .06); tone(250, .08, .09, 'triangle', .05); }
  } catch {}
}
