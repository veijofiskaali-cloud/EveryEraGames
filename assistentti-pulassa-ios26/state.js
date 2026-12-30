// Tallennus localStorageen. Vanhan pelin avainta vain luetaan.
export const KEY = 'assistentti-pulassa-ios26-v1';
const OLD = 'assistentti-pulassa-v1';

const fresh = () => ({ version: 1, settings: { music: 'fs876602', sfx: true, lefty: false, openAll: false },
  tutorialDone: false, started: false, chapters: {}, points: 0, cards: {}, mistakes: {}, notes: [], lab: null, currentTask: null });

function valid(d) {
  return d && d.version === 1 && typeof d.settings === 'object' && d.chapters && d.cards && Array.isArray(d.notes);
}
export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return fresh(); }
  if (raw) {
    try {
      const d = JSON.parse(raw);
      if (valid(d)) { const f = fresh(); return { ...f, ...d, settings: { ...f.settings, ...d.settings } }; }
    } catch { /* vioittunut */ }
    try { localStorage.setItem(KEY + '-backup', raw); } catch {}
    return fresh();
  }
  const s = fresh();
  try {
    const old = JSON.parse(localStorage.getItem(OLD));
    ['M05', 'M06'].forEach((id, i) => { if (old?.completed?.includes(id)) s.chapters[`1.${i + 1}`] = { done: true, stars: 1 }; });
  } catch {}
  return s;
}
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
export const encode = s => btoa(unescape(encodeURIComponent(JSON.stringify(s))));
export function decode(code) {
  try { const d = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); return valid(d) ? d : null; } catch { return null; }
}

/* ---------- keskeneräinen tehtävä ---------- */
// Alkuopastus ja sen toisto eivät korvaa keskeneräistä tehtävää.
export const persistable = ses => !!ses && ses.mode !== 'tut' && !ses.replay;
export function clearCurrent(s, id) { if (s.currentTask?.id === id) s.currentTask = null; }
// Jos tallennettu tehtävä ei enää vastaa sisältöä, hylätään vain se.
export function tryResume(s, open) {
  try { open(s.currentTask); return true; }
  catch (e) { console.warn('Keskeneräistä tehtävää ei voitu avata', e); s.currentTask = null; save(s); return false; }
}
