// ===== Kreslenie: izometrická mapa so spritmi =====
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let dpr = 1, VW = 0, VH = 0;
const cam = { x: 0, y: 0, z: 1 };
let HIT = [];          // čo je kde na obrazovke (na ťukanie), poradie = poradie kreslenia
let NOW = 0;           // čas animácií (s)

// plátno najviac 2× (3× na iPhone bolo 2× pomalšie, rozdiel nevidno)
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); VW = innerWidth; VH = innerHeight;
  cv.width = VW * dpr; cv.height = VH * dpr; cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
}
addEventListener('resize', () => { resize(); clampCam(); });
resize();

const toScreen = (x, y) => [(isoX(x, y) - cam.x) * cam.z, (isoY(x, y) - cam.y) * cam.z];
const toWorld = (sx, sy) => unIso(sx / cam.z + cam.x, sy / cam.z + cam.y);
function centerCam(x, y) { cam.x = isoX(x, y) - VW / 2 / cam.z; cam.y = isoY(x, y) - VH / 2 / cam.z; clampCam(); }
function clampCam() {
  if (!S) return;
  const m = 200;
  cam.x = CL(cam.x, -S.mh * TW / 2 - m, S.mw * TW / 2 - VW / cam.z + m);
  cam.y = CL(cam.y, -m - 60, (S.mw + S.mh) * TH / 2 - VH / cam.z + m + 120);
}

function diamond(x, y, w, h) {   // obrys políčok v dlaždicových súradniciach
  ctx.beginPath();
  ctx.moveTo(isoX(x, y), isoY(x, y)); ctx.lineTo(isoX(x + w, y), isoY(x + w, y));
  ctx.lineTo(isoX(x + w, y + h), isoY(x + w, y + h)); ctx.lineTo(isoX(x, y + h), isoY(x, y + h)); ctx.closePath();
}
function bar(x, y, w, p, col) {
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  ctx.fillStyle = col || '#f2c53d'; ctx.fillRect(x - w / 2, y, w * CL(p, 0, 1), 4);
}

// ---------- jednotlivé objekty ----------
function nodeSprite(n) { const d = NODE[n.t]; return spr(d.imgs[n.v % d.imgs.length], Math.round(TW * d.w)); }
function drawNode(n) {
  const im = nodeSprite(n); if (!im) return;
  const sx = isoX(n.x + .5, n.y + .5), sy = isoY(n.x + .5, n.y + .5) + 7;
  const x0 = sx - im.dw / 2, y0 = sy - im.dh;
  ctx.drawImage(im, x0, y0, im.dw, im.dh);
  HIT.push({ o: n, x0, y0, x1: x0 + im.dw, y1: sy });
}
function bldSprite(b) { const d = BLD[b.type]; return spr(d.imgs[b.v % d.imgs.length], Math.round(d.s * TW * d.w)); }
function drawBld(b) {
  const d = BLD[b.type], im = bldSprite(b); if (!im) return;
  const sx = isoX(b.x + d.s, b.y + d.s), sy = isoY(b.x + d.s, b.y + d.s) + 4;
  const x0 = sx - im.dw / 2, y0 = sy - im.dh;
  if (b.done < 1) {
    // rozostavaná: priesvitný obrys + vyrastá od zeme
    ctx.globalAlpha = .28; ctx.drawImage(im, x0, y0, im.dw, im.dh); ctx.globalAlpha = 1;
    const p = .12 + .88 * b.done, hh = im.dh * p;
    ctx.drawImage(im, 0, im.height * (1 - p), im.width, im.height * p, x0, sy - hh, im.dw, hh);
  } else ctx.drawImage(im, x0, y0, im.dw, im.dh);
  // vlajka hráča
  if (b.done >= 1 && (d.s > 1 || d.arrows) && !d.walk) flag(sx + im.dw * .02, y0 + im.dh * (b.type === 'tc' ? .06 : .1), S.pl[b.o].col);
  HIT.push({ o: b, x0, y0, x1: x0 + im.dw, y1: sy });
  if (b.done < 1) bar(sx, y0 - 4, Math.min(60, im.dw * .5), b.done);
  else if (b.q > 0) bar(sx, y0 - 4, 50, b.qt / VIL.time, '#7fd35a');
  else if (b.pq && b.pq.length) bar(sx, y0 - 4, 50, b.qt / ANIMAL[b.pq[0]].time, '#7fd35a');
  else if (b.uq && b.uq.length) bar(sx, y0 - 4, 50, (b.qt || 0) / UNIT[b.uq[0]].time, '#7fd35a');
  if (b.dmg > 0 && b.done >= 1) bar(sx, y0 - 18, Math.min(60, Math.max(30, im.dw * .5)), bldHp(b) / bldMax(b), b.o === 0 ? '#7fd35a' : '#d84a3a');
  if (b.rs && b.done >= 1) bar(sx, y0 - 11, 50, b.rt / (b.rs === 'age' ? AGE_UP[plOf(b.o).age + 1].time : TECH[b.rs].time), '#5ab0f2');
}
function flag(x, y, col) {
  ctx.strokeStyle = '#3b2814'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 18); ctx.stroke();
  const w = Math.sin(NOW * 5 + x) * 1.5;
  ctx.fillStyle = col; ctx.beginPath();
  ctx.moveTo(x, y - 18); ctx.quadraticCurveTo(x + 6, y - 19 + w, x + 12, y - 16 + w);
  ctx.lineTo(x + 12, y - 10 + w); ctx.quadraticCurveTo(x + 6, y - 13 + w, x, y - 11); ctx.fill();
}
function drawFarm(b) {   // farma je plochá – kreslí sa pod všetko
  const im = bldSprite(b); if (!im) return;
  const s = BLD.farm.s, sx = isoX(b.x + s / 2, b.y + s / 2), sy = isoY(b.x + s / 2, b.y + s / 2);
  ctx.globalAlpha = b.done < 1 ? .35 + .5 * b.done : 1;
  ctx.drawImage(im, sx - im.dw / 2, sy - im.dh / 2, im.dw, im.dh);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = S.pl[b.o].col; ctx.globalAlpha = .55; ctx.lineWidth = 1.5; diamond(b.x + .08, b.y + .08, s - .16, s - .16); ctx.stroke(); ctx.globalAlpha = 1;
  HIT.push({ o: b, x0: sx - im.dw / 2, y0: sy - im.dh / 2, x1: sx + im.dw / 2, y1: sy + im.dh / 2 });
  if (b.done < 1) bar(sx, sy - 8, 40, b.done);
  else if (b.dmg > 0) bar(sx, sy - 8, 40, bldHp(b) / bldMax(b), b.o === 0 ? '#7fd35a' : '#d84a3a');
}

