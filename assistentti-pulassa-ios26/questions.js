// Tehtävägeneraattori, vastausten tarkistus, vihjeet ja mallivastaukset. Ei DOM-viittauksia.
import { ATOMS, COMPOUNDS, byFormula, REACTIONS } from './data.js';
import { parseFormula, molarMass, atomMass, fixed, sig, trimmed, checkBalance, solutionCoefs } from './chemistry.js';

export const fhtml = f => f.split('.').map(p => {
  const lead = p.match(/^\d+/)?.[0] || '';
  return lead + p.slice(lead.length).replace(/([A-Za-z\)])(\d+)/g, '$1<sub>$2</sub>');
}).join('·');
const DIGIT = ['nolla', 'yksi', 'kaksi', 'kolme', 'neljä', 'viisi', 'kuusi', 'seitsemän', 'kahdeksan', 'yhdeksän', 'kymmenen', 'yksitoista', 'kaksitoista', 'kaksikymmentäkaksi'];
const num = n => n === 22 ? DIGIT[13] : DIGIT[n] || String(n);
export const fspeak = f => (f.match(/[A-Z][a-z]?|\d+|\(|\)|\./g) || [])
  .map(t => t === '(' ? 'sulku' : t === ')' ? 'sulku kiinni' : t === '.' ? 'piste' : /\d/.test(t) ? num(+t) : t.split('').join(' ')).join(' ');
const F = f => `<span class="kaava" role="img" aria-label="${fspeak(f)}">${fhtml(f)}</span>`;

export const M2 = f => molarMass(f, 2);
export const elementsOf = f => Object.keys(parseFormula(f));
const cmp = f => byFormula[f];
const nameOf = f => cmp(f)?.name ?? ATOMS[f]?.name ?? ({ H2: 'vety', O2: 'happi', N2: 'typpi' })[f] ?? f;
const Cap = s => s[0].toUpperCase() + s.slice(1);
// sama vokaali sanarajalla vaatii yhdysmerkin: rauta-atomi, hopea-atomi
export const atomWord = name => name + (name.endsWith('a') ? '-atomi' : 'atomi');

const inGroups = g => COMPOUNDS.filter(c => g.includes(c.group)).map(c => c.formula);
const POOL = { 1: inGroups('AB'), 2: inGroups('C'), 3: inGroups('D') };
const SOLUBLE = {
  1: ['NaCl', 'KCl', 'NaF', 'CaCl2', 'MgCl2', 'NaOH', 'KOH'],
  2: ['NaHCO3', 'Na2CO3', 'Na2SO4', 'CuSO4', 'KNO3', 'NH4Cl', 'C6H12O6', 'AgNO3'],
  3: ['Ca(NO3)2', '(NH4)2SO4', 'CuSO4.5H2O', 'MgSO4.7H2O', 'Na2CO3.10H2O']
};
const MOLES = [0.050, 0.100, 0.150, 0.200, 0.250, 0.400, 0.500, 0.750, 1.20, 1.50, 2.00, 2.50, 3.00];
const CONC = [0.100, 0.150, 0.200, 0.250, 0.300, 0.400, 0.500];
const VOL = [100, 200, 250, 500, 2000];
const PCT = { 1: ['KCl', 'CO2', 'H2O', 'NH3', 'CaO', 'MgO', 'CuO', 'Fe2O3', 'NaCl', 'ZnO', 'Al2O3', 'CH4', 'SO2'],
  2: ['KNO3', 'NH4Cl', 'CaCO3', 'CuSO4', 'HNO3', 'H3PO4', 'NaHCO3', 'C2H5OH', 'C6H12O6', 'H2SO4'],
  3: ['(NH4)2SO4', 'Ca(NO3)2', 'Ca3(PO4)2', 'CuSO4.5H2O', 'MgSO4.7H2O', 'CaSO4.2H2O', 'Na2CO3.10H2O'] };

const pick = (a, r) => a[Math.floor(r() * a.length)];
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Kaasuja ei pyydetä punnitsemaan eikä säilytetä punnituspurkissa.
export const GASES = ['CO2', 'NH3', 'CH4', 'HCl', 'CO', 'SO2', 'C2H4', 'C2H6', 'C3H8'];

