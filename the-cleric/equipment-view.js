'use strict';
(() => {
  const C = Cleric;
  const slots = [
    'weapon',
    'offhand',
    'head',
    'body',
    'hands',
    'legs',
    'boots',
    'amulet',
    'ring',
    'ring2'
  ];
  const slotNames = {
    weapon: 'Mace',
    offhand: 'Shield / focus',
    head: 'Head',
    body: 'Torso',
    hands: 'Hands',
    legs: 'Legs',
    boots: 'Feet',
    amulet: 'Amulet',
    ring: 'First ring',
    ring2: 'Second ring'
  };
  const esc = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]
    );
  const compatible = (item, slot) =>
    !!item &&
    (item.slot === slot ||
      (['ring', 'ring2'].includes(slot) && ['ring', 'ring2'].includes(item.slot)));
  const displayItem = id => C.IDENTIFY?.visible(C.ITEMS[id]) ?? C.ITEMS[id];
  const worn = (p, slot) => displayItem(p.equipment?.[slot]) || null;
  function coverage(p) {
    return ['head', 'body', 'hands', 'legs', 'boots'].map(slot => {
      const item = worn(p, slot),
        armor = Number(item?.armor) || 0;
      return {
        slot,
        name: slotNames[slot],
        equipped: !!item,
        armor,
        kind: !item ? 'empty' : armor > 0 ? 'armored' : 'cloth',
        itemId: p.equipment?.[slot] || null
      };
    });
  }
  function material(it) {
    const id = String(it?.baseId || it?.id || it?.name || '').toLowerCase();
    if (/leather|hide|wayfarer|pilgrim.*boot|wrap|cloth/.test(id)) return 'leather';
    if (/robe|vestment|ritual|cowl|hood/.test(id)) return 'cloth';
    return Number(it?.armor) > 0 ? 'metal' : 'cloth';
  }
  const figureAsset = 'assets/equipment-figure-v08.png';
  const iconAsset = 'assets/equipment-icons-v25.png';
  const iconGrid = Object.freeze({ cols: 10, rows: 8, cell: 192 });
  const ICONS = Object.freeze({
    pilgrim_mace: 0,
    chapel_hammer: 1,
    pilgrim_flail: 2,
    thorn_club: 3,
    flint_mail: 4,
    leather_vest: 5,
    ritual_vestments: 6,
    prayer_focus: 7,
    iron_coif: 8,
    plain_hood: 9,
    iron_gauntlets: 10,
    iron_boots: 11,
    pilgrim_boots: 12,
    ab_road_boots: 12,
    covenant_amulet: 13,
    oak_shield: 14,
    ab_ring: 15,

    flint_mace: 16,
    iron_cudgel: 17,
    heavy_maul: 18,
    censer_mace: 19,
    grave_maul: 20,
    root_mace: 21,
    red_mace: 22,
    saint_mace: 23,
    vigil_mace: 24,
    stonebound_mace: 25,
    ab_mine_mace: 26,
    st_ysra_mace: 27,
    ub_road_mace: 27,
    ub_benediction_mace: 28,
    hm_strickle: 29,
    silver_bell: 30,
    ab_bell: 31,

    pilgrim_robe: 32,
    warden_mail: 33,
    ash_robe: 34,
    ub_cantor_robe: 35,
    hm_founder_apron: 36,
    hermit_hood: 37,
    hush_circlet: 38,
    ub_marsh_veil: 39,
    hm_founder_cowl: 40,
    linen_wraps: 41,
    ub_pilgrim_wraps: 41,
    leather_gloves: 42,
    menders_wraps: 43,
    ab_balm: 43,
    smoke_iron_gauntlets: 44,
    hm_founder_gauntlets: 45,
    riverward_treads: 46,
    ub_grove_boots: 47,

    pilgrim_trousers: 48,
    leather_leggings: 49,
    mail_chausses: 50,
    watch_greaves: 51,
    buckler: 52,
    hm_camp_buckler: 52,
    reed_shield: 53,
    drowned_shield: 54,
    ub_wardshield: 55,
    hm_gate_shield: 56,
    ab_abbey_focus: 57,
    dawn_lantern: 58,
    survey_medallion: 59,
    witness_seal: 60,
    ub_witness_seal: 60,
    ub_broken_seal: 61,
    hm_witness_clapper: 62,
    hm_sluice_key: 63,

    pewter_charm: 64,
    st_pilgrim_token: 64,
    river_bead: 65,
    amber_amulet: 66,
    unbound_litany: 67,
    ab_garden_amulet: 68,
    ub_witness_amulet: 69,
    vow_ring: 70,
    ash_ring: 71,
    thorn_ring: 72,
    ab_merchant_ring: 73,
    ub_fen_ring: 73,
    ub_echo_ring: 74,
    ub_choir_ring: 74,
    hm_bell_shard: 75,
    hm_lamp_ring: 76,
    hm_founders_cord: 77,
    hm_bram_ring: 78,
    hm_mere_pearl: 79
  });
  // Static item records are keyed by id in C.ITEMS and do not carry the id themselves.
  const itemIds = new WeakMap(Object.entries(C.ITEMS).map(([id, item]) => [item, id]));
  function iconIndex(item) {
    item ??= {};
    const id = item.id ?? itemIds.get(item);
    const mapped = (Object.hasOwn(ICONS, item.baseId) ? ICONS[item.baseId] : undefined) ??
      (Object.hasOwn(ICONS, id) ? ICONS[id] : undefined);
    if (mapped !== undefined) return mapped;
    const hint = String(item.baseId || id || item.name || '').toLowerCase();
    switch (item.slot) {
      case 'weapon':
        return /hammer|maul/.test(hint) ? 1 : /flail/.test(hint) ? 2 : 0;
      case 'body':
        return { metal: 4, leather: 5, cloth: 6 }[material(item)];
      case 'offhand':
        return item.faith && !item.armor ? 7 : 14;
      case 'head':
        return material(item) === 'metal' ? 8 : 9;
      case 'hands':
        return item.armor > 0 ? 10 : 41;
      case 'legs':
        return item.armor > 0 ? 51 : 48;
      case 'boots':
        return 12;
      case 'amulet':
        return 64;
      default:
        return 70;
    }
  }
  function iconRect(i, img) {
    // The square v08 source uses four columns. The runtime atlas uses ten.
    const cols = img && img.naturalWidth === img.naturalHeight ? 4 : iconGrid.cols,
      cell = img ? img.naturalWidth / cols : iconGrid.cell;
    return { x: (i % cols) * cell, y: Math.floor(i / cols) * cell, w: cell, h: cell };
  }
  function icon(value) {
    const item = typeof value === 'string' ? { slot: value } : value || {},
      { x, y, w, h } = iconRect(iconIndex(item));
    return (
      `<svg class="equipment-icon" viewBox="0 0 ${w} ${h}" overflow="hidden" aria-hidden="true" focusable="false">` +
      `<image href="${iconAsset}" x="${-x}" y="${-y}" width="${iconGrid.cols * w}" height="${iconGrid.rows * h}"/></svg>`
    );
  }
  // Sprite regions share the atlas pose. Vector clipping keeps the background out;
  // the visible face, garments, chain, steel and fabric are textured raster artwork.
  // Each body region selects bare clothing, vestments or steel independently.
  const regions = {
    head: [
      'M207 64Q248 23 288 45L311 66 319 102 305 157 289 178 293 197 272 216 239 213 224 197 225 176 208 153 203 121 204 92Z',
      'M173 195 179 145 188 91Q213 37 259 41Q308 42 330 97L343 159 351 200 330 215 290 217 265 206 234 218 195 211Z',
      'M203 66Q247 29 286 49L312 69 320 109 312 161 332 187 309 211 278 219 244 212 213 215 199 193 208 160 199 111Z'
    ],
    body: [
      'M225 179 210 191 166 211 142 244 128 303 116 348 101 391 88 445 83 475 115 483 133 452 151 398 164 348 169 416 150 497 145 557 193 568 251 565 302 568 359 565 377 551 365 496 350 411 352 351 367 406 384 449 395 481 440 476 431 430 416 381 402 324 389 264 371 224 335 200 290 179 290 194 266 211 240 205Z',
      'M205 183 173 196 146 206 111 233 110 261 123 282 113 331 100 379 86 427 77 473 113 487 130 452 145 415 161 348 157 438 142 512 124 591 119 678 150 699 175 708 217 706 265 712 316 708 359 696 400 680 393 595 376 511 361 438 355 350 372 415 385 453 400 485 440 476 433 427 417 381 404 326 398 282 407 260 389 232 357 207 326 190 290 181 266 211 238 209Z',
      'M205 185 177 190 143 204 119 217 107 252 119 273 103 294 99 326 79 344 72 369 64 391 79 400 73 435 65 483 109 490 120 451 132 413 143 380 159 341 162 402 153 449 139 514 125 603 118 680 155 698 198 708 263 707 316 704 363 693 390 680 379 597 367 519 354 448 350 405 355 348 366 382 377 415 389 452 400 490 441 480 433 435 425 400 442 391 438 370 416 343 408 324 399 295 388 273 403 251 393 222 364 208 333 193 310 187 278 208 245 212Z'
    ],
    hands: [
      'M84 473 113 478 122 503 127 524 132 548 127 567 116 561 112 551 114 583 102 592 87 582 78 562 76 535 81 510ZM397 475 436 472 441 510 445 537 442 563 429 583 417 590 405 583 406 554 398 568 389 559 393 539 396 512Z',
      'M78 480 112 486 121 512 126 543 127 566 113 569 115 588 101 592 86 580 78 562 71 532ZM400 483 437 478 446 514 451 542 445 567 434 582 420 591 406 584 410 563 398 567 390 553 395 523Z',
      'M66 479 109 483 114 511 121 535 119 566 109 574 104 568 104 594 91 596 72 583 64 563 59 537 59 511ZM400 482 440 476 446 505 447 530 442 553 434 579 420 595 407 598 403 574 395 580 390 568 388 542 395 514Z'
    ],
    legs: [
      'M161 540 361 539 369 590 373 639 379 681 375 725 378 771 373 816 379 858 374 895 330 903 317 867 313 821 303 772 296 724 283 676 266 611 252 610 235 682 225 731 213 782 204 835 196 884 183 899 139 892 136 870 142 820 141 776 143 728 148 683 146 639 155 593Z',
      'M156 542 357 542 367 594 373 643 377 682 374 729 376 772 369 817 375 864 370 893 324 895 316 853 311 815 302 771 296 726 282 673 264 614 250 615 234 680 222 733 212 785 202 839 194 884 181 896 140 890 137 869 142 820 141 777 144 729 147 681 145 641 153 593Z',
      'M148 540 355 540 372 602 381 650 376 692 379 722 369 758 374 790 371 837 375 881 365 922 322 927 315 893 309 852 304 815 302 774 290 742 289 705 277 667 260 610 250 611 236 670 229 705 230 738 217 773 216 814 212 853 209 891 201 928 158 921 148 880 148 839 150 800 145 770 139 731 148 695 139 650Z'
    ],
    boots: [
      'M140 884 188 888 188 926 184 948 183 976 173 988 135 997 110 993 108 980 120 959 134 944ZM327 887 374 882 378 943 397 958 413 979 411 992 382 997 344 990 328 979 326 953Z',
      'M140 868 193 867 192 909 181 944 181 978 166 992 133 997 107 992 105 980 120 962 134 944ZM325 866 374 864 379 941 398 960 409 980 407 993 375 997 343 990 328 979 325 947Z',
      'M126 860 200 860 202 932 194 959 190 981 173 993 135 998 108 993 108 982 124 964 141 939 132 900ZM312 860 380 860 376 946 398 963 416 984 410 994 380 999 344 993 326 980 315 944Z'
    ]
  };
  /** The paper doll. `href` (v0.24) is the atlas to draw from: a dyed copy, else the original. */
  function figure(p, selectedSlot, href = figureAsset) {
    const eq = Object.fromEntries(slots.map(s => [s, worn(p, s)]));
    const state = s => (!eq[s] ? 'empty' : Number(eq[s].armor) > 0 ? 'armored' : 'cloth');
    const layer = (s, art) =>
      '<g data-body-slot="' +
      s +
      '" class="figure-part figure-' +
      state(s) +
      (selectedSlot === s ? ' figure-selected' : '') +
      '">' +
      art +
      mark(s) +
      '</g>';
    // v0.24 fix pass: the slot's highlight, its body-part box (shown when selected or hovered).
    const mark = s => {
      const [x, y, w, h] = bodyParts[s];
      return '<rect class="figure-mark" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10"/>';
    };
    const column = s => (!eq[s] ? 0 : material(eq[s]) === 'metal' ? 2 : 1);
    let defs = '',
      parts = '';
    for (const s of ['legs', 'boots', 'body', 'hands', 'head']) {
      const col = column(s),
        id = 'eq-region-' + s;
      defs += '<clipPath id="' + id + '"><path d="' + regions[s][col] + '"/></clipPath>';
      parts += layer(
        s,
        '<image href="' +
          esc(href) +
          '" x="' +
          -512 * col +
          '" y="0" width="1536" height="1024" clip-path="url(#' +
          id +
          ')"/>'
      );
    }
    // Held items and jewelry are represented in their adjacent sockets, where their
    // actual artwork and names stay legible instead of obscuring armor coverage.
    for (const s of ['weapon', 'offhand', 'amulet', 'ring', 'ring2'])
      parts += layer(s, eq[s] ? '<title>' + esc(eq[s].name) + '</title>' : '');
    const label = coverage(p)
      .map(
        r =>
          r.name +
          ': ' +
          (r.equipped ? (r.armor ? r.armor + ' armour' : 'clothing, no armour') : 'empty')
      )
      .join('. ');
    return (
      '<svg class="equipment-figure" viewBox="0 0 512 1024" role="img" aria-label="Cleric wearing your current equipment. ' +
      esc(label) +
      '" xmlns="http://www.w3.org/2000/svg"><defs>' +
      defs +
      '</defs><g pointer-events="none">' +
      parts +
      '</g></svg>'
    );
  }
  // v0.24 fix pass: every slot has a body-part box in the figure's own 512 x 1024
  // atlas (the same pose in all three columns; boxes lie inside the clip regions
  // above). A slot's connector ends at its anchor, inside its box, and the slot rows
  // are placed from those anchors (sorted by height, so no two lines cross). Held
  // items and rings use the hand on their side: the figure does not draw them.
  const bodyParts = {
    head: [212, 44, 100, 140],
    amulet: [222, 186, 80, 56],
    body: [170, 240, 180, 250],
    hands: [78, 481, 42, 34],
    weapon: [78, 518, 42, 32],
    ring: [80, 553, 38, 34],
    boots: [112, 890, 76, 100],
    offhand: [391, 480, 52, 50],
    ring2: [393, 535, 48, 50],
    legs: [160, 600, 200, 250]
  };
  const connectorTargets = Object.fromEntries(
    Object.entries(bodyParts).map(([slot, [x, y, w, h]]) => [slot, [x + w / 2, y + h / 2]])
  );
  const columns = {
    left: ['head', 'hands', 'weapon', 'ring', 'boots'],
    right: ['amulet', 'body', 'offhand', 'ring2', 'legs']
  };
  /**
   * Places one column of slot boxes: tops as near as they can be to their anchors
   * (`want`, box centres), at least `gap` apart, inside 0..`height`. Keeps the order
   * of `want` (sorted by anchor), so connectors never cross. Pure; returns tops.
   */
  function layoutColumn(want, box, gap, height) {
    const n = want.length,
      tops = want.map(y => y - box / 2);
    for (let i = 1; i < n; i++) tops[i] = Math.max(tops[i], tops[i - 1] + box + gap);
    if (n) tops[n - 1] = Math.min(tops[n - 1], height - box);
    for (let i = n - 2; i >= 0; i--) tops[i] = Math.min(tops[i], tops[i + 1] - box - gap);
    if (n) tops[0] = Math.max(tops[0], 0);
    for (let i = 1; i < n; i++) tops[i] = Math.max(tops[i], tops[i - 1] + box + gap);
    return tops;
  }
  function connect(doll) {
    const overlay = doll.querySelector('.equipment-connectors');
    const figure = doll.querySelector('svg.equipment-figure');
    if (!overlay || !figure) return () => {};
    const ns = 'http://www.w3.org/2000/svg';
    const paths = Object.fromEntries(
      Object.keys(connectorTargets).map(slot => {
        const path = document.createElementNS(ns, 'path');
        path.dataset.slot = slot;
        overlay.append(path);
        return [slot, path];
      })
    );
    function update() {
      const figureMatrix = figure.getScreenCTM();
      if (!figureMatrix) return;
      const box = doll.getBoundingClientRect();
      // Boxes are measured in screen pixels, but `top` is written in the doll's own CSS
      // pixels. Under the interface zoom (--interface-scale above 1, every desktop size
      // past 1280 × 720) they differ, and unscaled tops pushed the lower slots onto the
      // stat row beneath the doll.
      const zoom = (doll.offsetHeight > 0 && box.height / doll.offsetHeight) || 1;
      // Rows from anchors: each column sorted by anchor height.
      for (const list of Object.values(columns)) {
        const items = list
          .map(slot => ({
            slot,
            button: doll.querySelector('.anatomy-slot[data-slot="' + slot + '"]'),
            y: new DOMPoint(...connectorTargets[slot]).matrixTransform(figureMatrix).y - box.top
          }))
          .filter(q => q.button)
          .sort((a, b) => a.y - b.y);
        if (!items.length) continue;
        const h = items[0].button.getBoundingClientRect().height || 81,
          gap = Math.max(4, Math.min(10, (box.height - items.length * h) / Math.max(1, items.length - 1))),
          tops = layoutColumn(
            items.map(q => q.y),
            h,
            gap,
            box.height
          );
        items.forEach((q, i) => {
          q.button.style.top = Math.round(tops[i] / zoom) + 'px';
          q.button.dataset.row = i;
        });
      }
      const overlayMatrix = overlay.getScreenCTM();
      if (!overlayMatrix) return;
      const inverse = overlayMatrix.inverse();
      for (const [slot, [x, y]] of Object.entries(connectorTargets)) {
        const button = doll.querySelector('.anatomy-slot[data-slot="' + slot + '"]');
        if (!button) continue;
        const rect = button.getBoundingClientRect(),
          target = new DOMPoint(x, y).matrixTransform(figureMatrix).matrixTransform(inverse);
        const left = rect.left + rect.width / 2 < box.left + box.width / 2;
        const start = new DOMPoint(left ? rect.right : rect.left, rect.top + rect.height / 2).matrixTransform(inverse);
        const elbow = start.x + (target.x - start.x) * 0.45;
        paths[slot].setAttribute('d', `M${start.x} ${start.y} H${elbow} L${target.x} ${target.y}`);
        paths[slot].classList?.toggle('selected', !!button.classList?.contains('selected'));
      }
    }
    update();
    // Hovering or focusing a slot lights its body part and its connector.
    const hot = (slot, on) => {
      figure.querySelector?.('[data-body-slot="' + slot + '"]')?.classList.toggle('figure-hover', on);
      paths[slot]?.classList?.toggle('hover', on);
    };
    for (const slot of Object.keys(connectorTargets)) {
      const button = doll.querySelector('.anatomy-slot[data-slot="' + slot + '"]');
      if (!button?.addEventListener) continue;
      for (const [type, on] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]])
        button.addEventListener(type, () => hot(slot, on));
    }
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(doll);
    observer?.observe(figure);
    if (!observer) window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', update);
    };
  }
  C.EquipmentView = {
    displayItem,
    slots,
    iconIndex,
    iconAsset,
    ICONS,
    iconGrid,
    iconRect,
    slotNames,
    icon,
    figure,
    coverage,
    compatible,
    connectorTargets,
    bodyParts,
    columns,
    layoutColumn,
    connect
  };
})();
