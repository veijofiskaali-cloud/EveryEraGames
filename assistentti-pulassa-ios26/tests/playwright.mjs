// Kosketusemuloitu läpipeluu WebKitissä. Käyttö: node tests/playwright.mjs [laite-regex]
// Playwright haetaan: PLAYWRIGHT_PATH, ../../../pw/node_modules/playwright-core tai 'playwright'.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from '../questions.js';
import { CHAPTERS } from '../data.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const game = path.join(here, '..'), repo = path.join(game, '..'), work = path.join(repo, '..');
const shots = process.env.SHOTS || path.join(work, 'shots');
const require = createRequire(import.meta.url);
let pw;
for (const p of [process.env.PLAYWRIGHT_PATH, path.join(work, 'pw/node_modules/playwright-core'), 'playwright'].filter(Boolean)) {
  try { pw = require(p); break; } catch {}
}
const wk = path.join(work, 'pw/wk.sh');
fs.mkdirSync(shots, { recursive: true });

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', mp3: 'audio/mpeg', webmanifest: 'application/manifest+json' };
// service worker -testiä varten: verkon katkaisu, tiedostojen korvaaminen ja HTTP-välimuisti
const net = { offline: false, override: new Map(), maxAge: 0 };
const server = http.createServer((req, res) => {
  if (net.offline) return res.socket.destroy();
  let p = path.join(repo, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(repo) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  const headers = { 'Content-Type': types[p.split('.').pop()] || 'application/octet-stream' };
  if (net.maxAge && !p.endsWith('sw.js')) headers['Cache-Control'] = 'max-age=' + net.maxAge;
  res.writeHead(200, headers);
  if (net.override.has(p)) return res.end(net.override.get(p));
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, r));
const URL_ = `http://localhost:${server.address().port}/assistentti-pulassa-ios26/`;

const DEVICES = [
  ['iphone-se', 375, 667], ['iphone-15', 393, 852], ['ipad', 820, 1180],
  ['iphone-se-land', 667, 375], ['iphone-15-land', 852, 393], ['ipad-land', 1180, 820],
  ['se-safari', 375, 550], ['se-land-short', 667, 320]
].filter(d => !process.argv[2] || new RegExp(process.argv[2]).test(d[0]));

for (const t of (await import('../data.js')).TRACKS) if (!fs.existsSync(path.join(game, t.file))) { console.log('FAIL puuttuva kappale ' + t.file); process.exit(1); }
const browser = await pw.webkit.launch(fs.existsSync(wk) ? { executablePath: wk } : {});
let failures = 0;
const fail = (dev, msg) => { failures++; console.log(`  FAIL [${dev}] ${msg}`); };

async function audit(page, dev, screen) {
  const r = await page.evaluate(() => {
    const out = [];
    const W = innerWidth, H = innerHeight, de = document.documentElement;
    if (de.scrollWidth > W || de.scrollHeight > H || document.body.scrollHeight > H || scrollX || scrollY) out.push(`dokumentti vierii ${de.scrollWidth}x${de.scrollHeight}`);
    const rect = el => el.getBoundingClientRect();
    // näkyvä osa: leikataan vierivien säiliöiden rajoihin
    const clip = el => {
      let { left, top, right, bottom } = rect(el);
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (!/auto|scroll|hidden/.test(getComputedStyle(p).overflowY)) continue;
        const b = rect(p); left = Math.max(left, b.left); top = Math.max(top, b.top); right = Math.min(right, b.right); bottom = Math.min(bottom, b.bottom);
      }
      return { left, top, right, bottom, w: right - left, h: bottom - top };
    };
    const onTop = (el, c) => { const hit = document.elementFromPoint((c.left + c.right) / 2, (c.top + c.bottom) / 2); return hit && (el === hit || el.contains(hit)); };
    const els = [...document.querySelectorAll('button,textarea,a')].filter(el => getComputedStyle(el).visibility !== 'hidden' && rect(el).width);
    const sheetOpen = !!document.querySelector('.sheet');
    const vis = els.filter(el => !sheetOpen || el.closest('.sheet,#top')).map(el => ({ el, c: clip(el) })).filter(x => x.c.w > 1 && x.c.h > 1 && onTop(x.el, x.c));
    const name = el => (el.getAttribute('aria-label') || el.textContent.trim() || el.tagName).slice(0, 30);
    for (const { el, c } of vis) {
      const full = rect(el), clipped = c.h < full.height - 1;
      if (full.width < 43.5 || full.height < 43.5) out.push(`pieni kohde "${name(el)}" ${full.width.toFixed(0)}x${full.height.toFixed(0)}`);
      if (!clipped && (full.right > W + .5 || full.bottom > H + .5 || full.left < -.5)) out.push(`ruudun ulkona "${name(el)}"`);
      if (clipped && !el.closest('.scroll,.sheet .body,.qcard,.vessels')) out.push(`leikkautunut "${name(el)}"`);
    }
    for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
      const a = vis[i].c, b = vis[j].c;
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(`päällekkäin "${name(vis[i].el)}" / "${name(vis[j].el)}"`);
    }
    // jokaisen näppäimen ja Tarkista-napin on oltava kokonaan näkyvissä
    if (!document.querySelector('.sheet')) {
      for (const el of document.querySelectorAll('.keypad button,[data-act=check],#field,.species button,.ops button,.reagents button,.tools button,#tally')) {
        if (!rect(el).width) continue;
        const c = clip(el), f = rect(el);
        if (c.w < f.width - 1 || c.h < f.height - 1 || f.bottom > H + .5) out.push(`ei kokonaan näkyvissä: ${name(el)}`);
      }
      const card = document.querySelector('.qcard');
      if (card && card.scrollHeight > card.clientHeight + 2) out.push(`kysymyskortti ei mahdu (${card.scrollHeight}>${card.clientHeight})`);
      const goal = document.querySelector('.goal');
      if (goal && goal.scrollHeight > goal.clientHeight + 2) out.push('tavoitekortti ei mahdu');
    }
    const h1 = document.querySelector('#top h1');
    if (h1 && (h1.scrollHeight > h1.clientHeight + 2 || h1.scrollWidth > h1.clientWidth + 1)) out.push(`otsikko katkeaa "${h1.textContent}"`);
    if (innerWidth > innerHeight) for (const el of document.querySelectorAll('.vessel .inside'))
      if (el.scrollHeight > el.clientHeight + 1) out.push(`astian teksti katkeaa "${el.textContent.slice(0, 30)}"`);
    const dots = document.querySelector('.dots'), ask = dots && [...dots.parentElement.children].find(e => e !== dots && rect(e).height);   // piilotettu rivi ei ole mitattava
    if (ask && rect(ask).top - rect(dots).bottom < 3) out.push('etenemispisteet liian lähellä tekstiä');
    const arrow = document.querySelector('.arrow');
    for (const row of document.querySelectorAll('.species')) {
      const r = rect(row);
      for (const b of row.querySelectorAll('button')) {
        const x = rect(b);
        if (x.top < r.top - .5 || x.bottom > r.bottom + .5 || x.left < r.left - .5 || x.right > r.right + .5) out.push('kerroinpainike ylittää rivin reunan');
      }
      const a = arrow && rect(arrow);
      if (a && !document.querySelector('.sheet') && Math.min(a.right, r.right) - Math.max(a.left, r.left) > .5 && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > .5) out.push('nuoli osuu ainerivin päälle');
    }
    for (const el of document.querySelectorAll('#view *, #top *')) {
      if (el.closest('svg,sub,sup,.sr') || !el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      if (parseFloat(getComputedStyle(el).fontSize) < 14.9) out.push(`pieni teksti "${el.textContent.trim().slice(0, 20)}"`);
    }
    return [...new Set(out)];
  });
  for (const m of r) fail(dev, `${screen}: ${m}`);
}

