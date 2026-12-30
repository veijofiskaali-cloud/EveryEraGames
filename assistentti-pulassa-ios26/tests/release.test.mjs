// Julkaisutarkistus ja service workerin logiikka jäljitellyssä ympäristössä.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { swSource, shellFiles, version, hash } from './release.mjs';

test('julkaisu: sw.js:n versio vastaa tiedostoja (korjaa: node tests/stamp-sw.mjs)', () => {
  assert.equal(version(), hash());
});

test('julkaisu: kaikki sovelluksen moduulit ovat rungossa', () => {
  const files = shellFiles();
  for (const f of fs.readdirSync(new URL('../', import.meta.url)).filter(f => /\.(js|css|html)$/.test(f) && f !== 'sw.js'))
    assert.ok(files.includes(f), f);
});

function worker(source, stores, net) {
  const listeners = {};
  const key = r => typeof r === 'string' ? r : r.url;
  const open = async name => {
    const m = stores.get(name) || stores.set(name, new Map()).get(name);
    return {
      addAll: async reqs => { for (const r of reqs) { net.precache.push(r); m.set(key(r), 'body:' + name + ':' + key(r)); } },
      match: async r => m.get(key(r)), put: async (r, v) => { m.set(key(r), v); }
    };
  };
  class Request { constructor(url, opts = {}) { this.url = url; this.cache = opts.cache; this.method = 'GET'; this.headers = new Map(); } }
  vm.runInNewContext(source, {
    caches: { open, keys: async () => [...stores.keys()], delete: async k => stores.delete(k) },
    self: { addEventListener: (t, f) => { listeners[t] = f; }, skipWaiting: () => assert.fail('skipWaiting') },
    location: { origin: 'https://x.test' }, fetch: net.fetch, Request, Response, URL, Set, Promise
  });
  const run = async (type, extra = {}) => {
    const waits = []; let answer;
    listeners[type]({ waitUntil: p => waits.push(p), respondWith: p => { answer = p; }, ...extra });
    const result = await answer;
    return { result, done: () => Promise.all(waits), waits };
  };
  return { run, Request };
}

test('sw: esilataus, ei skipWaiting-kutsua, vanha runko poistetaan vasta käyttöönotossa', async () => {
  const stores = new Map(), net = { precache: [], fetch: async () => { throw new Error('offline'); } };
  const source = v => swSource().replace(/const VERSION = '[^']*'/, `const VERSION = '${v}'`);
  const v1 = worker(source('v1'), stores, net);
  await (await v1.run('install')).done();
  assert.ok(net.precache.length && net.precache.every(r => r.cache === 'reload'), 'esilataus ohittaa HTTP-välimuistin');
  const v2 = worker(source('v2'), stores, net);
  await (await v2.run('install')).done();
  assert.ok(stores.has('assistentti-shell-v1'), 'vanha runko säilyy, kunnes uusi otetaan käyttöön');
  await (await v2.run('activate')).done();
  assert.deepEqual([...stores.keys()], ['assistentti-shell-v2']);
});

// Välimuisti, jonka avaimina ovat kokonaiset osoitteet.
function site(v, stores, net) {
  const src = swSource().replace(/const VERSION = '[^']*'/, `const VERSION = '${v}'`)
    .replace(/const FILES = \[[^\]]*\]/, "const FILES = ['https://x.test/app.js']");
  return worker(src, stores, net);
}
test('sw: haku käyttää vain oman version välimuistia', async () => {
  const stores = new Map(), net = { precache: [], fetch: async () => { throw new Error('offline'); } };
  const v1 = site('v1', stores, net), v2 = site('v2', stores, net);
  await (await v1.run('install')).done();
  await (await v2.run('install')).done();
  const request = new v2.Request('https://x.test/app.js');
  assert.match((await v2.run('fetch', { request })).result, /shell-v2/);
  assert.match((await v1.run('fetch', { request })).result, /shell-v1/);
});

test('sw: sama kappale ladataan kokonaan vain kerran yhtä aikaa', async () => {
  const stores = new Map(), url = 'https://x.test/soundtrack/a.mp3';
  let full = 0, release;
  const gate = new Promise(r => { release = r; });
  const net = { precache: [], fetch: async r => { if (typeof r === 'string') { full++; await gate; return { status: 200 }; } return 'stream'; } };
  const w = site('v1', stores, net);
  const request = new w.Request(url);
  const calls = [];
  for (let i = 0; i < 4; i++) calls.push(await w.run('fetch', { request }));
  assert.ok(calls.every(c => c.result === 'stream'));
  assert.equal(full, 1);
  release();
  await Promise.all(calls.map(c => c.done()));
});
