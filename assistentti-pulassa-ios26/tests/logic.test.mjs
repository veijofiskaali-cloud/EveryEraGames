// Tarkastuksen korjausten yksikkötestit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ATOMS, COMPOUNDS, REACTIONS, CHAPTERS, TYPES, FERTILIZERS, byFormula } from '../data.js';
import * as C from '../chemistry.js';
import { build, generate, grade, rng, isSound, GENERIC_HINT, GASES, atomWord } from '../questions.js';
import * as store from '../state.js';
import { IONS } from '../art.js';

const run = (start, ...steps) => steps.reduce((s, x) => {
  const r = typeof x === 'string' ? C.act(s, x) : C.addMaterial(s, x[0], x[1]);
  assert.ok(r.ok, r.message);
  return r.state;
}, C.createLab(start));

test('laboratorio: tavoiteteksti ei kerro menetelmää', () => {
  const method = /sekoit|suodat|haihdu|kiteyt|liuota|magneet|lisää|täytä|kärsivällisyy/i;
  for (const [id, def] of Object.entries(C.LAB_TASKS)) {
    const shown = [def.aino, ...def.steps(C.createLab(def.start)).map(x => x[0])].join(' ').replace('Keräysastia', '');
    assert.doesNotMatch(shown, method, id);
    assert.equal(def.steps(C.createLab(def.start)).length, 1, id + ': ei välivaiheita rastittavaksi');
  }
});

test('laboratorio: väärä LIUOS-massa saa palautteen vasta valmiista liuoksesta', () => {
  const { feedback } = C.LAB_TASKS.LIUOS;
  assert.equal(feedback(run({}, ['vitriol', 8])), '');
  assert.equal(feedback(run({}, ['vitriol', 8], 'fill250')), '');
  assert.match(feedback(run({}, ['vitriol', 8], 'fill250', 'stir')), /ei vielä täsmää/);
  assert.equal(feedback(run({}, ['vitriol', 12.5], 'fill250', 'stir')), '');
  assert.match(feedback(run({}, 'fill250', ['vitriol', 12.5], 'stir')), /yli 250/);
});

test('alkuopastus: liian vähän vettä pyytää lisää eikä jumita', () => {
  const start = C.LAB_TASKS.M05.start;
  assert.equal(C.coachStep(C.createLab(start), null).target, 'water');
  assert.equal(C.coachStep(C.createLab(start), 'water').target, 'beaker');
  for (const g of [5, 12, 29]) {
    let s = run(start, ['water', g]);
    const step = C.coachStep(s, null);
    assert.equal(step.target, 'water', String(g));
    assert.match(step.text, /30 g/);
    const r = C.act(s, 'stir');
    if (g >= 12) s = r.state; else assert.ok(!r.ok);
    s = C.addMaterial(s, 'water', 30 - g).state;
    if (!C.labComplete('M05', s)) { assert.equal(C.coachStep(s, null).target, 'stir'); s = C.act(s, 'stir').state; }
    assert.ok(C.labComplete('M05', s), String(g));
  }
  assert.equal(C.coachStep(run(start, ['water', 30], 'filter'), null).target, null);
});

test('koepöytä: viestit vastaavat sitä, mitä oli liuennut', () => {
  for (const a of ['evaporate', 'crystallize']) {
    const s = run({ sand: 5 }, ['water', 20]);
    const r = C.act(s, a);
    assert.doesNotMatch(r.message, /Liuennut aine|kasvoi kiteitä/);
    assert.match(r.message, /ei ollut liuennut/);
  }
  assert.match(C.act(run({ salt: 3 }, ['water', 30], 'stir'), 'evaporate').message, /Liuennut aine \(ruokasuola\)/);
  assert.match(C.act(run({}, 'fill250'), 'filter').message, /Suodattimeen ei jäänyt .* Neste valui/);
  assert.doesNotMatch(C.act(run({ sand: 2 }), 'filter').message, /valu/);
});

test('koepöytä: vihtrillin yhteensopivuus tarkistetaan kaikissa sekoittavissa toimissa', () => {
  const blue = run({}, ['vitriol', 5], ['water', 50], 'stir');
  for (const m of ['iron', 'salt', 'sugar', 'chalk']) {
    const r = C.addMaterial(blue, m, 2);
    assert.equal(r.code, 'unsupported', m);
    assert.equal(r.message, C.UNKNOWN);
    assert.deepEqual(r.state, blue);
  }
  assert.ok(C.addMaterial(blue, 'sand', 2).ok);
  // suodos ja myöhempi liuos samaan astiaan
  const two = run({}, ['vitriol', 5], ['water', 50], 'stir', 'filter', ['salt', 3], ['water', 30], 'stir');
  assert.equal(C.act(two, 'filter').code, 'unsupported');
  // liuos rautaa sisältävän suodattimen läpi
  const cake = run({ iron: 2 }, 'filter', ['vitriol', 5], ['water', 50], 'stir');
  assert.equal(C.act(cake, 'filter').code, 'unsupported');
  // kuiva vihtrilli liuenneen suolan päälle
  assert.equal(C.addMaterial(run({}, ['salt', 3], ['water', 30], 'stir'), 'vitriol', 2).code, 'unsupported');
});

