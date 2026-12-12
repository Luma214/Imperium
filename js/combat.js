// ===== Boj (v0.6c): útok jednotiek, životy budov, ničenie, oprava =====

// ---------- životy budov ----------
// budova si pamätá utŕžené poškodenie (b.dmg); rozostavaná má menej životov (10 % + podľa postupu stavby)
const bldMax = b => BLD[b.type].hp || 1000;
const bldHp = b => bldMax(b) * (b.done >= 1 ? 1 : .1 + .9 * b.done) - (b.dmg || 0);

// je cieľ ešte živý a na mape?
function alive(t) {
  if (!t || !BYID.has(t.id)) return false;
  if (t.type) return true;
  if (t.an) return !t.dead;
  if (t.task !== undefined) return !t.down && !t.gar;
  return false;
}
// nepriateľská jednotka alebo budova (iného hráča)
const isFoe = (t, o) => !!t && t.o !== undefined && t.o >= 0 && t.o !== o && (!!t.type || t.task !== undefined);
// druh cieľa pre bonusy (kameň–papier–nožnice): vil, pike, archer, cav, exp, bld, an
const kindKey = t => t.type ? 'bld' : t.an ? 'an' : t.k === 'exp' ? 'exp' : t.k || 'vil';
const nameOf = t => t.type ? BLD[t.type].name : t.an ? ANIMAL[t.an].name : t.k === 'exp' ? EXP.name : t.k ? UNIT[t.k].name : VIL.name;
const dmgVs = (st, t) => st.dmg * ((st.bonus && st.bonus[kindKey(t)]) || 1);

// zásah cieľa
function strike(from, t, dmg) {
  if (t.type) damageBld(t, dmg, from);
  else if (t.an) hitAnimal(t, dmg, from);
  else damageUnit(t, dmg, from);
}

// ---------- poplach (keď niekto napadne tvoje mesto) ----------
let alarmT = -99;
function alarm(o, from) {
  if (o !== 0 || !from || from.o === undefined || from.o < 0 || from.o === 0) return;
  if (S.time - alarmT < 20) return;
  alarmT = S.time; msg('⚔ Útok na tvoje mesto! (' + S.pl[from.o].name + ')');
}

// ---------- budovy: poškodenie a zničenie ----------
function damageBld(b, dmg, from) {
  if (!BYID.has(b.id)) return;
  b.dmg = (b.dmg || 0) + dmg; b.hurt = S.time;
  alarm(b.o, from);
  if (bldHp(b) <= 0) destroyBld(b, from);
}
function destroyBld(b, from) {
  removeBld(b);
  if (window.ejectAll) ejectAll(b);   // osadníci z centra vybehnú (časť D)
  if (b.o === 0) { S.stats.lostB = (S.stats.lostB || 0) + 1; msg('Zničené: ' + BLD[b.type].name + '!'); }
  else if (from && from.o === 0) { S.stats.razed = (S.stats.razed || 0) + 1; msg('Zničil si: ' + BLD[b.type].name + ' (' + S.pl[b.o].name + ')'); }
  ev('razed', { o: from ? from.o : -1, vo: b.o, type: b.type });
  if (UI.sel.obj === b.id) UI.sel.obj = 0;
}

