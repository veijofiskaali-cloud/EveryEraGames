'use strict';
(() => {
  const C = Cleric;
  C.ART_LAYOUTS = {
    people: {
      file: 'people-v02.png',
      cols: 4,
      rows: 2,
      bands: [
        [0, 450],
        [460, 1024]
      ],
      feet: [438, 435, 433, 425, 963, 964, 950, 964],
      bodyTop: [12, 12, 12, 55, 471, 470, 473, 472]
    },
    monsters: {
      file: 'monsters-v02.png',
      cols: 4,
      rows: 2,
      bands: [
        [0, 442],
        [420, 1024]
      ],
      feet: [427, 431, 435, 439, 1000, 1005, 995, 1012],
      bodyTop: [67, 32, 30, 95, 490, 490, 524, 470]
    },
    combat: {
      file: 'combat-v04.png',
      cols: 4,
      rows: 1,
      bands: [[250, 805]],
      feet: [760, 760, 760, 760],
      bodyTop: [300, 300, 300, 300]
    },
    villagers: {
      file: 'villagers-v04.png',
      cols: 4,
      rows: 2,
      feet: [477, 477, 477, 477, 993, 993, 993, 993],
      bodyTop: [44, 44, 44, 44, 558, 558, 558, 558]
    },
    // These atlas images are compositions, not equal-sized cells: the forge,
    // tree branches, arch and tomb extend across the nominal grid lines.  Use
    // their measured opaque components so neighbouring props never render as
    // detached slivers and the intended sprite is not cut off at its edge.
    buildings: {
      file: 'buildings-v02.png',
      cols: 3,
      rows: 2,
      width: 1536,
      height: 1024,
      measured: [
        { x: 6, y: 12, w: 471, h: 474 },
        { x: 516, y: 12, w: 543, h: 482 },
        { x: 1155, y: 0, w: 351, h: 501, exclude: [{ x: 1163, y: 482, w: 26, h: 19 }] },
        { x: 4, y: 495, w: 485, h: 497 },
        { x: 504, y: 531, w: 511, h: 470 },
        { x: 1025, y: 482, w: 507, h: 520, exclude: [{ x: 1280, y: 482, w: 122, h: 19 }] }
      ]
    },
    props: {
      file: 'props-v02.png',
      cols: 4,
      rows: 2,
      width: 1536,
      height: 1024,
      measured: [
        { x: 16, y: 13, w: 418, h: 494 },
        { x: 445, y: 9, w: 318, h: 511 },
        { x: 803, y: 67, w: 327, h: 433 },
        { x: 1229, y: 179, w: 286, h: 321 },
        { x: 60, y: 516, w: 240, h: 474 },
        { x: 372, y: 564, w: 393, h: 395 },
        { x: 806, y: 600, w: 306, h: 357 },
        { x: 1151, y: 592, w: 367, h: 316 }
      ]
    }
  };
  // Grounded artwork for defeated enemies, measured independently of the grid.
  C.ART_LAYOUTS.corpses = {
    file: 'corpses-v18.png',
    cols: 4,
    rows: 2,
    width: 1817,
    height: 866,
    measured: [
      { x: 17, y: 159, w: 403, h: 216 },
      { x: 445, y: 160, w: 424, h: 239 },
      { x: 902, y: 160, w: 422, h: 250 },
      { x: 1353, y: 171, w: 440, h: 233 },
      { x: 12, y: 520, w: 410, h: 288 },
      { x: 442, y: 539, w: 439, h: 257 },
      { x: 889, y: 530, w: 442, h: 280 },
      { x: 1339, y: 533, w: 461, h: 281 }
    ]
  };
  C.ART_LAYOUTS.corpse_beasts = {
    file: 'corpse-beasts-v18.png',
    cols: 2,
    rows: 1,
    width: 2172,
    height: 724,
    measured: [
      { x: 60, y: 180, w: 660, h: 411 },
      { x: 1247, y: 164, w: 882, h: 458 }
    ]
  };
  C.ART_LAYOUTS.village_idle = {
    file: 'village-idle-v16.png',
    cols: 4,
    rows: 2,
    width: 1536,
    height: 1024,
    measured: [
      {
        x: 145,
        y: 90,
        w: 137,
        h: 381,
        anchorX: 204,
        anchorY: 471,
        unitHeight: 381,
        contacts: [[0, 0]]
      },
      {
        x: 490,
        y: 78,
        w: 173,
        h: 390,
        anchorX: 556,
        anchorY: 468,
        unitHeight: 390,
        contacts: [[0, 0]]
      },
      {
        x: 854,
        y: 86,
        w: 182,
        h: 385,
        anchorX: 923.5,
        anchorY: 471,
        unitHeight: 385,
        contacts: [[0, 0]]
      },
      {
        x: 1240,
        y: 75,
        w: 157,
        h: 396,
        anchorX: 1287,
        anchorY: 471,
        unitHeight: 396,
        contacts: [[0, 0]]
      },
      {
        x: 113,
        y: 555,
        w: 222,
        h: 396,
        anchorX: 184.5,
        anchorY: 951,
        unitHeight: 396,
        contacts: [[0, 0]]
      },
      {
        x: 461,
        y: 548,
        w: 223,
        h: 403,
        anchorX: 610.5,
        anchorY: 951,
        unitHeight: 403,
        contacts: [[0, 0]]
      },
      {
        x: 869,
        y: 552,
        w: 149,
        h: 401,
        anchorX: 928.5,
        anchorY: 953,
        unitHeight: 401,
        contacts: [[0, 0]]
      },
      {
        x: 1248,
        y: 558,
        w: 179,
        h: 395,
        anchorX: 1303.5,
        anchorY: 953,
        unitHeight: 395,
        contacts: [[0, 0]]
      }
    ]
  };
  C.spriteCell = function (layout, n, width, height) {
    const scaleX = width / 1536,
      scaleY = height / 1024,
      cw = width / layout.cols,
      ch = height / layout.rows,
      row = Math.floor(n / layout.cols),
      col = n % layout.cols,
      band = layout.bands?.[row];
    return {
      x: col * cw,
      y: band ? band[0] * scaleY : row * ch,
      w: cw,
      h: band ? (band[1] - band[0]) * scaleY : ch,
      anchorX: (col + 0.5) * cw,
      anchorY: layout.feet?.[n] * scaleY,
      unitHeight: layout.feet ? (layout.feet[n] - layout.bodyTop[n]) * scaleY : null
    };
  };
  // The same measured sole origin is used for the image and its contact shadows.
  C.spritePlacement = function (region, height, flip = false) {
    const scale = height / (region.unitHeight || region.h),
      w = region.w * scale,
      h = region.h * scale;
    return {
      scale,
      w,
      h,
      x: region.unitHeight ? (region.x - region.anchorX) * scale : -w / 2,
      y: region.unitHeight ? (region.y - region.anchorY) * scale : -h,
      contacts: (region.contacts || []).map(([x, y]) => [x * scale * (flip ? -1 : 1), y * scale])
    };
  };
  C.combatFrame = function (player) {
    if (!player.attack || !player.attackTotal) return 0;
    const p = 1 - player.attack / player.attackTotal;
    const impact = C.MELEE_ATTACKS?.[player.meleeKind]?.impact ?? 0.4;
    return p < impact * 0.85 ? 1 : p < impact + 0.17 ? 2 : p < 0.93 ? 3 : 0;
  };
})();
