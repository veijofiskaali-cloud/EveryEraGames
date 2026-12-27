(function(){
"use strict";
/* Harvest Concordat - planet surface view + Freesound music (added 2026-12-27) */
var INK = "#1E1A17";

function rng(seed){ var s = (seed>>>0) || 1; return function(){ s = (s*1664525 + 1013904223)>>>0; return s/4294967296; }; }
function hashStr(t){ var h = 2166136261; t = String(t); for (var i=0;i<t.length;i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h>>>0; }
function mkCanvas(w,h){ var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

/* ---------- palettes: woodcut / gouache storybook ---------- */
var PAL = {
  meadow:  { sky:["#E9DDBB","#DCCB9E"], far:"#8FA37A", mid:"#6E8B55", ground:"#7E9A55", ground2:"#6A8546", soil:"#8A6A42", water:"#4F7F86", water2:"#6E9A9A", accent:"#C9A24A", leaf:"#3F6B3A", leaf2:"#567F3F" },
  forest:  { sky:["#D9D8B4","#C4C79A"], far:"#6F8A6A", mid:"#4F7049", ground:"#5C7A45", ground2:"#4B6838", soil:"#6E5436", water:"#3F6F78", water2:"#5C8A8A", accent:"#B8893E", leaf:"#2F5230", leaf2:"#3E6636" },
  mineral: { sky:["#E2CBA6","#D2B48C"], far:"#9A7A66", mid:"#7E5E4E", ground:"#8A6A58", ground2:"#735646", soil:"#5E463A", water:"#5A7A80", water2:"#75928F", accent:"#C8763E", leaf:"#6B6A45", leaf2:"#7E7A4C" },
  ocean:   { sky:["#E6DDBF","#CFD3BE"], far:"#6E9AA0", mid:"#4E8089", ground:"#CDB98A", ground2:"#B9A476", soil:"#A08A5E", water:"#3C7484", water2:"#5A9098", accent:"#D08A4A", leaf:"#3E6E48", leaf2:"#527E4A" },
  frost:   { sky:["#D6DEE2","#BFCED8"], far:"#A9BCC8", mid:"#8FA6B6", ground:"#DCE4E6", ground2:"#C3D1D8", soil:"#8C9AA4", water:"#6E94AA", water2:"#8FB0C0", accent:"#7FA6C8", leaf:"#3C5A52", leaf2:"#4C6C60" },
  desert:  { sky:["#F0DDB0","#E6C48E"], far:"#C89A66", mid:"#B2824E", ground:"#D2A468", ground2:"#BE8E54", soil:"#9C6E3E", water:"#4E8A86", water2:"#6EA09A", accent:"#A8503A", leaf:"#6E7A42", leaf2:"#828A48" },
  ring:    { sky:["#1C2436","#2A3450"], far:"#3E4A66", mid:"#4A5670", ground:"#7E8A78", ground2:"#6A7666", soil:"#5A5E58", water:"#4A7A88", water2:"#66929C", accent:"#C8A45A", leaf:"#4A7048", leaf2:"#5C8250" }
};

function grain(ctx, w, h, seed, alpha){
  var R = rng(seed), n = Math.round(w*h/38);
  for (var i=0;i<n;i++){
    var x = R()*w, y = R()*h, d = R();
    ctx.fillStyle = d < 0.5 ? "rgba(30,22,14,"+(alpha*(0.4+R()*0.6)).toFixed(3)+")" : "rgba(255,248,230,"+(alpha*(0.4+R()*0.6)).toFixed(3)+")";
    ctx.fillRect(x, y, 1 + (R()<0.2?1:0), 1);
  }
  /* hatching strokes like a woodcut */
  ctx.lineWidth = 1;
  var m = Math.round(w/14);
  for (var k=0;k<m;k++){
    var hx = R()*w, hy = R()*h, len = 4 + R()*9;
    ctx.strokeStyle = "rgba(30,22,14,"+(alpha*0.9).toFixed(3)+")";
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx+len, hy - len*0.35); ctx.stroke();
  }
}

function ridge(ctx, w, baseY, amp, seed, color, inkLine){
  var R = rng(seed);
  var pts = [], n = 9;
  for (var i=0;i<=n;i++){ pts.push([i*w/n, baseY - amp*(0.35 + 0.65*R())]); }
  ctx.beginPath(); ctx.moveTo(0, baseY + 40);
  ctx.lineTo(pts[0][0], pts[0][1]);
  for (var j=1;j<=n;j++){ var px = (pts[j-1][0]+pts[j][0])/2; ctx.quadraticCurveTo(pts[j-1][0], pts[j-1][1], px, (pts[j-1][1]+pts[j][1])/2); }
  ctx.lineTo(w, pts[n][1]); ctx.lineTo(w, baseY + 40); ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  if (inkLine){
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var q=1;q<=n;q++){ var mx = (pts[q-1][0]+pts[q][0])/2; ctx.quadraticCurveTo(pts[q-1][0], pts[q-1][1], mx, (pts[q-1][1]+pts[q][1])/2); }
    ctx.lineTo(w, pts[n][1]);
    ctx.strokeStyle = "rgba(30,26,23,0.55)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
}

function tree(ctx, x, y, s, pal, kind){
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.lineJoin = "round";
  if (kind === "pine"){
    ctx.fillStyle = "#5A3E28"; ctx.fillRect(-2, -10, 4, 11); ctx.strokeRect(-2, -10, 4, 11);
    for (var t=0;t<3;t++){
      var yy = -8 - t*9, ww = 13 - t*3;
      ctx.beginPath(); ctx.moveTo(-ww, yy); ctx.lineTo(0, yy - 14); ctx.lineTo(ww, yy); ctx.closePath();
      ctx.fillStyle = t%2 ? pal.leaf2 : pal.leaf; ctx.fill(); ctx.stroke();
    }
  } else if (kind === "dead"){
    ctx.strokeStyle = "#3A2A20"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-22); ctx.moveTo(0,-12); ctx.lineTo(-8,-20); ctx.moveTo(0,-16); ctx.lineTo(7,-25); ctx.stroke();
  } else if (kind === "palm"){
    ctx.strokeStyle = "#6A4A2C"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(3,-14,1,-26); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    for (var p=0;p<6;p++){
      var a = Math.PI + p*Math.PI/5;
      ctx.beginPath(); ctx.moveTo(1,-26); ctx.quadraticCurveTo(1+Math.cos(a)*12, -26+Math.sin(a)*10 - 6, 1+Math.cos(a)*20, -26+Math.sin(a)*8 + 4);
      ctx.strokeStyle = p%2 ? pal.leaf2 : pal.leaf; ctx.lineWidth = 3; ctx.stroke();
    }
  } else {
    /* orchard tree: round crown with ink contour and hatched shade */
    ctx.fillStyle = "#5A3E28"; ctx.beginPath(); ctx.moveTo(-2.5,0); ctx.lineTo(-1.5,-16); ctx.lineTo(1.5,-16); ctx.lineTo(2.5,0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-13,-20);
    ctx.quadraticCurveTo(-16,-30, -8,-33); ctx.quadraticCurveTo(-6,-40, 1,-38);
    ctx.quadraticCurveTo(9,-40, 10,-32); ctx.quadraticCurveTo(16,-28, 12,-20);
    ctx.quadraticCurveTo(6,-14, 0,-16); ctx.quadraticCurveTo(-8,-14, -13,-20);
    ctx.closePath(); ctx.fillStyle = pal.leaf; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9,-27); ctx.quadraticCurveTo(-6,-35, 0,-33); ctx.quadraticCurveTo(-2,-27, -9,-27); ctx.closePath();
    ctx.fillStyle = pal.leaf2; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13,-20);
    ctx.quadraticCurveTo(-16,-30, -8,-33); ctx.quadraticCurveTo(-6,-40, 1,-38);
    ctx.quadraticCurveTo(9,-40, 10,-32); ctx.quadraticCurveTo(16,-28, 12,-20);
    ctx.quadraticCurveTo(6,-14, 0,-16); ctx.quadraticCurveTo(-8,-14, -13,-20);
    ctx.closePath(); ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = "rgba(30,26,23,0.45)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-6,-22); ctx.lineTo(-3,-28); ctx.moveTo(3,-21); ctx.lineTo(6,-27); ctx.stroke();
    ctx.fillStyle = pal.accent;
    var R = rng(Math.round(x*7+y));
    for (var f=0;f<5;f++){ ctx.beginPath(); ctx.arc(-8+R()*16, -30+R()*12, 1.6, 0, Math.PI*2); ctx.fill(); }
  }
  ctx.restore();
}

