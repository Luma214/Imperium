// ===== Objavovanie: hmla vojny, prieskumník, poklady so strážcami, boj =====

// ---------- hmla vojny (len pre teba, hráča 0) ----------
// FOG = objavené (1) / neobjavené (0), VIS = práve vidíš (1)
let FOG = null, VIS = null;
function fogInit() {
  const N = S.mw * S.mh; FOG = new Uint8Array(N); VIS = new Uint8Array(N);
  if (S.fog && S.fog.length === N) for (let i = 0; i < N; i++) FOG[i] = S.fog.charCodeAt(i) === 49 ? 1 : 0;
  fogUpdate();
}
function fogSave() { if (FOG) { let s = ''; for (let i = 0; i < FOG.length; i += 4096) s += String.fromCharCode.apply(null, Array.from(FOG.subarray(i, i + 4096), v => v ? 49 : 48)); S.fog = s; } }
function reveal(cx, cy, r) {
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(S.mw - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(S.mh - 1, Math.ceil(cy + r)), r2 = r * r;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = x + .5 - cx, dy = y + .5 - cy; if (dx * dx + dy * dy <= r2) { const i = x + y * S.mw; VIS[i] = 1; FOG[i] = 1; } }
}
function fogUpdate() {
  if (!FOG) return;
  VIS.fill(0);
  for (const u of S.units) if (u.o === 0 && !u.down && !u.gar) reveal(u.x, u.y, losOf(u));
  for (const b of S.blds) if (b.o === 0) { const s = BLD[b.type].s; reveal(b.x + s / 2, b.y + s / 2, (b.type === 'tc' ? LOS.tc : BLD[b.type].los || LOS.bld) * (b.done >= 1 ? 1 : .6) + s / 2); }
  for (const a of S.anim) if (a.o === 0 && !a.dead) reveal(a.x, a.y, 3);
  if (window.fogPaint) fogPaint();
}
const fogI = (x, y) => Math.floor(x) + Math.floor(y) * S.mw;
const seen = (x, y) => !FOG || (inMap(Math.floor(x), Math.floor(y)) && FOG[fogI(x, y)] === 1);
const visible = (x, y) => !VIS || (inMap(Math.floor(x), Math.floor(y)) && VIS[fogI(x, y)] === 1);

// ---------- poklady ----------
function addTreasure(lvl, x, y) {
  const d = TREAS[lvl], k = PICK(['f', 'w', 'g', 'g', 's']);
  const t = { id: S.id++, tr: 1, lvl, v: RI(1, 4), x: x + .5, y: y + .5, k, n: Math.round(R(d.n[0], d.n[1]) / 5) * 5 };
  S.tr.push(t); BYID.set(t.id, t);
  d.guards.forEach((g, i) => {
    const an = i / d.guards.length * 6.28 + R(-.3, .3), f = nearFree(Math.round(x + Math.cos(an) * 1.6), Math.round(y + Math.sin(an) * 1.6), 3);
    if (!f) return;
    const a = addAnimal(g, f[0] + .5, f[1] + .5, -1, 0); a.trs = t.id; a.hx = a.x; a.hy = a.y;
  });
  return t;
}
function removeTreasure(t) { const i = S.tr.indexOf(t); if (i >= 0) S.tr.splice(i, 1); BYID.delete(t.id); }
const guardsOf = t => S.anim.filter(a => a.trs === t.id && !a.dead);
function spawnTreasures(bases) {
  const mw = S.mw, mh = S.mh, free = (x, y) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!walk(x + i, y + j) || G[x + i + (y + j) * mw]) return false; return true; };
  // poklad nesmie byť pri bani, lome ani kríkoch – strážcovia by napádali zberačov
  const okAt = (x, y, near) => free(x, y) && S.tr.every(t => D(t.x, t.y, x, y) > 9) && bases.every(([bx, by]) => D(x, y, bx + 1, by + 1) > near) &&
    S.nodes.every(n => (!NODE[n.t].inf && n.t !== 'berry') || D(n.x, n.y, x, y) > 8);
  // pri každej základni rovnako: 1 slabší poklad bližšie, 1 silnejší ďalej
  bases.forEach(([x, y]) => {
    const dx = x < mw / 2 ? 1 : -1, dy = y < mh / 2 ? 1 : -1, cx = x + 1, cy = y + 1;
    for (const [lvl, ox, oy] of [[1, 4, 14], [3, 17, 8]]) {
      for (let k = 0; k < 120; k++) { const sp = 3 + k / 20, tx = Math.round(cx + dx * ox + R(-sp, sp)), ty = Math.round(cy + dy * oy + R(-sp, sp)); if (inMap(tx, ty) && okAt(tx, ty, 11)) { addTreasure(lvl, tx, ty); break; } }
    }
  });
  // ďalšie po mape: čím ďalej od základní, tým bohatšie
  const n = Math.round(mw * mh / 900);
  for (let i = 0, k = 0; i < n && k < 600; k++) {
    const x = RI(4, mw - 5), y = RI(4, mh - 5);
    if (!okAt(x, y, 16)) continue;
    const dist = Math.min(...bases.map(([bx, by]) => D(x, y, bx, by)));
    addTreasure(CL(Math.floor(dist / 14) + RI(0, 1), 1, 4), x, y); i++;
  }
}
function takeTreasure(u, t) {
  gain(u.o, t.k, t.n);
  if (u.o === 0) {
    addFloat(u, t.n, t.k);
    msg('Poklad: +' + t.n + ' ' + RES[t.k].name);
  }
  ev('treasure', { o: u.o, k: t.k, n: t.n });
  removeTreasure(t);
}