function randomSpec(type, level, r, only = {}) {
  const s = { type, level };
  const from = pool => pick(only.f || pool, r);
  const reaction = () => pick(only.rx ? only.rx.map(n => REACTIONS[n - 1]) : REACTIONS.filter(x => x.level === level), r);
  if (type === 'T0') {
    s.f = from(level === 1 ? inGroups('AB') : level === 2 ? inGroups('BC') : inGroups('D'));
    const counts = parseFormula(s.f);
    const many = Object.keys(counts).filter(e => counts[e] > 1);
    s.el = pick(many.length ? many : Object.keys(counts), r);
  } else if (type === 'T1') s.f = from(POOL[level]);
  else if (type === 'T2') s.rx = reaction().n;
  else if (type === 'T3' || type === 'T4') { s.f = from(POOL[level].filter(f => !GASES.includes(f))); s.n = pick(MOLES, r); }
  else if (type === 'T5a' || type === 'T5b') { s.f = from(SOLUBLE[level]); s.c = pick(CONC, r); s.ml = pick(VOL, r); }
  else if (type === 'T6') {
    s.f = from(PCT[level]); const es = elementsOf(s.f);
    s.el = pick(only.el ? es.filter(e => only.el.includes(e)) : es.filter(e => ['N', 'K', 'P'].includes(e)).concat(es), r);
  } else if (type === 'T7') {
    const rx = reaction();
    s.rx = rx.n; s.from = pick(rx.left, r).f; s.to = pick(rx.right, r).f; s.n = pick(MOLES.filter(n => n >= 0.1), r);
  }
  return s;
}

const mLine = (f, label = 'M') => {
  const parts = Object.entries(parseFormula(f)).map(([e, n]) => (n > 1 ? n + ' · ' : '') + fixed(atomMass(e, 2), 2));
  return `${label}(${fhtml(f)}) = ${parts.join(' + ')} = ${fixed(M2(f), 2)} g/mol`;
};
const litres = ml => sig(ml / 1000, 3);

