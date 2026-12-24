'use strict';
/* Rules without pictures: save game, jobs, coins, upgrades, gates. Tested with node. */
(function () {
  const LH = window.LH, W = LH.WORLD, KEY = 'littleHelper1';
  const job = {}; LH.JOBS.forEach(function (j) { job[j.id] = j; });
  const upg = {}; LH.UPGRADES.forEach(function (u) { upg[u.id] = u; });
  const T = LH.state = { KEY: KEY };

  T.fresh = function () { return { v: 1, hero: '', coins: 0, stars: 0, done: {}, up: {}, gates: {}, active: null, bonus: 0, pos: W.start.slice(), intro: false, parade: false, freeEnd: false, music: true, sound: true, tractorOn: false, last: '' }; };
  const num = function (x, d) { return typeof x === 'number' && isFinite(x) && x >= 0 ? Math.floor(x) : d; };
  /* any broken field falls back to a safe value, so a damaged save can never lock the game */
  T.repair = function (o) {
    const s = T.fresh(); if (!o || typeof o !== 'object') return s;
    s.hero = o.hero === 'girl' || o.hero === 'boy' ? o.hero : '';
    s.coins = num(o.coins, 0); s.stars = num(o.stars, 0); s.bonus = num(o.bonus, 0);
    LH.JOBS.forEach(function (j) { if (o.done && o.done[j.id]) s.done[j.id] = 1; });
    LH.UPGRADES.forEach(function (u) { if (o.up && o.up[u.id]) s.up[u.id] = 1; });
    Object.keys(LH.GATES).forEach(function (g) { if (o.gates && o.gates[g]) s.gates[g] = 1; });
    ['intro', 'parade', 'freeEnd', 'tractorOn'].forEach(function (k) { s[k] = o[k] === true; });
    ['music', 'sound'].forEach(function (k) { s[k] = o[k] !== false; });
    s.last = typeof o.last === 'string' ? o.last : '';
    if (Array.isArray(o.pos) && o.pos.length === 2 && o.pos.every(function (v) { return typeof v === 'number' && isFinite(v); })) s.pos = [o.pos[0], o.pos[1]];
    const a = o.active, j = a && T.jobOf(s, a.id);
    if (j && !s.done[a.id]) s.active = { id: a.id, step: T.steps(j).indexOf(a.step) >= 0 ? a.step : T.steps(j)[0], have: Math.min(num(a.have, 0), j.n || 1), picked: Array.isArray(a.picked) ? a.picked.filter(function (i) { return W.spots[i]; }) : [], hits: Math.min(num(a.hits, 0), 3) };
    if (s.active && s.active.step === 'get' && s.active.have >= (j.n || 1)) s.active.step = T.steps(j)[1];
    return s;
  };
  T.load = function () { let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) { o = null; } return T.repair(o); };
  T.save = function (s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* play on without saving */ } };

  /* ---- jobs ---- */
  T.steps = function (j) { return { rescue: ['get', 'find', 'bring'], collect: ['get', 'bring'], deliver: ['bring'], fix: ['tools', 'fix'] }[j.type]; };
  T.open = function (s, region) { return region === 'village' || !!s.gates[region]; };
  /* endless small jobs, the same for the same number */
  T.bonusJob = function (s, n) {
    const reg = LH.REGIONS.filter(function (r) { return T.open(s, r); }), who = Object.keys(LH.PEOPLE).filter(function (p) { return reg.indexOf(LH.PEOPLE[p].region) >= 0; });
    const r = function (m, k) { return ((n * 7919 + k * 104729 + 31) % 1009) % m; }, p = who[(n * 5 + 1) % who.length], R = LH.PEOPLE[p].region;
    const cnt = {}; W.spots.forEach(function (q) { if (q[4] === R) cnt[q[0]] = (cnt[q[0]] || 0) + 1; });
    const items = Object.keys(cnt).filter(function (k) { return cnt[k] >= 3; });
    if (n % 2 || !items.length) { let to = who[r(who.length, 1)]; if (to === p) to = who[(who.indexOf(p) + 1) % who.length]; return { id: 'b' + n, type: 'deliver', who: p, to: to, item: ['parcel', 'bread', 'jam', 'honey', 'wool'][r(5, 2)], n: 1, coins: 2, region: R, bonus: true }; }
    return { id: 'b' + n, type: 'collect', who: p, item: items[r(items.length, 3)], n: 3, coins: 3, region: R, bonus: true };
  };
  T.jobOf = function (s, id) { if (job[id]) return job[id]; const m = /^b(\d+)$/.exec(id || ''); return m ? T.bonusJob(s, +m[1]) : null; };
  T.cur = function (s) { return s.active ? T.jobOf(s, s.active.id) : null; };
  T.available = function (s) { return LH.JOBS.filter(function (j) { return !s.done[j.id] && T.open(s, j.region) && (!j.big || s.up.basket); }); };
  T.allDone = function (s) { return LH.JOBS.every(function (j) { return s.done[j.id]; }); };
  T.freeDone = function (s) { return LH.JOBS.every(function (j) { return j.region !== 'village' || s.done[j.id]; }); };

  /* ---- shop ---- */
  T.stock = function (s, full) { return LH.UPGRADES.filter(function (u) { return full || u.id === 'boots' || u.id === 'basket'; }); };
  T.canBuy = function (s, u, full) { return !s.up[u.id] && s.coins >= u.price && (!u.needs || !!s.up[u.needs]) && T.stock(s, full).indexOf(u) >= 0; };
  T.nextUpgrade = function (s, full) { return T.stock(s, full).filter(function (u) { return !s.up[u.id] && (!u.needs || s.up[u.needs]); })[0] || null; };
  T.buy = function (s, id, full) { const u = upg[id]; if (!u || !T.canBuy(s, u, full)) return false; s.coins -= u.price; s.up[id] = 1; T.autoGates(s, full); return true; };
  /* mud, darkness and sea need only the thing itself; bridge and logs also need some work */
  T.autoGates = function (s, full) { Object.keys(LH.GATES).forEach(function (g) { const d = LH.GATES[g]; if (!d.act && s.up[d.need] && full) s.gates[g] = 1; }); };
  T.workGate = function (s, full) { return ['river', 'farm'].filter(function (g) { return full && s.up[LH.GATES[g].need] && !s.gates[g] && (g !== 'farm' || s.gates.meadow); })[0] || null; };

  /* ---- what comes next: {kind, id} ---- */
  T.next = function (s, full) {
    const j = T.cur(s), a = s.active;
    if (j) {
      if (a.step === 'tools') return { kind: 'tools', id: j.who === 'kai' ? 'kai' : j.region };
      if (a.step === 'fix') return { kind: 'thing', id: j.thing };
      if (a.step === 'get') return { kind: 'spot', id: j.item };
      if (a.step === 'find') return { kind: 'hide', id: j.animal };
      return { kind: 'person', id: j.to || j.who };
    }
    if (T.allDone(s) && !s.parade) return { kind: 'parade', id: '' };
    const u = T.nextUpgrade(s, full); if (u && s.coins >= u.price) return { kind: 'shop', id: u.id };
    const g = T.workGate(s, full); if (g) return { kind: 'gate', id: g };
    const n = T.offer(s); return { kind: 'person', id: n.who, job: n };
  };
  T.offer = function (s, who) { const l = T.available(s).filter(function (j) { return !who || j.who === who; }); if (l.length) return l[0]; if (T.available(s).length) return null; const b = T.bonusJob(s, s.bonus); return !who || b.who === who ? b : null; };
  T.start = function (s, j) { s.active = { id: j.id, step: T.steps(j)[0], have: 0, picked: [], hits: 0 }; };
  T.advance = function (s) { const st = T.steps(T.cur(s)), i = st.indexOf(s.active.step); if (i < st.length - 1) { s.active.step = st[i + 1]; return false; } return true; };
  T.pick = function (s, spot) { const j = T.cur(s), a = s.active; if (a.picked.indexOf(spot) >= 0) return false; a.picked.push(spot); a.have++; if (a.have >= j.n) T.advance(s); return true; };
  T.finish = function (s) { const j = T.cur(s); if (j.bonus) s.bonus++; else { s.done[j.id] = 1; s.stars++; } s.last = j.id; s.active = null; return j; };
  /* one spot can be used once per job; free ones close to the region of the job first */
  T.spotsFor = function (s) { const j = T.cur(s), a = s.active, all = []; W.spots.forEach(function (q, i) { if (q[0] === j.item && a.picked.indexOf(i) < 0 && T.open(s, q[4])) all.push(i); }); const own = all.filter(function (i) { return W.spots[i][4] === j.region; }); return own.length ? own : all; };
  T.rescued = function (s, animal) { return LH.JOBS.some(function (j) { return j.animal === animal && s.done[j.id]; }); };
})();