test('suomen kieli: partitiivit, monikko ja yhdysmerkki', () => {
  assert.equal(C.addMaterial(C.createLab(), 'water', 30).message, 'Lisäsit 30 g vettä.');
  assert.equal(C.addMaterial(C.createLab(), 'vitriol', 5).message, 'Lisäsit 5 g sinistä vihtrilliä.');
  for (const m of Object.values(C.MATERIALS)) assert.ok(m.part);
  assert.equal(C.act(run({ salt: 3, sand: 5, iron: 4 }, ['water', 30]), 'stir').message, 'Ruokasuola liukeni. Kvartsihiekka ja rautajauhe jäivät kiinteiksi.');
  assert.equal(C.act(run({ salt: 3, sand: 5 }, ['water', 30]), 'stir').message, 'Ruokasuola liukeni. Kvartsihiekka jäi kiinteäksi.');
  assert.equal(atomWord('rauta'), 'rauta-atomi');
  assert.equal(atomWord('hopea'), 'hopea-atomi');
  assert.equal(atomWord('happi'), 'happiatomi');
  assert.match(build({ type: 'T0', level: 2, f: 'FeCl3', el: 'Fe' }).ask, /rauta-atomia/);
  assert.match(build({ type: 'T0', level: 2, f: 'AgNO3', el: 'Ag' }).ask, /hopea-atomia/);
});

test('vihje 3 on aina esimerkki, jonka luvut eivät kelpaa vastaukseksi', () => {
  const r = rng(11);
  for (const type of Object.keys(TYPES).filter(t => t !== 'T2')) for (const level of [1, 2, 3]) for (let i = 0; i < 1000; i++) {
    const q = build(generate(type, level, r)), hint = q.hints[2], tag = JSON.stringify(q.spec);
    assert.notEqual(hint, GENERIC_HINT, tag);
    if (q.kind !== 'num') continue;
    for (const x of hint.replace(/<[^>]*>/g, '').match(/\d+(,\d+)?/g) || [])
      assert.notEqual(grade(q, +x.replace(',', '.'), q.unit).result, 'correct', `${tag}: ${x}`);
  }
});

test('tehtävien aineet ja reaktiot sopivat tarinaan', () => {
  const r = rng(5);
  const tasks = CHAPTERS.flatMap(c => c.tasks).filter(t => !t.lab && t.type !== 'MIX');
  for (const task of tasks) {
    let used = [];
    for (let i = 0; i < 400; i++) {
      if (i % 3 === 0) used = [];
      const spec = generate(task.type, task.level, r, used, task.only), q = build(spec), tag = task.title + ' ' + JSON.stringify(spec);
      assert.ok(isSound(q), tag);
      if (task.only?.f) assert.ok(task.only.f.includes(spec.f), tag);
      if (task.only?.rx) assert.ok(task.only.rx.includes(spec.rx), tag);
      if (task.only?.el) assert.ok(task.only.el.includes(spec.el), tag);
      if (task.type === 'T3' || task.type === 'T4') assert.ok(!GASES.includes(spec.f), tag);
    }
  }
  const only = title => tasks.find(t => t.title === title).only;
  assert.ok(only('Kidevesi mukana').f.every(f => f.includes('.')));
  for (const n of only('Palamisreseptit').rx) assert.ok(REACTIONS[n - 1].left.some(s => s.f === 'O2'), 'reaktio ' + n);
  for (const title of ['Ensimmäinen pussi', 'Mineraalien osuudet', 'Kasvihuoneen aineet', 'Paras lannoite'])
    assert.ok(only(title).f.every(f => FERTILIZERS.includes(f) && byFormula[f]), title);
});

test('AlCl3 on ioniyhdiste ja jokaisella ioniyhdisteellä on hilamalli', () => {
  assert.equal(byFormula.AlCl3.type, 'I');
  for (const c of COMPOUNDS.filter(c => c.type === 'I')) assert.ok(IONS[c.formula], c.formula);
});

test('tallennus: alkuopastuksen toisto ei korvaa eikä poista mitään', () => {
  const open = { id: '2.1', mode: 'campaign' };
  const s = { currentTask: open };
  assert.equal(store.persistable({ mode: 'campaign', id: '1.1', replay: true }), false);
  assert.equal(store.persistable({ mode: 'tut' }), false);
  assert.equal(store.persistable(open), true);
  store.clearCurrent(s, '1.1');
  assert.equal(s.currentTask, open);
  store.clearCurrent(s, '2.1');
  assert.equal(s.currentTask, null);
});

test('tallennus: rikkinäinen keskeneräinen tehtävä hylätään, muu säilyy', t => {
  t.mock.method(console, 'warn', () => {});
  const s = { chapters: { '1.1': { done: true, stars: 3 } }, points: 40, currentTask: { spec: { type: 'T0', f: 'Xx' } } };
  assert.equal(store.tryResume(s, task => build(task.spec)), false);
  assert.equal(s.currentTask, null);
  assert.equal(s.points, 40);
  assert.ok(s.chapters['1.1'].done);
  s.currentTask = { spec: { type: 'T1', level: 1, f: 'H2O' } };
  assert.equal(store.tryResume(s, task => build(task.spec)), true);
  assert.ok(s.currentTask);
});