// Rinnakkaisesimerkki (vihje 3): eri aine, eri luvut.
const EXAMPLES = ['MgO', 'CO2', 'NH3', 'KCl', 'CaCl2', 'ZnO', 'Na2CO3', 'Al2O3'];
const bracketExample = (f, el, a, b) => ({ v: a * b, text: `Esimerkki ${fhtml(f)}: ${el} alaindeksi sulun sisällä on ${a} ja sulun jälkeen ${b}. Atomeja on ${a} · ${b} = ${a * b}.` });
function examples(type, spec) {
  if (type === 'T0') return [bracketExample('Mg3(PO4)2', 'hapen', 4, 2), bracketExample('Al(NO3)3', 'hapen', 3, 3), bracketExample('Fe2(SO4)3', 'hapen', 4, 3)];
  if (type === 'T5a') return [['0,105', '300', '0,300', 0.35, '0,350'], ['0,240', '200', '0,200', 1.2, '1,20'], ['1,80', '1500', '1,50', 1.2, '1,20']]
    .map(([n, ml, l, v, c]) => ({ v, text: `Esimerkki: ${n} mol ainetta, liuosta ${ml} ml = ${l} l. c = ${n} mol / ${l} l = ${c} mol/l` }));
  if (type === 'T7') return [2, 1, 3].filter(n => n !== spec.rx).map(n => {
    const rx = REACTIONS[n - 1], a = rx.left[0], b = rx.right[0], m = n === 3 ? 7 : 4;
    const mol = m / M2(a.f), v = mol * b.k / a.k * M2(b.f);
    const side = list => list.map(s => `${s.k > 1 ? s.k + ' ' : ''}${fhtml(s.f)}`).join(' + ');
    return { v, text: `Esimerkki: ${side(rx.left)} → ${side(rx.right)}. ${fixed(m, 2)} g ainetta ${fhtml(a.f)}: n = ${fixed(m, 2)} / ${fixed(M2(a.f), 2)} = ${sig(mol)} mol. Ainetta ${fhtml(b.f)} syntyy yhtä monta moolia. m = ${sig(mol)} mol · ${fixed(M2(b.f), 2)} g/mol ≈ ${sig(v)} g` };
  });
  return EXAMPLES.filter(f => f !== spec.f).map(f => {
    const M = M2(f), el = elementsOf(f)[0], k = parseFormula(f)[el];
    let v, text;
    if (type === 'T1') { v = M; text = 'Esimerkki: ' + mLine(f); }
    else if (type === 'T3') { v = 9 / M; text = `Esimerkki: 9,00 g ainetta ${fhtml(f)}, M = ${fixed(M, 2)} g/mol. n = 9,00 g / ${fixed(M, 2)} g/mol ≈ ${sig(v)} mol`; }
    else if (type === 'T4') { v = 0.3 * M; text = `Esimerkki: 0,300 mol ainetta ${fhtml(f)}. m = 0,300 mol · ${fixed(M, 2)} g/mol ≈ ${sig(v)} g`; }
    else if (type === 'T5b') { v = 0.35 * 0.3 * M; text = `Esimerkki: 300 ml, 0,350 mol/l, ${fhtml(f)}. n = 0,350 mol/l · 0,300 l = 0,105 mol. m = 0,105 mol · ${fixed(M, 2)} g/mol ≈ ${sig(v)} g`; }
    else { v = 100 * k * atomMass(el, 2) / M; text = `Esimerkki: ${ATOMS[el].name} aineessa ${fhtml(f)}. ${k > 1 ? k + ' · ' : ''}${fixed(atomMass(el, 2), 2)} / ${fixed(M, 2)} · 100 % ≈ ${trimmed(v, 1)} %`; }
    return { v, text };
  });
}
export const GENERIC_HINT = 'Kirjoita ensin näkyviin, mitä tiedät ja mitä kysytään. Valitse sitten kaava, jossa ne molemmat esiintyvät.';
function parallel(q) {
  const strict = ['T0', 'T1', 'T6'].includes(q.type);
  const gap = Math.max(strict ? 0.6 : 0, Math.abs(q.answer) * 0.07);
  // yksikään esimerkin luku ei saa kelvata vastaukseksi
  const leaks = text => q.kind === 'num' && (text.replace(/<[^>]*>/g, '').match(/\d+(,\d+)?/g) || [])
    .some(x => { const v = +x.replace(',', '.'); return v >= q.lo && v <= q.hi; });
  return examples(q.type, q.spec).find(e => Math.abs(e.v - q.answer) > gap && !leaks(e.text))?.text || GENERIC_HINT;
}

