// Käyttöliittymä. Oikeat vastaukset pysyvät muistissa (q) ja päätyvät DOMiin vain ratkaistuina.
import { ATOMS, COMPOUNDS, byFormula, GROUPS, REACTIONS, TYPES, LEVELS, CHAPTERS, TRACKS, FERTILIZERS } from './data.js';
import * as C from './chemistry.js';
import { build, generate, grade, fhtml, fspeak, M2, elementsOf } from './questions.js';
import * as A from './art.js';
import * as store from './state.js';
import * as audio from './audio.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app'), view = $('#view'), top = $('#top'), tabs = $('#tabs');
let S = store.load();
let route = 'cover', ses = null, q = null, lab = null, notebookTab = 'cards';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const save = () => store.save(S);
const say = t => { const l = $('#live'); l.textContent = ''; l.textContent = t.replace(/<[^>]*>/g, ''); };
document.body.insertAdjacentHTML('beforeend', A.defs());
audio.setTrack(S.settings.music); audio.setSfx(S.settings.sfx);
app.classList.toggle('lefty', S.settings.lefty);

/* ---------- eteneminen ---------- */
const tid = (c, t) => `${c}.${t + 1}`;
const doneCount = c => CHAPTERS[c - 1].tasks.filter((_, t) => S.chapters[tid(c, t)]?.done).length;
const chapterOpen = c => S.settings.openAll || CHAPTERS[c - 1].needs.every(n => doneCount(n) >= 3);
const taskOpen = (c, t) => chapterOpen(c) && (S.settings.openAll || t === 0 || !!S.chapters[tid(c, t - 1)]?.done || !!S.chapters[tid(c, t)]?.done);
const totalStars = () => Object.values(S.chapters).reduce((a, x) => a + (x.stars || 0), 0);
const title = () => S.points >= 800 ? 'Professorin oikea käsi' : S.points >= 400 ? 'Vanhempi assistentti' : S.points >= 150 ? 'Assistentti' : 'Harjoittelija';
const stars = n => `<span class="stars" role="img" aria-label="${n} tähteä kolmesta">${[1, 2, 3].map(i => A.starIcon(i <= n)).join('')}</span>`;
function nextTask() {
  for (let c = 1; c <= 7; c++) if (chapterOpen(c)) for (let t = 0; t < 5; t++) if (!S.chapters[tid(c, t)]?.done && taskOpen(c, t)) return [c, t];
  return null;
}
const card = f => { if (!byFormula[f]) return; S.cards[f] ||= { met: true, stamped: false }; };

/* ---------- kehys ---------- */
function header(heading, back) {
  const off = S.settings.music === 'none';
  top.innerHTML = (back ? `<button data-act="back" data-to="${back}" aria-label="Takaisin">${A.icon('back')}</button>`
    : `<svg class="logo" viewBox="0 0 36 40" aria-hidden="true"><path d="M13 5h10v9l10 17q2 6-4 6H8q-6 0-3-6l8-17z" fill="#D9A441"/><path d="M12 4v10L2 32q-2 6 4 6h22q6 0 4-6L22 14V4M9 4h16M8 27h19" fill="none" stroke="#F2ECDC" stroke-width="2.5" stroke-linecap="round"/></svg>`)
    + `<h1>${heading}</h1><span class="total" aria-label="Tähtiä ${totalStars()}">${A.starIcon(true)}${totalStars()}</span>`
    + `<button data-act="music" id="musicbtn" aria-label="Musiikki" title="Musiikki">${A.icon(off ? 'noteOff' : 'note')}</button>`
    + `<button data-act="help" aria-label="Ohje">${A.icon('help')}</button>`
    + `<button data-act="settings" class="gear" aria-label="Asetukset">${A.icon('gear')}</button>`;
}
function tabbar(on) {
  tabs.innerHTML = [['map', 'Laitos', 'map'], ['bench', 'Koepöytä', 'bench'], ['practice', 'Harjoittelu', 'pencil'], ['notebook', 'Vihko', 'book']]
    .map(([r, t, i]) => `<button data-act="go" data-to="${r}" ${on === r ? 'aria-current="page"' : ''}>${A.icon(i)}<span>${t}</span></button>`).join('');
}
function go(to, arg) {
  route = to; q = null; lab = null;
  app.classList.toggle('intask', to === 'calc' || to === 'labtask');
  ({ cover, map, chapter, bench, practice, notebook, calc, labtask, summary }[to])(arg);
  if (to !== 'calc' && to !== 'labtask') tabbar(to === 'chapter' ? 'map' : to === 'summary' ? 'practice' : to);
  view.focus({ preventScroll: true });
}

/* ---------- sivut (alas liukuvat) ---------- */
function sheet(slot, heading, body, foot = '', { close = true, cls = '' } = {}) {
  $(`.sheet[data-slot="${slot}"]`)?.remove();
  const host = $('.bench', view) || $('.ctl', view) || view;
  const el = document.createElement('div');
  el.className = `sheet ${slot === 'modal' ? 'global' : ''} ${cls}`; el.dataset.slot = slot;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', heading.replace(/<[^>]*>/g, ''));
  if (slot === 'modal') el.style.zIndex = 6;
  el.innerHTML = `<header><h2>${heading}</h2>${close ? `<button data-act="close" aria-label="Sulje">${A.icon('close')}</button>` : ''}</header><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}`;
  const into = slot === 'modal' && !$('.bench', view) ? view : host;
  if (slot === 'modal') {
    $('.backdrop', view)?.remove();
    const shade = document.createElement('div'); shade.className = 'backdrop';
    shade.addEventListener('click', () => closeSheet('modal'));
    into.append(shade);
  }
  into.append(el);
  return el;
}
function closeSheet(slot) {
  const el = slot ? $(`.sheet[data-slot="${slot}"]`) : $('.sheet[data-slot="modal"]') || $('.sheet[data-slot="panel"] [data-act=close]')?.closest('.sheet');
  if (!el) return;
  if (el.dataset.slot === 'modal') $('.backdrop', view)?.remove();
  el.remove();
}