const VH_PX = 40;    // výška osadníka v bodoch
const VIL_FOOT = { stand: .57, walk: .46, carry: .48, chop: .5 };  // stred chodidiel v obrázku (0–1 zľava)
const VIL_HIP = .63;   // kde začínajú nohy (podiel výšky obrázka)
const STEP_LEN = .5;   // dĺžka kroku v dlaždiciach
// vojak: stojí / kráča (striedanie 2 obrázkov) / útočí; výška podľa pózy (obrázky majú rôznu mierku)
function drawMil(u, selected) {
  const d = UNIT[u.k], sx = isoX(u.x, u.y), sy = isoY(u.x, u.y) + 2;
  // útok: lukostrelec mieri stále, pešiak a jazdec sa rozmachujú okolo úderu
  const atk = u.working && (u.k === 'archer' || S.time - (u.hitT || -9) < .35 || (u.at || 0) > d.rof - .25);
  const pose = atk ? 'attack' : u.moving ? (Math.floor(((u.wp || 0) / (u.k === 'cav' ? .7 : .45))) % 2 ? 'walk' : 'stand') : 'stand';
  const base = IMG[u.k + '_' + pose]; if (!base) return;
  const [fr, fx] = d.pose[pose], ih = d.h / fr, im = unitSpr(u.k + '_' + pose, u.o, Math.round(base.width * ih / base.height)); if (!im) return;
  const rw = u.k === 'cav' ? 20 : 10;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(sx, sy, rw, rw * .4, 0, 0, 7); ctx.fill();
  if (selected) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(sx, sy, rw + 3, rw * .4 + 2, 0, 0, 7); ctx.stroke(); }
  ctx.save(); ctx.translate(sx, sy); ctx.scale(u.dir < 0 ? -1 : 1, 1);
  ctx.drawImage(im, -fx * im.dw, -im.dh, im.dw, im.dh); ctx.restore();
  // malý pásik farby hráča nad hlavou nepriateľa nie je treba – tunika je prefarbená
  const hw = u.k === 'cav' ? 22 : 13;
  HIT.push({ o: u, x0: sx - hw, y0: sy - d.h - 4, x1: sx + hw, y1: sy + 5, unit: 1 });
  if (selected || u.hp < maxHp(u)) bar(sx, sy - d.h - 9, u.k === 'cav' ? 30 : 22, u.hp / maxHp(u), u.o === 0 ? '#7fd35a' : '#d84a3a');
}
function drawUnit(u, selected) {
  if (u.k === 'exp') return drawExp(u, selected);
  if (u.k && UNIT[u.k]) return drawMil(u, selected);
  const sx = isoX(u.x, u.y), sy = isoY(u.x, u.y) + 2;
  let pose = 'stand', rot = 0, bob = 0, legs = 1, walking = false;
  const t = NOW + u.anim;
  if (u.moving) {
    walking = true; pose = u.carry ? 'carry' : 'walk';
    const s = Math.sin((u.wp || 0) / STEP_LEN * Math.PI), a = Math.abs(s);
    legs = .6 + .4 * a;           // nohy od seba ↔ pri sebe
    bob = (1 - a) * 1.7;           // keď nohy prechádzajú popod telo, telo je najvyššie
    rot = .045 + s * .03;          // náklon dopredu + jemné kývanie do strán
  }
  else if (u.working) { pose = 'chop'; rot = Math.sin(t * 7) * .13; bob = Math.max(0, Math.sin(t * 7)) * 1; }
  else if (u.carry) pose = 'carry';
  const base = IMG['vil_' + pose]; if (!base) return;
  const im = vilSpr(pose, u.o, Math.round(base.width * VH_PX / base.height));
  const shw = walking ? 7 + 1.5 * legs : 8;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(sx, sy, shw, 3.5, 0, 0, 7); ctx.fill();
  if (selected) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(sx, sy, 11, 5, 0, 0, 7); ctx.stroke(); }
  const fx = VIL_FOOT[pose] * im.dw;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(u.dir < 0 ? -1 : 1, 1);
  if (walking) {
    const hy = im.dh * (1 - VIL_HIP), srcH = Math.round(im.height * VIL_HIP);   // hy = výška nôh
    // nohy: od bedier po zem, zúžené okolo chodidiel (krok)
    ctx.save(); ctx.scale(legs, 1);
    ctx.drawImage(im, 0, srcH, im.width, im.height - srcH, -fx, -hy - bob, im.dw, hy + bob);
    ctx.restore();
    // trup: nad bedrami, zdvihnutý a naklonený
    const th = (srcH + 1) / im.height * im.dh;
    ctx.translate(0, -hy - bob); ctx.rotate(rot);
    ctx.drawImage(im, 0, 0, im.width, srcH + 1, -fx, -im.dh * VIL_HIP, im.dw, th);
  } else {
    ctx.translate(0, -bob); ctx.rotate(rot);
    ctx.drawImage(im, -fx, -im.dh, im.dw, im.dh);
  }
  ctx.restore();
  HIT.push({ o: u, x0: sx - 13, y0: sy - VH_PX - 4, x1: sx + 13, y1: sy + 5, unit: 1 });
  if (u.hp < VIL.hp) bar(sx, sy - VH_PX - 9, 22, u.hp / VIL.hp, '#d84a3a');
}
// prieskumník: 3 obrázky (stojí, kráča, útočí), farba hráča = krúžok pod ním a pásik nad ním
const EXP_FOOT = { stand: .5, walk: .5, attack: .36 };
function drawExp(u, selected) {
  const sx = isoX(u.x, u.y), sy = isoY(u.x, u.y) + 2, t = NOW + u.anim;
  const pose = u.working ? 'attack' : u.moving ? (Math.floor(((u.wp || 0) / .45)) % 2 ? 'walk' : 'stand') : 'stand';
  const base = IMG['exp_' + pose]; if (!base) return;
  const h = EXP.h * (pose === 'attack' ? .95 : 1), im = spr('exp_' + pose, Math.round(base.width * h / base.height)); if (!im) return;
  const bob = u.moving ? Math.abs(Math.sin((u.wp || 0) / .45 * Math.PI)) * 1.5 : u.working ? Math.max(0, Math.sin(t * 6)) * 1.2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(sx, sy, 9, 4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = S.pl[u.o].col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, 10, 4.5, 0, 0, 7); ctx.stroke();
  if (selected) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(sx, sy, 13, 6, 0, 0, 7); ctx.stroke(); }
  ctx.save(); ctx.translate(sx, sy - bob); ctx.scale(u.dir < 0 ? -1 : 1, 1);
  ctx.drawImage(im, -EXP_FOOT[pose] * im.dw, -im.dh, im.dw, im.dh); ctx.restore();
  ctx.fillStyle = S.pl[u.o].col; ctx.fillRect(sx - 6, sy - EXP.h - 6, 12, 3);
  HIT.push({ o: u, x0: sx - 14, y0: sy - EXP.h - 4, x1: sx + 14, y1: sy + 5, unit: 1 });
  if (selected || u.hp < EXP.hp) bar(sx, sy - EXP.h - 12, 26, u.hp / EXP.hp, '#7fd35a');
}
// padlá jednotka – leží CORPSE sekúnd, na konci pomaly zmizne
const DEAD_W = { vil: 52 };   // šírka ležiaceho tela v bodoch (osadník stojaci má 40 na výšku); vojaci: UNIT[k].dead
function drawCorpse(c) {
  const base = IMG[c.k + '_dead']; if (!base) return;
  const w = UNIT[c.k] ? UNIT[c.k].dead : DEAD_W[c.k] || 44, im = c.k === 'vil' ? vilSpr('dead', c.o, w) : unitSpr(c.k + '_dead', c.o, w); if (!im) return;
  const sx = isoX(c.x, c.y), sy = isoY(c.x, c.y) + 3, left = CORPSE - (S.time - c.t);
  ctx.globalAlpha = CL(left / 4, 0, 1);
  ctx.save(); ctx.translate(sx, sy); ctx.scale(c.dir < 0 ? -1 : 1, 1);
  ctx.drawImage(im, -im.dw / 2, -im.dh, im.dw, im.dh); ctx.restore();
  ctx.globalAlpha = 1;
}
// poklad
function drawTreasure(t, selected) {
  const sx = isoX(t.x, t.y), sy = isoY(t.x, t.y) + 6, im = spr('treasure' + t.v, 58); if (!im) return;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(sx, sy - 3, 22, 7, 0, 0, 7); ctx.fill();
  if (selected) { ctx.strokeStyle = '#f2c53d'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(sx, sy - 3, 26, 9, 0, 0, 7); ctx.stroke(); }
  ctx.drawImage(im, sx - im.dw / 2, sy - im.dh, im.dw, im.dh);
  HIT.push({ o: t, x0: sx - 25, y0: sy - im.dh, x1: sx + 25, y1: sy + 4, unit: 1 });
}
// hmla vojny: neobjavené = čierne, objavené ale teraz nevidíš = stmavené
// (1 bod = 1 políčko v malom obrázku, ktorý sa natočí do izometrie – rovnaký vzhľad, ale jedno kreslenie namiesto tisícov)
let FOGC = null;
function fogPaint() {
  if (!FOG) return;
  if (!FOGC || FOGC.width !== S.mw || FOGC.height !== S.mh) { FOGC = document.createElement('canvas'); FOGC.width = S.mw; FOGC.height = S.mh; FOGC.c = FOGC.getContext('2d'); FOGC.d = FOGC.c.createImageData(S.mw, S.mh); }
  const p = FOGC.d.data;
  for (let i = 0, n = FOG.length; i < n; i++) {
    const k = i * 4;
    if (!FOG[i]) { p[k] = 7; p[k + 1] = 9; p[k + 2] = 10; p[k + 3] = 255; }
    else if (!VIS[i]) { p[k] = 8; p[k + 1] = 10; p[k + 2] = 6; p[k + 3] = 107; }
    else p[k + 3] = 0;
  }
  FOGC.c.putImageData(FOGC.d, 0, 0);
}
function drawFog() {
  if (!FOG || !FOGC) return;
  ctx.save(); ctx.transform(TW / 2, TH / 2, -TW / 2, TH / 2, 0, 0);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(FOGC, 0, 0); ctx.restore();
}