export function build(spec) {
  const { type, level } = spec;
  const q = { spec, type, level, f: spec.f, unit: '', kind: 'num', mistakes: [], visible: [], elements: [], speaker: 'aino', given: [] };
  const f = spec.f, M = f ? M2(f) : 0;
  const mGiven = level === 1;
  const Mtxt = () => { if (mGiven) { q.visible.push(M); return ` M = ${fixed(M, 2)} g/mol.`; } q.elements = elementsOf(f); return ''; };
  const miss = (value, msg) => q.mistakes.push({ value, msg });
  const solM = () => [mLine(f, 'M')];
  const flip = 'Tuli ehkä kerrottua, vaikka piti jakaa?';

  if (type === 'T0') {
    const counts = parseFormula(f), c = cmp(f);
    q.kind = 'int'; q.answer = counts[spec.el];
    const atom = atomWord(ATOMS[spec.el].name);
    q.ask = `Montako ${atom}a on yhdessä ${c.type === 'M' ? 'molekyylissä' : 'kaavayksikössä'} ${F(f)}?`;
    const flat = f.replace(/\(([^)]*)\)\d+/g, '$1').replace(/\.\d*/g, '.');
    const naive = parseFormula(flat)[spec.el] || 0;
    if (naive !== q.answer) miss(naive, 'Huomaatko sulut tai kertoimen kaavan keskellä? Se koskee koko ryhmää.');
    q.hints = ['Etsi kaavasta kysytyn alkuaineen merkki. Se voi esiintyä useammin kuin kerran.',
      'Alaindeksi kertoo, montako atomia edellä olevaa on. Sulun jälkeinen luku kertoo koko ryhmän, ja pisteen jälkeinen luku kaikki sen jälkeen tulevat.'];
    q.solution = [`${F(f)}`, `${Cap(atom.slice(0, -1))}eja (${spec.el}) on yhteensä ${q.answer}.`];
  } else if (type === 'T1') {
    q.answer = M; q.unit = 'g/mol'; q.elements = elementsOf(f); q.speaker = 'professor';
    q.ask = `Etiketistä puuttuu moolimassa. Laske aineen ${F(f)} (${cmp(f).name}) moolimassa.`;
    const all = [1, 2, 3].map(d => molarMass(f, d));
    q.lo = Math.min(...all) - 0.06; q.hi = Math.max(...all) + 0.06;
    const counts = parseFormula(f);
    miss(q.elements.reduce((s, e) => s + atomMass(e, 2), 0), 'Laskitko jokaisen alkuaineen vain kerran? Alaindeksit kertovat atomien määrän.');
    miss(q.elements.reduce((s, e) => s + atomMass(e, 2), 0) * Math.max(...Object.values(counts)), 'Alaindeksi koskee vain sitä, mikä on juuri sen edessä, ei koko kaavaa.');
    if (/[(.]/.test(f)) miss(M2(f.replace(/\(([^)]*)\)\d+/g, '$1').replace(/\.\d*/g, '.')), 'Tarkista sulut ja kidevesi: luku koskee koko ryhmää.');
    q.hints = ['Mitä alkuaineita kaavassa on? Montako kutakin?', 'Moolimassa = atomimassojen summa. Muista alaindeksit.'];
    q.solution = [mLine(f)];
  } else if (type === 'T2') {
    const rx = REACTIONS[spec.rx - 1];
    q.kind = 'bal'; q.rx = rx; q.speaker = 'professor';
    q.ask = `Lappu kastui ja kertoimet hävisivät. Tasapainota yhtälö.${rx.note ? ' <small>' + rx.note + '</small>' : ''}`;
    q.answer = solutionCoefs(rx);
    q.hints = ['Laske kummankin puolen atomit taulukosta. Mikä alkuaine ei täsmää?',
      'Aloita alkuaineesta, joka esiintyy vain yhdessä aineessa kummallakin puolella. Jätä pelkkä alkuaine, kuten O<sub>2</sub>, viimeiseksi.',
      'Esimerkki: _ Na + _ Cl<sub>2</sub> → _ NaCl. Klooria on vasemmalla 2, joten NaCl saa kertoimen 2 ja sitten Na saa kertoimen 2: 2 Na + Cl<sub>2</sub> → 2 NaCl.'];
    const side = (list) => list.map(s => `${s.k > 1 ? s.k + ' ' : ''}${fhtml(s.f)}`).join(' + ');
    q.solution = [`${side(rx.left)} → ${side(rx.right)}`,
      ...Object.entries(checkBalance(rx, q.answer).left).map(([e, n]) => `${e}: ${n} vasemmalla, ${n} oikealla`)];
  } else if (type === 'T3') {
    const m = +sig(spec.n * M).replace(',', '.'), ms = sig(spec.n * M);
    q.answer = m / M; q.unit = 'mol'; q.visible.push(m);
    q.ask = `Purkissa on ${ms} g ainetta: ${nameOf(f)} ${F(f)}. Mikä on ainemäärä?${Mtxt()}`;
    miss(m * M, flip); miss(M / m, 'Jako meni ehkä väärin päin. Kumpi jaetaan kummalla?');
    q.hints = ['Mitä tiedät: massa. Mitä tarvitset lisäksi: moolimassa kaavasta.', 'n = m / M, eli ainemäärä = massa jaettuna moolimassalla.'];
    q.solution = [...solM(), `n = m / M = ${ms} g / ${fixed(M, 2)} g/mol`, `n ≈ ${sig(q.answer)} mol`];
    q.given = [['m', ms + ' g']];
  } else if (type === 'T4') {
    const n = spec.n, ns = sig(n);
    q.answer = n * M; q.unit = 'g'; q.visible.push(n);
    q.ask = `Punnitse ${ns} mol ainetta: ${nameOf(f)} ${F(f)}. Montako grammaa?${Mtxt()}`;
    miss(n / M, 'Jaoitko, vaikka piti kertoa?'); miss(M / n, 'Jaoitko, vaikka piti kertoa?');
    q.hints = ['Tiedät ainemäärän. Kuinka paljon yksi mooli tätä ainetta painaa?', 'm = n · M, eli massa = ainemäärä kertaa moolimassa.'];
    q.solution = [...solM(), `m = n · M = ${ns} mol · ${fixed(M, 2)} g/mol`, `m ≈ ${sig(q.answer)} g`];
    q.given = [['n', ns + ' mol']];
  } else if (type === 'T5a') {
    const V = spec.ml / 1000, n0 = spec.c * V;
    q.unit = 'mol/l';
    if (level === 1) {
      const ns = sig(n0), n = +ns.replace(',', '.');
      q.answer = n / V; q.visible.push(n, spec.ml);
      q.ask = `${ns} mol ainetta (${nameOf(f)}) liuotetaan niin, että liuosta on ${spec.ml} ml. Mikä on konsentraatio?`;
      miss(n / spec.ml, 'Muutitko millilitrat litroiksi?'); miss(n * V, flip);
      q.hints = ['Tarvitset ainemäärän ja liuoksen tilavuuden litroina.', 'c = n / V. 1000 ml = 1 l.'];
      q.solution = [`V = ${spec.ml} ml = ${litres(spec.ml)} l`, `c = n / V = ${ns} mol / ${litres(spec.ml)} l`, `c ≈ ${sig(q.answer)} mol/l`];
      q.given = [['n', ns + ' mol'], ['V', spec.ml + ' ml']];
    } else {
      const ms = sig(n0 * M), m = +ms.replace(',', '.');
      q.answer = m / M / V; q.visible.push(m, spec.ml); q.elements = elementsOf(f);
      q.ask = `${ms} g ainetta ${F(f)} (${nameOf(f)}) liuotetaan niin, että liuosta on ${spec.ml} ml. Mikä on konsentraatio?`;
      miss(m / M / spec.ml, 'Muutitko millilitrat litroiksi?'); miss(m / V, 'Konsentraatio tarvitsee ainemäärän, ei massaa.'); miss(m / M * V, flip);
      q.hints = ['Ensin ainemäärä massasta, sitten konsentraatio. Tilavuus litroina.', 'n = m / M ja c = n / V.'];
      q.solution = [...solM(), `n = m / M = ${ms} g / ${fixed(M, 2)} g/mol = ${sig(m / M)} mol`, `c = n / V = ${sig(m / M)} mol / ${litres(spec.ml)} l`, `c ≈ ${sig(q.answer)} mol/l`];
      q.given = [['m', ms + ' g'], ['V', spec.ml + ' ml']];
    }
  } else if (type === 'T5b') {
    const V = spec.ml / 1000, c = spec.c;
    q.answer = c * V * M; q.unit = 'g'; q.visible.push(spec.ml, c);
    q.ask = `Tarvitaan ${spec.ml} ml liuosta, ${sig(c)} mol/l. Montako grammaa punnitset ainetta ${F(f)} (${cmp(f).alias || nameOf(f)})?${Mtxt()}`;
    miss(c * V, 'Tämä on vasta ainemäärä. Kysyttiin grammoja.'); miss(c * spec.ml * M, 'Muutitko millilitrat litroiksi?');
    if (f.includes('.')) miss(c * V * M2(f.split('.')[0]), 'Muistitko kideveden? Sekin kuuluu punnittavaan aineeseen.');
    miss(c / V * M, 'Ainemäärä on konsentraatio kertaa tilavuus, ei osamäärä.');
    q.hints = ['Kuinka monta moolia liuokseen tarvitaan? Entä kuinka paljon ne painavat?', 'n = c · V ja m = n · M. Tilavuus litroina.'];
    q.solution = [...solM(), `n = c · V = ${sig(c)} mol/l · ${litres(spec.ml)} l = ${sig(c * V)} mol`, `m = n · M = ${sig(c * V)} mol · ${fixed(M, 2)} g/mol`, `m ≈ ${sig(q.answer)} g`];
    q.given = [['V', spec.ml + ' ml'], ['c', sig(c) + ' mol/l']];
  } else if (type === 'T6') {
    const counts = parseFormula(f), k = counts[spec.el], A = atomMass(spec.el, 2), atoms = Object.values(counts).reduce((a, b) => a + b, 0);
    q.answer = 100 * k * A / M; q.unit = '%'; q.elements = elementsOf(f); q.speaker = 'professor';
    const whose = { N: 'typpeä', K: 'kaliumia', P: 'fosforia', O: 'happea', H: 'vetyä', C: 'hiiltä', S: 'rikkiä', Cl: 'klooria', Ca: 'kalsiumia', Na: 'natriumia', Fe: 'rautaa', Cu: 'kuparia', Mg: 'magnesiumia', Al: 'alumiinia', Zn: 'sinkkiä' }[spec.el];
    q.ask = `Kuinka monta prosenttia aineen ${F(f)} (${cmp(f).name}) massasta on ${whose}?`;
    if (k > 1) miss(100 * A / M, 'Montako tämän alkuaineen atomia kaavassa on?');
    miss(100 * k / atoms, 'Massaprosentti lasketaan massoista, ei atomien lukumääristä.');
    q.hints = ['Tarvitset kaksi massaa: kysytyn alkuaineen osuuden ja koko moolimassan.', 'massaprosentti = (atomien määrä · atomimassa) / moolimassa · 100 %'];
    q.solution = [...solM(), `${spec.el}: ${k > 1 ? k + ' · ' : ''}${fixed(A, 2)} g/mol = ${fixed(k * A, 2)} g/mol`, `${fixed(k * A, 2)} / ${fixed(M, 2)} · 100 % ≈ ${trimmed(q.answer, 1)} %`];
  } else if (type === 'T7') {
    const rx = REACTIONS[spec.rx - 1];
    const a = rx.left.find(s => s.f === spec.from), b = rx.right.find(s => s.f === spec.to);
    const Ma = M2(a.f), Mb = M2(b.f), ms = sig(spec.n * a.k * Ma), m = +ms.replace(',', '.');
    q.answer = m / Ma * b.k / a.k * Mb; q.unit = 'g'; q.visible.push(m); q.rx = rx; q.f = b.f; q.speaker = 'professor';
    const side = list => list.map(s => `${s.k > 1 ? s.k + ' ' : ''}${F(s.f)}`).join(' + ');
    let extra = '';
    if (mGiven) { q.visible.push(Ma, Mb); extra = `<br><small>M(${fhtml(a.f)}) = ${fixed(Ma, 2)} g/mol, M(${fhtml(b.f)}) = ${fixed(Mb, 2)} g/mol</small>`; }
    else q.elements = [...new Set([...elementsOf(a.f), ...elementsOf(b.f)])];
    q.ask = `<span class="yhtalo">${side(rx.left)} → ${side(rx.right)}</span><br>${ms} g ainetta ${F(a.f)} reagoi täydellisesti. Montako grammaa ainetta ${F(b.f)} syntyy?${extra}`;
    miss(m / Ma * Mb, 'Katso reaktioyhtälön kertoimet. Moolit eivät aina vaihdu yksi yhteen.');
    miss(m * b.k / a.k, 'Grammoja ei voi verrata suoraan. Kulje moolien kautta.');
    q.hints = ['Mistä aineesta tiedät massan, ja mitä kysytään? Mitkä ovat niiden kertoimet?', 'Massa → moolit (n = m / M) → kertoimien suhde → massa (m = n · M).'];
    q.solution = [mLine(a.f), mLine(b.f), `n(${fhtml(a.f)}) = ${ms} g / ${fixed(Ma, 2)} g/mol = ${sig(m / Ma)} mol`,
      `n(${fhtml(b.f)}) = ${b.k} / ${a.k} · ${sig(m / Ma)} mol = ${sig(m / Ma * b.k / a.k)} mol`, `m = ${sig(m / Ma * b.k / a.k)} mol · ${fixed(Mb, 2)} g/mol ≈ ${sig(q.answer)} g`];
    q.given = [['m', ms + ' g']];
  }

  if (type !== 'T2') {
    if (q.lo === undefined && q.kind === 'num') {
      const t = type === 'T6' ? 0.3 : Math.abs(q.answer) * 0.02;
      q.lo = q.answer - t; q.hi = q.answer + t;
    }
    q.hints[2] = parallel(q);
    if (level === 3 && q.unit) q.units = { g: ['mol', 'g', 'g/mol'], mol: ['g', 'mol', 'mol/l'], 'mol/l': ['mol', 'g/mol', 'mol/l'], 'g/mol': ['g/mol', 'g', 'mol'], '%': ['g', '%', 'g/mol'] }[q.unit];
  }
  return q;
}

