// Puhdas kemia- ja laboratoriologiikka. Ei DOM-viittauksia: toimii selaimessa ja Nodessa.
import { ATOMS } from './data.js';

export function parseFormula(formula) {
  const total = {};
  for (const part of formula.split('.')) {
    const lead = part.match(/^\d+/);
    const mult = lead ? +lead[0] : 1;
    const s = part.slice(lead ? lead[0].length : 0);
    const tokens = s.match(/[A-Z][a-z]?|\d+|\(|\)/g) || [];
    if (tokens.join('') !== s) throw new Error('Tuntematon kaava: ' + formula);
    const stack = [{}];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      const num = () => /^\d+$/.test(tokens[i + 1] || '') ? +tokens[++i] : 1;
      if (t === '(') stack.push({});
      else if (t === ')') {
        const group = stack.pop(), n = num();
        for (const [e, c] of Object.entries(group)) stack.at(-1)[e] = (stack.at(-1)[e] || 0) + c * n;
      } else {
        if (!ATOMS[t]) throw new Error('Tuntematon alkuaine: ' + t);
        stack.at(-1)[t] = (stack.at(-1)[t] || 0) + num();
      }
    }
    for (const [e, c] of Object.entries(stack[0])) total[e] = (total[e] || 0) + c * mult;
  }
  return total;
}

export const round = (x, d) => Math.round((x + Math.sign(x) * 1e-9) * 10 ** d) / 10 ** d;
export const atomMass = (e, decimals = 3) => round(ATOMS[e].m, decimals);
export function molarMass(formula, decimals = 3) {
  return Object.entries(parseFormula(formula)).reduce((s, [e, n]) => s + n * atomMass(e, decimals), 0);
}

/* ---------- suomalainen lukujen esitys ---------- */
export const fixed = (x, d) => round(x, d).toFixed(d).replace('.', ',').replace('-', '−');
export function sig(x, n = 3) {
  if (!x) return '0';
  const d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(x)) + 1e-9));
  const p = 10 ** (Math.floor(Math.log10(Math.abs(x)) + 1e-9) - n + 1);
  return fixed(Math.round(x / p + 1e-9) * p, d);
}
export const trimmed = (x, d = 2) => fixed(x, d).replace(/,?0+$/, m => m.includes(',') ? '' : m);
export const toNumber = s => +String(s).replace(',', '.').replace('−', '-');

/* ---------- oma laskulausekejäsennin (ei eval) ---------- */
export function evaluate(input) {
  const s = String(input).replace(/\s/g, '').replace(/,/g, '.').replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');
  if (!s) return { error: 'Kirjoita ensin luku.' };
  const tokens = s.match(/\d+(\.\d*)?|\.\d+|[+−×÷]/g) || [];
  const bad = { error: 'Lauseke jäi kesken tai siinä on ylimääräinen merkki.' };
  if (tokens.join('') !== s) return bad;
  let i = 0;
  const number = () => /^[\d.]/.test(tokens[i] || '') ? Number(tokens[i++]) : NaN;
  const term = () => {
    let v = number();
    while (tokens[i] === '×' || tokens[i] === '÷') {
      const op = tokens[i++], w = number();
      if (op === '÷' && w === 0) return Infinity;
      v = op === '×' ? v * w : v / w;
    }
    return v;
  };
  let v = term();
  while (tokens[i] === '+' || tokens[i] === '−') {
    const op = tokens[i++], w = term();
    v = op === '+' ? v + w : v - w;
  }
  if (v === Infinity || v === -Infinity) return { error: 'Nollalla ei voi jakaa.' };
  if (Number.isNaN(v) || i !== tokens.length) return bad;
  return { value: v };
}