// zviera: stojí / kráča (striedanie 2 obrázkov) / zabité
function drawAnimal(a, selected) {
  const d = ANIMAL[a.an], sx = isoX(a.x, a.y), sy = isoY(a.x, a.y) + 2;
  const name = a.an + (a.dead ? '_dead' : a.atk && Math.floor((NOW + a.anim) * 3) % 2 ? '_attack' : a.moving && Math.floor((NOW + a.anim) * (a.fl > 0 ? 7 : 4)) % 2 ? '_walk' : '_stand');
  const base = IMG[name]; if (!base) return;
  const h = a.dead ? d.h * .55 : d.h, w = Math.round(base.width * h / base.height), im = spr(name, w); if (!im) return;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx, sy, w * .32, w * .1, 0, 0, 7); ctx.fill();
  if (selected) { ctx.strokeStyle = a.o === 0 ? '#fff' : a.o > 0 ? S.pl[a.o].col : '#f2c53d'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(sx, sy, w * .4, w * .14, 0, 0, 7); ctx.stroke(); }
  ctx.save(); ctx.translate(sx, sy); ctx.scale(a.dir < 0 ? -1 : 1, 1);
  ctx.drawImage(im, -im.dw / 2, -im.dh + (a.dead ? 3 : 1), im.dw, im.dh); ctx.restore();
  // domáce zviera: malý pásik farby hráča (komu patrí)
  if (!a.dead && a.o >= 0) { ctx.fillStyle = S.pl[a.o].col; ctx.fillRect(sx - 5, sy - im.dh - 4, 10, 3); }
  HIT.push({ o: a, x0: sx - Math.max(14, w / 2), y0: sy - im.dh - 4, x1: sx + Math.max(14, w / 2), y1: sy + 5, unit: 1 });
  if (selected && !d.wild && !a.dead) bar(sx, sy - im.dh - 10, 26, a.food / d.max, '#e9a35a');
  else if (selected && a.dead) bar(sx, sy - im.dh - 8, 26, a.food / d.food, '#e9a35a');
  else if (selected && a.hp < d.hp) bar(sx, sy - im.dh - 8, 26, a.hp / d.hp, '#d84a3a');
}

