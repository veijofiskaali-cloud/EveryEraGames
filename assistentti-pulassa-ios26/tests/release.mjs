// Sovellusrungon tiiviste. sw.js:n VERSION pitää vastata tiedostoja, muuten päivitys ei tavoita pelaajia.
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
export const swSource = () => fs.readFileSync(new URL('sw.js', root), 'utf8');
export const shellFiles = (sw = swSource()) => [...sw.match(/const FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
export const version = (sw = swSource()) => sw.match(/const VERSION = '([^']*)'/)[1];
export function hash() {
  const h = createHash('sha256');
  // myös sw.js on mukana (ilman versioriviä), jotta välimuistilogiikan muutos vaihtaa version
  h.update(swSource().replace(/const VERSION = '[^']*'/, ''));
  for (const f of shellFiles().filter(f => f !== './')) h.update(f + '\0').update(fs.readFileSync(new URL(f, root))).update('\0');
  return h.digest('hex').slice(0, 12);
}