/* ---------- reaktioyhtälöt ---------- */
export function tally(species, coefs) {
  const out = {};
  species.forEach((sp, i) => {
    for (const [e, n] of Object.entries(parseFormula(sp.f))) out[e] = (out[e] || 0) + n * coefs[i];
  });
  return out;
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
export function checkBalance(reaction, coefs) {
  const nl = reaction.left.length;
  const l = tally(reaction.left, coefs.slice(0, nl));
  const r = tally(reaction.right, coefs.slice(nl));
  const elements = [...new Set([...Object.keys(l), ...Object.keys(r)])];
  const off = elements.filter(e => l[e] !== r[e]);
  return { balanced: off.length === 0, minimal: coefs.reduce(gcd) === 1, off, left: l, right: r };
}
export const solutionCoefs = rx => [...rx.left, ...rx.right].map(s => s.k);

/* ---------- koepöydän malli: jokainen gramma pysyy kirjanpidossa ---------- */
export const MATERIALS = {
  water:   { name: 'Vesi', part: 'vettä', label: 'H2O', soluble: false, def: 30 },
  salt:    { name: 'Ruokasuola', part: 'ruokasuolaa', label: 'NaCl', soluble: true, limit: 25, def: 3 },
  sand:    { name: 'Kvartsihiekka', part: 'kvartsihiekkaa', label: 'SiO2', soluble: false, def: 5 },
  iron:    { name: 'Rautajauhe', part: 'rautajauhetta', label: 'Fe', soluble: false, magnetic: true, def: 4 },
  chalk:   { name: 'Liitu', part: 'liitua', label: 'CaCO3', soluble: false, def: 3 },
  sugar:   { name: 'Sokeri', part: 'sokeria', label: 'C12H22O11', soluble: true, limit: 200, def: 5 },
  vitriol: { name: 'Sininen vihtrilli', part: 'sinistä vihtrilliä', label: 'CuSO4.5H2O', soluble: true, limit: 25, def: 5 }
};
const SOLIDS = Object.keys(MATERIALS).filter(k => k !== 'water');
export const EPS = 1e-7;
const zeros = () => Object.fromEntries(SOLIDS.map(k => [k, 0]));
const vessel = () => ({ water: 0, solid: zeros(), dissolved: zeros() });
export const UNKNOWN = 'Tätä yhdistelmää malli ei tunne, joten tulosta ei voi päätellä.';

export function createLab(start = {}) {
  const s = { beaker: vessel(), filter: vessel(), collect: vessel(), magnet: vessel(), env: 0, added: 0,
    flags: {}, flaskMl: 0 };
  for (const [k, g] of Object.entries(start)) {
    if (k === 'water') s.beaker.water += g; else s.beaker.solid[k] += g;
    s.added += g;
  }
  return s;
}
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
export const vesselMass = v => v.water + sum(v.solid) + sum(v.dissolved);
export const totalMass = s => vesselMass(s.beaker) + vesselMass(s.filter) + vesselMass(s.collect) + vesselMass(s.magnet) + s.env;

const clone = s => structuredClone(s);
const ok = (state, message, code = 'ok') => ({ ok: true, message, state, code });
const no = (state, message, code = 'no') => ({ ok: false, message, state, code });
const names = keys => keys.map(k => MATERIALS[k].name.toLowerCase()).join(', ');
const listing = keys => {
  const n = keys.map(k => MATERIALS[k].name.toLowerCase());
  return n.length > 1 ? n.slice(0, -1).join(', ') + ' ja ' + n.at(-1) : n[0];
};
const cap = s => s[0].toUpperCase() + s.slice(1);
/* Vihtrillin kanssa samaan liuokseen joutuvia aineita malli ei osaa käsitellä. */
const CLASH = ['salt', 'sugar', 'iron', 'chalk'];
function clashes(...vessels) {
  const water = vessels.reduce((a, v) => a + v.water, 0);
  const has = k => vessels.some(v => v.solid[k] + v.dissolved[k] > EPS);
  const inSolution = k => vessels.some(v => v.dissolved[k] > EPS);
  return water > EPS && has('vitriol') && CLASH.some(has) && (inSolution('vitriol') || CLASH.some(inSolution));
}

export function addMaterial(state, material, grams) {
  if (!MATERIALS[material]) return no(state, UNKNOWN, 'unsupported');
  if (!Number.isFinite(grams) || grams < 0.01 || grams > 1000) return no(state, 'Anna määrä väliltä 0,01–1000 g.', 'amount');
  const s = clone(state);
  if (material === 'water') s.beaker.water += grams; else s.beaker.solid[material] += grams;
  s.added += grams;
  if (clashes(s.beaker)) return no(state, UNKNOWN, 'unsupported');
  return ok(s, `Lisäsit ${trimmed(grams)} g ${MATERIALS[material].part}.`, 'add');
}

export function act(state, action) {
  const s = clone(state), b = s.beaker;
  const has = (v, k) => v.solid[k] + v.dissolved[k] > EPS;
  if (action === 'stir') {
    if (b.water <= EPS) return no(state, 'Koeastiassa ei ole vettä.');
    if (has(b, 'vitriol') && ['salt', 'sugar', 'iron', 'chalk'].some(k => has(b, k))) return no(state, UNKNOWN, 'unsupported');
    const done = [];
    for (const k of SOLIDS) {
      if (!MATERIALS[k].soluble || b.solid[k] <= EPS) continue;
      if (b.solid[k] + b.dissolved[k] > MATERIALS[k].limit / 100 * b.water + EPS)
        return no(state, `Malli ei kata näin paljon ainetta vesimäärään nähden (${names([k])}). Lisää vettä tai vähennä ainetta.`, 'unsupported');
      b.dissolved[k] += b.solid[k]; b.solid[k] = 0; done.push(k);
    }
    if (!done.length) return ok(s, 'Sekoitit. Mikään uusi aine ei liuennut.', 'stir');
    s.flags.dissolved = true;
    const rest = SOLIDS.filter(k => b.solid[k] > EPS);
    return ok(s, `${cap(listing(done))} ${done.length > 1 ? 'liukenivat' : 'liukeni'}.`
      + (rest.length ? ` ${cap(listing(rest))} ${rest.length > 1 ? 'jäivät kiinteiksi' : 'jäi kiinteäksi'}.` : ''), 'stir');
  }
  if (action === 'filter') {
    if (vesselMass(b) <= EPS) return no(state, 'Koeastia on tyhjä.');
    // neste valuu myös suodattimessa jo olevien aineiden läpi
    if (b.water > EPS && clashes(b, s.filter, s.collect)) return no(state, UNKNOWN, 'unsupported');
    const liquid = b.water > EPS, solid = SOLIDS.some(k => b.solid[k] > EPS);
    s.collect.water += b.water; b.water = 0;
    for (const k of SOLIDS) {
      s.collect.dissolved[k] += b.dissolved[k]; s.filter.solid[k] += b.solid[k];
      b.dissolved[k] = b.solid[k] = 0;
    }
    s.flags.filtered = true; s.flaskMl = 0;
    const through = SOLIDS.some(k => s.collect.dissolved[k] > EPS) ? 'Neste ja liuenneet aineet valuivat' : 'Neste valui';
    return ok(s, [solid ? 'Kiinteä aines jäi suodattimeen.' : 'Suodattimeen ei jäänyt kiinteää ainetta.',
      liquid ? `${through} keräysastiaan.` : 'Nestettä ei ollut.'].join(' '), 'filter');
  }
  if (action === 'magnet') {
    let moved = 0;
    for (const v of [s.beaker, s.collect, s.filter]) { moved += v.solid.iron; s.magnet.solid.iron += v.solid.iron; v.solid.iron = 0; }
    if (moved <= EPS) return ok(s, 'Magneettiin ei tarttunut mitään.', 'magnet');
    s.flags.magnet = true;
    return ok(s, 'Rautajauhe tarttui magneettiin. Muut aineet eivät.', 'magnet');
  }
  if (action === 'evaporate' || action === 'crystallize') {
    const t = s.collect.water > EPS ? s.collect : b;
    if (t.water <= EPS) return no(state, 'Haihdutettavaa vettä ei ole.');
    if (action === 'evaporate') {
      if (has(t, 'sugar')) return no(state, 'Sokeri palaisi. Kokeile jättää liuos kiteytymään.', 'burn');
      if (has(t, 'vitriol')) return no(state, 'Kuumennus veisi kiteistä kideveden. Jätä liuos kiteytymään.', 'burn');
    }
    const solutes = SOLIDS.filter(k => t.dissolved[k] > EPS);
    s.env += t.water; t.water = 0;
    for (const k of SOLIDS) { t.solid[k] += t.dissolved[k]; t.dissolved[k] = 0; }
    s.flags[action === 'evaporate' ? 'evaporated' : 'crystallized'] = true; s.flaskMl = 0;
    const gone = action === 'evaporate' ? 'Vesi haihtui ilmaan vesihöyrynä.' : 'Vesi haihtui hitaasti.';
    const left = !solutes.length ? 'Veteen ei ollut liuennut mitään, joten uutta kiinteää ainetta ei tullut näkyviin.'
      : action === 'evaporate' ? `Liuennut aine (${listing(solutes)}) jäi kiinteänä astiaan.` : `Astiaan kasvoi kiteitä (${listing(solutes)}).`;
    return ok(s, `${gone} ${left}`, action);
  }
  if (action === 'fill250') {
    const now = vesselMass(b);
    if (now >= 250 - EPS) return no(state, 'Astiassa on jo vähintään 250 ml.');
    b.water += 250 - now; s.added += 250 - now; s.flaskMl = 250;
    if (clashes(b)) return no(state, UNKNOWN, 'unsupported');
    return ok(s, 'Täytit vedellä 250 ml:n viivaan asti.', 'fill');
  }
  return no(state, UNKNOWN, 'unsupported');
}

/* ---------- koepöydän tehtävät ---------- */
// aino ja steps kertovat vain tavoitteen. Työtapa on hint-kentässä, jonka näkee pyytämällä.
const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
export const LAB_TASKS = {
  M05: {
    start: { salt: 3, sand: 5 },
    aino: 'Aloitetaan tutkimalla, miten suola ja hiekka käyttäytyvät vedessä. Koeastiassa on 3 g suolaa ja 5 g kvartsihiekkaa.',
    hint: 'Lisää koeastiaan 30 g vettä ja sekoita. Katso sitten, mitä astiassa on.',
    materials: ['water', 'salt', 'sand'],
    steps: s => [['Näyte tutkittu vähintään 30 g:ssa vettä',
      s.beaker.water >= 30 - EPS && s.beaker.dissolved.salt >= 2.99 && s.beaker.solid.sand > 0]],
    done: 'Suola on liuennut veteen ja hiekka on edelleen kiinteänä näytteessä.'
  },
  M06: {
    start: { salt: 3, sand: 5 },
    aino: 'Ota kuiva suola talteen suolan ja hiekan seoksesta. Seuraa, minne kumpikin päätyy.',
    hint: 'Liuota suola veteen, suodata hiekka pois ja poista lopuksi vesi.',
    materials: ['water', 'salt', 'sand'],
    steps: s => [['Kuiva, puhdas suola talteen',
      !!s.flags.dissolved && near(s.filter.solid.sand, 5) && near(s.collect.solid.salt, 3) && s.collect.water < EPS && s.collect.solid.sand < EPS]],
    done: 'Suola on talteen otettu. Hiekka jäi suodattimeen ja vesi haihtui.'
  },
  RAUTA: {
    start: { iron: 4, sand: 5, salt: 3 },
    aino: 'Kolme ainetta, kolme ominaisuutta. Mieti, mikä niistä erottaa aineet toisistaan.',
    hint: 'Rauta tarttuu magneettiin. Suola liukenee veteen, hiekka ei.',
    materials: ['water'],
    steps: s => [['Rauta, hiekka ja kuiva suola erilleen',
      near(s.magnet.solid.iron, 4) && near(s.filter.solid.sand, 5) && s.filter.solid.salt < EPS && near(s.collect.solid.salt, 3) && s.collect.water < EPS]],
    done: 'Rauta, hiekka ja suola ovat jokainen omassa paikassaan.'
  },
  LIUOS: {
    start: {},
    aino: 'Tarvitsen sinisestä vihtrillistä 250 ml liuosta, jonka konsentraatio on 0,200 mol/l.',
    hint: 'm = c · V · M. Muuta millilitrat litroiksi. Kaavassa CuSO₄·5H₂O myös kidevesi kuuluu moolimassaan. Lisää aine, täytä 250 ml:n viivaan ja sekoita.',
    materials: ['vitriol', 'water'],
    steps: s => [['250 ml liuosta, 0,200 mol/l',
      near(s.beaker.dissolved.vitriol, 12.5, 0.2) && s.beaker.solid.vitriol < EPS && s.flaskMl === 250 && near(vesselMass(s.beaker), 250, 0.5)]],
    // palaute vasta, kun pelaaja on tehnyt valmiin liuoksen
    feedback: s => {
      if (s.flaskMl !== 250 || s.beaker.dissolved.vitriol <= EPS || s.beaker.solid.vitriol > EPS) return '';
      if (!near(vesselMass(s.beaker), 250, 0.5)) return 'Liuosta on nyt yli 250 ml:n viivan. Alusta aloittaa uudelleen.';
      return near(s.beaker.dissolved.vitriol, 12.5, 0.2) ? '' : 'Konsentraatio ei vielä täsmää. Tarkista laskusi. Alusta aloittaa uudelleen.';
    },
    done: 'Liuoksen konsentraatio on 0,200 mol/l. Juuri niin kuin pyydettiin.'
  },
  FINAALI: {
    start: { vitriol: 10, sand: 2 },
    aino: 'Suuri koe: puhdista siniset kiteet hiekasta.',
    hint: 'Lisää vähintään 40 g vettä, sekoita ja suodata. Älä kuumenna: jätä suodos kiteytymään.',
    materials: ['water'],
    steps: s => [['Puhtaat kiteet keräysastiassa',
      !!s.flags.dissolved && near(s.filter.solid.sand, 2) && s.filter.solid.vitriol < EPS && near(s.collect.solid.vitriol, 10) && s.collect.water < EPS]],
    done: 'Saalis: 10,0 g puhtaita sinisiä kiteitä.'
  }
};
export const labComplete = (id, s) => LAB_TASKS[id].steps(s).every(x => x[1]);

/* Alkuopastuksen seuraava neuvo koeastian tilan mukaan. target: korostettava kohde. */
export function coachStep(state, sel) {
  const b = state.beaker;
  if (b.solid.salt + b.dissolved.salt < 2.99 || b.solid.sand <= EPS)
    return { target: null, text: 'Näyte ei ole enää kokonaan koeastiassa. Paina Kumoa tai Alusta.' };
  if (b.water >= 30 - EPS) return { target: 'stir', text: 'Hyvä. Paina nyt Sekoita ja katso, mitä tapahtuu.' };
  if (sel === 'water') return { target: 'beaker', text: 'Napauta nyt koeastiaa ja paina Lisää.' };
  return { target: 'water', text: b.water <= EPS ? 'Napauta vesipulloa ja sitten koeastiaa.'
    : 'Vettä tarvitaan vähintään 30 g. Lisää vielä: napauta vesipulloa ja sitten koeastiaa.' };
}
