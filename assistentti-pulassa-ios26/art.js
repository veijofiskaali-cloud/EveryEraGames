// Kaikki grafiikka on käsin kirjoitettua SVG:tä. Tunnusmerkki: väritäyttö on 1–2 px sivussa ääriviivasta.
import { parseFormula } from './chemistry.js';

export const INK = '#1C2830', PAPER = '#F2ECDC', BLUE = '#24476B', GREEN = '#2E6650',
  OCHRE = '#D9A441', RED = '#B23A2E', GLASS = '#BCD3D2', WHITE = '#FBF8EE', SKIN = '#E9C7A2', SKIN2 = '#DDB08A';

const svg = (w, h, body, cls = '', label = '') =>
  `<svg class="art ${cls}" viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"'}>${body}</svg>`;
const line = (d, sw = 2.5, stroke = INK) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flat = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
/* täyttö sivussa + ääriviiva */
const shape = (d, fill, sw = 2.5, dx = 1.6, dy = 1.4) => flat(d, fill, `transform="translate(${dx} ${dy})"`) + line(d, sw);
const circ = (x, y, r) => `M${x - r} ${y}c0 ${-r * .55} ${r * .45} ${-r} ${r} ${-r * .98}c${r * .57} ${-r * .02} ${r * 1.02} ${r * .42} ${r} ${r}c${-r * .02} ${r * .56} ${-r * .46} ${r * 1.01} ${-r * 1.02} ${r * .98}c${-r * .55} 0 ${-r * .98} ${-r * .44} ${-r * .98} ${-r}z`;
const text = (x, y, s, size = 12, fill = INK, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${s}</text>`;

export const defs = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<pattern id="viiva" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="${INK}" stroke-width="1.3"/></pattern></defs></svg>`;
const hatch = (d, o = .45) => flat(d, 'url(#viiva)', `opacity="${o}"`);

/* kaava SVG-tekstinä alaindekseineen */
export function sf(f, size = 14) {
  const sub = Math.round(size * .72);
  return f.split('.').map(part => {
    const lead = part.match(/^\d+/)?.[0] || '';
    return lead + part.slice(lead.length).replace(/([A-Za-z\)])(\d+)/g, `$1<tspan dy="${size * .22}" font-size="${sub}">$2</tspan><tspan dy="${-size * .22}">&#8203;</tspan>`);
  }).join('·');
}

/* ---------- kuvakkeet ---------- */
const ICONS = {
  back: 'M15 4.5C12 7 9.5 9.5 6.5 12c3 2.600 5.5 5 8.500 7.500',
  note: 'M9 17.500V5.500l10-2v11.500 M9 8.800l10-2 M9 17.500c0 1.500-1.5 2.700-3.200 2.700S3 19.300 3 18s1.500-2.500 3.200-2.500S9 16.200 9 17.500z M19 15c0 1.500-1.500 2.700-3.200 2.700S13 16.800 13 15.500s1.500-2.500 3.200-2.500S19 13.700 19 15z',
  noteOff: 'M9 17.500V5.500l10-2v11.500 M9 17.500c0 1.500-1.5 2.700-3.200 2.700S3 19.300 3 18s1.500-2.500 3.200-2.500S9 16.200 9 17.500z M19 15c0 1.500-1.500 2.700-3.200 2.700S13 16.800 13 15.500s1.500-2.500 3.200-2.500S19 13.700 19 15z M2.500 3l19 18',
  help: 'M8.500 8.500c.2-2.4 1.800-3.8 3.800-3.700 2.100.1 3.500 1.4 3.400 3.300-.1 2.700-3.700 2.800-3.600 5.900 M12.100 18.600v.3',
  gear: 'M12 8.700a3.300 3.300 0 1 0 .1 0z M10.500 3h3l.4 2.600 1.700.8 2.200-1.500 2.100 2.200-1.500 2.100.7 1.700 2.600.5v3l-2.600.5-.7 1.700 1.500 2.100-2.100 2.200-2.200-1.500-1.700.8-.4 2.600h-3l-.5-2.600-1.700-.8-2.1 1.500-2.100-2.200 1.400-2.100-.7-1.700-2.600-.5v-3l2.600-.5.7-1.7L4.100 7.100l2.100-2.200 2.1 1.5 1.700-.8z',
  map: 'M3 20.500V4.500 M21 20.500V4.500 M3 10.500h18 M3 18.500h18 M6 10.500v-4h3v4 M12 10.500V5.500h4v5 M7 18.500v-3.500h4v3.500 M14.500 18.500l1-4.500h2l1 4.500',
  bench: 'M9 3h6 M10 3v5.500L4.500 18.500c-.6 1.200 0 2.500 1.500 2.500h12c1.500 0 2.100-1.300 1.500-2.500L14 8.500V3 M7 15h10',
  pencil: 'M4 20l1.2-4.800L15.800 4.600c1-1 2.6-1 3.6 0s1 2.6 0 3.6L8.800 18.800z M13.800 6.600l3.6 3.6 M5.200 15.200l3.6 3.6',
  book: 'M5 3.500h13.500v17H5z M8.500 3.500v17 M11.500 8h4.500 M11.500 11.500h4.500',
  back2: 'M8 5.500h12.500v13H8L2.500 12z M11.500 9l6 6 M17.500 9l-6 6',
  star: 'M12 2.800l2.7 5.900 6.400.7-4.8 4.300 1.3 6.3L12 16.800 6.400 20l1.3-6.300-4.800-4.3 6.400-.7z',
  lock: 'M6 10.500h12v10H6z M8.500 10.500V7.500c0-2 1.5-3.800 3.5-3.800s3.500 1.8 3.5 3.8v3 M12 14v3',
  reset: 'M5.500 8.500c1.3-2.800 3.900-4.300 7-4.200 4.200.2 7.2 3.5 7 7.700-.2 4.100-3.5 7.400-7.700 7.300-3.200-.1-5.9-2-6.900-4.900 M4.500 3.800l.7 5 5-.8',
  undo: 'M9 5L4 10l5 5 M4.500 10h10c3.3 0 5.500 2.2 5.500 5s-2.2 5-5.500 5h-3',
  check: 'M4 13l5 5.500L20.500 5.500',
  close: 'M5.500 5.500l13 13 M18.500 5.500l-13 13',
  table: 'M3 4h5v5H3z M16 4h5v5h-5z M3 10h5v5H3z M9.500 10h5v5h-5z M16 10h5v5h-5z M3 16h5v5H3z M9.500 16h5v5h-5z M16 16h5v5h-5z',
  play: 'M7 4.500l12 7.500-12 7.500z'
};
export const icon = (n, cls = '') => svg(24, 24, line(ICONS[n], 2.2, 'currentColor'), 'icon ' + cls);
export const starIcon = on => svg(24, 24, (on ? flat(ICONS.star, OCHRE, 'transform="translate(1 1)"') : '') + line(ICONS.star, 1.8, 'currentColor'), 'icon star');

