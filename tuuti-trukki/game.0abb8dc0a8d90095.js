"use strict";
(() => {
  // <define:ASSETS>
  var define_ASSETS_default = { bg_w4_0: "bg_w4_0.246a519a3315b642.jpg", bg_w4_1: "bg_w4_1.dc6b3b48f49d7ec7.jpg", bg_w4_2: "bg_w4_2.3397cc6a1245eef9.jpg", bg_evening: "bg_evening.9f412c81b42dfa8e.jpg", bg_w5_0: "bg_w5_0.30f38f363dc001a3.jpg", bg_w5_1: "bg_w5_1.f45c7529b0eceb50.jpg", bg_w5_2: "bg_w5_2.9a705aa44f62bc94.jpg", fg_w4: "fg_w4.e99668168e329a78.png", fg_w5: "fg_w5.26df89e4c3b4555d.png", scene_party: "scene_party.2d0686b0d8a45e39.jpg", char_jamila: "char_jamila.d9995db82db48b9f.png", char_lempi: "char_lempi.6086e8778d334c82.png", rekku: "rekku.f061c50fa6d251de.png", shelf_b: "shelf_b.3834117bb1ded339.png", stickers_b: "stickers_b.15c5de3ac86e2b33.png", bg_w2_0: "bg_w2_0.8adaeed9a5827868.jpg", bg_w2_1: "bg_w2_1.797adb17dfdf0cb3.jpg", bg_w2_2: "bg_w2_2.f0788a832ae9c7f4.jpg", bg_w3_0: "bg_w3_0.e634a2c112bd0549.jpg", bg_w3_1: "bg_w3_1.4c1a5a92aa2e2885.jpg", bg_w3_2: "bg_w3_2.5492674f2c397d46.jpg", fg_w2: "fg_w2.98d228679bae3df6.png", fg_w3: "fg_w3.3c6b9482b7217d7a.png", scene_garage: "scene_garage.c6ba419614ac0be5.jpg", truck_ladybug: "truck_ladybug.1298dc396d6103a1.png", truck_sea: "truck_sea.245a110dd4495925.png", truck_forest: "truck_forest.7c654a14353cee9a.png", truck_rainbow: "truck_rainbow.bce131e7db89c1a2.png", truck_space: "truck_space.53dfd830d85b5172.png", cargo_b: "cargo_b.e5a07177daa2b264.png", char_oiva: "char_oiva.1bf80407d10bd088.png", char_siiri: "char_siiri.c450265f06acdd73.png", char_pomppu: "char_pomppu.83c07b36a5635ca7.png", char_unto: "char_unto.fdf1176d39eac67b.png", char_pirkko: "char_pirkko.f99ea5c8d54bcf5b.png", bg_w1_0: "bg_w1_0.ecf06a78c07d0639.jpg", bg_w1_1: "bg_w1_1.72f6d0b11078d200.jpg", bg_w1_2: "bg_w1_2.ee235ad53f5f61a0.jpg", fg_w1: "fg_w1.9b3567c3d2519c27.png", scene_title: "scene_title.c00903369a550eb6.jpg", scene_map: "scene_map.2a95519412356d0d.jpg", scene_album: "scene_album.5025173436987a84.jpg", scene_rotate: "scene_rotate.30f69b89b354a0b3.jpg", truck_sun: "truck_sun.6827880aa8b4055d.png", truck_parts: "truck_parts.a19d358fc5fea81c.png", shelf_a: "shelf_a.c7b848826118449c.png", cargo_a: "cargo_a.ed56c20cefc01fc5.png", char_kerttu: "char_kerttu.ff81dd7d147381e2.png", char_otso: "char_otso.b1b5fb33e253116e.png", char_hilma: "char_hilma.05d0bc914cbf164e.png", char_aatos: "char_aatos.b03f36b70c8237ab.png", ui_a: "ui_a.3b856cc333e412e6.png", ui_b: "ui_b.0358f22ae2a7b9c5.png", stickers_a: "stickers_a.3670036a5e058f3e.png", fx: "fx.9f6d2e4406c2d02d.png", door: "door.b1d25866e840c4ef.png", icon_180: "icon_180.1b29690714e6556d.png", icon_192: "icon_192.a18cb8c19ccd3c3e.png", icon_512: "icon_512.5e919d3ae59b59f0.png", v_hello: "v_hello.d4f1a9d2d00676fd.mp3", v_drive: "v_drive.a15c196e1da333ac.mp3", v_lift: "v_lift.cdb27c2b134f21b1.mp3", v_carry: "v_carry.90988e51da2f7ead.mp3", v_same: "v_same.b8d01d334bb7eb1c.mp3", v_lower: "v_lower.ca89ecdd22096adf.mp3", v_left: "v_left.b27b8b85bbf0d4eb.mp3", v_magic: "v_magic.b3fca494110d34f0.mp3", v_try: "v_try.b72cfc2978251a2a.mp3", v_apple: "v_apple.211a48896b9f9026.mp3", v_star: "v_star.0128adde136c1c92.mp3", v_bear: "v_bear.d06813bb96540baa.mp3", v_bricks: "v_bricks.3aa769b2a648930c.mp3", v_yay1: "v_yay1.e276b3419ff9f051.mp3", v_yay2: "v_yay2.bffcab1d903c9bd9.mp3", v_yay3: "v_yay3.5a07eadc2ce36b69.mp3", v_yay4: "v_yay4.1a19a4c419304efe.mp3", v_yay5: "v_yay5.4655a84176382794.mp3", v_one_more: "v_one_more.e27b2c31a9687362.mp3", v_done: "v_done.5bc1f1fe65619d9b.mp3", v_sticker: "v_sticker.0382218403b71350.mp3", v_stick_it: "v_stick_it.f1055a190062777c.mp3", v_hilma: "v_hilma.51894654c3b77ba8.mp3", v_break: "v_break.6bed037ccc704938.mp3", v_up1: "v_up1.523b69474eec2db2.mp3", v_up2: "v_up2.f02d4a80f3202034.mp3", v_down: "v_down.fb1fb60500e017e6.mp3", v_banana: "v_banana.f0b765abfa50b305.mp3", v_blueberry: "v_blueberry.4a52b0d558bf42d7.mp3", v_ball: "v_ball.f467406222fc707c.mp3", v_gift: "v_gift.5cb7c25e6046a714.mp3", v_unlock_paint: "v_unlock_paint.5bb2487616b5675a.mp3", v_unlock_horn: "v_unlock_horn.8a0d78f89fc5613b.mp3", v_garage: "v_garage.50aaf717580a6a76.mp3", v_free: "v_free.bcfca80533cb2cfd.mp3", v_oiva: "v_oiva.3b3a93468b79a81d.mp3", v_siiri: "v_siiri.0efb8ba8d34a0a51.mp3", v_bouncy: "v_bouncy.e903d75f38808b48.mp3", v_wait: "v_wait.1304566d63d973c2.mp3", v_shh: "v_shh.cfc91e1f3001b280.mp3", v_yawn: "v_yawn.e0bce2235f3c9deb.mp3", v_gifts: "v_gifts.2dccbdc47c60627c.mp3", v_rekku: "v_rekku.42215d2a0f0cdeac.mp3", v_load: "v_load.5dae978e0ae20a26.mp3", v_unload: "v_unload.6c2f0a2de2d6275a.mp3", v_bye: "v_bye.9fa0a29d3078063f.mp3", v_cake: "v_cake.44c650f8402a551b.mp3", v_lights: "v_lights.5916d4fb7e6477a7.mp3", v_party: "v_party.d3c7dfcd5f02b4f8.mp3", v_crown: "v_crown.7c4ee1d0297abb35.mp3", m_home: "m_home.a77b2c859b286d14.mp3", m_w1: "m_w1.54386e7e6a5e1652.mp3", m_w2: "m_w2.f9a5580de68f7923.mp3", m_w3: "m_w3.62645fbc084e2fc2.mp3", m_w4: "m_w4.b8188943f36d01bd.mp3", m_w5: "m_w5.1c9fa21b65c4933e.mp3", s_engine_loop: "s_engine_loop.790b5c6eff7dd148.mp3", s_stop: "s_stop.9b59fb6880127b7b.mp3", s_turn: "s_turn.523201aeca12d7ea.mp3", s_fork_up: "s_fork_up.ca5aca83fc6b2d50.mp3", s_fork_down: "s_fork_down.a128c62d590e7293.mp3", s_boing_soft: "s_boing_soft.57d4abf111a19111.mp3", s_pillow: "s_pillow.66a81406fe1c11ed.mp3", s_magnet: "s_magnet.9cbdbcb39b09d9c0.mp3", s_pick: "s_pick.5ee6dfd5c7b85fc9.mp3", s_place: "s_place.748f8dd20d907e5e.mp3", s_home_chime: "s_home_chime.830a439bc09c4bad.mp3", s_floor: "s_floor.f94569bfdf608cf2.mp3", s_try_other: "s_try_other.802fa12d7de19df2.mp3", s_apple: "s_apple.586150638522c3b6.mp3", s_star: "s_star.a29b584b22000952.mp3", s_bear: "s_bear.0624005dc1dcb4f6.mp3", s_bricks: "s_bricks.e9a7683bd95d07b1.mp3", s_tap: "s_tap.9d69de4d29b38fed.mp3", s_hint: "s_hint.ce661bcafab7e7ee.mp3", s_door: "s_door.1c22ce590ed084ed.mp3", s_sticker_slap: "s_sticker_slap.fad5b3a009708fba.mp3", s_star_gain: "s_star_gain.7f20cbf11fb5f8ce.mp3", s_fanfare: "s_fanfare.4e6444dc52427b62.mp3", s_magic: "s_magic.6996f68a1fc7d3cd.mp3", s_skates: "s_skates.e19de8c7a0fb377a.mp3", s_banana: "s_banana.ace73fe450391d93.mp3", s_blueberry: "s_blueberry.4d223a598ef567cc.mp3", s_ball: "s_ball.2b69234dd04a7035.mp3", s_gift: "s_gift.d8a79093cabdb8bb.mp3", s_hoot: "s_hoot.54cdb6b51da149cd.mp3", s_snore: "s_snore.7c8d0d074d19ccc1.mp3", s_yawn: "s_yawn.82525754a5f7085d.mp3", s_frog_land: "s_frog_land.2486b2588ca52111.mp3", s_paint: "s_paint.3b0a05c60feb9d61.mp3", s_rekku_horn: "s_rekku_horn.c21c2426f2df3622.mp3", s_rekku_drive: "s_rekku_drive.920c64f21994d730.mp3", s_ramp: "s_ramp.73319fd222831b10.mp3", s_lantern: "s_lantern.996f8adab66ca940.mp3", s_cake: "s_cake.64934f8e2aea8064.mp3", s_party: "s_party.4cd640bebe1809b4.mp3", h_tuut: "h_tuut.e213eedba6f3ac5d.mp3", h_duck: "h_duck.5e330d2b0ad8b2fe.mp3", h_train: "h_train.faa615d0db66d3d7.mp3", h_elephant: "h_elephant.4b1e555dd3eb1e14.mp3", h_chime: "h_chime.ad4081fcfbf2a9fc.mp3", h_cat: "h_cat.e081de58e534d401.mp3" };

  // src/core/performance.js
  function frameSampler(view) {
    let count = 0, time = 0;
    return (delta) => {
      if (delta <= 0 || delta > 250) {
        time = count = 0;
        return;
      }
      time += delta, count++, time >= 3e3 && (!view.low && time / count > 24 && (view.low = !0, view.resize()), time = count = 0);
    };
  }

  // src/data/levels.js
  var feel = {
    speed: 260,
    accelerate: 0.35,
    brake: 0.25,
    turn: 0.28,
    lift: 0.6,
    edge: 150,
    reach: 130,
    heights: [560, 420, 280],
    pickup: 70,
    delivery: 80,
    expanded: 110,
    snap: 0.2,
    pause: 0.6,
    clearance: 130,
    help: [6, 12, 20, 35]
  }, levels = [
    {
      id: 1,
      world: 1,
      width: 1365,
      start: 200,
      dir: 1,
      helpers: ["hilma", "otso"],
      intro: "v_hilma",
      sticker: "Nauravaomena",
      items: [{ symbol: "apple", x: 520, z: 0, size: 1 }],
      slots: [{ symbol: "apple", x: 1040, z: 0, type: "shelf" }],
      bonus: [{ x: 780, z: 0 }]
    },
    {
      id: 2,
      world: 1,
      width: 1365,
      start: 200,
      dir: 1,
      helpers: ["hilma", "otso"],
      intro: "v_same",
      sticker: "Tuikkut\xE4hti",
      items: [{ symbol: "apple", x: 440, z: 0, size: 1 }, { symbol: "star", x: 640, z: 0, size: 1 }],
      slots: [{ symbol: "apple", x: 1160, z: 0, type: "shelf" }, { symbol: "star", x: 960, z: 0, type: "shelf" }],
      bonus: [{ x: 820, z: 0 }, { x: 1e3, z: 0 }]
    },
    {
      id: 3,
      world: 1,
      width: 1365,
      start: 680,
      dir: 1,
      helpers: ["hilma", "otso"],
      intro: "v_left",
      sticker: "Vilkuttava nalle",
      items: [{ symbol: "bricks", x: 900, z: 0, size: 1 }, { symbol: "bear", x: 1100, z: 0, size: 1 }],
      slots: [{ symbol: "bricks", x: 440, z: 0, type: "shelf" }, { symbol: "bear", x: 240, z: 0, type: "shelf" }],
      bonus: [{ x: 680, z: 0 }]
    },
    {
      id: 4,
      world: 1,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["hilma", "otso"],
      intro: "v_drive",
      sticker: "Tiilitorni",
      items: [{ symbol: "apple", x: 420, z: 0, size: 1 }, { symbol: "bear", x: 620, z: 0, size: 1 }, { symbol: "bricks", x: 820, z: 0, size: 1 }],
      slots: [{ symbol: "apple", x: 1700, z: 0, type: "shelf" }, { symbol: "bear", x: 1300, z: 0, type: "shelf" }, { symbol: "bricks", x: 1500, z: 0, type: "shelf" }],
      bonus: [{ x: 1050, z: 0 }, { x: 1250, z: 0 }]
    },
    {
      id: 5,
      world: 2,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["oiva"],
      intro: "v_oiva",
      sticker: "Oiva ja lamppu",
      items: [{ symbol: "star", x: 420, z: 0, size: 1 }, { symbol: "apple", x: 620, z: 0, size: 1 }, { symbol: "bear", x: 820, z: 0, size: 1 }],
      slots: [{ symbol: "apple", x: 1300, z: 0, type: "shelf" }, { symbol: "bear", x: 1500, z: 0, type: "shelf" }, { symbol: "star", x: 1700, z: 1, type: "shelf" }],
      bonus: [{ x: 1050, z: 0 }, { x: 1700, z: 0 }]
    },
    {
      id: 6,
      world: 2,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["oiva"],
      intro: "v_same",
      sticker: "Tikkaat",
      items: [{ symbol: "apple", x: 420, z: 0, size: 1 }, { symbol: "bricks", x: 420, z: 1, size: 1 }, { symbol: "star", x: 700, z: 0, size: 1 }],
      slots: [{ symbol: "apple", x: 1300, z: 0, type: "shelf" }, { symbol: "bricks", x: 1500, z: 1, type: "shelf" }, { symbol: "star", x: 1700, z: 2, type: "shelf" }],
      bonus: [{ x: 1e3, z: 1 }, { x: 1500, z: 0 }]
    },
    {
      id: 7,
      world: 2,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["oiva"],
      intro: "v_drive",
      sticker: "Pilvinalle",
      items: [{ symbol: "bear", x: 400, z: 0, size: 1 }, { symbol: "apple", x: 640, z: 0, size: 1 }, { symbol: "star", x: 640, z: 1, size: 1 }, { symbol: "bricks", x: 880, z: 0, size: 1 }],
      slots: [{ symbol: "bricks", x: 1120, z: 0, type: "shelf" }, { symbol: "apple", x: 1320, z: 1, type: "shelf" }, { symbol: "star", x: 1520, z: 0, type: "shelf" }, { symbol: "bear", x: 1720, z: 2, type: "shelf" }],
      bonus: [{ x: 1e3, z: 2 }, { x: 1520, z: 1 }]
    },
    {
      id: 8,
      world: 2,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["oiva"],
      intro: "v_up1",
      sticker: "Raitakaulaliina",
      items: [{ symbol: "apple", x: 380, z: 0, size: 1 }, { symbol: "star", x: 380, z: 1, size: 1 }, { symbol: "bear", x: 640, z: 0, size: 1 }, { symbol: "bricks", x: 640, z: 1, size: 1 }],
      slots: [{ symbol: "bear", x: 1120, z: 0, type: "shelf" }, { symbol: "apple", x: 1320, z: 1, type: "shelf" }, { symbol: "bricks", x: 1520, z: 2, type: "shelf" }, { symbol: "star", x: 1720, z: 2, type: "shelf" }],
      bonus: [{ x: 860, z: 1 }, { x: 1520, z: 0 }]
    },
    {
      id: 9,
      world: 3,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["siiri"],
      intro: "v_siiri",
      sticker: "Siirin omena",
      items: [{ symbol: "banana", x: 380, z: 0, size: 1, motion: "fruit" }, { symbol: "blueberry", x: 580, z: 0, size: 1, motion: "fruit" }, { symbol: "apple", x: 800, z: 0, size: 1 }, { symbol: "star", x: 800, z: 1, size: 1 }],
      slots: [{ symbol: "blueberry", x: 1120, z: 0, type: "shelf" }, { symbol: "banana", x: 1320, z: 1, type: "shelf" }, { symbol: "star", x: 1520, z: 2, type: "shelf" }, { symbol: "apple", x: 1720, z: 2, type: "shelf" }],
      bonus: [{ x: 960, z: 1 }, { x: 1520, z: 0 }]
    },
    {
      id: 10,
      world: 3,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["pomppu"],
      intro: "v_bouncy",
      sticker: "Pompun sukat",
      items: [{ symbol: "ball", x: 420, z: 0, size: 1, motion: "bounce", stops: [420, 560, 700, 560] }, { symbol: "apple", x: 940, z: 0, size: 1 }, { symbol: "bear", x: 940, z: 1, size: 1 }, { symbol: "star", x: 1160, z: 0, size: 1 }],
      slots: [{ symbol: "apple", x: 1360, z: 0, type: "shelf" }, { symbol: "star", x: 1560, z: 2, type: "shelf" }, { symbol: "bear", x: 1760, z: 1, type: "shelf" }, { symbol: "ball", x: 1560, z: 1, type: "shelf" }],
      bonus: [{ x: 1260, z: 0 }, { x: 1760, z: 2 }]
    },
    {
      id: 11,
      world: 3,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["siiri"],
      intro: "v_shh",
      sticker: "Unton y\xF6myssy",
      items: [{ symbol: "bear", x: 460, z: 0, size: 1, motion: "unto" }, { symbol: "apple", x: 700, z: 0, size: 1 }, { symbol: "star", x: 700, z: 1, size: 1 }, { symbol: "bricks", x: 700, z: 2, size: 1 }],
      slots: [{ symbol: "apple", x: 1160, z: 0, type: "shelf" }, { symbol: "bricks", x: 1380, z: 1, type: "shelf" }, { symbol: "star", x: 1600, z: 2, type: "shelf" }, { symbol: "bear", x: 1820, z: 2, type: "shelf" }],
      bonus: [{ x: 940, z: 2 }, { x: 1380, z: 0 }]
    },
    {
      id: 12,
      world: 3,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["pomppu"],
      intro: "v_gifts",
      sticker: "Rusettilahja",
      stackOrder: !0,
      items: [{ symbol: "gift", x: 380, z: 0, size: 0 }, { symbol: "gift", x: 380, z: 1, size: 1 }, { symbol: "gift", x: 640, z: 0, size: 2 }, { symbol: "ball", x: 860, z: 0, size: 1 }],
      slots: [{ symbol: "gift", x: 1300, z: 0, type: "shelf" }, { symbol: "gift", x: 1300, z: 1, type: "shelf" }, { symbol: "gift", x: 1300, z: 2, type: "shelf" }, { symbol: "ball", x: 1560, z: 0, type: "shelf" }],
      bonus: [{ x: 1060, z: 1 }, { x: 1560, z: 2 }]
    },
    {
      id: 13,
      world: 4,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["jamila"],
      intro: "v_rekku",
      sticker: "Rekku",
      dock: "load",
      items: [{ symbol: "apple", x: 420, z: 0, size: 1 }, { symbol: "star", x: 640, z: 0, size: 1 }, { symbol: "bear", x: 640, z: 1, size: 1 }, { symbol: "bricks", x: 880, z: 0, size: 1 }],
      slots: [{ symbol: "apple", x: 1480, z: 0, type: "truck" }, { symbol: "star", x: 1680, z: 0, type: "truck" }, { symbol: "bear", x: 1480, z: 1, type: "truck" }, { symbol: "bricks", x: 1680, z: 1, type: "truck" }],
      bonus: [{ x: 1100, z: 1 }, { x: 1100, z: 2 }]
    },
    {
      id: 14,
      world: 4,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["jamila"],
      intro: "v_load",
      sticker: "Jamilan hattu",
      dock: "load",
      items: [{ symbol: "star", x: 400, z: 0, size: 1 }, { symbol: "bear", x: 400, z: 1, size: 1 }, { symbol: "apple", x: 640, z: 1, size: 1 }, { symbol: "gift", x: 640, z: 2, size: 1 }],
      slots: [{ symbol: "star", x: 1680, z: 0, type: "truck" }, { symbol: "bear", x: 1480, z: 0, type: "truck" }, { symbol: "apple", x: 1480, z: 1, type: "truck" }, { symbol: "gift", x: 1680, z: 1, type: "truck" }],
      bonus: [{ x: 1e3, z: 1 }, { x: 1200, z: 2 }]
    },
    {
      id: 15,
      world: 4,
      width: 2048,
      start: 1100,
      dir: 1,
      helpers: ["jamila"],
      intro: "v_unload",
      sticker: "Sateenkaari",
      dock: "unload",
      items: [{ symbol: "bricks", x: 1480, z: 0, size: 1, type: "truck" }, { symbol: "banana", x: 1480, z: 1, size: 1, type: "truck" }, { symbol: "apple", x: 1680, z: 0, size: 1, type: "truck" }, { symbol: "star", x: 1680, z: 1, size: 1, type: "truck" }],
      slots: [{ symbol: "bricks", x: 420, z: 0, type: "shelf" }, { symbol: "banana", x: 420, z: 1, type: "shelf" }, { symbol: "apple", x: 660, z: 2, type: "shelf" }, { symbol: "star", x: 660, z: 0, type: "shelf" }],
      bonus: [{ x: 900, z: 1 }, { x: 900, z: 2 }]
    },
    {
      id: 16,
      world: 4,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["jamila"],
      intro: "v_load",
      sticker: "H\xF6yrypilli",
      dock: "load",
      stackOrder: !0,
      items: [{ symbol: "apple", x: 320, z: 0, size: 1 }, { symbol: "ball", x: 540, z: 0, size: 1 }, { symbol: "gift", x: 540, z: 1, size: 1 }, { symbol: "bear", x: 540, z: 2, size: 1 }],
      slots: [{ symbol: "apple", x: 1480, z: 0, type: "truck" }, { symbol: "gift", x: 1480, z: 1, type: "truck" }, { symbol: "ball", x: 1680, z: 0, type: "truck" }, { symbol: "bear", x: 1680, z: 1, type: "truck" }],
      bonus: [{ x: 900, z: 2 }, { x: 1150, z: 1 }]
    },
    {
      id: 17,
      world: 5,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["lempi"],
      intro: "v_cake",
      sticker: "Kerroskakku",
      kitchen: !0,
      items: [{ symbol: "banana", x: 360, z: 0, size: 1 }, { symbol: "blueberry", x: 520, z: 0, size: 1 }, { symbol: "apple", x: 680, z: 0, size: 1 }],
      slots: [{ symbol: "banana", x: 1e3, z: 0, type: "table" }, { symbol: "blueberry", x: 1180, z: 0, type: "table" }, { symbol: "apple", x: 1360, z: 0, type: "table" }],
      bonus: [{ x: 850, z: 0 }, { x: 1560, z: 1 }]
    },
    {
      id: 18,
      world: 5,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["aatos"],
      intro: "v_shh",
      sticker: "Kuorsauskupla",
      stackOrder: !0,
      items: [{ symbol: "gift", x: 440, z: 0, size: 1, motion: "unto" }, { symbol: "ball", x: 720, z: 0, size: 1 }, { symbol: "star", x: 720, z: 1, size: 1 }, { symbol: "apple", x: 720, z: 2, size: 1 }],
      slots: [{ symbol: "gift", x: 1160, z: 0, type: "shelf" }, { symbol: "ball", x: 1420, z: 0, type: "shelf" }, { symbol: "star", x: 1420, z: 1, type: "shelf" }, { symbol: "apple", x: 1420, z: 2, type: "shelf" }],
      bonus: [{ x: 940, z: 1 }, { x: 1660, z: 0 }]
    },
    {
      id: 19,
      world: 5,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["aatos"],
      intro: "v_lights",
      sticker: "Y\xF6taivas",
      evening: !0,
      stackOrder: !0,
      items: [{ symbol: "star", x: 400, z: 0, size: 1 }, { symbol: "bear", x: 400, z: 1, size: 1 }, { symbol: "apple", x: 400, z: 2, size: 1 }, { symbol: "gift", x: 700, z: 0, size: 1 }],
      slots: [{ symbol: "star", x: 1160, z: 0, type: "shelf" }, { symbol: "bear", x: 1160, z: 1, type: "shelf" }, { symbol: "apple", x: 1160, z: 2, type: "shelf" }, { symbol: "gift", x: 1500, z: 2, type: "shelf" }],
      bonus: [{ x: 880, z: 1 }, { x: 1500, z: 0 }]
    },
    {
      id: 20,
      world: 5,
      width: 2048,
      start: 200,
      dir: 1,
      helpers: ["aatos", "jamila"],
      intro: "v_load",
      sticker: "Kaikki yst\xE4v\xE4t",
      dock: "load",
      stackOrder: !0,
      items: [{ symbol: "ball", x: 360, z: 0, size: 1 }, { symbol: "apple", x: 360, z: 1, size: 1 }, { symbol: "gift", x: 360, z: 2, size: 1 }, { symbol: "bear", x: 700, z: 0, size: 1 }],
      slots: [{ symbol: "apple", x: 1480, z: 0, type: "truck" }, { symbol: "bear", x: 1480, z: 1, type: "truck" }, { symbol: "ball", x: 1680, z: 0, type: "truck" }, { symbol: "gift", x: 1680, z: 1, type: "truck" }],
      bonus: [{ x: 960, z: 1 }, { x: 1180, z: 2 }]
    }
  ], freePlay = {
    id: 0,
    world: 3,
    width: 2048,
    start: 200,
    dir: 1,
    helpers: ["pomppu"],
    intro: "v_free",
    free: !0,
    items: [{ x: 380, z: 0 }, { x: 564, z: 0 }, { x: 748, z: 0 }, { x: 932, z: 0 }],
    slots: [{ x: 1350, z: 0 }, { x: 1350, z: 1 }, { x: 1550, z: 0 }, { x: 1550, z: 2 }, { x: 1750, z: 1 }, { x: 1750, z: 2 }]
  };

  // src/game/forks.js
  function action(z, up, loaded, match) {
    return up && !loaded && match ? "pick" : !up && loaded && match ? "place" : !up && loaded && !z ? "floor" : up ? z < 2 ? "raise" : "bounce" : z ? "lower" : "bounce";
  }
  function floorX(x, width, others) {
    let d = feel.clearance, lo = feel.edge - feel.reach, hi = width - lo, candidates = [x, lo, hi];
    for (let item of others) candidates.push(item.x - d, item.x + d);
    return candidates.filter((p) => p >= lo && p <= hi && others.every((item) => Math.abs(p - item.x) >= d - 1e-7)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
  }
  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  // src/game/dock.js
  function arrivalTick(g) {
    return g.skipAt == null ? g.ticks : g.ticks + 1.5 * (g.ticks - g.skipAt);
  }
  function dockOffset(g, reduced) {
    if (!g.data.dock) return 0;
    if (g.departure) {
      let t = g.departure.age;
      return reduced ? t >= 342 ? 690 : 0 : 690 * smooth(Math.min(1, Math.max(0, (t - 260) / 96)));
    }
    return reduced || g.arrived ? 0 : 690 * (1 - smooth(Math.min(1, arrivalTick(g) / 96)));
  }
  function onBed(g, item) {
    return g.data.dock === "load" ? item.home : item.type === "truck" && !item.collected;
  }
  function depart(g) {
    if (!g.data.dock || !g.done || g.load || !g.items.every((i) => i.home) || !g.slots.every((s) => s.full)) return;
    g.departure || (g.stop(), g.departure = { age: 0, from: g.x });
    let trip = g.departure;
    trip.age++;
    let u = Math.min(1, Math.max(0, (trip.age - 55) / 165));
    return g.x = trip.from + smooth(u) * (Math.min(1160, trip.from) - trip.from), trip.age;
  }

  // src/screens/guide.js
  function guideFrame(row, frame, x, target, left) {
    return row !== 1 ? row * 4 + frame : !target || target.x - left === x ? frame : (target.x - left < x ? 4 : 6) + Math.floor(frame / 2);
  }
  function guideX(a, home) {
    let g = a.game, left = a.camera, slide = g.help >= 2 ? 1 : a.prefs.reduced ? 0 : smooth(a.hostSlide || 0);
    if (!slide) return home;
    let obstacles = [[g.x, 190], [g.tip, 156]];
    for (let slot of g.slots) obstacles.push([slot.x, 176]);
    for (let item of g.items) item !== g.load && obstacles.push([item.x, 154]);
    g.data.id === 20 && obstacles.push([1270, 162]), g.data.kitchen && obstacles.push([1870, 170]);
    let end = a.view.w - 86, best = home, score = 1 / 0;
    function consider(x) {
      x = Math.max(86, Math.min(end, x));
      let penalty = Math.abs(home - x);
      for (let [centre, distance] of obstacles) {
        let overlap = distance - Math.abs(x + left - centre);
        overlap > 0 && (penalty += overlap * (centre === g.x || centre === g.tip ? 100 : 10));
      }
      penalty < score && (score = penalty, best = x);
    }
    if (consider(home), score === 0) return home;
    for (let [centre, distance] of obstacles)
      consider(centre - left - distance), consider(centre - left + distance);
    return home + (best - home) * slide;
  }

  // src/screens/delivery.js
  function finish(a, dt) {
    let g = a.game;
    if (g.ticks++, !g.data.dock) {
      dt >= 126 && a.open("sticker");
      return;
    }
    let age = depart(g), target = g.width - a.view.w - 76, u = Math.min(1, Math.max(0, (age - 55) / 130));
    a.camera = a.finalCamera + (target - a.finalCamera) * (a.prefs.reduced ? +(u === 1) : smooth(u)), age === 224 && a.sound.play("s_ramp"), age === 242 && (a.sound.play("s_rekku_horn"), a.sound.q.request("v_bye", 3)), age === 260 && a.sound.play("s_rekku_drive"), age >= 372 && a.open("sticker");
  }
  function celebration(a, pose) {
    let g = a.game, v = a.view, left = a.camera, still = a.prefs.reduced, count = g.items.filter((i) => i.home).length, age = g.departure ? g.departure.age : 0, closed = age >= 224 || !g.arrived && arrivalTick(g) < 78 && !still, offset = dockOffset(g, still), beat = still ? 0 : Math.sin(g.ticks / 12);
    if (g.data.dock) {
      let x2 = 1670 - left + offset, bob = still ? 0 : beat * (offset ? 4 : 1.5);
      if (v.draw("truck_parts", x2, 599, 575, 36, 0, 256, 256, 0, 0.4), v.draw("rekku", x2, 407 + bob, 590, 398, closed ? 1 : 0, 1024, 512), !closed && g.data.dock === "load")
        for (let slot of g.slots) {
          if (slot.full) continue;
          let cx = slot.x - left + offset, y2 = 560 - 140 * slot.z;
          slot === g.lock && v.draw("shelf_b", cx, y2 - 54, 160, 160, 6, 256, 256);
        }
    }
    if (g.data.kitchen && (v.draw("shelf_b", 1870 - left, 564, 174, 90, 13, 256, 256), count)) {
      let size = [0, 116, 146, 173][count];
      v.draw("shelf_b", 1870 - left, 543 - size / 2, size, size, 13 + count, 256, 256);
    }
    if (g.data.evening) {
      for (let i = 0; i < 3; i++) {
        let s = g.slots[i];
        for (let side of [-1, 1]) v.draw("shelf_b", s.x - left + side * 111, 180 + beat * 3, 80, 96, s.full ? 18 : 17, 256, 256);
      }
      v.draw("truck_parts", g.x - left + 215 * g.dir, 493, 310, 149, g.dir === 1 ? 33 : 34, 128, 128, 0, 0.72);
    }
    let helper = g.data.helpers[0], wave = Math.min(1, Math.max(0, (age - 55) / 130)), position2 = g.data.id === 20 ? 1080 - 70 * smooth(wave) : g.data.id === 18 ? 745 : g.data.id === 15 ? 1270 : 888, x = guideX(a, Math.min(v.w - (g.data.id === 20 ? 66 : 85), Math.max(86, position2 - left))), y = 440, row = age || pose === 2 ? 2 : g.help >= 2 ? 1 : !still && g.ticks % 240 > 189 ? 3 : pose, frame = still ? 0 : Math.floor(g.ticks / 5) % 4;
    return v.draw("truck_parts", x, y + 78, 124, 23, 0, 256, 256, 0, 0.32), helper === "lempi" && row === 3 && v.draw("truck_parts", x - 66, y + 44, 100, 62, 35, 128, 128, 0, 0.68), v.draw("char_" + helper, x, y + 3 * beat, 170, 170, guideFrame(row, frame, x, g.next, left), 256, 256), g.data.id === 20 && v.draw("char_jamila", 1270 + 37 * smooth(wave) - left, 435 + 3 * beat, 170, 170, 12 + frame, 256, 256), { offset, closed };
  }
  function position(g, i, left, reduced) {
    return !g.data.dock || !onBed(g, i) ? i.x - left : g.departure && g.departure.age >= 224 || !g.arrived && arrivalTick(g) < 78 && !reduced ? null : i.x - left + dockOffset(g, reduced);
  }

  // src/screens/party.js
  function greet(a, index) {
    let b = a.buttons()[index + 1];
    a.sound.play(b.sound), a.friend = { x: b.x, y: b.y, start: a.frame };
  }
  function party(a) {
    let v = a.view, scale = Math.min(v.w / 2048, 768 / 1152);
    if (v.draw("scene_party", v.w / 2, 384, 2048 * scale, 1152 * scale), !a.friend) return;
    let f = a.friend, u = (a.frame - f.start) / 54;
    u < 1 && v.draw("fx", f.x, f.y - (a.prefs.reduced ? 0 : 38 * u), 132, 132, 7, 128, 128, 0, 1 - u);
  }

  // src/data/manifest.js
  var symbols = ["apple", "star", "bear", "bricks", "banana", "blueberry", "ball", "gift"], voices = [
    "hello",
    "drive",
    "lift",
    "carry",
    "same",
    "lower",
    "left",
    "magic",
    "try",
    "apple",
    "star",
    "bear",
    "bricks",
    "yay1",
    "yay2",
    "yay3",
    "yay4",
    "yay5",
    "one_more",
    "done",
    "sticker",
    "stick_it",
    "hilma",
    "break",
    "up1",
    "up2",
    "down",
    "banana",
    "blueberry",
    "ball",
    "gift",
    "unlock_paint",
    "unlock_horn",
    "garage",
    "free",
    "oiva",
    "siiri",
    "bouncy",
    "wait",
    "shh",
    "yawn",
    "gifts",
    "rekku",
    "load",
    "unload",
    "bye",
    "cake",
    "lights",
    "party",
    "crown"
  ].map((id) => "v_" + id), paints = ["sun", "ladybug", "sea", "forest", "rainbow", "space"], horns = ["tuut", "duck", "train", "elephant", "chime", "cat"], unlockAt = [0, 3, 7, 11, 15, 19, 0, 1, 5, 9, 13, 17], effects = [
    "engine_loop",
    "stop",
    "turn",
    "fork_up",
    "fork_down",
    "boing_soft",
    "pillow",
    "magnet",
    "pick",
    "place",
    "home_chime",
    "floor",
    "try_other",
    "apple",
    "star",
    "bear",
    "bricks",
    "tap",
    "hint",
    "door",
    "sticker_slap",
    "star_gain",
    "fanfare",
    "magic",
    "skates",
    "banana",
    "blueberry",
    "ball",
    "gift",
    "hoot",
    "snore",
    "yawn",
    "frog_land",
    "paint",
    "rekku_horn",
    "rekku_drive",
    "ramp",
    "lantern",
    "cake",
    "party"
  ].map((id) => "s_" + id).concat(horns.map((k) => "h_" + k)), music = ["m_home", "m_w1", "m_w2", "m_w3", "m_w4", "m_w5"], images = {
    bg_w4_0: [1024, 1152, 350],
    bg_w4_1: [1024, 1152, 350],
    bg_w4_2: [1024, 1152, 350],
    bg_evening: [2048, 768, 350],
    bg_w5_0: [1024, 1152, 350],
    bg_w5_1: [1024, 1152, 350],
    bg_w5_2: [1024, 1152, 350],
    fg_w4: [2048, 256, 200],
    fg_w5: [2048, 256, 200],
    scene_party: [2048, 1152, 700],
    char_jamila: [1024, 1024, 750],
    char_lempi: [1024, 1024, 750],
    rekku: [2048, 1024, 1200],
    shelf_b: [2048, 1024, 1e3],
    stickers_b: [1024, 1024, 800],
    bg_w2_0: [1024, 1152, 350],
    bg_w2_1: [1024, 1152, 350],
    bg_w2_2: [1024, 1152, 350],
    bg_w3_0: [1024, 1152, 350],
    bg_w3_1: [1024, 1152, 350],
    bg_w3_2: [1024, 1152, 350],
    fg_w2: [2048, 256, 200],
    fg_w3: [2048, 256, 200],
    scene_garage: [2048, 1152, 700],
    truck_ladybug: [1024, 1024, 700],
    truck_sea: [1024, 1024, 700],
    truck_forest: [1024, 1024, 700],
    truck_rainbow: [1024, 1024, 700],
    truck_space: [1024, 1024, 700],
    cargo_b: [1024, 1024, 700],
    char_oiva: [1024, 1024, 750],
    char_siiri: [1024, 1024, 750],
    char_pomppu: [1024, 1024, 750],
    char_unto: [1024, 1024, 750],
    char_pirkko: [1024, 1024, 750],
    bg_w1_0: [1024, 1152, 350],
    bg_w1_1: [1024, 1152, 350],
    bg_w1_2: [1024, 1152, 350],
    fg_w1: [2048, 256, 200],
    scene_title: [2048, 1152, 700],
    scene_map: [2048, 1152, 700],
    scene_album: [2048, 1152, 700],
    scene_rotate: [768, 1024, 150],
    truck_sun: [1024, 1024, 700],
    truck_parts: [1024, 1024, 700],
    shelf_a: [2048, 1024, 1e3],
    cargo_a: [1024, 1024, 700],
    char_kerttu: [1024, 1024, 750],
    char_otso: [1024, 1024, 750],
    char_hilma: [1024, 1024, 750],
    char_aatos: [1024, 1024, 750],
    ui_a: [1024, 1024, 600],
    ui_b: [1024, 1024, 600],
    stickers_a: [1024, 1024, 800],
    fx: [1024, 512, 200],
    door: [1024, 1024, 500],
    icon_180: [180, 180, 400],
    icon_192: [192, 192, 400],
    icon_512: [512, 512, 400]
  }, common = ["door", "scene_rotate"], scenes = {
    title: ["scene_title", "ui_a", "fx"],
    map: ["scene_map", "ui_a", "ui_b", "stickers_a", "stickers_b", "fx", "char_hilma"],
    play: [
      "bg_w1_0",
      "bg_w1_1",
      "bg_w1_2",
      "fg_w1",
      "truck_sun",
      "truck_parts",
      "char_otso",
      "char_kerttu",
      "char_hilma",
      "shelf_a",
      "cargo_a",
      "ui_a",
      "ui_b",
      "fx"
    ],
    garage: ["scene_garage", "ui_a", "ui_b", "fx", "char_pirkko", "truck_parts", "truck_sun", "char_kerttu"],
    sticker: ["scene_album", "ui_a", "ui_b", "char_aatos", "truck_parts", "stickers_a", "stickers_b", "fx"],
    album: ["scene_album", "ui_a", "ui_b", "stickers_a", "stickers_b", "fx"],
    party: ["scene_party", "ui_a", "fx"],
    parent: ["scene_map"]
  }, files = {};
  for (let key2 of Object.keys(images))
    files[key2] = "img/" + key2 + (/^(bg_|scene_)/.test(key2) ? ".jpg" : ".png");
  for (let id of voices) files[id] = "audio/voice/" + id + ".mp3";
  for (let id of music) files[id] = "audio/music/" + id + ".mp3";
  for (let id of effects) files[id] = "audio/sfx/" + id + ".mp3";

  // src/core/view.js
  var View = class {
    constructor(canvas) {
      this.canvas = canvas, this.ctx = canvas.getContext("2d");
      let ios = /(iPad|iPhone|iPod).*OS (\d+)_/.exec(navigator.userAgent || "");
      this.low = !!ios && Number(ios[2]) <= 12, this.cache = {}, this.resize();
    }
    resize() {
      let node = this.canvas, box2 = document.getElementById("viewport"), cssW = box2.clientWidth, cssH = box2.clientHeight, portrait = cssW < cssH;
      this.portrait !== portrait && (this.turnFrame = this.portrait === void 0 && !portrait ? 24 : 0, this.portrait = portrait), this.w = this.portrait ? 768 : Math.round(Math.max(1024, Math.min(1360, 768 * cssW / cssH))), this.h = this.portrait ? 1024 : 768, this.scale = Math.min(cssW / this.w, cssH / this.h), node.style.width = this.w * this.scale + "px", node.style.height = this.h * this.scale + "px";
      let ratio = this.low || this.portrait ? 1 : 1.5;
      node.width = Math.round(this.w * ratio), node.height = Math.round(this.h * ratio), this.ctx.setTransform(node.width / this.w, 0, 0, node.height / this.h, 0, 0), this.memory();
    }
    memory() {
      let keys = Object.keys(this.cache);
      if (this.bytes = keys.reduce((n, id) => n + images[id][0] * images[id][1] * 4, 12 * this.canvas.width * this.canvas.height), this.bytes > 112e6 && console.warn("VRAM", this.bytes), this.bytes >= 128e6) throw Error("VRAM");
    }
    async load(names, urls) {
      for (let id of Object.keys(this.cache))
        names.includes(id) || delete this.cache[id];
      return this.memory(), !(await Promise.all(names.map(async (id) => {
        if (!this.cache[id]) {
          for (let attempt = 0; attempt < 3; attempt++) {
            attempt && await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
            let image = await new Promise((resolve) => {
              let img = new Image(), timer = setTimeout(() => finish2(null), 8e3);
              function finish2(value) {
                clearTimeout(timer), img.onload = img.onerror = null, value || img.removeAttribute("src"), resolve(value);
              }
              img.onload = () => finish2(img), img.onerror = () => finish2(null), img.src = urls[id];
            });
            if (image) {
              this.cache[id] = image, this.memory();
              return;
            }
          }
          return id;
        }
      }))).some(Boolean);
    }
    begin() {
      this.draws = 0, this.ctx.clearRect(0, 0, this.w, this.h);
    }
    draw(id, x, y, w, h, frame = 0, cw, ch, angle = 0, alpha = 1) {
      let c = this.ctx, img = this.cache[id];
      if (!img) throw Error(id);
      cw = cw || img.width, ch = ch || img.height;
      let cols = Math.floor(img.width / cw);
      if (!(x + w / 2 < 0 || x - w / 2 > this.w) && (c.save(), c.translate(x, y), angle && c.rotate(angle), c.globalAlpha = alpha, c.drawImage(img, frame % cols * cw, Math.floor(frame / cols) * ch, cw, ch, -w / 2, -h / 2, w, h), c.restore(), ++this.draws > 80))
        throw Error("Draw budget");
    }
  };

  // src/data/party.js
  var guests = [
    ["rekku", "s_rekku_horn", 139, 212, 246, 170],
    ["jamila", "s_rekku_drive", 344, 211, 129, 166],
    ["otso", "s_bear", 497, 199, 148, 166],
    ["oiva", "s_hoot", 648, 217, 124, 122],
    ["lempi", "s_cake", 783, 210, 119, 164],
    ["pirkko", "s_paint", 941, 214, 164, 162],
    ["aatos", "s_sticker_slap", 109, 438, 158, 195],
    ["hilma", "s_skates", 255, 452, 113, 144],
    ["siiri", "s_apple", 396, 458, 136, 135],
    ["pomppu", "s_frog_land", 546, 462, 134, 133],
    ["unto", "h_cat", 709, 466, 155, 108],
    ["kerttu", "h_duck", 926, 372, 179, 128],
    ["tuuti", "h_tuut", 898, 487, 212, 92]
  ];

  // src/core/speech.js
  var Speech = class {
    constructor() {
      this.last = -1 / 0, this.end = 0, this.priority = 0, this.praise = 0, this.pending = null;
    }
    nextPraise() {
      return this.praise = this.praise % 5 + 1, "v_yay" + this.praise;
    }
    cancelFollowup(id) {
      this.pending && (this.pending.followup === id && (this.pending.followup = null), this.pending.id === id && (this.pending = null));
    }
    request(id, priority, child, followup) {
      (child || !this.pending || priority >= this.pending.priority) && (this.pending = { id, priority, child, followup });
    }
    take(now) {
      let p = this.pending;
      return !p || !p.child && now - this.last < 4 || this.end > now && p.priority <= this.priority && !p.child ? null : (this.pending = null, p.followup && this.request(p.followup, 1), p.fade = this.end > now ? 0.08 : 0, this.last = now + p.fade, this.end = this.last + 2.2, this.priority = p.priority, p);
    }
  };

  // src/core/audio.js
  var groups = [
    ["v_crown", "v_hello", "v_free", "v_garage", "v_unlock_paint", "v_unlock_horn"],
    ["v_hilma", "v_left"],
    ["v_oiva", "v_up1", "v_up2", "v_down"],
    ["v_free", "v_banana", "v_blueberry", "v_ball", "v_gift", "v_siiri", "v_bouncy", "v_wait", "v_shh", "v_yawn", "v_gifts", "v_down", "v_up1", "v_up2"],
    ["v_rekku", "v_load", "v_unload", "v_bye", "v_left", "v_banana", "v_ball", "v_gift", "v_up1", "v_up2", "v_down"],
    ["v_party", "v_load", "v_bye", "v_cake", "v_lights", "v_shh", "v_yawn", "v_banana", "v_blueberry", "v_gift", "v_ball", "v_up1", "v_up2", "v_down"]
  ];
  function linesFor(world) {
    return voices.filter((id) => !groups.some((group) => group.includes(id)) || groups[world].includes(id));
  }
  var specialist = [
    ["skates", "hoot", "frog_land", "snore", "paint", "rekku_horn", "rekku_drive", "ramp", "lantern", "cake", "party"],
    ["skates"],
    ["hoot"],
    ["frog_land", "snore", "yawn"],
    ["rekku_drive", "rekku_horn", "ramp"],
    ["rekku_drive", "rekku_horn", "ramp", "cake", "lantern", "party", "yawn", "snore"]
  ];
  function effectsFor(world, party2 = !1, horn = "chime") {
    return party2 ? ["s_tap", "s_door", "s_party"].concat(guests.map((g) => g[1])) : effects.filter((id) => {
      if (id.indexOf("h_") === 0) return world === 0 || id === "h_" + horn;
      let name = id.slice(2);
      return world === 0 && [
        "engine_loop",
        "stop",
        "turn",
        "fork_down",
        "boing_soft",
        "pillow",
        "magnet",
        "pick",
        "place",
        "home_chime",
        "floor",
        "try_other",
        "hint"
      ].includes(name) || world === 5 && ["bricks", "sticker_slap"].includes(name) || world > 0 && world !== 5 && name === "sticker_slap" || world < 3 && world > 0 && ["banana", "ball", "blueberry", "gift"].includes(name) ? !1 : !specialist.some((group) => group.includes(name)) || specialist[world].includes(name);
    });
  }
  var Sound = class {
    constructor(urls, prefs) {
      this.urls = urls, this.prefs = prefs, this.q = new Speech(), this.data = {}, this.loading = {}, this.request = 0, this.horns = [], this.lines = linesFor(0), this.effects = effectsFor(0), this.track = "m_home";
    }
    unlock() {
      let C = window.AudioContext || window.webkitAudioContext;
      if (C) {
        if (!this.ctx) {
          let ctx = this.ctx = new C();
          this.bus = {};
          for (let id of ["music", "voice", "sfx"])
            (this.bus[id] = ctx.createGain()).connect(ctx.destination);
          this.volume(), this.change(this.track, this.party);
        }
        this.ctx.state !== "running" && this.ctx.resume().catch(() => {
        });
      }
    }
    suspend() {
      this.ctx && this.ctx.suspend().catch(() => {
      });
    }
    volume() {
      if (!this.ctx) return;
      let now = this.ctx.currentTime;
      for (let id of Object.keys(this.bus)) {
        let value = this.prefs[id] * (id === "music" && now < this.q.end ? Math.pow(10, -0.4) : 1);
        this.bus[id].gain.setTargetAtTime(value, now, 0.025);
      }
    }
    load(id) {
      return this.loading[id] || (this.loading[id] = this.decode(id).then((buffer) => (delete this.loading[id], buffer))), this.loading[id];
    }
    async decode(id) {
      try {
        let response = await fetch(this.urls[id]);
        if (!response.ok) throw Error(id);
        let bytes = await response.arrayBuffer(), buf = await new Promise((resolve, reject) => this.ctx.decodeAudioData(bytes, resolve, reject));
        return (this.effects.includes(id) || this.lines.includes(id)) && (this.data[id] = buf), buf;
      } catch (e) {
        this.failed = id;
      }
    }
    async change(id, party2 = !1) {
      this.party = party2;
      let world = id === "m_home" ? 0 : Number(id.slice(-1));
      this.lines = linesFor(world), this.effects = effectsFor(world, party2, this.prefs.horn);
      for (let key2 of effects) this.effects.includes(key2) || delete this.data[key2];
      if (this.bus) for (let key2 of this.effects) this.data[key2] || this.load(key2);
      for (let key2 of voices) this.lines.includes(key2) || delete this.data[key2];
      if (this.bus) for (let key2 of this.lines) this.data[key2] || this.load(key2);
      if (!this.ctx) {
        this.track = id;
        return;
      }
      if (this.song && this.track === id) return;
      this.song && (this.song.stop(), this.song = null), delete this.data[this.track], this.track = id;
      let request = ++this.request, buffer = await this.load(id);
      request !== this.request || !buffer || (this.data[id] = buffer, this.song = this.play(id, !0));
    }
    play(id, loop2 = !1, delay = 0) {
      if (!this.data[id]) return;
      let ctx = this.ctx, bus = id[0] === "m" ? "music" : id[0] === "v" ? "voice" : "sfx", source = ctx.createBufferSource();
      source.buffer = this.data[id];
      let gain = ctx.createGain();
      gain.connect(this.bus[bus]), source.connect(gain), source.loop = loop2, loop2 && (source.loopEnd = id === "s_engine_loop" ? 1 : 48);
      let now = ctx.currentTime;
      if (id.indexOf("h_") === 0) {
        this.horns.length === 2 && this.horns.shift().stop(), this.horns.push(source);
        let balance = () => {
          for (let horn of this.horns) horn.level.gain.setTargetAtTime(1 / this.horns.length, ctx.currentTime, 4e-3);
        };
        source.level = gain, source.onended = () => {
          this.horns = this.horns.filter((h) => h !== source), balance();
        }, balance();
      }
      return bus === "voice" && (this.line && delay && (this.line.level.gain.linearRampToValueAtTime(0, now + delay), this.line.stop(now + delay)), source.level = gain, this.line = source), source.start(now + delay), source;
    }
    update(moving) {
      if (!this.ctx) return;
      moving && !this.motor && (this.motor = this.play("s_engine_loop", !0)), !moving && this.motor && (this.motor.stop(), this.motor = null);
      let now = this.ctx.currentTime;
      if (this.q.pending && this.data[this.q.pending.id]) {
        let line = this.q.take(now);
        line && (this.play(line.id, !1, line.fade), this.q.end = now + line.fade + this.data[line.id].duration, this.volume(), this.duck = !0);
      }
      this.duck && now >= this.q.end && (this.volume(), this.duck = !1);
    }
  };

  // src/game/rewards.js
  function award(data, id, sticker2) {
    let group = sticker2 ? data.stickers : data.stars;
    return group.includes(id) || sticker2 && !data.stars.includes(id) ? !1 : (group.push(id), !0);
  }
  function unlocked(data, id) {
    return id === 1 || data.all || data.stars.includes(id) || data.stars.includes(id - 1);
  }
  function unlocks(data) {
    let choices = paints.concat(horns), earned = choices.filter((_, i) => data.stars.length >= unlockAt[i]).sort((a, b) => unlockAt[choices.indexOf(a)] - unlockAt[choices.indexOf(b)] || choices.indexOf(a) - choices.indexOf(b));
    return data.stars.length === 20 ? earned.concat("crown") : earned;
  }

  // src/core/save.js
  var key = "tuuti-v1";
  function fresh() {
    return { version: 1, paint: "sun", horn: "tuut", stars: [], stickers: [], all: !1, reduced: !1, music: 0.7, voice: 1, sfx: 0.8 };
  }
  function read(getStorage) {
    let out = fresh();
    try {
      let data = JSON.parse(getStorage().getItem(key));
      if (!data || data.version !== 1) return out;
      for (let k of ["all", "reduced"]) typeof data[k] == "boolean" && (out[k] = data[k]);
      for (let k of ["music", "voice", "sfx"])
        Number.isFinite(data[k]) && (out[k] = Math.max(0, Math.min(1, data[k])));
      for (let k of ["stars", "stickers"])
        Array.isArray(data[k]) && (out[k] = data[k].filter((v, i, list) => Number.isInteger(v) && v > 0 && v <= 20 && list.indexOf(v) === i && (k === "stars" || out.stars.includes(v))));
      let open = unlocks(out);
      paints.includes(data.paint) && open.includes(data.paint) && (out.paint = data.paint), horns.includes(data.horn) && open.includes(data.horn) && (out.horn = data.horn);
    } catch (e) {
      return fresh();
    }
    return out;
  }
  function save(getStorage, data) {
    try {
      return getStorage().setItem(key, JSON.stringify(data)), !0;
    } catch (e) {
      return !1;
    }
  }

  // src/core/input.js
  function input(app2) {
    let v = app2.view, node = v.canvas, fingers = /* @__PURE__ */ new Map(), listen = (el3, name, fn) => el3.addEventListener(name, fn, { passive: !1 });
    function point(e) {
      let rect = node.getBoundingClientRect();
      return { x: (e.clientX - rect.left) / v.scale, y: (e.clientY - rect.top) / v.scale };
    }
    function cancel() {
      fingers.clear(), app2.cancel();
    }
    function supersede() {
      for (let [id, f] of fingers)
        f.group === "move" && (fingers.delete(id), app2.release(f, !0));
      app2.key && (app2.game.drive(0), app2.key = null);
    }
    function down(id, e) {
      if (app2.busy || !app2.scene || v.portrait || e.radiusX > 45 || e.radiusY > 45) return;
      let p = point(e), b = app2.buttons().find((b2) => Math.abs(p.x - b2.x) <= b2.w / 2 + 10 && Math.abs(p.y - b2.y) <= b2.h / 2 + 10), kind = b ? b.id : "field";
      if (!b && !app2.field(p)) {
        if (fingers.size || app2.scene === "parent") return;
        app2.sound.unlock(), app2.sound.play("s_tap"), app2.spark = { x: p.x, y: p.y, start: app2.frame }, app2.playing() && app2.skipIntro();
        return;
      }
      let group = ["left", "right", "field", "magic"].includes(kind) ? "move" : ["up", "down"].includes(kind) ? "fork" : kind;
      if (fingers.size && !app2.playing()) return;
      if (group === "move") supersede();
      else for (let f2 of fingers.values()) if (f2.group === group) return;
      let f = { group, kind, b, p, time: app2.frame };
      fingers.set(id, f), app2.sound.unlock(), app2.press(f);
    }
    function move(id, e) {
      let f = fingers.get(id);
      if (!f) return;
      let p = point(e), b = f.b;
      if (b && b.id !== "stick" && (Math.abs(p.x - b.x) > b.w / 2 + 40 || Math.abs(p.y - b.y) > b.h / 2 + 40)) {
        fingers.delete(id), app2.release(f, !0);
        return;
      }
      (!b || f.kind === "stick") && app2.drag(f, p);
    }
    function up(id) {
      let f = fingers.get(id);
      fingers.delete(id), f && app2.release(f, !1);
    }
    for (let name of ["touchstart", "touchmove", "touchend", "touchcancel"])
      listen(node, name, (e) => {
        if (e.cancelable && e.preventDefault(), name === "touchend" && app2.sound.unlock(), name === "touchcancel") return cancel();
        for (let i = 0; i < e.changedTouches.length; i++) {
          let touch = e.changedTouches[i];
          name === "touchstart" && down(touch.identifier, touch), name === "touchmove" && move(touch.identifier, touch), name === "touchend" && up(touch.identifier);
        }
      });
    listen(node, "mousedown", (e) => {
      e.preventDefault(), down(-1, e);
    }), listen(window, "mousemove", (e) => move(-1, e)), listen(window, "mouseup", () => up(-1));
    for (let name of ["contextmenu", "dblclick", "gesturestart", "gesturechange", "gestureend", "selectstart"])
      listen(node, name, (e) => {
        e.cancelable && e.preventDefault();
      });
    listen(window, "keydown", (e) => {
      !app2.playing() || e.repeat || ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key) && (e.preventDefault(), app2.sound.unlock(), app2.skipIntro(), e.key === "ArrowLeft" || e.key === "ArrowRight" ? (supersede(), app2.key = e.key, app2.game.drive(e.key === "ArrowLeft" ? -1 : 1)) : e.key === " " ? app2.horn() : app2.game.fork(e.key === "ArrowUp"));
    }), listen(window, "keyup", (e) => {
      app2.key === e.key && app2.game && (app2.game.drive(0), app2.key = null);
    }), listen(window, "blur", cancel), listen(window, "pagehide", cancel), listen(document, "visibilitychange", () => {
      cancel(), document.hidden && app2.sound.suspend();
    });
    for (let name of ["resize", "orientationchange"])
      listen(window, name, () => {
        cancel(), v.resize(), app2.redraw();
      });
    return () => fingers.clear();
  }

  // src/game/magnet.js
  function covered(g, item) {
    return item.z >= 2 ? !1 : g.items.some((o) => o !== item && o !== g.load && !o.home && Math.abs(o.x - item.x) < 2 && o.z > item.z);
  }
  function waiting(g, slot) {
    if (!g.data.stackOrder || !slot || !slot.z || slot.full) return !1;
    let below = g.slots.find((s) => s !== slot && s.x === slot.x && s.z === slot.z - 1);
    return !!below && !below.full;
  }
  function targets(g) {
    return g.load ? g.slots.filter((s) => !s.full && (g.data.free || s.symbol === g.load.symbol) && !waiting(g, s)) : pickups(g);
  }
  function pickups(g) {
    let list = g.items.filter((i) => !i.home && !covered(g, i));
    if (!g.data.stackOrder) return list;
    let ready = list.filter((i) => g.slots.some((s) => !s.full && s.symbol === i.symbol && !waiting(g, s)));
    if (ready.length) return ready;
    let blocking = list.filter((i) => g.items.some((o) => o !== i && !o.home && o !== g.load && Math.abs(o.x - i.x) < 2 && o.z < i.z));
    return blocking.length ? blocking : list;
  }
  function parkSpot(g) {
    let busy = g.items.filter((i) => i !== g.load && !i.home).map((i) => i.x).concat(g.slots.filter((s) => !s.z).map((s) => s.x));
    for (let x = g.width - 260; x >= 260; x -= 40)
      if (busy.every((b) => Math.abs(b - x) >= 150)) return { x, z: 0, park: !0 };
    return { x: g.width / 2, z: 0, park: !0 };
  }
  function nearby(g, dir, manual = !1) {
    let radius = g.help >= 3 ? feel.expanded : g.load ? feel.delivery : feel.pickup, best = null, nearest = 1 / 0;
    for (let t of targets(g)) {
      let gap = (t.x - g.tip) * dir;
      if (!manual && (gap < -1e-7 || t === g.ignore)) continue;
      let distance = Math.abs(gap), limit = manual && t === g.released ? feel.expanded : radius;
      t.z !== g.z || distance > limit || distance >= nearest || t.x - dir * feel.reach < feel.edge || t.x - dir * feel.reach > g.width - feel.edge || (nearest = distance, best = t);
    }
    return best;
  }
  function destination(g, t) {
    let delta = t.x - g.x, d = Math.abs(delta) < feel.reach ? -g.dir : Math.sign(delta), dir = ((x) => x >= feel.edge && x <= g.width - feel.edge)(t.x - d * feel.reach) ? d : -d;
    return { x: t.x - dir * feel.reach, dir, target: t };
  }
  function approachDirection(g, goal) {
    let away = g.ignore === goal.target && g.dir === goal.dir;
    return Math.sign(goal.x - g.x) || (away ? -goal.dir : goal.dir);
  }
  function hintButton(g) {
    return g.forkTarget && !g.forkTarget.park ? g.data.world === 1 ? "fork" : g.load ? "down" : "up" : g.next && g.next.park ? g.z > 0 ? "down" : Math.abs(g.tip - g.next.x) > 60 ? g.next.x > g.x ? "right" : "left" : "down" : g.data.world > 1 && g.next.z !== g.z ? g.next.z > g.z ? "up" : "down" : approachDirection(g, destination(g, g.next)) < 0 ? "left" : "right";
  }

  // src/game/special.js
  function randomPlay(data, random) {
    let pool = symbols.slice(), items = data.items.map((pos) => {
      let symbol = pool.splice(Math.floor(random() * pool.length), 1)[0];
      return Object.assign({ symbol, size: 1 }, pos);
    });
    return Object.assign({}, data, { items });
  }
  function wakeCat(g) {
    !g.cat || g.cat.home || (g.wake = g.ticks, g.events.push("yawn"));
  }
  function specials(g) {
    g.cat && g.ticks - g.wake > 144 && g.ticks % 300 === 1 && g.events.push("snore");
    let ball = g.ball;
    if (!ball || ball.home || ball === g.load || ball.resting) return;
    if (Math.abs(g.x - ball.x) < 260 || g.lock === ball || g.job && g.job.target === ball) {
      g.waiting || g.events.push("wait"), g.ballHeight = Math.max(0, (g.ballHeight || 0) - 4), g.waiting = !0;
      return;
    }
    g.waiting = !1;
    let leg = Math.floor(g.bounceTick / 90) % ball.stops.length, u = Math.max(0, (g.bounceTick % 90 + 1 - 48) / 42);
    if (g.bounceTick++, g.ballHeight = 52 * Math.sin(Math.PI * u), !u) return;
    let from = ball.stops[leg], to = ball.stops[(leg + 1) % ball.stops.length];
    ball.x = from + (to - from) * smooth(u), g.auto && g.auto.target === ball && (g.auto = destination(g, ball)), Math.abs(g.x - ball.x) < 260 && (g.waiting = !0, g.events.push("wait"));
  }

  // src/game/level.js
  var clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi)), approach = (x, to, step) => x + clamp(to - x, -step, step), copy = (o) => Object.assign({}, o), Level = class {
    constructor(data) {
      this.data = data, this.width = data.width, this.x = data.start, this.dir = data.dir, this.v = this.held = this.z = this.ticks = this.help = this.idle = this.pause = 0, this.items = data.items.map(copy), this.slots = data.slots.map(copy), this.load = this.lock = this.ignore = this.released = this.job = this.auto = null, this.done = !1, this.events = [], this.cat = this.items.find((i) => i.motion === "unto"), this.ball = this.items.find((i) => i.motion === "bounce"), this.wake = -300, this.bounceTick = 0, this.bonus = (data.bonus || []).map((b) => Object.assign({ got: !1 }, b)), this.bonusTick = -1e3, this.progress();
    }
    // Bonus stars: drive past one with the forks at its height to collect it.
    collectBonus() {
      for (let b of this.bonus)
        b.got || b.z !== this.z || Math.abs(this.x - b.x) < 62 && (b.got = !0, this.bonusTick = this.ticks, this.events.push("bonus"));
    }
    get tip() {
      let a = this.job;
      return this.x + feel.reach * this.dir * (a && a.kind === "turn" ? 1 - 2 * smooth(a.t) : 1);
    }
    get height() {
      let a = this.job, y = feel.heights[this.z];
      if (this.departure && this.departure.age >= 204) {
        let u = Math.min(1, (this.departure.age - 204) / 30);
        return y + (feel.heights[0] - y) * smooth(u);
      }
      let base = y - (this.load ? 14 : 0);
      return a ? a.kind === "raise" || a.kind === "lower" ? base + (a.kind === "raise" ? -140 : 140) * smooth(a.t) : a.kind === "pick" ? y - 14 * smooth(a.t) : a.kind === "place" || a.kind === "floor" ? base + 14 * smooth(a.t) : base : base;
    }
    get forkTarget() {
      return this.lock ? this.lock : this.released && nearby(this, this.dir, !0) === this.released ? this.released : null;
    }
    get next() {
      let target = this.forkTarget;
      if (target) return target;
      if (this.auto && this.auto.target && !this.auto.drop && targets(this).includes(this.auto.target)) return this.auto.target;
      let cost = (t) => Math.abs(t.x - this.tip) + Math.abs(t.z - this.z) * 140, list = targets(this).sort((a, b) => cost(a) - cost(b));
      return !list.length && this.load && !this.data.free ? ((!this.park || this.park.load !== this.load) && (this.park = { load: this.load, spot: parkSpot(this) }), this.park.spot) : list[0];
    }
    progress() {
      this.help = this.idle = 0, this.best = this.next ? Math.abs(this.tip - this.next.x) : 1 / 0;
    }
    assist() {
      if (this.data.free) return;
      if (!this.ball && this.previousX === this.x && !this.job && !this.auto && !this.v && !this.held) {
        this.waitForHelp();
        return;
      }
      let target = this.next;
      if ((target ? Math.abs(this.tip - target.x) : 1 / 0) < this.best - 0.01 && (!this.ball || this.x !== this.previousX)) return this.progress();
      this.waitForHelp();
    }
    waitForHelp() {
      this.idle++, this.idle === 60 * feel.help[this.help] && (this.help++, this.events.push("hint" + this.help));
    }
    stop() {
      this.held = this.v = this.pause = 0, this.auto = null, this.job && this.job.kind === "snap" && (this.job = null), this.job && (this.job.fork = null);
    }
    drive(dir) {
      this.auto = null, dir ? this.released = null : this.held && this.ignore && nearby(this, this.dir, !0) === this.ignore && (this.released = this.ignore), this.held = dir, dir && this.dir !== dir && (this.pause = 0);
    }
    go(x, target) {
      if (!this.done) {
        if (this.held = 0, this.pause = 0, this.released = null, target && target.park && this.load) {
          if (this.auto && this.auto.target === target) return;
          this.auto = destination(this, target), this.auto.drop = !0;
          return;
        }
        if (target && targets(this).includes(target)) {
          if (this.auto && this.auto.target === target) return;
          this.ignore = null;
          let snapping = this.job && this.job.kind === "snap" && this.job.target === target;
          this.lock === target || snapping ? (this.auto = null, this.v = 0) : this.auto = destination(this, target);
        } else
          x = clamp(x, feel.edge, this.width - feel.edge), this.auto = { x, dir: Math.sign(x - this.x) || this.dir };
      }
    }
    magic() {
      this.data.free || this.help < 4 || this.done || this.job || this.auto || (this.events.push("magic"), this.stop(), this.forkTarget ? this.fork(!this.load) : this.next && this.next.park ? this.z > 0 ? this.fork(!1) : Math.abs(this.tip - this.next.x) > 60 ? this.go(this.next.x, this.next) : this.fork(!1) : this.next.z !== this.z ? this.fork(this.next.z > this.z) : this.go(this.next.x, this.next));
    }
    start(kind, duration, target) {
      this.released = null, this.job = { kind, t: 0, age: 0, duration, from: this.x, target }, this.events.push(kind);
    }
    fork(up) {
      if (this.done) return;
      if (this.data.world === 1 && (up = !this.load), !this.job && !this.lock && up === !this.load) {
        let target = nearby(this, this.dir, !0);
        target && this.snap(target);
      }
      if (this.job && (this.job.kind === "snap" || this.job.kind === "turn") && (this.job.fork = { up }), this.job) return;
      let kind = action(this.z, up, !!this.load, !!this.lock);
      if (kind === "bounce") {
        this.events.push(kind);
        return;
      }
      if (!up && this.load && !this.lock) {
        let wrong = this.slots.find((s) => s.z === this.z && Math.abs(s.x - this.tip) <= 80 && (s.full || !this.data.free && s.symbol !== this.load.symbol || waiting(this, s)));
        wrong && (this.wrongSlot = wrong, this.events.push("wrong"));
      }
      if ((kind === "raise" || kind === "lower") && (this.lock = this.ignore = null, this.pause = 0), kind === "floor") {
        let blockers = this.items.filter((i) => i !== this.load && i.z === 0);
        for (let s of this.slots) !s.full && !s.z && !this.data.free && s.symbol !== this.load.symbol && blockers.push(s);
        let x = floorX(this.tip, this.width, blockers);
        if (x === void 0) {
          this.events.push("bounce");
          return;
        }
        if (Math.abs(x - this.tip) > 0.01) {
          this.stop(), this.auto = destination(this, { x, z: 0 }), this.auto.drop = !0;
          return;
        }
      }
      ["pick", "place", "floor"].includes(kind) && (this.auto = null, this.v = this.pause = 0), this.start(kind, feel.lift, this.lock);
    }
    snap(t) {
      this.v = 0, this.ignore = null, this.start("snap", feel.snap, t), this.auto = null;
    }
    animate(dt) {
      let a = this.job;
      if (a.age += dt, a.t = a.age + 1e-9 >= a.duration ? 1 : a.age / a.duration, a.kind === "snap" && (this.x = a.from + (a.target.x - this.dir * feel.reach - a.from) * smooth(a.t)), !(a.t < 1))
        switch (this.job = null, (a.kind === "raise" || a.kind === "lower") && this.data.world > 1 && this.next && (this.next.z - this.z) * (a.kind === "raise" ? 1 : -1) > 0 && this.progress(), a.kind) {
          case "turn":
            this.dir *= -1, this.ignore = null, a.fork && this.fork(a.fork.up);
            break;
          case "snap":
            this.lock = a.target, this.pause = feel.pause, this.events.push("magnet"), this.progress(), a.fork && this.fork(a.fork.up);
            break;
          case "raise":
            this.z++, this.data.world === 1 && this.start("lower", feel.lift);
            break;
          case "lower":
            this.z--;
            break;
          case "pick":
            this.load = a.target, this.load.type === "truck" && (this.load.collected = !0), this.load.slot && (this.load.slot.full = !1, this.load.slot = null), this.lock = null, this.events.push("loaded"), this.progress();
            break;
          case "place":
            a.target.full = !0, this.load.x = a.target.x, this.load.z = this.z, this.load.home = !this.data.free, this.data.free && (this.load.slot = a.target), this.load = this.lock = null, this.done = this.items.every((i) => i.home), this.events.push(this.data.free ? "parked" : this.done ? "done" : "home"), this.progress();
            break;
          case "floor":
            this.load.x = this.tip, this.load.z = 0, this.load === this.ball && (this.load.resting = !0), this.lock = this.load, this.load = null, this.data.stackOrder && !this.slots.some((s) => !s.full && s.symbol === this.lock.symbol && !waiting(this, s)) && (this.ignore = this.lock, this.lock = null), this.pause = feel.pause, this.events.push("dropped"), this.progress();
        }
    }
    tick() {
      if (this.done) return;
      let dt = 1 / 60;
      if (this.ticks++, this.collectBonus(), (this.ball || this.cat) && specials(this), this.assist(), this.previousX = this.x, this.job) {
        let moving = ["raise", "lower"].includes(this.job.kind);
        if (this.animate(dt), !moving) return;
      }
      let a = this.auto, dir = a ? approachDirection(this, a) : this.held;
      if (this.pause > 1e-8 && (!dir || dir === this.dir)) {
        this.pause -= dt;
        return;
      }
      if (dir && dir !== this.dir) {
        if (this.job) {
          this.v = 0;
          return;
        }
        this.lock = null, this.v = this.pause = 0, this.start("turn", feel.turn);
        return;
      }
      if (this.lock) {
        if (!dir) return;
        this.ignore = this.lock, this.lock = null;
      }
      this.ignore && Math.abs(this.tip - this.ignore.x) > feel.expanded && (this.ignore = null);
      let t = !this.job && nearby(this, this.dir);
      if (t && !(a && a.drop) && (!a || !a.target || t === a.target)) {
        this.snap(t);
        return;
      }
      if (a && a.x === this.x) {
        this.auto = null, this.v = 0, a.drop && this.fork(!1);
        return;
      }
      let old = this.v, velocity = a ? Math.sign(a.x - this.x) * feel.speed : dir * feel.speed;
      this.v = approach(this.v, velocity, feel.speed * dt / (dir ? feel.accelerate : feel.brake));
      let dx = this.v * dt, x = a ? approach(this.x, a.x, Math.abs(dx)) : this.x + dx;
      this.x = clamp(x, feel.edge, this.width - feel.edge), x !== this.x ? (this.v = 0, this.edge || (this.events.push("pillow"), wakeCat(this)), this.edge = !0) : dx && (this.edge = !1), old && !this.v && this.events.push("stop");
    }
  };

  // src/core/scene-assets.js
  function sceneAssets(name, data, paint) {
    let keys = scenes[name];
    if (name === "play" && data.world > 1) {
      let world = "w" + data.world;
      keys = keys.filter((k) => k !== "char_hilma" && k !== "char_otso").map((k) => k.replace("_w1", "_" + world)).concat(data.helpers.map((h) => "char_" + h)), data.world >= 4 && (keys[keys.indexOf("shelf_a")] = "shelf_b"), data.evening && keys.push("bg_evening"), data.dock && keys.push("rekku"), data.world >= 3 && keys.push("cargo_b"), data.items.some((i) => i.motion === "unto") && keys.push("char_unto");
    }
    return common.concat(keys.map((k) => k === "truck_sun" ? "truck_" + paint : k));
  }

  // src/screens/garage.js
  function choice(v, index, x, y, w, angle = 0) {
    v.draw("ui_b", x, y, w, w, 48 + index, 128, 128, angle);
  }
  function garage(a) {
    let v = a.view, x = v.w / 2 - 102, t = a.frame, bounce = a.prefs.reduced ? 0 : Math.sin(t / 15), elapsed = t - a.preview, pose = elapsed < 72 ? 2 : Math.floor(t / 150) % 2 ? 3 : 0, d = a.faceLeft ? 1 : 0, k = pose * 4 + (a.prefs.reduced ? 0 : Math.floor(t / 5) % 4);
    v.draw("truck_parts", v.w / 2 + 195, 462, 205, 36, 0, 256, 256, 0, 0.4), v.draw("char_pirkko", v.w / 2 + 195, 334, 268, 268, k, 256, 256, 0.038 * bounce), v.draw("truck_parts", x, 465, 333, 59, 0, 256, 256, 0, 0.46), v.draw("truck_parts", x + (d ? -111 : 111), 347, 52, 246, 1 + d, 256, 256), v.draw("truck_parts", x + (d ? -177 : 177), 456, d ? 330 : 185, d ? 55 : 31, 3 + d, 256, 256, d ? -0.16 : 0);
    let body = () => v.draw("truck_" + a.prefs.paint, x, 330, 319, 275, d + (elapsed < 72 ? 5 : t % 239 >= 229 ? 7 : 0), 340, 300);
    d || body(), v.draw("char_kerttu", x + (d ? 9 : -64), 308 + 9 * d, 132, 132, d ? 12 : 0, 256, 256), d && body(), a.prefs.stars.length === 20 && v.draw("truck_parts", x + (d ? 35 : -35), 202, 96, 78, 32, 128, 128);
    for (let off of d ? [-38, 86] : [-94, 0]) v.draw("truck_parts", x + off, 432, 77, 77, 5 + d, 256, 256);
    for (let b of a.buttons()) {
      if (b.id.indexOf("choice") !== 0) continue;
      let i = Number(b.id.slice(6)), paint = i < 6, active = paint ? a.prefs.paint === paints[i] : a.prefs.horn === horns[i - 6];
      active && v.draw("fx", b.x, b.y, 161, 161, 7, 128, 128, 0.1 * bounce);
      let hidden = unlockAt[i] > a.prefs.stars.length;
      choice(
        v,
        hidden ? 14 : paint ? i : i + 2,
        b.x,
        b.y,
        a.held.has(b.id) ? 110 : 126,
        elapsed < 42 && a.chosen === i ? 0.12 * bounce : 0
      ), active && choice(v, 15, b.x + 49, b.y + 38, 54);
    }
  }
  async function choose(a, i) {
    if (!(unlockAt[i] > a.prefs.stars.length)) {
      if (a.chosen = i, a.preview = a.frame, i >= 6)
        a.prefs.horn = horns[i - 6], a.sound.play("h_" + a.prefs.horn);
      else {
        if (a.sound.play("s_paint"), a.prefs.paint === paints[i]) return;
        a.busy = !0;
        let load = (paint) => a.view.load(sceneAssets("garage", null, paint), a.urls);
        if (await load(paints[i])) a.prefs.paint = paints[i];
        else if (!await load(a.prefs.paint))
          return a.scene = null, a.busy = !1, a.open("map");
        a.busy = !1, a.redraw();
      }
      a.store();
    }
  }

  // src/screens/parent.js
  function parent(a) {
    for (let id of ["music", "voice", "sfx", "reduced", "all"]) {
      let el3 = document.getElementById(id), attr = el3.type === "checkbox" ? "checked" : "value";
      el3[attr] = a.prefs[id], el3.oninput = () => {
        a.prefs[id] = attr === "value" ? Number(el3.value) : el3.checked, a.sound.volume(), a.store();
      };
    }
    document.getElementById("reset").onclick = () => {
      window.confirm("Poistetaanko kaikki t\xE4hdet ja tarrat?") && (Object.assign(a.prefs, { stars: [], stickers: [], all: !1, paint: "sun", horn: "tuut" }), a.store(), parent(a));
    }, document.getElementById("back").onclick = () => a.open("map");
  }

  // src/screens/warehouse.js
  function shelf(v) {
    return v.cache && v.cache.shelf_b ? "shelf_b" : "shelf_a";
  }
  function badge(v, symbol, x, y, size, angle = 0) {
    let i = symbols.indexOf(symbol);
    i < 4 ? v.draw("ui_b", x, y, size, size, i, 256, 256, angle) : v.draw(shelf(v), x, y, 2 * size, 2 * size, i + 3, 256, 256, angle);
  }
  function warehouse(a, pose, pulse) {
    let g = a.game, v = a.view, t = g.ticks, left = a.camera, still = a.prefs.reduced, helper = g.data.helpers[0];
    if (g.data.world >= 4) {
      let truck = celebration(a, pose);
      if (!truck.closed) for (let slot of g.slots) {
        if (slot.type !== "truck" || slot.full) continue;
        let lit = g.lock === slot, jiggle = !still && slot === g.wrongSlot && t - a.wrong < 45 ? 0.12 * Math.sin(t * 0.5) : 0;
        if (badge(
          v,
          slot.symbol,
          slot.x - left + truck.offset + (lit ? 64 : 0),
          feel.heights[slot.z] - (lit ? 108 : 59),
          (lit ? 48 : 85) * (slot === g.next ? pulse : 1),
          jiggle
        ), waiting(g, slot)) {
          let below = g.slots.find((s) => s.x === slot.x && s.z === slot.z - 1);
          if (below && below.symbol) {
            let bx = slot.x - left + truck.offset;
            badge(v, below.symbol, bx - 70, feel.heights[slot.z] - 30, 40), v.draw("ui_b", bx - 70, feel.heights[slot.z] - 74, 26, 26, 10, 256, 256);
          }
        }
      }
    } else {
      let hop = g.ball && a.ballTaken != null ? Math.min(1, (t - a.ballTaken) / 60) : 0, position2 = g.data.id === 12 ? 1060 : g.ball ? 904 - 220 * smooth(hop) : 752, x = g.data.free ? 1140 - left : guideX(a, Math.min(v.w - 93, Math.max(92, position2 - left))), jump = helper === "pomppu" && !still ? Math.max(0, Math.sin(t * Math.PI / 60), Math.sin(hop * Math.PI)) : 0, trick = t % 360 >= 315 && !still, row = jump > 0 || trick ? 3 : pose;
      g.help >= 2 && (row = 1);
      let frame = still ? 0 : Math.floor(t / 5) % 4, bob = still ? 0 : Math.sin(t / 12), owl = helper === "oiva", y = owl ? 271 : 455, size = owl ? 152 : 165;
      owl ? v.draw("truck_parts", x, 327, 145, 32, 36, 128, 128) : v.draw("truck_parts", x, y + 69, 115, 21, 0, 256, 256, 0, 0.3), v.draw(
        "char_" + helper,
        x,
        y - 64 * jump + 3 * bob,
        size,
        size,
        guideFrame(row, frame, x, g.next, left),
        256,
        256,
        helper === "siiri" && pose === 2 && !still ? Math.min(1, (t - a.homeTick) / 48) * Math.PI * 2 : 0
      );
    }
    let columns = [];
    for (let s of g.data.slots.concat(g.data.items.filter((i) => i.z > 0))) {
      if (s.type === "truck" || columns.includes(s.x)) continue;
      columns.push(s.x);
      let high = Math.max.apply(null, g.data.slots.concat(g.data.items).filter((k) => k.x === s.x).map((k) => k.z)), cx = s.x - left;
      v.draw("truck_parts", cx, 564, 180, 31, 0, 256, 256, 0, 0.35);
      for (let z = 0; z <= high; z++) {
        let base = feel.heights[z], slot = g.slots.find((k) => k.x === s.x && k.z === z);
        if (slot && slot.type === "table" ? v.draw("shelf_b", cx, base + 9, 183, 64, 13, 256, 256) : v.draw(shelf(v), cx, base - 64, 181, 154, slot && slot.full ? 12 : 11, 256, 256), !slot) continue;
        let lit = g.lock === slot;
        lit && v.draw(shelf(v), cx, base - 58, 154, 154, 6, 256, 256);
        let mistaken = slot === g.wrongSlot && t - a.wrong < 45;
        if (slot.symbol && (!slot.full || mistaken)) {
          let scale = g.next === slot ? pulse : 1, jiggle = mistaken && !still ? 0.12 * Math.sin(t * 0.5) : 0, beside = lit || slot.full;
          if (slot.type === "table" ? (v.draw(shelf(v), cx, base - 78, 92, 112, 0, 256, 256), badge(v, slot.symbol, cx, base - 84, 58 * scale, jiggle)) : badge(v, slot.symbol, cx + (beside ? 65 : 0), base - (beside ? 104 : 67), (beside ? 47 : 84) * scale, jiggle), waiting(g, slot)) {
            let below = g.slots.find((s2) => s2.x === slot.x && s2.z === slot.z - 1);
            below && below.symbol && (badge(v, below.symbol, cx - 62, base - 30, 40), v.draw("ui_b", cx - 62, base - 72, 26, 26, 10, 256, 256));
          }
        }
      }
    }
  }
  function nap(a, item, x, y) {
    let g = a.game, age = g.ticks - (item.home ? a.homeTick : g.wake), row = item.home ? age < 68 ? 3 : 0 : age < 55 ? 1 : age < 144 ? 2 : 0, still = a.prefs.reduced, breath = still ? 0 : Math.sin(g.ticks / 23), frame = still ? 0 : Math.floor(g.ticks / 5) % 4;
    if (a.view.draw("char_unto", x, y - 117 - breath, 116, 116, row * 4 + frame, 256, 256), !row) {
      let u = still ? 0 : g.ticks % 126 / 126;
      a.view.draw("fx", x + 51, y - 138 - u * 26, 25 + 9 * u, 25 + 9 * u, 6, 128, 128, 0, 0.85 - 0.65 * u);
    }
  }
  function cargo(a, item, x, y, pulse) {
    let g = a.game, v = a.view, idx = symbols.indexOf(item.symbol), loaded = item === g.load, lit = item === g.lock, still = a.prefs.reduced, turning = loaded && g.job && g.job.kind === "turn", sway = turning ? g.dir > 0 ? 1 : 2 : 0, gift = item.symbol === "gift", scale = item === g.next ? pulse : 1, angle = 0;
    !still && gift && turning && (angle = -g.dir * 0.09 * Math.sin(Math.PI * g.job.t)), !still && item.motion === "fruit" && loaded && (angle = 0.07 * Math.sin(g.ticks / 5) * g.v / feel.speed), !loaded && !item.home && y === 560 && v.draw("truck_parts", x, y, 124, 22, 0, 256, 256, 0, 0.3), !still && item === g.ball && !loaded && !item.home && !item.resting && (y -= g.ballHeight || 0), lit && v.draw(shelf(v), x, y - 51, 158, 158, 6, 256, 256);
    let frame = gift ? 15 + item.size * 3 + (item.home ? 1 : lit ? 2 : 0) : idx % 4 * 5 + (item.home ? 3 : lit ? 4 : sway), under = !loaded && !item.home && covered(g, item);
    v.draw(idx < 4 ? "cargo_a" : "cargo_b", x, y - 54 * scale, 124 * scale, 114 * scale, frame, 200, 200, angle, under ? 0.62 : 1), item === g.cat && nap(a, item, x, y), item.home || badge(v, item.symbol, x + (loaded ? g.dir : 1) * 39, y - 26, 36);
  }

  // src/screens/layout.js
  function box(id, x, y, w, h = w) {
    return { id, x, y, w, h };
  }
  function mapBox(w, i) {
    return box("level" + (i + 1), w / 2 - 234 + i % 4 * 156, 678 - Math.floor(i / 4) * 140, 108);
  }
  function albumBox(w, i) {
    return box("sticker" + (i + 1), w / 2 - 320 + i % 5 * 160, 190 + Math.floor(i / 5) * 142, 120);
  }
  function stickerLayout(w) {
    return {
      frame: box("page", w / 2 - 222, 362, 260),
      loose: box("stick", w / 2 + 74, 344, 222),
      aatos: box("aatos", w / 2 + 292, 379, 242)
    };
  }
  function buttons(a) {
    let w = a.view.w, mid = w / 2, home = box("home", 62, 62, 88);
    switch (a.scene) {
      case "title":
        return [box("play", mid + 395, 628, 166), box("wake", mid - 32, 389, 490, 558)];
      case "map":
        return [
          box("gear", w - 63, 62, 88),
          box("album", 86, 659, 124),
          box("garage", 86, 497, 124)
        ].concat(
          a.prefs.stars.length >= 4 ? [box("free", w - 86, 494, 124)] : [],
          levels.filter((l) => unlocked(a.prefs, l.id)).map((l) => mapBox(w, l.id - 1))
        );
      case "party": {
        let k = w / 1050;
        return [home].concat(guests.map(([name, sound, x, y, width, height], i) => Object.assign(box("friend" + i, x * k, 384 + (y - 295.5) * k, width * k - 16, height * k - 16), { name, sound })));
      }
      case "garage": {
        let list = [home, box("preview", mid - 102, 335, 342, 274)];
        for (let i = 0; i < 12; i++) list.push(box("choice" + i, mid + (i < 6 ? 44 : 0) + (i % 6 - 2.5) * 146, i < 6 ? 113 : 626, 126));
        return list;
      }
      case "album":
        return [home].concat(a.prefs.stickers.map((i) => albumBox(w, i - 1)));
      case "sticker":
        return a.stuck ? [box("home", mid - 126, 627, 138), box("play", mid + 126, 627, 138)] : [stickerLayout(w).loose];
      case "play": {
        if (a.confirm) return [box("home", mid - 130, 231, 180), box("resume", mid + 130, 231, 180)];
        if (a.game.done) return [];
        let list = [home, box("left", 94, 674, 140), box("right", 256, 674, 140)];
        return a.game.data.world === 1 ? list.push(box("fork", w - 124, 674, 200, 140)) : list.push(box("down", w - 256, 674, 140), box("up", w - 94, 674, 140)), a.game.help === 4 && list.push(box("magic", w - 92, 100, 132)), list;
      }
      default:
        return [];
    }
  }

  // src/screens/transition.js
  function doors(v, closed) {
    if (v.portrait) {
      v.draw("scene_rotate", 384, 512, 768, 1024);
      return;
    }
    let half = v.w / 2, x = half * (closed - 0.5);
    v.draw("door", x, 384, half + 1, 768, 0, 512, 1024), v.draw("door", v.w - x, 384, half + 1, 768, 1, 512, 1024);
  }
  function animateDoors(app2, closing, render2) {
    let wake2 = closing && app2.scene === "title", hold = wake2 ? 460 : 0, duration = app2.prefs.reduced ? 0 : 210;
    return new Promise((resolve) => {
      let start;
      function step(now) {
        start === void 0 && (start = now);
        let elapsed = now - start;
        wake2 && (app2.awake = !0);
        let t = elapsed < hold ? 0 : duration ? smooth(Math.min(1, (elapsed - hold) / duration)) : 1;
        app2.closed = closing ? t : 1 - t, render2(app2), t < 1 ? requestAnimationFrame(step) : resolve();
      }
      requestAnimationFrame(step);
    });
  }

  // src/screens/render.js
  function poseFrame(t, period, count = 4) {
    if (t % period >= period - 10) return count - 1;
    let phase = Math.floor(t / 5) % 20;
    return phase < count - 1 ? phase : phase === count - 1 ? count - 2 : 0;
  }
  var board = [[44, 18], [45, 19], [44, 19], [51, 18], [43, 18], [-53, 16], [40, 20], [40, 19], [44, 19]];
  function controls(a) {
    let v = a.view, indices = { up: 4, down: 5, home: 0, play: 1, left: 2, right: 3, fork: a.game && a.game.load ? 5 : 4, resume: 6, magic: 7 };
    for (let b of a.buttons()) {
      let down = a.held.has(b.id);
      if (b.id === "garage" || b.id === "free")
        choice(v, b.id === "garage" ? 6 : 7, b.x, b.y, down ? 110 : 124);
      else if (b.id === "gear" || b.id === "album")
        v.draw(
          "ui_b",
          b.x,
          b.y,
          b.w,
          b.h,
          b.id === "gear" ? 8 : 9,
          256,
          256,
          b.id === "gear" && a.gear !== null ? (a.frame - a.gear) * 0.03 : 0
        );
      else if (indices[b.id] !== void 0) {
        let size = b.id === "magic" && !a.prefs.reduced ? 1 + 0.045 * Math.sin(a.frame / 12) : 1;
        v.draw("ui_a", b.x, b.y, b.w * size, b.h * size, indices[b.id] + (down ? 8 : 0), 256, 256);
      }
    }
  }
  function confetti(a, x, y, time) {
    if (time < 0 || time > 90) return;
    let t = time / 90;
    for (let i = 0; i < (a.prefs.reduced ? 6 : 12); i++) {
      let dx = Math.sin(i * 37) * 175 * t, dy = 240 * t * t - (130 + i % 5 * 57) * t;
      a.view.draw("fx", x + dx, y + dy, 24, 24, i % 5, 128, 128, t * i, 1 - t * t);
    }
  }
  function bonusStars(a) {
    let g = a.game, v = a.view, left = a.camera, t = g.ticks, still = a.prefs.reduced;
    if (g.bonus) {
      for (let b of g.bonus) {
        let x = b.x - left;
        if (b.got) {
          let age = (t - g.bonusTick) / 40;
          if (age >= 0 && age < 1 && Math.abs(x) < 2e3)
            for (let i = 0; i < 6; i++) {
              let ang = i * Math.PI / 3;
              v.draw("fx", x + Math.cos(ang) * 70 * age, feel.heights[b.z] - 50 + Math.sin(ang) * 70 * age - (still ? 0 : 20 * age), 26, 26, i % 5, 128, 128, age * 3, 1 - age);
            }
          continue;
        }
        if (x < -80 || x > v.w + 80) continue;
        let bob = still ? 0 : Math.sin(t / 14 + b.x) * 7, y = feel.heights[b.z] - 58 + bob;
        g.data.evening || v.draw("fx", x, y, 92, 92, 0, 128, 128, still ? 0 : t / 90, 0.55), v.draw("ui_b", x, y, 62, 62, 4, 256, 256, still ? 0 : 0.12 * Math.sin(t / 18));
      }
      if (g.bonus.length && !g.data.free) {
        let got = g.bonus.filter((b) => b.got).length;
        for (let i = 0; i < g.bonus.length; i++) {
          let cx = v.w - 46 - (g.bonus.length - 1 - i) * 50;
          v.draw("ui_b", cx, g.help >= 4 ? 236 : 62, 46, 46, 4, 256, 256, 0, i < got ? 1 : 0.32);
        }
      }
    }
  }
  function play(a) {
    let g = a.game, v = a.view, w = v.w, left = a.camera, t = g.ticks, still = a.prefs.reduced, beat = still ? 0 : Math.sin(t / 10), pulse = 1 + (g.help >= 1 ? 0.055 : 0) * beat, target = g.data.free ? null : g.next, world = g.data.world;
    for (let i = 0; i < 3; i++) {
      let tile = 682.6666666666666;
      v.draw("bg_w" + world + "_" + i, tile * (i + 0.5) - left, 384, tile + 0.7, 768);
    }
    if (g.data.evening) {
      let stars = g.slots.filter((slot) => slot.full).length, age = still ? 1 : Math.min(1, Math.max(0, (t - a.homeTick) / 36)), light = stars ? stars - 1 + smooth(age) : 0;
      v.draw("bg_evening", 1024 - left, 384, 2048, 768, 0, 2048, 768, 0, 1 - 0.06 * light);
    }
    let happy = t - a.homeTick < 84, pose = happy ? 2 : g.help >= 2 || t < 240 ? 1 : 0, otso;
    if (world === 1) {
      let host = [760, 754, 1230, 1050][g.data.id - 1] - left, slide = still || g.help >= 2 ? 1 : smooth(a.hostSlide || 0);
      otso = host + slide * (Math.max(110, Math.min(w - 110, host)) - host);
      let hilma = Math.min([382, 81, 969, 81][g.data.id - 1] - left, otso - 165);
      v.draw("truck_parts", otso, 493, 164, 29, 0, 256, 256, 0, 0.32);
      let otsoFrame = pose === 1 && target ? 4 + Math.sign(target.x - left - otso) : pose * 3 + poseFrame(t, 271, 3);
      v.draw("char_otso", otso, 389, 220, 220, otsoFrame, 340, 340);
      let [dx, dy] = board[otsoFrame];
      v.draw("ui_b", otso + dx, 389 + dy, 36, 36, happy || !target ? 4 : symbols.indexOf(target.symbol), 256, 256, -0.18), v.draw("truck_parts", hilma, 486, 91, 16, 0, 256, 256, 0, 0.26);
      let pirouette = a.replay && g.done && !still ? Math.min(1, (t - a.homeTick) / 60) : 0, hilmaPose = pirouette > 0 && pirouette < 1 ? 3 : pose;
      v.draw(
        "char_hilma",
        hilma,
        434 - 32 * Math.sin(pirouette * Math.PI),
        112,
        112,
        guideFrame(hilmaPose, poseFrame(t, 187), hilma, target, left),
        256,
        256,
        pirouette * 2 * Math.PI
      );
      for (let slot of g.slots) {
        let x2 = slot.x - left, lit = slot === g.lock;
        v.draw("truck_parts", x2, 564, 191, 34, 0, 256, 256, 0, 0.31), v.draw("shelf_a", x2, 457, 194, 245, slot.full ? 1 : 0, 256, 256);
        let s = target === slot ? pulse : 1;
        v.draw(
          "shelf_a",
          x2,
          slot.full ? 323 : 364,
          82 * s,
          82 * s,
          2 + symbols.indexOf(slot.symbol),
          256,
          256,
          t - a.wrong < 45 ? 0.09 * Math.sin(t * 0.5) : 0
        ), lit && v.draw("shelf_a", x2, 485, 194, 194, 6, 256, 256);
      }
    } else warehouse(a, pose, pulse);
    let pickup = g.job && g.job.kind === "pick" ? g.job.target : null;
    for (let item of g.items) if (item !== g.load && item !== pickup) {
      let px = position(g, item, left, still);
      px !== null && cargo(a, item, px, feel.heights[item.z], pulse);
    }
    let x = g.x - left, d = g.dir === 1 ? 0 : 1, job = g.job, idx = job && job.kind === "turn" ? 2 + Math.min(2, Math.floor((d ? 1 - job.t : job.t) * 3)) : d + (happy ? 5 : t % 239 >= 229 ? 7 : 0), dip = still ? 0 : Math.max(0, 1 - (t - a.stopTick) / 18) * 6;
    v.draw("truck_parts", x, 564, 230, 41, 0, 256, 256, 0, 0.48);
    let rise = !still && v.turnFrame < 24 && !g.lock && !job;
    if (rise) {
      let pivot = x - g.dir * 62;
      v.ctx.save(), v.ctx.translate(pivot, 564), v.ctx.rotate(-g.dir * 0.15 * (1 - smooth(v.turnFrame / 24))), v.ctx.translate(-pivot, -564);
    }
    if (v.draw("truck_parts", x + g.dir * 77, 482, 36, 170, 1 + d, 256, 256), world > 1) {
      let top = Math.max(229, g.height - 78);
      for (let y = 482; y > top; )
        y = Math.max(top, y - 130), v.draw("truck_parts", x + g.dir * 77, y, 36, 170, 1 + d, 256, 256);
    }
    let cheer = Math.min(t - a.honk, t - a.homeTick), trick = still || !(cheer >= 0 && cheer < 48) ? 0 : Math.sin(cheer * Math.PI / 12), foxPose = d ? 12 : cheer < 48 ? 8 : pose * 4;
    if (a.replay && g.done && t - a.homeTick < 84) {
      let jump = still ? 0 : Math.sin((t - a.homeTick) * Math.PI / 42);
      v.draw("ui_b", x - 44 * g.dir + 50 * jump, 333 - 54 * Math.abs(jump), 82, 82, 4, 256, 256, jump * 0.48);
    }
    let body = () => v.draw("truck_" + (a.prefs.paint || "sun"), x, 469 + dip, 220, 190, idx, 340, 300);
    d || body();
    let foxSize = d ? 84 : 95;
    v.draw(
      "char_kerttu",
      x + (d ? 6 : -44),
      453 + dip + 6 * d - 6 * Math.abs(trick),
      foxSize,
      foxSize,
      foxPose + poseFrame(t, 211),
      256,
      256,
      0.17 * trick * g.dir
    ), d && body(), a.prefs.stars && a.prefs.stars.length === 20 && v.draw("truck_parts", x - 24 * g.dir, 373 + dip, 66, 55, 32, 128, 128);
    for (let dx of d ? [-26, 59] : [-65, 0]) v.draw("truck_parts", x + dx, 540, 53, 53, 5 + d, 256, 256);
    let length = d ? 234 : 126;
    if (v.draw("truck_parts", g.tip - left - 4 * g.dir, g.height - 3, length, length / 6, 3 + d, 256, 256, d ? -0.16 : 0), (g.load || pickup) && cargo(a, g.load || pickup, g.tip - left, g.height, pulse), bonusStars(a), rise && v.ctx.restore(), v.draw("fg_w" + world, w / 2, 683, 1365, 170), g.data.free || g.items.forEach((item, i) => {
      let k = g.items.length === 4 ? 0.84 : 1, cx = w / 2 + (i - (g.items.length - 1) / 2) * 218 * k;
      badge(v, item.symbol, cx - 59 * k, 78, 87 * k), v.draw("ui_b", cx, 80, 31 * k, 31 * k, 10, 256, 256, -Math.PI / 2), v.draw(shelf(v), cx + 60 * k, 82, 82 * k, 102 * k, item.home ? 1 : 0, 256, 256), badge(v, item.symbol, cx + 60 * k, 76, 57 * k), item.home && v.draw("ui_b", cx + 80 * k, 103, 64 * k, 64 * k, 4, 256, 256);
    }), target && (g.help >= 1 || g.load && !g.lock || t - a.wrong < 45)) {
      let tx = target.x - left, offscreen = tx > w - 50 || tx < 50, stack = world > 1 && !offscreen && (target.z === 2 || g.slots.concat(g.items).some((s) => s.x === target.x && s.z > target.z)), offset = stack ? tx < w - 165 ? 126 : -126 : 0, arrowX = offset ? tx + offset : Math.min(w - 100, Math.max(95, tx)), arrowY = world === 1 ? Math.abs(arrowX - otso) < 120 ? 236 : 294 : offscreen ? 222 : feel.heights[target.z] - (stack ? 68 : 181);
      !g.load && Math.abs(tx - x) < 115 && target.z === 0 && badge(v, target.symbol, arrowX, arrowY - 75, 60), v.draw(
        "ui_b",
        arrowX,
        arrowY + 5 * beat,
        76,
        76,
        10,
        256,
        256,
        offset ? Math.sign(offset) * Math.PI / 2 : tx > w - 50 ? -Math.PI / 2 : tx < 50 ? Math.PI / 2 : 0
      );
    }
    confetti(a, a.homeX - left, feel.heights[g.z] - 112, t - a.homeTick), controls(a);
    let lesson = g.data.id === 5 && (a.intro || g.lock || g.load && g.z === 0);
    if (target && world > 1 && g.z !== target.z && !lesson && g.help >= 2 && !a.confirm && !g.done) {
      let b = a.buttons().find((b2) => b2.id === hintButton(g));
      v.draw("fx", b.x, b.y, 154, 154, 7, 128, 128);
    }
    if ((g.help >= 3 || lesson) && !a.confirm && !g.done) {
      let hint = lesson && a.intro ? t < 120 ? "up" : "down" : hintButton(g), b = a.buttons().find((b2) => b2.id === hint);
      v.draw("ui_b", b.x + 29, b.y - 44 + 9 * beat, 99, 99, 11, 256, 256);
    }
  }
  function decal(v, i, x, y, size, angle = 0) {
    let cell = i < 16 ? 256 : 512;
    v.draw(i < 16 ? "stickers_a" : "stickers_b", x, y, size, size, i % 16, cell, cell, angle);
  }
  function sticker(a) {
    let v = a.view, t = a.frame, still = a.prefs.reduced, { frame, loose, aatos } = stickerLayout(v.w), miss = t - a.missTick, prompt = !a.stuck && !a.dragSticker && (t >= 180 || miss < 60 || still), wave = still ? 0 : Math.sin(t / 12), bump = miss < 30 && !still ? Math.sin(miss * Math.PI / 30) : 0, angle = still ? 0 : -0.11 + 0.18 * bump + 0.05 * wave, size = a.stuck ? 228 : loose.w * (1 + 0.05 * wave), p = a.dragSticker || (a.stuck ? frame : loose), k = guideFrame(a.stuck ? 2 : 1, poseFrame(t, 227), aatos.x, frame, 0);
    if (v.draw("truck_parts", aatos.x, aatos.y + 114, 181, 31, 0, 256, 256, 0, 0.4), v.draw("char_aatos", aatos.x, aatos.y, aatos.w, aatos.h, k, 256, 256), v.draw("ui_b", frame.x, frame.y, frame.w, frame.h, 7, 256, 256), !a.stuck && !a.dragSticker && v.draw("ui_b", v.w / 2 - 76, 354, 54, 54, 10, 256, 256, Math.PI / 2), decal(v, a.game.data.id - 1, p.x, p.y - 12 * bump, size, a.stuck ? 0 : angle), prompt && v.draw("ui_b", loose.x + 9, loose.y - 124 + 10 * wave, 106, 106, 11, 256, 256), a.stuck && a.crowned) v.draw("truck_parts", v.w / 2, 179, 128, 110, 32, 128, 128);
    else if (a.stuck && a.newChoice >= 0) {
      let k2 = a.newChoice;
      choice(v, k2 < 6 ? k2 : k2 + 2, v.w / 2, 179, 128);
    }
    confetti(a, frame.x, frame.y - 20, t - a.stickTick);
  }
  function wake(v, mid) {
    [[1025, 505, 87], [1114, 485, 53], [1146, 735, 130], [1286, 733, 93]].forEach(([x, y, size], i) => v.draw(
      "fx",
      mid + (x - 1024) / 1.5,
      y / 1.5,
      size / 1.5,
      size / 1.5,
      i < 2 ? 8 + i : 12 + i,
      128,
      128
    ));
  }
  function render(a) {
    let v = a.view, w = v.w, mid = w / 2;
    if (v.begin(), v.portrait) {
      let tilt = a.prefs.reduced ? 0 : 0.03 * (1 - smooth(v.turnFrame / 24)), scale = Math.cos(tilt) + 4 / 3 * Math.sin(tilt);
      v.draw("scene_rotate", 384, 512, 768 * scale, 1024 * scale, 0, 768, 1024, tilt);
      return;
    }
    if (!a.scene || a.closed === 1) {
      doors(v, 1);
      return;
    }
    if (a.scene === "play") play(a);
    else if (a.scene === "party")
      party(a), controls(a);
    else {
      let id = a.scene === "title" ? "title" : a.scene === "map" || a.scene === "parent" ? "map" : a.scene === "garage" ? "garage" : "album";
      if (v.draw("scene_" + id, mid, 384, 1365.33, 768), a.scene === "garage" && garage(a), a.scene === "title" && (v.draw("fx", mid - 32, 185, 314, 248, 12, 128, 128), v.draw("fx", mid - 70, 395, 70, 70, 13, 128, 128)), a.scene === "title" && (a.awake || a.held.has("wake"))) wake(v, mid);
      else if (a.scene === "title") {
        let bubble = a.prefs.reduced ? 0 : a.frame % 120 / 120;
        v.draw("fx", mid + 111, 313 - 50 * bubble, 42 + 25 * bubble, 42 + 25 * bubble, 6, 128, 128, 0, 0.8 - 0.6 * bubble);
      }
      if (a.scene === "map") {
        if (a.breakTime) {
          let stretch = a.prefs.reduced ? 0 : Math.sin(a.frame / 24);
          v.draw("char_hilma", mid + 393, 647 - 8 * stretch, 146, 146, 8 + poseFrame(a.frame, 187), 256, 256, 0.14 * stretch);
        }
        for (let i = 0; i < 20; i++) {
          let b = mapBox(w, i), done = a.prefs.stars.includes(i + 1), open = i < levels.length && unlocked(a.prefs, i + 1), active = open && !done, jump = active && !a.prefs.reduced ? 10 * Math.abs(Math.sin(a.frame / 20)) : 0;
          active && v.draw("fx", b.x, b.y - jump, 160, 160, 7, 128, 128), v.draw("ui_b", b.x, b.y - jump, 108, 108, open ? 5 : 6, 256, 256), a.prefs.stickers.includes(i + 1) && i < levels.length && decal(v, i, b.x, b.y, 82);
        }
      }
      if (a.scene === "album")
        for (let i = 0; i < 20; i++) {
          let b = albumBox(w, i);
          if (v.draw("ui_b", b.x, b.y, 120, 120, 7, 256, 256), i < levels.length && a.prefs.stickers.includes(i + 1)) {
            let dt = a.frame - a.wiggle;
            decal(v, i, b.x, b.y, 116, a.selected === i && dt < 51 ? 0.13 * Math.sin(dt / 3) : 0);
          }
        }
      a.scene === "sticker" && sticker(a), controls(a);
    }
    if (a.spark) {
      let age = (a.frame - a.spark.start) / 21;
      age < 1 && v.draw("fx", a.spark.x, a.spark.y - (a.prefs.reduced ? 0 : 30 * age), 48, 48, 0, 128, 128, 0, 1 - age);
    }
    a.closed && doors(v, a.closed);
  }

  // src/app.js
  var storage = () => window.localStorage, el = (id) => document.getElementById(id), titles = {
    snap: "s_hint",
    magnet: "s_magnet",
    turn: "s_turn",
    pick: "s_pick",
    place: "s_place",
    raise: "s_fork_up",
    lower: "s_fork_down",
    bounce: "s_boing_soft",
    dropped: "s_floor",
    wrong: "s_try_other",
    snore: "s_snore",
    yawn: "s_yawn",
    parked: "s_home_chime",
    stop: "s_stop",
    hint1: "s_hint",
    magic: "s_magic",
    pillow: "s_pillow"
  }, App = class {
    constructor(urls) {
      this.view = new View(document.querySelector("canvas")), this.prefs = read(storage), this.sound = new Sound(urls, this.prefs), this.frame = 0, this.held = /* @__PURE__ */ new Set(), this.gear = null, this.closed = 0, this.busy = !0, this.urls = urls, this.clearTouches = input(this);
    }
    store() {
      el("storage").textContent = save(storage, this.prefs) ? "" : "Tallennus ei ole k\xE4ytett\xE4viss\xE4.";
    }
    buttons() {
      return buttons(this);
    }
    redraw() {
      this.scene === "garage" && !this.view.portrait && !this.view.cache["truck_" + this.prefs.paint] || this.view.cache.door && this.view.cache.scene_rotate && render(this);
    }
    playing() {
      return !this.busy && !this.confirm && !this.view.portrait && this.scene === "play" && !this.game.done;
    }
    cancel() {
      this.spark = null, this.gear = this.key = this.dragSticker = this.follow = null, this.held.clear(), this.clearTouches && this.clearTouches(), this.game && this.game.stop(), this.sound.update(!1);
    }
    async open(scene, data) {
      if (!this.loading) {
        clearTimeout(this.retry), this.loading = this.busy = !0;
        try {
          this.cancel(), this.confirm = !1, el("parent").hidden = !0, this.sound.q.pending = null;
          let transition = !!this.scene;
          transition && (this.sound.play("s_door"), await animateDoors(this, !0, render)), this.scene = null;
          let load = (name) => this.view.load(sceneAssets(name, data, this.prefs.paint), this.urls);
          if (!await load(scene))
            if (scene !== "title" && scene !== "map" && await load("map")) scene = "map";
            else {
              this.retryScene = scene === "title" ? "title" : "map", this.retry = setTimeout(() => this.open(this.retryScene), 2e3);
              return;
            }
          this.enter(scene, data), transition && await animateDoors(this, !1, render), this.closed = 0, el("parent").hidden = scene !== "parent" || this.view.portrait;
        } finally {
          this.loading = this.busy = !1;
        }
        render(this);
      }
    }
    enter(scene, data) {
      this.sound.change(scene === "play" ? "m_w" + data.world : scene === "party" ? "m_w5" : "m_home", scene === "party"), this.scene = scene, this.frame = 0, this.breakTime = scene === "map" && data === "break", scene === "party" && (this.friend = null, this.sound.play("s_party"), this.sound.q.request("v_party", 3, !0)), scene === "garage" && (this.preview = -100, this.faceLeft = !1, this.sound.q.request("v_garage", 2, !0)), scene === "play" && (this.game = new Level(data), this.homeTick = this.honk = this.stopTick = this.wrong = -100, this.homeX = 0, this.camera = data.dock === "unload" ? Math.min(data.width - this.view.w, data.start - 140) : Math.max(0, data.start - this.view.w / 2), data.dock && this.sound.play("s_rekku_drive"), this.ballTaken = null, this.hostSlide = 0, this.replay = this.prefs.stickers.includes(data.id), this.intro = !data.free, this.newChoice = -1, data.world === 1 && this.sound.play("s_skates"), data.world === 2 && this.sound.play("s_hoot"), this.sound.q.request(data.intro, data.world >= 4 ? 3 : 2, !0, data.id === 5 ? "v_up1" : data.id === 15 ? "v_left" : null)), scene === "parent" && parent(this), scene === "sticker" && (this.crowned = this.prefs.stars.length === 20 && !this.prefs.stickers.includes(this.game.data.id), this.stuck = this.prefs.stickers.includes(this.game.data.id), this.missTick = -100, this.stickTick = this.stuck ? 0 : -100, this.stuck || this.sound.q.request("v_sticker", 2, !1, "v_stick_it"), this.sound.play("s_fanfare"));
    }
    field(p) {
      if (this.scene === "sticker" && !this.stuck) return { miss: !0 };
      if (!this.playing()) return null;
      let g = this.game, x = p.x + this.camera, y = p.y, target = g.items.filter((i) => i !== g.load && !i.home).concat(g.slots).find((i) => {
        let slot = g.slots.includes(i), base = feel.heights[i.z], extent = slot ? g.data.world === 1 ? 240 : 138 : i.motion === "unto" ? 162 : 125;
        return Math.abs(i.x - x) < (slot ? 92 : 65) && y >= base - extent && y <= base + (g.data.world === 1 ? 17 : 2);
      });
      return Math.abs(x - g.x) < 115 && y > 352 && y < 590 ? { truck: !0, offset: g.x - x } : target || y >= 440 ? { target, x } : null;
    }
    skipIntro() {
      if (this.intro) {
        if (this.intro = !1, this.game.data.dock && !this.prefs.reduced) {
          this.game.skipAt = this.game.ticks;
          return;
        }
        this.camera = Math.min(this.game.width - this.view.w, Math.max(0, this.game.x - this.view.w / 2));
      }
    }
    press(f) {
      let id = f.kind, g = this.game, hit = id === "field" ? this.field(f.p) : null;
      if (this.playing() && this.skipIntro(), id === "field") {
        if (!hit) return;
        if (hit.miss) {
          this.missTick = this.frame, this.sound.play("s_tap");
          return;
        }
        hit.truck ? Object.assign(f, hit) : hit.target ? g.go(hit.target.x, hit.target) : g.go(hit.x);
        return;
      }
      this.held.add(id), id === "gear" && (this.gear = this.frame), id === "left" || id === "right" ? g.drive(id === "left" ? -1 : 1) : ["fork", "up", "down"].includes(id) ? g.fork(id === "up") : id === "magic" ? g.magic() : id !== "field" && this.sound.play("s_tap");
    }
    drag(f, p) {
      if (f.kind === "stick") {
        this.dragSticker = p;
        return;
      }
      if (!this.playing() || !f.truck || !f.drag && Math.abs(f.p.x - p.x) < 7) return;
      f.drag = !0, this.follow = p.x + f.offset;
      let g = this.game, x = this.camera + this.follow, target = g.next;
      target && Math.abs(x - target.x) < 45 && Math.abs(target.x - g.x) < feel.reach ? (this.follow = null, g.go(target.x, target)) : g.go(x);
    }
    release(f, abort) {
      let id = f.kind, g = this.game;
      if (this.held.delete(id), id === "gear" && (this.gear = null), f.drag && (this.follow = null), (id === "left" || id === "right") && g.drive(0), !(abort || this.busy || this.view.portrait))
        if (id.indexOf("friend") === 0) greet(this, Number(id.slice(6)));
        else if (this.scene === "sticker" && g.data.id === 20 && this.stuck && (id === "play" || id === "home")) this.open("party");
        else if (id === "home")
          this.scene === "play" && !this.confirm ? (this.cancel(), this.confirm = !0) : this.open("map");
        else if (id === "resume") this.confirm = !1;
        else if (id === "play" || id === "wake")
          if (this.scene === "title") {
            let pending = this.prefs.stars.find((n) => n <= levels.length && !this.prefs.stickers.includes(n));
            pending ? (this.game = new Level(levels[pending - 1]), this.open("sticker")) : (this.open("map"), this.sound.q.request("v_hello", 2, !0));
          } else g.data.id % 4 && g.data.id < levels.length ? this.open("play", levels[g.data.id]) : (this.open("map", "break"), this.sound.q.request("v_break", 2, !0));
        else id === "album" ? this.open("album") : id === "garage" ? this.open("garage") : id === "preview" ? (this.faceLeft = !this.faceLeft, this.sound.play("h_" + this.prefs.horn)) : id.indexOf("choice") === 0 ? choose(this, Number(id.slice(6))) : id === "free" ? this.open("play", randomPlay(freePlay, Math.random)) : id.indexOf("level") === 0 ? this.open("play", levels[Number(id.slice(5)) - 1]) : id.indexOf("sticker") === 0 ? (this.selected = Number(id.slice(7)) - 1, this.wiggle = this.frame, this.sound.play([
          "s_apple",
          "s_star",
          "s_bear",
          "s_bricks",
          "s_hoot",
          "s_fork_up",
          "s_bear",
          "s_hoot",
          "s_banana",
          "s_frog_land",
          "s_snore",
          "s_gift",
          "s_rekku_horn",
          "s_ramp",
          "s_magic",
          "s_rekku_drive",
          "s_cake",
          "s_snore",
          "s_lantern",
          "s_party"
        ][this.selected])) : id === "stick" ? (this.dragSticker = null, this.sound.q.cancelFollowup("v_stick_it"), this.stuck = !0, this.stickTick = this.frame, award(this.prefs, g.data.id, !0), this.store(), this.sound.play("s_sticker_slap"), this.crowned ? this.sound.q.request("v_crown", 3, !0) : this.newChoice >= 0 && this.sound.q.request(this.newChoice < paints.length ? "v_unlock_paint" : "v_unlock_horn", 2, !0)) : f.truck && !f.drag && this.horn();
    }
    horn() {
      this.honk = this.game.ticks, this.sound.play("h_" + this.prefs.horn), wakeCat(this.game);
    }
    event(id) {
      let g = this.game, q = this.sound.q;
      if (titles[id] && this.sound.play(titles[id]), id === "stop" && (this.stopTick = g.ticks), id === "wait" && q.request("v_wait", 2), id === "yawn" && q.request("v_yawn", 3, !0), id === "magnet" && !g.data.free && q.request(g.load ? "v_lower" : "v_lift", 2), (id === "floor" || id === "place") && q.cancelFollowup("v_carry"), id === "loaded") {
        g.ball === g.load && this.ballTaken == null && (this.ballTaken = g.ticks), this.sound.play("s_" + g.load.symbol);
        let move = g.next.z < g.z ? "v_down" : g.next.z > g.z ? "v_up1" : "v_carry";
        q.request("v_" + g.load.symbol, 3, !0, g.data.free ? null : move);
      }
      if (id === "bonus" && (this.sound.play("s_star_gain"), g.bonus.every((b) => b.got) && this.sound.play("s_fanfare")), id === "wrong" && (this.wrong = g.ticks, q.request("v_try", 2, !1, "v_same")), id === "hint2") {
        let hint = hintButton(g);
        q.request(g.forkTarget ? g.load ? "v_lower" : "v_lift" : hint === "down" ? "v_down" : hint === "up" ? g.z ? "v_up2" : "v_up1" : g.load ? "v_carry" : "v_drive", 3);
      }
      if (id === "raise" || id === "lower") {
        for (let line of ["v_down", "v_up1", "v_up2"]) q.cancelFollowup(line);
        id === "raise" && g.load && g.z === 0 && g.next.z === 2 && q.request("v_up2", 2);
      }
      if (id === "hint4" && q.request("v_magic", 4), id === "done" || id === "home") {
        this.homeTick = g.ticks, this.homeX = g.tip, this.sound.play("s_home_chime"), g.data.evening && this.sound.play("s_lantern"), g.data.kitchen && this.sound.play("s_cake");
        let oneLeft = g.items.filter((i) => !i.home).length === 1;
        q.request(id === "done" ? "v_done" : q.nextPraise(), 3, !0, oneLeft ? "v_one_more" : null), id === "done" && (award(this.prefs, g.data.id) && (this.sound.play("s_star_gain"), this.newChoice = unlockAt.indexOf(this.prefs.stars.length)), this.store(), this.finished = this.frame, this.finalCamera = this.camera);
      }
    }
    tick() {
      if (!(!this.scene || this.busy || document.hidden) && (this.view.turnFrame < 24 && this.view.turnFrame++, !this.view.portrait)) {
        if (this.frame++, this.gear !== null && this.frame - this.gear >= 180) {
          this.open("parent");
          return;
        }
        this.scene === "sticker" && !this.stuck && !this.dragSticker && this.frame % 720 === 0 && !this.sound.q.pending && this.sound.q.request("v_stick_it", 2), this.playing() ? this.advance() : this.scene === "play" && this.game.done && finish(this, this.frame - this.finished), this.sound.update(this.playing() && Math.abs(this.game.v) > 1);
      }
    }
    advance() {
      let g = this.game;
      this.follow != null && !g.lock && !g.job && g.go(this.camera + this.follow), g.tick(), g.data.dock && !g.arrived && (this.prefs.reduced || arrivalTick(g) >= 96) && (g.arrived = !0, this.sound.play("s_ramp")), g.data.helpers.includes("pomppu") && !this.prefs.reduced && g.ticks % 120 === 60 && this.sound.play("s_frog_land"), g.help >= 2 || g.idle > 630 ? this.hostSlide = Math.min(1, (this.hostSlide || 0) + 1 / 90) : this.hostSlide = Math.max(0, (this.hostSlide || 0) - 1 / 90);
      let offset = g.data.kitchen ? Math.min(340, Math.max(0, (g.x - 750) * 0.85)) : 0, goal = Math.min(g.width - this.view.w, Math.max(0, g.x + offset - this.view.w / 2));
      if (this.intro) {
        let t = g.ticks, center = g.data.world >= 4 ? (g.slots[0].x + g.slots[g.slots.length - 1].x) / 2 : g.slots[0].x, destination2 = Math.min(g.width - this.view.w, Math.max(0, center - this.view.w / 2)), phase = this.prefs.reduced ? +(t >= 60 && t < 180) : Math.min(1, Math.max(0, (t - 24) / 75), Math.max(0, (240 - t) / 75));
        if (this.camera = goal + (destination2 - goal) * phase * phase * (3 - 2 * phase), g.data.dock === "unload" && !this.prefs.reduced) {
          let u = Math.max(0, Math.min(1, (t - 112) / 53)), back = Math.max(0, Math.min(1, (t - 195) / 45)), arrival = Math.min(g.width - this.view.w, g.data.start - 140);
          this.camera = arrival * (1 - u * u * (3 - 2 * u)) + goal * back * back * (3 - 2 * back);
        }
        t >= 240 && (this.intro = !1);
      } else this.camera += (goal - this.camera) * 0.15;
      for (let id of g.events) this.event(id);
      g.events.length = 0;
    }
  };

  // src/main.js
  var el2 = (id) => document.getElementById(id);
  function offline() {
    if (!("serviceWorker" in navigator)) {
      el2("offline").textContent = "Offline-tila ei ole k\xE4ytett\xE4viss\xE4.";
      return;
    }
    let sw = navigator.serviceWorker;
    function state(ok) {
      el2("offline").textContent = ok ? "Peli on valmis ilman verkkoa." : "Offline-lataus on kesken.";
    }
    state(!1), sw.addEventListener("message", (e) => state(e.data.ready));
    function sync() {
      sw.controller && sw.controller.postMessage("sync");
    }
    window.addEventListener("online", sync), sw.addEventListener("controllerchange", sync), sw.register("./sw.js").then(() => sw.ready).then(sync).catch(() => state(!1));
  }
  var app = new App(define_ASSETS_default), sample = frameSampler(app.view), previous = 0, steps = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let delta = previous ? now - previous : 0;
    if (previous = now, app.scene && !document.hidden && !app.busy) {
      for (steps += Math.min(150, delta) * 0.06; steps >= 1; )
        app.tick(), steps--;
      sample(app.busy ? 0 : delta), app.scene && !app.busy && (el2("parent").hidden = app.view.portrait || app.scene !== "parent", render(app));
    } else sample(0);
  }
  window.addEventListener("online", () => {
    !app.scene && !app.busy && app.open(app.retryScene);
  });
  app.open("title").then(() => {
    requestAnimationFrame(loop), requestAnimationFrame(() => requestAnimationFrame(offline));
  });
})();
