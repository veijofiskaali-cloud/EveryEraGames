'use strict';
/* Toiminnot ja käynnistys. */
(function () {
  KK.load();
  KK.screen = 'home'; KK.category = -1; KK.selected = 51; KK.tool = 'deco'; KK.shopTab = 0;
  let bakeTimer = null;
  const S = KK.S, A = KK.act = {}, B = KK.B, mid = KK.mid, ST = KK.stage;

  function render() { KK.header(); document.body.setAttribute('data-screen', KK.screen); KK.views[KK.screen](); }
  function go(s) { KK.screen = s; KK.closeModal(); KK.hush(); render(); KK.$('app').scrollTop = 0; }
  KK.render = render;
  /* Pelitila muuttui: tallenna ja päivitä näkymä */
  const changed = KK.changed = function () { KK.save(); render(); };

  A.home = function () { go('home'); };
  A.go = function (s) { go(s); };
  A.close = function () { KK.closeModal(); };
  A.closeRender = function () { KK.closeModal(); render(); };
  A.chooseMode = function () {
    if (S.active) { go('game'); return; }
    const app = KK.$('app'), y = KK.$('cakes').offsetTop - app.offsetTop - 8;
    try { app.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { app.scrollTop = y; }
    KK.speak('Valitse kakku, jonka haluat leipoa.');
  };
  A.chooseBaker = KK.modals.baker; A.settings = KK.modals.settings; A.freeMenu = KK.modals.free;
  A.avatar = function (i) { S.avatar = +i; KK.save(); KK.modals.baker(); };
  A.logo = function (i) { S.logo = KK.LOGOS[+i]; KK.save(); KK.modals.baker(); };
  A.apron = function (i) { S.apron = KK.APRONS[+i]; KK.save(); KK.modals.baker(); };
  A.difficulty = function (v) { S.difficulty = +v; KK.save(); KK.modals.settings(); };
  A.toggle = function (w) { S[w] = !S[w]; if (w === 'voice' && !S.voice) KK.hush(); KK.save(); KK.modals.settings(); if (S.sound) KK.sfx('good'); };

  /* ---------------------------------------- tilauksen aloitus */
  A.start = function (t) { startPrompt(+t, false, null); };
  A.startFree = function (t) { startPrompt(+t, true, null); };
  A.mission = function (id) { startPrompt(KK.missionType(+id), false, +id); };
  function startPrompt(type, free, mission) {
    if (!S.active) { begin(type, free, mission); return; }
    KK.modal('<h2>Sinulla on kakku kesken</h2><p>Jatketaanko sitä vai aloitetaanko uusi?</p>' + mid(B('go', 'game', '▶ Jatka', 'primary') + B('beginNew', [type, free ? 1 : 0, mission === null ? '' : mission].join(':'), '🥣 Uusi kakku')));
  }
  A.beginNew = function (v) { const p = v.split(':'); begin(+p[0], p[1] === '1', p[2] === '' ? null : +p[2]); };
  function begin(type, free, mission, order) {
    clearTimeout(bakeTimer);
    S.active = KK.newCake(type, free, free ? null : order || KK.makeOrder(type, mission));
    KK.tool = 'deco'; KK.category = -1; KK.selected = S.active.order ? S.active.order.id : 51;
    ST.reset(); KK.save(); go('game'); KK.speak('Lisää kuvien mukaiset ainekset kulhoon.');
  }

  /* ---------------------------------------- leipomisen vaiheet */
  A.sayStep = function () { KK.speak(KK.STAGETEXT[S.active.step] + '. ' + KK.orderText(S.active)); };
  A.sayOrder = function () { KK.speak(KK.orderText(S.active)); };
  A.ingredient = function (v) {
    const a = S.active, i = +v; if (a.step !== 0 || a.ingredients.includes(i)) return;
    if (i === 1 && !a.cracked) { a.cracked = true; KK.sfx('crack'); changed(); return; }
    a.ingredients.push(i); KK.sfx(i === 3 ? 'pour' : 'drop'); if (i !== 1) ST.drop(KK.INGREDIENTS[i][0]); changed();
  };
  A.advance = function () {
    const a = S.active; if (ST.busy || !a || a.step > 5) return;
    if ((a.step === 0 && a.ingredients.length < 4) || (a.step === 1 && a.mix < 8)) return;
    if (a.step === 5 && !a.color) a.color = KK.defaultColor(a.type);
    a.step++;
    if (a.step === 6 && a.order && a.order.mode === 'repair' && !a.repairSet) { a.decos = KK.repairSpots(a).map(function (p) { return { id: a.order.other, x: p[0], y: p[1] }; }); a.repairSet = true; }
    KK.sfx('good'); changed(); if (a.step === 6) ST.sparkle(); KK.speak(KK.STAGETEXT[a.step]);
  };
  /* Yksi sekoitus. Vedon aikana päivitetään vain edistyminen, jottei veto katkea. */
  A.stir = function () {
    const a = S.active; if (a.mix >= 8) return; a.mix++; KK.sfx(a.mix === 8 ? 'good' : 'whisk'); KK.save();
    const bar = document.querySelector('.progress span'); if (bar) bar.style.width = a.mix / 8 * 100 + '%'; ST.draw();
  };
  A.mix = function () { const a = S.active; if (a.mix >= 8) return; ST.stirStep(); A.stir(); render(); };
  A.flavor = function () { S.active.flavor = (S.active.flavor + 1) % 4; KK.sfx('tap'); changed(); };
  A.mold = function (i) { S.active.mold = +i; KK.sfx('tap'); changed(); };
  A.moldAction = function () {
    const a = S.active; if (!a.greased) { a.greased = true; KK.sfx('good'); } else if (!a.poured) { a.poured = true; KK.sfx('pour'); } else { A.advance(); return; } changed();
  };
  A.plate = function (c) { S.active.plate = c; KK.sfx('tap'); changed(); };
  A.bakeAction = function () {
    const a = S.active; if (!a.bakeAt) { a.bakeAt = Date.now(); KK.sfx('oven'); changed(); scheduleBake(); } else if (Date.now() - a.bakeAt >= KK.BAKE_MS) A.advance();
  };
  function scheduleBake() {
    clearTimeout(bakeTimer); const a = S.active; if (!a || a.step !== 3 || !a.bakeAt) return;
    const left = KK.BAKE_MS - (Date.now() - a.bakeAt);
    if (left > KK.BAKE_MS) { a.bakeAt = Date.now(); }
    if (left > 0) bakeTimer = setTimeout(function () { if (KK.screen === 'game' && S.active === a && a.step === 3) { KK.sfx('ding'); render(); } }, Math.min(left, KK.BAKE_MS) + 40);
  }
  A.filling = function (i) { S.active.filling = +i; KK.sfx('tap'); changed(); };
  A.assemble = function () {
    const a = S.active; if (ST.busy) return;
    if (a.type === 0) { KK.sfx('lift'); ST.lift(A.advance); return; }
    if (!a.fill) { a.fill = true; if (a.filling === undefined) a.filling = 0; } else if (a.type === 1 && a.layers < 3 && S.tools.includes('tiers')) a.layers++; else { A.advance(); return; }
    KK.sfx('good'); changed();
  };
  A.color = function (c) { S.active.color = c; KK.sfx('good'); changed(); };

  /* ---------------------------------------- koristelu */
  A.tool = function (t) { KK.tool = t; KK.sfx('tap'); render(); };
  A.category = function (c) { KK.category = +c; KK.sfx('tap'); render(); };
  A.pickDeco = function (id) { KK.selected = +id; KK.tool = 'deco'; KK.sfx('good'); render(); };
  A.paintColor = function (c) { S.active.paintColor = c; KK.sfx('tap'); changed(); };
  A.undo = function () { const a = S.active; if (!a.history.length) return; Object.assign(a, JSON.parse(a.history.pop())); KK.sfx('remove'); changed(); };
  A.rotate = function () { S.active.rotation = S.active.rotation ? 0 : 1; KK.sfx('tap'); changed(); };
  A.recolor = function () { S.active.step = 5; KK.sfx('tap'); changed(); };
  KK.addDeco = function (p) {
    const a = S.active; if (a.decos.length >= 50) { a.history.pop(); KK.toast('Kakulla on jo 50 koristetta. Siirrä tai poista niitä.'); return; }
    a.decos.push({ id: KK.selected, x: p.x, y: p.y }); KK.sfx('pop');
  };
  KK.addMark = function (p) {
    const a = S.active, m = { kind: KK.tool, x: p.x, y: p.y, color: a.paintColor || '#eea7b2' }; if (a.marks.length >= 600) { a.marks.shift(); a.marks.push(m); ST.draw(); return; }
    a.marks.push(m); ST.addMark(a, m); if (KK.tool !== 'paint') KK.sfx('pop');
  };

  /* ---------------------------------------- tarjoilu */
  A.serve = function () {
    const a = S.active, missing = KK.checks(a).filter(function (g) { return !g.ok; });
    if (!a.free && missing.length) {
      const names = missing.map(function (g) { return g.say || g.label; }).join(', ');
      KK.toast('Vielä tarvitaan: ' + names); KK.sfx('bad'); KK.speak('Tarkista tilauksen kuvat. ' + names); return;
    }
    if (a.free) { KK.modal('<h2>Oma kakkusi on valmis!</h2>' + KK.cakePic('active', 900, 585) + mid(B('finish', null, '📸 Tallenna albumiin', 'primary') + (a.cut ? '' : B('cut', null, '🍰 Leikkaa paloiksi')) + B('close', null, '🎨 Koristele lisää'))); return; }
    A.finish();
  };
  A.cut = function () { S.active.cut = true; KK.sfx('good'); changed(); A.serve(); };
  A.finish = function () {
    const a = S.active; if (!a) return;
    S.gallery.unshift({ type: a.type, color: a.color, decos: a.decos, marks: a.marks, rotation: a.rotation, layers: a.layers, cut: a.cut, plate: a.plate, mold: a.mold, flavor: a.flavor, fill: a.fill, filling: a.filling, date: new Date().toLocaleDateString('fi-FI') });
    S.gallery = S.gallery.slice(0, 60);
    if (!a.free && a.order.mode === 'banquet' && a.order.served === 0) {
      begin(a.type, false, null, Object.assign({}, a.order, { served: 1 })); KK.sfx('fanfare');
      KK.modal('<h2>Ensimmäinen kakku on valmis!</h2><p>Leivotaan vielä toinen kakku juhlapöytään. Saat molemmista yhteensä kuusi kolikkoa.</p>' + mid(B('closeRender', null, '🥣 Toinen kakku', 'primary'))); return;
    }
    const earned = a.free ? 0 : a.order.mode === 'banquet' ? 6 : 3;
    if (!a.free) {
      S.coins += earned; S.total++;
      if (a.order.mission !== null && !S.completed.includes(a.order.mission)) S.completed.push(a.order.mission);
      if (S.total % 5 === 0) S.gift++;
    }
    S.active = null; KK.saveNow(); go('home'); KK.sfx('fanfare'); if (earned) setTimeout(function () { KK.sfx('coin'); }, 900);
    KK.modal(KK.confetti() + '<div class="huge">' + (a.free ? '📸' : '🎉') + '</div><h2>' + (a.free ? 'Kakku albumissa!' : 'Kiitos kakusta!') + '</h2>' + KK.cakePic('g0', 640, 416) + '<p>' + (a.free ? 'Saat palata ihailemaan ja muokkaamaan kakkuasi.' : a.order.customer + ' vie kakun juhliin. Sait ' + earned + ' kolikkoa!') + '</p><div class="coinrow">' + '🪙'.repeat(earned) + '</div>' +
      mid((S.gift ? B('giftMenu', null, '🎁 Valitse lahja', 'primary') : B('home', null, '🥣 Uusi kakku', 'primary')) + B('go', 'shop', '🛍️ Kauppaan')), 'party');
  };

  /* ---------------------------------------- kauppa ja lahjat */
  A.shopTab = function (i) { KK.shopTab = +i; KK.sfx('tap'); render(); };
  const COST = { deco: 3, pack: 6, tool: 9 };
  A.buyAsk = function (v) {
    const p = v.split(':'), kind = p[0], cost = COST[kind], ids = kind === 'pack' ? KK.packIds(+p[1]) : kind === 'deco' ? [+p[1]] : [], eq = KK.EQUIPMENT.filter(function (t) { return t[0] === p[1]; })[0];
    if (S.coins < cost) { KK.sfx('bad'); KK.toast('Tarvitset vielä ' + (cost - S.coins) + ' kolikkoa. Leivo asiakkaalle kakku.'); return; }
    KK.modal('<div class="huge">' + (kind === 'tool' ? KK.cakeIcon(eq[1]) : ids.map(function (x) { return KK.DECOS[x].emoji; }).join(' ')) + '</div><h2>' + (kind === 'tool' ? eq[2] : ids.map(function (x) { return KK.DECOS[x].name; }).join(', ')) + '</h2>' + (kind === 'tool' ? '<p>Uusi väline tai sisustus leipomoosi.</p>' : '') + '<p>Hinta ' + cost + ' kolikkoa. Sinulle jää ' + (S.coins - cost) + ' kolikkoa.</p>' + mid(B('buy', v, '✓ Osta', 'primary') + B('close', null, '↩ Takaisin')));
  };
  A.buy = function (v) {
    const p = v.split(':'), kind = p[0], id = p[1], cost = COST[kind]; if (S.coins < cost) return;
    if (kind === 'tool') { if (S.tools.includes(id)) return; S.tools.push(id); if (id === 'wall1') S.wall = 1; if (id === 'wall2') S.wall = 2; }
    else { const ids = kind === 'pack' ? KK.packIds(+id) : [+id]; if ((kind === 'pack' && ids.length !== 3) || ids.some(function (x) { return S.owned.includes(x); })) return; S.owned = S.owned.concat(ids); S.newItem = ids[0]; }
    S.coins -= cost; KK.sfx('coin'); KK.closeModal(); changed(); KK.toast('Uusi hankinta on nyt käytössä!');
  };
  A.giftMenu = function () {
    if (!S.gift) { KK.closeModal(); return; }
    const l = KK.DECOS.filter(function (d) { return !S.owned.includes(d.id); }).slice(0, 3);
    if (!l.length) { S.gift--; S.coins += 3; KK.closeModal(); changed(); KK.toast('Kaikki koristeet kerätty! Sait 3 kolikkoa.'); return; }
    KK.modal('<h2>Viisi tilausta valmiina!</h2><p>Valitse yksi lahjakoriste.</p>' + mid(l.map(function (d) { return B('claimGift', d.id, '<span class="icon">' + d.emoji + '</span><span>' + d.name + '</span>', 'giftbtn'); }).join('')));
  };
  A.claimGift = function (v) { const id = +v; if (!S.gift || S.owned.includes(id)) return; S.owned.push(id); S.newItem = id; S.gift--; KK.sfx('fanfare'); KK.closeModal(); changed(); };

  /* ---------------------------------------- albumi */
  A.galleryCake = function (v) { const i = +v, a = S.gallery[i]; KK.modal('<h2>' + KK.TYPES[a.type].name + '</h2>' + KK.cakePic('g' + i, 900, 585) + mid(B('savePicture', i, '📸 Lataa kuva') + B('remix', i, '🎨 Koristele uudelleen', 'primary') + B('close', null, '↩ Takaisin'))); };
  A.remix = function (i) {
    if (S.active) { KK.closeModal(); KK.toast('Viimeistele keskeneräinen kakku ensin.'); return; }
    S.active = Object.assign(JSON.parse(JSON.stringify(S.gallery[+i])), { free: true, order: null, step: 6, history: [], ingredients: [0, 1, 2, 3], mix: 8, cut: false });
    KK.selected = 51; KK.tool = 'deco'; KK.category = -1; ST.reset(); KK.save(); go('game');
  };
  A.savePicture = function (i) {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 800;
    KK.paintCake(c, S.gallery[+i], { background: '#fbf1e4' }, function () { c.toBlob(function (b) { c.width = c.height = 1; if (b) download('Oma_kakku.png', b); }, 'image/png'); });
  };

  /* ---------------------------------------- tiedostot */
  let pendingFile = null;
  function download(name, blob) {
    const standalone = navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    if (standalone && navigator.canShare && window.File) {
      const f = new File([blob], name, { type: blob.type });
      if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function (e) { if (e && e.name !== 'AbortError') link(name, blob); }); return; }
    }
    link(name, blob);
  }
  function link(name, blob) { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 20000); }
  A.downloadSave = function () { download('Pikku_Kakkula_tallennus.json', new Blob([JSON.stringify(S)], { type: 'application/json' })); };
  /* Kokoaa pelin yhdeksi HTML-tiedostoksi selaimessa: toimii myös ilman verkkoa, koska tiedostot ovat välimuistissa. */
  A.exportGame = function () {
    KK.toast('Kootaan peliä yhteen tiedostoon…');
    const text = function (p) { return fetch(p).then(function (r) { if (!r.ok) throw new Error(p); return r.text(); }); };
    const data = function (p) { return fetch(p).then(function (r) { if (!r.ok) throw new Error(p); return r.blob(); }).then(function (b) { return new Promise(function (ok, no) { const f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); }); };
    const files = window.KK_FILES, out = {};
    files.reduce(function (p, f) { return p.then(function () { return data(f).then(function (d) { out[f] = d; }); }); }, Promise.resolve()).then(function () { return text('index.html'); }).then(function (html) {
      const parts = html.split(/(<link rel="stylesheet"[^>]*>|<script [^>]*src="[^"]*"[^>]*><\/script>)/);
      return Promise.all(parts.map(function (s) {
        const css = /^<link rel="stylesheet" href="([^"]+)"/.exec(s), js = /^<script [^>]*src="([^"]+)"/.exec(s);
        return css ? text(css[1]).then(function (t) { return '<style>' + t + '</style>'; }) : js ? text(js[1]).then(function (t) { return '<script>' + t.replace(/<\/script/g, '<\\/script') + '<\/script>'; }) : s.replace(/<meta http-equiv[^>]*>/, '').replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*/g, '').replace('<div id="overlay">', '<script>window.KK_INLINE=' + JSON.stringify(out) + '<\/script><div id="overlay">');
      }));
    }).then(function (p) { pendingFile = new Blob([p.join('')], { type: 'text/html' }); KK.modal('<h2>Lataa peli</h2><p>Koko peli yhtenä tiedostona (' + Math.round(pendingFile.size / 1048576) + ' Mt). Toimii ilman verkkoa.</p>' + mid(B('saveGame', null, '⬇ Lataa peli', 'primary') + B('close', null, '↩ Takaisin'))); })
      .catch(function () { KK.toast('Lataus ei onnistunut. Yritä uudelleen.'); });
  };
  A.saveGame = function () { if (pendingFile) download('Pikku_Kakkula.html', pendingFile); pendingFile = null; KK.closeModal(); };

  /* ---------------------------------------- käynnistys */
  document.addEventListener('click', function (e) {
    let n = e.target; while (n && n !== document && !(n.getAttribute && n.getAttribute('data-act'))) n = n.parentNode;
    if (!n || n === document || n.disabled) return;
    if (ST.dragging()) return;
    const f = A[n.getAttribute('data-act')]; if (f) f(n.getAttribute('data-val'));
  });
  ['gesturestart', 'contextmenu', 'dragstart'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('touchstart', function () {}, { passive: true }); // :active-tyylit iOS Safarissa
  window.addEventListener('pagehide', KK.saveNow); window.addEventListener('beforeunload', KK.saveNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden) KK.saveNow(); else { scheduleBake(); if (KK.screen === 'game') { render(); ST.draw(); } } });
  const root = document.documentElement.style;
  /* CSS-muuttujan url() tulkitaan tyylitiedoston kansiosta, joten osoite tehdään täydelliseksi */
  const css = function (p) { return 'url("' + new URL(KK.asset(p), document.baseURI).href + '")'; };
  root.setProperty('--icons', css(window.KK_ICONS.f)); root.setProperty('--awning', css('img/awning.png'));
  root.setProperty('--iconsize', window.KK_ICONS.cols * 100 + '% ' + window.KK_ICONS.rows * 100 + '%');
  render(); scheduleBake();
  if (!window.KK_INLINE && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