function musicSheet() {
  const row = (id, name, who) => `<button data-act="track" data-id="${id}" aria-pressed="${S.settings.music === id}">${A.icon(id === 'none' ? 'noteOff' : S.settings.music === id ? 'play' : 'note')}<span>${name}${who ? `<span class="who">${who}</span>` : ''}</span></button>`;
  sheet('modal', 'Musiikki', `<div class="list">${row('none', 'Ei musiikkia', '')}${TRACKS.map(t => row(t.id, t.title, t.author)).join('')}
    <button data-act="sfx" aria-pressed="${S.settings.sfx}">${A.icon(S.settings.sfx ? 'check' : 'close')}<span>Ääniefektit ${S.settings.sfx ? 'päällä' : 'pois'}</span></button></div>
    <h3>Tekijätiedot</h3><ul class="credits">${TRACKS.map(t => `<li>”${t.title}” – ${t.author}. Lisenssi <a href="${t.licenceUrl}" target="_blank" rel="noopener">${t.licence}</a>, lähde <a href="${t.source}" target="_blank" rel="noopener">Freesound</a>. Pakattu uudelleen 96 kbps MP3:ksi.</li>`).join('')}</ul>`);
}
function helpSheet() {
  sheet('modal', 'Aino auttaa', `<p><b>Laitos:</b> seitsemän hyllyä, viisi tehtävää kullakin. <b>Koepöytä:</b> vapaat kokeet. <b>Harjoittelu:</b> laskuja ilman rajaa. <b>Vihko:</b> yhdistekortit ja muistiinpanot.</p>
    <p>Vastauskenttään voit kirjoittaa koko laskun, esimerkiksi 2×1,01+16,00, ja painaa =. Pitkä painallus pyyhkimessä tyhjentää kentän.</p>
    <p>Koepöytä on yksinkertaistettu malli. Oikeita kemikaaleja käsitellään vain opettajan kanssa.</p>`,
    `<button data-act="replay">Toista alkuopastus</button><button data-act="settings">Asetukset</button>`);
}
function settingsSheet() {
  const t = (k, name) => `<button data-act="toggle" data-k="${k}" aria-pressed="${!!S.settings[k]}">${A.icon(S.settings[k] ? 'check' : 'close')}<span>${name}: ${S.settings[k] ? 'päällä' : 'pois'}</span></button>`;
  sheet('modal', 'Asetukset', `<div class="list">${t('lefty', 'Vasenkätinen näppäimistö')}${t('sfx', 'Ääniefektit')}${t('openAll', 'Avaa kaikki luvut (opettaja)')}
    <button data-act="export">${A.icon('book')}<span>Kopioi tallennuskoodi</span></button>
    <button data-act="import">${A.icon('undo')}<span>Palauta koodista</span></button>
    <button data-act="wipe">${A.icon('reset')}<span>Nollaa edistyminen</span></button></div>
    <div id="codebox"></div><p><small>Selain voi poistaa tallennuksen pitkän tauon jälkeen. Lisää peli Koti-valikkoon tai ota tallennuskoodi talteen.</small></p>`);
}
function tableSheet() {
  // vain alkuaineet: yhdisteiden kysyttyjä massoja taulukko ei näytä
  sheet('modal', 'Alkuaineet', `<div class="table">${Object.entries(ATOMS).map(([s, a]) => `<button data-act="ins" data-v="${C.fixed(a.m, 2)}" aria-label="${a.name}, atomimassa ${C.fixed(a.m, 2)}"><small>${a.z}</small><b>${s}</b><span>${C.fixed(a.m, 2)}</span><small>${a.name}</small></button>`).join('')}</div>`);
}

/* ---------- kansi, laitos ---------- */
function cover() {
  header('Assistentti pulassa');
  view.innerHTML = `<div class="page cover"><div class="title"><h1>Assistentti pulassa</h1><p>Professori on sekoittanut kemikaalivaraston. Sinä laitat sen järjestykseen.</p></div>
    <div class="cast">${A.professor('puzzled')}<div class="mid">${A.volumetric('', true)}</div>${A.aino('neutral')}</div>
    <div class="buttons">${S.started ? `<button class="pri" data-act="continue">Jatka työpäivää</button><button data-act="go" data-to="map">Laitokseen</button>` : `<button class="pri" data-act="start">Aloita työpäivä</button><button data-act="go" data-to="map">Laitokseen</button>`}</div></div>`;
}
function map() {
  header('Laitos');
  const nx = nextTask();
  view.innerHTML = `<div class="page"><div class="card row">${A.aino(nx ? 'neutral' : 'pleased')}<div class="grow"><p>${nx ? `Seuraavana <b>${tid(...nx)} ${CHAPTERS[nx[0] - 1].tasks[nx[1]].title}</b>.` : 'Varasto on järjestyksessä. Kiitos, assistentti.'}</p>
    ${nx ? `<button class="pri" data-act="task" data-c="${nx[0]}" data-t="${nx[1]}">Jatka</button>` : ''}</div></div>
    <div class="scroll"><div class="shelves">${CHAPTERS.map((ch, i) => {
    const c = i + 1, open = chapterOpen(c);
    return `<button class="shelf" data-act="chapter" data-c="${c}" ${open ? '' : 'disabled'}><span class="row"><span class="label">${c}</span><h2 class="grow">${ch.name}</h2>${open ? '' : A.icon('lock')}</span>
      ${ch.deep ? '<span class="tag">Syventävä</span>' : ''}<span class="jars">${ch.tasks.map((tk, t) => { const d = S.chapters[tid(c, t)]; return `<span>${A.shelfJar(String(t + 1), !!d)}${stars(d?.stars || 0)}</span>`; }).join('')}</span></button>`;
  }).join('')}</div></div></div>`;
}
function chapter(c) {
  const ch = CHAPTERS[c - 1];
  header(`${c}. ${ch.name}`, 'map');
  view.innerHTML = `<div class="page"><div class="scroll">${ch.tasks.map((tk, t) => {
    const d = S.chapters[tid(c, t)], open = taskOpen(c, t);
    return `<button class="task-row" data-act="task" data-c="${c}" data-t="${t}" ${open ? '' : 'disabled'}>${A.shelfJar(String(t + 1), !!d)}
      <span class="grow"><b>${tid(c, t)} ${tk.title}</b><br><small>${tk.lab ? 'Koepöydän tehtävä' : tk.type === 'MIX' ? 'Kertaus' : TYPES[tk.type].name}</small></span>${open ? stars(d?.stars || 0) : A.icon('lock')}</button>`;
  }).join('')}</div></div>`;
}

/* ---------- tehtävän avaus ---------- */
const newStats = () => ({ mistakes: 0, hints: 0, deep: false, revealed: false, resets: 0 });
function labSession(c, t) {
  const labId = CHAPTERS[c - 1].tasks[t].lab, def = C.LAB_TASKS[labId];
  for (const m of [...Object.keys(def.start), ...def.materials]) card(C.MATERIALS[m].label);
  return { mode: 'campaign', id: tid(c, t), c, t, kind: 'lab', labId, state: C.createLab(def.start), history: [], msg: '', sel: null, stats: newStats(), phase: 'solving' };
}
const reopen = saved => { ses = saved; resume(); };
function openTask(c, t) {
  const tk = CHAPTERS[c - 1].tasks[t], id = tid(c, t);
  if (S.currentTask?.id === id && store.tryResume(S, reopen)) return;
  if (tk.lab) {
    ses = labSession(c, t);
    if (tk.lab === 'M05' && !S.tutorialDone) ses.tut = 1;
  } else {
    ses = { mode: 'campaign', id, c, t, kind: 'calc', i: 0, n: 3, used: [], stats: newStats() };
    nextQuestion(tk.type, tk);
  }
  S.currentTask = ses; save(); resume();
}
function resume() {
  if (ses.mode === 'campaign') {
    const tk = CHAPTERS[ses.c - 1].tasks[ses.t];
    if (ses.kind === 'lab' && (tk.lab !== ses.labId || !C.LAB_TASKS[ses.labId])) throw new Error('vanhentunut tehtävä ' + ses.id);
  }
  go(ses.kind === 'lab' ? 'labtask' : 'calc');
}
// tk rajaa aineet tehtävän tarinan mukaan; kertaustehtävä (MIX) vaihtelee tyyppiä
function nextQuestion(type, tk) {
  const t = type === 'MIX' ? ['T1', 'T3', 'T6'][ses.i % 3] : type;
  const spec = generate(t, tk.level, Math.random, ses.used, tk.only);
  Object.assign(ses, { spec, typed: '', unit: '', hints: 0, tries: 0, near: 0, phase: 'solving', coefs: null });
}
function persist() { if (store.persistable(ses)) S.currentTask = ses; save(); }