/* ---------- hahmot: katse suoraan tai alaviistoon, ei koskaan ylös oikealle ---------- */
export function professor(mood = 'neutral') {
  const coat = 'M12 140c2-25 14-37 32-42l16 8 16-8c19 5 30 18 32 42z';
  const head = 'M32 56c1-22 13-34 29-34 17 1 27 14 27 35 0 24-12 45-28 45-15 0-29-20-28-46z';
  const hairL = 'M33 66c-9 3-13 0-16-5l8-1c-8-3-12-9-12-15l9 4c-4-8-3-15 1-20l5 9c0-9 5-15 12-17l-1 9c4-7 9-9 15-8-10 6-18 19-21 44z';
  const hairR = 'M87 66c9 3 14 0 17-6l-8-1c8-3 13-9 12-16l-9 4c4-8 2-15-2-20l-4 9c-1-9-7-15-14-16l2 9c-5-7-10-9-16-7 11 5 20 19 22 44z';
  let s = shape(coat, WHITE) + line('M44 98l8 24 8-16 8 16 8-24') + line('M60 126v14', 1.5) + line('M24 130l12-1', 1.5);
  s += shape(hairL, WHITE) + shape(hairR, WHITE) + shape(head, SKIN);
  s += hatch('M80 66c3 12-3 27-15 34 6-9 9-19 9-32z', .28);
  s += shape('M52 106l-9-6v13zM68 106l9-6v13zM52 103h16v7H52z', RED, 2);
  s += line('M46 36c8-3 18-3 27 0', 1.5) + line('M50 42c6-2 13-2 19 0', 1.5);
  const brow = { neutral: ['M38 50c5-4 11-4 16-1', 'M66 49c5-3 11-3 16 1'], pleased: ['M38 49c5-6 11-6 16-2', 'M66 47c5-4 11-4 16 2'], puzzled: ['M38 45c5-5 11-5 16 0', 'M66 52c5 0 11 0 16 3'] }[mood];
  s += line(brow[0], 5) + line(brow[0], 2, WHITE) + line(brow[1], 5) + line(brow[1], 2, WHITE);
  s += shape(circ(46, 62, 11), GLASS, 2.5) + shape(circ(74, 62, 11), GLASS, 2.5) + line('M57 61c2-2 4-2 6 0 M35 60l-4-3 M85 60l4-3');
  s += mood === 'pleased' ? line('M41 64c3-5 7-5 10 0 M69 64c3-5 7-5 10 0') : `<circle cx="47" cy="64" r="2.6" fill="${INK}"/><circle cx="73" cy="64" r="2.6" fill="${INK}"/>`;
  s += shape('M60 66c-2 6-7 13-3 15 2 2 6 1 8-1', SKIN2, 2);
  s += shape('M60 83c-6-4-13-2-17 3-3 4-7 4-9 1 1 8 10 11 18 8 4-1 6-4 8-4s4 3 8 4c8 3 17 0 18-8-2 3-6 3-9-1-4-5-11-7-17-3z', WHITE, 2);
  s += mood === 'puzzled' ? shape(circ(60, 97, 3), RED, 2) : mood === 'pleased' ? shape('M52 95c4 7 12 7 16 0z', RED, 2) : line('M54 97c4 1 8 1 12 0', 2);
  return svg(120, 140, s, 'hahmo professori', 'Professori');
}
export function aino(mood = 'neutral') {
  const body = 'M14 140c2-24 13-36 31-41h30c18 5 29 17 31 41z';
  const face = 'M34 58c0-22 11-32 26-32s27 10 27 32c0 23-13 40-27 40s-26-17-26-40z';
  let s = shape(body, WHITE) + shape('M40 112h40l4 28H36z', GREEN) + line('M40 112l-4-10 M80 112l4-10') + line('M50 124h20v9', 1.5);
  s += shape(circ(60, 18, 13), INK, 2.5) + line('M52 15c4-5 10-6 15-2', 1.5, GLASS);
  s += shape('M28 76c-6-30 4-57 32-57s39 25 32 58c-4 7-9 9-12 6 6-14 6-30 2-38-14 2-28-4-34-12-3 8-8 12-10 14-2 10 0 24 5 35-6 3-12 0-15-6z', INK);
  s += shape(face, SKIN);
  s += shape('M33 56c3-22 14-31 29-31s24 10 26 30c-13 1-27-5-34-15-4 8-11 14-21 16z', INK, 2.5) + line('M44 40c6-8 14-11 22-9', 1.5, GLASS);
  s += hatch('M81 62c2 12-4 25-14 31 5-9 8-17 8-28z', .25);
  const brow = { neutral: ['M41 57c4-2 9-2 13 0', 'M67 57c4-2 9-2 13 0'], pleased: ['M41 55c4-4 9-4 13-1', 'M67 54c4-3 9-3 13 1'], puzzled: ['M41 53c4-3 9-3 13 1', 'M67 59c4 0 9 0 13 1'] }[mood];
  s += line(brow[0]) + line(brow[1]);
  s += mood === 'pleased' ? line('M43 66c3-4 6-4 9 0 M69 66c3-4 6-4 9 0') : `<circle cx="48" cy="66" r="2.8" fill="${INK}"/><circle cx="73" cy="66" r="2.8" fill="${INK}"/>` + line('M43 63h9 M69 63h9', 1.5);
  s += line('M61 66c-1 5-3 9-4 11 2 1 3 1 5 0', 2);
  s += mood === 'pleased' ? shape('M50 83c5 8 15 8 20 0z', RED, 2) : mood === 'puzzled' ? line('M54 86c4-3 8 1 12-2') : line('M52 84c5 3 11 3 16 0');
  s += line('M39 76c2 1 4 1 6 0 M76 76c2 1 4 1 6 0', 1.5, RED);
  s += `<g transform="rotate(-24 92 52)">${shape('M87 30h8v34l-4 8-4-8z', OCHRE, 2)}${line('M87 38h8', 1.5)}</g>`;
  s += line('M45 99l15 11 15-11', 2.5);
  return svg(120, 140, s, 'hahmo aino', 'Laborantti Aino');
}