// ---------- životy a boj ----------
const maxHp = u => u.k === 'exp' ? EXP.hp : u.k ? uStat(u.o, u.k).hp : VIL.hp;
const losOf = u => u.k === 'exp' ? EXP.los : u.k ? UNIT[u.k].los : LOS.vil;
function damageUnit(u, dmg, from) {
  if (u.down || u.gar || !BYID.has(u.id)) return;
  u.hp -= dmg; u.hurt = S.time;
  alarm(u.o, from);
  // prieskumník sa bráni sám, ak práve nič nerobí (nie proti budove)
  // bot: bráni sa aj pri prieskume (nie pri ústupe)
  if (u.k === 'exp' && from && !from.type && from.o !== u.o && (u.task === 'idle' || u.task === 'treasure' || (u.o !== 0 && u.task === 'move' && !u.ret))) { u.task = 'attack'; u.tgt = from.id; u.man = 0; u.path = null; u.pk = null; }
  if (u.hp > 0) { retaliate(u, from); return; }
  if (u.k === 'exp') {
    u.hp = 0; u.down = EXP.revive; u.task = 'idle'; u.path = null;
    if (u.o === 0) msg('Prieskumník padol – vráti sa do centra o ' + EXP.revive + ' s');
    return;
  }
  const i = S.units.indexOf(u); if (i >= 0) S.units.splice(i, 1);
  BYID.delete(u.id);
  // telo ostane chvíľu ležať (v0.6)
  (S.dead || (S.dead = [])).push({ k: u.k || 'vil', o: u.o, x: u.x, y: u.y, dir: u.dir || 1, t: S.time });
  if (u.o === 0) { S.stats.lost = (S.stats.lost || 0) + 1; msg(nameOf(u) + ' padol!'); }
  else if (from && from.o === 0) S.stats.kills = (S.stats.kills || 0) + 1;
  ev('kill', { o: from && from.o !== undefined ? from.o : -1, vo: u.o, k: u.k || 'vil' });
}
// strážca pokladu: napadne každého pri poklade, prenasleduje len kúsok
function guardStep(a, d, dt) {
  const t = a.trs ? BYID.get(a.trs) : null, px = t ? t.x : a.hx, py = t ? t.y : a.hy;
  let u = a.tg ? BYID.get(a.tg) : null;
  if (u && (u.down || u.gar || u.task === undefined || D(u.x, u.y, px, py) > GUARD.leash)) { u = null; a.tg = 0; }
  if (!u && t) {
    let bd = GUARD.aggro;
    for (const v of S.units) if (!v.down && !v.gar) { const dd = D(v.x, v.y, px, py); if (dd < bd) { bd = dd; u = v; } }
    if (u) a.tg = u.id;
  }
  a.atk = false;
  if (u) {
    const dd = D(a.x, a.y, u.x, u.y);
    if (dd > .8) { a.tx = u.x; a.ty = u.y; a.moving = stepAnimal(a, d.speed, dt); a.at = Math.min(a.at || 0, d.rof * .5); }
    else {
      const sx = isoX(u.x - a.x, u.y - a.y); if (Math.abs(sx) > .01) a.dir = sx > 0 ? 1 : -1;
      a.atk = true; a.at = (a.at || 0) + dt;
      if (a.at >= d.rof) { a.at = 0; damageUnit(u, d.dmg, a); }
    }
    return;
  }
  // vráti sa k pokladu
  if (D(a.x, a.y, a.hx, a.hy) > 1.5) { a.tx = a.hx; a.ty = a.hy; a.moving = stepAnimal(a, d.speed * .6, dt); return; }
  a.wt -= dt;
  if (a.wt <= 0) { a.wt = R(5, 12); const f = nearFree(Math.round(a.hx + R(-1, 1)), Math.round(a.hy + R(-1, 1)), 2); if (f) { a.tx = f[0] + .5; a.ty = f[1] + .5; } }
  a.moving = stepAnimal(a, d.wander, dt);
}