/* ---------- laskutehtävä ---------- */
function sceneHTML() {
  const f = q.f, done = ses.phase !== 'solving', c = byFormula[f];
  const main = x => `<div class="s-main">${x}</div>`, mod = () => c ? `<div class="s-model">${A.model(f)}</div>` : '';
  const given = k => (q.given.find(g => g[0] === k) || [])[1] || '';
  let h;
  if (q.type === 'T0') h = main(A.jar(f, c.name, ''));
  else if (q.type === 'T1') h = main(A.jar(f, c.name, done ? 'M = ' + C.fixed(M2(f), 2) : 'M = ?')) + mod();
  else if (q.type === 'T3') h = main(A.balance(0, given('m'))) + `<div class="s-main">${A.jar(f, c.name, '')}</div>`;
  else if (q.type === 'T4') h = main(A.balance(0, '? g')) + `<div class="s-main">${A.jar(f, c.name, '')}</div>`;
  else if (q.type === 'T5a' || q.type === 'T5b') h = main(A.volumetric(given('V'))) + `<div class="s-main">${A.jar(f, c.name, '')}</div>`;
  else if (q.type === 'T6') h = main(FERTILIZERS.includes(f) ? A.sack(f) : A.jar(f, c.name, '')) + mod();
  else h = main(A.burnerSet()) + mod();
  const big = `<div class="big">${q.speaker === 'professor' ? A.professor(done ? 'pleased' : 'puzzled') : A.aino(done ? 'pleased' : 'neutral')}</div>`;
  return big + h + (done && ses.phase === 'solved' ? A.stamp() : '');
}
const coachHTML = text => `<p class="say">${text}</p><button data-act="skip">Ohita opastus</button>`;
function calc() {
  if (!ses?.spec) return go('map');
  q = build(ses.spec);
  if (q.kind === 'bal' && !ses.coefs) ses.coefs = q.answer.map(() => 1);
  if (byFormula[q.f]) card(q.f);
  q.rx && [...q.rx.left, ...q.rx.right].forEach(s => card(s.f));
  const tk = ses.mode === 'campaign' ? CHAPTERS[ses.c - 1].tasks[ses.t] : null;
  header(ses.mode === 'tut' ? 'Lämmittely' : tk ? `${ses.id} ${tk.title}` : TYPES[q.type].title, ses.mode === 'campaign' ? 'chapter' : ses.mode === 'tut' ? 'map' : 'endpractice');
  const dots = ses.n ? `<div class="dots" role="img" aria-label="Kysymys ${ses.i + 1} / ${ses.n}">${Array.from({ length: ses.n }, (_, i) => `<i class="${i < ses.i ? 'done' : i === ses.i ? 'now' : ''}"></i>`).join('')}</div>` : '';
  const who = q.speaker === 'professor' ? A.professor(q.type === 'T2' ? 'puzzled' : 'neutral') : A.aino();
  const intro = ses.mode === 'tut'
    ? coachHTML(ses.i === 0 ? 'Kirjoita vastaus näppäimillä ja paina Tarkista.' : 'Tarvitsetko apua? Kokeile Vihje-nappia. Tämä vihje on ilmainen.')
    : tk && ses.i === 0 ? `<p class="say">${tk.prof}</p>` : '';
  const bal = q.kind === 'bal';
  const strip = q.elements.length ? `<div class="strip">${q.elements.map(e => `<button class="tile" data-act="ins" data-v="${C.fixed(ATOMS[e].m, 2)}" aria-label="${ATOMS[e].name}, atomimassa ${C.fixed(ATOMS[e].m, 2)}"><b>${e}</b>${C.fixed(ATOMS[e].m, 2)}</button>`).join('')}<button class="tile" data-act="table" aria-label="Alkuainetaulukko">${A.icon('table')}</button></div>` : '';
  const long = q.ask.replace(/<[^>]*>/g, '').length > 105 || q.type === 'T7';
  view.innerHTML = `<section class="task ${bal ? 'bal' : ''} ${strip ? 'hasstrip' : ''} ${long ? 'long' : ''} ${bal && q.answer.length > 4 ? 'many' : ''}">
    <div class="qcard card">${who}<div class="grow">${dots}${ses.mode === 'tut' ? '' : intro}<p class="ask">${q.ask}</p>${ses.mode === 'tut' ? intro : ''}${bal ? '<p class="eq" id="eq"></p>' : ''}</div></div>
    <div class="scene ${strip ? 'hasstrip' : ''}">${bal ? `<div class="s-main" id="beam">${A.balance(0, '', 'atomit')}</div>` : sceneHTML()}</div>
    ${bal ? '<table class="tally" id="tally" aria-label="Atomien määrät"></table>' : strip}
    <div class="bench">${bal ? balanceBench() : numberBench()}</div></section>`;
  if (bal) updateBalance(); else updateField();
  updateHintBtn();
  if (ses.mode === 'tut') $(ses.i === 0 ? '[data-act=check]' : '[data-act=hint]', view).classList.add('pointed');
  if (ses.phase !== 'solving') solvedSheet();
  persist();
}
function numberBench() {
  const k = (label, cls, key = label, aria = '') => `<button class="${cls}" data-act="key" data-k="${key}" ${aria ? `aria-label="${aria}"` : ''}>${label}</button>`;
  const keys = [k('7', 'k7'), k('8', 'k8'), k('9', 'k9'), k('÷', 'op div', '÷', 'jaettuna'), k('4', 'k4'), k('5', 'k5'), k('6', 'k6'), k('×', 'op mul', '×', 'kertaa'),
    k('1', 'k1'), k('2', 'k2'), k('3', 'k3'), k('−', 'op sub', '−', 'miinus'), k(',', 'comma', ',', 'pilkku'), k('0', 'k0'), k(A.icon('back2'), 'op del', 'del', 'Pyyhi'), k('+', 'op add', '+', 'plus'), k('C', 'op kC', 'C', 'Tyhjennä')];
  const unit = q.units ? `<span class="units" role="group" aria-label="Yksikkö">${q.units.map(u => `<button data-act="unit" data-u="${u}" aria-pressed="${ses.unit === u}">${u}</button>`).join('')}</span>` : q.unit ? `<span class="unit">${q.unit}</span>` : '';
  const table = q.elements.length ? `<div class="ptable" role="group" aria-label="Alkuainetaulukko">${Object.entries(ATOMS).map(([s, a]) => `<button data-act="ins" data-v="${C.fixed(a.m, 2)}" aria-label="${a.name}, atomimassa ${C.fixed(a.m, 2)}"><b>${s}</b>${C.fixed(a.m, 2)}</button>`).join('')}</div>` : '';
  return `${table}<div class="answer"><output class="field" id="field"></output>${unit}<button data-act="eval" aria-label="Laske lauseke">=</button></div>
    <div class="keypad">${keys.join('')}</div>
    <div class="actions"><button data-act="hint" id="hintbtn"></button><button class="pri" data-act="check">Tarkista</button></div>`;
}
function updateField() {
  const el = $('#field'); if (!el) return;
  el.innerHTML = ses.typed ? `<bdi>${esc(ses.typed)}</bdi>` : '<bdi class="ph">Vastaus</bdi>';
  el.setAttribute('aria-label', 'Vastaus: ' + (ses.typed || 'tyhjä'));
}
const updateHintBtn = () => { const b = $('#hintbtn'); if (b) b.innerHTML = `${A.icon('pencil')}Vihje ${ses.hints}/3`; };
function type(k) {
  if (!q || q.kind === 'bal' || ses.phase !== 'solving') return;
  if (k === 'del') ses.typed = ses.typed.slice(0, -1);
  else if (k === 'C') ses.typed = '';
  else if (ses.typed.length < 40) ses.typed += k;
  updateField(); persist();
}
function balanceBench() {
  const all = [...q.rx.left, ...q.rx.right], nl = q.rx.left.length;
  const row = (s, i) => `<div class="species"><span class="side">${i === 0 ? 'lähtöaineet' : i === nl ? 'tuotteet' : ''}</span><span class="f"><span class="kaava" role="img" aria-label="${fspeak(s.f)}">${fhtml(s.f)}</span></span>
    <button data-act="step" data-i="${i}" data-d="-1">−</button><output class="k" id="k${i}"></output><button data-act="step" data-i="${i}" data-d="1">+</button></div>`;
  const rows = all.map(row);
  return `<div class="reaction"><div class="eqside">${rows.slice(0, nl).join('')}</div><div class="arrow" role="img" aria-label="reagoi, syntyy"></div><div class="eqside">${rows.slice(nl).join('')}</div></div>
    <div class="actions"><button data-act="hint" id="hintbtn"></button><button class="pri" data-act="check">Punnitse</button></div>`;
}
function updateBalance() {
  const all = [...q.rx.left, ...q.rx.right], nl = q.rx.left.length;
  all.forEach((s, i) => {
    $('#k' + i).textContent = ses.coefs[i];
    for (const [j, d] of [-1, 1].entries()) $$(`[data-act=step][data-i="${i}"]`)[j].setAttribute('aria-label', `${d < 0 ? 'Pienennä' : 'Suurenna'} kerrointa, ${fspeak(s.f)}, nyt ${ses.coefs[i]}`);
  });
  const side = (list, off) => list.map((s, i) => `<b>${ses.coefs[i + off]}</b> ${fhtml(s.f)}`).join(' + ');
  $('#eq').innerHTML = `${side(q.rx.left, 0)} → ${side(q.rx.right, nl)}`;
  const L = C.tally(q.rx.left, ses.coefs.slice(0, nl)), R = C.tally(q.rx.right, ses.coefs.slice(nl));
  const els = Object.keys(L);
  const dot = e => `<svg viewBox="-19 -19 38 38" aria-hidden="true">${A.atom(0, 0, e, 16)}</svg>`;
  $('#tally').innerHTML = `<tr><th scope="col">Atomit</th>${els.map(e => `<th scope="col">${e}</th>`).join('')}</tr>
    <tr><th scope="row">vasen</th>${els.map(e => `<td>${dot(e)}${L[e]}</td>`).join('')}</tr><tr><th scope="row">oikea</th>${els.map(e => `<td>${dot(e)}${R[e] || 0}</td>`).join('')}</tr>`;
}