const fakeAudio = () => {
    window.AudioContext = window.webkitAudioContext = undefined;
    window.Audio = function () {
      const el = { dataset: {}, src: '', paused: true,
        play() { el.paused = false; window.__audio = el; return Promise.resolve(); }, pause() { el.paused = true; } };
      return el;
    };
};
for (const [dev, width, height] of DEVICES) {
  console.log(`== ${dev} ${width}x${height}`);
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
  // Testikoneen WebKitistä puuttuu GStreamerin äänilähtö ja AudioContext kaataa sivuprosessin: äänilaite korvataan.
  await context.addInitScript(fakeAudio);
  const page = await context.newPage();
  const errors = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  page.on('request', r => !r.url().startsWith('http://localhost') && !r.url().startsWith('data:') && errors.push('ulkoinen pyyntö ' + r.url()));
  page.setDefaultTimeout(6000);
  const tap = sel => page.locator(sel).first().tap();
  const shot = async name => { await page.waitForTimeout(260); await page.screenshot({ path: path.join(shots, `${dev}-${name}.png`) }); };
  const spec = () => page.evaluate(() => JSON.parse(localStorage.getItem('assistentti-pulassa-ios26-v1')).currentTask?.spec);
  const typeIn = async text => { for (const ch of text) await tap(`[data-act=key][data-k="${ch}"]`); };
  const show = x => String(+x.toPrecision(4)).replace('.', ',');
  const main = () => page.evaluate(() => [...document.querySelectorAll('#view,#top')].map(e => e.outerHTML).join(''));
  const secretCheck = async (q, label) => {
    if (q.kind !== 'num') return;
    const html = await main();
    const tree = await page.locator('body').ariaSnapshot();
    const forms = new Set([2, 3, 4].map(n => q.answer.toPrecision(n)).filter(s => !s.includes('e') && s.replace(/[.0]/g, '').length > 1));
    if (q.type === 'T1') forms.add(q.answer.toFixed(2));
    // poistetaan pelaajan omat syötteet ja SVG-koordinaatit
    const clean = html.replace(/<svg[\s\S]*?<\/svg>/g, s => (s.match(/>[^<]+</g) || []).join(' '));
    for (const f of forms) for (const v of [f, f.replace('.', ',')]) {
      const re = new RegExp(`(?<![\\d,.])${v.replace(/[.]/g, '\\.')}(?![\\d]|[,.]\\d)`);
      const given = q.visible.some(x => Math.abs(x - q.answer) < q.answer * 0.02) || q.elements.length && ['1,008', '12,01', '16,00'].includes(v);
      if (!given && (re.test(clean) || re.test(tree))) fail(dev, `${label}: vastaus ${v} näkyy ennen vastaamista (${JSON.stringify(q.spec)})`);
    }
    if (/Ratkaisu|HYVÄKSYTTY/.test(html)) fail(dev, `${label}: ratkaisu tai leima näkyvissä ennen vastaamista`);
  };
  const solveCurrent = async () => {
    const q = build(await spec());
    if (q.kind === 'bal') {
      for (let i = 0; i < q.answer.length; i++) for (let k = 1; k < q.answer[i]; k++) await tap(`[data-act=step][data-i="${i}"][data-d="1"]`);
    } else {
      await typeIn(show(q.answer));
      if (q.units) await tap(`[data-act=unit][data-u="${q.unit}"]`);
    }
    await tap('[data-act=check]');
    await page.waitForSelector('[data-act=next]');
    return q;
  };

  try {
    await page.goto(URL_);
    if (dev === 'iphone-15') await page.addStyleTag({ content: ':root{--sat:59px;--sab:34px}' });
    if (dev === 'iphone-15-land') await page.addStyleTag({ content: ':root{--sal:59px;--sar:59px;--sab:21px}' });
    await page.waitForSelector('[data-act=start]');
    if (await page.evaluate(() => !!window.__audio)) fail(dev, 'musiikki alkoi ennen ensimmäistä kosketusta');
    await audit(page, dev, 'kansi'); await shot('home');

    // --- alkuopastus ---
    await tap('[data-act=start]');
    await audit(page, dev, 'opastus 1'); await shot('onboarding');
    await tap('[data-m=water]'); await tap('[data-v=beaker]');
    await audit(page, dev, 'määrä'); await shot('lab-amount');
    await tap('[data-act=add]');
    await tap('[data-op=stir]');
    await page.waitForSelector('[data-act=labnext]');
    await audit(page, dev, '1.1 valmis'); await shot('lab-done');
    await tap('[data-act=labnext]');
    await audit(page, dev, 'lämmittely'); await shot('onboarding-keypad');
    await secretCheck(build(await spec().then(s => s || { type: 'T0', level: 1, f: 'H2O', el: 'H' })), 'lämmittely');
    await typeIn('2'); await tap('[data-act=check]'); await tap('[data-act=next]');
    await tap('[data-act=hint]'); await audit(page, dev, 'vihje'); await shot('onboarding-hint'); await tap('.sheet [data-act=close]');
    await typeIn('2'); await tap('[data-act=check]'); await tap('[data-act=next]');
    await audit(page, dev, 'luku 1'); await shot('chapter');

    // --- laitos ---
    await tap('[data-act=go][data-to=map]');
    await audit(page, dev, 'laitos'); await shot('map');

    // --- musiikki ---
    const audio = () => page.evaluate(() => window.__audio && { src: window.__audio.src, playing: !window.__audio.paused });
    await tap('#musicbtn'); await audit(page, dev, 'musiikki'); await shot('music');
    await tap('[data-act=track][data-id=fs639933]');
    const a1 = await audio(); if (!a1?.playing || !a1.src === '../soundtrack/fs639933.mp3') fail(dev, 'kappale ei vaihtunut: ' + JSON.stringify(a1));
    await tap('[data-act=track][data-id=none]'); await tap('.sheet [data-act=close]');
    if ((await audio())?.playing) fail(dev, 'Ei musiikkia ei pysäyttänyt');
    const music = await page.evaluate(() => JSON.parse(localStorage.getItem('assistentti-pulassa-ios26-v1')).settings.music);
    if (music !== 'none') fail(dev, 'musiikkivalinta ei tallentunut');
    await tap('#musicbtn'); await tap('[data-act=track][data-id=fs876602]'); await tap('.sheet [data-act=close]');
    await tap('[data-act=help]'); await audit(page, dev, 'ohje'); await tap('.sheet [data-act=settings]'); await audit(page, dev, 'asetukset'); await tap('[data-act=toggle][data-k=openAll]'); await tap('.sheet [data-act=close]');

    // --- jokainen laskutyyppi harjoittelussa ---
    const NAMES = { T0: 'atoms', T1: 'molar-mass', T2: 'balancing', T3: 'moles', T4: 'mass', T5a: 'concentration', T5b: 'solution-mass', T6: 'mass-percent', T7: 'stoichiometry' };
    for (const [type, name] of Object.entries(NAMES)) for (const level of [1, 3]) {
      await tap('[data-act=go][data-to=practice]');
      if (type === 'T0' && level === 1) { await audit(page, dev, 'harjoittelu'); await shot('practice'); }
      await tap(`[data-act=pr][data-k=type][data-v=${type}]`); await tap(`[data-act=pr][data-k=level][data-v="${level}"]`); await tap('[data-act=pr][data-k=len][data-v="5"]');
      await tap('[data-act=prstart]');
      const q = build(await spec());
      await audit(page, dev, `${name} taso ${level}`);
      await shot(level === 1 ? `task-${name}` : `task-${name}-hard`);
      await secretCheck(q, name);
      if (q.kind !== 'bal') await typeIn('9999');
      for (let i = 0; i < 3; i++) {
        await tap(i ? '.sheet [data-act=morehint]' : '[data-act=hint]');
      }
      await secretCheck(q, name + ' vihjeet');
      await audit(page, dev, `${name} vihjeet`);
      await tap('.sheet [data-act=close]');
      await tap('[data-act=check]');
      await audit(page, dev, `${name} väärä`);
      if (await page.locator('[data-act=close2]').count()) await tap('[data-act=close2]');
      await secretCheck(q, name + ' väärän jälkeen');
      if (q.kind !== 'bal') for (let i = 0; i < 4; i++) await tap('[data-act=key][data-k="del"]');
      await solveCurrent();
      await audit(page, dev, `${name} ratkaistu`);
      if (level === 1 && ['molar-mass', 'balancing', 'concentration'].includes(name)) await shot(`solved-${name}`);
      await tap('[data-act=next]');
      await tap('#top [data-act=back]');       // yhteenveto
      await audit(page, dev, 'yhteenveto');
    }

    // --- pyydetty ratkaisu tuottaa sisartehtävän ---
    await tap('[data-act=go][data-to=practice]'); await tap('[data-act=pr][data-k=type][data-v=T1]'); await tap('[data-act=pr][data-k=level][data-v="2"]'); await tap('[data-act=prstart]');
    await tap('[data-act=hint]'); await tap('.sheet [data-act=reveal]');
    await audit(page, dev, 'pyydetty ratkaisu'); await shot('revealed');
    const before = JSON.stringify(await spec()); await tap('[data-act=sibling]');
    if (JSON.stringify(await spec()) === before) fail(dev, 'sisartehtävä on sama');

    // --- kesken jäänyt tehtävä säilyy latauksen yli ---
    await typeIn('12'); await page.reload(); await page.waitForSelector('#field');
    if (!(await page.textContent('#field')).includes('12')) fail(dev, 'syöte ei säilynyt latauksen yli');
    await tap('#top [data-act=back]'); if (await page.locator('[data-act=go][data-to=map]').count() === 0) fail(dev, 'paluu ei toiminut');

    // --- vihko ---
    await tap('[data-act=go][data-to=notebook]'); await audit(page, dev, 'vihko'); await shot('notebook');
    await tap('[data-act=card][data-f="H2O"]'); await audit(page, dev, 'kortti'); await shot('compound-card'); await tap('.sheet [data-act=close]');
    for (const k of ['notes', 'formulas', 'awards']) { await tap(`[data-act=nb][data-k=${k}]`); await audit(page, dev, 'vihko ' + k); }

    // --- viiden aineen reaktio (14) mahtuu ruudulle ---
    const KEY = 'assistentti-pulassa-ios26-v1';
    await page.evaluate(k => {
      const s = JSON.parse(localStorage.getItem(k));
      s.currentTask = { mode: 'practice', kind: 'calc', types: ['T2'], level: 2, n: 5, i: 0, used: [], results: [],
        stats: { mistakes: 0, hints: 0, deep: false, revealed: false, resets: 0 }, spec: { type: 'T2', level: 2, rx: 14 },
        typed: '', unit: '', hints: 0, tries: 0, near: 0, phase: 'solving', coefs: null };
      localStorage.setItem(k, JSON.stringify(s));
    }, KEY);
    await page.reload(); await page.waitForSelector('.species');
    await audit(page, dev, 'reaktio 14'); await shot('task-balancing-five');
    await solveCurrent(); await tap('#top [data-act=back]'); await tap('[data-act=prstart]');   // jää keskeneräiseksi

    // --- alkuopastuksen toisto ei poista mitään; liian vähä vesi ei jumita ---
    const saved = () => page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); return JSON.stringify([s.chapters, s.currentTask]); }, KEY);
    const beforeReplay = await saved();
    await tap('[data-act=help]'); await tap('[data-act=replay]');
    if (await saved() !== beforeReplay) fail(dev, 'alkuopastuksen toisto muutti tallennusta');
    await tap('[data-m=water]'); await tap('[data-v=beaker]'); await tap('[data-act=akey][data-k="5"]'); await tap('[data-act=add]'); await tap('[data-op=stir]');
    if (!(await page.textContent('#goal')).includes('30 g')) fail(dev, 'opastus ei pyydä lisää vettä');
    await audit(page, dev, 'opastus: lisää vettä');
    await tap('[data-m=water]'); await tap('[data-v=beaker]'); await tap('[data-act=add]'); await tap('[data-op=stir]').catch(() => {});
    await page.waitForSelector('[data-act=labnext]');
    await tap('#top [data-act=back]');

    // --- vapaa koepöytä ---
    await tap('[data-act=go][data-to=bench]');
    for (const m of ['water', 'salt', 'sand', 'iron']) { await tap(`[data-m=${m}]`); await tap('[data-v=beaker]'); await tap('[data-act=add]'); }
    await tap('[data-op=stir]');
    await audit(page, dev, 'koepöytä'); await shot('lab');
    await tap('[data-op=filter]'); await shot('lab-filtered'); await tap('[data-act=undo]');

    // --- kaikki 35 tehtävää (kerran per asento riittää) ---
    if (['iphone-se', 'ipad-land'].includes(dev)) {
      await tap('[data-act=go][data-to=map]');
      const labPlay = {
        M05: ['+water:30', 'stir'], M06: ['+water:30', 'stir', 'filter', 'evaporate'],
        RAUTA: ['magnet', '+water:30', 'stir', 'filter', 'evaporate'],
        LIUOS: ['+vitriol:12,5', 'fill250', 'stir'], FINAALI: ['+water:50', 'stir', 'filter', 'crystallize']
      };
      await tap('[data-act=chapter][data-c="1"]');
      for (let c = 1; c <= 7; c++) for (let t = 0; t < 5; t++) {
        await tap('#top [data-act=back]').catch(() => {});
        if (!(await page.locator(`[data-act=chapter][data-c="${c}"]`).count())) await tap('[data-act=go][data-to=map]');
        await tap(`[data-act=chapter][data-c="${c}"]`); await tap(`[data-act=task][data-c="${c}"][data-t="${t}"]`);
        const task = CHAPTERS[c - 1].tasks[t];
        if (task.lab) {
          if (await page.locator('[data-act=skip]').count()) await tap('[data-act=skip]');
          await audit(page, dev, `${c}.${t + 1}`);
          for (const step of labPlay[task.lab]) {
            if (step[0] !== '+') { await tap(`[data-op=${step}]`); continue; }
            const [m, g] = step.slice(1).split(':');
            await tap(`[data-m=${m}]`); await tap('[data-v=beaker]');
            for (const ch of g) await tap(`[data-act=akey][data-k="${ch}"]`);
            await tap('[data-act=add]');
          }
          if (task.lab === 'RAUTA' || task.lab === 'LIUOS') await shot(`lab-${task.lab.toLowerCase()}`);
          await tap('[data-act=labnext]');
          if (task.lab === 'FINAALI') { await solveCurrent(); await tap('[data-act=next]'); await audit(page, dev, 'finaali'); await shot('finale'); }
        } else {
          for (let i = 0; i < 3; i++) { await audit(page, dev, `${c}.${t + 1} k${i + 1}`); await solveCurrent(); await tap('[data-act=next]'); }
          if (c === 2 && t === 0) await shot('task-complete');
        }
        if (await page.locator('.cover [data-act=go]').count()) await tap('.cover [data-act=go]');
      }
      const done = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('assistentti-pulassa-ios26-v1')).chapters).length);
      if (done !== 35) fail(dev, `suoritettuja ${done}/35`);
      else console.log('  35/35 tehtävää suoritettu koskettamalla');
      await tap('[data-act=go][data-to=map]').catch(() => {});
      await audit(page, dev, 'laitos lopussa'); await shot('map-complete');
      await tap('[data-act=go][data-to=notebook]'); await tap('[data-act=nb][data-k=cards]'); await shot('notebook-full');
    }
  } catch (e) {
    fail(dev, "keskeytyi: " + e.stack.split("\n").filter(l => /Error|closed|crash|playwright.mjs/.test(l)).slice(0, 5).join(" | "));
    await page.screenshot({ path: path.join(shots, `${dev}-ERROR.png`) }).catch(() => {});
  }
  for (const e of [...new Set(errors)]) fail(dev, 'konsoli: ' + e);
  await context.close();
}