/* ---------- lasit ja välineet ---------- */
function grains(kind, mass, cx, floor, width) {
  if (mass <= 0.001) return '';
  const n = Math.min(34, Math.ceil(mass * 3));
  let s = '';
  for (let i = 0; i < n; i++) {
    const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2);
    const x = cx + (((i * 37) % 17) / 17 - .5) * width * (1 - Math.min(.6, row * .11));
    const y = floor - 3 - row * 3.1 - ((i * 13) % 5) * .5;
    if (kind === 'sand') s += `<circle cx="${x}" cy="${y}" r="2.6" fill="${OCHRE}" stroke="${INK}" stroke-width="1"/>`;
    else if (kind === 'salt') s += `<path d="M${x - 2.5} ${y - 2.5}h5v5h-5z" fill="${WHITE}" stroke="${INK}" stroke-width="1"/>`;
    else if (kind === 'sugar') s += `<path d="M${x - 3} ${y}l3-3 3 3-3 3z" fill="${PAPER}" stroke="${INK}" stroke-width="1.1"/>`;
    else if (kind === 'iron') s += `<path d="M${x - 3} ${y + 1}l2-4 4 1 1 4z" fill="${INK}"/>`;
    else if (kind === 'chalk') s += `<path d="M${x - 3.5} ${y}c0-3 3-4 5-2s2 4-1 4-4 0-4-2z" fill="${WHITE}" stroke="${INK}" stroke-width="1.2"/>`;
    else s += `<path d="M${x - 3} ${y}l2-4 4 1 1 4-4 2z" fill="${BLUE}" stroke="${INK}" stroke-width="1"/>`;
  }
  return s;
}
const SOLID = ['sand', 'iron', 'chalk', 'salt', 'sugar', 'vitriol'];
const solids = (v, cx, floor, w) => SOLID.map(k => grains(k, v.solid[k], cx, floor - (k === 'sand' || k === 'iron' ? 0 : v.solid.sand > 0 ? 7 : 0), w)).join('');
const liquidFill = v => v.dissolved.vitriol > 0 ? '#7FA4C6' : GLASS;

