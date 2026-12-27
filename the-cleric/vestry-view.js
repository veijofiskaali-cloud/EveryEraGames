'use strict';
// v0.23 "The Vestry": the screens. The character sheet's Appearance, Skills (the
// Reliquary of Vows) and Stats tabs, item tooltips, the tabbed settings, the
// creation screen and the HUD's new pieces. The rules are in vestry.js.
//
// Nothing here touches the document while loading, so Node suites can load it.
(() => {
  // v0.24 audit: the shared plates (plates.js loads first in the page; Node suites may not).
  if (!globalThis.Cleric?.Plates && typeof require === 'function') require('./plates.js');
  const C = Cleric;
  const esc = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]
    );
  const num = n =>
    Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  };
  const slotNames = () => C.EquipmentView?.slotNames || {};

  // ---------------------------------------------------------------- tooltips
  let tip = null,
    tipOwner = null;
  function showTooltip(anchor, html) {
    if (!tip) {
      tip = el('div', 'vestry-tooltip');
      tip.setAttribute('role', 'tooltip');
      document.body.append(tip);
    }
    tipOwner = anchor;
    tip.innerHTML = html;
    tip.hidden = false;
    const r = C.clientRect?.(anchor) || anchor.getBoundingClientRect(),
      t = C.clientRect?.(tip) || tip.getBoundingClientRect(),
      vw = window.innerWidth,
      vh = window.innerHeight;
    let x = r.right + 10,
      y = r.top;
    if (x + t.width > vw - 6) x = r.left - t.width - 10;
    if (x < 6) x = Math.max(6, Math.min(vw - t.width - 6, r.left));
    if (y + t.height > vh - 6) y = Math.max(6, vh - t.height - 6);
    // The tip follows the interface zoom (vestry.css); left/top are then zoomed too.
    const zoom = (tip.offsetWidth > 0 && t.width / tip.offsetWidth) || 1;
    tip.style.left = Math.round(x / zoom) + 'px';
    tip.style.top = Math.round(y / zoom) + 'px';
  }
  function hideTooltip() {
    if (tip) tip.hidden = true;
    tipOwner = null;
  }
  /** Shows `html()` beside `anchor` on hover and keyboard focus (not on touch). */
  function attachTooltip(anchor, html) {
    const show = e => {
      if (e.pointerType === 'touch') return;
      showTooltip(anchor, html());
    };
    anchor.addEventListener('pointerenter', show);
    anchor.addEventListener('focus', () => {
      if (anchor.matches(':focus-visible')) showTooltip(anchor, html());
    });
    for (const ev of ['pointerleave', 'blur', 'pointerdown'])
      anchor.addEventListener(ev, () => tipOwner === anchor && hideTooltip());
  }
  const statFormat = (n, key) =>
    num(key === 'guardBonus' ? n * 100 : n) +
    (key === 'guardBonus' ? '%' : key === 'speed' || key === 'stagger' ? ' s' : '');
  /** A comparing tooltip for a piece: rarity, slot, levels, and every stat against the worn piece. */
  function itemTooltip(game, id, slot) {
    const it = C.EquipmentView?.displayItem(id) ?? C.IDENTIFY?.visible(C.ITEMS[id]) ?? C.ITEMS[id];
    if (!it) return '';
    const worn = Object.values(game.player.equipment).includes(id),
      cmp = game.compareItem(id, slot && C.EquipmentView?.compatible(it, slot) ? slot : undefined),
      names = slotNames(),
      tier = it.tier || 'common',
      art = C.EquipmentView?.icon(it),
      current = C.ITEMS[worn ? id : cmp?.currentId],
      currentArt = current && C.EquipmentView?.icon(current);
    let rows = '';
    for (const r of cmp?.rows || []) {
      const d = r.delta,
        better = r.lowerBetter ? d < 0 : d > 0,
        change = worn || !d ? '' : (d > 0 ? '+' : '') + statFormat(d, r.key);
      rows +=
        '<div class="tt-row"><span>' +
        esc(r.label) +
        '</span><strong>' +
        statFormat(r.value, r.key) +
        '</strong><em class="' +
        (worn || !d ? '' : better ? 'better' : 'worse') +
        '">' +
        esc(change) +
        '</em></div>';
    }
    return (
      '<div class="tt-head rarity-' + tier + (art ? ' with-icon' : '') + '">' +
      (art ? '<span class="tt-icon item-frame rarity-' + tier + '">' + art + '</span>' : '') +
      '<div><strong>' +
      esc(it.name) +
      '</strong><span>' +
      esc((C.RARITY_NAMES?.[tier] || tier) + ' · ' + (names[it.slot] || it.slot)) +
      (it.itemLevel ? ' · level ' + it.itemLevel : '') +
      (it.upgradeLevel ? ' · forged +' + it.upgradeLevel : '') +
      '</span></div></div>' +
      (it.desc ? '<p>' + esc(C.readableStats?.(it.desc) ?? it.desc) + '</p>' : '') +
      '<div class="tt-compare"><div class="tt-worn">' +
      (currentArt ? '<span class="tt-worn-icon item-frame rarity-' + (current.tier || 'common') + '">' +
        currentArt + '</span>' : '') +
      '<small>' +
      esc(worn ? 'Worn now' : 'Against ' + (cmp?.currentName || 'nothing')) +
      '</small></div>' +
      rows +
      '</div>' +
      (game.isLocked?.(id) ? '<small class="tt-lock">♦ Locked against sale and salvage</small>' : '') +
      (!worn && game.isUpgrade?.(id) ? '<small class="tt-better">▲ An improvement on what you wear</small>' : '')
    );
  }

  // ---------------------------------------------------------------- the lit figure
  /** The paper doll on its pedestal, wearing a look. `p` needs only `equipment`. */
  function litFigure(p, look, selected) {
    const l = C.normalizeLook(look);
    return (
      '<div class="vestry-lit"><div class="vestry-pedestal" aria-hidden="true"></div><div class="equipment-figure" data-look="' +
      esc(JSON.stringify(l)) +
      '">' +
      (C.EquipmentView?.figure(p, selected, C.LookArt?.figureHref(l) || undefined) || '') +
      '</div></div>'
    );
  }

  // ---------------------------------------------------------------- appearance
  /** Look controls: dyes, weathering, shade. Calls `onChange(look)` on each change. */
  function lookControls(host, look, onChange, button) {
    let l = C.normalizeLook(look);
    host.innerHTML =
      '<div class="look-group"><span class="eyebrow">VESTMENT DYE</span><div class="dye-row" role="radiogroup" aria-label="Vestment dye"></div></div>' +
      '<label class="look-slider"><span class="eyebrow">WEATHERING</span><span class="look-ends"><small>Fresh</small><input type="range" min="0" max="1" step="0.05" data-look="weathering" aria-label="Weathering"><small>Road-worn</small></span></label>' +
      '<label class="look-slider"><span class="eyebrow">SHADE</span><span class="look-ends"><small>Deep</small><input type="range" min="-1" max="1" step="0.05" data-look="shade" class="skin-range" aria-label="Shade (skin tone)"><small>Fair</small></span></label>';
    const draw = () => {
      const row = host.querySelector('.dye-row');
      row.innerHTML = '';
      for (const [id, dye] of Object.entries(C.LOOK_DYES)) {
        const bt = button(
          row,
          '',
          () => {
            l = { ...l, dye: id };
            onChange(l);
            draw();
          },
          { className: 'dye-swatch' + (l.dye === id ? ' active' : '') }
        );
        bt.setAttribute('role', 'radio');
        bt.setAttribute('aria-checked', l.dye === id);
        bt.dataset.focusKey = 'dye-' + id;
        bt.innerHTML = '<i style="background:radial-gradient(circle at 35% 30%,#ffffff55,transparent 60%),' + esc(dye.swatch || '#c9b48e') + '"></i><span>' + esc(dye.name) + '</span>';
      }
      for (const input of host.querySelectorAll('input[data-look]')) input.value = l[input.dataset.look];
    };
    for (const input of host.querySelectorAll('input[data-look]'))
      input.oninput = () => {
        l = { ...l, [input.dataset.look]: Number(input.value) };
        onChange(l);
      };
    draw();
    return {
      set(next) {
        l = C.normalizeLook(next);
        draw();
      }
    };
  }
  function appearance(host, game, ctx) {
    const p = game.player,
      bg = C.BACKGROUNDS[p.background];
    host.innerHTML =
      '<div class="appearance-workspace"><section class="appearance-stage"></section><section class="appearance-controls"><div class="equipment-section-heading"><h3>How you are seen</h3><span>Dye and wear on the cloth, shade on the skin</span></div><div class="look-controls"></div><div class="pilgrim-name"><span class="eyebrow">NAME</span><div><input type="text" maxlength="18" autocomplete="off" spellcheck="false" aria-label="Your name"><button type="button">Set name</button></div><small class="name-note"></small></div>' +
      (bg ? '<div class="pilgrim-background"><span class="eyebrow">BEFORE BELLHOLLOW</span><h4>' + esc(bg.name) + '</h4><p>' + esc(bg.blurb) + '</p></div>' : '') +
      '</section></div>';
    const stage = host.querySelector('.appearance-stage'),
      paint = look => {
        stage.innerHTML = litFigure(p, look);
        C.LookArt?.dress(stage);
      };
    paint(game.look());
    lookControls(
      host.querySelector('.look-controls'),
      game.look(),
      look => {
        game.setLook(look);
        paint(look);
      },
      ctx.button
    );
    const input = host.querySelector('.pilgrim-name input'),
      note = host.querySelector('.name-note');
    input.value = C.cleanPilgrimName(p.name) || '';
    input.placeholder = 'The pilgrim';
    host.querySelector('.pilgrim-name button').onclick = () => {
      const clean = C.cleanPilgrimName(input.value);
      if (!clean) {
        note.textContent = 'Two to eighteen letters; spaces, apostrophes and hyphens are allowed.';
        return;
      }
      p.name = clean;
      game.emit('changed');
      game.emit('save');
      note.textContent = 'You will be called ' + clean + '.';
      document.querySelector('#modal .modal-top h2').textContent = clean;
    };
    return () => {};
  }

  // ---------------------------------------------------------------- stats
  function stats(host, game) {
    const p = game.player,
      eq = game.equipmentStats?.() || {},
      ph = game.phials?.() || {},
      hours = Math.floor((game.stats.playtime || 0) / 3600),
      minutes = Math.floor(((game.stats.playtime || 0) % 3600) / 60),
      xpNeed = game.xpToNext?.() || p.level * 65;
    const group = (title, rows) =>
      '<section class="stat-group"><h4>' +
      esc(title) +
      '</h4>' +
      rows
        .filter(r => r)
        .map(
          ([label, value, note]) =>
            '<div class="stat-row"><span>' +
            esc(label) +
            (note ? ' <small>' + esc(note) + '</small>' : '') +
            '</span><strong>' +
            esc(value) +
            '</strong></div>'
        )
        .join('') +
      '</section>';
    const section = el('div', 'stat-sheet');
    section.innerHTML =
      '<div class="development-section-heading"><div><h3>The pilgrim’s measure</h3><p>Everything your vows, gear and road have made of you.</p></div></div><div class="stat-groups">' +
      group('Body', [
        ['Vitality', Math.ceil(p.hp) + ' / ' + game.maxHP()],
        ['Devotion', Math.floor(p.faith) + ' / ' + game.maxFaith()],
        ['Armour', game.armor(), 'from gear'],
        ['Hale Body', p.healthPoints + ' rank' + (p.healthPoints === 1 ? '' : 's'), '+8 vitality each'],
        ['Deep Well', p.faithPoints + ' rank' + (p.faithPoints === 1 ? '' : 's'), '+10 devotion each']
      ]) +
      group('Mace', [
        ['Damage', num(game.damage())],
        ['Heavy Hand', p.powerPoints + ' rank' + (p.powerPoints === 1 ? '' : 's'), '+2 damage each'],
        eq.speed ? ['Seconds per strike', num(eq.speed) + ' s'] : null,
        eq.range ? ['Reach', num(eq.range)] : null,
        eq.stagger ? ['Stagger', num(eq.stagger) + ' s'] : null,
        eq.faithOnHit ? ['Devotion on hit', num(eq.faithOnHit)] : null,
        ['Technique', C.TALENTS.mace[p.maceStyle]?.name || '—']
      ]) +
      group('Prayer', [
        ['First god', C.DOMAINS[p.domain].god + ' · ' + C.DOMAINS[p.domain].skill1],
        ['Second prayer', p.secondary ? C.DOMAINS[p.secondary].god + ' · ' + C.DOMAINS[p.secondary].skill2 : C.DOMAINS[p.domain].skill2],
        ['Calling', C.CALLINGS[p.calling].name],
        ['Mend discipline', C.TALENTS.mend[p.mendStyle]?.name || '—'],
        eq.mendBonus ? ['Mend bonus', '+' + num(eq.mendBonus), 'from gear'] : null,
        eq.spellPower ? ['Ritual power', '+' + num(eq.spellPower), 'from gear'] : null,
        eq.guardBonus ? ['Guard reduction', num(eq.guardBonus * 100) + '%', 'from gear'] : null,
        ['Masteries', p.masteries.length + ' learned']
      ]) +
      group('The road', [
        ['Level', p.level + (p.level >= 25 ? ' · the last' : ' · ' + p.xp + ' / ' + xpNeed + ' experience')],
        ['Foes laid to rest', game.stats.kills || 0],
        ['Perfect guards', game.stats.parries || 0],
        ['Seals broken', game.stats.seals || 0],
        ['Time on the road', hours + ' h ' + String(minutes).padStart(2, '0') + ' min'],
        ['Gold', p.gold],
        ['Fragments', p.scrap || 0],
        ['Phials', (ph.water || 0) + ' holy water · ' + (ph.oil || 0) + ' votive oil']
      ]) +
      '</div>';
    host.append(section);
  }

  // ---------------------------------------------------------------- the skill tree
  // Positions, label boxes, unlock lines and the fit all come from the model
  // (C.skillTreeLayout / C.skillTreeFit in vestry.js), so the layout test measures
  // exactly what is drawn here.
  let treeView = null,
    treeSelected = 'root';
  const GLYPHS = {
    root: 'consecrate',
    iron: 'guard',
    living: 'mend',
    spoken: 'stun',
    penance: 'power'
  };
  function glyph(n) {
    if (n.kind === 'root' || n.kind === 'god') return n.domain || GLYPHS.root;
    if (n.kind === 'refinement') return 'sweep';
    if (n.kind === 'talent') return 'whirlwind';
    if (n.kind === 'attribute') return { power: 'power', health: 'mend', faith: 'light' }[n.attr];
    if (n.kind === 'rope') return 'light';
    return GLYPHS[n.branch] || GLYPHS.root;
  }
  const rankText = n =>
    n.kind === 'root'
      ? 'LV ' + n.rank
      : n.kind === 'penance'
        ? n.rank
          ? '×' + n.rank
          : '—'
        : n.max
          ? n.rank + '/' + n.max
          : String(n.rank);
  /** "Learned · rank 2/24", "Available", "Locked": the node's state in words. */
  function stateText(n) {
    if (n.kind === 'root') return 'Level ' + n.rank;
    if (n.kind === 'god')
      return n.active ? 'Followed · your ' + n.active + ' god' : n.state === 'available' ? 'Answered · not followed' : 'Locked';
    if (n.kind === 'penance')
      return n.rank ? 'Kept ' + n.rank + ' time' + (n.rank === 1 ? '' : 's') : n.state === 'available' ? 'Offered · not yet kept' : 'Locked';
    if (n.kind === 'rope') return n.rank ? 'Answered · tier ' + rankText(n) : 'Locked';
    return n.state === 'learned'
      ? 'Learned · rank ' + rankText(n) + (n.grandfathered ? ' · grandfathered' : '')
      : n.state === 'available'
        ? 'Available' + (n.grandfathered ? ' · grandfathered' : '')
        : 'Locked';
  }
  function skills(host, game, ctx) {
    const { button } = ctx;
    host.innerHTML =
      '<div class="tree-top"><div class="tree-points"></div><small class="tree-hint">' + (C.say || (t => t))('Drag to look around · wheel or pinch to zoom · arrow keys move between vows') + '</small><div class="tree-actions"></div></div><div class="tree-layout"><div class="tree-pane" aria-label="The Reliquary of Vows"><div class="tree-world"><svg class="tree-lines" aria-hidden="true"></svg></div></div><aside class="tree-detail" aria-live="polite"></aside></div>';
    const pane = host.querySelector('.tree-pane'),
      world = host.querySelector('.tree-world'),
      svg = host.querySelector('.tree-lines'),
      aside = host.querySelector('.tree-detail'),
      // The pane takes the height the window has left, so the sheet never scrolls
      // the tree's lower rows out of sight. (Stacked on a narrow screen, the
      // detail panel sits below and the sheet scrolls to it.)
      sizePane = () => {
        pane.style.height = aside.style.maxHeight = '';
        const sheet = host.closest('#modal');
        if (!sheet) return;
        if (aside.offsetTop >= pane.offsetTop + pane.offsetHeight) {
          // Stacked: the whole pane shows, with the top of the detail panel under it.
          const top = pane.getBoundingClientRect().top - sheet.getBoundingClientRect().top + sheet.scrollTop,
            room = sheet.clientHeight - top - 64;
          if (room < pane.offsetHeight) pane.style.height = Math.max(150, room) + 'px';
          return;
        }
        const over = sheet.scrollHeight - sheet.clientHeight;
        if (over > 0) pane.style.height = aside.style.maxHeight = Math.max(150, pane.offsetHeight - over) + 'px';
      },
      size = () => {
        // In the pane's own pixels: the interface zoom is not the tree's.
        const r = pane.getBoundingClientRect();
        return { w: pane.offsetWidth || r.width || 800, h: pane.offsetHeight || r.height || 400 };
      },
      first = (sizePane(), size()),
      orientation = C.skillTreeOrientation(first.w, first.h),
      tree = game.skillTree(orientation),
      nodes = tree.nodes,
      at = Object.fromEntries(nodes.map(n => [n.id, n])),
      W = tree.width,
      H = tree.height;
    at.root.domain = game.player.domain;
    if (!at[treeSelected]) treeSelected = 'root';
    host.querySelector('.tree-points').innerHTML =
      '<span class="' +
      (tree.points.mastery ? 'ready' : '') +
      '"><b>' +
      tree.points.mastery +
      '</b> mastery point' +
      (tree.points.mastery === 1 ? '' : 's') +
      '</span><span class="' +
      (tree.points.development ? 'ready' : '') +
      '"><b>' +
      tree.points.development +
      '</b> development point' +
      (tree.points.development === 1 ? '' : 's') +
      '</span>' +
      (tree.next ? '<small>next mastery point at level ' + tree.next.level + '</small>' : '');
    world.style.width = W + 'px';
    world.style.height = H + 'px';
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    // Vow names, in the grid's empty cells.
    for (const c of tree.captions) {
      const label = el('div', 'tree-branch branch-' + c.id, esc(c.name));
      label.title = c.text;
      label.style.left = c.x + 'px';
      label.style.top = c.y + 'px';
      label.style.width = c.box.w + 'px';
      world.append(label);
    }
    svg.innerHTML = tree.edges
      .map(e => '<line class="edge-' + e.lit + '" x1="' + e.x1 + '" y1="' + e.y1 + '" x2="' + e.x2 + '" y2="' + e.y2 + '"/>')
      .join('');
    const buttons = {};
    for (const n of nodes) {
      const bt = button(
        world,
        '',
        () => {
          treeSelected = n.id;
          paintSelection();
        },
        {
          className:
            'tree-node kind-' +
            n.kind +
            ' state-' +
            n.state +
            (n.canSpend ? ' can-spend' : '') +
            (n.grandfathered ? ' grandfathered' : '') +
            (n.branch ? ' branch-' + n.branch : '') +
            (n.active ? ' active-god' : '')
        }
      );
      bt.style.left = n.x + 'px';
      bt.style.top = n.y + 'px';
      bt.style.setProperty('--r', n.r + 'px');
      bt.style.setProperty('--lw', n.label.width + 4 + 'px');
      bt.dataset.focusKey = 'node-' + n.id;
      bt.dataset.node = n.id;
      bt.dataset.state = n.state;
      const said = n.name + ' · ' + stateText(n) + (n.lockReason ? ' · ' + n.lockReason : '');
      bt.title = said;
      bt.setAttribute('aria-label', said);
      bt.innerHTML =
        '<span class="node-ring"><span class="node-glyph hud-icon" aria-hidden="true" data-icon="' +
        esc(glyph(n)) +
        '"></span></span><span class="node-rank">' +
        esc(rankText(n)) +
        '</span><span class="node-name">' +
        n.label.lines.map(esc).join('<br>') +
        '</span>';
      buttons[n.id] = bt;
    }
    const detail = host.querySelector('.tree-detail');
    function paintSelection() {
      for (const [id, bt] of Object.entries(buttons)) bt.classList.toggle('selected', id === treeSelected);
      drawDetail(detail, at[treeSelected]);
    }
    function drawDetail(box, n) {
      const kindName = {
        root: 'The covenant',
        attribute: 'Attribute · ranked',
        mastery: 'Mastery',
        talent: 'A choice · costs no point',
        refinement: 'Strike refinement · costs no point',
        god: 'A god who answers',
        rope: 'The bell-rope',
        penance: 'A penance'
      }[n.kind];
      box.innerHTML =
        '<span class="eyebrow">' +
        esc(kindName + (n.level > 1 ? ' · level ' + n.level : '')) +
        '</span><h4>' +
        esc(n.name) +
        '</h4><div class="detail-rank detail-state-' +
        n.state +
        '">' +
        esc(stateText(n)) +
        '</div>' +
        (n.effect ? '<p class="detail-effect">' + esc(n.effect) + '</p>' : '') +
        '<p>' +
        esc(n.text) +
        '</p>' +
        (n.requirements.length
          ? '<ul class="detail-req">' +
            n.requirements.map(r => '<li class="' + (r.met ? 'met' : 'unmet') + '">' + (r.met ? '✓ ' : '✗ ') + esc(r.text) + '</li>').join('') +
            '</ul>'
          : '') +
        (n.lockReason ? '<p class="detail-lock">' + esc(n.lockReason) + '</p>' : '') +
        (n.note ? '<p class="detail-note">' + esc(n.note) + '</p>' : '') +
        (n.refundReason ? '<p class="detail-note">' + esc(n.refundReason) + '</p>' : '') +
        '<div class="detail-actions"></div>';
      const actions = box.querySelector('.detail-actions');
      const act = (label, fn, opt = {}) => {
        const bt = button(
          actions,
          label,
          () => {
            if (fn()) {
              ctx.sound?.play?.('ui');
              ctx.redraw();
            }
          },
          opt
        );
        bt.dataset.focusKey = 'act-' + n.id + '-' + (opt.key || label);
        return bt;
      };
      if (n.kind === 'mastery') {
        if (n.rank) act('Unlearn', () => game.refundSkill(n.id), { disabled: !n.canRefund, key: 'refund' });
        else act('Learn · 1 mastery point', () => game.spendSkill(n.id), { className: 'primary', disabled: !n.canSpend, key: 'spend' });
      } else if (n.kind === 'attribute') {
        act((n.rank ? '+1' : 'Learn') + ' · 1 development point', () => game.spendSkill(n.id), { className: 'primary', disabled: !n.canSpend, key: 'spend' });
        act('−1', () => game.refundSkill(n.id), { disabled: !n.canRefund, key: 'refund' });
      } else if (n.choices) {
        for (const c of n.choices) {
          const bt = act(
            c.name + (c.chosen ? ' · chosen' : ''),
            () => game.spendSkill(n.id, c.id),
            { className: 'technique-choice' + (c.chosen ? ' active' : ''), disabled: !c.canChoose, key: c.id }
          );
          bt.innerHTML = '<span>' + esc(c.name + (c.chosen ? ' · chosen' : '')) + '</span><small>' + esc(c.reason || c.text) + '</small>';
        }
      }
    }
    // Pan and zoom. The view opens with the whole tree in the pane; Centre returns to that.
    const fit = () => {
      const s = size();
      return { ...C.skillTreeFit(s.w, s.h, tree), w: s.w, h: s.h, orientation };
    };
    const apply = () => {
      world.style.transform = 'translate(' + treeView.x + 'px,' + treeView.y + 'px) scale(' + treeView.k + ')';
      world.style.setProperty('--tree-zoom', treeView.k);
    };
    const zoomAt = (k, cx, cy) => {
      k = Math.max(0.3, Math.min(2.2, k));
      treeView.x = cx - ((cx - treeView.x) * k) / treeView.k;
      treeView.y = cy - ((cy - treeView.y) * k) / treeView.k;
      treeView.k = k;
      apply();
    };
    // A view kept from before is only good for the same pane and the same layout.
    const stale = () => {
      const s = size();
      return !treeView || treeView.orientation !== orientation || Math.abs(treeView.w - s.w) > 1 || Math.abs(treeView.h - s.h) > 1;
    };
    // The bar above is filled now, so the room left for the pane is final.
    sizePane();
    if (stale()) treeView = fit();
    apply();
    requestAnimationFrame(() => {
      sizePane();
      if (stale()) treeView = fit();
      apply();
    });
    const pointers = new Map();
    /** A pointer in the pane's own pixels. */
    const inPane = e => {
      const r = C.clientRect?.(pane) || pane.getBoundingClientRect(),
        k = (pane.offsetWidth && r.width / pane.offsetWidth) || 1;
      return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
    };
    let drag = null,
      pinch = null;
    const onDown = e => {
      if (e.target.closest('.tree-node') && e.pointerType !== 'touch') return;
      const at = inPane(e);
      pointers.set(e.pointerId, at);
      if (pointers.size === 1) drag = { x: at.x, y: at.y, vx: treeView.x, vy: treeView.y, moved: false };
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: treeView.k };
        drag = null;
      }
    };
    const onMove = e => {
      if (!pointers.has(e.pointerId)) return;
      const at = inPane(e);
      pointers.set(e.pointerId, at);
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        zoomAt((pinch.k * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      } else if (drag) {
        const dx = at.x - drag.x,
          dy = at.y - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) {
          if (!drag.moved) pane.setPointerCapture?.(e.pointerId);
          drag.moved = true;
        }
        if (drag.moved) {
          treeView.x = drag.vx + dx;
          treeView.y = drag.vy + dy;
          apply();
        }
      }
    };
    const onUp = e => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (!pointers.size) drag = null;
    };
    const onWheel = e => {
      e.preventDefault();
      const at = inPane(e);
      zoomAt(treeView.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12), at.x, at.y);
    };
    pane.addEventListener('pointerdown', onDown);
    pane.addEventListener('pointermove', onMove);
    pane.addEventListener('pointerup', onUp);
    pane.addEventListener('pointercancel', onUp);
    pane.addEventListener('wheel', onWheel, { passive: false });
    // Arrow keys move between nodes; the view follows the focus.
    pane.addEventListener('keydown', e => {
      const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const d = dirs[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      const from = at[document.activeElement?.dataset?.node || treeSelected];
      const best = nodes
        .filter(n => n !== from)
        .map(n => {
          const vx = n.x - from.x,
            vy = n.y - from.y,
            along = vx * d[0] + vy * d[1],
            off = Math.abs(vx * d[1]) + Math.abs(vy * d[0]);
          return { n, score: along > 20 ? along + off * 2 : Infinity };
        })
        .sort((a, b) => a.score - b.score)[0];
      if (!best || best.score === Infinity) return;
      treeSelected = best.n.id;
      buttons[best.n.id].focus({ preventScroll: true });
      const r = { width: size().w, height: size().h },
        sx = treeView.x + best.n.x * treeView.k,
        sy = treeView.y + best.n.y * treeView.k;
      if (sx < 40 || sx > r.width - 40 || sy < 40 || sy > r.height - 40) {
        treeView.x += r.width / 2 - sx;
        treeView.y += r.height / 2 - sy;
        apply();
      }
      paintSelection();
    });
    const tools = host.querySelector('.tree-actions');
    const redistribute = button(
      tools,
      'Redistribute',
      () => {
        if (game.redistributeSkills()) ctx.redraw();
      },
      { disabled: !tree.canRedistribute }
    );
    redistribute.dataset.focusKey = 'tree-redistribute';
    redistribute.title = tree.refundHint;
    const centre = button(tools, 'Centre', () => {
      treeView = fit();
      apply();
    });
    centre.dataset.focusKey = 'tree-centre';
    centre.title = 'Show the whole tree';
    paintSelection();
    const onResize = () => {
      sizePane();
      const s = size();
      // A turned phone gets the other layout; otherwise the tree is fitted again.
      if (C.skillTreeOrientation(s.w, s.h) !== orientation) return ctx.redraw();
      treeView = fit();
      apply();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }

  // ---------------------------------------------------------------- settings
  const GUIDE = [
    ['Walking', 'Click the ground or use the movement keys. On a touch screen, the left stick walks. Hold the stick and the attack button together to fight on the move.'],
    ['The mace', 'Hold {fast} for steady blows. Use Power ({power}) to break armour, Stun ({stun}) to interrupt a cast, Sweep ({sweep}) for crowds and Whirlwind ({whirlwind}) when surrounded. Watch a foe’s warning bar and step out before it fills.'],
    ['Guard', 'Hold Space to guard. A guard made just as a blow lands is a perfect guard: it costs nothing and opens the foe.'],
    ['Prayers and Mend', 'Mend ({heal}) heals over a short prayer; moving breaks it. Prayers {skill1} and {skill2} belong to the gods you serve and cost devotion. Devotion returns as you strike.'],
    ['The litany', 'Unbroken strikes become a litany: each verse adds a little damage. Some sequences of strikes are techniques of their own, written in the Book of Hours once you find them.'],
    ['Phials', 'Holy water ({phial1}) restores vitality and votive oil ({phial2}) restores devotion, a third at a time. You carry three of each, and one phial must settle before the next. They are found on the fallen and in chests.'],
    ['Comparing finds', 'Open Character ({inventory}) and select a new piece. Green changes improve what you wear; red ones make it worse.'],
    ['Loot', 'Walk over what the loot filter takes. Whatever it leaves still lies there, its label dimmed: press {interact} beside it or click it to take it anyway.'],
    ['Vows and points', 'Each level brings a development point; some levels bring a mastery point. Spend both in the Reliquary of Vows ({skills}). Points can be returned in a safe place.'],
    ['The way home', 'Away from Bellhollow, press {homeward} (or use the map window) for the homeward prayer once no foe is near. A pillar of light by the chapel then waits to carry you back to where you prayed.'],
    ['Tolls and penances', 'After the Unburied City, the bell-rope in Bellhollow rings tolls: harder returns to the city’s guardians. Penances make a toll harder and pay more.'],
    ['Saving', 'Your journey saves itself on this device as you play. Export a save in Controls to carry it to another device.']
  ];
  /**
   * The tabbed settings window.
   * @param {HTMLElement} b the modal body
   * @param {object} s the settings being edited
   * @param {object} ctx { tab, game, sound, button, change, preview, bindKey, saveActions, resume, saveAndLeave }
   */
  function settingsScreen(b, s, ctx) {
    const { button } = ctx;
    let tab = ['settings', 'loot', 'guide', 'controls'].includes(ctx.tab) ? ctx.tab : 'settings';
    C.normalizeVestrySettings(s);
    const draw = () => {
      b.innerHTML =
        '<div class="vestry-settings-top"><div class="vestry-tabs" role="tablist"></div><div class="vestry-settings-actions"></div></div><div class="vestry-settings-page"></div>';
      for (const [id, label] of [
        ['settings', 'Settings'],
        ['loot', 'Loot'],
        ['guide', 'Guide'],
        ['controls', 'Controls']
      ]) {
        const bt = button(
          b.querySelector('.vestry-tabs'),
          label,
          () => {
            tab = id;
            draw();
          },
          { className: tab === id ? 'active' : '' }
        );
        bt.setAttribute('role', 'tab');
        bt.setAttribute('aria-selected', tab === id);
        bt.dataset.focusKey = 'stab-' + id;
        bt.dataset.tab = id;
      }
      const top = b.querySelector('.vestry-settings-actions');
      if (ctx.saveAndLeave) button(top, 'Save and leave', ctx.saveAndLeave);
      if (ctx.resume) button(top, 'Resume', ctx.resume, { className: 'primary' });
      const page = b.querySelector('.vestry-settings-page');
      page.dataset.tab = tab;
      ({ settings: soundAndDisplay, loot: lootPage, guide: guidePage, controls: controlsPage })[tab](page);
    };
    const slider = (host, id, label, min, max, step, fmt = v => Math.round(v * 100) + '%') => {
      const row = el(
        'label',
        'vestry-slider',
        '<span><span>' +
          esc(label) +
          '</span><output></output></span><input type="range" min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          step +
          '" aria-label="' +
          esc(label) +
          '">'
      );
      const input = row.querySelector('input'),
        out = row.querySelector('output');
      input.value = s[id];
      out.textContent = fmt(Number(s[id]));
      input.oninput = () => {
        s[id] = Number(input.value);
        out.textContent = fmt(s[id]);
        ctx.change(true);
      };
      input.onchange = () => ctx.change();
      input.dataset.setting = id;
      host.append(row);
      return input;
    };
    const pills = (host, label, options, value, set) => {
      const g = el('div', 'vestry-pills', '<span class="eyebrow">' + esc(label) + '</span><div></div>');
      for (const [id, name] of options) {
        const bt = button(
          g.querySelector('div'),
          name,
          () => {
            set(id);
            ctx.change();
            draw();
          },
          { className: 'pill' + (value === id ? ' active' : '') }
        );
        bt.setAttribute('aria-pressed', value === id);
        bt.dataset.focusKey = 'pill-' + label + '-' + id;
      }
      host.append(g);
      return g;
    };
    const check = (host, id, label) => {
      const row = el('label', 'vestry-check', '<input type="checkbox"><span>' + esc(label) + '</span>');
      const input = row.querySelector('input');
      input.checked = !!s[id];
      input.onchange = () => {
        s[id] = input.checked;
        ctx.change();
      };
      host.append(row);
    };
    function soundAndDisplay(page) {
      page.innerHTML =
        '<div class="vestry-columns"><section class="vestry-panel"><h4>Sound</h4></section><section class="vestry-panel"><h4>Display</h4></section></div>';
      const [sound, display] = page.querySelectorAll('.vestry-panel');
      slider(sound, 'master', 'Master', 0, 1, 0.05);
      slider(sound, 'music', 'Music', 0, 1, 0.05);
      slider(sound, 'effects', 'Effects', 0, 1, 0.05);
      slider(sound, 'ambient', 'Ambience', 0, 1, 0.05);
      slider(sound, 'voices', 'Voices', 0, 1, 0.05);
      const previews = el('div', 'vestry-previews');
      for (const [id, label] of [
        ['music', 'Music'],
        ['combat', 'Weapons'],
        ['magic', 'Prayers'],
        ['voices', 'Voices'],
        ['ambience', 'This place']
      ])
        button(previews, '▶ ' + label, () => ctx.preview(id), { className: 'pill' });
      sound.append(previews);
      slider(display, 'uiScale', 'Interface size', C.UI_SCALE.min, C.UI_SCALE.max, C.UI_SCALE.step);
      pills(
        display,
        'GRAPHICS QUALITY',
        Object.entries(C.QUALITY).map(([id, q]) => [id, q.name]),
        s.quality,
        v => (s.quality = v)
      );
      display.append(
        el(
          'small',
          'vestry-note',
          esc(
            {
              high: 'Full weather and every tint.',
              medium: 'Half the weather particles.',
              low: 'No weather particles or tree tints, and the world is drawn at most 30 times a second. Kindest to phones.'
            }[s.quality]
          )
        )
      );
      slider(display, 'brightness', 'Scene brightness', 0.6, 1.8, 0.05);
      slider(display, 'shake', 'Camera feedback', 0, 1, 0.1);
      check(display, 'captions', 'Show captions for important sounds');
      check(display, 'hints', 'Show nearby location labels');
      check(display, 'trail', 'Show the trail to your task');
      check(display, 'lessons', 'Show first-time combat lessons');
    }
    function lootPage(page) {
      const f = (s.lootFilter = C.normalizeLootFilter(s.lootFilter));
      page.innerHTML =
        '<div class="vestry-columns"><section class="vestry-panel loot-what"><h4>What you pick up by walking</h4></section><section class="vestry-panel loot-slots"><h4>Which pieces</h4><div class="slot-toggles"></div><h4 class="loot-carry">What takes no room</h4></section></div>';
      const what = page.querySelector('.loot-what');
      pills(what, 'TAKE', Object.entries(C.LOOT_TAKE), f.take, v => (f.take = v));
      what.append(
        el('small', 'vestry-note', esc((C.say || String)('Nothing is ever destroyed. What the filter leaves stays on the ground with its label dimmed; walk to it and press ' + C.keyLabel(s, 'interact') + ', or click it, to take it anyway.')))
      );
      pills(
        what,
        'RARITY',
        [
          ['common', 'Any'],
          ['uncommon', 'Uncommon +'],
          ['rare', 'Rare +'],
          ['relic', 'Relics only']
        ],
        f.floor,
        v => (f.floor = v)
      );
      const toggles = page.querySelector('.slot-toggles');
      for (const [id, name] of Object.entries(C.LOOT_SLOT_GROUPS)) {
        const on = f.slots[id] !== false,
          bt = button(
            toggles,
            (on ? '✓ ' : '') + name,
            () => {
              f.slots[id] = !on;
              ctx.change();
              draw();
            },
            { className: 'slot-toggle' + (on ? ' on' : '') }
          );
        bt.setAttribute('aria-pressed', on);
        bt.dataset.focusKey = 'loot-slot-' + id;
      }
      const carry = page.querySelector('.loot-slots'),
        row = el(
          'label',
          'vestry-switch',
          '<input type="checkbox" role="switch"><span><strong>Collect on contact</strong><small>Phials and fragments are taken as you walk over them.</small></span>'
        );
      const input = row.querySelector('input');
      input.checked = f.collect;
      input.onchange = () => {
        f.collect = input.checked;
        ctx.change();
      };
      carry.append(row);
    }
    function guidePage(page) {
      page.innerHTML =
        '<div class="vestry-guide">' +
        GUIDE.map(([h, t]) => '<section><h4>' + esc(h) + '</h4><p>' + esc(((C.touching?.() && C.TOUCH_GUIDE[h]) || t).replace(/\{(\w+)\}/g, (_, id) => C.keyLabel(s, id))) + '</p></section>').join('') +
        '</div>';
    }
    function controlsPage(page) {
      // On a touch screen the touch notes and the journey lead; the keys follow for
      // an attached keyboard (docs/IPAD-FABLE-REVIEW.md O-02).
      const touch = !!C.touching?.(),
        keysPanel =
          '<section class="vestry-panel"><h4>' + (touch ? 'Keyboard' : 'Keys') + '</h4><small class="vestry-note">' +
          (touch ? 'For a keyboard attached to this device. Tap a key, then press the new one. ' : 'Select a key, then press the new one. ') +
          'Space, G, Esc and the arrows are kept.</small><div class="vestry-keys"></div></section>',
        otherPanel =
          '<section class="vestry-panel"><h4>Touch</h4><p class="vestry-note">Tap the ground to walk, a person or a door to go to it, a foe to fight it. The left thumb steers with the stick; the buttons on the right strike, guard, pray, mend and drink. The interface size in Settings makes every button larger.</p><h4>Gamepad</h4><p class="vestry-note vestry-pad">' + esc(PAD_GUIDE) + '. In a window the d-pad moves between buttons, A presses and B closes.</p>' +
          (ctx.purchase ? '<h4>The full game</h4><p class="vestry-note vestry-purchase-note"></p><div class="vestry-purchase"></div>' : '') +
          '<h4>Your journey</h4><div class="vestry-save-actions"></div><small class="vestry-note">Saves stay on this device. Export a save file to carry your journey to another device.</small></section>';
      page.innerHTML = '<div class="vestry-columns">' + (touch ? otherPanel + keysPanel : keysPanel + otherPanel) + '</div>';
      if (ctx.purchase) {
        const st = ctx.purchase.state;
        page.querySelector('.vestry-purchase-note').textContent = st.owned
          ? 'The full pilgrimage is unlocked on this device.'
          : 'Bellhollow and its crypt are free to play. The rest is one purchase: no advertising, no subscription.';
        button(page.querySelector('.vestry-purchase'), st.owned ? 'Your purchase' : 'Unlock or restore a purchase', ctx.purchase.open).dataset.focusKey = 'purchase';
      }
      const names = {
        up: 'Walk up',
        down: 'Walk down',
        left: 'Walk left',
        right: 'Walk right',
        heal: 'Mend',
        skill1: 'First prayer',
        skill2: 'Second prayer',
        interact: 'Use / talk',
        journal: 'Journal',
        inventory: 'Character',
        skills: 'Skills',
        map: 'Map',
        fast: 'Fast strike',
        power: 'Power strike',
        stun: 'Stun',
        sweep: 'Sweep',
        whirlwind: 'Whirlwind',
        phial1: 'Holy water',
        phial2: 'Votive oil',
        homeward: 'Homeward prayer'
      };
      const keys = page.querySelector('.vestry-keys');
      for (const [id, key] of Object.entries(s.keys)) {
        const row = el('div', 'vestry-key', '<span>' + esc(names[id] || id) + '</span>');
        const bt = button(row, key, () => ctx.bindKey(id, bt), { className: 'key-button' });
        bt.dataset.focusKey = 'key-' + id;
        keys.append(row);
      }
      ctx.saveActions(page.querySelector('.vestry-save-actions'));
    }
    draw();
    return { redraw: draw };
  }

  // ---------------------------------------------------------------- UI scale
  /** Applies the interface size to the HUD and the windows. */
  function applyScale(s) {
    if (typeof document === 'undefined') return;
    const k = C.normalizeVestrySettings({ ...s }).uiScale;
    for (const sel of ['#hud', '#modal-layer']) {
      const e = document.querySelector(sel);
      if (e) e.style.zoom = k === 1 ? '' : String(k);
    }
    document.documentElement.style.setProperty('--ui-scale', k);
    layoutTouch(k);
  }
  /**
   * Review F14: on a phone held upright the stick (left) and the button grid (right)
   * share one row. The grid narrows to fewer columns when the zoomed width would
   * make them touch, keeping at least TOUCH.gap logical pixels between them. Pure.
   * @param {number} viewport CSS width of the window
   * @param {number} scale the interface zoom
   * @returns {{columns:number, rows:number, width:number, height:number, gap:number}}
   */
  const TOUCH = { stickLeft: 14, stick: 100, right: 10, button: 47, buttonHeight: 43, spacing: 8, gap: 12, count: 8 };
  C.touchLayout = function (viewport, scale = 1) {
    const logical = viewport / Math.max(0.1, scale),
      room = logical - TOUCH.stickLeft - TOUCH.stick - TOUCH.gap - TOUCH.right;
    let columns = 4;
    while (columns > 2 && columns * TOUCH.button + (columns - 1) * TOUCH.spacing > room) columns--;
    const rows = Math.ceil(TOUCH.count / columns),
      width = columns * TOUCH.button + (columns - 1) * TOUCH.spacing,
      height = rows * TOUCH.buttonHeight + (rows - 1) * TOUCH.spacing;
    return { columns, rows, width, height, gap: logical - TOUCH.right - width - TOUCH.stickLeft - TOUCH.stick };
  };
  let touchKey = '';
  function layoutTouch(k) {
    const grid = document.querySelector('.touch-buttons');
    if (!grid?.style?.setProperty) return;
    const upright = document.body?.classList?.contains('touch') && (globalThis.innerWidth || 0) <= 600;
    const key = upright ? globalThis.innerWidth + ':' + k : '';
    if (key === touchKey) return;
    touchKey = key;
    const hint = document.querySelector('#interact-hint'), captions = document.querySelector('#captions');
    if (!upright) {
      grid.style.removeProperty('grid-template-columns');
      hint?.style?.removeProperty?.('bottom');
      captions?.style?.removeProperty?.('bottom');
      return;
    }
    const t = C.touchLayout(globalThis.innerWidth, k), top = 74 + t.height;
    grid.style.setProperty('grid-template-columns', 'repeat(' + t.columns + ',' + TOUCH.button + 'px)', 'important');
    // The prompt and captions sit above the (possibly taller) grid.
    hint?.style?.setProperty?.('bottom', Math.max(182, top + 10) + 'px');
    captions?.style?.setProperty?.('bottom', Math.max(226, top + 54) + 'px');
  }

  // ---------------------------------------------------------------- creation
  /**
   * The new-pilgrim screen. Calls `done({ name, background, look })` when the
   * pilgrim is named, or `cancel()` on Back.
   */
  function creation({ button, done, cancel, sound }) {
    document.querySelector('#creation-screen')?.remove();
    const root = el('section', 'creation-screen');
    root.id = 'creation-screen';
    root.setAttribute('aria-label', 'A new pilgrim');
    const figureOf = { equipment: { weapon: 'pilgrim_mace', body: 'pilgrim_robe', offhand: 'buckler', head: 'plain_hood' } };
    let look = C.normalizeLook({}),
      background = 'ringer';
    root.innerHTML =
      '<header class="creation-top"><button type="button" class="creation-back">‹ Back</button><h2>A new pilgrim</h2><span class="eyebrow">THE ROAD TO BELLHOLLOW</span></header><div class="creation-body"><section class="creation-backgrounds creation-panel"><span class="eyebrow">BEFORE BELLHOLLOW</span><div class="background-list"></div><p class="background-blurb"></p><small class="background-gift"></small></section><section class="creation-center"><div class="creation-stage"></div><footer class="creation-foot"><label><span class="eyebrow">NAME</span><input type="text" maxlength="18" autocomplete="off" spellcheck="false" placeholder="Required" aria-label="Your name"></label><small class="creation-note">Give your pilgrim a name to begin.</small><div class="creation-actions"><button type="button" class="creation-random">Random look</button><button type="button" class="primary creation-go" disabled>Walk to Bellhollow →</button></div></footer></section><section class="creation-look creation-panel"><span class="eyebrow">HOW YOU ARE SEEN</span><div class="look-controls"></div></section></div>';
    document.querySelector('#game-root').append(root);
    const stage = root.querySelector('.creation-stage');
    let paintQueued = 0;
    const paint = () => {
        const fig = stage.querySelector('.equipment-figure');
        if (fig) {
          fig.dataset.look = JSON.stringify(C.normalizeLook(look));
          C.LookArt?.dress(stage);
          fitFigure();
          return;
        }
        stage.innerHTML = litFigure(figureOf, look);
        C.LookArt?.dress(stage);
        fitFigure();
      };
    const schedulePaint = () => {
      if (paintQueued) return;
      paintQueued = requestAnimationFrame(() => {
        paintQueued = 0;
        paint();
      });
    };
    // Safari 12 has no aspect-ratio: the preview figure (width:auto, height set) collapsed
    // to zero width there. Give it half its height, as the 1:2 aspect ratio would.
    const fitFigure = () => {
      if (!globalThis.__ios12) return;
      const fig = stage.querySelector('.equipment-figure');
      if (!fig) return;
      fig.style.width = '';
      const h = fig.getBoundingClientRect().height;
      if (h > 0) fig.style.width = Math.round(h / 2) + 'px';
    };
    if (globalThis.__ios12) globalThis.addEventListener?.('resize', () => setTimeout(fitFigure, 60));
    const controls = lookControls(
      root.querySelector('.look-controls'),
      look,
      l => {
        look = l;
        schedulePaint();
      },
      button
    );
    const list = root.querySelector('.background-list');
    const drawBackgrounds = () => {
      list.innerHTML = '';
      for (const [id, bg] of Object.entries(C.BACKGROUNDS)) {
        const bt = button(
          list,
          '',
          () => {
            background = id;
            drawBackgrounds();
          },
          { className: 'background-choice' + (background === id ? ' active' : '') }
        );
        bt.setAttribute('aria-pressed', background === id);
        bt.innerHTML = '<strong>' + esc(bg.name) + '</strong>';
      }
      root.querySelector('.background-blurb').textContent = C.BACKGROUNDS[background].blurb;
      root.querySelector('.background-gift').textContent = 'Keepsake: ' + C.BACKGROUNDS[background].gift;
    };
    drawBackgrounds();
    paint();
    const input = root.querySelector('.creation-foot input'),
      go = root.querySelector('.creation-go'),
      note = root.querySelector('.creation-note');
    const check = () => {
      const clean = C.cleanPilgrimName(input.value);
      go.disabled = !clean;
      note.textContent = clean
        ? 'You will be called ' + clean + '.'
        : input.value.trim()
          ? 'Two to eighteen letters; spaces, apostrophes and hyphens are allowed.'
          : 'Give your pilgrim a name to begin.';
      return clean;
    };
    input.oninput = check;
    // Enter in the name field only finishes typing: it closes the iPad keyboard
    // and never starts the pilgrimage (that is the "Walk to Bellhollow" button).
    input.setAttribute('enterkeyhint', 'done');
    input.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.keyCode === 13) {
        e.preventDefault();
        input.blur();
      }
    };
    input.onkeyup = e => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.keyCode === 13) e.preventDefault();
    };
    root.querySelector('.creation-random').onclick = () => {
      sound?.play?.('ui');
      look = C.randomLook();
      controls.set(look);
      paint();
    };
    go.onclick = () => {
      const name = check();
      if (!name) return;
      C.lastStartError = null;
      // Review F26: the screen stays until the journey has really begun. If the
      // start fails, the choices are kept and the player can try again or go back.
      const failed = () => {
        root.hidden = false;
        // The prologue drops the preview image on iOS 12. Put the pilgrim back if the road fails.
        paint();
        note.textContent = 'The road could not be opened. Your choices are kept; try again, or go back.';
        note.classList.add('creation-error');
        let detail = root.querySelector('.creation-error-detail');
        const err = C.lastStartError;
        const text = err ? String(err.name ? err.name + ': ' : '') + String(err.message || err) : '';
        if (text) {
          if (!detail) {
            detail = document.createElement('small');
            detail.className = 'creation-error-detail';
            detail.style.cssText = 'display:block;margin-top:4px;font-size:11px;line-height:1.3;color:#9a8b72;opacity:.85;word-break:break-word';
            note.parentNode.insertBefore(detail, note.nextSibling);
          }
          detail.textContent = text.slice(0, 180);
        } else if (detail) detail.remove();
        go.focus?.();
      };
      // 'pending': the prologue plays first and calls ok/fail once the start is known.
      let settled = false;
      let outcome;
      try {
        outcome = done(
        { name, background, look },
        {
          ok: () => {
            settled = true;
            root.remove();
          },
          fail: () => {
            settled = true;
            failed();
          }
        }
      );
      } catch (err) {
        C.lastStartError = err;
        return failed();
      }
      if (outcome === false) return failed();
      if (outcome === 'pending') {
        if (!settled) root.hidden = true;
        // Low-memory iPads: drop the preview's decoded figure while the prologue plays.
        if (globalThis.__ios12 && !settled) {
          for (const im of root.querySelectorAll('image')) { try { im.setAttribute('href', ''); } catch {} }
        }
        return;
      }
      root.remove();
    };
    root.querySelector('.creation-back').onclick = () => {
      root.remove();
      cancel?.();
    };
    // On a touch screen focus would raise the keyboard over the figure and the choices.
    if (!C.touching?.()) setTimeout(() => input.focus(), 30);
    return root;
  }

  // ---------------------------------------------------------------- the HUD
  const $ = s => document.querySelector(s);
  const pct = (a, b) => Math.max(0, Math.min(100, (100 * a) / Math.max(1, b))) + '%';
  /** Updates the v0.23 HUD pieces (index.html) from the game. */
  function updateHud(game) {
    if (typeof document === 'undefined' || !game) return;
    const p = game.player,
      set = (sel, fn) => {
        const e = $(sel);
        if (e) fn(e);
      };
    const maxHP = game.maxHP(),
      maxFaith = game.maxFaith();
    set('#vb-hp', e => (e.style.width = pct(p.hp, maxHP)));
    set('#vb-hp-text', e => (e.textContent = Math.ceil(p.hp) + ' / ' + maxHP));
    set('#vb-faith', e => (e.style.width = pct(p.faith, maxFaith)));
    set('#vb-faith-text', e => (e.textContent = Math.floor(p.faith) + ' / ' + maxFaith));
    set('#vb-level', e => (e.textContent = 'LEVEL ' + p.level));
    set('#vb-xp', e => (e.style.width = pct(p.xp, p.level * 65)));
    set('#vb-name', e => (e.textContent = C.cleanPilgrimName(p.name) || ''));
    set('#vitals-frame', e => e.classList.toggle('low', p.hp > 0 && p.hp < maxHP * 0.3));
    // Near falling, the edges of the whole screen darken red (vestry.css).
    const peril = C.peril(p.hp, maxHP);
    set('#hud', e => {
      e.classList.toggle('peril', peril > 0);
      if (peril) e.style.setProperty('--peril', (0.55 + 0.45 * peril).toFixed(2));
    });
    set('#mini-area', e => (e.textContent = game.map.name));
    set('#mini-gold', e => (e.textContent = p.gold + ' gold'));
    const folded = !!game.settings.questFolded;
    set('.quest-card', e => e.classList.toggle('folded', folded));
    set('.quest-fold', e => {
      e.textContent = folded ? '▸' : '▾';
      e.setAttribute('aria-expanded', !folded);
      e.title = folded ? 'Show the task' : 'Fold the task';
    });
    const ph = game.phials();
    for (const kind of Object.keys(C.PHIALS)) {
      for (const count of document.querySelectorAll('[data-phial="' + kind + '"]')) count.textContent = ph[kind];
      for (const bt of document.querySelectorAll('[data-action="' + C.PHIALS[kind].key + '"], [data-touch="' + C.PHIALS[kind].key + '"]')) {
        bt.classList.toggle('empty', !ph[kind]);
        const cd = bt.querySelector('.phial-cd');
        if (cd) cd.style.height = pct(ph.cooldown, C.PHIAL_TUNING.cooldown);
      }
    }
    set('[data-action="phial1"] kbd', e => (e.textContent = game.settings.keys.phial1.toUpperCase()));
    set('[data-action="phial2"] kbd', e => (e.textContent = game.settings.keys.phial2.toUpperCase()));
    // The foe plate (bosses keep their own bar, which gains the trait line).
    const foe = game.plateFoe(),
      traits = list =>
        list.map(t => '<span class="trait-' + t.kind + '">' + esc((t.kind === 'resist' ? 'Resists · ' : t.kind === 'weak' ? 'Weak · ' : '') + t.text) + '</span>').join('');
    set('#foe-plate', e => (e.hidden = !foe || !!foe.boss));
    if (foe && !foe.boss) {
      set('#foe-name', e => (e.textContent = game.foeName(foe)));
      set('#foe-rank', e => (e.textContent = foe.elite ? 'ELITE' : foe.summoned ? 'CALLED' : 'FOE'));
      set('#foe-plate', e => e.classList.toggle('elite', !!foe.elite));
      set('#foe-health', e => (e.style.width = pct(foe.hp, foe.maxHP)));
      const html = traits(game.foeTraits(foe));
      set('#foe-traits', e => {
        if (e.dataset.html !== html) {
          e.innerHTML = html;
          e.dataset.html = html;
        }
      });
    }
    const boss = foe?.boss ? foe : game.enemies.find(e => e.boss && e.active && e.hp > 0);
    set('#boss-traits', e => {
      const html = boss ? traits(game.foeTraits(boss)) : '';
      if (e.dataset.html !== html) {
        e.innerHTML = html;
        e.dataset.html = html;
      }
    });
    applyScale(game.settings);
  }

  // ---------------------------------------------------------------- the world
  // Phials and fragment piles on the ground, the cleric's look, dimmed filtered loot.
  const GIFT_W = 18,
    GIFT_H = 24,
    giftCache = new Map();
  /** Paints a phial (glass, liquid, cork, light) or a pile of fragments at (x, y). */
  function paintGift(c, gift, col, x, y) {
    c.save();
    c.translate(x + GIFT_W / 2, y);
    if (gift === C.IDENTIFY?.taper.id) {
      C.IdentifyView.paintTaper(c, col);
      c.restore();
      return;
    }
    if (gift === 'fragments') {
      for (const [fx, fy, r, a] of [
        [-4, 17, 3.4, 0.3],
        [3, 16, 3, -0.4],
        [0, 12, 2.8, 0.1]
      ]) {
        c.save();
        c.translate(fx, fy);
        c.rotate(a);
        c.fillStyle = '#1a120a';
        c.beginPath();
        c.moveTo(0, -r - 1);
        c.lineTo(r + 1, 0);
        c.lineTo(0, r + 1);
        c.lineTo(-r - 1, 0);
        c.closePath();
        c.fill();
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(0, -r);
        c.lineTo(r, 0);
        c.lineTo(0, r);
        c.lineTo(-r, 0);
        c.closePath();
        c.fill();
        c.fillStyle = '#fff3cf';
        c.fillRect(-1, -r + 1, 1, 2);
        c.fillStyle = '#6b4f2a';
        c.beginPath();
        c.moveTo(0, r);
        c.lineTo(r, 0);
        c.lineTo(0, 0);
        c.closePath();
        c.fill();
        c.restore();
      }
      c.restore();
      return;
    }
    // Outline, neck and body.
    c.fillStyle = '#120c08';
    c.fillRect(-3, 2, 6, 7);
    c.beginPath();
    c.arc(0, 15, 7, 0, Math.PI * 2);
    c.fill();
    // Glass.
    c.fillStyle = '#c9d4cf55';
    c.fillRect(-2, 3, 4, 7);
    c.beginPath();
    c.arc(0, 15, 6, 0, Math.PI * 2);
    c.fill();
    // Liquid, darker at the bottom.
    const liquid = c.createLinearGradient ? c.createLinearGradient(0, 11, 0, 21) : null;
    if (liquid?.addColorStop) {
      liquid.addColorStop(0, col);
      liquid.addColorStop(1, '#1a0d0b');
      c.fillStyle = liquid;
    } else c.fillStyle = col;
    c.beginPath();
    c.arc(0, 15, 5, -0.15, Math.PI + 0.15);
    c.closePath();
    c.fill();
    c.fillStyle = col;
    c.fillRect(-4, 13, 8, 2);
    // Cork with a wax seal.
    c.fillStyle = '#7a5a36';
    c.fillRect(-2, 0, 4, 3);
    c.fillStyle = '#a98656';
    c.fillRect(-2, 0, 4, 1);
    c.fillStyle = '#c9a361';
    c.fillRect(-3, 9, 6, 1);
    // Light on the glass.
    c.fillStyle = '#fff8e2cc';
    c.fillRect(-3, 12, 1, 3);
    c.fillStyle = '#fff8e266';
    c.fillRect(-2, 11, 1, 1);
    c.fillRect(2, 17, 1, 1);
    c.restore();
  }
  function giftArt(gift, col) {
    const k = gift + col;
    if (giftCache.has(k)) return giftCache.get(k);
    let out = null;
    if (typeof document !== 'undefined' && document.createElement) {
      const cv = document.createElement('canvas');
      cv.width = GIFT_W;
      cv.height = GIFT_H;
      const c = cv.getContext?.('2d');
      if (c && c.canvas === cv) {
        paintGift(c, gift, col, 0, 0);
        out = cv;
      }
    }
    giftCache.set(k, out);
    return out;
  }
  const R = C.Renderer?.prototype;
  if (R) {
    const render = R.render;
    R.render = function (alpha = 1, dt = 1 / 60) {
      render.call(this, alpha, dt);
      const g = this.g,
        c = this.ctx;
      for (const d of g.giftDrops?.() || []) {
        if (!C.validGift(d)) continue;
        if (Math.hypot(d.x - g.player.x, d.y - g.player.y) > 9 || this.isEntityVisible?.(d) === false) continue;
        const s = this.screen(d.x, d.y),
          taper = d.gift === C.IDENTIFY?.taper.id,
          col = taper ? C.IDENTIFY.taper.color :
            (d.gift === 'fragments' ? '#cdb27c' : C.PHIALS[d.gift].color),
          bob = Math.sin((g.time || 0) * 3 + d.x) * 1.5;
        c.save();
        c.fillStyle = '#070a09a0';
        c.beginPath();
        c.ellipse(s.x, s.y + 1, 7, 2.6, 0, 0, Math.PI * 2);
        c.fill();
        c.translate(Math.round(s.x), Math.round(s.y - 6 + bob));
        // v0.24 audit: a painted glass phial or a pile of gilt shards, drawn once per
        // kind and cached (was a flat ellipse or three flat diamonds).
        const art = giftArt(d.gift, col);
        if (art) c.drawImage(art, -GIFT_W / 2, -GIFT_H + 6);
        else paintGift(c, d.gift, col, -GIFT_W / 2, -GIFT_H + 6);
        c.restore();
        if (!C.LOOT_FEEL && Math.hypot(d.x - g.player.x, d.y - g.player.y) < 6.5) {
          // A phial whose kind is full is drawn dimmed and marked, so it does not read as a pickup.
          const full = g.giftFull?.(d),
            text = full ? d.label + ' (full)' : d.label;
          c.save();
          if (full) c.globalAlpha = 0.55;
          C.Plates.draw(c, text, s.x, s.y - 36, { kind: 'gift', accent: d.gift });
          c.restore();
        }
      }
    };
    // What the mouse points at, and where a click sent the cleric (set by app.js):
    // rings on the ground, under every figure.
    const groundRing = (c, s, rx, color, width) => {
      c.beginPath();
      c.ellipse(s.x, s.y, rx, rx * 0.5, 0, 0, Math.PI * 2);
      c.lineWidth = width + 2;
      c.strokeStyle = '#0b0705b0';
      c.stroke();
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    };
    const drawFloor = R.drawFloor;
    if (drawFloor)
      R.drawFloor = function (...args) {
        const out = drawFloor.apply(this, args),
          c = this.ctx,
          g = this.g,
          mark = this.walkMark,
          on = this.pointed;
        if (!c?.ellipse) return out;
        c.save();
        if (mark) {
          // The mark closes on its spot and fades within half a second.
          const age = (g.time - mark.at) / 0.5;
          if (age >= 1 || age < 0) this.walkMark = null;
          else {
            c.globalAlpha = 0.9 * (1 - age * age);
            groundRing(c, this.screen(mark.x, mark.y), 15 - 8 * age, '#e6c27a', 1.5);
          }
        }
        if (on && !(on.hp <= 0)) {
          const foe = g.enemies.includes(on),
            person = on.type === 'npc';
          if (foe || person) {
            const q = C.renderPosition(on, this.alpha ?? 1);
            c.globalAlpha = 0.85;
            groundRing(c, this.screen(q.x, q.y), on.boss ? 34 : 19, foe ? '#d0604c' : '#d9b56f', 1.5);
          }
        }
        c.restore();
        return out;
      };
    // Gifts can be clicked: on the label or the phial itself, before anything behind them.
    const pick = R.pick;
    R.pick = function (clientX, clientY) {
      const g = this.g;
      if (this.canvas && g?.giftDrops) {
        const r = this.contentRect?.() || this.canvas.getBoundingClientRect(),
          x = ((clientX - r.left) / r.width) * this.W,
          y = ((clientY - r.top) / r.height) * this.H;
        const hit = C.pickGift(
          g.giftDrops().filter(
            d => Math.hypot(d.x - g.player.x, d.y - g.player.y) < 6.5 && this.isEntityVisible?.(d) !== false
          ),
          d => this.screen(d.x, d.y),
          x,
          y,
          !C.LOOT_FEEL
        );
        if (hit) return hit;
      }
      return pick.call(this, clientX, clientY);
    };
  }
  /**
   * The gift under a canvas point: its label box (above it) or its phial, the
   * nearest to the point first. `screen` maps a drop to canvas pixels.
   */
  C.pickGift = function (drops, screen, x, y, labels = true) {
    let best = null,
      bestD = Infinity;
    for (const d of drops) {
      const s = screen(d),
        onLabel = labels && Math.abs(x - s.x) <= 40 && y >= s.y - 31 && y <= s.y - 15,
        onPhial = Math.abs(x - s.x) <= 11 && y >= s.y - 22 && y <= s.y + 6;
      if (!onLabel && !onPhial) continue;
      const dd = Math.hypot(x - s.x, y - (s.y - 10));
      if (dd < bestD) {
        bestD = dd;
        best = d;
      }
    }
    return best;
  };


  // ---------------------------------------------------------------- gamepad
  /**
   * UI audit 12/2026: a standard-mapping gamepad. Pure: reads one pad snapshot
   * (`{ axes, buttons: [{ pressed }] }`) and the previous button states, and returns
   * the move vector, the held attack and guard, and the actions pressed this frame.
   * In a window (`inWindow`) the pad browses instead: d-pad / stick up and down move
   * the focus, A presses, B closes.
   */
  const PAD_HOLD = { 0: 'attack', 1: 'guard' };
  const PAD_PRESS = {
    2: 'interact', 3: 'heal', 4: 'skill1', 5: 'skill2', 6: 'power', 7: 'stun',
    8: 'map', 9: 'pause', 10: 'navigate', 11: 'inventory',
    12: 'phial1', 13: 'phial2', 14: 'sweep', 15: 'whirlwind'
  };
  const PAD_WINDOW = { 0: 'press', 1: 'close', 9: 'close', 12: 'prev', 13: 'next', 14: 'prev', 15: 'next' };
  const PAD_DEAD = 0.22;
  function readGamepad(pad, previous = [], inWindow = false) {
    const down = (pad?.buttons || []).map(b => !!(b && (b.pressed || b.value > 0.5)));
    const out = { move: { x: 0, y: 0 }, attack: false, guard: false, pressed: [], down };
    if (!pad) return out;
    const [ax = 0, ay = 0] = pad.axes || [],
      mag = Math.hypot(ax, ay);
    const edge = i => down[i] && !previous[i];
    if (inWindow) {
      for (const [i, a] of Object.entries(PAD_WINDOW)) if (edge(+i)) out.pressed.push(a);
      // The stick browses too, one step per push past half way.
      const was = previous.stick || 0, now = ay > 0.5 ? 1 : ay < -0.5 ? -1 : 0;
      if (now && now !== was) out.pressed.push(now > 0 ? 'next' : 'prev');
      out.down.stick = now;
      return out;
    }
    if (mag > PAD_DEAD) {
      const k = Math.min(1, (mag - PAD_DEAD) / (1 - PAD_DEAD)) / mag;
      out.move = { x: ax * k, y: ay * k };
    }
    out.attack = !!down[0];
    out.guard = !!down[1];
    for (const [i, a] of Object.entries(PAD_PRESS)) if (edge(+i)) out.pressed.push(a);
    return out;
  }
  const PAD_GUIDE = 'Stick moves · A strike · B guard · X use · Y Mend · LB/RB prayers · LT/RT Power/Stun · d-pad phials, Sweep, Whirlwind · Back map · Start pause';

  // ---------------------------------------------------------------- HUD layout
  /**
   * An open window whose content runs past its bottom edge gets `scroll-more`, which
   * shows a fade and a "more below" cue (plates.css). The character sheet at 720p
   * hid the Feet/Legs slots and the item inspector with no sign the sheet scrolls.
   */
  function markScroll(doc) {
    const m = doc?.querySelector?.('#modal-layer:not([hidden]) #modal');
    if (!m?.classList || typeof m.scrollHeight !== 'number') return false;
    const more = m.scrollHeight - m.scrollTop - m.clientHeight > 12;
    if (m.classList.contains('scroll-more') !== more) m.classList.toggle('scroll-more', more);
    return more;
  }
  /**
   * Review r1 #5: the cue follows the window itself, not the HUD refresh (which a
   * paused frame skips): the modal's own scroll, a resize of the modal or its
   * content, and content changes (tab switches) each re-measure. Attaches once.
   */
  function watchScroll(doc = typeof document === 'undefined' ? null : document) {
    const m = doc?.querySelector?.('#modal');
    if (!m || m.dataset?.scrollWatch || typeof m.addEventListener !== 'function') return false;
    if (m.dataset) m.dataset.scrollWatch = '1';
    let queued = false;
    const update = () => markScroll(doc),
      soon = () => {
        if (queued) return;
        queued = true;
        (globalThis.requestAnimationFrame || (fn => setTimeout(fn, 16)))(() => {
          queued = false;
          update();
        });
      };
    m.addEventListener('scroll', update, { passive: true });
    globalThis.addEventListener?.('resize', soon);
    const RO = globalThis.ResizeObserver,
      MO = globalThis.MutationObserver,
      ro = RO ? new RO(soon) : null;
    const observeKids = () => {
      if (ro) for (const c of m.children || []) ro.observe(c);
    };
    if (ro) {
      ro.observe(m);
      observeKids();
    }
    if (MO)
      new MO(() => {
        observeKids();
        soon();
      }).observe(m, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
    soon();
    return true;
  }
  /**
   * UI audit 12/2026: keeps the transient HUD plates from covering each other.
   * Runs after every HUD refresh (app.js). The boss bar and the foe plate share the
   * top centre: with both up (a boss with its retinue), the plate moves under the
   * bar. The notice lane then starts below whichever of them it would cover, and
   * the oldest notices step aside while the lane would reach the use hint, a
   * caption or the action bar. Positions are written in the HUD's own CSS pixels.
   * `doc` is injectable for tests.
   */
  function settleHud(doc = typeof document === 'undefined' ? null : document) {
    markScroll(doc);
    const hud = doc?.querySelector?.('#hud');
    // Only a laid-out page can be measured (stub documents in Node suites cannot).
    if (!hud || hud.hidden || typeof hud.getBoundingClientRect !== 'function') return null;
    const q = s => hud.querySelector(s),
      shown = e => !!e && !e.hidden && typeof e.getClientRects === 'function' && e.getClientRects().length > 0,
      box = e => e.getBoundingClientRect(),
      across = (a, b) => a.left < b.right - 1 && a.right > b.left + 1;
    const frame = box(hud),
      zoom = (hud.offsetHeight > 0 && frame.height / hud.offsetHeight) || 1,
      css = y => Math.round((y - frame.top) / zoom);
    const bar = q('#bossbar'),
      plate = q('#foe-plate'),
      stack = q('#toast-stack');
    const out = { plate: '', stack: '', crowded: 0 };
    if (plate?.style) {
      plate.style.top = '';
      if (shown(bar) && shown(plate) && across(box(bar), box(plate)))
        plate.style.top = (out.plate = css(box(bar).bottom) + 6 + 'px');
    }
    if (!stack || typeof stack.getBoundingClientRect !== 'function') return out;
    stack.style.top = '';
    for (const t of stack.children || []) {
      t.classList?.remove('toast-crowded');
      t.classList?.remove('toast-compact');
    }
    if (!stack.children?.length) return out;
    const above = [bar, plate].filter(shown).map(box).filter(r => across(r, box(stack)));
    const floor = Math.max(...above.map(r => r.bottom), -Infinity);
    if (floor > box(stack).top - 6) stack.style.top = (out.stack = css(floor) + 8 + 'px');
    const below = ['#captions', '#interact-hint', '.bottom-hud'].map(q).filter(e => shown(e) && e.textContent.trim())
      .map(box).filter(r => across(r, box(stack)) && r.top > box(stack).top);
    const limit = Math.min(...below.map(r => r.top), Infinity) - 6;
    for (const t of stack.children) {
      if (box(stack).bottom <= limit || t === stack.lastElementChild) break;
      t.classList.add('toast-crowded');
      out.crowded++;
    }
    // Review r1 #9: the newest notice alone still reaches the use hint or a caption
    // (a boss fight on a landscape phone): it shows its title only and rises into
    // the gap between the plates above and the hint, when there is one.
    if (box(stack).bottom > limit && Number.isFinite(limit)) {
      stack.lastElementChild?.classList.add('toast-compact');
      out.compact = true;
      const r = box(stack),
        top = limit - r.height;
      if (r.bottom > limit && top >= (Number.isFinite(floor) ? floor + 4 : 0)) stack.style.top = (out.stack = css(top) + 'px');
    }
    return out;
  }

  C.VestryView = {
    appearance,
    skills,
    stats,
    itemTooltip,
    attachTooltip,
    showTooltip,
    hideTooltip,
    settingsScreen,
    applyScale,
    creation,
    updateHud,
    settleHud,
    markScroll,
    watchScroll,
    readGamepad,
    PAD_GUIDE,
    litFigure,
    GUIDE
  };
})();
