'use strict';
/* Toiminnot ja käynnistys. */
(function () {
  KK.load();
  KK.screen = 'home'; KK.category = -1; KK.selected = 51; KK.topSel = 'viiri'; KK.canSel = 'raita'; KK.tool = 'deco'; KK.shopTab = 'cakes'; KK.shopGroup = 0; KK.age = 5;
  let bakeTimer = null;
  const S = KK.S, A = KK.act = KK.act || {}, B = KK.B, mid = KK.mid, ST = KK.stage;

  function render() { KK.header(); document.body.setAttribute('data-screen', KK.screen); KK.views[KK.screen](); }
  KK.isPiece = function (t) { return t === 'deco' || t === 'topper' || t === 'candle'; };
  function go(s) { if (KK.screen === 'party' && s !== 'party') KK.party.stop(); KK.screen = s; KK.closeModal(); KK.hush(); KK.toastOff(); render(); KK.$('app').scrollTop = 0; KK.ambient(); }
  KK.render = render;
  /* Pelitila muuttui: tallenna ja päivitä näkymä */
  const changed = KK.changed = function () { KK.save(); render(); };

  A.home = function () { go('home'); };
  /* Lukutaidoton lapsi kuulee, mihin tuli */
  const HEAR = { shop: 'Kauppa. Täältä saat uutta kolikoilla.', gallery: 'Kakkualbumi. Täällä ovat omat kakkusi.', friends: 'Ystävät. Leivo asiakkaille, niin saat sydämiä.', book: 'Juhlakirja. Valitse juhla ja kakku.', full: 'Erikoiskakut.' };
  A.go = function (s) { go(s); if (HEAR[s]) KK.speak(s === 'full' && KK.full() ? 'Kaikki kakut ovat auki!' : HEAR[s]); };
  A.close = function () { KK.closeModal(); };
  A.closeRender = function () { KK.closeModal(); render(); };
  A.chooseBaker = KK.modals.baker; A.settings = KK.modals.settings;
  A.avatar = function (i) { S.avatar = +i; KK.save(); KK.modals.baker(); };
  A.logo = function (i) { S.logo = KK.LOGOS[+i]; KK.save(); KK.modals.baker(); };
  A.apron = function (i) { S.apron = KK.APRONS[+i]; KK.save(); KK.modals.baker(); };
  A.difficulty = function (v) { S.difficulty = +v; KK.save(); KK.modals.settings(); };
  A.toggle = function (w) { S[w] = !S[w]; if (w === 'voice' && !S.voice) KK.hush(); KK.save(); if (w !== 'voice') { KK.musicStop(); KK.ambient(); } KK.modals.settings(); if (S.sound) KK.sfx('good'); };

  /* ---------------------------------------- tilauksen aloitus */
  /* Yksi napautus: kakkuvalitsin. Koristeltu keskeneräinen kakku menee albumiin, joten mitään ei katoa. */
  A.newCake = function () { go('cakes'); KK.speak('Valitse kakku, jonka haluat leipoa.'); };
  function keepActive() {
    const a = S.active; if (!a || a.step < 6 || !(a.decos.length || a.marks.length)) return;
    KK.makeThumb(KK.toAlbum(a)); KK.toast('Edellinen kakku on tallessa albumissa.');
  }
  A.pickCake = function (t) {
    const l = KK.lock(+t), q = KK.TYPES[+t]; if (l === 'full') { A.peekCake(t); return; } if (l === 'coins') { A.buyAsk('good:cake_' + q.key); return; }
    keepActive(); begin(+t, true, null);
  };
  A.serveWho = function (i) { const w = S.waiting[+i]; if (w) startPrompt(w.type, null, +i); };
  A.mission = function (id) { const t = KK.missionType(+id); if (!KK.canBake(t)) { A.pickCake(t); return; } startPrompt(t, +id, null); };
  function startPrompt(type, mission, i) {
    if (!S.active || (S.active.step === 0 && !S.active.ingredients.length)) { take(type, mission, i); return; }
    KK.speak('Sinulla on kakku kesken. Jatketaanko sitä vai aloitetaanko uusi?'); KK.modal('<h2>Sinulla on kakku kesken</h2><p>Jatketaanko sitä vai aloitetaanko uusi?</p>' + mid(B('go', 'game', '▶ Jatka', 'primary') + B('beginNew', [type, mission === null ? '' : mission, i === null ? '' : i].join(':'), '🥣 Uusi kakku')));
  }
  function take(type, mission, i) { const w = i === null ? null : S.waiting[i]; begin(type, false, mission, w ? w.order : null); }
  A.beginNew = function (v) { const p = v.split(':'); keepActive(); take(+p[0], p[1] === '' ? null : +p[1], p[2] === '' ? null : +p[2]); };
  function begin(type, free, mission, order) {
    clearTimeout(bakeTimer);
    S.active = KK.newCake(type, free, free ? null : order || KK.makeOrder(type, mission));
    const o = S.active.order; KK.category = -1; KK.selected = o ? o.id : S.owned.includes(51) ? 51 : S.owned[0];
    KK.tool = !o ? 'deco' : o.mode === 'birthday' ? 'candle' : o.mode === 'topper' ? 'topper' : o.mode === 'sprinkle' ? 'sprinkle' : 'deco'; if (o && o.top) KK.topSel = o.top; KK.canSel = 'raita';
    ST.reset(); KK.save(); go('game'); KK.speak(o ? KK.orderText(S.active) : 'Lisää kuvien mukaiset ainekset kulhoon.');
  }

  /* ---------------------------------------- leipomisen vaiheet */
  A.sayStep = function () { const a = S.active, h = a.step === 4 && KK.TYPES[a.type].special ? 'Levitä täyte. Sitten kakku saa muotonsa.' : KK.STAGEHINT[a.step]; KK.speak(KK.STAGETEXT[a.step] + '. ' + (h ? h + ' ' : '') + (a.step === 6 ? KK.orderText(a) : '')); };
  A.sayOrder = function () { KK.speak(KK.orderText(S.active)); };
  A.ingredient = function (v) {
    const a = S.active, i = +v; if (a.step !== 0 || a.ingredients.includes(i)) return;
    if (i === 1 && !a.cracked) { a.cracked = true; KK.sfx('crack'); changed(); return; }
    a.ingredients.push(i); KK.sfx(i === 3 ? 'pour' : 'drop'); if (i !== 1) ST.drop(KK.INGREDIENTS[i][0]); changed();
  };
  A.advance = function () {
    const a = S.active; if (ST.busy || !a || a.step > 5) return;
    if ((a.step === 0 && a.ingredients.length < 4) || (a.step === 1 && a.mix < KK.mixNeed())) return;
    if (a.step === 5 && !a.color) a.color = KK.defaultColor(a.type);
    a.step++;
    if (a.step === 6 && a.order && a.order.mode === 'repair' && !a.repairSet) { a.decos = KK.repairSpots(a).map(function (p) { return { id: a.order.other, x: p[0], y: p[1] }; }); a.repairSet = true; }
    KK.sfx('good'); changed(); if (a.step === 6 || (a.step === 5 && KK.TYPES[a.type].special)) ST.sparkle(); KK.speak(KK.STAGETEXT[a.step]);
  };
  /* Yksi sekoitus. Vedon aikana päivitetään vain edistyminen, jottei veto katkea. */
  A.stir = function () {
    const a = S.active; const need = KK.mixNeed(); if (a.mix >= need) return; a.mix++; KK.sfx(a.mix === need ? 'good' : 'whisk'); KK.save();
    const bar = document.querySelector('.progress span'); if (bar) bar.style.width = a.mix / need * 100 + '%'; ST.draw();
  };
  A.mix = function () { const a = S.active; if (a.mix >= KK.mixNeed()) return; ST.stirStep(); A.stir(); render(); };
  A.flavor = function () { S.active.flavor = (S.active.flavor + 1) % 4; KK.sfx('tap'); changed(); KK.speak(KK.FLAVORS[S.active.flavor][1]); };
  A.mold = function (i) { S.active.mold = +i; KK.sfx('tap'); changed(); KK.speak(KK.MOLDS[+i][1]); };
  A.moldAction = function () {
    const a = S.active; if (!a.greased) { a.greased = true; KK.sfx('good'); } else if (!a.poured) { a.poured = true; KK.sfx('pour'); } else { A.advance(); return; } changed();
  };
  A.plate = function (c) { S.active.plate = c; KK.sfx('tap'); changed(); KK.speak(KK.colorName(c)); };
  A.bakeAction = function () {
    const a = S.active; if (!a.bakeAt) { a.bakeAt = Date.now(); KK.sfx('oven'); changed(); scheduleBake(); } else if (Date.now() - a.bakeAt >= KK.bakeMs()) { S.coins += 1; KK.sfx('coin'); A.advance(); }
  };
  function scheduleBake() {
    clearTimeout(bakeTimer); const a = S.active; if (!a || a.step !== 3 || !a.bakeAt) return;
    const left = KK.bakeMs() - (Date.now() - a.bakeAt);
    if (left > KK.bakeMs()) { a.bakeAt = Date.now(); }
    if (left > 0) bakeTimer = setTimeout(function () { if (KK.screen === 'game' && S.active === a && a.step === 3) { KK.sfx('ding'); render(); } }, Math.min(left, KK.bakeMs()) + 40);
  }
  A.filling = function (i) { S.active.filling = +i; KK.sfx('tap'); changed(); KK.speak(KK.FILLINGS[+i][1]); };
  A.assemble = function () {
    const a = S.active; if (ST.busy) return;
    if (a.type === 0) { KK.sfx('lift'); ST.lift(A.advance); return; }
    if (!a.fill) { a.fill = true; if (a.filling === undefined) a.filling = 0; } else if (!KK.TYPES[a.type].special && a.type === 1 && a.layers < 3 && S.tools.includes('tiers')) a.layers++; else { A.advance(); return; }
    KK.sfx('good'); changed();
  };
  A.color = function (c) { S.active.color = c; KK.sfx('good'); changed(); KK.speak(KK.colorName(c)); };

  /* ---------------------------------------- koristelu */
  const TOOLSAY = { deco: 'Koristeet', topper: 'Isot koristeet', candle: 'Kynttilät', erase: 'Poista. Napauta koristetta, jonka haluat pois.' };
  A.tool = function (t) { KK.tool = t; KK.sfx('tap'); render(); const q = KK.SPRINKLES.concat(KK.CREAMS).filter(function (x) { return x[0] === t; })[0]; KK.speak(TOOLSAY[t] || (q ? q[2] : '')); };
  A.category = function (c) { KK.category = +c; KK.sfx('tap'); render(); KK.speak(+c < 0 ? (S.active.free ? 'Suosikit' : 'Tilauksen koristeet') : KK.GROUPS[+c][1]); };
  A.pickDeco = function (id) { KK.selected = +id; KK.tool = 'deco'; KK.sfx('good'); render(); KK.speak(KK.DECOS[+id].name); };
  A.pickTop = function (k) { KK.topSel = k; KK.tool = 'topper'; KK.sfx('good'); render(); KK.speak(KK.TOPPERS.filter(function (t) { return t[0] === k; })[0][1]); };
  A.pickCandle = function (k) { KK.canSel = k; KK.tool = 'candle'; KK.sfx('good'); render(); const q = KK.CANDLES.filter(function (t) { return t[0] === k; })[0]; KK.speak(q ? q[1] : 'Numero ' + k[1]); };
  A.goShop = function (tab) { KK.shopTab = tab; go('shop'); };
  A.paintColor = function (c) { S.active.paintColor = c; KK.sfx('tap'); changed(); KK.speak(KK.colorName(c)); };
  A.undo = function () { const a = S.active; if (!a.history.length) return; Object.assign(a, JSON.parse(a.history.pop())); KK.sfx('remove'); changed(); };
  A.rotate = function () { S.active.rotation = S.active.rotation ? 0 : 1; KK.sfx('tap'); changed(); };
  A.recolor = function () { S.active.step = 5; KK.sfx('tap'); changed(); };
  KK.addDeco = function (p) {
    const a = S.active; if (a.decos.length >= 50) { a.history.pop(); KK.toast('Kakulla on jo 50 koristetta. Siirrä tai poista niitä.', true); return; }
    a.decos.push(Object.assign(KK.tool === 'topper' ? { top: KK.topSel } : KK.tool === 'candle' ? { can: KK.canSel, c: KK.candles(a).length % 6 } : { id: KK.selected }, { x: p.x, y: p.y })); KK.sfx('pop');
  };
  KK.addMark = function (p) {
    const a = S.active, m = { kind: KK.tool, x: p.x, y: p.y, color: a.paintColor || '#eea7b2' }; if (a.marks.length >= 600) { a.marks.shift(); a.marks.push(m); ST.draw(); return; }
    a.marks.push(m); ST.addMark(a, m); if (KK.tool !== 'paint') KK.sfx('pop');
  };

  /* ---------------------------------------- tarjoilu */
  A.serve = function () {
    const a = S.active, missing = KK.checks(a).filter(function (g) { return !g.ok; });
    if (!a.free && missing.length) {
      /* puuttuva ja liika kerrotaan erikseen: "vielä tarvitaan" olisi väärä neuvo, kun kynttilöitä on liikaa */
      const text = function (spoken) {
        const name = function (g) { return (spoken && g.tell) || g.say || g.label; }, lack = missing.filter(function (g) { return !g.over; }).map(name), over = missing.filter(function (g) { return g.over; }).map(function (g) { return name(g) + ' riittää, poista ' + (g.have - g.n); });
        return (lack.length ? ['Vielä tarvitaan: ' + lack.join(', ')] : []).concat(over.length ? ['Liikaa: ' + over.join(', ')] : []).join('. ');
      };
      KK.toast(text()); KK.sfx('bad'); KK.speak('Tarkista tilauksen kuvat. ' + text(true));
      Array.prototype.forEach.call(document.querySelectorAll('#order .goal:not(.done)'), function (e) { e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); });
      return;
    }
    if (a.free) { KK.speak('Oma kakkusi on valmis!'); KK.modal('<h2>Oma kakkusi on valmis!</h2>' + KK.cakePic('active', 900, 585) + mid(B('finishParty', null, '🎉 Juhlitaan!', 'pink big') + B('finish', null, '✓ Valmis', 'primary big')) + '<div class="space"></div>' + mid((a.cut || KK.TYPES[a.type].special ? '' : B('cut', null, '🍰 Leikkaa paloiksi')) + B('close', null, '🎨 Koristele lisää'))); return; }
    A.finish();
  };
  A.cut = function () { S.active.cut = true; KK.sfx('good'); changed(); A.serve(); };
  /* Kamera: sama kakku päivittyy albumiin ja kuva tallentuu laitteelle yhdellä napautuksella */
  A.photo = function () { const a = S.active; if (!a) return; KK.flash(); KK.makeThumb(KK.toAlbum(a, { wall: S.wall })); KK.save(); KK.exportPhoto(a, { wall: S.wall }, KK.photoDone); };
  A.finishParty = function () { A.finish(true); };
  /* Kakku valmis: albumiin, kolikot ja asiakkaan ilo */
  A.finish = function (party) {
    const a = S.active; if (!a) return; const o = a.order, entry = KK.toAlbum(a, { wall: S.wall });
    if (o && o.mode === 'banquet' && o.served === 0) {
      KK.makeThumb(entry); begin(a.type, false, null, Object.assign({}, o, { served: 1 })); KK.sfx('fanfare');
      KK.speak('Ensimmäinen kakku on valmis! Leivotaan vielä toinen kakku juhlapöytään.'); KK.modal('<h2>Ensimmäinen kakku on valmis!</h2><p>Leivotaan vielä toinen kakku juhlapöytään. Saat molemmista yhteisen palkkion.</p>' + mid(B('closeRender', null, '🥣 Toinen kakku', 'primary'))); return;
    }
    const pay = KK.payCake(a);
    if (o) {
      S.total++; S.hearts[o.face] = (S.hearts[o.face] || 0) + 1; S.waiting = S.waiting.filter(function (w) { return w.order.face !== o.face; });
      if (o.mission !== null && !S.completed.includes(o.mission)) S.completed.push(o.mission);
      if (S.total % 5 === 0) S.gift++;
    }
    S.active = null; KK.saveNow();
    if (party === true || (o && o.mode === 'birthday')) { KK.party.start(KK.albumCake(entry), { who: o ? o.face : null, id: entry.id, age: o ? o.count : KK.age, pay: !a.remix }); if (pay.coins) KK.toast('Sait ' + pay.coins + ' kolikkoa!'); return; }
    go('home'); KK.makeThumb(entry); KK.sfx('fanfare'); setTimeout(function () { KK.sfx('coin'); }, 900);
    KK.modal(KK.confetti() + '<div class="react">' + (o ? KK.customer(o.face, true) : '') + '<div class="reacttext"><h2>' + (o ? 'Kiitos kakusta!' : 'Kakku albumissa!') + '</h2><p>' + (o ? KK.WHO[o.face].thanks : 'Hienoa työtä, pikkuleipuri!') + '</p></div></div>' + KK.cakePic('g0', 640, 416) + (pay.coins ? '<div class="coinrow">🪙 + ' + pay.coins + '</div>' : '') + (pay.first ? '<p>Uusi kakkulaji! Kolme kolikkoa lisää.</p>' : '') +
      mid((S.gift ? B('giftMenu', null, '🎁 Valitse lahja', 'primary') : B('newCake', null, '🎂 Uusi kakku', 'primary')) + B('partyCake', 0, '🎉 Juhlitaan!', 'pink') + B('home', null, '🏠 Leipomoon')), 'party');
    KK.speak(o ? KK.WHO[o.face].thanks : 'Hienoa työtä!');
  };
  /* ---------------------------------------- synttärijuhlat */
  A.partyMenu = function () { KK.modals.party(); KK.speak('Synttärijuhlat! Kuinka monta vuotta täytetään? Valitse sitten juhlakakku.'); };
  A.partyAge = function (n) { KK.age = +n; KK.sfx('tap'); KK.modals.party(); KK.speak(n + (+n === 1 ? ' vuosi' : ' vuotta')); };
  A.partyGo = function (v) {
    const c = v === 'new' ? Object.assign(KK.newCake(2, true, null), { color: '#eea7b2', fill: true, decos: [{ id: 51, x: 226, y: 300 }, { id: 51, x: 374, y: 300 }, { id: 50, x: 300, y: 318 }] }) : KK.albumCake(S.gallery[+v]);
    /* valittu ikä näkyy kynttilöinä, joten vanhat kynttilät vaihtuvat */
    c.decos = c.decos.filter(function (d) { return !d.can; }); KK.party.start(c, { age: KK.age, id: v === 'new' ? null : c.id, who: null });
  };
  A.partyCake = function (i) { const g = S.gallery[+i]; if (g) KK.party.start(KK.albumCake(g), { id: g.id, age: KK.age, who: g.who }); };
  A.friend = function (i) { const w = KK.WHO[+i], n = S.hearts[+i] || 0; if (!n) { KK.toast('Tapaat tämän ystävän, kun leivot asiakkaille.', true); return; } KK.modal('<div class="react">' + KK.customer(+i, true) + '<div class="reacttext"><h2>' + w.name + '</h2><p>' + w.thanks + '</p><p>❤️ ' + n + '</p></div></div><p>Lempikakut</p><div class="likes">' + w.likes.map(function (t) { return KK.card(t); }).join('') + '</div>' + mid(B('close', null, '↩ Takaisin', 'primary'))); KK.speak(w.name + '. ' + w.thanks); };

  /* ---------------------------------------- täysversio */
  A.peekCake = function (t) { const q = KK.TYPES[+t], ok = KK.canBake(+t); KK.speak(q.name + '. ' + (ok ? q.desc + '.' : 'Tämä kakku avautuu täysversiossa. Kysy aikuiselta!')); KK.modal('<h2>' + q.name + '</h2><div class="peek" style="background:' + q.bg + '">' + KK.card(+t) + '</div>' + (ok ? mid(B('pickCake', t, '🥣 Leivotaan', 'primary big') + B('close', null, '↩ Takaisin')) : '<p>Tämä kakku avautuu täysversiossa. Kysy aikuiselta!</p>' + mid((KK.screen === 'full' ? '' : B('go', 'full', '✨ Katso kaikki')) + B('close', null, '↩ Takaisin', 'primary')))); };
  A.gateKey = KK.gateKey; A.gateOk = KK.gateOk;
  /* Aikuisen luvalla: portin läpäisy on voimassa hetken, ja vain sinä aikana ostaminen ja palauttaminen toimivat. */
  const adult = function () { return Date.now() - (KK.gatePassed || 0) < 180000; };
  const wait = function (p, ms) { return Promise.race([p, new Promise(function (ok) { setTimeout(ok, ms); })]); };
  A.buyFull = function () {
    KK.gate('Täysversion ostaminen on aikuisten asia.', function () {
      if (!KK.iap.canBuy()) { KK.modal('<h2>Täysversio</h2><p>Ostaminen toimii App Storesta ladatussa pelissä. Tässä selainversiossa ostoa ei voi tehdä.</p>' + mid(B('close', null, '✓ Selvä', 'primary'))); return; }
      /* Hinta näytetään vasta portin jälkeen, App Storen omassa muodossa */
      const offer = function () {
        const p = KK.iap.price;
        KK.modal('<h2>Pikku Kakkulan täysversio</h2><div class="offercakes">' + [2, 7, 11, 13].map(function (d) { return KK.card(d + 4); }).join('') + '</div><p>Yksi kertaostos avaa kaikki 12 erikoiskakkua pysyvästi. Ei tilausta, ei mainoksia, ei muita ostoksia.</p>' + (p ? '<div class="offerprice">' + p + '</div>' : '<p class="small">Hinta näkyy App Storen vahvistusikkunassa.</p>') +
          mid(B('buyNow', null, p ? 'Osta ' + p : 'Osta', 'primary big') + B('close', null, 'Ei nyt', 'big')) + '<div class="space"></div>' + mid(B('restoreNow', null, 'Palauta ostokset')), 'offer');
      };
      if (KK.iap.price) { offer(); return; }
      KK.modal('<h2>Haetaan hintaa…</h2><p>Odota hetki.</p>' + mid(B('close', null, 'Sulje'))); wait(KK.iap.refresh(), 4000).then(function () { if (KK.full()) bought('ok'); else if (document.querySelector('.modal') && adult()) offer(); });
    });
  };
  A.buyNow = function () { if (!adult()) { A.buyFull(); return; } KK.modal('<h2>Avataan täysversiota…</h2><p>Odota hetki.</p>' + mid(B('close', null, 'Sulje'))); KK.iap.buy().then(bought); };
  function bought(r) {
    KK.closeModal(); const ok = mid(B('close', null, '✓ Selvä', 'primary'));
    if (r === 'ok') { KK.saveNow(); go('full'); KK.sfx('fanfare'); KK.modal(KK.confetti() + '<div class="huge">🏆</div><h2>Kaikki kakut ovat auki!</h2><p>Kiitos! Nyt voitte leipoa kaikki erikoiskakut.</p>' + mid(B('newCake', null, '🎂 Uusi kakku', 'primary big')), 'party'); KK.speak('Kaikki kakut ovat auki!'); }
    else if (r === 'none') KK.modal('<h2>Ostosta ei löytynyt</h2><p>Tällä Apple-tilillä ei ole täysversion ostoa.</p>' + ok);
    else if (r === 'pending') KK.modal('<h2>Ostopyyntö lähetetty</h2><p>Osto odottaa perheen järjestäjän hyväksyntää. Täysversio avautuu itsestään, kun pyyntö on hyväksytty.</p>' + ok);
    else if (r === 'error') KK.modal('<h2>Osto ei onnistunut</h2><p>Tarkista verkkoyhteys ja yritä uudelleen. Rahaa ei veloitettu.</p>' + ok);
  }
  A.restoreNow = function () { if (!adult()) { A.restore(); return; } KK.modal('<h2>Palautetaan ostoksia…</h2><p>Odota hetki.</p>' + mid(B('close', null, 'Sulje'))); KK.iap.restore().then(bought); };
  A.restore = function () { KK.gate('Ostosten palauttaminen on aikuisten asia.', A.restoreNow); };
  A.parents = function () { KK.gate('Tämä osio on aikuisille.', KK.modals.parents); };
  A.micToggle = function () { S.mic = !S.mic; KK.save(); KK.modals.parents(); };
  A.exportAsk = function () { KK.gate('Pelin lataaminen tiedostona on aikuisten asia.', A.exportGame); };

  /* ---------------------------------------- kauppa ja lahjat */
  A.shopTab = function (i) { KK.shopTab = i; KK.sfx('tap'); render(); const t = KK.SHOP.filter(function (x) { return x.id === i; })[0]; if (t) KK.speak(t.name); };
  A.shopGroup = function (i) { KK.shopGroup = +i; KK.sfx('tap'); render(); KK.speak(KK.GROUPS[+i][1]); };
  A.wall = function (n) { S.wall = +n; KK.sfx('good'); changed(); };
  A.buyAsk = function (v) {
    const p = v.split(':'), kind = p[0], id = p.slice(1).join(':'), cost = KK.price(kind, id), q = kind === 'good' ? KK.good(id) : null, ids = kind === 'pack' ? KK.packIds(+id) : kind === 'deco' ? [+id] : [];
    const pic = q ? '<div class="goodpic">' + (/^cake_/.test(id) ? KK.card(KK.typeIndex(id.slice(5))) : KK.goodPic(q[1])) + '</div>' : '<div class="huge">' + ids.map(function (x) { return KK.DECOS[x].emoji; }).join(' ') + '</div>', name = q ? q[2] : ids.map(function (x) { return KK.DECOS[x].name; }).join(', ');
    if (S.coins < cost) { KK.sfx('bad'); KK.speak(name + '. Tarvitset vielä ' + (cost - S.coins) + (cost - S.coins === 1 ? ' kolikon' : ' kolikkoa') + '. Leivo kakku, niin ansaitset lisää!'); KK.modal('<h2>' + name + '</h2>' + pic + '<div class="coinrow">🪙 ' + S.coins + ' / ' + cost + '</div><p>Tarvitset vielä ' + (cost - S.coins) + ' kolikkoa. Leivo kakku, niin ansaitset lisää!</p>' + mid(B('home', null, '🥣 Leivotaan', 'primary') + B('close', null, '↩ Takaisin'))); return; }
    KK.speak(name + '. ' + (q && q[4] ? q[4] + ' ' : '') + 'Hinta ' + cost + ' kolikkoa. Ostetaanko?');
    KK.modal('<h2>' + name + '</h2>' + pic + (q && q[4] ? '<p>' + q[4] + '</p>' : '') + '<p>Hinta ' + cost + ' kolikkoa. Sinulle jää ' + (S.coins - cost) + ' kolikkoa.</p>' + mid(B('buy', v, '✓ Osta', 'primary big') + B('close', null, '↩ Takaisin')));
  };
  A.buy = function (v) {
    const p = v.split(':'), id = p.slice(1).join(':'); if (!KK.purchase(p[0], id)) return;
    KK.sfx('coin'); KK.closeModal(); changed();
    if (/^cake_/.test(id)) A.peekCake(KK.typeIndex(id.slice(5))); else KK.toast('Uusi hankinta on nyt käytössä!', true);
  };
  A.giftMenu = function () {
    if (!S.gift) { KK.closeModal(); return; }
    const l = KK.DECOS.filter(function (d) { return !S.owned.includes(d.id); }).slice(0, 3);
    if (!l.length) { S.gift--; S.coins += 3; KK.closeModal(); changed(); KK.toast('Kaikki koristeet kerätty! Sait 3 kolikkoa.', true); return; }
    KK.speak('Viisi tilausta valmiina! Valitse yksi lahjakoriste.'); KK.modal('<h2>Viisi tilausta valmiina!</h2><p>Valitse yksi lahjakoriste.</p>' + mid(l.map(function (d) { return B('claimGift', d.id, '<span class="icon">' + d.emoji + '</span><span>' + d.name + '</span>', 'giftbtn'); }).join('')));
  };
  A.claimGift = function (v) { const id = +v; if (!S.gift || S.owned.includes(id)) return; S.owned.push(id); S.newItem = id; S.gift--; KK.sfx('fanfare'); KK.closeModal(); changed(); KK.speak(KK.DECOS[id].name + ' on nyt sinun!'); };

  /* ---------------------------------------- albumi */
  A.galleryCake = function (v) {
    const i = +v, a = S.gallery[i], n = S.gallery.length; if (!a) { KK.closeModal(); return; }
    KK.modal('<h2>' + KK.TYPES[a.type].name + '</h2><div class="viewer">' + B('galleryCake', (i + n - 1) % n, '<span class="flip">▶</span>', 'round', 'aria-label="Edellinen"' + (n < 2 ? ' disabled' : '')) + KK.cakePic('g' + i, 900, 585) + B('galleryCake', (i + 1) % n, '▶', 'round', 'aria-label="Seuraava"' + (n < 2 ? ' disabled' : '')) + '</div><p class="small">' + a.date + '</p>' + mid(B('savePicture', i, '📸 Lataa kuva') + B('partyCake', i, '🎉 Juhlitaan!', 'pink') + B('remix', i, '🎨 Koristele uudelleen')) + '<div class="space"></div>' + mid(B('dropAsk', i, '🗑️', '', 'aria-label="Poista albumista"') + B('close', null, '↩ Takaisin', 'primary')), 'wide');
  };
  A.dropAsk = function (i) { KK.speak('Poistetaanko kakku albumista?'); KK.modal('<h2>Poistetaanko kakku albumista?</h2>' + KK.cakePic('g' + i, 640, 416) + mid(B('galleryCake', i, '↩ Säilytä', 'primary') + B('drop', i, '🗑️ Poista'))); };
  A.drop = function (i) { S.gallery.splice(+i, 1); KK.savePhotos(); KK.closeModal(); KK.sfx('remove'); changed(); };
  A.remix = function (i) {
    const g = S.gallery[+i]; keepActive(); const c = JSON.parse(JSON.stringify(KK.albumCake(g))); ['id', 'party', 'wall', 'who', 'date'].forEach(function (k) { delete c[k]; });
    S.active = Object.assign(c, { free: true, remix: true, order: null, step: 6, history: [], ingredients: [0, 1, 2, 3], mix: 8, cut: false });
    KK.selected = 51; KK.tool = 'deco'; KK.category = -1; ST.reset(); KK.save(); go('game');
  };
  A.savePicture = function (i) { const g = S.gallery[+i]; KK.flash(); KK.exportPhoto(KK.albumCake(g), { party: g.party, wall: g.wall }, KK.photoDone); };

  /* ---------------------------------------- tiedostot */
  let pendingFile = null;
  /* iPadilla jakovalikko (Tallenna kuva), muualla tavallinen lataus */
  const download = KK.download = function (name, blob) {
    const ios = /iP(ad|hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), standalone = navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    if ((ios || standalone) && navigator.canShare && window.File) {
      const f = new File([blob], name, { type: blob.type });
      if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function (e) { if (e && e.name !== 'AbortError') link(name, blob); }); return; }
    }
    link(name, blob);
  };
  function link(name, blob) {
    /* iOS 12: ei latausta eikä tiedostojen jakoa, joten kuva näytetään ja tallennetaan pitkällä painalluksella */
    if (!('download' in HTMLAnchorElement.prototype) && /^image/.test(blob.type)) { const u = URL.createObjectURL(blob); KK.modal('<h2>Kuva on valmis!</h2><p>Paina kuvaa pitkään ja valitse Tallenna kuva.</p><img class="holdsave" alt="Kakkukuva" src="' + u + '">' + mid(B('close', null, '✓ Valmis', 'primary')), 'wide'); return; }
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
  }
  A.downloadSave = function () { download('Pikku_Kakkula_tallennus.json', new Blob([JSON.stringify(S)], { type: 'application/json' })); };
  /* Kokoaa pelin yhdeksi HTML-tiedostoksi selaimessa: toimii myös ilman verkkoa, koska tiedostot ovat välimuistissa. */
  A.exportGame = function () {
    KK.toast('Kootaan peliä yhteen tiedostoon…');
    const text = function (p) { return fetch(p).then(function (r) { if (!r.ok) throw new Error(p); return r.text(); }); };
    const data = function (p) { return fetch(p).then(function (r) { if (!r.ok) throw new Error(p); return r.blob(); }).then(function (b) { return new Promise(function (ok, no) { const f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); }); };
    const files = window.KK_FILES, out = {};
    const left = files.slice(), work = function () { const f = left.shift(); return f ? data(f).then(function (d) { out[f] = d; return work(); }) : Promise.resolve(); };   // kuusi latausta rinnakkain
    Promise.all([1, 2, 3, 4, 5, 6].map(work)).then(function () { return text('index.html'); }).then(function (html) {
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
  ['gesturestart', 'contextmenu', 'dragstart'].forEach(function (n) { document.addEventListener(n, function (e) { if (!(e.target.classList && e.target.classList.contains('holdsave'))) e.preventDefault(); }, { passive: false }); });
  document.addEventListener('touchstart', function () {}, { passive: true }); // :active-tyylit iOS Safarissa
  window.addEventListener('pagehide', KK.saveNow); window.addEventListener('beforeunload', KK.saveNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden) KK.saveNow(); else { scheduleBake(); if (KK.screen === 'game') { render(); ST.draw(); } } });
  const root = document.documentElement.style;
  /* CSS-muuttujan url() tulkitaan tyylitiedoston kansiosta, joten osoite tehdään täydelliseksi */
  const css = function (p) { return 'url("' + new URL(KK.asset(p), document.baseURI).href + '")'; };
  root.setProperty('--icons', css(window.KK_ICONS.f)); root.setProperty('--awning', css('img/awning.png')); root.setProperty('--confetti', css('img/confetti.png'));
  root.setProperty('--iconsize', window.KK_ICONS.cols * 100 + '% ' + window.KK_ICONS.rows * 100 + '%');
  render(); scheduleBake();
  if (!window.KK_INLINE && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