function hintSheet() {
  const free = ses.mode === 'tut';
  const list = q.hints.slice(0, ses.hints).map((h, i) => `<p class="note"><b>Vihje ${i + 1}.</b> ${h}</p>`).join('');
  sheet('panel', 'Vihje Ainolta', list, `${ses.hints < 3 ? `<button data-act="morehint">Seuraava vihje</button>` : ''}${free ? '' : '<button data-act="reveal">Näytä ratkaisu</button>'}`);
}
function addHint() {
  ses.hints++; if (ses.mode !== 'tut') { ses.stats.hints++; if (ses.hints >= 2) ses.stats.deep = true; }
  updateHintBtn(); hintSheet(); persist();
  if (ses.mode === 'tut' && ses.i === 1) { S.tutorialDone = true; save(); }
}
function feedback(msg, showReveal) {
  say(msg); audio.sfx('pencil');
  sheet('panel', 'Ei vielä', `<div class="row">${A.aino('puzzled')}<p class="note grow">${msg}</p></div>`,
    `<button class="pri" data-act="close2">Yritän uudelleen</button>${showReveal ? '<button data-act="reveal">Näytä ratkaisu</button>' : ''}`);
}
function check() {
  if (ses.phase !== 'solving') return;
  let value;
  if (q.kind === 'bal') value = ses.coefs;
  else {
    const r = C.evaluate(ses.typed);
    if (r.error) return feedback(r.error, false);
    value = r.value;
  }
  const g = grade(q, value, ses.unit);
  if (q.kind === 'bal') {
    const nl = q.rx.left.length;
    const mass = (list, k) => list.reduce((s, x, i) => s + k[i] * C.molarMass(x.f), 0);
    const diff = mass(q.rx.right, ses.coefs.slice(nl)) - mass(q.rx.left, ses.coefs.slice(0, nl));
    $('#beam').innerHTML = A.balance(Math.abs(diff) < .01 ? 0 : Math.sign(diff) * 10, '', 'atomit');
  }
  if (g.result === 'correct') return solve();
  if (g.result === 'unit' || g.result === 'reduce' || (g.result === 'near' && !ses.near++)) return feedback(g.msg, false);
  ses.tries++;
  if (ses.mode !== 'tut') { ses.stats.mistakes++; S.mistakes[q.type] = (S.mistakes[q.type] || 0) + 1; ses.wrong = true; }
  persist();
  feedback(g.msg, ses.tries >= 2 && ses.mode !== 'tut');
}
function solve() {
  ses.phase = 'solved';
  if (ses.mode !== 'tut') S.points += ses.mode === 'practice' ? 2 : ses.tries === 0 ? 15 : 10;
  if (q.type === 'T1' || (q.level > 1 && byFormula[q.f] && q.type !== 'T0' && q.type !== 'T2')) { card(q.f); S.cards[q.f].stamped = true; }
  audio.sfx('stamp'); say('Oikein. Hyväksytty.');
  if (q.kind !== 'bal') { $('.scene', view).innerHTML = sceneHTML(); }
  else $('#beam').innerHTML = A.balance(0, '', 'atomit') + A.stamp();
  solvedSheet(); persist();
}
function solvedSheet() {
  const ok = ses.phase === 'solved';
  sheet('panel', ok ? 'Hyväksytty' : 'Ratkaisu', `${ok ? A.stamp().replace('class="art ', 'style="height:52px;margin:0 auto" class="art ') : ''}<div class="work">${q.solution.map(l => `<div>${l}</div>`).join('')}</div>`,
    ok ? '<button class="pri" data-act="next">Seuraava</button>' : '<button class="pri" data-act="sibling">Harjoittele uusilla luvuilla</button>', { close: false });
}
function next() {
  if (ses.mode === 'tut') {
    if (ses.i === 0) { ses.i = 1; ses.spec = { type: 'T0', level: 1, f: 'CO2', el: 'O' }; Object.assign(ses, { typed: '', hints: 0, tries: 0, phase: 'solving' }); return go('calc'); }
    S.tutorialDone = true; ses = null; save(); return go('chapter', 1);
  }
  if (ses.mode === 'practice') {
    ses.results.push({ type: q.type, clean: !ses.wrong && !ses.stats.revealed && ses.hints < 2 }); ses.wrong = false; ses.stats = newStats(); ses.i++;
    if (ses.n && ses.i >= ses.n) return go('summary');
    practiceQuestion(); persist(); return go('calc');
  }
  ses.i++;
  if (ses.i >= ses.n) return finishTask();
  const tk = CHAPTERS[ses.c - 1].tasks[ses.t];
  nextQuestion(tk.type, tk); persist(); go('calc');
}
function sibling() {
  const tk = ses.mode === 'campaign' ? CHAPTERS[ses.c - 1].tasks[ses.t] : null;
  if (tk) nextQuestion(q.type, tk.type === q.type ? tk : { level: q.level }); else nextQuestion(q.type, { level: q.level });
  persist(); go('calc');
}
function finishTask() {
  const { c, t, id, stats } = ses;
  const issues = stats.mistakes + stats.hints + stats.resets + (stats.revealed ? 2 : 0);
  const n = !stats.deep && !stats.revealed && stats.mistakes + stats.resets <= 1 ? 3 : issues <= 3 ? 2 : 1;
  S.chapters[id] = { done: true, stars: Math.max(n, S.chapters[id]?.stars || 0) };
  const replay = ses.replay;
  store.clearCurrent(S, id); save(); audio.sfx('stamp');
  const finale = c === 7 && t === 4;
  const nx = replay ? null : t < 4 ? [c, t + 1] : nextTask();
  header(finale ? 'Suuri koe onnistui' : `${id} valmis`, 'chapter'); route = 'done'; ses = { c };
  app.classList.add('intask');
  view.innerHTML = `<div class="page cover"><div class="title">${finale ? '<h1>Suuri koe onnistui</h1><p>Varasto on järjestyksessä ja kiteet kimaltavat. ”Erinomaista! Enää yksi asia… missä silmälasini ovat?” Aino osoittaa suppiloa.</p>' : `<h1>Hyväksytty</h1><p>${CHAPTERS[c - 1].tasks[t].title}</p>`}<p>${stars(n)}</p></div>
    <div class="cast">${A.professor(finale ? 'puzzled' : 'pleased')}<div class="mid">${finale ? A.glasses() : A.volumetric()}</div>${A.aino('pleased')}</div>
    <div class="buttons">${nx && !finale ? `<button class="pri" data-act="task" data-c="${nx[0]}" data-t="${nx[1]}">Seuraava tehtävä</button>` : ''}<button data-act="go" data-to="map">Laitokseen</button></div></div>`;
}

