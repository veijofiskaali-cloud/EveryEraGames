'use strict';
/* Kakkukuva yhdellä napautuksella ja Kakkualbumin pikkukuvat. */
(function () {
  const W = 1200, H = 900, TW = 360, TH = 270;
  function loadImage(src, cb) { const i = new Image(); i.onload = function () { i.onload = i.onerror = null; cb(i); }; i.onerror = function () { i.onload = i.onerror = null; cb(null); }; i.src = KK.asset(src); }
  function cover(g, img, x, y, w, h, up) { const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - iw) / 2, y + (h - ih) * up, iw, ih); g.restore(); }
  /* Valokuva: kakku leipomon pöydällä, valkoiset reunat ja kuvateksti */
  KK.photoCanvas = function (a, o, done) {
    const p = o || {}, c = document.createElement('canvas'), w = p.w || W, k = w / W; c.width = w; c.height = Math.round(H * k);
    loadImage(p.party ? 'img/party.jpg' : 'img/bench_' + (p.wall === undefined ? KK.S.wall : p.wall) + '.jpg', function (bg) {
      KK.need(KK.cakeNames(a), function () {
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#fffdf8'; g.fillRect(0, 0, W, H);
        const fx = 36, fy = 36, fw = W - 72, fh = H - 140; g.fillStyle = '#e6c6a5'; g.fillRect(fx, fy, fw, fh); if (bg) cover(g, bg, fx, fy, fw, fh, .8);
        const s = 1.68; g.save(); g.beginPath(); g.rect(fx, fy, fw, fh); g.clip(); g.translate(fx + fw / 2 - 300 * s, fy + fh - 428 * s); g.scale(s, s); KK.drawCake(g, a, {}); g.restore();
        g.fillStyle = '#49372e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '44px Georgia, serif'; g.fillText(p.caption || KK.TYPES[a.type].name + '  ·  ' + (a.date || new Date().toLocaleDateString('fi-FI')), W / 2, H - 54);
        if (bg) bg.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='; done(c);
      });
    });
  };
  /* Albumin pikkukuva: JPEG omassa tallennusavaimessaan */
  KK.makeThumb = function (g, done) {
    KK.photoCanvas(KK.albumCake(g), { w: TW * 2, party: g.party, wall: g.wall }, function (c) {
      const t = document.createElement('canvas'); t.width = TW; t.height = TH; const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, TW, TH);
      KK.photos[g.id] = t.toDataURL('image/jpeg', .74); c.width = c.height = t.width = t.height = 1; KK.savePhotos(); if (done) done(KK.photos[g.id]);
    });
  };
  /* Puuttuvat pikkukuvat (vanha albumi tai täynnä ollut muisti) tehdään yksi kerrallaan */
  let busy = false;
  KK.fillThumbs = function () {
    if (busy || KK.screen !== 'gallery') return; const g = KK.S.gallery.filter(function (x) { return !KK.photos[x.id]; })[0]; if (!g) return; busy = true;
    KK.makeThumb(g, function (src) { busy = false; const el = document.querySelector('[data-photo="' + g.id + '"]'); if (el) { el.src = src; el.classList.add('ok'); } if (KK.photos[g.id]) setTimeout(KK.fillThumbs, 30); });
  };
  /* Tallentaa PNG:n laitteelle. Natiivisovelluksessa kuva menee suoraan Kuviin (KK.native.savePhoto), selaimessa jakovalikkoon tai lataukseen. done(true) = kuva meni laitteelle. */
  KK.exportPhoto = function (a, o, done) {
    KK.photoCanvas(a, o, function (c) { c.toBlob(function (b) { c.width = c.height = 1; if (!b) return; const name = 'Pikku_Kakkula_' + KK.TYPES[a.type].key + '.png'; const fin = function (ok) { if (done) done(ok); };
      /* App Store -versiossa lapsen napista ei avata jakovalikkoa: ilman natiivia tallennusta kuva jää albumiin */
      if (KK.native && KK.native.savePhoto) Promise.resolve().then(function () { return KK.native.savePhoto(b, name); }).then(function () { fin(true); }, function () { fin(false); }); else if (KK.iap.native) fin(false); else { KK.download(name, b); fin(true); }
    }, 'image/png'); });
  };
  KK.photoDone = function (ok) { KK.toast(ok ? 'Kuva on tallessa! Löydät kakun myös albumista.' : 'Kakku on tallessa albumissa.', true); };
  KK.flash = function () { const f = document.createElement('div'); f.className = 'flash'; document.body.appendChild(f); setTimeout(function () { f.remove(); }, 500); KK.sfx('shutter'); };
})();
