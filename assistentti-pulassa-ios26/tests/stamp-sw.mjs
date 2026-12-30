// Päivittää sw.js:n version ennen julkaisua: node tests/stamp-sw.mjs
import fs from 'node:fs';
import { hash, swSource } from './release.mjs';

const v = hash();
fs.writeFileSync(new URL('../sw.js', import.meta.url), swSource().replace(/const VERSION = '[^']*'/, `const VERSION = '${v}'`));
console.log('sw.js VERSION = ' + v);
