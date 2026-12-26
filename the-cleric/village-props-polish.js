'use strict';
// Hand-painted details for plain lore notes and standing torches.
// All silhouettes share the world-space ground anchor used by interactions.
(() => {
  const C = Cleric,
    R = C.Renderer?.prototype;
  if (!R) return;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;

  function parchment(c) {
    M.paint(c, 'sealed-letter', 52, 30, 26, 18, k => {
      const paper = [[-18, -6], [-8, -14], [-4, -13], [17, -7], [18, -3], [8, 5], [-16, -2]];
      M.ao(k, 0, 2, 23, 8);
      M.poly(k, paper, M.gradient(k, -11, -14, 9, 6, '#7b6a4e', '#66563e', '#433729'), '#0a0705d9');
      M.weather(k, paper, 27, 'cloth');
      M.poly(k, [[-8, -14], [17, -7], [2, -2], [-3, -3]], M.gradient(k, -7, -13, 1, -2,
        C.GFX28_TOWN.vellum, '#706147', '#50412e'), '#31261c');
      M.line(k, [[-15, -3], [7, 4], [16, -3]], '#8a7a5cb3', 0.85);
      M.line(k, [[-16, -5], [-8, -11], [-6, -9]], '#837050', 0.65);
      M.line(k, [[-9, -9], [-4, -7], [0, -6]], '#524433b0', 0.7);
      M.oval(k, 2, -1.6, 4.5, 2.7, '#261316');
      M.oval(k, 1.5, -2.35, 3.8, 2.15, M.gradient(k, 0, -5, 4, 0, '#693b31', '#3d1c20'));
      M.line(k, [[-0.8, -2.6], [1.3, -3.4], [2.8, -2.3], [1.4, -1.4], [-0.8, -2.6]], '#865045', 0.55);
    });
  }

  function torch(c, e, time) {
    const frame = Math.floor(time * 10 + Math.abs(e.x * 2 + e.y)) % 3;
    M.paint(c, 'standing-torch', 46, 60, 23, 48, k => {
      M.ao(k, 1, 2, 19, 7);
      const base = [[-9, 0], [-7, -4], [-1, -6], [8, -3], [11, 1], [3, 5], [-6, 3]];
      M.townStone(k, base, 31, ['#606361', '#3e4543', '#242724']);
      M.rim(k, base.slice(0, 3), 'stone');
      const stake = [[-4, 0], [-3, -31], [1, -34], [4, -31], [3, 1], [0, 3]];
      M.poly(k, stake, M.gradient(k, -4, -14, 5, -13, '#6b5338', '#37281c', '#1d1510'), '#0a0705');
      M.weather(k, stake, 157, 'timber');
      for (const y of [-25, -10]) {
        M.poly(k, [[-4, y], [4, y - 1], [4, y + 2], [-4, y + 3]], '#24241f', '#0a0705');
        M.oval(k, -1, y + 1, 0.85, 0.65, '#6d5b44');
      }
    });
    M.paint(c, 'standing-flame:' + frame, 70, 90, 35, 82, k => {
      const cup = [[-13, -38], [-9, -31], [-5, -26], [5, -26], [10, -31], [13, -38]];
      M.oval(k, 1, -57, 7, 9, '#14100c3f');
      M.oval(k, 3, -61, 6, 7, '#14100c29');
      M.glow(k, 0, -49, 29, 21);
      M.poly(k, cup, M.gradient(k, -12, -38, 9, -29, '#57534a', '#2a2720', '#15130f'), '#0a0705');
      M.weather(k, cup, 49, 'iron');
      M.oval(k, 0, -38, 12.5, 3.8, '#20120e');
      M.oval(k, -0.5, -38, 9.5, 2.2, C.GFX28_TOWN.ember);
      M.townFlame(k, 0, -38, 37, frame, 0);
      M.poly(k, [[-13, -38], [-7, -34.5], [6, -34.5], [13, -38], [11, -34], [6, -32], [-8, -32]], '#322720', '#0a0705');
      M.rim(k, [[-12, -37], [-7, -35], [5, -35]], 'iron');
      for (const x of [-10, -5, 0, 5, 10]) {
        M.line(k, [[x, -35], [x * 0.64, -28]], '#0a0705db', 2);
        M.line(k, [[x - 0.45, -35], [x * 0.64 - 0.45, -28]], '#635343', 0.65);
        M.oval(k, x * 0.7, -32.5, 0.85, 0.65, '#4a2c1a');
      }
      M.line(k, [[-8, -30], [-5, -27], [5, -27], [8, -30]], '#1a1713', 1.65);
    });
  }

  const oldObject = R.object;
  R.object = function (e) {
    if (this.g.area === 'village' && e.id === 'inn-door') {
      const c = this.ctx;
      c.save();
      c.strokeStyle = '#d0b782aa';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(0, 1, 12, 4, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
      return;
    }
    if (
      e.type === 'lore' &&
      !e.stAction &&
      !e.abAction &&
      !e.ubStory &&
      !e.ubSide &&
      !e.ubMechanic &&
      !e.ubDungeonEvidence &&
      !e.ubChainSupport
    ) {
      parchment(this.ctx);
      return;
    }
    return oldObject.call(this, e);
  };
  const oldProp = R.prop;
  R.prop = function (e) {
    if (e.type === 'torch' && !e.lantern) {
      torch(this.ctx, e, this.g.time || 0);
      return;
    }
    return oldProp.call(this, e);
  };
})();