export function beaker(v, label) {
  const level = v.water > 0 ? Math.min(74, 14 + v.water * .7) : 0;
  let s = '';
  if (level) s += flat(`M22 ${108 - level}q14-4 28 0t28 0V103q0 7-8 7H30q-8 0-8-7z`, liquidFill(v)) + line(`M22 ${108 - level}q14-4 28 0t28 0`, 1.5);
  s += solids(v, 50, 108, 48);
  s += line('M14 14c5 1 6 4 6 9v80c0 6 4 9 10 9h40c6 0 10-3 10-9V14 M14 14h72');
  s += [36, 56, 76].map(y => line(`M68 ${y}h11`, 1.5)).join('') + line('M27 26v52', 2, WHITE);
  return svg(100, 120, s, 'astia', label);
}
export function filterSet(filter, collect, label) {
  let s = line('M20 14l26 38v14 M80 14L54 52v14 M20 14h60');
  s += flat('M28 17l20 31h4l20-31q-22 6-44 0z', WHITE) + line('M28 17l20 31h4l20-31', 1.5);
  s += `<g transform="translate(0 0)">${solids(filter, 50, 42, 20)}</g>`;
  const level = collect.water > 0 ? Math.min(34, 8 + collect.water * .35) : 0;
  if (level) s += flat(`M${27 - (34 - level) * .12} ${108 - level}h${46 + (34 - level) * .24}L78 106q2 5-4 5H26q-6 0-4-5z`, liquidFill(collect));
  s += solids(collect, 50, 110, 36);
  s += line('M40 70v10L20 108q-2 5 4 5h52q6 0 4-5L60 80V70 M37 70h26');
  return svg(100, 120, s, 'astia', label);
}
export function magnetView(v, label) {
  let s = shape('M24 18h20v46c0 10 12 10 12 0V18h20v46c0 36-52 36-52 0z', RED) + shape('M24 18h20v18H24zM56 18h20v18H56z', GLASS);
  if (v.solid.iron > 0) s += [[28, 12], [36, 9], [33, 15], [64, 11], [70, 14], [60, 14], [40, 14], [72, 8], [26, 6], [66, 5]].slice(0, Math.min(10, Math.ceil(v.solid.iron * 2))).map(([x, y]) => `<path d="M${x - 4} ${y + 3}l3-6 5 2v5z" fill="${INK}"/>`).join('');
  return svg(100, 120, s, 'astia', label);
}
export function volumetric(label = '', liquid = true) {
  let s = '';
  if (liquid) s += flat('M44 46h14v12c16 6 26 18 26 32 0 14-8 22-12 24H30c-6-4-12-12-12-24 0-14 10-26 26-32z', GLASS, 'transform="translate(1 1)"');
  s += line('M42 10v48C24 64 16 76 16 90c0 12 6 20 12 24h44c6-4 12-12 12-24 0-14-8-26-26-32V10 M38 10h24') + line('M42 46h16', 2, RED) + line('M24 84c2-7 6-12 12-15', 2, WHITE);
  if (label) s += shape('M26 82h48v19H26z', OCHRE, 2) + text(50, 96, label, 13, INK, 'class="lab"');
  return svg(100, 120, s, 'astia', label ? 'Mittapullo, ' + label : 'Mittapullo');
}
export function jar(f, name = '', sub = 'M = ?', contents = WHITE, plain = false) {
  let s = shape('M20 30c0-6 8-8 12-10h36c4 2 12 4 12 10v78c0 5-4 8-9 8H29c-5 0-9-3-9-8z', GLASS);
  if (contents) s += flat('M24 82q13-6 26 0t26-1v27q0 4-4 4H28q-4 0-4-4z', contents) + line('M24 82q13-6 26 0t26-1', 1.5);
  s += shape('M30 6h40v14H30z', BLUE) + line('M36 9v8 M44 9v8 M52 9v8 M60 9v8', 1.2, GLASS);
  const size = f.length > 9 ? 9.5 : f.length > 6 ? 12 : 16;
  s += shape('M19 46l5-5h52l5 5v34l-5 5H24l-5-5z', PAPER, 2);
  if (!plain) s += text(50, sub ? 63 : 69, sf(f, size), size, INK, 'class="kirjain"') + (sub ? text(50, 77, sub, 9.5, INK) : '');
  else s += line('M30 58h40 M34 68h32', 1.5);
  s += line('M27 30v8 M27 92v14', 2.5, WHITE);
  return svg(100, 120, s, 'purkki', 'Purkki' + (name ? ', ' + name : ''));
}
export function blankJar(letter, big = false) {
  return svg(100, 120, shape('M20 30c0-6 8-8 12-10h36c4 2 12 4 12 10v78c0 5-4 8-9 8H29c-5 0-9-3-9-8z', PAPER) + hatch('M66 24h8c4 2 6 3 6 6v78c0 5-4 8-9 8h-5z', .3)
    + shape('M30 6h40v14H30z', GLASS) + line('M28 52h44v32H28z', 1.5) + text(50, 76, letter, 24, INK, 'class="kirjain"'), 'purkki tyhja');
}
export function reagentIcon(m) {
  if (m === 'water') return svg(40, 44, shape('M10 17c0-4 4-6 7-7h6c3 1 7 3 7 7v20q0 4-4 4H14q-4 0-4-4z', GLASS, 2) + shape('M16 4h8v6h-8z', BLUE, 2) + line('M24 6l11 3', 3) + line('M14 27q6-3 12 0', 1.5));
  const v = { water: 0, solid: { sand: 0, iron: 0, chalk: 0, salt: 0, sugar: 0, vitriol: 0 }, dissolved: {} };
  v.solid[m] = 4;
  return svg(40, 44, shape('M7 12q0-3 4-4h18q4 1 4 4v26q0 4-4 4H11q-4 0-4-4z', WHITE, 2) + grains(m, 4.5, 20, 41, 20) + shape('M10 2h20v7H10z', m === 'vitriol' ? BLUE : m === 'iron' ? INK : OCHRE, 2));
}
export function shelfJar(label, done) {
  return svg(40, 48, shape('M5 14c0-4 4-5 7-6h16c3 1 7 2 7 6v28q0 4-4 4H9q-4 0-4-4z', done ? OCHRE : PAPER, 2) + shape('M11 2h18v7H11z', done ? BLUE : GLASS, 2) + text(20, 36, label, 22, INK, 'class="kirjain"'), 'purkki');
}
export function balance(tilt = 0, leftLabel = '', right = 'punnukset') {
  const a = tilt * Math.PI / 180, x1 = 100 - 62 * Math.cos(a), y1 = 30 - 62 * Math.sin(a), x2 = 100 + 62 * Math.cos(a), y2 = 30 + 62 * Math.sin(a);
  const pan = (x, y, load) => line(`M${x} ${y}l-22 40 M${x} ${y}l22 40`, 1.5) + shape(`M${x - 28} ${y + 40}h56q-6 12-28 12t-28-12z`, OCHRE, 2) + load(x, y + 40);
  const pile = (x, y) => shape(`M${x - 17} ${y}q6-17 17-18q12 1 17 18z`, WHITE, 2) + (leftLabel ? text(x, y - 3, leftLabel, 10) : '');
  const weights = (x, y) => shape(`M${x - 17} ${y}v-13h14v13z`, INK, 1.5) + shape(`M${x + 1} ${y}v-20h15v20z`, INK, 1.5) + line(`M${x - 10} ${y - 13}v-4 M${x + 8.500} ${y - 20}v-4`, 3);
  let s = shape('M70 118h60l-8-10H78z', BLUE) + shape('M96 108V34h8v74z', BLUE, 2);
  s += line(`M${x1} ${y1}L${x2} ${y2}`, 4) + shape(circ(100, 30, 6), OCHRE, 2) + line('M100 24v-12', 2);
  s += pan(x1, y1, right === 'atomit' ? () => '' : pile) + pan(x2, y2, right === 'atomit' ? () => '' : weights);
  return svg(200, 122, s, 'vaaka', 'Kaksivartinen vaaka');
}
export function sack(f) {
  let s = shape('M22 24c10 5 46 5 56 0l-4 10c10 22 14 56 6 78-14 8-46 8-60 0-8-22-4-56 6-78z', PAPER) + hatch('M70 40c8 22 10 50 6 70l-10 4c6-22 8-52 4-74z', .3);
  s += shape('M26 14c8 4 40 4 48 0l4 10c-10 7-46 7-56 0z', PAPER) + line('M28 30c12 5 32 5 44 0', 3, RED);
  s += shape('M21 52h58v38H21z', GREEN, 2) + text(50, 68, 'LANNOITE', 9, PAPER, 'class="lab"') + text(50, 83, sf(f, 10), f.length > 8 ? 8.5 : 12, PAPER, 'class="kirjain"');
  return svg(100, 120, s, 'purkki', 'Lannoitesäkki');
}
export function burnerSet() {
  let s = line('M22 112l12-52 M78 112L66 60 M26 60h48', 3);
  s += shape('M30 48h40q-4 12-20 12T30 48z', GLASS);
  s += line('M40 40c-4-6 4-8 0-15 M52 40c-4-6 4-8 0-15 M62 40c-4-6 4-8 0-15', 1.5);
  s += shape('M34 96c0-8 7-12 16-12s16 4 16 12v10c0 5-7 7-16 7s-16-2-16-7z', GLASS) + shape('M45 78h10v6H45z', INK, 2);
  s += shape('M50 62c7 8 7 13 0 16-7-3-7-8 0-16z', RED, 2) + flat('M50 68c3 4 3 6 0 8-3-2-3-4 0-8z', OCHRE);
  return svg(100, 120, s, 'astia', 'Spriilamppu ja haihdutusmalja');
}
export function glasses() {
  return svg(100, 120, line('M12 40l32 40v32 M88 40L56 80v32 M36 112h28') + `<g transform="rotate(-8 50 40)">${shape(circ(34, 40, 13), GLASS, 3)}${shape(circ(66, 40, 13), GLASS, 3)}${line('M47 38q3-5 6 0 M21 37l-8-12 M79 37l8-12', 3)}</g>` + line('M12 40h9 M79 40h9'), 'lasit');
}
export function stamp(word = 'HYVÄKSYTTY') {
  return svg(150, 56, `<g transform="rotate(-7 75 28)">${line('M10 10l130-2 2 38-132 2z', 3, RED)}${line('M15 15l120-2 1 28-122 2z', 1.2, RED)}${text(75, 35, word, word.length > 9 ? 16 : 20, RED, 'class="lab" font-weight="bold"')}</g>`, 'leima', word.toLowerCase());
}