// ---------- útok jednotky ----------
// st = { dmg, range, rof, bonus }; u.man = príkaz od hráča (prenasleduje ďaleko), inak sa vráti na miesto u.hx, u.hy
function fight(u, st, dt) {
  const t = BYID.get(u.tgt);
  if (!alive(t) || (!t.an && t.o === u.o)) { endAttack(u); return; }
  if (!u.man && u.hx != null && D(u.x, u.y, u.hx, u.hy) > losOf(u) + 4) {   // ďaleko od miesta – vráti sa
    u.tgt = 0; u.task = 'move'; u.tx = u.hx; u.ty = u.hy; u.path = null; u.pk = null; return;
  }
  const s = t.type ? BLD[t.type].s : 0, cx = t.type ? t.x + s / 2 : t.x, cy = t.type ? t.y + s / 2 : t.y;
  const dist = t.type ? rectDist(u, t.x, t.y, s) : D(u.x, u.y, t.x, t.y);
  if (dist > st.range + (t.type ? .3 : 0)) {
    u.at = Math.min(u.at || 0, st.rof * .6);   // po dobehnutí udrie skoro
    u.rp = (u.rp || 0) + dt;
    if (!u.path || !u.path.length || u.rp > 1) {
      u.rp = 0; u.pk = null; u.path = pathToPoint(u, cx, cy);
      if (!u.path) { endAttack(u); return; }
      if (!u.path.length && !t.type) u.path = [[cx, cy]];
    }
    follow(u, dt); return;
  }
  u.path = null; u.working = true; face(u, cx, cy);
  u.at = (u.at || 0) + dt;
  if (u.at >= st.rof) { u.at = 0; u.hitT = S.time; strike(u, t, dmgVs(st, t)); }
}
function endAttack(u) {
  u.tgt = 0; u.man = 0; u.path = null; u.pk = null; u.hx = u.x; u.hy = u.y;
  const t = u.trq ? BYID.get(u.trq) : null;
  if (t) { u.task = 'treasure'; u.tgt = t.id; return; }
  u.trq = 0; u.task = 'idle'; u.scan = 0;
}
// najbližší nepriateľ v dohľade (vojaci majú prednosť pred osadníkmi)
function findEnemy(u, r) {
  let best = null, bs = 1e9;
  for (const v of S.units) {
    if (v.o === u.o || v.o < 0 || v.down || v.gar) continue;
    const d = D(u.x, u.y, v.x, v.y); if (d > r) continue;
    const sc = d + (isMil(v) ? 0 : v.k === 'exp' ? 2 : 3);
    if (sc < bs) { bs = sc; best = v; }
  }
  return best;
}
// príkaz na útok (vojaci, prieskumník)
function cmdAttack(us, t) {
  for (const u of us) {
    if (u.down) continue;
    u.task = 'attack'; u.tgt = t.id; u.man = 1; u.trq = 0; u.path = null; u.pk = null; u.prev = null; u.gk = null;
  }
}

// vojenská jednotka: pochod, útok, v pokoji sama napadne nepriateľa v dohľade
function milStep(u, dt) {
  const d = UNIT[u.k];
  if (u.task === 'treasure') { treasureStep(u, dt); return; }
  if (u.task === 'move') {
    if (!u.path) { u.path = pathToPoint(u, u.tx, u.ty); if (!u.path) { u.task = 'idle'; u.hx = u.x; u.hy = u.y; return; } }
    follow(u, dt);
    if (!u.path.length) { u.task = 'idle'; u.path = null; u.hx = u.x; u.hy = u.y; u.scan = 0; }
    return;
  }
  if (u.task === 'attack') { fight(u, uStat(u.o, u.k), dt); return; }
  u.task = 'idle';
  if (u.hx == null) { u.hx = u.x; u.hy = u.y; }
  u.scan = (u.scan || 0) - dt;
  if (u.scan <= 0) {
    const iv = R(.35, .55); u.scan = iv;
    // v0.6f: vojak v pokoji pri vlastnom centre mesta sa lieči (1,5 života/s, 8 s po zásahu)
    if (u.hp < maxHp(u) && S.time - (u.hurt || -99) > 8 && S.blds.some(b => b.o === u.o && b.type === 'tc' && b.done >= 1 && D(u.x, u.y, b.x + 1.5, b.y + 1.5) < HEAL.r))
      u.hp = Math.min(maxHp(u), u.hp + HEAL.rate * iv);
    const e = findEnemy(u, d.los);
    if (e) { u.task = 'attack'; u.tgt = e.id; u.man = 0; }
  }
}
// zasiahnutý vojak sa bráni, ak práve nič nerobí
function retaliate(u, from) {
  if (!isMil(u) || !from || from.o === u.o || u.task !== 'idle' || !alive(from)) return;
  u.task = 'attack'; u.tgt = from.id; u.man = 0;
}

// ---------- oprava budovy osadníkom ----------
function repairStep(u, dt) {
  const b = BYID.get(u.tgt);
  if (!b || !b.type || b.o !== u.o) { setIdle(u); return; }
  if (!(b.dmg > 0)) { u.task = 'build'; return; }   // hotovo – vráti sa k práci (ako po stavbe)
  const s = BLD[b.type].s, r = goNear(u, 'r' + b.id, b.x, b.y, s, false, () => pathToBld(u, b), dt);
  if (r === -1) { setIdle(u); return; }
  if (r === 1) {
    u.working = true; face(u, b.x + s / 2, b.y + s / 2);
    b.dmg = Math.max(0, b.dmg - bldMax(b) / (BLD[b.type].time * REPAIR) * dt);
  }
}