/* ---------- koepöytä ---------- */
const bstate = () => lab.state;
function labSetup(obj, taskId) {
  lab = obj; lab.task = taskId;
  const def = taskId ? C.LAB_TASKS[taskId] : null;
  const mats = def ? def.materials : Object.keys(C.MATERIALS);
  const op = (a, t) => `<button data-act="op" data-op="${a}">${t}</button>`;
  view.innerHTML = `<div class="labview"><div class="goal card" id="goal"></div>
    <div class="vessels"><button class="vessel" data-act="vessel" data-v="beaker"></button><button class="vessel" data-act="vessel" data-v="filter"></button><button class="vessel" data-act="vessel" data-v="magnet"></button></div>
    <div class="ctl"><div class="reagents" role="group" aria-label="Aineet">${mats.map(m => `<button data-act="reagent" data-m="${m}" aria-pressed="false">${A.reagentIcon(m)}<span>${{ water: 'Vesi', salt: 'Suola', sand: 'Hiekka', iron: 'Rauta', chalk: 'Liitu', sugar: 'Sokeri', vitriol: 'Vihtrilli' }[m]}</span></button>`).join('')}</div>
    <div class="ops">${op('stir', 'Sekoita')}${op('filter', 'Suodata')}${op('evaporate', 'Haihduta')}${op('magnet', 'Magneetti')}${op('crystallize', 'Kiteytä')}${op('fill250', 'Täytä 250 ml')}</div>
    <div class="tools"><button data-act="undo">${A.icon('undo')}Kumoa</button><button data-act="labreset">${A.icon('reset')}Alusta</button>${def ? `<button data-act="labhint">${A.icon('pencil')}Vihje</button>` : ''}</div></div></div>`;
  updateLab();
}
function describe(v) {
  const parts = [];
  if (v.water > C.EPS) parts.push(`vesi ${C.trimmed(v.water, 1)} g`);
  for (const k of Object.keys(C.MATERIALS)) {
    if (k === 'water') continue;
    const n = C.MATERIALS[k].name.toLowerCase().replace('sininen vihtrilli', 'vihtrilli').replace('kvartsihiekka', 'hiekka').replace('ruokasuola', 'suola').replace('rautajauhe', 'rauta');
    if (v.solid[k] > C.EPS) parts.push(`${n} ${C.trimmed(v.solid[k], 2)} g`);
    if (v.dissolved[k] > C.EPS) parts.push(`${n} ${C.trimmed(v.dissolved[k], 2)} g (liuennut)`);
  }
  return parts.join(', ') || 'tyhjä';
}
function updateLab() {
  const s = bstate(), def = lab.task ? C.LAB_TASKS[lab.task] : null;
  const vb = (v, pic, name, info) => { const el = $(`[data-v="${v}"]`, view); el.innerHTML = `<span class="pic">${pic}</span><b>${name}</b><span class="inside">${info}</span>`; el.setAttribute('aria-label', `${name}: ${info}`); };
  vb('beaker', A.beaker(s.beaker, 'Koeastia'), s.flaskMl ? 'Liuos 250 ml' : 'Koeastia', describe(s.beaker));
  const f = describe(s.filter), c = describe(s.collect);
  vb('filter', A.filterSet(s.filter, s.collect, 'Suodatin ja keräysastia'), 'Suodatus', f === 'tyhjä' && c === 'tyhjä' ? 'tyhjä' : `suodatin: ${f}; astia: ${c}`);
  vb('magnet', A.magnetView(s.magnet), 'Magneetti', describe(s.magnet));
  const coach = lab.tut === 1 ? C.coachStep(s, lab.sel) : null;
  // epäonnistuneen toimen syy näkyy opastuksen edellä
  const msg = coach ? `${lab.failed ? lab.msg + ' ' : ''}${coach.text}`
    : lab.msg || (def ? def.aino : 'Vapaa koepöytä. Napauta purkkia ja sitten koeastiaa.');
  const goal = $('#goal', view);
  goal.className = 'goal card' + (coach ? ' coach' : '');
  goal.innerHTML = `${A.aino(lab.phase === 'done' ? 'pleased' : 'neutral')}<div class="grow"><p>${msg}</p>${coach ? '<button data-act="skip">Ohita opastus</button>' : def ? `<ul class="check">${def.steps(s).map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${t}<span class="sr">${ok ? ', tehty' : ', tekemättä'}</span></li>`).join('')}</ul>` : ''}</div>`;
  $$('[data-act=reagent]', view).forEach(b => b.setAttribute('aria-pressed', String(lab.sel === b.dataset.m)));
  $$('.pointed', view).forEach(e => e.classList.remove('pointed'));
  if (coach?.target) $({ water: '[data-m=water]', beaker: '[data-v=beaker]', stir: '[data-op=stir]' }[coach.target], view)?.classList.add('pointed');
}
function labSave() { if (lab.task) persist(); else { S.lab = { state: lab.state, history: lab.history.slice(-15), msg: '', sel: null }; save(); } }
function labtask() {
  const tk = CHAPTERS[ses.c - 1].tasks[ses.t];
  header(`${ses.id} ${tk.title}`, 'chapter');
  labSetup(ses, ses.labId);
  if (ses.phase === 'done') labDone();
}
function bench() {
  header('Koepöytä');
  const data = S.lab?.state ? S.lab : { state: C.createLab(), history: [], msg: '', sel: null };
  labSetup(data, null);
}
function apply(res, action) {
  const s = res.state;
  if (res.ok) {
    lab.history.push(bstate()); if (lab.history.length > 40) lab.history.shift();
    lab.state = s; audio.sfx('clink');
    S.notes.push({ text: res.message, when: new Date().toLocaleDateString('fi-FI'), auto: true });
    const auto = S.notes.filter(n => n.auto); if (auto.length > 40) S.notes.splice(S.notes.indexOf(auto[0]), 1);
  } else if (lab.task) lab.stats.mistakes++;
  const note = res.ok && (action === 'stir' || action === 'fill250') && C.LAB_TASKS[lab.task]?.feedback?.(lab.state);
  if (note) lab.stats.mistakes++;
  lab.failed = !res.ok; lab.msg = note ? `${res.message} ${note}` : res.message; say(lab.msg); updateLab(); labSave();
  if (lab.task && res.ok && lab.phase !== 'done' && C.labComplete(lab.task, lab.state)) { lab.phase = 'done'; lab.tut = lab.tut ? 3 : 0; updateLab(); labSave(); labDone(); }
}
function labDone() {
  const def = C.LAB_TASKS[lab.task];
  audio.sfx('stamp'); say(def.done);
  sheet('panel', 'Hyväksytty', `${A.stamp().replace('class="art ', 'style="height:56px;margin:0 auto" class="art ')}<p class="note good">${def.done}</p>`,
    `<button class="pri" data-act="labnext">${lab.task === 'FINAALI' ? 'Punnitse saalis' : 'Seuraava'}</button>`, { close: false });
}
function labNext() {
  if (lab.task === 'FINAALI') {
    Object.assign(ses, { kind: 'calc', i: 0, n: 1, used: [], spec: { type: 'T3', level: 2, f: 'CuSO4.5H2O', n: 0.04005 }, typed: '', unit: '', hints: 0, tries: 0, phase: 'solving', near: 0 });
    persist(); return go('calc');
  }
  if (ses.tut) {
    const { c, t, id } = ses;
    S.chapters[id] = { done: true, stars: 3 }; store.clearCurrent(S, id); save();
    ses = { mode: 'tut', kind: 'calc', c, t, i: 0, n: 2, spec: { type: 'T0', level: 1, f: 'H2O', el: 'H' }, typed: '', unit: '', hints: 0, tries: 0, near: 0, phase: 'solving', used: [], stats: newStats() };
    return go('calc');
  }
  finishTask();
}
function amountSheet(m) {
  lab.amount = String(C.MATERIALS[m].def).replace('.', ',');
  lab.fresh = true;
  const el = sheet('panel', `Lisää: ${C.MATERIALS[m].name.toLowerCase()}`, '', `<button class="pri" data-act="add">Lisää</button>`, { cls: 'amount' });
  $('.body', el).innerHTML = `<div class="answer"><output class="field" id="amount"><bdi>${lab.amount}</bdi></output><span class="unit">g</span></div>
    <div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'].map(k => `<button data-act="akey" data-k="${k}" ${k === 'del' ? 'aria-label="Pyyhi"' : k === ',' ? 'aria-label="pilkku"' : ''}>${k === 'del' ? A.icon('back2') : k}</button>`).join('')}</div>`;
  $('.body', el).style.cssText = 'display:flex;flex-direction:column;gap:6px';
  if (lab.tut === 1) $('[data-act=add]', el).classList.add('pointed');
}
function amountKey(k) {
  if (k === 'del') lab.amount = lab.amount.slice(0, -1);
  else if (lab.fresh) lab.amount = k;
  else if (lab.amount.length < 7) lab.amount += k;
  lab.fresh = false;
  $('#amount bdi').textContent = lab.amount;
}

