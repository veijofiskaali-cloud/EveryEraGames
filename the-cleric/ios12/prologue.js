"use strict";
(() => {
  var _a, _b;
  const C = globalThis.Cleric;
  const REVISION = 1;
  const LANG_KEY = (C.SAVE_KEY || "the-cleric-bellhollow-v1") + "-prologue-lang";
  const CARDS = [
    {
      id: "valley",
      title: { en: "Bellhollow", fi: "Bellhollow" },
      text: {
        en: "A village in the fold of a valley, and a bell above it. For as long as anyone remembers, the bell has called Bellhollow to work, to prayer and to the bedsides of the sick.",
        fi: "Laakson pohjalla on kyl\xE4 ja sen yll\xE4 kello. Niin kauan kuin kukaan muistaa, kello on kutsunut Bellhollowin v\xE4en t\xF6ihin, rukoukseen ja sairaiden vuoteille."
      }
    },
    {
      id: "covenant",
      title: { en: "The new covenant", fi: "Uusi liitto" },
      text: {
        en: "After the fever winter, Prior Corven of the monastery offered a new covenant: in Bellhollow, no one would ever be left to fail alone again. The village swore it, and the bell was rung over the words.",
        fi: "Kuumetalven j\xE4lkeen luostarin priori Corven tarjosi kyl\xE4lle uutta liittoa: Bellhollowissa ket\xE4\xE4n ei en\xE4\xE4 koskaan j\xE4tett\xE4isi yksin. Kyl\xE4 vannoi liiton, ja kelloa soitettiin valan vahvistukseksi."
      }
    },
    {
      id: "toll",
      title: { en: "A wrong note", fi: "V\xE4\xE4r\xE4 s\xE4vel" },
      text: {
        en: "Since then the bell has not sounded right. Some who hear it rise in the night and walk out of the village, and they do not come back. Mara\u2019s prayers no longer reach Auren.",
        fi: "Siit\xE4 asti kello ei ole soinut oikein. Osa sen kuulijoista nousee y\xF6ll\xE4 ja k\xE4velee pois kyl\xE4st\xE4, eiv\xE4tk\xE4 he palaa. Maran rukoukset eiv\xE4t en\xE4\xE4 tavoita Aurenia."
      }
    },
    {
      id: "pupil",
      title: { en: "Mara\u2019s pupil", fi: "Maran oppilas" },
      text: {
        en: "You learned to heal at Mara\u2019s side, then took the road before the covenant was sworn. Your name was never written in Corven\u2019s register.",
        fi: "Opit parantamaan Maran rinnalla ja l\xE4hdit taipaleelle ennen kuin liitto vannottiin. Nime\xE4si ei koskaan kirjoitettu Corvenin rekisteriin."
      }
    },
    {
      id: "letter",
      title: { en: "The letter", fi: "Kirje" },
      // {lead} is "Edda, the letter found you on the pilgrim road." (see leadFor).
      text: {
        en: "{lead} \u201CBellhollow has fallen silent. My prayers no longer reach Auren. Come to the chapel. I am afraid the bell has learned to listen. \u2014 Mara\u201D",
        fi: "{lead} \u201DBellhollow on vaiennut. Rukoukseni eiv\xE4t en\xE4\xE4 tavoita Aurenia. Tule kappeliin. Pelk\xE4\xE4n, ett\xE4 kello on oppinut kuuntelemaan. \u2013 Mara\u201D"
      }
    },
    {
      id: "arrival",
      title: { en: "The road in", fi: "Perill\xE4" },
      text: {
        en: "You come up the south road. The square is quiet, and the bell does not ring. Mara is waiting for you in the market square.",
        fi: "Nouset kyl\xE4\xE4n etel\xE4tiet\xE4 pitkin. Tori on hiljainen, eik\xE4 kello soi. Mara odottaa sinua siell\xE4."
      }
    }
  ];
  const WHERE = {
    ringer: { en: "beneath a cracked bell, two valleys away", fi: "haljenneen kellon alla kahden laakson takana" },
    novice: { en: "among the night lamps of the hospice", fi: "saattokodin y\xF6lamppujen \xE4\xE4ress\xE4" },
    penitent: { en: "on the pilgrim road", fi: "pyhiinvaellustiell\xE4" },
    none: { en: "on the road", fi: "tiell\xE4" }
  };
  const UI = {
    en: {
      eyebrow: "PROLOGUE",
      next: "Continue",
      begin: "Enter Bellhollow",
      back: "Back",
      skip: "Ohita / Skip",
      lang: "Suomeksi",
      langLabel: "Lue suomeksi",
      hint: "Enter, Space or click to continue \xB7 Esc to skip"
    },
    fi: {
      eyebrow: "PROLOGI",
      next: "Jatka",
      begin: "Astu Bellhollowiin",
      back: "Takaisin",
      skip: "Ohita / Skip",
      lang: "In English",
      langLabel: "Read in English",
      hint: "Enter, v\xE4lily\xF6nti tai napsautus jatkaa \xB7 Esc ohittaa"
    }
  };
  const HANDOFF = {
    noteTitle: { en: "The road to Bellhollow", fi: "Tie Bellhollowiin" },
    note: {
      en: "Mara\u2019s letter found you {where}. Since Corven\u2019s covenant was sworn, Bellhollow\u2019s bell has rung wrong, and people who hear it walk out in the night. Your name is not in his register. Find Mara in the market square.",
      fi: "Maran kirje tavoitti sinut {where}. Corvenin liiton vannomisesta asti Bellhollowin kello on soinut v\xE4\xE4rin, ja sen kuulijoita k\xE4velee y\xF6ll\xE4 pois kyl\xE4st\xE4. Nime\xE4si ei ole h\xE4nen rekisteriss\xE4\xE4n. Etsi Mara torilta."
    },
    call: { en: "\u201CYou came. Over here, by the table.\u201D", fi: "\u201DSin\xE4 tulit. T\xE4nne, p\xF6yd\xE4n luo.\u201D" },
    task: {
      en: "Speak to Mara in the market square. The task card and its arrow lead you to her.",
      fi: "Puhu Maran kanssa torilla. Teht\xE4v\xE4kortti ja sen nuoli n\xE4ytt\xE4v\xE4t tien."
    }
  };
  const pick = (o, lang) => {
    var _a2;
    return o && ((_a2 = o[lang]) != null ? _a2 : o.en) || "";
  };
  function prologueLang({ stored, languages } = {}) {
    if (stored === "fi" || stored === "en") return stored;
    const list = Array.isArray(languages) ? languages : [languages];
    return list.some((l) => /^fi\b/i.test(String(l || ""))) ? "fi" : "en";
  }
  function leadFor(lang, { name, background } = {}) {
    const where = pick(WHERE[background] || WHERE.none, lang), n = typeof name === "string" && name.trim() ? name.trim() : "";
    if (lang === "fi") return (n ? n + ", kirje" : "Kirje") + " tavoitti sinut " + where + ".";
    return (n ? n + ", the letter" : "The letter") + " found you " + where + ".";
  }
  function prologueCards(lang = "en", pilgrim = {}) {
    const lead = leadFor(lang, pilgrim);
    return CARDS.map((c, i) => ({
      id: c.id,
      index: i,
      title: pick(c.title, lang),
      text: pick(c.text, lang).replace("{lead}", lead)
    }));
  }
  function prologueWanted(kind, flags) {
    return kind === "new" && !(flags && flags.prologueSeen);
  }
  function PrologueRun({ count = CARDS.length, onShow = () => {
  }, onDone = () => {
  }, lang = "en" } = {}) {
    let index = 0, done = false;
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
  function prologueTextHash() {
    const s = JSON.stringify([CARDS, WHERE, UI]);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
    return h.toString(16);
  }
  C.prologueTextHash = prologueTextHash;
  C.PROLOGUE = { revision: REVISION, cards: CARDS, where: WHERE, ui: UI, handoff: HANDOFF, langKey: LANG_KEY };
  C.prologueLang = prologueLang;
  C.prologueCards = prologueCards;
  C.prologueWanted = prologueWanted;
  C.PrologueRun = PrologueRun;
  const G = (_a = C.Game) == null ? void 0 : _a.prototype;
  if (G) {
    G.prologueHandoff = function({ lang = "en", skipped = false } = {}) {
      var _a2;
      const f = this.flags;
      if (f.prologueSeen) return false;
      f.prologueSeen = REVISION;
      if (skipped) f.prologueSkipped = true;
      const p = this.player, where = pick(WHERE[p.background] || WHERE.none, lang);
      this.addNote(pick(HANDOFF.noteTitle, lang), pick(HANDOFF.note, lang).replace("{where}", where));
      const mara = this.npcs.find((n) => n.npc === "mara");
      if (mara) mara.face = p.x < mara.x ? -1 : 1;
      if (((_a2 = this.settings) == null ? void 0 : _a2.captions) === false) this.toast("Mara", pick(HANDOFF.call, lang));
      this.emit("caption", { text: "Mara: " + pick(HANDOFF.call, lang) });
      this.emit("changed");
      this.emit("save");
      return true;
    };
    const load = G.load;
    G.load = function(s) {
      const ok = load.call(this, s);
      if (ok && !this.flags.prologueSeen) {
        this.flags.prologueSeen = REVISION;
        this.flags.prologueLegacy = true;
      }
      return ok;
    };
  }
  const hash = (n) => {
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
    g.addColorStop(1, "rgba(0,0,0,0)");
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
      const x = i / 48 * w, y = base - amp * (0.55 * Math.sin(i * 0.21 + seed) + 0.3 * Math.sin(i * 0.57 + seed * 2.3) + 0.15 * Math.sin(i * 1.31 + seed * 0.7));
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
      c.fillStyle = "#e8a64f";
      c.fillRect(x - s * 0.18, y - s * 0.36, s * 0.14, s * 0.14);
      glow(c, x - s * 0.11, y - s * 0.29, s * 0.5, "rgba(232,166,79,0.35)");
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
    c.fillStyle = "#0c0907";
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
    c.fillStyle = "#d8c7a1";
    c.fillRect(x - s * 0.08, y - s * 0.6, s * 0.16, s * 0.6);
    glow(c, x, y - s * 0.72, s * 1.4, "rgba(240,180,90,0.45)");
    c.fillStyle = "#ffd98a";
    c.beginPath();
    c.ellipse(x, y - s * 0.72, s * 0.05, s * 0.12, 0, 0, Math.PI * 2);
    c.fill();
  }
  function grain(c, w, h, seed) {
    c.save();
    for (let i = 0; i < 260; i++) {
      c.globalAlpha = 0.05 + hash(seed + i * 3.1) * 0.06;
      c.fillStyle = hash(seed + i) > 0.5 ? "#f3dfb3" : "#000";
      c.fillRect(hash(seed + i * 1.7) * w, hash(seed + i * 2.9) * h, 1.5, 1.5);
    }
    c.restore();
    const v = c.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(4,3,2,0.78)");
    c.fillStyle = v;
    c.fillRect(0, 0, w, h);
  }
  function stars(c, w, h, seed, n = 60) {
    c.fillStyle = "#e9dcc0";
    for (let i = 0; i < n; i++) {
      c.globalAlpha = 0.2 + hash(seed + i) * 0.5;
      c.fillRect(hash(seed + i * 4.3) * w, hash(seed + i * 7.1) * h * 0.45, 1.3, 1.3);
    }
    c.globalAlpha = 1;
  }
  const PAINT = {
    valley(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, "#1b2421"], [0.35, "#5a4a33"], [0.55, "#a8743d"], [0.62, "#3a2c20"], [1, "#0d0a08"]]);
      c.fillRect(0, 0, w, h);
      glow(c, w * 0.62, h * 0.5, h * 0.55, "rgba(240,170,90,0.45)");
      ridge(c, w, h, h * 0.5, h * 0.06, 1.2, "#4a3d30");
      ridge(c, w, h, h * 0.57, h * 0.05, 4.1, "#2d261f");
      const s = Math.min(w, h) * 0.06, cx = w * 0.5, gy = h * 0.6;
      [[-3.2, 0.8, 0], [-2.1, 1, 1], [-1.1, 0.9, 0], [1.2, 1, 1], [2.3, 0.85, 0], [3.3, 0.75, 1], [-4.2, 0.7, 0]].forEach(
        ([dx, k, lit]) => house(c, cx + dx * s, gy + Math.abs(dx) * s * 0.05, s * k, "#17120e", lit)
      );
      tower(c, cx, gy, s * 1.25, "#1a1410", "#b98a45");
      ridge(c, w, h, h * 0.72, h * 0.04, 7.7, "#120e0b");
    },
    covenant(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, "#0c0a08"], [0.5, "#231a12"], [1, "#0a0806"]]);
      c.fillRect(0, 0, w, h);
      const cx = w * 0.5, s = Math.min(w, h);
      c.save();
      c.globalAlpha = 0.16;
      c.fillStyle = "#e9c27f";
      c.beginPath();
      c.moveTo(cx - s * 0.05, 0);
      c.lineTo(cx + s * 0.05, 0);
      c.lineTo(cx + s * 0.32, h * 0.66);
      c.lineTo(cx - s * 0.32, h * 0.66);
      c.closePath();
      c.fill();
      c.restore();
      c.fillStyle = "#2a1f16";
      c.fillRect(cx - s * 0.36, h * 0.08, s * 0.72, s * 0.035);
      glow(c, cx, h * 0.3, s * 0.3, "rgba(210,150,70,0.35)");
      bell(c, cx, h * 0.12, s * 0.26, "#a9783b");
      c.fillStyle = "rgba(255,230,170,0.25)";
      c.fillRect(cx - s * 0.06, h * 0.16, s * 0.02, s * 0.18);
      const ly = h * 0.62;
      c.fillStyle = "#1b130d";
      c.fillRect(cx - s * 0.03, ly, s * 0.06, h * 0.2);
      c.beginPath();
      c.moveTo(cx - s * 0.2, ly + s * 0.01);
      c.lineTo(cx + s * 0.2, ly + s * 0.01);
      c.lineTo(cx + s * 0.16, ly - s * 0.05);
      c.lineTo(cx - s * 0.16, ly - s * 0.05);
      c.closePath();
      c.fill();
      c.fillStyle = "#d9c8a0";
      c.beginPath();
      c.moveTo(cx - s * 0.17, ly - s * 0.045);
      c.lineTo(cx, ly - s * 0.03);
      c.lineTo(cx + s * 0.17, ly - s * 0.045);
      c.lineTo(cx + s * 0.15, ly - s * 0.08);
      c.lineTo(cx, ly - s * 0.065);
      c.lineTo(cx - s * 0.15, ly - s * 0.08);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(60,40,25,0.6)";
      c.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(cx - s * 0.13, ly - s * (0.07 - i * 8e-3));
        c.lineTo(cx - s * 0.03, ly - s * (0.06 - i * 8e-3));
        c.moveTo(cx + s * 0.03, ly - s * (0.06 - i * 8e-3));
        c.lineTo(cx + s * 0.13, ly - s * (0.07 - i * 8e-3));
        c.stroke();
      }
      for (const dx of [-0.36, -0.28, 0.28, 0.36]) candle(c, cx + dx * s, ly + s * 0.03, s * 0.09);
      for (const dx of [-0.46, 0.46]) figure(c, cx + dx * s, h * 0.86, s * 0.22, "#0f0b08");
    },
    toll(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, "#13201f"], [0.42, "#3a4a44"], [0.6, "#22302c"], [1, "#080908"]]);
      c.fillRect(0, 0, w, h);
      stars(c, w, h, 3);
      const s = Math.min(w, h) * 0.06;
      ridge(c, w, h, h * 0.45, h * 0.05, 2.5, "#1d2826");
      c.fillStyle = "#0d1211";
      c.fillRect(w * 0.76, h * 0.33, s * 1.6, s * 0.9);
      c.fillRect(w * 0.79, h * 0.27, s * 0.35, s * 0.6);
      glow(c, w * 0.8, h * 0.36, s * 2.4, "rgba(170,205,190,0.45)");
      const tx = w * 0.3, ty = h * 0.42;
      c.strokeStyle = "rgba(190,220,200,0.42)";
      for (let i = 1; i <= 4; i++) {
        c.lineWidth = 2.5 - i * 0.4;
        c.beginPath();
        c.ellipse(tx, ty, s * 1.6 * i, s * 0.8 * i, 0, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
      }
      ridge(c, w, h, h * 0.58, h * 0.02, 5, "#111816");
      tower(c, tx, h * 0.6, s * 1.3, "#090c0b", "#6f7d6f");
      house(c, w * 0.18, h * 0.62, s, "#0a0d0c", false);
      house(c, w * 0.42, h * 0.62, s * 0.9, "#0a0d0c", false);
      c.fillStyle = "rgba(200,150,80,0.7)";
      c.fillRect(w * 0.18 - s * 0.1, h * 0.62 - s * 0.32, s * 0.2, s * 0.32);
      c.fillStyle = "#4a564d";
      c.beginPath();
      c.moveTo(w * 0.35, h);
      c.quadraticCurveTo(w * 0.55, h * 0.7, w * 0.78, h * 0.47);
      c.lineTo(w * 0.8, h * 0.47);
      c.quadraticCurveTo(w * 0.62, h * 0.72, w * 0.55, h);
      c.closePath();
      c.fill();
      [[0.52, 0.8, 1], [0.6, 0.67, 0.8], [0.67, 0.59, 0.65], [0.72, 0.53, 0.52]].forEach(
        ([x, y, k]) => figure(c, w * x, h * y, s * 1.3 * k, "#050606")
      );
    },
    pupil(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, "#0b0806"], [1, "#160f0a"]]);
      c.fillRect(0, 0, w, h);
      const s = Math.min(w, h), cx = w * 0.5, ly = h * 0.36;
      glow(c, cx, ly, s * 0.62, "rgba(236,170,90,0.55)");
      c.fillStyle = "#3a2a1a";
      c.fillRect(cx - s * 0.015, ly, s * 0.03, s * 0.1);
      c.fillStyle = "#ffdb94";
      c.beginPath();
      c.ellipse(cx, ly - s * 0.01, s * 0.012, s * 0.03, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#20160e";
      c.fillRect(cx + s * 0.05, h * 0.55, s * 0.42, s * 0.06);
      c.fillStyle = "#cdb994";
      c.beginPath();
      c.ellipse(cx + s * 0.27, h * 0.545, s * 0.2, s * 0.035, 0, Math.PI, 0);
      c.fill();
      c.fillStyle = "#2b1f15";
      c.beginPath();
      c.arc(cx + s * 0.09, h * 0.535, s * 0.03, 0, Math.PI * 2);
      c.fill();
      figure(c, cx - s * 0.1, h * 0.66, s * 0.3, "#0d0906");
      figure(c, cx - s * 0.28, h * 0.68, s * 0.34, "#0a0705");
      c.fillStyle = "#8f6a3d";
      c.beginPath();
      c.ellipse(cx - s * 0.17, h * 0.54, s * 0.04, s * 0.015, 0, 0, Math.PI);
      c.fill();
      c.fillStyle = "#120d09";
      c.fillRect(0, h * 0.74, w, h * 0.26);
    },
    letter(c, w, h) {
      c.fillStyle = grad(c, 0, 0, w, h, [[0, "#1d140d"], [1, "#0b0806"]]);
      c.fillRect(0, 0, w, h);
      const s = Math.min(w, h), cx = w * 0.5, cy = h * 0.36;
      c.strokeStyle = "rgba(0,0,0,0.35)";
      c.lineWidth = 2;
      for (let i = -6; i <= 6; i++) {
        c.beginPath();
        c.moveTo(cx + i * s * 0.16, 0);
        c.lineTo(cx + i * s * 0.16 + s * 0.08, h);
        c.stroke();
      }
      glow(c, cx + s * 0.36, cy - s * 0.05, s * 0.55, "rgba(240,175,85,0.4)");
      c.save();
      c.translate(cx, cy);
      c.rotate(-0.08);
      c.fillStyle = "#d6c296";
      c.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.4);
      c.fillStyle = "rgba(120,90,50,0.25)";
      c.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.03);
      c.strokeStyle = "rgba(50,35,20,0.7)";
      c.lineWidth = Math.max(1, s * 25e-4);
      for (let r = 0; r < 7; r++) {
        c.beginPath();
        const y = -s * 0.13 + r * s * 0.04, end = r === 6 ? 0.05 : 0.25 - hash(r) * 0.06;
        c.moveTo(-s * 0.25, y);
        for (let x = -0.25; x < end; x += 0.02) c.lineTo(x * s, y + Math.sin(x * 90 + r) * s * 4e-3);
        c.stroke();
      }
      c.fillStyle = "#7a2421";
      c.beginPath();
      c.arc(s * 0.19, s * 0.13, s * 0.04, 0, Math.PI * 2);
      c.fill();
      bell(c, s * 0.19, s * 0.105, s * 0.045, "#b2433b");
      c.restore();
      candle(c, cx + s * 0.4, cy + s * 0.2, s * 0.22);
    },
    arrival(c, w, h) {
      c.fillStyle = grad(c, 0, 0, 0, h, [[0, "#141a19"], [0.45, "#3b3326"], [0.6, "#6a4a2a"], [1, "#0c0a08"]]);
      c.fillRect(0, 0, w, h);
      stars(c, w, h, 9, 30);
      const s = Math.min(w, h) * 0.07, cx = w * 0.5, gy = h * 0.55;
      ridge(c, w, h, h * 0.5, h * 0.03, 6.2, "#2a2219");
      [[-2.6, 0.9, 1], [-1.5, 1, 0], [1.6, 1, 0], [2.7, 0.85, 1]].forEach(
        ([dx, k, lit]) => house(c, cx + dx * s, gy, s * k, "#15110d", lit)
      );
      tower(c, cx + s * 0.4, gy, s * 1.1, "#130f0c", "#5f4a2c");
      c.fillStyle = "#3d3223";
      c.beginPath();
      c.moveTo(cx - s * 2.4, h);
      c.lineTo(cx - s * 0.35, gy + s * 0.05);
      c.lineTo(cx + s * 0.35, gy + s * 0.05);
      c.lineTo(cx + s * 2.4, h);
      c.closePath();
      c.fill();
      c.fillStyle = "#100c09";
      c.fillRect(cx - s * 1.3, gy - s * 0.4, s * 0.18, s * 1.6);
      c.fillRect(cx + s * 1.12, gy - s * 0.4, s * 0.18, s * 1.6);
      glow(c, cx + s * 1.21, gy - s * 0.5, s * 1.5, "rgba(240,170,80,0.5)");
      c.fillStyle = "#ffd283";
      c.fillRect(cx + s * 1.16, gy - s * 0.6, s * 0.1, s * 0.14);
      glow(c, cx + s * 0.15, gy - s * 0.1, s * 1.1, "rgba(240,170,80,0.3)");
      figure(c, cx + s * 0.15, gy + s * 0.12, s * 0.6, "#0c0907");
      glow(c, cx + s * 0.15, gy - s * 0.2, s * 0.6, "rgba(240,170,80,0.18)");
      figure(c, cx - s * 0.55, h * 0.76, s * 1.7, "#070504");
    }
  };
  function paintPrologue(c, id, w, h) {
    c.save();
    (PAINT[id] || PAINT.valley)(c, w, h);
    c.restore();
    c.globalAlpha = 1;
    grain(c, w, h, CARDS.findIndex((k) => k.id === id) * 97 + 13);
  }
  C.paintPrologue = paintPrologue;
  C.PROLOGUE.painters = Object.keys(PAINT);
  const doc = globalThis.document;
  if (!(doc == null ? void 0 : doc.createElement)) return;
  const CSS = "#prologue {\n  width: 100vw;\n  height: 100vh;\n  color: #ecdcbc;\n  max-width: none;\n  max-height: none;\n  font-family: var(--plate-serif, Georgia,serif);\n  background: #050403;\n  border: 0;\n  margin: 0;\n  padding: 0;\n  position: fixed;\n  top: 0;\n  bottom: 0;\n  left: 0;\n  right: 0;\n  overflow: hidden;\n}\n\n#prologue::backdrop {\n  background: #050403;\n}\n\n#prologue .pl-stage {\n  transition: opacity .45s;\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  left: 0;\n  right: 0;\n}\n\n#prologue.pl-out .pl-stage {\n  opacity: 0;\n}\n\n#prologue canvas {\n  transform-origin: 50% 40%;\n  width: 100%;\n  height: 100%;\n  animation: 14s ease-out both pl-drift;\n  display: block;\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  left: 0;\n  right: 0;\n}\n\n@keyframes pl-drift {\n  from {\n    transform: scale(1);\n  }\n\n  to {\n    transform: scale(1.05);\n  }\n}\n\n#prologue .pl-shade {\n  pointer-events: none;\n  background: linear-gradient(0deg, #050403f2 0%, #050403d9 48%, #05040300 100%);\n  height: 52%;\n  position: absolute;\n  bottom: 0;\n  left: 0;\n  right: 0;\n}\n\n#prologue .pl-card {\n  text-align: center;\n  width: 88vw;\n  max-width: 860px;\n  position: absolute;\n  bottom: 64px;\n  left: 50%;\n  transform: translateX(-50%);\n}\n\n#prologue .pl-eyebrow {\n  letter-spacing: .32em;\n  color: #b99a62;\n  margin-bottom: 4px;\n  font: 600 10px / 1.2 system-ui, sans-serif;\n  display: block;\n}\n\n#prologue h2 {\n  letter-spacing: .06em;\n  color: #e7c78c;\n  text-shadow: 0 2px 10px #000;\n  margin: 0 0 6px;\n  font-size: 22px;\n  font-weight: 400;\n}\n\n#prologue p.pl-text {\n  color: #efe1c4;\n  text-shadow: 0 1px 6px #000;\n  max-width: 44em;\n  margin: 0 auto;\n  font-size: 15px;\n  line-height: 1.5;\n}\n\n#prologue .pl-top {\n  z-index: 2;\n  justify-content: space-between;\n  align-items: center;\n  gap: 10px;\n  display: flex;\n  position: absolute;\n  top: 14px;\n  left: 14px;\n  right: 14px;\n}\n\n#prologue .pl-dots {\n  gap: 8px;\n  display: flex;\n}\n\n#prologue .pl-dots i {\n  background: none;\n  border: 1px solid #a7803f;\n  width: 9px;\n  height: 9px;\n  transform: rotate(45deg);\n}\n\n#prologue .pl-dots i.on {\n  background: #e2c18b;\n}\n\n#prologue .pl-tools {\n  gap: 8px;\n  display: flex;\n}\n\n#prologue button {\n  font: 600 14px/1 var(--plate-serif, Georgia,serif);\n  color: #efe1c4;\n  cursor: pointer;\n  background: #1d1510d9;\n  border: 1px solid #8d6c3c;\n  min-height: 40px;\n  padding: 10px 16px;\n}\n\n#prologue button:hover {\n  color: #fff;\n  border-color: #e2c18b;\n  outline: none;\n  box-shadow: 0 0 0 2px #e2c18b55;\n}\n\n#prologue button:focus {\n  color: #fff;\n  border-color: #e2c18b;\n  outline: none;\n  box-shadow: 0 0 0 2px #e2c18b55;\n}\n\n#prologue .pl-skip kbd, #prologue .pl-next kbd {\n  color: #c9b089;\n  border: 1px solid #8d6c3c;\n  margin-left: 8px;\n  padding: 1px 4px;\n  font: 11px system-ui, sans-serif;\n}\n\n#prologue .pl-foot {\n  white-space: nowrap;\n  align-items: center;\n  gap: 10px;\n  display: flex;\n  position: absolute;\n  bottom: 14px;\n  left: 50%;\n  transform: translateX(-50%);\n}\n\n#prologue .pl-next {\n  background: #5b3f1fe6;\n  border-color: #d0a865;\n}\n\n#prologue .pl-hint {\n  color: #a5947a;\n  text-align: right;\n  max-width: 30vw;\n  font: 12px system-ui, sans-serif;\n  position: absolute;\n  bottom: 20px;\n  right: 14px;\n}\n\n#prologue .pl-card > * {\n  transition: opacity .45s .12s;\n}\n\n#prologue.pl-out .pl-card > * {\n  opacity: 0;\n}\n\n@media (max-height: 620px) {\n  #prologue .pl-card {\n    width: 90vw;\n    max-width: 900px;\n    bottom: 58px;\n  }\n\n  #prologue .pl-shade {\n    height: 62%;\n  }\n\n  #prologue button {\n    min-height: 36px;\n    padding: 8px 12px;\n    font-size: 13px;\n  }\n\n  #prologue .pl-hint {\n    display: none;\n  }\n}\n\n@media (max-width: 700px) {\n  #prologue .pl-hint {\n    display: none;\n  }\n\n  #prologue .pl-card {\n    width: 92vw;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  #prologue canvas {\n    animation: none;\n  }\n\n  #prologue .pl-stage, #prologue .pl-card > * {\n    transition: none;\n  }\n}\n#prologue .pl-dots > * + *{margin-left:8px}#prologue .pl-tools > * + *{margin-left:8px}#prologue .pl-foot > * + *{margin-left:10px}";
  function ensureStyle() {
    if (doc.getElementById("prologue-style")) return;
    const st = doc.createElement("style");
    st.id = "prologue-style";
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
    var _a2;
    try {
      return (_a2 = storage()) == null ? void 0 : _a2.getItem(LANG_KEY);
    } catch {
      return null;
    }
  }
  function play({ pilgrim = {}, onDone = () => {
  }, sound } = {}) {
    var _a2, _b2, _c, _d, _e, _f;
    let lang = prologueLang({ stored: storedLang(), languages: ((_a2 = globalThis.navigator) == null ? void 0 : _a2.languages) || ((_b2 = globalThis.navigator) == null ? void 0 : _b2.language) });
    if (((_c = globalThis.navigator) == null ? void 0 : _c.webdriver) && !globalThis.ClericPrologueForce) {
      const run2 = PrologueRun({ lang, onDone });
      run2.skip();
      return run2;
    }
    ensureStyle();
    (_d = doc.getElementById("prologue")) == null ? void 0 : _d.remove();
    const d = doc.createElement("dialog");
    d.id = "prologue";
    d.setAttribute("aria-labelledby", "prologue-title");
    d.innerHTML = '<div class="pl-stage"><canvas aria-hidden="true"></canvas><div class="pl-shade"></div></div><div class="pl-top"><div class="pl-dots" aria-hidden="true"></div><div class="pl-tools"><button type="button" class="pl-lang"></button><button type="button" class="pl-skip"></button></div></div><div class="pl-card" aria-live="polite"><span class="pl-eyebrow"></span><h2 id="prologue-title"></h2><p class="pl-text"></p></div><div class="pl-foot"><button type="button" class="pl-back"></button><button type="button" class="pl-next"></button></div><div class="pl-hint"></div>';
    const $ = (s) => d.querySelector(s), canvas = $("canvas"), dots = $(".pl-dots");
    for (let i = 0; i < CARDS.length; i++) dots.append(doc.createElement("i"));
    let cards = prologueCards(lang, pilgrim), swap = null;
    function paint(i) {
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1), w = Math.max(1, d.clientWidth || globalThis.innerWidth || 1280), h = Math.max(1, d.clientHeight || globalThis.innerHeight || 720);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const c = canvas.getContext("2d");
      if (!c) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintPrologue(c, CARDS[i].id, w, h);
      canvas.style.animation = "none";
      void canvas.offsetWidth;
      canvas.style.animation = "";
    }
    function fill(i) {
      var _a3, _b3;
      const ui = UI[lang], card = cards[i];
      d.lang = lang;
      $(".pl-eyebrow").textContent = ui.eyebrow + " \xB7 " + (i + 1) + " / " + cards.length;
      $("#prologue-title").textContent = card.title;
      $(".pl-text").textContent = card.text;
      $(".pl-skip").innerHTML = ui.skip + "<kbd>Esc</kbd>";
      $(".pl-lang").textContent = ui.lang;
      $(".pl-lang").setAttribute("aria-label", ui.langLabel);
      $(".pl-lang").setAttribute("lang", lang === "fi" ? "en" : "fi");
      $(".pl-back").textContent = ui.back;
      $(".pl-back").hidden = i === 0;
      $(".pl-next").innerHTML = (i === cards.length - 1 ? ui.begin : ui.next) + " \u25B8<kbd>Enter</kbd>";
      $(".pl-hint").textContent = (_b3 = (_a3 = C.say) == null ? void 0 : _a3.call(C, ui.hint)) != null ? _b3 : ui.hint;
      [...dots.children].forEach((e, k) => e.classList.toggle("on", k <= i));
    }
    const reduced = (_e = globalThis.matchMedia) == null ? void 0 : _e.call(globalThis, "(prefers-reduced-motion: reduce)").matches;
    const run = PrologueRun({
      lang,
      onShow(i) {
        clearTimeout(swap);
        if (reduced || !d.dataset.ready) {
          fill(i);
          paint(i);
          d.dataset.ready = "1";
          return;
        }
        d.classList.add("pl-out");
        swap = setTimeout(() => {
          fill(i);
          paint(i);
          d.classList.remove("pl-out");
          $(".pl-next").focus();
        }, 420);
      },
      onDone(result) {
        var _a3;
        clearTimeout(swap);
        (_a3 = globalThis.removeEventListener) == null ? void 0 : _a3.call(globalThis, "resize", resize);
        const close = () => {
          if (d.open) d.close();
          d.remove();
          onDone(result);
        };
        if (reduced) return close();
        d.classList.add("pl-out");
        setTimeout(close, 380);
      }
    });
    const resize = () => paint(run.index);
    const click = (sel, fn) => $(sel).onclick = (e) => {
      var _a3;
      e.stopPropagation();
      (_a3 = sound == null ? void 0 : sound.play) == null ? void 0 : _a3.call(sound, "ui");
      fn();
    };
    click(".pl-next", () => run.next());
    click(".pl-back", () => run.back());
    click(".pl-skip", () => run.skip());
    click(".pl-lang", () => {
      var _a3;
      lang = lang === "fi" ? "en" : "fi";
      run.lang = lang;
      try {
        (_a3 = storage()) == null ? void 0 : _a3.setItem(LANG_KEY, lang);
      } catch {
      }
      cards = prologueCards(lang, pilgrim);
      fill(run.index);
    });
    d.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      run.next();
    });
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      run.skip();
    });
    d.addEventListener("keydown", (e) => {
      var _a3, _b3;
      e.stopPropagation();
      const onButton = (_b3 = (_a3 = e.target) == null ? void 0 : _a3.closest) == null ? void 0 : _b3.call(_a3, "button:not(.pl-next)");
      if (e.repeat && ["Enter", " ", "ArrowRight", "PageDown", "Escape"].includes(e.key)) {
        e.preventDefault();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        run.skip();
      } else if ((e.key === "Enter" || e.key === " ") && !onButton) {
        e.preventDefault();
        run.next();
      } else if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        run.next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp" || e.key === "Backspace") {
        e.preventDefault();
        run.back();
      }
    });
    d.addEventListener("keyup", (e) => e.stopPropagation());
    doc.body.append(d);
    if (d.showModal) d.showModal();
    else d.setAttribute("open", "");
    (_f = globalThis.addEventListener) == null ? void 0 : _f.call(globalThis, "resize", resize);
    run.show(0);
    $(".pl-next").focus();
    d._run = run;
    return run;
  }
  C.Prologue = { play };
  const title = (_b = doc.getElementById) == null ? void 0 : _b.call(doc, "title-prologue");
  if (title) title.onclick = () => play({});
})();