// --- vioittunut tallennus ja vanhan pelin avain ---
{
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await context.addInitScript(fakeAudio);
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL_);
  const old = '{"version":1,"completed":["M05"]}';
  await page.evaluate(o => { localStorage.setItem('assistentti-pulassa-v1', o); localStorage.removeItem('assistentti-pulassa-ios26-v1'); }, old);
  await page.reload(); await page.waitForSelector('[data-act=start]');
  await page.locator('[data-act=go][data-to=map]').first().tap();
  if (!(await page.textContent('#view')).includes('1.2')) fail('tallennus', 'vanhan pelin eteneminen ei siirtynyt');
  if (await page.evaluate(() => localStorage.getItem('assistentti-pulassa-v1')) !== old) fail('tallennus', 'vanha tallennus muuttui');
  await page.evaluate(() => localStorage.setItem('assistentti-pulassa-ios26-v1', '{rikki'));
  await page.reload(); await page.waitForSelector('[data-act=start]');
  if (errors.length) fail('tallennus', errors.join());
  await context.close();
}

// --- service worker: ei verkkoa, sitten v1 → v2 ---
{
  const sw = pw.chromium ? await pw.chromium.launch().catch(() => null) : null;
  const context = await (sw || browser).newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, serviceWorkers: 'allow' });
  await context.addInitScript(fakeAudio);
  net.maxAge = 3600;
  try {
    let page = await context.newPage();
    await page.goto(URL_); await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload(); await page.waitForSelector('[data-act=start]');
    net.offline = true;
    await page.reload(); await page.waitForSelector('[data-act=start]', { timeout: 6000 });
    net.offline = false;
    net.override.set(path.join(game, 'sw.js'), fs.readFileSync(path.join(game, 'sw.js'), 'utf8').replace(/const VERSION = '[^']*'/, "const VERSION = 'testi-v2'"));
    net.override.set(path.join(game, 'app.js'), fs.readFileSync(path.join(game, 'app.js'), 'utf8') + '\nwindow.__v2 = true;\n');
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration(); await reg.update();
      for (let i = 0; i < 100 && !reg.waiting; i++) await new Promise(r => setTimeout(r, 100));
      if (!reg.waiting) throw new Error('uusi versio ei jäänyt odottamaan');
    });
    await page.reload(); await page.waitForSelector('[data-act=start]');
    if (await page.evaluate(() => !!window.__v2)) fail('sw', 'päivitys vaihtui kesken käytön');
    let updated = false;
    for (let i = 0; i < 10 && !updated; i++) {
      await page.close(); await new Promise(r => setTimeout(r, 500));
      page = await context.newPage(); await page.goto(URL_); await page.waitForSelector('[data-act=start]');
      updated = await page.evaluate(() => !!window.__v2);
    }
    if (!updated) fail('sw', 'v1 → v2 päivitys ei tullut perille');
  } catch (e) { fail('sw', e.message.split('\n')[0]); }
  net.offline = false; net.override.clear(); net.maxAge = 0;
  await context.close(); await sw?.close();
}

await browser.close(); server.close();
console.log(failures ? `\n${failures} virhettä` : '\nKaikki selaintestit läpi.');
process.exit(failures ? 1 : 0);