/* ---------- harjoittelu ---------- */
let pr = { type: 'T1', level: 1, len: 5 };
function practice() {
  header('Harjoittelu');
  const b = (k, v, text) => `<button data-act="pr" data-k="${k}" data-v="${v}" aria-pressed="${pr[k] === v}">${text}</button>`;
  const missed = Object.keys(S.mistakes).filter(k => S.mistakes[k] > 0);
  view.innerHTML = `<div class="page"><div class="scroll"><h2>Mitä harjoitellaan?</h2><div class="opts three">${Object.entries(TYPES).map(([k, t]) => b('type', k, `<b>${t.title}</b>`).replace('<button', `<button title="${t.name}" aria-label="${t.name}"`)).join('')}</div>
    <p class="tag" id="prname">${TYPES[pr.type].name}</p>
    <h2>Taso</h2><div class="seg">${[1, 2, 3].map(l => b('level', l, LEVELS[l])).join('')}</div>
    <h2>Kierroksen pituus</h2><div class="seg">${b('len', 5, '5')}${b('len', 10, '10')}${b('len', 0, 'jatkuva')}</div></div>
    <div class="row"><button class="pri grow" data-act="prstart">Aloita harjoittelu</button>${missed.length ? '<button data-act="prmissed">Kertaa virheet</button>' : ''}</div></div>`;
}
function practiceQuestion() {
  const t = ses.types[ses.i % ses.types.length];
  const spec = generate(t, ses.level, Math.random, ses.used.length > 30 ? (ses.used = []) : ses.used);
  Object.assign(ses, { spec, typed: '', unit: '', hints: 0, tries: 0, near: 0, phase: 'solving', coefs: null });
}
function startPractice(types, level, len) {
  ses = { mode: 'practice', kind: 'calc', types, level, n: len, i: 0, used: [], results: [], stats: newStats() };
  practiceQuestion(); persist(); go('calc');
}
function summary() {
  header('Kierroksen yhteenveto', 'practice');
  const res = ses?.results || [], bad = res.filter(r => !r.clean), types = [...new Set(bad.map(r => r.type))];
  view.innerHTML = `<div class="page"><div class="card row">${A.aino(bad.length ? 'neutral' : 'pleased')}<div class="grow"><h2>${res.length} tehtävää ratkaistu</h2><p>${res.length - bad.length} ilman virheitä.</p></div></div>
    <div class="scroll">${types.length ? `<h3>Harjoittele seuraavaksi</h3>${types.map(t => `<p class="note">${TYPES[t].name}: ${TYPES[t].short}</p>`).join('')}` : '<p class="note good">Hyvää työtä. Voit kokeilla vaikeampaa tasoa.</p>'}</div>
    <div class="row">${types.length ? `<button class="pri grow" data-act="prmissed" data-types="${types.join()}">Kertaa virheet</button>` : ''}<button class="grow" data-act="go" data-to="practice">Uusi kierros</button></div></div>`;
  S.currentTask = null; save();
}