export function isSound(q) {
  if (q.kind === 'bal') return true;
  if (q.kind === 'int') return !q.mistakes.some(m => m.value === q.answer);
  if (!(q.answer > 0.0005) || q.answer > 2000) return false;
  if (q.type === 'T6' && q.answer > 95) return false;
  if (q.type === 'T5a' && q.answer > 3) return false;
  q.mistakes = q.mistakes.filter(m => q.type !== 'T1' || m.value < q.lo || m.value > q.hi);
  if (q.type !== 'T1' && q.mistakes.some(m => m.value >= q.lo && m.value <= q.hi)) return false;
  return !q.visible.some(v => v >= q.lo && v <= q.hi);
}

const keyOf = s => [s.type, s.f, s.rx, s.el].join('|');
export function generate(type, level, r = Math.random, used = [], only) {
  let spec;
  for (let i = 0; i < 400; i++) {
    spec = randomSpec(type, level, r, only);
    if (used.includes(keyOf(spec)) && i < 200) continue;
    if (isSound(build(spec))) break;
  }
  used.push(keyOf(spec));
  return spec;
}

export function grade(q, value, unit) {
  if (q.kind === 'bal') {
    const r = checkBalance(q.rx, value);
    if (r.balanced && r.minimal) return { result: 'correct' };
    if (r.balanced) return { result: 'reduce', msg: 'Atomit täsmäävät. Voisiko kaikki kertoimet jakaa samalla luvulla?' };
    return { result: 'wrong', msg: `Ei vielä. Tarkista atomit: ${r.off.map(e => ATOMS[e].name).join(', ')}.` };
  }
  if (q.kind === 'int') {
    if (value === q.answer) return { result: 'correct' };
    const m = q.mistakes.find(x => x.value === value);
    return { result: m ? 'mistake' : 'wrong', msg: m?.msg || 'Ei vielä. Laske atomit uudelleen yksi ryhmä kerrallaan.' };
  }
  const within = value >= q.lo - 1e-9 && value <= q.hi + 1e-9;
  if (q.units && unit !== q.unit) return { result: 'unit', msg: unit ? 'Tarkista yksikkö. Mitä kysymyksessä pyydettiin?' : 'Valitse vielä yksikkö.' };
  if (within) return { result: 'correct' };
  const m = q.mistakes.find(x => Math.abs(value - x.value) <= Math.abs(x.value) * 0.015);
  if (m) return { result: 'mistake', msg: m.msg };
  const t = (q.hi - q.lo) / 2, mid = (q.hi + q.lo) / 2;
  if (Math.abs(value - mid) <= 3 * t) return { result: 'near', msg: 'Lähellä. Tarkista pyöristys ja atomimassat.' };
  return { result: 'wrong', msg: 'Ei vielä. Katsotaan, mitä kysyttiin ja mitä tiedettiin.' };
}
