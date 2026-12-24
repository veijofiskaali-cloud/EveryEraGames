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
  const put = KK.put = function (el, html) { if (!el || el.kkHtml === html) return false; el.kkHtml = html; el.innerHTML = ui(html); paint(el); return true; };

  /* nappi: toiminto, arvo, sisältö, luokka, muut attribuutit */
  const B = function (act, val, html, cls, more) { return '<button type="button" data-act="' + act + '"' + (val === null || val === undefined ? '' : ' data-val="' + val + '"') + (cls ? ' class="' + cls + '"' : '') + (more ? ' ' + more : '') + '>' + html + '</button>'; };
  const lab = function (t) { return 'aria-label="' + t + '" title="' + t + '"'; };
  const sel = function (b) { return b ? 'selected' : ''; };
  const img = function (p, cls) { return '<img alt="" draggable="false" class="' + (cls || '') + '" src="' + KK.asset(p) + '">'; };
  const baker = function (i, ap) { return '<span class="bust" aria-hidden="true">' + img('img/apron_' + (ap === undefined ? Math.max(0, KK.APRONS.indexOf(S().apron)) : ap) + '.png') + img('img/baker_' + i % 8 + '.png') + '</span>'; };
  const customer = function (i, glad) { return '<span class="bust" aria-hidden="true">' + img('img/' + (glad ? 'custh_' : 'cust_') + i + '.png') + '</span>'; };
  const cake = function (id, w, h) { return '<canvas class="cakepic" data-cake="' + id + '" width="' + (w || 480) + '" height="' + (h || 312) + '" role="img" aria-label="Kakku"></canvas>'; };
  const card = function (t) { return img('img/card_' + KK.TYPES[t].key + '.png', 'card'); };
  const ic = function (k) { return k[0] === '#' ? I(k) : k; };
  const coinTag = function (n) { return '<span class="price">🪙 ' + n + '</span>'; };

  /* Kakkukuvat piirretään vuorotellen, jotta kuvamuisti pysyy pienenä */
  const queue = []; let painting = false;
  function next() {
    if (painting) return; let j; do j = queue.shift(); while (j && !j.isConnected); if (!j) return;
    painting = true; const id = j.getAttribute('data-cake'), a = id === 'active' ? S().active : S().gallery[+id.slice(1)];
    if (!a) { painting = false; next(); return; }
    KK.paintCake(j, id === 'active' ? a : KK.albumCake(a), {}, function () { j.classList.add('ok'); painting = false; next(); });
  }
  function paint(root) { Array.prototype.forEach.call(root.querySelectorAll('canvas[data-cake]'), function (c) { queue.push(c); }); next(); }

  KK.header = function () {
    const s = S();
    put($('header'), '<div class="hrow">' + B('home', null, '🏠', 'round', lab('Koti')) + '<div class="brand"><span>' + I('🧁') + '</span><b>Pikku Kakkula</b></div></div><div class="hrow">' + B('newCake', null, '🎂 Uusi kakku', 'primary newcake') + B('go', 'shop', '🪙 ' + s.coins, 'coins', 'aria-label="' + s.coins + ' kolikkoa, kauppaan"') + B('settings', null, '⚙️', 'round', lab('Asetukset')) + '</div>');
  };
  function room() {
    const s = S();
    return '<div class="room">' + img('img/room_' + s.wall + '.jpg', 'bg') + (KK.has('tip') ? img('img/tip.png', 'tipjar') : '') + '<div class="atcounter">' + baker(s.avatar) + '</div><div class="sign">' + s.logo + ' PIKKU KAKKULA</div></div>';
  }
  const back = function () { return B('home', null, '🏠 Leipomoon'); };
  const title = function (eye, h, right) { return '<div class="sectionhead"><div><div class="eyebrow">' + eye + '</div><h2>' + h + '</h2></div>' + (right || back()) + '</div>'; };
  const lockTag = function (t) { const l = KK.lock(t); return l === 'full' ? '<span class="tag lock">🔒</span>' : l === 'coins' ? '<span class="tag">🪙 ' + KK.TYPES[t].cost + '</span>' : ''; };
  const cakeCard = function (t, act) { const q = KK.TYPES[t], l = KK.lock(t); return B(act || 'pickCake', t, '<span class="drawing" style="background:' + q.bg + '">' + card(t) + '</span>' + lockTag(t) + '<span class="label">' + q.name + '</span><span class="small">' + q.desc + '</span>', 'cakecard' + (l === 'ok' ? '' : ' locked'), 'aria-label="' + q.name + (l === 'full' ? ', täysversiossa' : l === 'coins' ? ', ' + q.cost + ' kolikkoa' : '') + '"'); };
  function wish(o) {
    /* toive kuvina: ikä numerokynttilänä, pieni määrä toistettuina koristeina */
    const e = KK.DECOS[o.id].emoji;
    return o.mode === 'birthday' ? '🎂 ' + (o.count <= 9 ? I('#can_n' + o.count) : o.count) : o.mode === 'topper' ? I('#top_' + o.top) : o.mode === 'sprinkle' ? I('#sprinkle') : o.count > 3 ? e + ' × ' + o.count : new Array(o.count + 1).join(e);
  }

  KK.views = {
    home: function () {
      const s = S(), app = $('app');
      put(app, '<section class="homehero"><div class="intro"><div class="eyebrow">OMA PIENI LEIPOMOSI</div><h1>Hyvää päivää,<br>pikkuleipuri!</h1><p>Leivo, koristele ja tarjoile.<br>Millaisen kakun leivot tänään?</p><div class="row">' +
        (s.active ? B('go', 'game', '▶ Jatka kakkuasi', 'primary big') : B('newCake', null, '🥣 Aloitetaan leipominen', 'primary big')) + B('chooseBaker', null, baker(s.avatar), 'bakerbtn', lab('Valitse leipuri')) + '</div></div><div class="scene">' + room() + '</div></section>' +
        '<div class="sectionhead" id="orders"><h2>Asiakkaat odottavat</h2><span class="small">Leivo ja ansaitse kolikoita</span></div><div class="waiting">' +
        KK.fillWaiting().map(function (w, i) { return B('serveWho', i, customer(w.order.face) + '<span class="want"><strong>' + w.order.customer + '</strong>' + card(w.type) + '<span class="wish">' + wish(w.order) + '</span></span>', 'guestcard', 'aria-label="' + w.order.customer + ' tilaa: ' + KK.TYPES[w.type].name + '"'); }).join('') + '</div><div class="navtiles">' +
        B('partyMenu', null, '<span class="icon">🎂</span><span>Synttärijuhlat<span class="small">Kynttilät ja laulu</span></span>', 'pink') + B('go', 'shop', '<span class="icon">🛍️</span><span>Kauppa<span class="small">Kolikoilla uutta</span></span>') +
        B('go', 'gallery', '<span class="icon">🖼️</span><span>Kakkualbumi<span class="small">' + s.gallery.length + (s.gallery.length === 1 ? ' oma kakku' : ' omaa kakkua') + '</span></span>') + B('go', 'friends', '<span class="icon">❤️</span><span>Ystävät<span class="small">' + Object.keys(s.hearts).length + ' / ' + KK.WHO.length + '</span></span>') +
        B('go', 'book', '<span class="icon">📖</span><span>Juhlakirja<span class="small">' + s.completed.length + ' / ' + KK.PARTIES.length * 5 + ' tilausta</span></span>') + B('go', 'full', '<span class="icon">' + (KK.full() ? '🏆' : '✨') + '</span><span>' + (KK.full() ? 'Täysversio' : 'Erikoiskakut') + '<span class="small">' + (KK.full() ? 'Kaikki on auki' : '12 upeaa kakkua') + '</span></span>') +
        '</div>' + (s.gift ? '<p class="center giftrow">' + B('giftMenu', null, '🎁 Sinulla on lahja valittavana!', 'pink') + '</p>' : '') + '<div class="footer"><span>Oma tahti · Kuvalliset ohjeet · Rajattomasti kokeiluja</span>' + (window.KK_INLINE || KK.iap.native ? '<span>Every Era Games</span>' : B('exportAsk', null, '⬇ Lataa peli · Every Era Games', 'link')) + '</div>');
    },
    cakes: function () {
      const grid = function (f) { return '<div class="cakegrid">' + KK.TYPES.map(function (t, i) { return f(t) ? cakeCard(i) : ''; }).join('') + '</div>'; };
      put($('app'), title('UUSI KAKKU', 'Valitse kakkusi') + grid(function (t) { return !t.pack; }) + KK.PACKS.map(function (p) { return '<div class="sectionhead"><h2>' + p[1] + '</h2></div>' + grid(function (t) { return t.pack === p[0]; }); }).join(''));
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
      put($('gamehead'), '<div class="title"><div class="eyebrow">' + (a.free ? 'OMA KAKKU' : KK.TYPES[a.type].name.toUpperCase()) + '</div><h2>' + KK.STAGETEXT[step] + '</h2></div><div class="steps">' + KK.STAGES.map(function (e, i) { return '<span class="step ' + (i === step ? 'active' : i < step ? 'past' : '') + '" role="img" aria-label="' + KK.STAGETEXT[i] + '">' + (i < step ? '✓' : e) + '</span>'; }).join('') + '</div>' + B('sayStep', null, '🔊', 'round', lab('Kuuntele ohje')));
      const big = bigAction(a);
      bench.classList.toggle('hasaction', !!big); put($('benchui'), big);
      put($('under'), under(a)); put($('order'), order(a, o));
      const side = $('side'), old = side.querySelector('.tabs'), sx = old ? old.scrollLeft : 0;
      if (put(side, step === 6 ? palette(a) : '<div class="hint">' + (step === 4 && KK.TYPES[a.type].special ? 'Levitä täyte. Sitten kakku saa muotonsa.' : KK.STAGEHINT[step]) + '</div>')) { const t = side.querySelector('.tabs'); if (t) { t.scrollLeft = sx; reveal(t); } }
      KK.stage.mount(bench);
      const cv = $('cakeCanvas'); cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', step === 6 ? 'Kakku. Napauta kohtaa, johon haluat koristeen.' : KK.STAGETEXT[step]);
    },
    shop: function () {
      const s = S(), tab = KK.SHOP.filter(function (t) { return t.id === KK.shopTab; })[0] || KK.SHOP[0], grp = KK.shopGroup, app = $('app'), pack = KK.packIds(grp);
      const buy = function (kind, id, name, cost, own, extra) { return B('buyAsk', kind + ':' + id, own ? '✓ Oma' : '🪙 ' + cost, !own && s.coins >= cost ? 'primary' : '', (own ? 'disabled ' : '') + 'aria-label="' + name + (own ? ', oma' : ', osta, ' + cost + ' kolikkoa') + '"') + (extra || ''); };
      let h = title('KAUPPA', tab.name, '<div class="purse">🪙 ' + s.coins + '</div>') + '<div class="shoptabs">' + KK.SHOP.map(function (t) { return B('shopTab', t.id, '<span class="icon">' + t.icon + '</span><span class="small">' + t.name + '</span>', sel(t === tab)); }).join('') + '</div>';
      if (tab.id === 'decos') h += '<div class="tabs">' + KK.GROUPS.map(function (g, i) { return B('shopGroup', i, g[0] + ' ' + g[1], sel(grp === i)); }).join('') + '</div><div class="shopgrid">' + KK.DECOS.filter(function (d) { return d.group === grp; }).map(function (d) { return '<div class="shopitem"><span class="icon">' + d.emoji + '</span><strong>' + d.name + '</strong>' + buy('deco', d.id, d.name, 3, s.owned.includes(d.id)) + '</div>'; }).join('') + '</div><div class="panel packrow"><span class="icon">🎁</span><div class="grow"><strong>Kolmen koristeen paketti</strong><p class="small">' + (pack.map(function (id) { return KK.DECOS[id].emoji + ' ' + KK.DECOS[id].name; }).join(' · ') || 'Koko kokoelma on jo sinun!') + '</p></div>' + B('buyAsk', 'pack:' + grp, '🪙 6 · Osta', '', pack.length < 3 ? 'disabled' : '') + '</div>';
      else h += '<div class="shopgrid">' + (tab.id === 'bakery' ? theme('wall0', 0, 'Alkuperäinen leipomo') : '') + tab.goods.map(function (q) { const own = s.tools.includes(q[0]), w = /^wall(\d)$/.exec(q[0]); return w && own ? theme(q[0], +w[1], q[2]) : '<div class="shopitem">' + goodPic(q[1]) + '<strong>' + q[2] + '</strong>' + buy('good', q[0], q[2], q[3], own) + '</div>'; }).join('') + '</div>' + (tab.id === 'cakes' ? '<div class="panel packrow">' + '<span class="icon">✨</span><div class="grow"><strong>Erikoiskakut</strong><p class="small">' + (KK.full() ? 'Kaikki 12 erikoiskakkua ovat auki!' : 'Pupu, dino, raketti, prinsessa ja monta muuta.') + '</p></div>' + B('go', 'full', 'Katso', 'pink') + '</div>' : '');
      if (put(app, h)) { const t = app.querySelector('.tabs'); if (t) reveal(t); }
    },
    full: function () {
      const f = KK.full();
      put($('app'), title(f ? 'TÄYSVERSIO ON KÄYTÖSSÄ' : 'TÄYSVERSIO', f ? 'Kaikki kakut ovat auki!' : '12 erikoiskakkua') + KK.PACKS.map(function (p) { return '<div class="packline panel"><h3>' + p[1] + '</h3><div class="packcakes">' + KK.TYPES.map(function (t, i) { return t.pack === p[0] ? B('peekCake', i, card(i) + '<span>' + t.name + '</span>', '', 'style="background:' + t.bg + '"') : ''; }).join('') + '</div></div>'; }).join('') +
        '<div class="panel adults"><div class="grow"><strong>🔒 Aikuisille</strong><p class="small">' + (f ? 'Kiitos! Täysversio on avattu tällä laitteella.' : 'Yksi kertaostos avaa kaikki 12 kakkua pysyvästi. Ei tilausta, ei mainoksia. Perusleipomo on aina ilmainen.') + '</p></div>' + (f ? '' : B('buyFull', null, 'Avaa täysversio', 'primary')) + B('restore', null, 'Palauta ostokset') + '</div>');
    },
    friends: function () {
      const h = S().hearts;
      put($('app'), title(Object.keys(h).length + ' / ' + KK.WHO.length + ' YSTÄVÄÄ', 'Ystävät') + '<div class="friends">' + KK.WHO.map(function (w, i) { const n = h[i] || 0; return B('friend', i, customer(i) + '<strong>' + (n ? w.name : '?') + '</strong><span class="hearts">' + (n ? '❤️ ' + n : '<span class="small">Ei vielä tavattu</span>') + '</span>', 'friend' + (n ? '' : ' unmet'), n ? '' : 'aria-label="Tuntematon asiakas"'); }).join('') + '</div>');
    },
    book: function () {
      const done = S().completed;
      put($('app'), title(KK.PARTIES.length * 5 + ' JUHLATILAUSTA', 'Juhlakirja') + '<div class="hint">Valitse juhla ja kakku. Saat tehdä tilaukset omassa järjestyksessäsi.</div><div class="partygrid">' +
        KK.PARTIES.map(function (p, i) { return '<section class="panel"><h3>' + p[0] + ' ' + p[1] + '</h3><div class="levelgrid">' + [0, 1, 2, 3, 4].map(function (j) { const id = i * 5 + j, t = KK.missionType(id), ok = done.includes(id), l = KK.lock(t) !== 'ok'; return B('mission', id, '<span class="icon">' + (ok ? '✓' : I(KK.TYPES[t].icon)) + '</span><span>' + (l ? '🔒' : j + 1) + '</span><span class="sr"> ' + KK.TYPES[t].name + (ok ? ', valmis' : l ? ', täysversiossa' : '') + '</span>', sel(ok)); }).join('') + '</div></section>'; }).join('') + '</div>');
    },
    gallery: function () {
      const l = S().gallery;
      put($('app'), title('OMIN KÄSIN TEHTY', 'Kakkualbumi') + (!l.length ? '<div class="panel center empty"><div class="huge">🖼️</div><h2>Ensimmäinen kakku odottaa!</h2><p>Valmiit kakut tallentuvat tänne.</p>' + B('newCake', null, '🥣 Leivotaan', 'primary') + '</div>'
        : '<div class="gallery">' + l.map(function (a, i) { const p = KK.photos[a.id]; return B('galleryCake', i, '<img alt="" draggable="false" class="photo' + (p ? ' ok' : '') + '" data-photo="' + a.id + '" src="' + (p || 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=') + '"><strong>' + (a.party ? '🎉 ' : '') + KK.TYPES[a.type].name + '</strong><span class="small">' + a.date + '</span>', 'shot'); }).join('') + '</div>' + (l.length >= KK.ALBUM_MAX ? '<p class="small center">Albumissa on tilaa ' + KK.ALBUM_MAX + ' kakulle. Vanhin väistyy uuden tieltä.</p>' : '')));
      KK.fillThumbs();
    }
  };
  function goodPic(p) { const q = p.split(':'); return q[0] === 'color' ? '<span class="bigdot" style="background:' + KK.colorCss(q[1]) + '"></span>' : q[0] === 'img' ? img('img/' + q[1] + '.png', 'goodimg') : /^#sp_/.test(p) ? img('img/card_' + p.slice(4) + '.png', 'goodimg') : q[0] === 'room' ? img('img/roomt_' + q[1] + '.jpg', 'roomthumb') : '<span class="icon">' + ic(p) + '</span>'; }
  function theme(id, n, name) { const on = S().wall === n; return '<div class="shopitem ' + sel(on) + '">' + goodPic('room:' + n) + '<strong>' + name + '</strong>' + B('wall', n, on ? '✓ Käytössä' : 'Käytä', '', on ? 'disabled' : '') + '</div>'; }
  function reveal(t) { const s = t.querySelector('.selected'); if (!s) return; const l = s.offsetLeft - t.offsetLeft; if (l < t.scrollLeft) t.scrollLeft = l - 8; else if (l + s.offsetWidth > t.scrollLeft + t.clientWidth) t.scrollLeft = l + s.offsetWidth - t.clientWidth + 8; }

  function bigAction(a) {
    const T = S().tools, q = KK.TYPES[a.type];
    if (a.step === 3) { const ready = a.bakeAt && Date.now() - a.bakeAt >= KK.bakeMs(); return B('bakeAction', null, !a.bakeAt ? '🔥 Uuni päälle' : ready ? '🧤 Ota kakku' : '⏳ Kakku kohoaa…', 'bigaction primary', a.bakeAt && !ready ? 'disabled' : ''); }
    if (a.step === 4) return B('assemble', null, a.type === 0 ? '🙃 Kumoa kakku' : !a.fill ? '🍓 Levitä täyte' : q.special ? '✨ Tee ' + q.into : a.type === 1 && a.layers < 3 && T.includes('tiers') ? '🎂 Lisää kerros' : '🎂 Kokoa kakku', 'bigaction primary');
    if (a.step === 5) return B('advance', null, '🖌️ Levitä kuorrutus', 'bigaction primary');
    return '';
  }
  const swatches = function (act, list, cur) { return '<div class="colors">' + list.map(function (c) { return B(act, c[0], '', 'swatch ' + sel(cur === c[0]), 'style="background:' + KK.colorCss(c[0]) + '" ' + lab(c[1])); }).join('') + '</div>'; };
  const small = function (act, val, icon, text, cls, more) { return B(act, val, '<span class="icon">' + icon + '</span><span class="small">' + text + '</span>', 'tile ' + (cls || ''), more); };
  function under(a) {
    const T = S().tools, need = KK.mixNeed();
    if (a.step === 0) return '<div class="ingredients">' + KK.INGREDIENTS.map(function (q, i) { const on = a.ingredients.includes(i); return B('ingredient', i, '<span class="icon">' + (on ? '✓' : q[0]) + '</span><span>' + q[1] + '</span>' + (i === 1 && a.cracked && !on ? '<span class="small">Napauta vielä</span>' : ''), sel(on)); }).join('') + '</div>' + (a.ingredients.length === 4 ? '<div class="row center">' + B('advance', null, '🥣 Sekoittamaan', 'primary') + '</div>' : '');
    if (a.step === 1) return '<div class="progress"><span style="width:' + Math.min(100, a.mix / need * 100) + '%"></span></div><div class="row center">' + B('mix', null, '🥣 ' + (a.mix >= need ? 'Taikina valmis' : 'Sekoita'), a.mix >= need ? '' : 'primary') + (a.mix >= need ? B('advance', null, '✓ Vuokaan', 'primary') : '') + B('flavor', null, KK.FLAVORS[a.flavor].join(' '), '', 'aria-label="Maku: ' + KK.FLAVORS[a.flavor][1] + '"') + '</div>';
    if (a.step === 2) return '<div class="row center">' + (KK.TYPES[a.type].special ? [] : [0].concat(T.includes('heart') ? [1] : [], T.includes('star') ? [2] : [])).map(function (i) { return B('mold', i, KK.MOLDS[i].join(' '), sel(a.mold === i)); }).join('') + B('moldAction', null, !a.greased ? '🧈 Voitele' : !a.poured ? '🥣 Kaada taikina' : '🔥 Paistamaan', 'primary') + '</div>';
    if (a.step === 3) return '<div class="row center"><span class="hint">Valitse tarjoilulautasen väri.</span>' + swatches('plate', KK.COLORS.slice(0, 4), a.plate) + '</div>';
    if (a.step === 4) return a.type === 0 ? '<div class="hint center">Käännä vuoka, niin kakku irtoaa.</div>' : '<div class="row center">' + KK.FILLINGS.map(function (f, i) { return B('filling', i, f.join(' '), sel((a.filling || 0) === i)); }).join('') + '</div>';
    if (a.step === 5) return '<div class="row center">' + swatches('color', KK.ownColors(), a.color || (a.type ? KK.defaultColor(a.type) : null)) + '</div>';
    const t = KK.tool;
    return '<div class="row tools">' + small('undo', null, '↩', 'Peru', '', (a.history.length ? '' : 'disabled ') + 'aria-label="Peru edellinen"') + small('tool', 'erase', '🧽', 'Poista', sel(t === 'erase')) + (KK.TYPES[a.type].special ? '' : small('rotate', null, '🔄', 'Käännä', '', 'aria-label="Käännä kakku"')) + small('recolor', null, '🎨', 'Väri') + small('photo', null, '📸', 'Kuva', '', 'aria-label="Ota kuva kakusta"') + B('serve', null, a.free ? '✓ Valmis' : '🎁 Tarjoile', 'primary big') + '</div><div class="hint">' +
      (t === 'erase' ? 'Napauta poistettavaa koristetta.' : KK.isPiece(t) ? 'Valittuna ' + pieceName() + '. Napauta kakkua. Koristeita voi vetää.' : 'Napauta tai piirrä kakun pinnalle.') + '</div>';
  }
  function pieceName() {
    const t = KK.tool; if (t === 'deco') { const d = KK.DECOS[KK.selected]; return d.emoji + ' ' + d.name; }
    const l = t === 'topper' ? KK.TOPPERS : KK.CANDLES, k = t === 'topper' ? KK.topSel : KK.canSel, q = l.filter(function (x) { return x[0] === k; })[0]; return I('#' + (t === 'topper' ? 'top_' : 'can_') + k) + ' ' + (q ? q[1] : 'Numero ' + k[1]);
  }
  function order(a, o) {
    return '<div class="customer">' + (o ? customer(o.face) : baker(S().avatar)) + '<div class="bubble"><strong>' + (a.free ? 'Oma kakkusi' : o.customer) + '</strong><span>' + (a.free ? 'Sinä olet suunnittelija!' : KK.TYPES[a.type].name) + '</span></div>' + B('sayOrder', null, '🔊', 'round', lab('Kuuntele tilaus')) + '</div>' +
      (o ? '<div class="hint">' + KK.MODEHINT[o.mode] + '</div><div class="goals">' + KK.checks(a).map(goal).join('') + '</div>'
        : '<p class="small">Kokeile värejä ja koristeita. Valmis kakku menee albumiin.</p>');
  }
  /* Tavoite kuvina: kun tarvitaan monta, jokainen näkyy omana kuvanaan ja syttyy, kun se on kakulla. Lukutaitoa ei tarvita. */
  function goal(q) {
    const many = q.n > 1 && q.n <= 9; let pic = '<span class="icon">' + (q.icon ? ic(q.icon) : '') + '</span>';
    if (q.swatch) pic = '<span class="dot" style="background:' + KK.colorCss(q.swatch) + '"></span>';
    else if (many) { pic = '<span class="icon pips' + (q.n > 5 ? ' many' : '') + '">'; for (let i = 0; i < q.n; i++) pic += '<span class="pip' + (i < q.have ? ' on' : '') + '">' + ic(q.icon) + '</span>'; pic += '</span>'; }
    return '<div class="goal ' + (q.ok ? 'done' : q.over ? 'over' : '') + '">' + pic + '<span' + (q.say ? ' class="seq" role="img" aria-label="' + q.say + '"' : '') + '>' + (many ? q.have + ' / ' + q.n + '<span class="sr"> ' + q.label + '</span>' : q.label) + '</span><span class="mark" role="img" aria-label="' + (q.ok ? 'valmis' : q.over ? 'liikaa' : 'puuttuu') + '">' + (q.ok ? '✓' : q.over ? '🧽' : '○') + '</span></div>';
  }
  /* Paletti: viisi isoa työkalua, joiden alla vain juuri niihin kuuluvat valinnat */
  const more = function (tab) { return B('goShop', tab, '<span class="icon">🛍️</span>', 'moretile', lab('Lisää kaupasta')); };
  function palette(a) {
    const s = S(), cat = KK.category, t = KK.tool, spr = KK.isSprinkle(t), cre = KK.CREAMS.some(function (q) { return q[0] === t; }), kinds = spr ? KK.SPRINKLES : KK.CREAMS; let h = '';
    h += '<div class="toolrow">' + [['deco', '🍓', 'Koristeet', t === 'deco' || t === 'erase'], ['topper', '#top_kruunu', 'Isot koristeet', t === 'topper'], ['candle', '#candle', 'Kynttilät', t === 'candle'], ['sprinkle', '#mix', 'Ripotteet', spr], ['rose', '#rose', 'Pursotus', cre]].map(function (q) { return B('tool', q[0], ic(q[1]), sel(q[3]), lab(q[2])); }).join('') + '</div>';
    if (t === 'topper') h += '<div class="palette five">' + KK.ownToppers().map(function (q) { return B('pickTop', q[0], '<span class="icon">' + I('#top_' + q[0]) + '</span>', sel(KK.topSel === q[0]), lab(q[1])); }).join('') + more('toppers') + '</div>';
    else if (t === 'candle') h += '<div class="palette five">' + KK.ownCandles().map(function (q) { return B('pickCandle', q[0], '<span class="icon">' + I('#can_' + q[0]) + '</span>', sel(KK.canSel === q[0]), lab(q[1])); }).concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(function (n) { return B('pickCandle', 'n' + n, '<span class="icon">' + I('#can_n' + n) + '</span>', sel(KK.canSel === 'n' + n), lab('Numero ' + n)); })).join('') + '</div>';
    else if (spr || cre) { const cur = kinds.filter(function (q) { return q[0] === t; })[0]; h += '<div class="palette five">' + kinds.filter(function (q) { return KK.has(q[3]); }).map(function (q) { return B('tool', q[0], '<span class="icon">' + ic(q[1]) + '</span>', sel(t === q[0]), lab(q[2])); }).join('') + (kinds.every(function (q) { return KK.has(q[3]); }) ? '' : more('candles')) + '</div>' + (cur[4] ? '<p class="small">' + cur[2] + ' on monivärinen. Napauta kakkua!</p>' : swatches('paintColor', KK.ownColors(), a.paintColor || '#eea7b2')); }
    else {
      const ids = cat === -1 ? (a.order ? [a.order.id, a.order.other].concat(s.owned.slice(0, 4)) : s.owned.slice(-6)).filter(function (x, i, l) { return l.indexOf(x) === i; }) : s.owned.filter(function (id) { return KK.DECOS[id].group === cat; });
      h += '<div class="tabs">' + B('category', -1, a.free ? '⭐' : '📋', sel(cat === -1), lab(a.free ? 'Suosikit' : 'Tilaus')) + KK.GROUPS.map(function (g, i) { return B('category', i, g[0], sel(cat === i), lab(g[1])); }).join('') + '</div><div class="palette">' + (ids.map(function (id) { const d = KK.DECOS[id]; return B('pickDeco', id, '<span class="icon">' + d.emoji + '</span><span class="small">' + d.name + '</span>', sel(KK.selected === id)); }).join('')) + (cat >= 0 && ids.length < 6 ? more('decos') : '') + '</div>';
    }
    return '<div class="panel palettebox">' + h + '</div>';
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
  KK.confetti = function () { let h = ''; for (let i = 0; i < 26; i++) h += '<b style="left:' + (i * 37 % 100) + '%;background-position:' + (i % 4) / 3 * 100 + '% ' + (i % 8 < 4 ? 0 : 100) + '%;animation-delay:' + (i % 9) * .12 + 's;animation-duration:' + (2 + (i % 5) * .3) + 's"></b>'; return '<div class="confetti" aria-hidden="true">' + h + '</div>'; };
  KK.customer = customer; KK.card = card; KK.goodPic = goodPic;
  KK.modals = {
    baker: function () {
      const s = S();
      KK.modal('<h2>Valitse leipurisi</h2><div class="avatargrid">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return B('avatar', i, baker(i), sel(s.avatar === i), 'aria-label="Leipuri ' + (i + 1) + '"'); }).join('') + '</div><p>Leipomon tunnus</p>' + mid(KK.LOGOS.map(function (e, i) { return B('logo', i, '<span class="icon">' + e + '</span>', sel(s.logo === e), 'aria-label="Tunnus ' + (i + 1) + '"'); }).join('')) + '<p>Esiliinan väri</p>' + mid(KK.APRONS.map(function (c, i) { return B('apron', i, '', 'swatch ' + sel(s.apron === c), 'style="background:' + c + '" aria-label="Esiliina ' + (i + 1) + '"'); }).join('')) + '<div class="space"></div>' + mid(B('closeRender', null, '✓ Valmis', 'primary')));
    },
    settings: function () {
      const s = S(), tog = function (k, on, off, name) { return B('toggle', k, (s[k] ? on : off) + ' ' + name, sel(s[k]), 'aria-pressed="' + !!s[k] + '"'); };
      KK.modal('<h2>Oma pelitapa</h2><p>Vaikeustaso vaikuttaa uusiin tilauksiin.</p>' + mid(B('difficulty', 0, '🌱 Avustettu', sel(!s.difficulty)) + B('difficulty', 1, '🌳 Tarkempi', sel(s.difficulty))) + '<div class="space"></div>' + mid(tog('sound', '🔊', '🔇', 'Äänet') + tog('music', '🎵', '🔇', 'Musiikki') + tog('voice', '🗣️', '🤫', 'Puhe')) +
        '<div class="space"></div>' + mid(B('parents', null, '🔒 Aikuisille')) + '<div class="space"></div>' + mid(B('closeRender', null, '✓ Takaisin peliin', 'primary')));
    },
    parents: function () {
      const s = S();
      KK.modal('<h2>Aikuisille</h2><p>Peli toimii ilman verkkoa. Se ei kerää tietoja eikä näytä mainoksia. Edistyminen säilyy tällä laitteella.</p>' + mid(B('go', 'full', KK.full() ? '🏆 Täysversio on auki' : '✨ Täysversio') + B('restoreNow', null, 'Palauta ostokset')) + '<div class="space"></div><p>Mikrofonilla kynttilät voi puhaltaa oikeasti. Ääntä ei tallenneta.</p>' + mid(B('micToggle', null, '🎤 Mikrofonipuhallus ' + (s.mic ? 'päällä' : 'pois'), sel(s.mic), 'aria-pressed="' + !!s.mic + '"')) + '<div class="space"></div>' + mid(B('downloadSave', null, '💾 Lataa varmuuskopio')) + '<div class="space"></div>' + mid(B('closeRender', null, '✓ Valmis', 'primary')));
    },
    /* Synttärijuhlien valmistelu: ikä ja kakku kuvina */
    party: function () {
      const g = S().gallery.slice(0, 3);
      KK.modal('<h2>🎂 Synttärijuhlat</h2><p>Kuinka monta vuotta täytetään?</p><div class="ages">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return B('partyAge', n, I('#can_n' + n), sel(KK.age === n), 'aria-label="' + n + ' vuotta"'); }).join('') + '</div><p>Valitse juhlakakku.</p><div class="partycakes">' + B('partyGo', 'new', card(2), '', 'aria-label="Ruusukakku"') + g.map(function (a, i) { return B('partyGo', i, KK.photos[a.id] ? '<img alt="" src="' + KK.photos[a.id] + '">' : card(a.type), '', 'aria-label="' + KK.TYPES[a.type].name + '"'); }).join('') + '</div>' + mid(B('close', null, '↩ Takaisin')), 'wide');
    }
  };
  let tt; KK.toast = function (t, say) { const e = $('toast'); e.textContent = t; e.hidden = false; KK.toastAt = Date.now(); clearTimeout(tt); tt = setTimeout(function () { e.hidden = true; }, 3000); if (say) KK.speak(t); };
  /* näkymän vaihtuessa vanha ilmoitus ei jää roikkumaan; juuri näytetty saa jäädä */
  KK.toastOff = function () { if (Date.now() - (KK.toastAt || 0) > 500) $('toast').hidden = true; };
})();