// ===== Obrana (v0.6d): centrum a veža strieľajú, zvon =====
const garIn = b => S.units.reduce((a, u) => a + (u.gar === b.id ? 1 : 0), 0);
const arrowsOf = b => BLD[b.type].arrows + (b.type === 'tc' ? garIn(b) : 0);
function upDefense(dt) {
  for (const b of S.blds) {
    const d = BLD[b.type]; if (!d.arrows || b.done < 1) continue;
    b.at = Math.min(ARROW.rof, (b.at || 0) + dt); if (b.at < ARROW.rof) continue;
    const s = d.s, foes = S.units.filter(v => v.o !== b.o && v.o >= 0 && !v.down && !v.gar && rectDist(v, b.x, b.y, s) <= d.range);
    if (!foes.length) continue;   // nabité – vystrelí hneď, keď niekto príde
    b.at = 0;
    // vojaci majú prednosť, potom najbližší
    foes.sort((p, q) => (isMil(q) - isMil(p)) || rectDist(p, b.x, b.y, s) - rectDist(q, b.x, b.y, s));
    for (let i = arrowsOf(b); i > 0; i--) { const v = foes.find(alive); if (!v) break; damageUnit(v, ARROW.dmg, b); }
  }
}
// zvon: najbližší osadníci bežia do centra (v každom najviac 10), ostatní pracujú ďalej
function ringBell(o) {
  const tcs = S.blds.filter(b => b.o === o && b.type === 'tc' && b.done >= 1);
  if (!tcs.length) return 'Nemáš centrum mesta';
  const room = new Map(tcs.map(b => [b.id, BELL.max - garIn(b) - S.units.filter(u => u.task === 'garrison' && u.tgt === b.id).length]));
  const dTc = (u, b) => D(u.x, u.y, b.x + 1.5, b.y + 1.5);
  const vs = S.units.filter(u => u.o === o && isVil(u) && !u.gar && u.task !== 'garrison')
    .map(u => [Math.min(...tcs.map(b => dTc(u, b))), u]).filter(a => a[0] <= BELL.r).sort((a, b) => a[0] - b[0]);
  let n = 0;
  for (const [, u] of vs) {
    const b = tcs.filter(b => room.get(b.id) > 0).sort((p, q) => dTc(u, p) - dTc(u, q))[0]; if (!b) break;
    room.set(b.id, room.get(b.id) - 1);
    u.bell = { task: u.task, tgt: u.tgt, ck: u.ck };
    u.task = 'garrison'; u.tgt = b.id; u.path = null; u.pk = null; u.gk = null; u.fail = 0; n++;
  }
  S.pl[o].bell = 1;
  return n ? '' : 'Žiadni osadníci nablízku';
}
function garStep(u, dt) {
  const b = BYID.get(u.tgt);
  if (!b || b.type !== 'tc' || b.o !== u.o) { backToWork(u); return; }
  const r = goNear(u, 'g' + b.id, b.x, b.y, 3, false, () => pathToBld(u, b), dt);
  if (r === -1) { backToWork(u); return; }
  if (r === 1) {
    if (garIn(b) >= BELL.max) { backToWork(u); return; }
    u.gar = b.id; u.task = 'gar'; u.path = null; u.pk = null;
  }
}
// späť k práci, ktorú robil pred zvonom
function backToWork(u) {
  const w = u.bell; u.bell = null; u.gar = 0; u.path = null; u.pk = null; u.gk = null; u.fail = 0;
  if (w && (w.task === 'gather' || w.task === 'build' || w.task === 'repair') && BYID.has(w.tgt)) { u.task = w.task; u.tgt = w.tgt; u.ck = w.ck; }
  else setIdle(u);
}
// vyjsť z centra (pri zrušení poplachu alebo keď centrum padne)
function unGar(u, b) {
  const f = nearFree(b.x + 1, b.y + 3) || nearFree(Math.floor(u.x), Math.floor(u.y));
  if (f) { u.x = f[0] + R(.2, .8); u.y = f[1] + R(.2, .8); }
  backToWork(u);
}
function ejectAll(b) { for (const u of S.units) { if (u.gar === b.id) unGar(u, b); else if (u.task === 'garrison' && u.tgt === b.id) backToWork(u); } }
function releaseBell(o) {
  for (const u of S.units) if (u.o === o && (u.gar || u.task === 'garrison')) {
    const b = BYID.get(u.gar || u.tgt);
    if (u.gar && b) unGar(u, b); else backToWork(u);
  }
  S.pl[o].bell = 0;
}