function drawTerrain(type, variant, seedKey, W, H, plots){
  var pal = PAL[type] || PAL.meadow;
  var c = mkCanvas(W, H), ctx = c.getContext("2d");
  var seed = hashStr(seedKey) ^ ((variant|0)*7919);
  var R = rng(seed);
  var horizon = H*0.40;
  /* sky bands (flat gouache bands, no glossy gradient) */
  ctx.fillStyle = pal.sky[0]; ctx.fillRect(0,0,W,H);
  ctx.fillStyle = pal.sky[1]; ctx.fillRect(0, H*0.16, W, horizon - H*0.16);
  /* sun / moon: flat disc with ring, woodcut style */
  var sx = W*(0.68 + R()*0.18), sy = H*0.15, sr = H*0.075;
  if (type === "ring"){
    ctx.fillStyle = "#E8E2CC";
    for (var st=0; st<40; st++){ ctx.fillRect(R()*W, R()*horizon*0.9, 1.5, 1.5); }
    ctx.beginPath(); ctx.arc(sx, sy, sr*1.6, 0, Math.PI*2); ctx.fillStyle = "#C9B27A"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(sx, sy, sr*2.8, sr*0.7, -0.3, 0, Math.PI*2); ctx.strokeStyle = "#E8E2CC"; ctx.lineWidth = 2; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI*2);
    ctx.fillStyle = type === "frost" ? "#F4F1E6" : (type === "desert" ? "#E8A04A" : "#E7C46A"); ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(sx, sy, sr*1.45, 0, Math.PI*2); ctx.strokeStyle = "rgba(30,26,23,0.35)"; ctx.lineWidth = 1; ctx.stroke();
  }
  /* distant ridges */
  ridge(ctx, W, horizon + H*0.02, H*0.20, seed+11, pal.far, true);
  ridge(ctx, W, horizon + H*0.10, H*0.13, seed+23, pal.mid, true);
  /* ground */
  ctx.fillStyle = pal.ground; ctx.fillRect(0, horizon + H*0.08, W, H);
  ctx.fillStyle = pal.ground2;
  ctx.beginPath(); ctx.moveTo(0, H*0.80);
  ctx.quadraticCurveTo(W*0.3, H*0.75, W*0.55, H*0.82); ctx.quadraticCurveTo(W*0.8, H*0.88, W, H*0.80);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  if (type === "ocean"){
    /* sea behind the shore, with woodcut wave lines */
    ctx.fillStyle = pal.water; ctx.fillRect(0, horizon + H*0.04, W, H*0.30);
    ctx.strokeStyle = "rgba(232,226,204,0.7)"; ctx.lineWidth = 1.4;
    for (var wv=0; wv<5; wv++){
      var wy = horizon + H*0.08 + wv*H*0.05;
      ctx.beginPath();
      for (var wx=0; wx<W; wx+=14){ ctx.moveTo(wx + (wv%2)*7, wy); ctx.quadraticCurveTo(wx+4+(wv%2)*7, wy-3, wx+8+(wv%2)*7, wy); }
      ctx.stroke();
    }
    ctx.fillStyle = pal.ground;
    ctx.beginPath(); ctx.moveTo(0, horizon + H*0.30); ctx.quadraticCurveTo(W*0.5, horizon + H*0.24, W, horizon + H*0.32); ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(30,26,23,0.5)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, horizon + H*0.30); ctx.quadraticCurveTo(W*0.5, horizon + H*0.24, W, horizon + H*0.32); ctx.stroke();
  }
  if (type === "frost"){
    /* frozen lake */
    ctx.fillStyle = pal.water; ctx.beginPath(); ctx.ellipse(W*0.5, H*0.93, W*0.30, H*0.06, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "rgba(240,246,248,0.8)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(W*0.35,H*0.93); ctx.lineTo(W*0.45,H*0.915); ctx.lineTo(W*0.52,H*0.94); ctx.stroke();
  }
  if (type === "mineral"){
    /* crystal shards on the ridge */
    for (var cs=0; cs<5; cs++){
      var cx = W*(0.08 + cs*0.2) + R()*10, cy = horizon + H*0.10, ch = H*(0.06 + R()*0.06);
      ctx.beginPath(); ctx.moveTo(cx-6, cy); ctx.lineTo(cx-2, cy-ch); ctx.lineTo(cx+3, cy-ch*0.8); ctx.lineTo(cx+7, cy); ctx.closePath();
      ctx.fillStyle = cs%2 ? "#B86A48" : "#8E6A8A"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  if (type === "desert"){
    /* oasis pool */
    ctx.fillStyle = pal.water; ctx.beginPath(); ctx.ellipse(W*0.50, H*0.94, W*0.16, H*0.045, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
  }
  if (type === "ring"){
    /* habitat ribs */
    ctx.strokeStyle = "rgba(30,26,23,0.45)"; ctx.lineWidth = 3;
    for (var rb=0; rb<6; rb++){ var rx = W*(rb+0.5)/6; ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx - W*0.04, horizon+H*0.08); ctx.stroke(); }
  }

  /* stream / water course for meadow & forest: fertile plots lie near water */
  var hasFertile = false, hasOrb = false;
  for (var pi=0; pi<plots.length; pi++){ if (plots[pi].kind === "fertile") hasFertile = true; if (plots[pi].kind === "orbital") hasOrb = true; }
  if ((type === "meadow" || type === "forest") && hasFertile){
    ctx.fillStyle = pal.water;
    ctx.beginPath(); ctx.moveTo(W*0.02, H*0.70);
    ctx.bezierCurveTo(W*0.25, H*0.66, W*0.35, H*0.80, W*0.55, H*0.74);
    ctx.bezierCurveTo(W*0.75, H*0.68, W*0.85, H*0.80, W*1.0, H*0.76);
    ctx.lineTo(W, H*0.82);
    ctx.bezierCurveTo(W*0.85, H*0.86, W*0.75, H*0.74, W*0.55, H*0.80);
    ctx.bezierCurveTo(W*0.35, H*0.86, W*0.25, H*0.72, W*0.02, H*0.76);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(30,26,23,0.55)"; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = "rgba(232,226,204,0.55)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W*0.1, H*0.735); ctx.quadraticCurveTo(W*0.2, H*0.72, W*0.3, H*0.75); ctx.stroke();
  }

  /* background vegetation */
  var kind = type === "frost" ? "pine" : type === "desert" ? "palm" : type === "mineral" ? "dead" : "round";
  var count = type === "forest" ? 12 : type === "desert" ? 3 : type === "ring" ? 5 : 7;
  for (var ti=0; ti<count; ti++){
    var tx = (ti + 0.5) * W / count + (R()-0.5)*W/count*0.6;
    var ty = horizon + H*0.10 + R()*H*0.05;
    if (type === "ocean") ty = horizon + H*0.36 + R()*H*0.05;
    tree(ctx, tx, ty, 0.95 + R()*0.35, pal, kind);
  }
  /* foreground corner trees */
  if (type !== "ring"){
    tree(ctx, W*0.03, H*0.99, 1.7, pal, kind);
    tree(ctx, W*0.975, H*0.97, 1.5, pal, kind);
  }

  /* plot grounds */
  for (var k=0; k<plots.length; k++){
    var P = plots[k];
    if (P.kind === "orbital"){
      /* landing pad on stilts at the edge of the sky */
      ctx.fillStyle = "#6E6A62";
      ctx.beginPath(); ctx.ellipse(P.x, P.y, P.rx, P.ry, 0, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = "#D8C27A"; ctx.lineWidth = 1.2; ctx.setLineDash([4,3]);
      ctx.beginPath(); ctx.ellipse(P.x, P.y, P.rx*0.7, P.ry*0.7, 0, 0, Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
      continue;
    }
    var col = P.kind === "fertile" ? pal.soil : P.kind === "rock" ? (type==="frost" ? "#8E9AA2" : "#8A6450") : pal.ground2;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(P.x, P.y, P.rx, P.ry, 0, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "rgba(30,26,23,0.7)"; ctx.lineWidth = 1.5; ctx.stroke();
    if (P.kind === "fertile"){
      /* furrows */
      ctx.strokeStyle = "rgba(40,28,16,0.45)"; ctx.lineWidth = 1;
      for (var fu=-2; fu<=2; fu++){
        var fy = P.y + fu*P.ry*0.32, fx = P.rx*Math.sqrt(Math.max(0, 1 - Math.pow(fu*0.32, 2)))*0.85;
        ctx.beginPath(); ctx.moveTo(P.x - fx, fy); ctx.lineTo(P.x + fx, fy); ctx.stroke();
      }
      ctx.fillStyle = pal.leaf2;
      for (var sp=0; sp<4; sp++){ var gx = P.x - P.rx*0.6 + sp*P.rx*0.4; ctx.fillRect(gx, P.y - P.ry*0.2, 1.5, -4); }
    } else if (P.kind === "rock"){
      ctx.fillStyle = "rgba(40,30,24,0.35)";
      for (var rk=0; rk<5; rk++){ ctx.beginPath(); ctx.ellipse(P.x - P.rx*0.6 + rk*P.rx*0.3, P.y + ((rk%2)?3:-3), 4, 2.5, 0, 0, Math.PI*2); ctx.fill(); }
    } else {
      ctx.strokeStyle = "rgba(240,232,200,0.35)"; ctx.lineWidth = 1;
      for (var gr2=0; gr2<6; gr2++){ var ax = P.x - P.rx*0.6 + gr2*P.rx*0.24; ctx.beginPath(); ctx.moveTo(ax, P.y+3); ctx.lineTo(ax+2, P.y-3); ctx.stroke(); }
    }
  }
  {
    var R2 = rng(seed+77);
    ctx.lineWidth = 1.3;
    for (var gt=0; gt<Math.round(W/5); gt++){
      var gx2 = R2()*W, gy2 = horizon + H*0.12 + R2()*(H*0.86 - horizon*0.12);
      ctx.strokeStyle = R2()<0.5 ? "rgba(30,40,20,0.35)" : "rgba(240,230,180,0.30)";
      ctx.beginPath(); ctx.moveTo(gx2, gy2); ctx.lineTo(gx2-2, gy2-5); ctx.moveTo(gx2, gy2); ctx.lineTo(gx2+2.5, gy2-4.5); ctx.stroke();
    }
  }
  grain(ctx, W, H, seed+5, 0.10);
  /* ink frame */
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W-4, H-4);
  ctx.strokeStyle = "rgba(232,214,170,0.8)"; ctx.lineWidth = 1.2; ctx.strokeRect(6, 6, W-12, H-12);
  return c;
}

/* ---------- buildings: illustrated, inked, flat gouache ---------- */
var BW = 120, BH = 120;
function ink(ctx, w){ ctx.strokeStyle = INK; ctx.lineWidth = w || 2.2; ctx.lineJoin = "round"; ctx.lineCap = "round"; }
function shadow(ctx){ ctx.fillStyle = "rgba(30,22,14,0.28)"; ctx.beginPath(); ctx.ellipse(60, 108, 40, 7, 0, 0, Math.PI*2); ctx.fill(); }
function rect(ctx, x, y, w, h, fill){ ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ink(ctx); ctx.strokeRect(x, y, w, h); }
function roof(ctx, x1, x2, yb, yt, fill){ ctx.beginPath(); ctx.moveTo(x1, yb); ctx.lineTo((x1+x2)/2, yt); ctx.lineTo(x2, yb); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ink(ctx); ctx.stroke(); }
function hatch(ctx, x, y, w, h, color){ ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip(); ctx.strokeStyle = color; ctx.lineWidth = 1; for (var i=-h; i<w; i+=5){ ctx.beginPath(); ctx.moveTo(x+i, y+h); ctx.lineTo(x+i+h, y); ctx.stroke(); } ctx.restore(); }
function dome(ctx, cx, by, rx, ry, fill, frost){
  ctx.beginPath(); ctx.moveTo(cx-rx, by); ctx.bezierCurveTo(cx-rx, by-ry*1.35, cx+rx, by-ry*1.35, cx+rx, by); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ink(ctx, 2.2); ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = frost ? "rgba(60,80,100,0.55)" : "rgba(30,50,40,0.5)"; ctx.lineWidth = 1.3;
  for (var i=-2;i<=2;i++){ ctx.beginPath(); ctx.moveTo(cx + i*rx*0.38, by); ctx.quadraticCurveTo(cx + i*rx*0.42, by-ry*0.9, cx + i*rx*0.2, by-ry*1.3); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx-rx, by-ry*0.55); ctx.quadraticCurveTo(cx, by-ry*0.8, cx+rx, by-ry*0.55); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = frost ? "#5E7A6A" : "#3F6B3A";
  for (var p=0;p<5;p++){ ctx.beginPath(); ctx.arc(cx - rx*0.6 + p*rx*0.3, by - 6 - (p%2)*4, 3.2, 0, Math.PI*2); ctx.fill(); }
}

var BUILD = {
  farm: function(ctx, frost){
    shadow(ctx);
    rect(ctx, 16, 100, 88, 8, "#8A6A42");
    dome(ctx, 42, 100, 24, 30, frost ? "#B9D2D6" : "#A9C7A0", frost);
    dome(ctx, 80, 100, 20, 24, frost ? "#C6DADF" : "#B7D0A6", frost);
    rect(ctx, 37, 86, 10, 14, "#6A4A2C");
  },
  solar: function(ctx, frost){
    shadow(ctx);
    if (frost){
      for (var i=0;i<3;i++){ var x = 30 + i*28, h = 50 - Math.abs(i-1)*12;
        ctx.beginPath(); ctx.moveTo(x-10, 102); ctx.lineTo(x-5, 102-h); ctx.lineTo(x+4, 102-h*0.85); ctx.lineTo(x+10, 102); ctx.closePath();
        ctx.fillStyle = i===1 ? "#8FB6D6" : "#A6C6DE"; ctx.fill(); ink(ctx); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x-5, 102-h); ctx.lineTo(x-1, 102); ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.stroke();
      }
      rect(ctx, 18, 100, 84, 7, "#7C8A94");
    } else {
      for (var j=0;j<3;j++){
        var px = 14 + j*32;
        rect(ctx, px+12, 78, 4, 24, "#5A4A3A");
        ctx.beginPath(); ctx.moveTo(px, 80); ctx.lineTo(px+28, 72); ctx.lineTo(px+30, 56); ctx.lineTo(px+2, 64); ctx.closePath();
        ctx.fillStyle = "#2F4A6A"; ctx.fill(); ink(ctx); ctx.stroke();
        ctx.strokeStyle = "rgba(220,200,150,0.6)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px+10, 77); ctx.lineTo(px+12, 61); ctx.moveTo(px+20, 74); ctx.lineTo(px+22, 58); ctx.moveTo(px+1, 72); ctx.lineTo(px+29, 64); ctx.stroke();
      }
    }
  },
  mine: function(ctx){
    shadow(ctx);
    ctx.beginPath(); ctx.moveTo(14, 104); ctx.lineTo(30, 62); ctx.lineTo(70, 50); ctx.lineTo(104, 70); ctx.lineTo(110, 104); ctx.closePath();
    ctx.fillStyle = "#7A5A48"; ctx.fill(); ink(ctx); ctx.stroke();
    hatch(ctx, 14, 50, 96, 54, "rgba(30,22,14,0.25)");
    ctx.beginPath(); ctx.moveTo(44, 104); ctx.lineTo(44, 84); ctx.quadraticCurveTo(60, 68, 76, 84); ctx.lineTo(76, 104); ctx.closePath();
    ctx.fillStyle = "#1C1612"; ctx.fill(); ink(ctx); ctx.stroke();
    /* timber headframe */
    ctx.strokeStyle = "#5A3E28"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(40, 84); ctx.lineTo(50, 30); ctx.lineTo(70, 30); ctx.lineTo(80, 84); ctx.moveTo(46, 56); ctx.lineTo(74, 56); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(60, 30, 6, 0, Math.PI*2); ctx.fillStyle = "#8A7A5A"; ctx.fill(); ctx.stroke();
    rect(ctx, 84, 90, 18, 14, "#6A4A2C");
  },
  habitat: function(ctx){
    shadow(ctx);
    rect(ctx, 22, 66, 40, 38, "#D8C49A"); hatch(ctx, 22, 66, 40, 38, "rgba(90,60,30,0.18)");
    roof(ctx, 16, 68, 68, 42, "#8E4A34");
    rect(ctx, 36, 82, 12, 22, "#5A3E28");
    rect(ctx, 52, 76, 7, 8, "#E7C46A");
    rect(ctx, 64, 76, 36, 28, "#CDB98A");
    roof(ctx, 60, 104, 78, 58, "#7A4030");
    rect(ctx, 76, 86, 10, 18, "#5A3E28");
    ctx.fillStyle = "#B8B0A0"; rect(ctx, 52, 34, 6, 12, "#9A8E7A");
  },
  storehouse: function(ctx){
    shadow(ctx);
    rect(ctx, 20, 58, 80, 46, "#A8763E");
    ctx.strokeStyle = "rgba(40,26,14,0.45)"; ctx.lineWidth = 1.2;
    for (var y=66; y<104; y+=8){ ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(100, y); ctx.stroke(); }
    roof(ctx, 12, 108, 60, 32, "#5E6A5A");
    rect(ctx, 46, 72, 28, 32, "#6A4A2C");
    ctx.beginPath(); ctx.moveTo(46, 72); ctx.lineTo(74, 104); ctx.moveTo(74, 72); ctx.lineTo(46, 104); ink(ctx, 1.6); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(30, 98, 8, 6, 0, 0, Math.PI*2); ctx.fillStyle = "#C9A24A"; ctx.fill(); ink(ctx,1.4); ctx.stroke();
  },
  shipyard: function(ctx){
    shadow(ctx);
    rect(ctx, 14, 96, 92, 8, "#6E6A62");
    ctx.strokeStyle = "#8A6A3A"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(22, 96); ctx.lineTo(22, 30); ctx.lineTo(96, 30); ctx.lineTo(96, 96); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(20, 28, 4, 68);
    ctx.beginPath(); ctx.moveTo(58, 30); ctx.lineTo(58, 44); ctx.strokeStyle = "#3A3028"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, 80); ctx.quadraticCurveTo(60, 50, 90, 78); ctx.lineTo(80, 86); ctx.lineTo(42, 86); ctx.closePath();
    ctx.fillStyle = "#C8B98E"; ctx.fill(); ink(ctx); ctx.stroke();
    ctx.beginPath(); ctx.arc(62, 72, 5, 0, Math.PI*2); ctx.fillStyle = "#4F7F86"; ctx.fill(); ctx.stroke();
    rect(ctx, 26, 86, 68, 4, "#5A4A3A");
  },
  tradeport: function(ctx){
    shadow(ctx);
    rect(ctx, 16, 92, 88, 12, "#7A5A3A");
    ctx.strokeStyle = "rgba(30,22,14,0.4)"; ctx.lineWidth = 1; for (var x=24; x<104; x+=10){ ctx.beginPath(); ctx.moveTo(x, 92); ctx.lineTo(x, 104); ctx.stroke(); }
    rect(ctx, 24, 60, 44, 32, "#CDB98A"); roof(ctx, 18, 74, 62, 44, "#3E6E78");
    rect(ctx, 40, 74, 12, 18, "#5A3E28");
    /* crane */
    ctx.strokeStyle = "#5A3E28"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(84, 92); ctx.lineTo(84, 36); ctx.lineTo(106, 46); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(100, 44); ctx.lineTo(100, 62); ctx.stroke();
    rect(ctx, 94, 62, 12, 10, "#A8763E");
    ctx.beginPath(); ctx.moveTo(70, 92); ctx.lineTo(76, 80); ctx.lineTo(96, 80); ctx.lineTo(92, 92); ctx.closePath(); ctx.fillStyle = "#8E4A34"; ctx.fill(); ink(ctx, 1.6); ctx.stroke();
  },
  garden: function(ctx){
    shadow(ctx);
    rect(ctx, 18, 62, 84, 42, "#B7CDB0");
    roof(ctx, 14, 106, 64, 34, "#9FBFA8");
    ink(ctx, 1.4);
    ctx.beginPath(); ctx.moveTo(60, 34); ctx.lineTo(60, 104); ctx.moveTo(39, 48); ctx.lineTo(39, 104); ctx.moveTo(81, 48); ctx.lineTo(81, 104); ctx.moveTo(18, 82); ctx.lineTo(102, 82); ctx.stroke();
    ctx.fillStyle = "#3F6B3A";
    for (var i=0;i<6;i++){ var gx = 26 + i*13; ctx.beginPath(); ctx.moveTo(gx, 102); ctx.quadraticCurveTo(gx-5, 90, gx, 86); ctx.quadraticCurveTo(gx+5, 90, gx, 102); ctx.fill(); }
    ctx.beginPath(); ctx.arc(60, 32, 4, 0, Math.PI*2); ctx.fillStyle = "#C9A24A"; ctx.fill(); ink(ctx, 1.4); ctx.stroke();
  },
  lattice: function(ctx){
    shadow(ctx);
    ctx.strokeStyle = "#6A5A48"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(44, 104); ctx.lineTo(56, 34); ctx.moveTo(76, 104); ctx.lineTo(64, 34); ctx.stroke();
    ctx.lineWidth = 2;
    for (var y=50; y<100; y+=14){ var t = (y-34)/70, lx = 56 - 12*t, rx = 64 + 12*t; ctx.beginPath(); ctx.moveTo(lx, y); ctx.lineTo(rx + (14/70)*12, y+14); ctx.moveTo(rx, y); ctx.lineTo(lx - (14/70)*12, y+14); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(60, 34); ctx.lineTo(60, 14); ink(ctx, 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(60, 30, 12, Math.PI*1.1, Math.PI*1.9); ctx.strokeStyle = "#B8893E"; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(60, 12, 3.5, 0, Math.PI*2); ctx.fillStyle = "#7FB0C8"; ctx.fill(); ink(ctx, 1.4); ctx.stroke();
  },
  renewer: function(ctx){
    shadow(ctx);
    ctx.beginPath(); ctx.moveTo(22, 104); ctx.quadraticCurveTo(60, 70, 98, 104); ctx.closePath(); ctx.fillStyle = "#6A4E32"; ctx.fill(); ink(ctx); ctx.stroke();
    rect(ctx, 40, 62, 40, 30, "#8A8A6A"); roof(ctx, 34, 86, 64, 48, "#4F7049");
    ctx.strokeStyle = "#3F6B3A"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(60, 48); ctx.quadraticCurveTo(58, 34, 62, 22); ctx.stroke();
    ctx.fillStyle = "#567F3F";
    ctx.beginPath(); ctx.ellipse(52, 30, 8, 4, -0.5, 0, Math.PI*2); ctx.fill(); ink(ctx, 1.2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(70, 24, 8, 4, 0.5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#4A3624"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(30, 100); ctx.quadraticCurveTo(24, 92, 18, 96); ctx.moveTo(90, 100); ctx.quadraticCurveTo(98, 90, 104, 94); ctx.stroke();
  },
  defence: function(ctx){
    shadow(ctx);
    rect(ctx, 30, 70, 60, 34, "#8A8478"); hatch(ctx, 30, 70, 60, 34, "rgba(30,26,23,0.2)");
    rect(ctx, 26, 62, 68, 10, "#6E6A62");
    for (var i=0;i<4;i++){ rect(ctx, 28 + i*17, 54, 10, 9, "#8A8478"); }
    ctx.save(); ctx.translate(60, 50); ctx.rotate(-0.6);
    rect(ctx, -5, -22, 10, 26, "#5A6470"); ctx.restore();
    ctx.beginPath(); ctx.ellipse(60, 44, 26, 8, 0, 0, Math.PI*2); ctx.strokeStyle = "#C8A45A"; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1;
  },
  council: function(ctx){
    shadow(ctx);
    rect(ctx, 18, 60, 84, 44, "#D8C8A4");
    for (var i=0;i<4;i++){ rect(ctx, 24 + i*20, 66, 8, 38, "#EAE0C6"); }
    ctx.beginPath(); ctx.moveTo(12, 62); ctx.lineTo(60, 34); ctx.lineTo(108, 62); ctx.closePath(); ctx.fillStyle = "#8E4A34"; ctx.fill(); ink(ctx); ctx.stroke();
    ctx.beginPath(); ctx.arc(60, 52, 5, 0, Math.PI*2); ctx.fillStyle = "#C9A24A"; ctx.fill(); ink(ctx, 1.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(60, 34); ctx.lineTo(60, 18); ink(ctx, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(60, 18); ctx.lineTo(76, 22); ctx.lineTo(60, 27); ctx.closePath(); ctx.fillStyle = "#5E9A5A"; ctx.fill(); ink(ctx, 1.2); ctx.stroke();
  }
};

function buildingCanvas(id, frost){
  var c = mkCanvas(BW, BH), ctx = c.getContext("2d");
  var f = BUILD[id] || BUILD.habitat;
  f(ctx, frost);
  return c;
}
function scaffoldCanvas(){
  var c = mkCanvas(BW, BH), ctx = c.getContext("2d");
  shadow(ctx);
  ctx.strokeStyle = "#7A5A34"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, 106); ctx.lineTo(22, 40); ctx.moveTo(98, 106); ctx.lineTo(98, 40);
  ctx.moveTo(22, 40); ctx.lineTo(98, 40); ctx.moveTo(22, 72); ctx.lineTo(98, 72);
  ctx.moveTo(22, 72); ctx.lineTo(98, 40); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 1;
  ctx.strokeRect(20.5, 40, 3, 66); 
  /* crane arm */
  ctx.strokeStyle = "#7A5A34"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(98, 40); ctx.lineTo(70, 26); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(74, 28); ctx.lineTo(74, 50); ctx.stroke();
  rect(ctx, 68, 50, 12, 9, "#A8763E");
  return c;
}

/* ---------- layout of plots on the surface ---------- */
function layoutPlots(slots, W, H){
  var ground = [], orbit = [];
  for (var i=0;i<slots.length;i++){ (slots[i].kind === "orbital" ? orbit : ground).push(i); }
  var out = [];
  var n = ground.length;
  var backN = n > 3 ? Math.ceil(n/2) : n;
  var frontN = n - backN;
  function place(list, row){
    var m = list.length; if (!m) return;
    for (var j=0;j<m;j++){
      var x = W * (j + 0.5) / m;
      if (row === 1 && frontN && backN) x += (W / backN) * 0.0;
      var y = row === 0 ? H*0.66 : H*0.87;
      var rx = Math.min(W / Math.max(m, 2) * 0.40, W*0.16) * (row === 0 ? 0.86 : 1);
      out[list[j]] = { idx: list[j], kind: slots[list[j]].kind, x: x, y: y, rx: rx, ry: rx*0.30, scale: row === 0 ? 0.80 : 1.0, row: row };
    }
  }
  place(ground.slice(0, backN), 0);
  place(ground.slice(backN), 1);
  for (var o=0;o<orbit.length;o++){
    var ox = W * (o + 1) / (orbit.length + 1);
    out[orbit[o]] = { idx: orbit[o], kind: "orbital", x: ox, y: H*0.30, rx: Math.min(W*0.11, 46), ry: Math.min(W*0.11, 46)*0.28, scale: 0.62, row: -1 };
  }
  return out;
}

/* ---------- mount ---------- */
var views = [];
var S_ = 1;
function mount(scene, cont, planet, hud, x, y, width, scale){
  S_ = scale || 1;
  var W = Math.max(120, Math.round(width));
  var H = Math.round(W * 0.66);
  var RES = 2;
  var plots = layoutPlots(planet.slots, W, H);
  var key = "surf_" + planet.id + "_" + planet.type + "_" + (planet.variant|0) + "_" + W + "x" + H + "_" + planet.slots.map(function(s){return s.kind[0];}).join("");
  if (!scene.textures.exists(key)){
    var tc = drawTerrain(planet.type, planet.variant|0, planet.name + "|" + planet.id, W*RES, H*RES, plots.map(function(p){ return { kind:p.kind, x:p.x*RES, y:p.y*RES, rx:p.rx*RES, ry:p.ry*RES }; }));
    scene.textures.addCanvas(key, tc);
  }
  var root = scene.add.container(x, y);
  cont.add(root);
  var bg = scene.add.image(0, 0, key).setOrigin(0, 0).setDisplaySize(W, H);
  root.add(bg);
  var frost = planet.type === "frost";
  var items = [];
  var order = plots.slice().sort(function(a,b){ return a.y - b.y; });
  var markers = scene.add.graphics();
  root.add(markers);
  for (var oi=0; oi<order.length; oi++){
    (function(P){
      var slot = planet.slots[P.idx];
      var bs = P.scale * Math.min(1.15, W / 380) * 1.0;
      var holder = scene.add.container(P.x, P.y + P.ry*0.2);
      var bkey = null;
      var spr = scene.add.image(0, 0, "__DEFAULT").setOrigin(0.5, 0.9).setVisible(false);
      var scaf = scene.add.image(0, 0, "__DEFAULT").setOrigin(0.5, 0.9).setVisible(false);
      var skey = "surf_scaffold";
      if (!scene.textures.exists(skey)) scene.textures.addCanvas(skey, scaffoldCanvas());
      scaf.setTexture(skey);
      var clip = scene.add.graphics();
      holder.add(scaf); holder.add(spr);
      root.add(holder);
      /* tap area on the plot */
      var zone = scene.add.zone(P.x, P.y - 14*bs, P.rx*2, P.ry*2 + 60*bs).setOrigin(0.5, 0.5);
      if (planet.owner === "player" && hud && hud.slotClicked){
        zone.setInteractive({ useHandCursor: true });
        zone.on("pointerup", function(ptr){
          if (ptr && ptr.getDistance && ptr.getDistance() > 14) return;
          hud.slotClicked(planet.id, P.idx);
        });
      }
      root.add(zone);
      items.push({ P: P, slot: slot, holder: holder, spr: spr, scaf: scaf, bs: bs, last: "", rise: -1, bkey: bkey });
    })(order[oi]);
  }
  var label = scene.add.text(12, 10, "", { fontFamily: 'Georgia, "Times New Roman", serif', fontSize: Math.round(13*S_) + "px", fontStyle: "italic", color: "#F3EAD2", stroke: "#1E1A17", strokeThickness: 3 });
  root.add(label);
  var view = { root: root, items: items, planet: planet, markers: markers, label: label, W: W, H: H, scene: scene, dead: false };
  views.push(view);
  root.once("destroy", function(){ view.dead = true; var i = views.indexOf(view); if (i >= 0) views.splice(i, 1); });
  updateView(view, 0);
  return { height: H, view: view };
}

function ensureTex(scene, k, maker){ if (!scene.textures.exists(k)) scene.textures.addCanvas(k, maker()); return k; }

function updateView(view, dt){
  if (view.dead || !view.root.active) return;
  var scene = view.scene, planet = view.planet;
  var frost = planet.type === "frost";
  var m = view.markers; m.clear();
  var built = 0, total = planet.slots.length;
  for (var i=0;i<view.items.length;i++){
    var it = view.items[i], s = planet.slots[it.P.idx];
    if (!s) continue;
    var st = s.state || (s.b ? "active" : "empty");
    if (s.b && st !== "queued") built++;
    var sig = st + ":" + s.b;
    if (sig !== it.last){
      var prev = it.last; it.last = sig;
      if (s.b && st !== "queued"){
        var bk = "surf_b_" + s.b + (frost ? "_f" : "");
        ensureTex(scene, bk, (function(id){ return function(){ return buildingCanvas(id, frost); }; })(s.b));
        it.spr.setTexture(bk);
        it.spr.setVisible(true);
        if (prev === "" && st === "active") it.rise = 1; else it.rise = 0;
      } else {
        it.spr.setVisible(false);
      }
    }
    var prog = typeof s.progress === "number" ? Math.max(0, Math.min(1, s.progress)) : 1;
    var target;
    if (!s.b || st === "queued") target = 0;
    else if (st === "building") target = 0.08 + 0.92*prog;
    else target = 1;
    if (it.rise < 0) it.rise = target;
    if (st === "building") it.rise = target;
    else if (it.rise < target) it.rise = Math.min(target, it.rise + dt/1100);
    else if (it.rise > target) it.rise = target;
    var base = it.bs * (BW ? 1 : 1);
    var size = 118 * it.bs * (view.W / 380 < 1 ? Math.max(0.7, view.W/380) : Math.min(1.25, view.W/380));
    if (it.spr.visible){
      var r = it.rise;
      var ease = 1 - Math.pow(1 - r, 2);
      it.spr.setDisplaySize(size, size * Math.max(0.02, ease));
      it.spr.setAlpha(st === "damaged" ? 0.75 : 1);
      it.spr.setTint(st === "damaged" ? 0xE0A090 : 0xFFFFFF);
    }
    var constructing = st === "building" || st === "queued" || st === "repair";
    it.scaf.setVisible(constructing);
    if (constructing){
      it.scaf.setDisplaySize(size*1.05, size*1.05);
      it.scaf.setAlpha(st === "queued" ? 0.55 : 0.9);
    }
    /* empty plot marker: small ink stake with pennant, so empty plots read as buildable */
    if (!s.b && st !== "queued" && planet.owner === "player"){
      var P = it.P;
      m.lineStyle(2, 0x1E1A17, 0.9); m.lineBetween(P.x, P.y + 2, P.x, P.y - 18*it.bs);
      m.fillStyle(P.kind === "fertile" ? 0xD8C27A : 0xE8E0CC, 0.95);
      m.beginPath(); m.moveTo(P.x, P.y - 18*it.bs); m.lineTo(P.x + 12*it.bs, P.y - 14*it.bs); m.lineTo(P.x, P.y - 10*it.bs); m.closePath(); m.fillPath();
      m.lineStyle(1.2, 0x1E1A17, 0.9); m.strokePath();
    }
    if (st === "building" || st === "repair"){
      var P2 = it.P, bw = P2.rx*1.4;
      m.fillStyle(0x1E1A17, 0.7); m.fillRect(P2.x - bw/2, P2.y + P2.ry*0.6, bw, 5);
      m.fillStyle(0xD8C27A, 1); m.fillRect(P2.x - bw/2 + 1, P2.y + P2.ry*0.6 + 1, (bw-2)*prog, 3);
    }
  }
  var txt = planet.name + " \u00B7 surface \u00B7 " + built + "/" + total + " plots built";
  if (view.label.text !== txt) view.label.setText(txt);
}

var lastT = 0;
function tick(time){
  var dt = lastT ? Math.min(100, time - lastT) : 16; lastT = time;
  for (var i=views.length-1;i>=0;i--){ try { updateView(views[i], dt); } catch(e){} }
  window.requestAnimationFrame(tick);
}
if (window.requestAnimationFrame) window.requestAnimationFrame(tick);

window.HCSurface = { mount: mount, views: views, drawTerrain: drawTerrain, buildingCanvas: buildingCanvas };

/* ---------- Freesound music ---------- */
var TRACKS = {
  title: "assets/music-space-travel.m4a",
  menu: "assets/music-space-travel.m4a",
  game: "assets/music-star-walk.m4a",
  results: "assets/music-soft-futuristic.m4a"
};
function trackFor(mood){
  if (mood === "title") return TRACKS.title;
  if (mood === "results" || mood === "ending") return TRACKS.results;
  return TRACKS.game;
}
var M = { ctx: null, gain: null, buffers: {}, current: null, src: null, want: null, vol: 0.6, master: 1, unlocked: false, failed: false, log: [] };
function actx(){
  if (M.ctx) return M.ctx;
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { M.ctx = new AC(); } catch(e){ return null; }
  M.gain = window.__eegReg ? window.__eegReg(M.ctx.createGain()) : M.ctx.createGain(); M.gain.gain.value = 0; M.gain.connect(M.ctx.destination);
  return M.ctx;
}
function load(url, cb){
  if (M.buffers[url]) { cb(M.buffers[url]); return; }
  var ctx = actx(); if (!ctx) { cb(null); return; }
  var xhr = new XMLHttpRequest();
  xhr.open("GET", url, true); xhr.responseType = "arraybuffer";
  xhr.onload = function(){
    if (xhr.status < 200 || xhr.status >= 300) { cb(null); return; }
    var ok = function(buf){ M.buffers[url] = buf; cb(buf); };
    var bad = function(){ cb(null); };
    try {
      var p = ctx.decodeAudioData(xhr.response, ok, bad);
      if (p && p.then) p.then(ok, bad);
    } catch(e){ cb(null); }
  };
  xhr.onerror = function(){ cb(null); };
  try { xhr.send(); } catch(e){ cb(null); }
}
function targetVol(){ return Math.max(0, Math.min(1, M.vol * M.master)) * 0.9; }
function fadeTo(g, v, t){
  if (!M.ctx) return;
  var now = M.ctx.currentTime;
  try { g.gain.cancelScheduledValues(now); } catch(e){}
  g.gain.setValueAtTime(g.gain.value, now);
  g.gain.linearRampToValueAtTime(v, now + t);
}
function stopSrc(entry, t){
  if (!entry) return;
  fadeTo(entry.gain, 0, t);
  try { entry.src.stop(M.ctx.currentTime + t + 0.05); } catch(e){}
}
function startBuf(url, buf){
  if (M.want !== url || !M.ctx) return;
  if (M.current && M.current.url === url) return;
  stopSrc(M.current, 1.2);
  var src = M.ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  var d = buf.duration;
  if (d > 8){ src.loopStart = 0.05; src.loopEnd = d - 0.05; }
  var g = M.ctx.createGain(); g.gain.value = 0;
  src.connect(g); g.connect(M.gain);
  try { src.start(0); } catch(e){}
  fadeTo(g, 1, 1.6);
  M.current = { url: url, src: src, gain: g };
  M.log.push(url);
}
function play(mood){
  var url = trackFor(mood);
  M.want = url;
  if (!actx()) return;
  load(url, function(buf){ if (buf) startBuf(url, buf); });
}
function unlock(){
  var ctx = actx(); if (!ctx) return;
  if (ctx.state !== "running" && ctx.resume) { try { var p = ctx.resume(); if (p && p.then) p.then(null, function(){}); } catch(e){} }
  if (!M.unlocked){
    M.unlocked = true;
    try { var b = ctx.createBuffer(1, 1, 22050); var s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch(e){}
  }
  fadeTo(M.gain, targetVol(), 0.8);
  if (M.want && (!M.current || M.current.url !== M.want)){ var u = M.want; load(u, function(buf){ if (buf) startBuf(u, buf); }); }
}
var evs = ["touchstart","touchend","mousedown","pointerup","keydown"];
for (var ei=0; ei<evs.length; ei++){ window.addEventListener(evs[ei], unlock, true); }
document.addEventListener("visibilitychange", function(){
  if (!M.ctx) return;
  try { if (document.hidden) { M.ctx.suspend && M.ctx.suspend(); } else { M.ctx.resume && M.ctx.resume(); } } catch(e){}
});
function readSettings(){
  try {
    var hc = window.__hc;
    if (hc && hc.settings){
      if (typeof hc.settings.music === "number") M.vol = hc.settings.music;
      if (typeof hc.settings.master === "number") M.master = hc.settings.master;
    }
  } catch(e){}
}
setInterval(function(){ readSettings(); if (M.gain && M.unlocked){ var tv = targetVol(); if (Math.abs(M.gain.gain.value - tv) > 0.01) fadeTo(M.gain, tv, 0.2); } }, 500);

function setVolumes(e){ if (!e) return; if (typeof e.music === "number") M.vol = e.music; if (typeof e.master === "number") M.master = e.master; if (M.gain && M.unlocked) fadeTo(M.gain, targetVol(), 0.15); }
window.HCMusic = { setVolumes: setVolumes, play: play, state: M, unlock: unlock, trackFor: trackFor };
})();
