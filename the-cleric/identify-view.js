'use strict';
(() => {
  const C = Cleric,
    T = C.IDENTIFY,
    step = 140;
  if (C.Plates?.ACCENTS) C.Plates.ACCENTS[T.taper.id] = C.Plates.ACCENTS.gold;
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  function style() {
    if (document.getElementById('identify-style')) return;
    const sheet = element('style');
    sheet.id = 'identify-style';
    sheet.textContent = `
      .identify-panel,.identify-reveal{display:grid;gap:12px}
      .identify-list{display:grid;gap:7px}
      .identify-piece{display:flex;align-items:center;gap:10px;padding:8px;
        background:linear-gradient(var(--wood-2,#2c2017),var(--ink-2,#0c0907));
        border:1px solid #6d5233}
      .identify-piece .item-frame{width:44px;height:44px;flex:none;display:grid;place-items:center}
      .identify-piece .equipment-icon{width:100%;height:100%}
      .identify-details{flex:1;min-width:0}
      .identify-piece h3{margin:0;color:var(--rarity,#d1a764);font-size:1rem}
      .identify-piece small{display:block;color:#dbc098}
      .identify-piece .tt-better,.inspector-actions .tt-better{color:#acd18d}
      .identify-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
      .identify-actions span{color:#e2c38a;margin-inline-end:auto}
      .identify-status{margin:0;color:#e2c38a}
      .identify-status.error{color:#f3a899}
      .identify-affixes{padding:0;margin:5px 0 0;list-style:none;color:#ead8ba}
      .identify-ink{animation:identify-ink .14s ease-out both}
      @keyframes identify-ink{from{opacity:0}to{opacity:1}}
      @media(prefers-reduced-motion:reduce){.identify-ink{animation:none}}
    `;
    document.head.append(sheet);
  }
  function card(item, name) {
    const root = element('article', 'identify-piece rarity-' + item.tier),
      icon = element('span', 'item-frame rarity-' + item.tier),
      details = element('div', 'identify-details'),
      title = element('h3', '', name);
    icon.innerHTML = C.EquipmentView?.icon(item) || '';
    icon.setAttribute('aria-hidden', 'true');
    details.append(title);
    root.append(icon, details);
    return { root, title, details };
  }
  const statLabels = {
    damage: 'Damage',
    speed: 'Seconds per strike',
    range: 'Reach',
    armor: 'Armor',
    health: 'Vitality',
    faith: 'Devotion',
    stagger: 'Stagger',
    faithOnHit: 'Devotion per hit',
    mendBonus: 'Mend bonus',
    guardBonus: 'Guard reduction',
    spellPower: 'Ritual damage',
    vision: 'Sight'
  };
  function affixLine({ name, key, value }) {
    const percent = key === 'guardBonus',
      amount = percent ? Math.round(value * 100) : value,
      unit = percent ? '%' : key === 'speed' || key === 'stagger' ? ' s' : '';
    return name + ' · ' + (amount >= 0 ? '+' : '') + amount + unit + ' ' + (statLabels[key] || key);
  }
  const betterTag = () => element('small', 'tt-better', '▲ ' + C.BAG_FILTERS.better);
  function reveal(host, game, items, done) {
    const motion = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      entries = items.map(item => {
        const view = card(item, T.unreadName(item)),
          lines = element('ul', 'identify-affixes'),
          unread = element('small', '', T.unreadText);
        view.details.append(unread, lines);
        host.append(view.root);
        return { ...view, item, lines, unread };
      }),
      count = Math.max(...items.map(item => item.affixes.length));
    const visible = () =>
      host.isConnected && !host.closest('#modal-layer')?.matches('[hidden], .closing');
    const show = (index, animated) => {
      for (const { item, title, lines, unread } of entries) {
        if (index === -1) {
          title.textContent = item.name;
          if (animated) title.classList.add('identify-ink');
          unread.remove();
        } else if (item.affixes[index]) {
          lines.append(element('li', animated ? 'identify-ink' : '', affixLine(item.affixes[index])));
        }
      }
    };
    const finish = () => {
      for (const { item, details } of entries) {
        if (game.isUpgrade?.(item.id)) details.append(betterTag());
      }
      done?.();
    };
    if (!motion) {
      for (let i = -1; i < count; i++) show(i, false);
      game.sound('bell_note_ward');
      finish();
      return;
    }
    function next(index) {
      if (!visible()) return;
      show(index, true);
      if (index >= 0 || !count) game.sound('bell_note_ward');
      if (index + 1 < count) setTimeout(() => next(index + 1), step);
      else setTimeout(() => {
        if (visible()) finish();
      }, step);
    }
    setTimeout(() => next(-1), step);
  }

  function openMara(game, { openModal, folio, button }) {
    style();
    const host = openModal('identify', C.NPCS.mara.name, 'Read an unfamiliar piece');
    folio({ id: 'mara', name: C.NPCS.mara.name });
    const root = element('section', 'identify-panel'),
      actions = element('div', 'identify-actions'),
      list = element('div', 'identify-list'),
      result = element('div', 'identify-reveal'),
      status = element('p', 'identify-status');
    status.setAttribute('role', 'status');
    status.hidden = true;
    result.setAttribute('aria-live', 'polite');
    root.append(actions, status, result, list);
    host.append(root);
    const message = (text, error = false) => {
      status.textContent = text;
      status.hidden = !text;
      status.classList.toggle('error', error);
    };
    function read(outcome) {
      if (!outcome.ok) return message(outcome.message, true);
      message('');
      result.replaceChildren();
      draw(true);
      reveal(result, game, outcome.items, () => {
        draw();
        message(outcome.items.length === 1 ? 'One piece read.' : outcome.items.length + ' pieces read.');
        actions.querySelector('button').focus({ preventScroll: true });
      });
    }
    function draw(busy = false) {
      actions.replaceChildren(element('span', '', game.player.gold + ' gold'));
      list.replaceChildren();
      const items = game.unidentifiedItems(),
        gold = items.reduce((sum, item) => sum + T.cost(item), 0);
      button(actions, 'Buy a naming taper (' + T.price + ' gold)', () => {
        const purchase = game.buyNamingTaper();
        if (purchase.ok) draw();
        message(purchase.ok ? 'Mara hands you a naming taper.' : purchase.message, !purchase.ok);
        if (purchase.ok) actions.querySelector('button').focus({ preventScroll: true });
      }, { disabled: busy });
      actions.append(element('small', '', game.player.namingTapers + '/' + T.cap + ' tapers carried'));
      if (items.length) {
        button(actions, 'Read all (' + gold + ' gold)', () => read(game.identifyAllAtMara()), {
          className: 'primary',
          disabled: busy
        });
      } else if (!busy) {
        list.append(element('p', 'note', 'You have no unfamiliar pieces to read.'));
      }
      for (const item of items) {
        const { root, details } = card(item, T.unreadName(item));
        details.append(element('small', '', T.unreadText));
        button(root, 'Read (' + T.cost(item) + ' gold)', () => read(game.identifyAtMara(item.id)), {
          disabled: busy
        });
        list.append(root);
      }
    }
    draw();
  }
  function inspector(host, actions, game, id, { button, redraw, toast }) {
    const item = C.ITEMS[id];
    if (!T.unread(item)) {
      if (item.instance && item.tier === 'rare') {
        style();
        if (item.affixes.length) {
          const description = host.querySelector('.inspector-description'),
            base = C.ITEMS[item.baseId]?.desc,
            lines = element('ul', 'identify-affixes');
          if (base && item.desc?.startsWith(base)) description.textContent = base;
          lines.append(...item.affixes.map(affix => element('li', '', affixLine(affix))));
          description.after(lines);
        }
        if (game.isUpgrade?.(id)) actions.append(betterTag());
      }
      return;
    }
    const count = game.player.namingTapers;
    button(actions, 'Read with a taper (' + count + ' left)', () => {
      const outcome = game.identifyWithTaper(id);
      if (!outcome.ok) return toast('Naming taper', outcome.message, true);
      style();
      const result = element('div', 'identify-reveal');
      result.setAttribute('aria-live', 'polite');
      host.replaceChildren(result);
      reveal(result, game, outcome.items, () => {
        redraw();
        const bag = document.querySelectorAll('.satchel-item');
        Array.from(bag).find(item => item.dataset.itemId === id)?.focus({ preventScroll: true });
      });
    }, { disabled: !count });
  }

  function paintTaper(ctx, color) {
    ctx.fillStyle = '#21160d';
    ctx.fillRect(-3, 10, 6, 12);
    ctx.fillStyle = color;
    ctx.fillRect(-2, 10, 4, 11);
    ctx.fillStyle = '#fff0c1';
    ctx.fillRect(-2, 10, 1, 10);
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.quadraticCurveTo(5, 9, 0, 9);
    ctx.quadraticCurveTo(-4, 9, 0, 3);
    ctx.fill();
  }
  C.IdentifyView = { openMara, inspector, paintTaper };
})();