/* ---------- molekyylimallit ---------- */
const COLORS = { H: WHITE, C: INK, O: RED, N: BLUE, Cl: GREEN, S: OCHRE };
const radius = e => e === 'H' ? 9.5 : ['C', 'N', 'O', 'F'].includes(e) ? 13.5 : 16;
// Atomit "alkuaine x y", sidokset "a-b" (yksinkertainen), "a=b" (kaksois), "a#b" (kolmois). Sidospituus = 1.
export const MOLECULES = {
  H2O: ['O 0 0,H -.8 .6,H .8 .6', '0-1 0-2'],
  CO2: ['O -1.15 0,C 0 0,O 1.15 0', '0=1 1=2'],
  NH3: ['N 0 0,H -.95 .4,H .95 .4,H 0 1', '0-1 0-2 0-3'],
  CH4: ['C 0 0,H -1 0,H 1 0,H 0 -1,H 0 1', '0-1 0-2 0-3 0-4'],
  HCl: ['H -.55 0,Cl .55 0', '0-1'],
  CO: ['C -.6 0,O .6 0', '0#1'],
  SO2: ['S 0 0,O -1 .6,O 1 .6', '0=1 0=2'],
  H2O2: ['O -.55 0,O .55 0,H -1.05 -.75,H 1.05 .75', '0-1 0-2 1-3'],
  C2H4: ['C -.55 0,C .55 0,H -1.15 -.8,H -1.15 .8,H 1.15 -.8,H 1.15 .8', '0=1 0-2 0-3 1-4 1-5'],
  C2H6: ['C -.55 0,C .55 0,H -1.55 0,H -.55 -1,H -.55 1,H 1.55 0,H .55 -1,H .55 1', '0-1 0-2 0-3 0-4 1-5 1-6 1-7'],
  C3H8: ['C -1.1 0,C 0 0,C 1.1 0,H -2.05 0,H -1.1 -1,H -1.1 1,H 0 -1,H 0 1,H 1.1 -1,H 1.1 1,H 2.05 0', '0-1 1-2 0-3 0-4 0-5 1-6 1-7 2-8 2-9 2-10'],
  HNO3: ['N 0 0,O -.9 -.65,O -.9 .65,O 1.1 0,H 1.75 .65', '0=1 0-2 0-3 3-4'],
  H2SO4: ['S 0 0,O 0 -1.1,O 0 1.1,O -1.1 0,O 1.1 0,H -1.75 -.6,H 1.75 .6', '0=1 0=2 0-3 0-4 3-5 4-6'],
  H3PO4: ['P 0 0,O 0 -1.15,O -1.15 0,O 1.15 0,O 0 1.15,H -1.8 -.6,H 1.8 -.6,H .75 1.65', '0=1 0-2 0-3 0-4 2-5 3-6 4-7'],
  C2H5OH: ['C -1.05 0,C .05 0,O 1.15 0,H 1.75 -.65,H -2 0,H -1.05 -1,H -1.05 1,H .05 -1,H .05 1', '0-1 1-2 2-3 0-4 0-5 0-6 1-7 1-8'],
  CH3COOH: ['C -.7 0,C .45 0,O 1.05 -.95,O 1.15 .8,H 2 .8,H -1.7 0,H -.7 -1,H -.7 1', '0-1 1=2 1-3 3-4 0-5 0-6 0-7'],
  C6H12O6: ['O .7 -.95,C 1.8 0,C 1 1.05,C -.4 1.05,C -1.4 0,C -.5 -.95,C -1.1 -2,O 2.85 -.45,H 3.5 .15,H 2.3 .8,O 1.55 2.05,H 2.35 2.2,H 1 .15,O -.8 2.1,H -1.6 2.4,H -.4 .15,O -2.55 .45,H -3.2 -.15,H -1.55 1,H -.4 -.15,H -.3 -2.45,H -1.8 -1.45,O -1.9 -2.85,H -2.75 -2.55',
    '0-1 1-2 2-3 3-4 4-5 5-0 5-6 1-7 7-8 1-9 2-10 10-11 2-12 3-13 13-14 3-15 4-16 16-17 4-18 5-19 6-20 6-21 6-22 22-23'],
  C6H8O7: ['C -2.4 0,C -1.2 0,C 0 0,C 1.2 0,C 2.4 0,C 0 -1.25,O -2.95 -.95,O -3.25 .7,H -4 .3,H -1.2 -.95,H -1.2 .95,O 0 1.15,H .65 1.75,O -.95 -1.85,O .95 -1.85,H 1.75 -1.45,H 1.2 -.95,H 1.2 .95,O 2.95 -.95,O 3.25 .7,H 4 .3',
    '0-1 1-2 2-3 3-4 2-5 0=6 0-7 7-8 1-9 1-10 2-11 11-12 5=13 5-14 14-15 3-16 3-17 4=18 4-19 19-20'],
  C9H8O4: ['C 0 -1.05,C .92 -.52,C .92 .52,C 0 1.05,C -.92 .52,C -.92 -.52,C 1.9 -1.1,O 1.9 -2.2,O 2.85 -.55,H 3.55 -1,O 1.9 1.05,C 1.9 2.2,O .95 2.75,C 2.9 2.75,H 3.65 2.15,H 3.55 3.4,H 2.5 3.55,H 0 -2.05,H 0 2.05,H -1.8 1.05,H -1.8 -1.05',
    '0=1 1-2 2=3 3-4 4=5 5-0 1-6 6=7 6-8 8-9 2-10 10-11 11=12 11-13 13-14 13-15 13-16 0-17 3-18 4-19 5-20']
};
function molecule(f) {
  const [a, b] = MOLECULES[f], S = 32;
  const atoms = a.split(',').map(t => { const [e, x, y] = t.split(' '); return { e, x: x * S, y: y * S }; });
  const xs = atoms.map(p => p.x), ys = atoms.map(p => p.y);
  const x0 = Math.min(...xs) - 20, y0 = Math.min(...ys) - 20, w = Math.max(...xs) + 20 - x0, h = Math.max(...ys) + 20 - y0;
  let s = '';
  for (const bond of b.split(' ')) {
    const [, i, t, j] = bond.match(/(\d+)([-=#])(\d+)/);
    const p = atoms[i], q = atoms[j], len = Math.hypot(q.x - p.x, q.y - p.y), nx = -(q.y - p.y) / len, ny = (q.x - p.x) / len;
    const d = o => `M${p.x + nx * o} ${p.y + ny * o}L${q.x + nx * o} ${q.y + ny * o}`;
    const bar = o => line(d(o), t === '-' ? 7.5 : 5.5) + line(d(o), t === '-' ? 3.5 : 2, PAPER);
    s += t === '-' ? bar(0) : t === '=' ? bar(4) + bar(-4) : bar(6) + bar(0) + bar(-6);
  }
  for (const p of atoms) s += atom(p.x, p.y, p.e);
  const W = Math.max(w, 150), H = Math.max(h, 76);
  return `<svg class="art malli" viewBox="${x0 - (W - w) / 2} ${y0 - (H - h) / 2} ${W} ${H}" role="img" aria-label="Rakennemalli">${s}</svg>`;
}
export function atom(x, y, e, r = radius(e)) {
  const dark = ['C', 'O', 'N', 'Cl'].includes(e);
  return shape(circ(x, y, r), COLORS[e] || GLASS, 2.2, 1.2, 1.1)
    + hatch(`M${x + r * .75} ${y - r * .3}C${x + r} ${y + r * .5} ${x + r * .3} ${y + r} ${x - r * .35} ${y + r * .8}C${x + r * .35} ${y + r * .7} ${x + r * .72} ${y + r * .3} ${x + r * .75} ${y - r * .3}z`, .8)
    + text(x, y + r * .36, e, r * 1.05, dark ? PAPER : INK, 'class="num" font-weight="bold"');
}
function sucrose() {
  const lab = (x, y, t) => text(x, y, t, 11, INK, 'class="num" font-weight="bold"');
  let s = line('M30 56L52 40h30l20 18-20 20H50z M175 44l30 14-10 26h-36l-10-26z', 3);
  s += line('M102 58l16 6 M134 64l15-6', 3) + atom(126, 66, 'O', 9) + atom(82, 40, 'O', 9) + atom(177, 44, 'O', 9);
  s += line('M52 40V24 M30 56l-12-6 M50 78l-8 14 M82 78l8 14 M159 84l-6 12 M195 84l8 12 M205 58l12-6 M149 58l-6-16', 2.2);
  s += lab(56, 20, 'CH₂OH') + lab(14, 46, 'OH') + lab(38, 104, 'OH') + lab(94, 104, 'OH') + lab(148, 108, 'OH') + lab(206, 108, 'OH') + lab(226, 50, 'CH₂OH') + lab(138, 36, 'CH₂OH');
  return svg(250, 112, s, 'malli', 'Rengasrakenne');
}
// kationi ja anioni: [merkki, varaus, määrä]
const ion = (a, b, w = 0) => ({ a, b, w });
export const IONS = {
  NaCl: ion(['Na', '+', 1], ['Cl', '−', 1]), KCl: ion(['K', '+', 1], ['Cl', '−', 1]), NaF: ion(['Na', '+', 1], ['F', '−', 1]),
  MgO: ion(['Mg', '2+', 1], ['O', '2−', 1]), CaO: ion(['Ca', '2+', 1], ['O', '2−', 1]), CaCl2: ion(['Ca', '2+', 1], ['Cl', '−', 2]),
  MgCl2: ion(['Mg', '2+', 1], ['Cl', '−', 2]), ZnCl2: ion(['Zn', '2+', 1], ['Cl', '−', 2]), FeCl3: ion(['Fe', '3+', 1], ['Cl', '−', 3]),
  AgCl: ion(['Ag', '+', 1], ['Cl', '−', 1]), CuO: ion(['Cu', '2+', 1], ['O', '2−', 1]), ZnO: ion(['Zn', '2+', 1], ['O', '2−', 1]),
  AlCl3: ion(['Al', '3+', 1], ['Cl', '−', 3]),
  Fe2O3: ion(['Fe', '3+', 2], ['O', '2−', 3]), Al2O3: ion(['Al', '3+', 2], ['O', '2−', 3]), NaOH: ion(['Na', '+', 1], ['OH', '−', 1]),
  KOH: ion(['K', '+', 1], ['OH', '−', 1]), NaHCO3: ion(['Na', '+', 1], ['HCO3', '−', 1]), Na2CO3: ion(['Na', '+', 2], ['CO3', '2−', 1]),
  CaCO3: ion(['Ca', '2+', 1], ['CO3', '2−', 1]), Na2SO4: ion(['Na', '+', 2], ['SO4', '2−', 1]), CuSO4: ion(['Cu', '2+', 1], ['SO4', '2−', 1]),
  BaSO4: ion(['Ba', '2+', 1], ['SO4', '2−', 1]), BaCl2: ion(['Ba', '2+', 1], ['Cl', '−', 2]), KNO3: ion(['K', '+', 1], ['NO3', '−', 1]),
  AgNO3: ion(['Ag', '+', 1], ['NO3', '−', 1]), KMnO4: ion(['K', '+', 1], ['MnO4', '−', 1]), NH4Cl: ion(['NH4', '+', 1], ['Cl', '−', 1]),
  'Ca(OH)2': ion(['Ca', '2+', 1], ['OH', '−', 2]), 'Mg(OH)2': ion(['Mg', '2+', 1], ['OH', '−', 2]), 'Al(OH)3': ion(['Al', '3+', 1], ['OH', '−', 3]),
  'Cu(OH)2': ion(['Cu', '2+', 1], ['OH', '−', 2]), 'Ca(NO3)2': ion(['Ca', '2+', 1], ['NO3', '−', 2]), '(NH4)2SO4': ion(['NH4', '+', 2], ['SO4', '2−', 1]),
  'Al2(SO4)3': ion(['Al', '3+', 2], ['SO4', '2−', 3]), 'Ca3(PO4)2': ion(['Ca', '2+', 3], ['PO4', '3−', 2]), 'CaSO4.2H2O': ion(['Ca', '2+', 1], ['SO4', '2−', 1], 2),
  'CuSO4.5H2O': ion(['Cu', '2+', 1], ['SO4', '2−', 1], 5), 'MgSO4.7H2O': ion(['Mg', '2+', 1], ['SO4', '2−', 1], 7), 'Na2CO3.10H2O': ion(['Na', '+', 2], ['CO3', '2−', 1], 10)
};
function lattice(f) {
  const { a, b, w } = IONS[f];
  const unit = [], A = Array(a[2]).fill(a), B = Array(b[2]).fill(b), W = Array(w).fill(['H2O', '', 1]);
  const lists = [A, B, W];
  while (lists.some(l => l.length)) for (const l of lists) if (l.length) unit.push(l.shift());
  const all = []; while (all.length < 10) all.push(...unit);
  const cols = Math.ceil(all.length / (all.length > 14 ? 3 : 2)), rows = Math.ceil(all.length / cols), dx = 42, dy = 40;
  let s = '';
  all.forEach(([sym, q], i) => {
    const r = Math.floor(i / cols), c = i % cols, x = 24 + c * dx + (r % 2 ? 16 : 0), y = 22 + r * dy;
    const poly = sym.length > 2 || sym === 'OH';
    const col = sym === 'H2O' ? GLASS : COLORS[sym] || (q.includes('+') ? OCHRE : GREEN);
    const dark = [INK, RED, BLUE, GREEN].includes(col);
    s += shape(circ(x, y, sym === 'H2O' ? 15 : poly ? 19 : 16), col, 2.2, 1.2, 1.1);
    s += text(x, y + (q ? 5 : 4), sf(sym, 11) + (q ? `<tspan dy="-4.5" font-size="8.5">${q}</tspan>` : ''), sym.length > 3 ? 10.5 : 12, dark ? PAPER : INK, 'class="num" font-weight="bold"');
  });
  return svg(cols * dx + 24, rows * dy + 6, s, 'malli', 'Ionihilan pala');
}
function network() {
  let s = '';
  const P = (c, r) => [24 + c * 56, 22 + r * 44];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const [x, y] = P(c, r);
    if (c < 3) s += line(`M${x} ${y}h56`, 6) + line(`M${x} ${y}h56`, 2.5, PAPER);
    if (r < 2) s += line(`M${x} ${y}v44`, 6) + line(`M${x} ${y}v44`, 2.5, PAPER);
  }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const [x, y] = P(c, r);
    if (c < 3) s += atom(x + 28, y, 'O', 9);
    if (r < 2) s += atom(x, y + 22, 'O', 9);
    s += atom(x, y, 'Si', 14);
  }
  return svg(216, 132, s, 'malli', 'Verkkorakenteen pala');
}
export function model(f) {
  if (f === 'C12H22O11') return sucrose();
  if (MOLECULES[f]) return molecule(f);
  if (f === 'SiO2') return network();

  return IONS[f] ? lattice(f) : '';
}
export const modelCaption = c => c.type === 'M' ? (c.formula === 'C12H22O11' ? 'molekyyli (rengasrakenne)' : 'molekyyli') : c.type === 'I' ? 'ionihilan pala · kaava on kaavayksikkö' : 'verkkorakenne · kaava on kaavayksikkö';

/* ---------- varoitusmerkit (käsin piirretyt) ---------- */
export const HAZARDS = { corrosive: 'Syövyttävä', flame: 'Syttyvä', toxic: 'Myrkyllinen', irritant: 'Ärsyttävä', oxidizer: 'Hapettava' };
export function hazard(k) {
  const g = {
    corrosive: 'M18 20l12 8 M34 16l10 10 M31 31v6 M40 33v4 M14 45h38 M20 40h8 M37 40h11',
    flame: 'M33 15c3 9 13 13 11 23-2 8-18 10-21 1-2-6 2-9 4-13 1 4 2 5 4 6-2-7 0-13 2-17z M22 49h22',
    toxic: 'M22 29c0-15 22-15 22 0 0 5-4 5-4 9h-14c0-4-4-4-4-9z M28 28v1 M38 28v1 M22 42l22 9 M44 42l-22 9',
    irritant: 'M33 17v22 M33 47v2',
    oxidizer: 'M33 13c2 6 9 8 7 15-2 6-13 6-14 0-1-5 3-6 3-10 1 3 2 3 3 3-1-3-1-5 1-8z M23 41c0-13 20-13 20 0s-20 13-20 0z'
  }[k];
  return svg(66, 66, shape('M33 3l30 30-30 30L3 33z', WHITE, 4, 0, 0).replace(`stroke="${INK}"`, `stroke="${RED}"`) + line(g, 3), 'varoitus', HAZARDS[k]);
}
export const counts = parseFormula;
