/* Lets the shared soundtrack switcher silence Crown of the Outer Reach's own music.
   The game's music bus (Soundscape.music) is the only GainNode that connects to a
   DelayNode (the stereo widener), so register that node with the switcher. ES5. */
(function () {
  'use strict';
  if (!window.AudioNode || !window.DelayNode || !window.GainNode) return;
  var proto = AudioNode.prototype;
  var prev = proto.connect;
  if (!prev) return;
  proto.connect = function (dest) {
    var result = prev.apply(this, arguments);
    try {
      if (window.__eegReg && dest instanceof DelayNode && this instanceof GainNode) window.__eegReg(this);
    } catch (e) {}
    return result;
  };
})();