/* ---------- vihko ---------- */
const FORMULAS = [
  [1, 'Kaavan lukeminen', 'Alaindeksi kertoo atomien määrän. Sulun jälkeinen luku koskee koko ryhmää.'],
  [2, 'Moolimassa', 'M = atomimassojen summa (g/mol)'],
  [3, 'Tasapainotus', 'Kummallakin puolella on yhtä monta kutakin atomia. Kaavoja ei muuteta, vain kertoimia.'],
  [4, 'Ainemäärä', 'n = m / M     m = n · M'],
  [5, 'Konsentraatio', 'c = n / V (mol/l)     1 l = 1000 ml'],
  [6, 'Massaprosentti', 'osuus / kokonaisuus · 100 %'],
  [7, 'Stoikiometria', 'massa → moolit → kertoimien suhde → massa']];
const hyphen = n => n.replace(/(?<=[a-zäö]{3})(?=(oksidi|dioksi|monoksi|hydroksi|kloridi|fluoridi|sulfaatti|nitraatti|karbonaatti|vetykarbo|permanga|fosfaatti|peroksidi|dihydraatti|pentahydr|heptahydr|dekahydr|salisyyli|happo))/g, '\u00ad');
function notebook() {
  header('Vihko');
  const tabsHTML = [['cards', 'Kortit'], ['notes', 'Muistiot'], ['formulas', 'Kaavat'], ['awards', 'Arvonimi']].map(([k, t]) => `<button data-act="nb" data-k="${k}" aria-pressed="${notebookTab === k}">${t}</button>`).join('');
  let body = '';
  if (notebookTab === 'cards') {
    body = Object.entries(GROUPS).map(([g, name]) => `<h3>${g} ${name}</h3><div class="cards">${COMPOUNDS.filter(c => c.group === g).map(c => {
      const k = S.cards[c.formula];
      return k ? `<button data-act="card" data-f="${c.formula}">${A.jar(c.formula, c.name, '', k.stamped ? A.OCHRE : A.GLASS, true)}<span><b>${fhtml(c.formula)}</b></span><span>${hyphen(c.name)}</span></button>`
        : `<button disabled aria-label="Tuntematon yhdiste, ryhmä ${g}">${A.blankJar(g)}</button>`;
    }).join('')}</div>`).join('');
  } else if (notebookTab === 'notes') {
    body = `<textarea id="notetext" aria-label="Uusi muistiinpano" placeholder="Kirjoita havaintosi"></textarea><p><button class="pri" data-act="addnote">Tallenna muistiinpano</button></p>
      ${S.notes.slice().reverse().map(n => `<p class="note ${n.auto ? '' : 'good'}">${esc(n.text)} <small>(${n.auto ? 'koepöytä' : 'oma'} ${esc(n.when)})</small></p>`).join('') || '<p>Vihko on vielä tyhjä.</p>'}`;
  } else if (notebookTab === 'formulas') {
    body = FORMULAS.map(([c, t, f]) => chapterOpen(c) ? `<p class="card"><b>${t}</b><br>${f}</p>` : `<p class="card"><b>${t}</b><br>Avautuu luvussa ${c}.</p>`).join('<br>');
  } else {
    const met = Object.keys(S.cards).length, st = Object.values(S.cards).filter(c => c.stamped).length;
    body = `<div class="card row">${A.professor('pleased')}<div class="grow"><p class="label">${title()}</p><p>${S.points} tutkimuspistettä</p></div></div>
      <p>Tähdet ${totalStars()} / 105</p><p>Kortit ${met} / 61, leimatut ${st}</p><p>Arvonimet: Harjoittelija, Assistentti (150), Vanhempi assistentti (400), Professorin oikea käsi (800).</p>`;
  }
  view.innerHTML = `<div class="page"><div class="seg">${tabsHTML}</div><div class="scroll">${body}</div></div>`;
}
function cardSheet(f) {
  const c = byFormula[f], k = S.cards[f], open = S.currentTask;
  const asked = open?.spec?.type === 'T1' && open.spec.f === f && open.phase === 'solving';
  sheet('modal', c.name[0].toUpperCase() + c.name.slice(1), `<div class="cardview"><div class="pic">${A.model(f)}</div>${c.hazard ? `<div class="haz">${A.hazard(c.hazard)}${A.HAZARDS[c.hazard]}</div>` : ''}</div>
    <p><span class="label">${fhtml(f)}</span> ${c.alias ? `<small>arkinimi: ${c.alias}</small>` : ''}</p>
    <p><small>${A.modelCaption(c)}</small></p><p><b>${k?.stamped && !asked ? `M = ${C.fixed(M2(f), 2)} g/mol` : 'M = ?'}</b></p><p>${c.fact}</p>`);
}

