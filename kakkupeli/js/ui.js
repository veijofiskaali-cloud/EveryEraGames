'use strict';
/* Näkymät. Kaikki tekstit suomeksi; emojit korvataan yhtenäisillä kuvakkeilla (ui-funktio). */
(function () {
  const ICONS = window.KK_ICONS, S = function () { return KK.S; };
  const $ = KK.$ = function (id) { return document.getElementById(id); };
  const G = {
    '✓': '<path d="M4.5 12.8l5 5L19.5 7"/>', '○': '<circle cx="12" cy="12" r="7.5"/>', '⭕': '<circle cx="12" cy="12" r="8" stroke-width="4.5"/>',
    '▶': '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', '↩': '<path d="M9 5L4 10l5 5M4.5 10H14a5 5 0 0 1 0 10h-3"/>', '⬇': '<path d="M12 4v12M6.5 11l5.5 5.5 5.5-5.5M5 20.5h14"/>'
  };
  const I = KK.icon = function (key) {
    const i = ICONS.map[key]; if (i === undefined) return G[key] ? '<svg class="g" viewBox="0 0 24 24" aria-hidden="true">' + G[key] + '</svg>' : key;
    const x = i % ICONS.cols, y = Math.floor(i / ICONS.cols);
    return '<i class="e" style="background-position:' + (x / (ICONS.cols - 1) * 100).toFixed(3) + '% ' + (y / (ICONS.rows - 1) * 100).toFixed(3) + '%"></i>';
  };
  const strip = function (s) { return s.replace(/\uFE0F/g, ''); }, canon = {};
  Object.keys(ICONS.map).concat(Object.keys(G)).forEach(function (key) { if (key[0] !== '#') canon[strip(key)] = key; });
  const RX = new RegExp('(?:' + Object.keys(canon).sort(function (a, b) { return b.length - a.length; }).map(function (key) { return Array.from(key).join('\uFE0F?'); }).join('|') + ')\uFE0F?', 'g');
  const ui = KK.ui = function (html) { return html.split(/(<[^>]*>)/).map(function (p) { return p[0] === '<' ? p : p.replace(RX, function (m) { return I(canon[strip(m)]); }); }).join(''); };
  function put(el, html) { if (!el || el.kkHtml === html) return false; el.kkHtml = html; el.innerHTML = ui(html); paint(el); return true; }

  /* nappi: toiminto, arvo, sisältö, luokka, muut attribuutit */
  const B = function (act, val, html, cls, more) { return '<button type="button" data-act="' + act + '"' + (val === null || val === undefined ? '' : ' data-val="' + val + '"') + (cls ? ' class="' + cls + '"' : '') + (more ? ' ' + more : '') + '>' + html + '</button>'; };
  const lab = function (t) { return 'aria-label="' + t + '" title="' + t + '"'; };
  const sel = function (b) { return b ? 'selected' : ''; };
  const img = function (p, cls) { return '<img alt="" draggable="false" class="' + (cls || '') + '" src="' + KK.asset(p) + '">'; };
  const baker = function (i, ap) { return '<span class="bust" aria-hidden="true">' + img('img/apron_' + (ap === undefined ? Math.max(0, KK.APRONS.indexOf(S().apron)) : ap) + '.png') + img('img/baker_' + i % 8 + '.png') + '</span>'; };
  const customer = function (i) { return '<span class="bust" aria-hidden="true">' + img('img/cust_' + i % 8 + '.png') + '</span>'; };
  const cake = function (id, w, h) { return '<canvas class="cakepic" data-cake="' + id + '" width="' + (w || 480) + '" height="' + (h || 312) + '" role="img" aria-label="Kakku"></canvas>'; };

  /* Kakkukuvat piirretään vuorotellen, jotta kuvamuisti pysyy pienenä; albumissa vasta kun kuva tulee näkyviin */
  const queue = []; let painting = false;
  function next() {
    if (painting) return; let j; do j = queue.shift(); while (j && !j.isConnected); if (!j) return;
    painting = true; const id = j.dataset.cake; let a, o;
    if (id === 'active') { a = S().active; o = {}; }
    else if (id[0] === 'c') { const i = +id[1]; a = { type: i, layers: 2, color: KK.defaultColor(i), decos: CARD[i], marks: [] }; o = {}; }
    else a = S().gallery[+id.slice(1)];
    if (!a) { painting = false; next(); return; }
    KK.paintCake(j, a, o, function () { j.classList.add('ok'); painting = false; next(); });
  }
  const CARD = [[{ id: 51, x: 196, y: 226 }, { id: 51, x: 404, y: 228 }, { id: 51, x: 300, y: 292 }], [{ id: 0, x: 286, y: 182 }, { id: 0, x: 322, y: 188 }], [{ id: 0, x: 258, y: 218 }, { id: 4, x: 300, y: 206 }, { id: 0, x: 342, y: 220 }], [{ id: 43, x: 222, y: 208 }, { id: 42, x: 252, y: 244 }]];
  const io = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); } }); next(); }, { rootMargin: '200px' }) : null;
  function paint(root) { Array.prototype.forEach.call(root.querySelectorAll('canvas[data-cake]'), function (c) { if (io) io.observe(c); else queue.push(c); }); next(); }

  KK.header = function () {
    const s = S();
    put($('header'), '<div class="hrow">' + B('home', null, '🏠', 'round', lab('Koti')) + '<div class="brand"><span>' + I('🧁') + '</span> Pikku Kakkula</div></div><div class="hrow"><div class="coins" aria-label="' + s.coins + ' kolikkoa">🪙 ' + s.coins + '</div>' + B('settings', null, '⚙️', 'round', lab('Asetukset')) + '</div>');
  };
  function room() {
    const s = S();
    return '<div class="room">' + img('img/room_' + s.wall + '.jpg', 'bg') + '<div class="atcounter">' + baker(s.avatar) + '</div><div class="sign">' + s.logo + ' PIKKU KAKKULA</div></div>';
  }
  KK.views = {
    home: function () {
      const s = S(), app = $('app');
      put(app, '<section class="homehero"><div class="intro"><div class="eyebrow">OMA PIENI LEIPOMOSI</div><h1>Hyvää päivää,<br>pikkuleipuri!</h1><p>Leivo, koristele ja tarjoile.<br>Millaisen kakun leivot tänään?</p><div class="row">' +
        B('chooseMode', null, s.active ? '▶ Jatka kakkuasi' : '🥣 Aloitetaan leipominen', 'primary big') + B('chooseBaker', null, '👩‍🍳', 'big', lab('Valitse leipuri')) + '</div></div><div class="scene">' + room() + '</div></section>' +
        '<div class="sectionhead" id="cakes"><h2>Valitse kakkusi</h2><span class="small">Neljä tapaa leipoa</span></div><div class="cakegrid">' +
        KK.TYPES.map(function (t, i) { return B('start', i, '<span class="num">' + (i + 1) + '</span><span class="drawing" style="background:' + t.bg + '">' + cake('c' + i) + '</span><span class="label">' + t.name + '</span><span class="small">' + t.desc + '</span>', 'cakecard'); }).join('') + '</div><div class="navtiles">' +
        B('go', 'book', '<span class="icon">📖</span><span>Juhlakirja<span class="small">' + s.completed.length + ' / 30 tilausta</span></span>') + B('go', 'shop', '<span class="icon">🛍️</span><span>Tarvikekauppa<span class="small">Koristeita ja välineitä</span></span>') +
        B('freeMenu', null, '<span class="icon">🎨</span><span>Vapaa leivonta<span class="small">Sinä päätät kaiken</span></span>') + B('go', 'gallery', '<span class="icon">🖼️</span><span>Kakkualbumi<span class="small">' + s.gallery.length + ' omaa kakkua</span></span>') +
        '</div><div class="footer"><span>Oma tahti · Kuvalliset ohjeet · Rajattomasti kokeiluja</span>' + (window.KK_INLINE ? '<span>Every Era Games</span>' : B('exportGame', null, '⬇ Lataa peli · Every Era Games', 'link')) + '</div>');
    },
    game: function () {
      const s = S(), a = s.active, app = $('app'); if (!a) { KK.act.home(); return; }
      const o = a.order, step = a.step;
      if (!$('bench')) {
        app.kkHtml = null;
        app.innerHTML = '<div class="game"><div class="gamehead" id="gamehead"></div><div class="workbench loading" id="bench"><div id="benchui"></div></div><div class="under" id="under"></div><aside class="order panel" id="order"></aside><aside class="side" id="side"></aside></div>';
        KK.stage.reset();
      }
      const bench = $('bench');
      bench.style.backgroundImage = 'url("' + KK.asset('img/bench_' + s.wall + '.jpg') + '")';
      put($('gamehead'), '<div class="title"><div class="eyebrow">' + (a.free ? 'VAPAA LEIVONTA' : KK.TYPES[a.type].name.toUpperCase()) + '</div><h2>' + KK.STAGETEXT[step] + '</h2></div><div class="steps">' + KK.STAGES.map(function (e, i) { return '<span class="step ' + (i === step ? 'active' : i < step ? 'past' : '') + '" role="img" aria-label="' + KK.STAGETEXT[i] + '">' + (i < step ? '✓' : e) + '</span>'; }).join('') + '</div>' + B('sayStep', null, '🔊', 'round', lab('Kuuntele ohje')));
      const big = bigAction(a);
      bench.classList.toggle('hasaction', !!big); put($('benchui'), big);
      put($('under'), under(a)); put($('order'), order(a, o));
      const side = $('side'), old = side.querySelector('.tabs'), sx = old ? old.scrollLeft : 0;
      if (put(side, step === 6 ? palette(a) : '<div class="hint">' + KK.STAGEHINT[step] + '</div>')) { const t = side.querySelector('.tabs'); if (t) { t.scrollLeft = sx; reveal(t); } }
      KK.stage.mount(bench);
      const cv = $('cakeCanvas'); cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', step === 6 ? 'Kakku. Napauta kohtaa, johon haluat koristeen.' : KK.STAGETEXT[step]);
    },
    shop: function () {
      const s = S(), tab = KK.shopTab, pack = tab < 10 ? KK.packIds(tab) : [], app = $('app'), old = app.querySelector('.tabs'), sx = old ? old.scrollLeft : 0;
      put(app, '<div class="sectionhead"><div><div class="eyebrow">OMA KOKOELMASI · ' + s.owned.length + ' / 60</div><h2>Tarvikekauppa</h2></div>' + B('home', null, '🏠 Leipomoon') + '</div><p class="small">Ostos säilyy käytössä aina. Kolme kolikkoa jokaisesta tilauksesta.</p><div class="tabs">' +
        KK.GROUPS.map(function (g, i) { return B('shopTab', i, g[0] + ' ' + g[1], sel(tab === i)); }).join('') + B('shopTab', 10, '🥣 Välineet', sel(tab === 10)) + '</div>' + (s.gift ? '<p>' + B('giftMenu', null, '🎁 Sinulla on lahja valittavana!', 'pink') + '</p>' : '') + '<div class="shopgrid">' +
        (tab < 10 ? KK.DECOS.filter(function (d) { return d.group === tab; }).map(function (d) { const own = s.owned.includes(d.id); return '<div class="shopitem"><span class="icon">' + d.emoji + '</span><strong>' + d.name + '</strong>' + B('buyAsk', 'deco:' + d.id, own ? '✓ Oma' : '🪙 3 · Osta', !own && s.coins >= 3 ? 'primary' : '', (own ? 'disabled ' : '') + 'aria-label="' + d.name + (own ? ', oma' : ', osta, 3 kolikkoa') + '"') + '</div>'; }).join('')
          : KK.EQUIPMENT.map(function (q) { const own = s.tools.includes(q[0]); return '<div class="shopitem"><span class="icon">' + I(q[1]) + '</span><strong>' + q[2] + '</strong>' + B('buyAsk', 'tool:' + q[0], own ? '✓ Oma' : '🪙 9 · Osta', !own && s.coins >= 9 ? 'primary' : '', (own ? 'disabled ' : '') + 'aria-label="' + q[2] + (own ? ', oma' : ', osta, 9 kolikkoa') + '"') + '</div>'; }).join('')) + '</div>' +
        (tab < 10 ? '<div class="panel packrow"><span class="icon">🎁</span><div class="grow"><strong>Kolmen koristeen paketti</strong><p class="small">' + (pack.map(function (id) { return KK.DECOS[id].emoji + ' ' + KK.DECOS[id].name; }).join(' · ') || 'Koko kokoelma on jo sinun!') + '</p></div>' + B('buyAsk', 'pack:' + tab, '🪙 6 · Osta', '', pack.length < 3 ? 'disabled' : '') + '</div>' : ''));
      const t = app.querySelector('.tabs'); if (t) { t.scrollLeft = sx; reveal(t); }
    },
    book: function () {
      const done = S().completed;
      put($('app'), '<div class="sectionhead"><div><div class="eyebrow">30 JUHLATILAUSTA</div><h2>Juhlakirja</h2></div>' + B('home', null, '🏠 Leipomoon') + '</div><div class="hint">Valitse juhla ja kakku. Saat tehdä tilaukset omassa järjestyksessäsi.</div><div class="partygrid">' +
        KK.PARTIES.map(function (p, i) { return '<section class="panel"><h3>' + p[0] + ' ' + p[1] + '</h3><div class="levelgrid">' + [0, 1, 2, 3, 4].map(function (j) { const id = i * 5 + j, t = KK.missionType(id), ok = done.includes(id); return B('mission', id, '<span class="icon">' + (ok ? '✓' : I(KK.TYPES[t].icon)) + '</span><span>' + (j + 1) + '</span><span class="sr"> ' + KK.TYPES[t].name + (ok ? ', valmis' : '') + '</span>', sel(ok)); }).join('') + '</div></section>'; }).join('') + '</div>');
    },
    gallery: function () {
      const l = S().gallery;
      put($('app'), '<div class="sectionhead"><div><div class="eyebrow">OMIN KÄSIN TEHTY</div><h2>Kakkualbumi</h2></div>' + B('home', null, '🏠 Leipomoon') + '</div>' + (!l.length ? '<div class="panel center empty"><div class="huge">🖼️</div><h2>Ensimmäinen kakku odottaa!</h2><p>Valmiit kakut tallentuvat tänne.</p>' + B('home', null, '🥣 Leivotaan', 'primary') + '</div>'
        : '<div class="gallery">' + l.map(function (a, i) { return '<div class="panel">' + cake('g' + i, 420, 273) + '<strong>' + KK.TYPES[a.type].name + '</strong><p class="small">' + a.date + '</p>' + B('galleryCake', i, '🔍 Katso') + '</div>'; }).join('') + '</div>'));
    }
  };
  function reveal(t) { const s = t.querySelector('.selected'); if (!s) return; const l = s.offsetLeft - t.offsetLeft; if (l < t.scrollLeft) t.scrollLeft = l - 8; else if (l + s.offsetWidth > t.scrollLeft + t.clientWidth) t.scrollLeft = l + s.offsetWidth - t.clientWidth + 8; }

  function bigAction(a) {
    const T = S().tools;
    if (a.step === 3) { const ready = a.bakeAt && Date.now() - a.bakeAt >= KK.BAKE_MS; return B('bakeAction', null, !a.bakeAt ? '🔥 Uuni päälle' : ready ? '🧤 Ota kakku' : '⏳ Kakku kohoaa…', 'bigaction primary', a.bakeAt && !ready ? 'disabled' : ''); }
    if (a.step === 4) return B('assemble', null, a.type === 0 ? '🙃 Kumoa kakku' : !a.fill ? '🍓 Levitä täyte' : a.type === 1 && a.layers < 3 && T.includes('tiers') ? '🎂 Lisää kerros' : '🎂 Kokoa kakku', 'bigaction primary');
    if (a.step === 5) return B('advance', null, '🖌️ Levitä kuorrutus', 'bigaction primary');
    return '';
  }
  const swatches = function (act, list, cur) { return '<div class="colors">' + list.map(function (c) { return B(act, c[0], '', 'swatch ' + sel(cur === c[0]), 'style="background:' + c[0] + '" ' + lab(c[1])); }).join('') + '</div>'; };
  function under(a) {
    const T = S().tools;
    if (a.step === 0) return '<div class="ingredients">' + KK.INGREDIENTS.map(function (q, i) { const on = a.ingredients.includes(i); return B('ingredient', i, '<span class="icon">' + (on ? '✓' : q[0]) + '</span><span>' + q[1] + '</span>' + (i === 1 && a.cracked && !on ? '<span class="small">Napauta vielä</span>' : ''), sel(on)); }).join('') + '</div>' + (a.ingredients.length === 4 ? '<div class="row center">' + B('advance', null, '🥣 Sekoittamaan', 'primary') + '</div>' : '');
    if (a.step === 1) return '<div class="progress"><span style="width:' + Math.min(100, a.mix / 8 * 100) + '%"></span></div><div class="row center">' + B('mix', null, '🥣 ' + (a.mix >= 8 ? 'Taikina valmis' : 'Sekoita'), a.mix >= 8 ? '' : 'primary') + (a.mix >= 8 ? B('advance', null, '✓ Vuokaan', 'primary') : '') + B('flavor', null, KK.FLAVORS[a.flavor].join(' '), '', 'aria-label="Maku: ' + KK.FLAVORS[a.flavor][1] + '"') + '</div>';
    if (a.step === 2) return '<div class="row center">' + [0].concat(T.includes('heart') ? [1] : [], T.includes('star') ? [2] : []).map(function (i) { return B('mold', i, KK.MOLDS[i].join(' '), sel(a.mold === i)); }).join('') + B('moldAction', null, !a.greased ? '🧈 Voitele' : !a.poured ? '🥣 Kaada taikina' : '🔥 Paistamaan', 'primary') + '</div>';
    if (a.step === 3) return '<div class="row center"><span class="hint">Valitse tarjoilulautasen väri.</span>' + swatches('plate', KK.COLORS.slice(0, 4), a.plate) + '</div>';
    if (a.step === 4) return a.type === 0 ? '<div class="hint center">Käännä vuoka, niin kakku irtoaa.</div>' : '<div class="row center">' + KK.FILLINGS.map(function (f, i) { return B('filling', i, f.join(' '), sel((a.filling || 0) === i)); }).join('') + '</div>';
    if (a.step === 5) return '<div class="row center">' + swatches('color', KK.COLORS, a.color) + '</div>';
    const t = KK.tool, d = KK.DECOS[KK.selected];
    return '<div class="row tools">' + B('undo', null, '↩ Peru', '', (a.history.length ? '' : 'disabled ') + 'aria-label="Peru edellinen"') + B('tool', 'erase', '🧽 Poista', sel(t === 'erase')) + B('rotate', null, '🔄 Käännä', '', 'aria-label="Käännä kakku"') + B('recolor', null, '🎨 Väri') + B('serve', null, a.free ? '📸 Valmis kakku' : '🎁 Tarjoile', 'primary') + '</div><div class="hint">' +
      (t === 'erase' ? 'Napauta poistettavaa koristetta.' : t === 'deco' ? 'Valittuna ' + d.emoji + ' ' + d.name + '. Napauta kakussa haluamaasi kohtaa. Voit vetää koristeita.' : 'Napauta tai piirrä kakun pinnalle.') + '</div>';
  }
  function order(a, o) {
    return '<div class="customer">' + (o ? customer(o.face) : baker(S().avatar)) + '<div class="bubble"><strong>' + (a.free ? 'Oma kakkusi' : o.customer + ' tilaa') + '</strong><span>' + (a.free ? 'Sinä olet suunnittelija!' : KK.TYPES[a.type].name) + '</span></div>' + B('sayOrder', null, '🔊', 'round', lab('Kuuntele tilaus')) + '</div>' +
      (o ? '<div class="hint">' + KK.MODEHINT[o.mode] + '</div><div class="goals">' + KK.checks(a).map(function (q) { return '<div class="goal ' + (q.ok ? 'done' : '') + '">' + (q.swatch ? '<span class="dot" style="background:' + q.swatch + '"></span>' : '<span class="icon">' + q.icon + '</span>') + '<span' + (q.say ? ' class="seq" role="img" aria-label="' + q.say + '"' : '') + '>' + q.label + '</span><span class="mark" role="img" aria-label="' + (q.ok ? 'valmis' : 'puuttuu') + '">' + (q.ok ? '✓' : '○') + '</span></div>'; }).join('') + '</div>'
        : '<p class="small">Kokeile värejä ja koristeita. Tallenna valmis kakku omaan albumiisi.</p>');
  }
  function palette(a) {
    const s = S(), cat = KK.category, t = KK.tool; let ids;
    if (cat === -1) ids = (a.order ? [a.order.id, a.order.other].concat(s.owned.slice(0, 4)) : s.owned.slice(0, 6)).filter(function (x, i, l) { return l.indexOf(x) === i; });
    else ids = s.owned.filter(function (id) { return KK.DECOS[id].group === cat; });
    return '<div class="panel palettebox"><div class="toolrow">' + B('tool', 'deco', '🍓', sel(t === 'deco'), lab('Koristeet')) + B('tool', 'rose', I('#rose'), sel(t === 'rose'), lab('Pursota ruusu')) + B('tool', 'sprinkle', I('#sprinkle'), sel(t === 'sprinkle'), lab('Strösselit')) + B('tool', 'paint', '🖌️', sel(t === 'paint'), lab('Maalaa')) + (s.tools.includes('nozzle') ? B('tool', 'star', I('#nozzle'), sel(t === 'star'), lab('Tähtisuutin')) : '') + '</div>' +
      (t === 'deco' || t === 'erase' ? '<div class="tabs">' + B('category', -1, a.free ? '⭐ Suosikit' : '📋 Tilaus', sel(cat === -1)) + KK.GROUPS.map(function (g, i) { return B('category', i, g[0], sel(cat === i), lab(g[1])); }).join('') + '</div><div class="palette">' +
        (ids.map(function (id) { const d = KK.DECOS[id]; return B('pickDeco', id, '<span class="icon">' + d.emoji + '</span><span class="small">' + d.name + '</span>', sel(KK.selected === id)); }).join('') || '<p class="small">Tästä kokoelmasta löydät koristeita kaupasta.</p>') + '</div>'
        : '<p class="small">Valitse väri ja koristele kakun pintaa.</p>' + swatches('paintColor', KK.COLORS, a.paintColor || '#eea7b2')) + '</div>';
  }

  /* ------------------------------------------------ ikkunat */
  let before = null;
  KK.modal = function (html, cls) {
    const o = $('overlay'), open = !!o.firstChild; if (!open) before = document.activeElement;
    const sc = open && o.querySelector('.modal').scrollTop;
    o.innerHTML = '<div class="modalback"><section class="modal ' + (cls || '') + '" role="dialog" aria-modal="true">' + ui(html) + '</section></div>'; paint(o);
    $('root').setAttribute('aria-hidden', 'true'); const h = o.querySelector('h2'); if (h) { h.id = 'mh'; o.querySelector('.modal').setAttribute('aria-labelledby', 'mh'); }
    if (open) o.querySelector('.modal').scrollTop = sc; const b = o.querySelector('button.primary') || o.querySelector('button'); if (b) b.focus({ preventScroll: true });
  };
  KK.closeModal = function () { $('overlay').innerHTML = ''; $('root').removeAttribute('aria-hidden'); if (before && before.isConnected) before.focus({ preventScroll: true }); before = null; };
  document.addEventListener('keydown', function (e) {
    const m = document.querySelector('.modal'); if (!m || e.key !== 'Tab') return; const f = m.querySelectorAll('button:not([disabled])'); if (!f.length) return;
    const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  const mid = function (h) { return '<div class="row center">' + h + '</div>'; };
  KK.B = B; KK.mid = mid; KK.cakePic = cake; KK.cakeIcon = I;
  KK.confetti = function () { let h = ''; for (let i = 0; i < 26; i++) h += '<b style="left:' + (i * 37 % 100) + '%;background:' + KK.COLORS[i % 6][0] + ';animation-delay:' + (i % 9) * .12 + 's;animation-duration:' + (2 + (i % 5) * .3) + 's"></b>'; return '<div class="confetti" aria-hidden="true">' + h + '</div>'; };
  KK.modals = {
    baker: function () {
      const s = S();
      KK.modal('<h2>Valitse leipurisi</h2><div class="avatargrid">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return B('avatar', i, baker(i), sel(s.avatar === i), 'aria-label="Leipuri ' + (i + 1) + '"'); }).join('') + '</div><p>Leipomon tunnus</p>' + mid(KK.LOGOS.map(function (e, i) { return B('logo', i, '<span class="icon">' + e + '</span>', sel(s.logo === e), 'aria-label="Tunnus ' + (i + 1) + '"'); }).join('')) + '<p>Esiliinan väri</p>' + mid(KK.APRONS.map(function (c, i) { return B('apron', i, '', 'swatch ' + sel(s.apron === c), 'style="background:' + c + '" aria-label="Esiliina ' + (i + 1) + '"'); }).join('')) + '<div class="space"></div>' + mid(B('closeRender', null, '✓ Valmis', 'primary')));
    },
    settings: function () {
      const s = S();
      KK.modal('<h2>Oma pelitapa</h2><p>Vaikeustaso vaikuttaa seuraavaan tilaukseen.</p>' + mid(B('difficulty', 0, '🌱 Avustettu', sel(!s.difficulty)) + B('difficulty', 1, '🌳 Tarkempi', sel(s.difficulty))) + '<div class="space"></div>' + mid(B('toggle', 'sound', (s.sound ? '🔊' : '🔇') + ' Äänet', sel(s.sound), 'aria-pressed="' + !!s.sound + '"') + B('toggle', 'voice', (s.voice ? '🗣️' : '🤫') + ' Puhe', sel(s.voice), 'aria-pressed="' + !!s.voice + '"')) +
        '<p>Napauta ohjetta, niin kuulet sen. Puhe käyttää laitteen suomenkielistä puheääntä. Edistyminen säilyy tässä selaimessa.</p>' + mid(B('downloadSave', null, '💾 Lataa varmuuskopio')) + '<div class="space"></div>' + mid(B('closeRender', null, '✓ Takaisin peliin', 'primary')));
    },
    free: function () { KK.modal('<h2>🎨 Vapaa leivonta</h2><p>Valitse kakku. Saat koristella sen aivan itse.</p><div class="freegrid">' + KK.TYPES.map(function (t, i) { return B('startFree', i, '<span class="icon">' + I(t.icon) + '</span><span>' + t.name + '</span>'); }).join('') + '</div><div class="space"></div>' + mid(B('close', null, '↩ Takaisin'))); }
  };
  let tt; KK.toast = function (t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(function () { e.hidden = true; }, 3000); };
})();