// ---------- prieskumník ----------
function addExplorer(o, x, y) {
  const u = addUnit(o, x, y); u.k = 'exp'; u.hp = EXP.hp; u.down = 0;
  return u;
}
function expStep(u, dt) {
  if (u.down) {
    u.down -= dt;
    if (u.down <= 0) {   // vráti sa do centra mesta
      u.down = 0; u.hp = EXP.hp;
      const tc = S.blds.find(b => b.o === u.o && b.type === 'tc' && b.done >= 1);
      if (tc) { const f = nearFree(tc.x + 1, tc.y + 3) || [tc.x + 1, tc.y + 3]; u.x = f[0] + .5; u.y = f[1] + .5; }
      if (u.o === 0) msg('Prieskumník je späť v centre mesta');
    }
    return;
  }
  if (u.hp < EXP.hp && S.time - (u.hurt || -99) > 6) u.hp = Math.min(EXP.hp, u.hp + EXP.regen * dt);
  if (u.task === 'attack') {
    const a = BYID.get(u.tgt);
    if (a && !a.an && alive(a)) { fight(u, EXP, dt); return; }   // nepriateľská jednotka (v0.6c)
    if (!a || !a.an || a.dead) { // po boji pokračuje k pokladu, ak nejaký zbiera
      const t = u.trq ? BYID.get(u.trq) : null;
      if (t) { u.task = 'treasure'; u.tgt = t.id; u.path = null; u.pk = null; } else setIdle(u);
      return;
    }
    if (chase(u, a.x, a.y, EXP.range, dt)) return;
    u.working = true; face(u, a.x, a.y); u.at = (u.at || 0) + dt;
    if (u.at >= EXP.rof) { u.at = 0; hitAnimal(a, EXP.dmg, u); }
    return;
  }
  if (u.task === 'treasure') treasureStep(u, dt);
}
// beh za cieľom; vráti true, kým je ďaleko
function chase(u, x, y, rng, dt) {
  if (D(u.x, u.y, x, y) <= rng) { u.path = null; return false; }
  u.rp = (u.rp || 0) + dt;
  if (!u.path || !u.path.length || u.rp > 1) {
    u.rp = 0; u.pk = null; u.path = pathToPoint(u, x, y);
    if (!u.path) { setIdle(u); return true; }
    if (!u.path.length) u.path = [[x, y]];
  }
  follow(u, dt); return true;
}
// ísť k pokladu: ak ho strážia, prieskumník bojuje, osadník čaká; potom ho zoberie
function treasureStep(u, dt) {
  const t = BYID.get(u.tgt);
  if (!t || !t.tr) { setIdle(u); return; }
  if (chase(u, t.x, t.y, 1.1, dt)) return;
  const g = guardsOf(t);
  if (g.length) {
    // prieskumník a vojaci bojujú so strážcami, osadník čaká
    if (u.k === 'exp' || isMil(u)) { g.sort((p, q) => D(p.x, p.y, u.x, u.y) - D(q.x, q.y, u.x, u.y)); u.trq = t.id; u.task = 'attack'; u.tgt = g[0].id; u.man = 1; }
    return;
  }
  u.trq = 0; takeTreasure(u, t); setIdle(u);
}