// ---------- celý snímok ----------
function draw() {
  NOW = performance.now() / 1000;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#1d2b14'; ctx.fillRect(0, 0, VW, VH);
  if (!S) return;
  ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, -cam.x * cam.z * dpr, -cam.y * cam.z * dpr);
  HIT = [];
  // viditeľný výsek mapy
  const c = [toWorld(0, 0), toWorld(VW, 0), toWorld(0, VH), toWorld(VW, VH)];
  const x0 = Math.max(0, Math.floor(Math.min(...c.map(p => p.x))) - 2), x1 = Math.min(S.mw - 1, Math.ceil(Math.max(...c.map(p => p.x))) + 2);
  const y0 = Math.max(0, Math.floor(Math.min(...c.map(p => p.y))) - 2), y1 = Math.min(S.mh - 1, Math.ceil(Math.max(...c.map(p => p.y))) + 4);
  const vx0 = cam.x - TW * 3, vx1 = cam.x + VW / cam.z + TW * 3, vy0 = cam.y - TH * 2, vy1 = cam.y + VH / cam.z + TH * 8;
  const onScr = (x, y) => { const X = isoX(x, y), Y = isoY(x, y); return X > vx0 && X < vx1 && Y > vy0 && Y < vy1; };
  // tráva
  const gw = TW + 2;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!onScr(x + .5, y + .5)) continue;
    const im = spr('grass' + (S.ground[x + y * S.mw] + 1), gw);
    if (im) ctx.drawImage(im, isoX(x, y) - gw / 2, isoY(x, y) - 1, im.dw, im.dh);
  }
  if (SET.grid) { ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = .5; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (onScr(x + .5, y + .5)) { diamond(x, y, 1, 1); ctx.stroke(); } }
  // farmy (ploché)
  for (const b of S.blds) if (BLD[b.type].walk && onScr(b.x + 1, b.y + 1) && (b.o === 0 || seen(b.x + 1, b.y + 1))) drawFarm(b);
  // výber pod objektmi
  const selObj = UI.sel.obj ? BYID.get(UI.sel.obj) : null;
  if (selObj && !selObj.task && !selObj.an && !selObj.tr) {
    const s = selObj.type ? BLD[selObj.type].s : 1;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; diamond(selObj.x, selObj.y, s, s); ctx.stroke();
  }
  // zoradenie podľa hĺbky
  const list = [];
  for (const n of S.nodes) if (n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && onScr(n.x + .5, n.y + .5) && seen(n.x, n.y)) list.push([n.x + n.y + 1, 0, n]);
  for (const b of S.blds) if (!BLD[b.type].walk) { const s = BLD[b.type].s; if (onScr(b.x + s / 2, b.y + s / 2) && (b.o === 0 || seen(b.x + s / 2, b.y + s / 2))) list.push([b.x + b.y + s, 1, b]); }
  const selU = new Set(UI.sel.units);
  for (const u of S.units) if (onScr(u.x, u.y) && !u.down && !u.gar && (u.o === 0 || visible(u.x, u.y))) list.push([u.x + u.y, 2, u]);
  for (const a of S.anim) if (onScr(a.x, a.y) && (a.o === 0 || visible(a.x, a.y))) list.push([a.x + a.y - (a.dead ? .3 : 0), 3, a]);
  for (const t of S.tr) if (onScr(t.x, t.y) && seen(t.x, t.y)) list.push([t.x + t.y - .2, 4, t]);
  if (S.dead) for (const c of S.dead) if (onScr(c.x, c.y) && (c.o === 0 || visible(c.x, c.y))) list.push([c.x + c.y - .4, 5, c]);
  list.sort((a, b) => a[0] - b[0]);
  const selId = UI.sel.obj;
  for (const [, k, o] of list) k === 0 ? drawNode(o) : k === 1 ? drawBld(o) : k === 2 ? drawUnit(o, selU.has(o.id)) : k === 3 ? drawAnimal(o, o.id === selId) : k === 4 ? drawTreasure(o, o.id === selId) : drawCorpse(o);
  drawFog();
  // zhromaždisko vybraného centra mesta (alebo pri jeho nastavovaní)
  const rtc = UI.rally ? BYID.get(UI.rally) : (selObj && (selObj.type === 'tc' || (selObj.type && BLD[selObj.type].trains)) && selObj.o === 0 ? selObj : null);
  if (rtc && rtc.rally) drawRally(rtc);
  drawFloats();
  // stavebný ťah (duch budovy) – navrchu, aby bol vždy vidieť
  if (UI.place) drawGhost();
  // ukazovateľ cieľa príkazu
  if (UI.ping && NOW - UI.ping.t < .6) {
    const p = UI.ping, a = 1 - (NOW - p.t) / .6;
    ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2; ctx.beginPath();
    ctx.ellipse(isoX(p.x, p.y), isoY(p.x, p.y), 14 * (1.4 - a * .4), 7 * (1.4 - a * .4), 0, 0, 7); ctx.stroke();
  }
}
function rallyPoint(b) {
  const r = b.rally; if (!r) return null;
  if (r.id) { const t = BYID.get(r.id); if (!t) return null; const s = t.type ? BLD[t.type].s : 1; return [t.x + s / 2, t.y + s / 2]; }
  return [r.x, r.y];
}
function drawRally(b) {
  const p = rallyPoint(b); if (!p) return;
  const s = BLD[b.type].s, ax = isoX(b.x + s / 2, b.y + s / 2), ay = isoY(b.x + s / 2, b.y + s / 2), x = isoX(p[0], p[1]), y = isoY(p[0], p[1]);
  ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
  flag(x - 1, y + 2, S.pl[b.o].col);
}
// „+5“ s ikonkou suroviny – stúpa a mizne
function drawFloats() {
  const now = performance.now() / 1000;
  while (FLOATS.length && now - FLOATS[0].t > 1.2) FLOATS.shift();
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (const f of FLOATS) {
    const a = (now - f.t) / 1.2, x = isoX(f.x, f.y), y = isoY(f.x, f.y) - VH_PX - 6 - a * 22;
    ctx.globalAlpha = a < .7 ? 1 : (1 - a) / .3;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText('+' + f.n, x + 2, y); ctx.fillStyle = '#fff6d0'; ctx.fillText('+' + f.n, x + 2, y);
    const im = spr(f.ic || RES[f.k].icon, 14); if (im) ctx.drawImage(im, x + 3, y - 7, 14, 14);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'start';
}
function drawGhost() {
  const p = UI.place, d = BLD[p.type], ok = canPlace(p.type, p.x, p.y);
  ctx.fillStyle = ok ? 'rgba(90,220,90,.35)' : 'rgba(230,60,50,.4)';
  diamond(p.x, p.y, d.s, d.s); ctx.fill();
  const im = bldSprite({ type: p.type, v: 0 }); if (!im) return;
  ctx.globalAlpha = .6;
  if (d.walk) { const sx = isoX(p.x + d.s / 2, p.y + d.s / 2), sy = isoY(p.x + d.s / 2, p.y + d.s / 2); ctx.drawImage(im, sx - im.dw / 2, sy - im.dh / 2, im.dw, im.dh); }
  else { const sx = isoX(p.x + d.s, p.y + d.s), sy = isoY(p.x + d.s, p.y + d.s) + 4; ctx.drawImage(im, sx - im.dw / 2, sy - im.dh, im.dw, im.dh); }
  ctx.globalAlpha = 1;
}
