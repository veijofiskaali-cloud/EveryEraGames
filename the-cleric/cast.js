'use strict';
// The supporting cast (v0.24 polish round): one painted figure for every named person
// who is not one of the villagers of village-idle-v16 and villagers-v04. Written by
// tools/make-cast.py --layout together with assets/cast-v24.png; do not edit by hand.
(() => {
  const C = Cleric;
  const people = [
    {id: 'corven', x: 44, y: 37, w: 116, h: 319, foot: 113.0, face: 110.5},
    {id: 'st_traveller', x: 249, y: 35, w: 114, h: 321, foot: 311.5, face: 304.5},
    {id: 'st_knight', x: 437, y: 27, w: 146, h: 329, foot: 520.0, face: 516.0},
    {id: 'st_household', x: 632, y: 46, w: 163, h: 310, foot: 721.5, face: 717.5},
    {id: 'st_healer', x: 847, y: 36, w: 142, h: 320, foot: 927.5, face: 929.0},
    {id: 'st_predecessor', x: 1032, y: 33, w: 179, h: 323, foot: 1120.5, face: 1117.5},
    {id: 'ab_family', x: 1256, y: 46, w: 140, h: 310, foot: 1333.0, face: 1326.0},
    {id: 'ab_pilgrim', x: 12, y: 393, w: 180, h: 327, foot: 109.0, face: 114.0},
    {id: 'ab_miner', x: 242, y: 396, w: 127, h: 324, foot: 311.0, face: 301.5},
    {id: 'ab_merchant', x: 442, y: 400, w: 135, h: 320, foot: 517.0, face: 505.5},
    {id: 'ab_abbess', x: 654, y: 395, w: 120, h: 325, foot: 727.5, face: 715.5},
    {id: 'ub_gatekeeper', x: 845, y: 399, w: 146, h: 321, foot: 928.0, face: 921.0},
    {id: 'ub_survivor', x: 1066, y: 408, w: 112, h: 312, foot: 1133.0, face: 1130.5},
    {id: 'ub_keeper', x: 1264, y: 402, w: 123, h: 318, foot: 1335.5, face: 1338.0},
    {id: 'ub_captain', x: 34, y: 764, w: 135, h: 320, foot: 109.0, face: 99.5},
    {id: 'ub_city_witness', x: 248, y: 768, w: 116, h: 316, foot: 317.0, face: 316.0},
    {id: 'ub_marsh_guide', x: 437, y: 764, w: 145, h: 320, foot: 510.0, face: 503.5},
    {id: 'ub_sailor', x: 646, y: 765, w: 135, h: 319, foot: 721.0, face: 714.0},
    {id: 'ub_magistrate', x: 828, y: 757, w: 179, h: 327, foot: 916.5, face: 912.0},
    {id: 'ub_farmer', x: 1052, y: 767, w: 140, h: 317, foot: 1129.0, face: 1115.5},
    {id: 'ub_woodward', x: 1236, y: 757, w: 180, h: 327, foot: 1333.0, face: 1337.5},
    {id: 'ub_archivist', x: 42, y: 1117, w: 120, h: 331, foot: 115.5, face: 112.0},
    {id: 'ub_fisher', x: 238, y: 1132, w: 135, h: 316, foot: 313.0, face: 308.0},
    {id: 'ub_patroller', x: 437, y: 1121, w: 146, h: 327, foot: 520.0, face: 520.0},
    {id: 'ub_returnee', x: 640, y: 1138, w: 147, h: 310, foot: 722.0, face: 719.5},
    {id: 'hm_reeve', x: 858, y: 1124, w: 120, h: 324, foot: 931.5, face: 922.0},
    {id: 'hm_cadoc', x: 1032, y: 1130, w: 179, h: 318, foot: 1120.5, face: 1114.0},
    {id: 'hm_sutler', x: 1244, y: 1135, w: 163, h: 313, foot: 1333.5, face: 1329.0},
    {id: 'hm_serjeant', x: 29, y: 1482, w: 146, h: 330, foot: 112.0, face: 108.0},
    {id: 'hm_wren', x: 233, y: 1489, w: 145, h: 323, foot: 306.0, face: 303.0},
    {id: 'hm_edda', x: 420, y: 1482, w: 180, h: 330, foot: 517.0, face: 521.0}
  ];
  /** Which frame of the cast sheet shows each person. Corven is one man under three ids. */
  C.CAST_FRAMES = Object.fromEntries(people.map((p, i) => [p.id, i]));
  C.CAST_FRAMES.st_prior = C.CAST_FRAMES.st_ward_corven = C.CAST_FRAMES.corven;
  if (!C.ART_LAYOUTS) return; // the Node suites load the game without its sheets
  C.ART_LAYOUTS.cast = {
    file: 'cast-v24.png',
    cols: 7,
    rows: 5,
    width: 1428,
    height: 1820,
    measured: people.map(({ x, y, w, h, foot, face }) => ({
      x,
      y,
      w,
      h,
      anchorX: foot,
      anchorY: y + h,
      unitHeight: 320,
      faceX: face,
      contacts: [[0, 0]]
    }))
  };
})();
