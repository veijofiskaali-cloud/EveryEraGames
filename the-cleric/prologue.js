'use strict';
// v0.35 "The road to Bellhollow": the opening prologue.
//
// Six short illustrated cards play once when a new pilgrimage begins (after the
// creation screen, before the village loads). Any card can be skipped; skipping
// or finishing hands the player to the existing prologue quest ("A familiar
// face": speak to Mara, then Lysa) through `Game#prologueHandoff`, which writes
// a journal entry, lets Mara call out once and records `flags.prologueSeen` in
// the save. Nothing about the rules, numbers or quest order changes here.
//
// The cards are written in English (the game's language) and Finnish; the
// language follows the browser unless the player switches it on a card. The
// pictures are painted on a canvas at run time: no image or audio file is added.
//
// Node-safe at load: the DOM part only runs when `document` exists.
(() => {
  const C = globalThis.Cleric;
  const REVISION = 1;
  const LANG_KEY = (C.SAVE_KEY || 'the-cleric-bellhollow-v1') + '-prologue-lang';

  // ------------------------------------------------------------------ the text
  // Kept consistent with Mara's letter (core.js), her first conversation
  // (story-dialogue.js) and her "Your pupil" / "The old chapel" topics (lore.js):
  // the cleric learned healing from Mara, left before Corven's covenant was sworn
  // and so is absent from its register; Mara's prayers no longer reach Auren.
  const CARDS = [
    {
      id: 'valley',
      title: { en: 'Bellhollow', fi: 'Bellhollow' },
      text: {
        en: 'A village in the fold of a valley, and a bell above it. For as long as anyone remembers, the bell has called Bellhollow to work, to prayer and to the bedsides of the sick.',
        fi: 'Laakson pohjalla on kylä ja sen yllä kello. Niin kauan kuin kukaan muistaa, kello on kutsunut Bellhollowin väen töihin, rukoukseen ja sairaiden vuoteille.'
      }
    },
    {
      id: 'covenant',
      title: { en: 'The new covenant', fi: 'Uusi liitto' },
      text: {
        en: 'After the fever winter, Prior Corven of the monastery offered a new covenant: in Bellhollow, no one would ever be left to fail alone again. The village swore it, and the bell was rung over the words.',
        fi: 'Kuumetalven jälkeen luostarin priori Corven tarjosi kylälle uutta liittoa: Bellhollowissa ketään ei enää koskaan jätettäisi yksin. Kylä vannoi liiton, ja kelloa soitettiin valan vahvistukseksi.'
      }
    },
    {
      id: 'toll',
      title: { en: 'A wrong note', fi: 'Väärä sävel' },
      text: {
        en: 'Since then the bell has not sounded right. Some who hear it rise in the night and walk out of the village, and they do not come back. Mara’s prayers no longer reach Auren.',
        fi: 'Siitä asti kello ei ole soinut oikein. Osa sen kuulijoista nousee yöllä ja kävelee pois kylästä, eivätkä he palaa. Maran rukoukset eivät enää tavoita Aurenia.'
      }
    },
    {
      id: 'pupil',
      title: { en: 'Mara’s pupil', fi: 'Maran oppilas' },
      text: {
        en: 'You learned to heal at Mara’s side, then took the road before the covenant was sworn. Your name was never written in Corven’s register.',
        fi: 'Opit parantamaan Maran rinnalla ja lähdit taipaleelle ennen kuin liitto vannottiin. Nimeäsi ei koskaan kirjoitettu Corvenin rekisteriin.'
      }
    },
    {
      id: 'letter',
      title: { en: 'The letter', fi: 'Kirje' },
      // {lead} is "Edda, the letter found you on the pilgrim road." (see leadFor).
      text: {
        en: '{lead} “Bellhollow has fallen silent. My prayers no longer reach Auren. Come to the chapel. I am afraid the bell has learned to listen. — Mara”',
        fi: '{lead} ”Bellhollow on vaiennut. Rukoukseni eivät enää tavoita Aurenia. Tule kappeliin. Pelkään, että kello on oppinut kuuntelemaan. – Mara”'
      }
    },
    {
      id: 'arrival',
      title: { en: 'The road in', fi: 'Perillä' },
      text: {
        en: 'You come up the south road. The square is quiet, and the bell does not ring. Mara is waiting for you in the market square.',
        fi: 'Nouset kylään etelätietä pitkin. Tori on hiljainen, eikä kello soi. Mara odottaa sinua siellä.'
      }
    }
  ];
  // Where the letter found the pilgrim, by background (vestry.js C.BACKGROUNDS).
  const WHERE = {
    ringer: { en: 'beneath a cracked bell, two valleys away', fi: 'haljenneen kellon alla kahden laakson takana' },
    novice: { en: 'among the night lamps of the hospice', fi: 'saattokodin yölamppujen ääressä' },
    penitent: { en: 'on the pilgrim road', fi: 'pyhiinvaellustiellä' },
    none: { en: 'on the road', fi: 'tiellä' }
  };
  const UI = {
    en: {
      eyebrow: 'PROLOGUE',
      next: 'Continue',
      begin: 'Enter Bellhollow',
      back: 'Back',
      skip: 'Ohita / Skip',
      lang: 'Suomeksi',
      langLabel: 'Lue suomeksi',
      hint: 'Enter, Space or click to continue · Esc to skip'
    },
    fi: {
      eyebrow: 'PROLOGI',
      next: 'Jatka',
      begin: 'Astu Bellhollowiin',
      back: 'Takaisin',
      skip: 'Ohita / Skip',
      lang: 'In English',
      langLabel: 'Read in English',
      hint: 'Enter, välilyönti tai napsautus jatkaa · Esc ohittaa'
    }
  };
  // What the game says when the prologue hands over (Game#prologueHandoff).
  const HANDOFF = {
    noteTitle: { en: 'The road to Bellhollow', fi: 'Tie Bellhollowiin' },
    note: {
      en: 'Mara’s letter found you {where}. Since Corven’s covenant was sworn, Bellhollow’s bell has rung wrong, and people who hear it walk out in the night. Your name is not in his register. Find Mara in the market square.',
      fi: 'Maran kirje tavoitti sinut {where}. Corvenin liiton vannomisesta asti Bellhollowin kello on soinut väärin, ja sen kuulijoita kävelee yöllä pois kylästä. Nimeäsi ei ole hänen rekisterissään. Etsi Mara torilta.'
    },
    call: { en: '“You came. Over here, by the table.”', fi: '”Sinä tulit. Tänne, pöydän luo.”' },
    task: {
      en: 'Speak to Mara in the market square. The task card and its arrow lead you to her.',
      fi: 'Puhu Maran kanssa torilla. Tehtäväkortti ja sen nuoli näyttävät tien.'
    }
  };

  const pick = (o, lang) => (o && (o[lang] ?? o.en)) || '';
  /** 'fi' or 'en': a stored choice wins, then the browser's preferred languages. */
  function prologueLang({ stored, languages } = {}) {
    if (stored === 'fi' || stored === 'en') return stored;
    const list = Array.isArray(languages) ? languages : [languages];
    return list.some(l => /^fi\b/i.test(String(l || ''))) ? 'fi' : 'en';
  }
  /** "Edda, the letter found you on the pilgrim road." with or without a name. */
  function leadFor(lang, { name, background } = {}) {
    const where = pick(WHERE[background] || WHERE.none, lang),
      n = typeof name === 'string' && name.trim() ? name.trim() : '';
    if (lang === 'fi') return (n ? n + ', kirje' : 'Kirje') + ' tavoitti sinut ' + where + '.';
    return (n ? n + ', the letter' : 'The letter') + ' found you ' + where + '.';
  }
  /** The cards with every string resolved for one language and pilgrim. */
  function prologueCards(lang = 'en', pilgrim = {}) {
    const lead = leadFor(lang, pilgrim);
    return CARDS.map((c, i) => ({
      id: c.id,
      index: i,
      title: pick(c.title, lang),
      text: pick(c.text, lang).replace('{lead}', lead)
    }));
  }
  /** The prologue plays for a new pilgrimage only, never on Continue or Import. */
  function prologueWanted(kind, flags) {
    return kind === 'new' && !(flags && flags.prologueSeen);
  }

  /**
   * The card sequence without any DOM: `next` (the last card finishes), `back`,
   * `skip` and `show(i)`. `onDone({ skipped, at, lang })` runs exactly once.
   */
  function PrologueRun({ count = CARDS.length, onShow = () => {}, onDone = () => {}, lang = 'en' } = {}) {
    let index = 0,
      done = false;
    const run = {
      lang,
      get index() {
        return index;
      },
      get done() {
        return done;
      },
      count,
      show(i) {
        if (done) return false;
        index = Math.max(0, Math.min(count - 1, i));
        onShow(index, run);
        return true;
      },
      next() {
        if (done) return false;
        if (index >= count - 1) return run.finish(false);
        return run.show(index + 1);
      },
      back() {
        return !done && index > 0 && run.show(index - 1);
      },
      skip() {
        return run.finish(true);
      },
      finish(skipped) {
        if (done) return false;
        done = true;
        onDone({ skipped, at: index, lang: run.lang });
        return true;
      }
    };
    return run;
  }

  /** FNV-1a of every card's text, both languages: browser evidence records it. */
  function prologueTextHash() {
    const s = JSON.stringify([CARDS, WHERE, UI]);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
    return h.toString(16);
  }
  C.prologueTextHash = prologueTextHash;
  C.PROLOGUE = { revision: REVISION, cards: CARDS, where: WHERE, ui: UI, handoff: HANDOFF, langKey: LANG_KEY };
  C.prologueLang = prologueLang;
  C.prologueCards = prologueCards;
  C.prologueWanted = prologueWanted;
  C.PrologueRun = PrologueRun;

  // ------------------------------------------------------------------ the game side
  const G = C.Game?.prototype;
  if (G) {
    /**
     * After the prologue (finished or skipped) on a new pilgrimage: records it in
     * the save, writes the journal entry and lets Mara call out. The objective is
     * the existing prologue quest's first step (story.js st_opening).
     */
    G.prologueHandoff = function ({ lang = 'en', skipped = false } = {}) {
      const f = this.flags;
      if (f.prologueSeen) return false;
      f.prologueSeen = REVISION;
      if (skipped) f.prologueSkipped = true;
      const p = this.player,
        where = pick(WHERE[p.background] || WHERE.none, lang);
      this.addNote(pick(HANDOFF.noteTitle, lang), pick(HANDOFF.note, lang).replace('{where}', where));
      const mara = this.npcs.find(n => n.npc === 'mara');
      if (mara) mara.face = p.x < mara.x ? -1 : 1;
      // Review r1 #16: one greeting, not two at once. The caption carries it; the
      // notice only when captions are turned off.
      if (this.settings?.captions === false) this.toast('Mara', pick(HANDOFF.call, lang));
      this.emit('caption', { text: 'Mara: ' + pick(HANDOFF.call, lang) });
      this.emit('changed');
      this.emit('save');
      return true;
    };
    // Saves from before the prologue existed have already begun their journey:
    // mark them as seen so nothing replays on Continue.
    const load = G.load;
    G.load = function (s) {
      const ok = load.call(this, s);
      if (ok && !this.flags.prologueSeen) {
        this.flags.prologueSeen = REVISION;
        this.flags.prologueLegacy = true;
      }
      return ok;
    };
  }

  // ------------------------------------------------------------------ the pictures
  // Each painter draws one card's scene into (0,0)-(w,h). The text panel covers
  // the lower third, so the subject sits in the upper middle. Deterministic.
  const hash = n => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  function grad(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const [o, col] of stops) g.addColorStop(o, col);
    return g;
  }
  function glow(c, x, y, r, col, alpha = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  function ridge(c, w, h, base, amp, seed, col) {
    c.beginPath();
    c.moveTo(0, h);
    for (let i = 0; i <= 48; i++) {
      const x = (i / 48) * w,
        y =
          base -
          amp *
            (0.55 * Math.sin(i * 0.21 + seed) +
              0.3 * Math.sin(i * 0.57 + seed * 2.3) +
              0.15 * Math.sin(i * 1.31 + seed * 0.7));
      c.lineTo(x, y);
    }
    c.lineTo(w, h);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  function house(c, x, y, s, col, lit) {
    c.fillStyle = col;
    c.fillRect(x - s * 0.5, y - s * 0.55, s, s * 0.55);
    c.beginPath();
    c.moveTo(x - s * 0.62, y - s * 0.5);
    c.lineTo(x, y - s * 0.95);
    c.lineTo(x + s * 0.62, y - s * 0.5);
    c.closePath();
    c.fill();
    if (lit) {
      c.fillStyle = '#e8a64f';
      c.fillRect(x - s * 0.18, y - s * 0.36, s * 0.14, s * 0.14);
      glow(c, x - s * 0.11, y - s * 0.29, s * 0.5, 'rgba(232,166,79,0.35)');
    }
  }
  function tower(c, x, y, s, col, bellCol) {
    c.fillStyle = col;
    c.fillRect(x - s * 0.22, y - s * 1.6, s * 0.44, s * 1.6);
    c.beginPath();
    c.moveTo(x - s * 0.3, y - s * 1.6);
    c.lineTo(x, y - s * 2.15);
    c.lineTo(x + s * 0.3, y - s * 1.6);
    c.closePath();
    c.fill();
    // The open belfry and its bell.
    c.fillStyle = '#0c0907';
    c.fillRect(x - s * 0.13, y - s * 1.5, s * 0.26, s * 0.3);
    if (bellCol) bell(c, x, y - s * 1.47, s * 0.2, bellCol);
  }
  function bell(c, x, y, s, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - s * 0.3, y);
    c.quadraticCurveTo(x - s * 0.36, y + s * 0.55, x - s * 0.6, y + s * 1.05);
    c.lineTo(x + s * 0.6, y + s * 1.05);
    c.quadraticCurveTo(x + s * 0.36, y + s * 0.55, x + s * 0.3, y);
    c.quadraticCurveTo(x, y - s * 0.22, x - s * 0.3, y);
    c.fill();
  }
  function figure(c, x, y, s, col, hood = true) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - s * 0.28, y);
    c.lineTo(x - s * 0.17, y - s * 0.72);
    c.quadraticCurveTo(x, y - s * 0.86, x + s * 0.17, y - s * 0.72);
    c.lineTo(x + s * 0.28, y);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(x, y - s * 0.86, s * (hood ? 0.15 : 0.12), 0, Math.PI * 2);
    c.fill();
  }
  function candle(c, x, y, s) {
    c.fillStyle = '#d8c7a1';
    c.fillRect(x - s * 0.08, y - s * 0.6, s * 0.16, s * 0.6);
    glow(c, x, y - s * 0.72, s * 1.4, 'rgba(240,180,90,0.45)');
    c.fillStyle = '#ffd98a';
    c.beginPath();
    c.ellipse(x, y - s * 0.72, s * 0.05, s * 0.12, 0, 0, Math.PI * 2);
    c.fill();
  }
  function grain(c, w, h, seed) {
    // Sparse specks and a vignette: the painted-plate texture of the title art.
    c.save();
    for (let i = 0; i < 260; i++) {
      c.globalAlpha = 0.05 + hash(seed + i * 3.1) * 0.06;
      c.fillStyle = hash(seed + i) > 0.5 ? '#f3dfb3' : '#000';
      c.fillRect(hash(seed + i * 1.7) * w, hash(seed + i * 2.9) * h, 1.5, 1.5);
    }
    c.restore();
    const v = c.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(4,3,2,0.78)');
    c.fillStyle = v;
    c.fillRect(0, 0, w, h);
  }
  function stars(c, w, h, seed, n = 60) {
    c.fillStyle = '#e9dcc0';
    for (let i = 0; i < n; i++) {
      c.globalAlpha = 0.2 + hash(seed + i) * 0.5;
      c.fillRect(hash(seed + i * 4.3) * w, hash(seed + i * 7.1) * h * 0.45, 1.3, 1.3);
    }
    c.globalAlpha = 1;
  }
  const PAINT = {
    valley(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#1b2421'], [0.35, '#5a4a33'], [0.55, '#a8743d'], [0.62, '#3a2c20'], [1, '#0d0a08']]);
      c.fillRect(0, 0, w, h);
      glow(c, w * 0.62, h * 0.5, h * 0.55, 'rgba(240,170,90,0.45)');
      ridge(c, w, h, h * 0.5, h * 0.06, 1.2, '#4a3d30');
      ridge(c, w, h, h * 0.57, h * 0.05, 4.1, '#2d261f');
      const s = Math.min(w, h) * 0.06,
        cx = w * 0.5,
        gy = h * 0.6;
      [[-3.2, 0.8, 0], [-2.1, 1, 1], [-1.1, 0.9, 0], [1.2, 1, 1], [2.3, 0.85, 0], [3.3, 0.75, 1], [-4.2, 0.7, 0]].forEach(([dx, k, lit]) =>
        house(c, cx + dx * s, gy + Math.abs(dx) * s * 0.05, s * k, '#17120e', lit)
      );
      tower(c, cx, gy, s * 1.25, '#1a1410', '#b98a45');
      ridge(c, w, h, h * 0.72, h * 0.04, 7.7, '#120e0b');
    },
    covenant(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#0c0a08'], [0.5, '#231a12'], [1, '#0a0806']]);
      c.fillRect(0, 0, w, h);
      const cx = w * 0.5,
        s = Math.min(w, h);
      // Light falling from the belfry.
      c.save();
      c.globalAlpha = 0.16;
      c.fillStyle = '#e9c27f';
      c.beginPath();
      c.moveTo(cx - s * 0.05, 0);
      c.lineTo(cx + s * 0.05, 0);
      c.lineTo(cx + s * 0.32, h * 0.66);
      c.lineTo(cx - s * 0.32, h * 0.66);
      c.closePath();
      c.fill();
      c.restore();
      c.fillStyle = '#2a1f16';
      c.fillRect(cx - s * 0.36, h * 0.08, s * 0.72, s * 0.035);
      glow(c, cx, h * 0.3, s * 0.3, 'rgba(210,150,70,0.35)');
      bell(c, cx, h * 0.12, s * 0.26, '#a9783b');
      c.fillStyle = 'rgba(255,230,170,0.25)';
      c.fillRect(cx - s * 0.06, h * 0.16, s * 0.02, s * 0.18);
      // The lectern and the open register.
      const ly = h * 0.62;
      c.fillStyle = '#1b130d';
      c.fillRect(cx - s * 0.03, ly, s * 0.06, h * 0.2);
      c.beginPath();
      c.moveTo(cx - s * 0.2, ly + s * 0.01);
      c.lineTo(cx + s * 0.2, ly + s * 0.01);
      c.lineTo(cx + s * 0.16, ly - s * 0.05);
      c.lineTo(cx - s * 0.16, ly - s * 0.05);
      c.closePath();
      c.fill();
      c.fillStyle = '#d9c8a0';
      c.beginPath();
      c.moveTo(cx - s * 0.17, ly - s * 0.045);
      c.lineTo(cx, ly - s * 0.03);
      c.lineTo(cx + s * 0.17, ly - s * 0.045);
      c.lineTo(cx + s * 0.15, ly - s * 0.08);
      c.lineTo(cx, ly - s * 0.065);
      c.lineTo(cx - s * 0.15, ly - s * 0.08);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(60,40,25,0.6)';
      c.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(cx - s * 0.13, ly - s * (0.07 - i * 0.008));
        c.lineTo(cx - s * 0.03, ly - s * (0.06 - i * 0.008));
        c.moveTo(cx + s * 0.03, ly - s * (0.06 - i * 0.008));
        c.lineTo(cx + s * 0.13, ly - s * (0.07 - i * 0.008));
        c.stroke();
      }
      for (const dx of [-0.36, -0.28, 0.28, 0.36]) candle(c, cx + dx * s, ly + s * 0.03, s * 0.09);
      // Kneeling figures at the edges.
      for (const dx of [-0.46, 0.46]) figure(c, cx + dx * s, h * 0.86, s * 0.22, '#0f0b08');
    },
    toll(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#13201f'], [0.42, '#3a4a44'], [0.6, '#22302c'], [1, '#080908']]);
      c.fillRect(0, 0, w, h);
      stars(c, w, h, 3);
      const s = Math.min(w, h) * 0.06;
      // Distant monastery on a hill, one cold light.
      ridge(c, w, h, h * 0.45, h * 0.05, 2.5, '#1d2826');
      c.fillStyle = '#0d1211';
      c.fillRect(w * 0.76, h * 0.33, s * 1.6, s * 0.9);
      c.fillRect(w * 0.79, h * 0.27, s * 0.35, s * 0.6);
      glow(c, w * 0.8, h * 0.36, s * 2.4, 'rgba(170,205,190,0.45)');
      // Rings spreading from the tower: the wrong note.
      const tx = w * 0.3,
        ty = h * 0.42;
      c.strokeStyle = 'rgba(190,220,200,0.42)';
      for (let i = 1; i <= 4; i++) {
        c.lineWidth = 2.5 - i * 0.4;
        c.beginPath();
        c.ellipse(tx, ty, s * 1.6 * i, s * 0.8 * i, 0, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
      }
      ridge(c, w, h, h * 0.58, h * 0.02, 5, '#111816');
      tower(c, tx, h * 0.6, s * 1.3, '#090c0b', '#6f7d6f');
      house(c, w * 0.18, h * 0.62, s, '#0a0d0c', false);
      house(c, w * 0.42, h * 0.62, s * 0.9, '#0a0d0c', false);
      // Open doors, empty light.
      c.fillStyle = 'rgba(200,150,80,0.7)';
      c.fillRect(w * 0.18 - s * 0.1, h * 0.62 - s * 0.32, s * 0.2, s * 0.32);
      // The road and those walking it, away from the village.
      c.fillStyle = '#4a564d';
      c.beginPath();
      c.moveTo(w * 0.35, h);
      c.quadraticCurveTo(w * 0.55, h * 0.7, w * 0.78, h * 0.47);
      c.lineTo(w * 0.8, h * 0.47);
      c.quadraticCurveTo(w * 0.62, h * 0.72, w * 0.55, h);
      c.closePath();
      c.fill();
      [[0.52, 0.8, 1], [0.6, 0.67, 0.8], [0.67, 0.59, 0.65], [0.72, 0.53, 0.52]].forEach(([x, y, k]) =>
        figure(c, w * x, h * y, s * 1.3 * k, '#050606')
      );
    },
    pupil(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#0b0806'], [1, '#160f0a']]);
      c.fillRect(0, 0, w, h);
      const s = Math.min(w, h),
        cx = w * 0.5,
        ly = h * 0.36;
      glow(c, cx, ly, s * 0.62, 'rgba(236,170,90,0.55)');
      // The lamp.
      c.fillStyle = '#3a2a1a';
      c.fillRect(cx - s * 0.015, ly, s * 0.03, s * 0.1);
      c.fillStyle = '#ffdb94';
      c.beginPath();
      c.ellipse(cx, ly - s * 0.01, s * 0.012, s * 0.03, 0, 0, Math.PI * 2);
      c.fill();
      // The bed and the sleeper.
      c.fillStyle = '#20160e';
      c.fillRect(cx + s * 0.05, h * 0.55, s * 0.42, s * 0.06);
      c.fillStyle = '#cdb994';
      c.beginPath();
      c.ellipse(cx + s * 0.27, h * 0.545, s * 0.2, s * 0.035, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = '#2b1f15';
      c.beginPath();
      c.arc(cx + s * 0.09, h * 0.535, s * 0.03, 0, Math.PI * 2);
      c.fill();
      // Mara seated, the pupil leaning in with a bowl.
      figure(c, cx - s * 0.1, h * 0.66, s * 0.3, '#0d0906');
      figure(c, cx - s * 0.28, h * 0.68, s * 0.34, '#0a0705');
      c.fillStyle = '#8f6a3d';
      c.beginPath();
      c.ellipse(cx - s * 0.17, h * 0.54, s * 0.04, s * 0.015, 0, 0, Math.PI);
      c.fill();
      c.fillStyle = '#120d09';
      c.fillRect(0, h * 0.74, w, h * 0.26);
    },
    letter(c, w, h) {
      c.fillStyle = grad(c, 0, 0, w, h, [[0, '#1d140d'], [1, '#0b0806']]);
      c.fillRect(0, 0, w, h);
      const s = Math.min(w, h),
        cx = w * 0.5,
        cy = h * 0.36;
      // Table boards.
      c.strokeStyle = 'rgba(0,0,0,0.35)';
      c.lineWidth = 2;
      for (let i = -6; i <= 6; i++) {
        c.beginPath();
        c.moveTo(cx + i * s * 0.16, 0);
        c.lineTo(cx + i * s * 0.16 + s * 0.08, h);
        c.stroke();
      }
      glow(c, cx + s * 0.36, cy - s * 0.05, s * 0.55, 'rgba(240,175,85,0.4)');
      c.save();
      c.translate(cx, cy);
      c.rotate(-0.08);
      c.fillStyle = '#d6c296';
      c.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.4);
      c.fillStyle = 'rgba(120,90,50,0.25)';
      c.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.03);
      c.strokeStyle = 'rgba(50,35,20,0.7)';
      c.lineWidth = Math.max(1, s * 0.0025);
      for (let r = 0; r < 7; r++) {
        c.beginPath();
        const y = -s * 0.13 + r * s * 0.04,
          end = r === 6 ? 0.05 : 0.25 - hash(r) * 0.06;
        c.moveTo(-s * 0.25, y);
        for (let x = -0.25; x < end; x += 0.02) c.lineTo(x * s, y + Math.sin(x * 90 + r) * s * 0.004);
        c.stroke();
      }
      // The wax seal with a bell.
      c.fillStyle = '#7a2421';
      c.beginPath();
      c.arc(s * 0.19, s * 0.13, s * 0.04, 0, Math.PI * 2);
      c.fill();
      bell(c, s * 0.19, s * 0.105, s * 0.045, '#b2433b');
      c.restore();
      candle(c, cx + s * 0.4, cy + s * 0.2, s * 0.22);
    },
    arrival(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#141a19'], [0.45, '#3b3326'], [0.6, '#6a4a2a'], [1, '#0c0a08']]);
      c.fillRect(0, 0, w, h);
      stars(c, w, h, 9, 30);
      const s = Math.min(w, h) * 0.07,
        cx = w * 0.5,
        gy = h * 0.55;
      ridge(c, w, h, h * 0.5, h * 0.03, 6.2, '#2a2219');
      // The quiet village beyond the gate.
      [[-2.6, 0.9, 1], [-1.5, 1, 0], [1.6, 1, 0], [2.7, 0.85, 1]].forEach(([dx, k, lit]) =>
        house(c, cx + dx * s, gy, s * k, '#15110d', lit)
      );
      tower(c, cx + s * 0.4, gy, s * 1.1, '#130f0c', '#5f4a2c');
      // The road up to the square.
      c.fillStyle = '#3d3223';
      c.beginPath();
      c.moveTo(cx - s * 2.4, h);
      c.lineTo(cx - s * 0.35, gy + s * 0.05);
      c.lineTo(cx + s * 0.35, gy + s * 0.05);
      c.lineTo(cx + s * 2.4, h);
      c.closePath();
      c.fill();
      // Gate posts and a lantern.
      c.fillStyle = '#100c09';
      c.fillRect(cx - s * 1.3, gy - s * 0.4, s * 0.18, s * 1.6);
      c.fillRect(cx + s * 1.12, gy - s * 0.4, s * 0.18, s * 1.6);
      glow(c, cx + s * 1.21, gy - s * 0.5, s * 1.5, 'rgba(240,170,80,0.5)');
      c.fillStyle = '#ffd283';
      c.fillRect(cx + s * 1.16, gy - s * 0.6, s * 0.1, s * 0.14);
      // Mara by the square, small; the pilgrim close, from behind.
      glow(c, cx + s * 0.15, gy - s * 0.1, s * 1.1, 'rgba(240,170,80,0.3)');
      figure(c, cx + s * 0.15, gy + s * 0.12, s * 0.6, '#0c0907');
      glow(c, cx + s * 0.15, gy - s * 0.2, s * 0.6, 'rgba(240,170,80,0.18)');
      figure(c, cx - s * 0.55, h * 0.76, s * 1.7, '#070504');
    }
  };
  /** Paints card `id` into a 2D context (unknown ids get a plain dusk). */
  function paintPrologue(c, id, w, h) {
    c.save();
    (PAINT[id] || PAINT.valley)(c, w, h);
    c.restore();
    c.globalAlpha = 1;
    grain(c, w, h, CARDS.findIndex(k => k.id === id) * 97 + 13);
  }
  C.paintPrologue = paintPrologue;
  C.PROLOGUE.painters = Object.keys(PAINT);

  // ------------------------------------------------------------------ the view
  const doc = globalThis.document;
  if (!doc?.createElement) return;
  const CSS =
    '#prologue{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#050403;color:#ecdcbc;overflow:hidden;font-family:var(--plate-serif,Georgia,serif)}' +
    '#prologue::backdrop{background:#050403}' +
    '#prologue .pl-stage{position:absolute;inset:0;transition:opacity .45s ease}' +
    '#prologue.pl-out .pl-stage{opacity:0}' +
    '#prologue canvas{position:absolute;inset:0;width:100%;height:100%;display:block;transform-origin:50% 40%;animation:pl-drift 14s ease-out both}' +
    '@keyframes pl-drift{from{transform:scale(1.0)}to{transform:scale(1.05)}}' +
    '#prologue .pl-shade{position:absolute;left:0;right:0;bottom:0;height:52%;background:linear-gradient(0deg,#050403f2 0%,#050403d9 48%,#05040300 100%);pointer-events:none}' +
    '#prologue .pl-card{position:absolute;left:50%;bottom:max(64px,9vh);transform:translateX(-50%);width:min(860px,88vw);text-align:center}' +
    '#prologue .pl-eyebrow{display:block;font:600 clamp(10px,1.05vh,13px)/1.2 system-ui,sans-serif;letter-spacing:.32em;color:#b99a62;margin-bottom:clamp(4px,1vh,10px)}' +
    '#prologue h2{margin:0 0 clamp(6px,1.4vh,14px);font-weight:400;font-size:clamp(22px,4.2vh,44px);letter-spacing:.06em;color:#e7c78c;text-shadow:0 2px 10px #000}' +
    '#prologue p.pl-text{margin:0 auto;max-width:44em;font-size:clamp(15px,2.45vh,25px);line-height:1.5;color:#efe1c4;text-shadow:0 1px 6px #000}' +
    '#prologue .pl-top{position:absolute;top:max(14px,2vh);right:max(14px,2vw);left:max(14px,2vw);display:flex;justify-content:space-between;align-items:center;gap:10px;z-index:2}' +
    '#prologue .pl-dots{display:flex;gap:8px}' +
    '#prologue .pl-dots i{width:9px;height:9px;transform:rotate(45deg);border:1px solid #a7803f;background:transparent}' +
    '#prologue .pl-dots i.on{background:#e2c18b}' +
    '#prologue .pl-tools{display:flex;gap:8px}' +
    '#prologue button{font:600 14px/1 var(--plate-serif,Georgia,serif);color:#efe1c4;background:#1d1510d9;border:1px solid #8d6c3c;padding:10px 16px;min-height:40px;cursor:pointer}' +
    '#prologue button:hover,#prologue button:focus-visible{border-color:#e2c18b;color:#fff;outline:none;box-shadow:0 0 0 2px #e2c18b55}' +
    '#prologue .pl-skip kbd,#prologue .pl-next kbd{font:11px system-ui,sans-serif;border:1px solid #8d6c3c;padding:1px 4px;margin-left:8px;color:#c9b089}' +
    '#prologue .pl-foot{position:absolute;left:50%;bottom:max(14px,2vh);transform:translateX(-50%);display:flex;gap:10px;align-items:center;white-space:nowrap}' +
    '#prologue .pl-next{background:#5b3f1fe6;border-color:#d0a865}' +
    '#prologue .pl-hint{position:absolute;right:max(14px,2vw);bottom:max(20px,2.6vh);font:12px system-ui,sans-serif;color:#a5947a;max-width:30vw;text-align:right}' +
    '#prologue .pl-card>*{transition:opacity .45s ease .12s}' +
    '#prologue.pl-out .pl-card>*{opacity:0}' +
    '@media (max-height:620px){#prologue .pl-card{bottom:58px;width:min(900px,90vw)}#prologue .pl-shade{height:62%}#prologue button{min-height:36px;padding:8px 12px;font-size:13px}#prologue .pl-hint{display:none}}' +
    '@media (max-width:700px){#prologue .pl-hint{display:none}#prologue .pl-card{width:92vw}}' +
    '@media (prefers-reduced-motion:reduce){#prologue canvas{animation:none}#prologue .pl-stage,#prologue .pl-card>*{transition:none}}';
  function ensureStyle() {
    if (doc.getElementById('prologue-style')) return;
    const st = doc.createElement('style');
    st.id = 'prologue-style';
    st.textContent = CSS;
    doc.head.append(st);
  }
  const storage = () => {
    try {
      return globalThis.localStorage;
    } catch {
      return null;
    }
  };
  function storedLang() {
    try {
      return storage()?.getItem(LANG_KEY);
    } catch {
      return null;
    }
  }
  /**
   * Shows the prologue. `pilgrim` = { name, background } for the letter card.
   * `onDone({ skipped, at, lang })` runs once when it closes. Returns the run.
   * Headless automation (navigator.webdriver) skips it at once so the repo's
   * browser tools keep starting games; set `window.ClericPrologueForce = true`
   * first to see it there.
   */
  function play({ pilgrim = {}, onDone = () => {}, sound } = {}) {
    let lang = prologueLang({ stored: storedLang(), languages: globalThis.navigator?.languages || globalThis.navigator?.language });
    if (globalThis.navigator?.webdriver && !globalThis.ClericPrologueForce) {
      const run = PrologueRun({ lang, onDone });
      run.skip();
      return run;
    }
    ensureStyle();
    doc.getElementById('prologue')?.remove();
    const d = doc.createElement('dialog');
    d.id = 'prologue';
    d.setAttribute('aria-labelledby', 'prologue-title');
    d.innerHTML =
      '<div class="pl-stage"><canvas aria-hidden="true"></canvas><div class="pl-shade"></div></div>' +
      '<div class="pl-top"><div class="pl-dots" aria-hidden="true"></div><div class="pl-tools"><button type="button" class="pl-lang"></button><button type="button" class="pl-skip"></button></div></div>' +
      '<div class="pl-card" aria-live="polite"><span class="pl-eyebrow"></span><h2 id="prologue-title"></h2><p class="pl-text"></p></div>' +
      '<div class="pl-foot"><button type="button" class="pl-back"></button><button type="button" class="pl-next"></button></div>' +
      '<div class="pl-hint"></div>';
    const $ = s => d.querySelector(s),
      canvas = $('canvas'),
      dots = $('.pl-dots');
    for (let i = 0; i < CARDS.length; i++) dots.append(doc.createElement('i'));
    let cards = prologueCards(lang, pilgrim),
      swap = null;
    function paint(i) {
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1),
        w = Math.max(1, d.clientWidth || globalThis.innerWidth || 1280),
        h = Math.max(1, d.clientHeight || globalThis.innerHeight || 720);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const c = canvas.getContext('2d');
      if (!c) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintPrologue(c, CARDS[i].id, w, h);
      // Restart the slow drift for the new picture.
      canvas.style.animation = 'none';
      void canvas.offsetWidth;
      canvas.style.animation = '';
    }
    function fill(i) {
      const ui = UI[lang],
        card = cards[i];
      d.lang = lang;
      $('.pl-eyebrow').textContent = ui.eyebrow + ' · ' + (i + 1) + ' / ' + cards.length;
      $('#prologue-title').textContent = card.title;
      $('.pl-text').textContent = card.text;
      $('.pl-skip').innerHTML = ui.skip + '<kbd>Esc</kbd>';
      $('.pl-lang').textContent = ui.lang;
      $('.pl-lang').setAttribute('aria-label', ui.langLabel);
      $('.pl-lang').setAttribute('lang', lang === 'fi' ? 'en' : 'fi');
      $('.pl-back').textContent = ui.back;
      $('.pl-back').hidden = i === 0;
      $('.pl-next').innerHTML = (i === cards.length - 1 ? ui.begin : ui.next) + ' ▸<kbd>Enter</kbd>';
      $('.pl-hint').textContent = C.say?.(ui.hint) ?? ui.hint;
      [...dots.children].forEach((e, k) => e.classList.toggle('on', k <= i));
    }
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const run = PrologueRun({
      lang,
      onShow(i) {
        clearTimeout(swap);
        if (reduced || !d.dataset.ready) {
          fill(i);
          paint(i);
          d.dataset.ready = '1';
          return;
        }
        d.classList.add('pl-out');
        swap = setTimeout(() => {
          fill(i);
          paint(i);
          d.classList.remove('pl-out');
          $('.pl-next').focus();
        }, 420);
      },
      onDone(result) {
        clearTimeout(swap);
        globalThis.removeEventListener?.('resize', resize);
        const close = () => {
          if (d.open) d.close();
          d.remove();
          onDone(result);
        };
        if (reduced) return close();
        d.classList.add('pl-out');
        setTimeout(close, 380);
      }
    });
    const resize = () => paint(run.index);
    const click = (sel, fn) => ($(sel).onclick = e => {
      e.stopPropagation();
      sound?.play?.('ui');
      fn();
    });
    click('.pl-next', () => run.next());
    click('.pl-back', () => run.back());
    click('.pl-skip', () => run.skip());
    click('.pl-lang', () => {
      lang = lang === 'fi' ? 'en' : 'fi';
      run.lang = lang;
      try {
        storage()?.setItem(LANG_KEY, lang);
      } catch {}
      cards = prologueCards(lang, pilgrim);
      fill(run.index);
    });
    // A click anywhere else on the picture turns the page.
    d.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      run.next();
    });
    d.addEventListener('cancel', e => {
      e.preventDefault();
      run.skip();
    });
    d.addEventListener('keydown', e => {
      // Keys stay inside the prologue: the game behind it must not move or open windows.
      e.stopPropagation();
      // Enter/Space turn the page, also on Continue itself (handled here, with the
      // button's own activation prevented, so it cannot turn twice); on Skip, Back
      // and the language button they keep their usual meaning.
      const onButton = e.target?.closest?.('button:not(.pl-next)');
      // Review r1 #8: a held key does not race through the cards.
      if (e.repeat && ['Enter', ' ', 'ArrowRight', 'PageDown', 'Escape'].includes(e.key)) {
        e.preventDefault();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        run.skip();
      } else if ((e.key === 'Enter' || e.key === ' ') && !onButton) {
        e.preventDefault();
        run.next();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        run.next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'Backspace') {
        e.preventDefault();
        run.back();
      }
    });
    d.addEventListener('keyup', e => e.stopPropagation());
    doc.body.append(d);
    if (d.showModal) d.showModal();
    else d.setAttribute('open', '');
    globalThis.addEventListener?.('resize', resize);
    run.show(0);
    $('.pl-next').focus();
    d._run = run;
    return run;
  }
  C.Prologue = { play };
  // The title screen's own replay button (app.js adds one to Settings as well).
  const title = doc.getElementById?.('title-prologue');
  if (title) title.onclick = () => play({});
})();
