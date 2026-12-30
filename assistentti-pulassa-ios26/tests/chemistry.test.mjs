// node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ATOMS, COMPOUNDS, REACTIONS, CHAPTERS, TRACKS, byFormula } from '../data.js';
import * as C from '../chemistry.js';
import { generate, build, grade, rng, isSound } from '../questions.js';

// Suunnitteludokumentin taulukko 3.1 (g/mol)
const EXPECTED = [18.02,44.01,17.03,16.04,36.46,28.01,64.06,34.01,58.44,74.55,41.99,40.30,56.08,60.08,
  110.98,95.21,136.28,133.33,162.20,143.32,79.55,81.38,159.69,101.96,40.00,56.11,28.05,30.07,44.10,
  84.01,105.99,100.09,142.04,159.60,233.38,208.23,101.10,169.87,158.03,53.49,63.01,98.07,97.99,46.07,60.05,180.16,342.30,
  74.09,58.32,78.00,97.56,164.09,132.13,342.13,310.17,192.12,180.16,172.16,249.68,246.47,286.14];

// Riippumaton laskenta: puretaan sulut ja kidevesi tekstinä.
function independent(f) {
  const expand = s => { let t = s; while (t.includes('(')) t = t.replace(/\(([^()]*)\)(\d+)/, (_, g, n) => g.repeat(+n)); return t; };
  return f.split('.').reduce((sum, part) => {
    const [, k, body] = part.match(/^(\d*)(.*)$/);
    let m = 0;
    for (const [, e, n] of expand(body).matchAll(/([A-Z][a-z]?)(\d*)/g)) m += ATOMS[e].m * (+n || 1);
    return sum + (+k || 1) * m;
  }, 0);
}

test('61 yhdistettä, moolimassat täsmäävät', () => {
  assert.equal(COMPOUNDS.length, 61);
  assert.equal(new Set(COMPOUNDS.map(c => c.formula)).size, 61);
  COMPOUNDS.forEach((c, i) => {
    assert.ok(Math.abs(C.molarMass(c.formula) - independent(c.formula)) < 1e-9, c.formula);
    assert.ok(Math.abs(C.molarMass(c.formula) - EXPECTED[i]) <= 0.0051, `${c.formula}: ${C.molarMass(c.formula)} != ${EXPECTED[i]}`);
  });
});

test('atomijäsennys', () => {
  assert.deepEqual(C.parseFormula('Ca3(PO4)2'), { Ca: 3, P: 2, O: 8 });
  assert.deepEqual(C.parseFormula('CuSO4.5H2O'), { Cu: 1, S: 1, O: 9, H: 10 });
  assert.deepEqual(C.parseFormula('CH3COOH'), { C: 2, H: 4, O: 2 });
  assert.throws(() => C.parseFormula('Xx2'));
});

test('23 reaktiota tasapainossa, pienimmät kertoimet, aineet tunnettuja', () => {
  assert.equal(REACTIONS.length, 23);
  const elements = ['H2', 'O2', 'N2', 'Mg', 'Zn', 'Al', 'Fe'];
  for (const rx of REACTIONS) {
    const r = C.checkBalance(rx, C.solutionCoefs(rx));
    assert.ok(r.balanced && r.minimal, 'reaktio ' + rx.n);
    assert.ok(C.solutionCoefs(rx).some(k => k > 1), 'ei pelkkiä ykkösiä ' + rx.n);
    assert.ok(!C.checkBalance(rx, C.solutionCoefs(rx).map(() => 1)).balanced);
    for (const s of [...rx.left, ...rx.right]) assert.ok(byFormula[s.f] || elements.includes(s.f), s.f);
  }
});

test('luvut, desimaalipilkku ja lausekkeet', () => {
  for (const s of ['0,25', '0.25', ',25', '0,250']) assert.equal(C.evaluate(s).value, 0.25);
  assert.ok(Math.abs(C.evaluate('63,55+32,06+4×16,00').value - 159.61) < 1e-9);
  assert.equal(C.evaluate('10−4÷2').value, 8);
  for (const s of ['', ',', '5÷0', '2++3', '3+', '×2']) assert.ok(C.evaluate(s).error, s);
  assert.equal(C.sig(0.25), '0,250');
  assert.equal(C.sig(21.0025), '21,0');
  assert.equal(C.sig(1234), '1230');
  assert.equal(C.fixed(159.602, 2), '159,60');
});

test('moolimassan hyväksymisväli ei päästä läpi yhtään atomivirhettä', () => {
  for (const c of COMPOUNDS) {
    const q = build({ type: 'T1', level: 1, f: c.formula });
    for (const d of [1, 2, 3]) assert.equal(grade(q, C.molarMass(c.formula, d)).result, 'correct', c.formula);
    for (const e of Object.keys(C.parseFormula(c.formula)))
      for (const sign of [1, -1]) assert.notEqual(grade(q, C.molarMass(c.formula) + sign * ATOMS[e].m).result, 'correct', `${c.formula} ${sign}${e}`);
  }
});