/* ---------- tapahtumat ---------- */
const actions = {
  go: d => go(d.to),
  back: d => {
    if (d.to === 'chapter') return go('chapter', ses?.c || 1);
    if (d.to === 'endpractice') { if (ses?.results.length) return go('summary'); S.currentTask = null; save(); return go('practice'); }
    go(d.to);
  },
  start: () => { S.started = true; save(); openTask(1, 0); },
  continue: () => { const n = nextTask(); if (S.currentTask) { if (!store.tryResume(S, reopen)) go('cover'); } else if (n) openTask(...n); else go('map'); },
  chapter: d => go('chapter', +d.c),
  task: d => { S.started = true; openTask(+d.c, +d.t); },
  key: d => type(d.k),
  ins: d => { type(d.v); closeSheet('modal'); },
  eval: () => { const r = C.evaluate(ses.typed); if (r.error) return feedback(r.error, false); ses.typed = C.trimmed(r.value, Math.abs(r.value) < 1 ? 4 : 3); updateField(); persist(); },
  unit: d => { ses.unit = d.u; $$('[data-act=unit]', view).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.u === d.u))); persist(); },
  step: d => {
    if (ses.phase !== 'solving') return;
    const i = +d.i; ses.coefs[i] = Math.max(1, Math.min(9, ses.coefs[i] + +d.d));
    $('#beam').innerHTML = A.balance(0, '', 'atomit'); updateBalance(); persist();
  },
  check, next, sibling,
  hint: () => { if (!ses.hints) addHint(); else hintSheet(); },
  morehint: () => addHint(),
  reveal: () => {
    closeSheet('modal'); ses.phase = 'revealed'; ses.stats.revealed = true; S.mistakes[q.type] = (S.mistakes[q.type] || 0) + 1;
    solvedSheet(); persist();
  },
  close: (d, b) => closeSheet(b.closest('.sheet').dataset.slot),
  close2: () => closeSheet('panel'),
  table: tableSheet,
  music: musicSheet, help: helpSheet, settings: settingsSheet,
  track: d => {
    S.settings.music = d.id; save(); audio.setTrack(d.id);
    const b = $('#musicbtn'); b.innerHTML = A.icon(d.id === 'none' ? 'noteOff' : 'note');
    const sc = $('.sheet[data-slot=modal] .body').scrollTop; musicSheet(); $('.sheet[data-slot=modal] .body').scrollTop = sc;
  },
  sfx: () => { S.settings.sfx = !S.settings.sfx; audio.setSfx(S.settings.sfx); save(); musicSheet(); },
  toggle: d => {
    S.settings[d.k] = !S.settings[d.k]; audio.setSfx(S.settings.sfx); app.classList.toggle('lefty', S.settings.lefty); save();
    if (d.k === 'openAll' && (route === 'map' || route === 'chapter')) go('map');
    settingsSheet();
  },
  export: () => {
    const code = store.encode(S);
    navigator.clipboard?.writeText(code).catch(() => {});
    $('#codebox').innerHTML = `<p>Koodi kopioitu. Voit myös valita sen tästä:</p><textarea readonly aria-label="Tallennuskoodi">${code}</textarea>`;
  },
  import: () => { $('#codebox').innerHTML = `<textarea id="codein" aria-label="Liitä tallennuskoodi"></textarea><button data-act="doimport">Palauta</button>`; },
  doimport: () => { const d = store.decode($('#codein').value); if (!d) return $('#codebox').insertAdjacentHTML('beforeend', '<p class="note">Koodi ei kelpaa.</p>'); S = d; save(); go('map'); },
  wipe: (d, b) => {
    if (b.dataset.sure) {
      const keep = S.settings; try { localStorage.removeItem(store.KEY); } catch {}
      S = { ...store.load(), settings: keep, chapters: {} }; ses = null; save(); return go('cover');
    }
    b.dataset.sure = '1'; $('span', b).textContent = 'Napauta uudelleen: kaikki nollataan';
  },
  replay: () => { ses = { ...labSession(1, 0), tut: 1, replay: true }; resume(); },
  skip: () => {
    S.tutorialDone = true; save();
    if (route === 'labtask') { lab.tut = 0; updateLab(); $$('.pointed').forEach(e => e.classList.remove('pointed')); persist(); }
    else { ses = null; go('chapter', 1); }
  },
  reagent: d => { lab.failed = false; lab.sel = lab.sel === d.m ? null : d.m; lab.msg = lab.sel ? 'Napauta nyt koeastiaa.' : ''; updateLab(); },
  vessel: d => {
    if (d.v === 'beaker' && lab.sel) return amountSheet(lab.sel);
    const s = bstate(), name = { beaker: 'Koeastiassa', filter: 'Suodatuksessa', magnet: 'Magneetissa' }[d.v];
    lab.msg = `${name}: ${d.v === 'filter' ? `suodattimessa ${describe(s.filter)}, keräysastiassa ${describe(s.collect)}` : describe(s[d.v])}.`; updateLab();
  },
  akey: d => amountKey(d.k),
  add: (d, b) => {
    const r = C.evaluate(lab.amount), m = lab.sel;
    b.closest('.sheet').remove(); lab.sel = null;
    if (r.error) { lab.msg = r.error; lab.failed = true; return updateLab(); }
    const res = C.addMaterial(bstate(), m, r.value);
    card(C.MATERIALS[m].label); apply(res);
  },
  op: d => { closeSheet('panel'); lab.sel = null; const res = C.act(bstate(), d.op); apply(res, d.op); },
  undo: () => {
    if (lab.phase === 'done') return;
    if (!lab.history.length) { lab.msg = 'Ei mitään kumottavaa.'; return updateLab(); }
    closeSheet('panel'); lab.state = lab.history.pop(); lab.failed = false; lab.msg = 'Kumosin viimeisen toimen.'; updateLab(); labSave();
  },
  labreset: () => {
    closeSheet('panel'); lab.history.push(bstate());
    lab.state = C.createLab(lab.task ? C.LAB_TASKS[lab.task].start : {}); lab.sel = null; lab.phase = 'solving';
    if (lab.task) { lab.stats.resets++; if (lab.tut) lab.tut = 1; }
    lab.failed = false; lab.msg = 'Aloitettiin alusta. Kumoa palauttaa edellisen tilanteen.'; updateLab(); labSave();
  },
  labhint: () => { lab.stats.hints++; lab.stats.deep = true; lab.msg = 'Vihje: ' + C.LAB_TASKS[lab.task].hint; updateLab(); persist(); },
  labnext: labNext,
  pr: d => {
    pr[d.k] = d.k === 'type' ? d.v : +d.v;
    $$(`[data-act=pr][data-k=${d.k}]`, view).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === d.v)));
    $('#prname').textContent = TYPES[pr.type].name;
  },
  prstart: () => startPractice([pr.type], pr.level, pr.len),
  prmissed: d => { const t = d.types ? d.types.split(',') : Object.keys(S.mistakes); S.mistakes = {}; startPractice(t, pr.level, 5); },
  nb: d => { notebookTab = d.k; notebook(); },
  card: d => cardSheet(d.f),
  addnote: () => {
    const v = $('#notetext').value.trim(); if (!v) return;
    S.notes.push({ text: v, when: new Date().toLocaleDateString('fi-FI') }); save(); document.activeElement.blur(); notebook();
  }
};
document.addEventListener('click', e => {
  audio.unlock();
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  if (longPressed && b.dataset.k === 'del') { longPressed = false; return; }
  actions[b.dataset.act]?.(b.dataset, b);
});
let pressTimer, longPressed = false;
document.addEventListener('pointerdown', e => {
  longPressed = false;
  if (e.target.closest('[data-act=key][data-k=del]')) pressTimer = setTimeout(() => { longPressed = true; type('C'); }, 550);
});
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => clearTimeout(pressTimer));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeSheet(); return; }
  if (e.target.closest('textarea') || e.metaKey || e.ctrlKey) return;
  if (route !== 'calc' || !q || $('.sheet')) return;
  if (e.key === 'Enter') { e.preventDefault(); if (ses.phase === 'solving') check(); return; }
  const k = { '.': ',', ',': ',', '*': '×', '/': '÷', '-': '−', '+': '+', Backspace: 'del' }[e.key] || (/^\d$/.test(e.key) ? e.key : null);
  if (k) { e.preventDefault(); type(k); }
});

/* ---------- ei vierityksiä eikä vetopäivitystä ---------- */
document.addEventListener('touchmove', e => {
  const sc = e.target.closest('.scroll,.sheet .body,textarea,.qcard,.vessels');
  if (e.touches.length === 1 && (!sc || (sc.matches('.vessels') && sc.scrollHeight <= sc.clientHeight))) e.preventDefault();
}, { passive: false });
const unscroll = () => { if (window.visualViewport?.scale > 1.01) return; window.scrollTo(0, 0); };
window.addEventListener('scroll', unscroll);
window.addEventListener('orientationchange', () => setTimeout(unscroll, 100));
document.addEventListener('focusout', e => { if (e.target.tagName === 'TEXTAREA') setTimeout(unscroll, 50); });

/* ---------- käynnistys ---------- */
if (!(S.currentTask && (S.currentTask.kind === 'lab' || S.currentTask.spec) && store.tryResume(S, reopen))) { ses = null; go('cover'); }
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