test('1000 generoitua kysymystä tyyppiä ja tasoa kohti', () => {
  const r = rng(7);
  for (const type of ['T0', 'T1', 'T2', 'T3', 'T4', 'T5a', 'T5b', 'T6', 'T7']) for (const level of [1, 2, 3]) {
    for (let i = 0; i < 1000; i++) {
      const q = build(generate(type, level, r));
      const tag = JSON.stringify(q.spec);
      assert.ok(isSound(q), 'kelpaamaton ' + tag);
      assert.equal(grade(q, q.answer, q.unit).result, 'correct', tag);
      assert.equal(q.hints.length, 3, tag);
      if (type === 'T2') continue;
      for (const m of q.mistakes) assert.notEqual(grade(q, m.value, q.unit).result, 'correct', tag + ' ' + m.msg);
      for (const v of q.visible) assert.notEqual(grade(q, v, q.unit).result, 'correct', tag);
      // pelaaja laskee 1 tai 2 desimaalin atomimassoilla
      for (const d of [1, 2]) {
        const M = C.molarMass(q.spec.f || 'H2O', d);
        let v;
        if (type === 'T3') v = +q.given[0][1].split(' ')[0].replace(',', '.') / M;
        if (type === 'T4') v = q.spec.n * M;
        if (type === 'T5b') v = q.spec.c * q.spec.ml / 1000 * M;
        if (v) assert.equal(grade(q, +C.sig(v).replace(',', '.'), q.unit).result, 'correct', `${tag} ${d}`);
      }
      if (i < 20) for (const h of q.hints) if (type !== 'T0') assert.ok(!h.includes(`≈ ${C.sig(q.answer)} ${q.unit}`), 'vihje paljastaa: ' + tag);
    }
  }
});

test('tyypilliset virheet tunnistetaan', () => {
  const q = build({ type: 'T3', level: 1, f: 'NaCl', n: 0.5 });
  assert.equal(grade(q, 29.2 * 58.44, 'mol').result, 'mistake');
  const b = build({ type: 'T2', level: 1, rx: 1 });
  assert.equal(grade(b, [4, 2, 4]).result, 'reduce');
  assert.equal(grade(b, [1, 1, 1]).result, 'wrong');
  assert.equal(grade(b, [2, 1, 2]).result, 'correct');
});

test('koepöytä: M05 ja M06 ratkeavat alkuperäisen tapaan', () => {
  let s = C.createLab(C.LAB_TASKS.M05.start);
  s = C.addMaterial(s, 'water', 30).state; s = C.act(s, 'stir').state;
  assert.ok(C.labComplete('M05', s));
  s = C.createLab(C.LAB_TASKS.M06.start);
  s = C.addMaterial(s, 'water', 30).state;
  for (const a of ['stir', 'filter', 'evaporate']) s = C.act(s, a).state;
  assert.ok(C.labComplete('M06', s));
  assert.ok(Math.abs(C.totalMass(s) - 38) < 1e-7);
});

test('koepöytä: rauta, liuos ja finaali ratkeavat', () => {
  let s = C.createLab(C.LAB_TASKS.RAUTA.start);
  s = C.act(s, 'magnet').state; s = C.addMaterial(s, 'water', 30).state;
  for (const a of ['stir', 'filter', 'evaporate']) s = C.act(s, a).state;
  assert.ok(C.labComplete('RAUTA', s));
  s = C.createLab();
  s = C.addMaterial(s, 'vitriol', 12.5).state; s = C.act(s, 'fill250').state; s = C.act(s, 'stir').state;
  assert.ok(C.labComplete('LIUOS', s));
  s = C.createLab(C.LAB_TASKS.FINAALI.start); s = C.addMaterial(s, 'water', 50).state;
  for (const a of ['stir', 'filter', 'crystallize']) s = C.act(s, a).state;
  assert.ok(C.labComplete('FINAALI', s));
});

test('koepöytä: tuntemattomat yhdistelmät ja kielletyt toimet', () => {
  let s = C.addMaterial(C.createLab({ vitriol: 3, iron: 2 }), 'water', 40).state;
  assert.equal(C.act(s, 'stir').code, 'unsupported');
  s = C.addMaterial(C.createLab({ sugar: 3 }), 'water', 20).state; s = C.act(s, 'stir').state;
  assert.match(C.act(s, 'evaporate').message, /Sokeri palaisi/);
  assert.equal(C.act(C.createLab({ salt: 3 }), 'react').code, 'unsupported');
  assert.equal(C.addMaterial(s, 'gold', 1).code, 'unsupported');
  s = C.addMaterial(C.createLab({ salt: 30 }), 'water', 10).state;
  assert.equal(C.act(s, 'stir').code, 'unsupported');
});

test('koepöytä: massa säilyy 500 satunnaisessa toimessa', () => {
  const r = rng(99), mats = Object.keys(C.MATERIALS), acts = ['stir', 'filter', 'magnet', 'evaporate', 'crystallize', 'fill250'];
  for (let k = 0; k < 20; k++) {
    let s = C.createLab();
    for (let i = 0; i < 500; i++) {
      const res = r() < 0.45 ? C.addMaterial(s, mats[r() * mats.length | 0], 0.01 + r() * 20) : C.act(s, acts[r() * acts.length | 0]);
      s = res.state;
      assert.ok(Math.abs(C.totalMass(s) - s.added) < 1e-7);
    }
  }
});

test('luvut ja musiikki', () => {
  assert.equal(CHAPTERS.length, 7);
  assert.ok(CHAPTERS.every(c => c.tasks.length === 5));
  assert.equal(TRACKS.length, 7);
});

test('rakennemallit vastaavat kaavoja', async () => {
  const art = await import('../art.js');
  for (const [f, [atoms]] of Object.entries(art.MOLECULES)) {
    const n = {};
    for (const a of atoms.split(',')) n[a.split(' ')[0]] = (n[a.split(' ')[0]] || 0) + 1;
    assert.deepEqual(n, C.parseFormula(f), f);
  }
  for (const c of COMPOUNDS) assert.ok(art.model(c.formula).startsWith('<svg'), c.formula);
  for (const [f, { a, b, w }] of Object.entries(art.IONS)) {
    const n = {};
    for (const [sym, , k] of [a, b, ['H2O', '', w]]) if (k) for (const [e, m] of Object.entries(C.parseFormula(sym))) n[e] = (n[e] || 0) + m * k;
    assert.deepEqual(n, C.parseFormula(f), f);
  }
});
