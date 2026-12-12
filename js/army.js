// ===== Vojsko bota (v0.6f) =====
// kasárne, stajne a veže · mix jednotiek podľa toho, čo bot u nepriateľa videl (kameň–papier–nožnice)
// obrana mesta a zvon · útoky vo vlnách podľa obtiažnosti · ústup ranených a ústup celej vlny
// stav útoku: pl.war = { st: 'home' | 'march' | 'fight' | 'back', ids, tgt, sx, sy, t, s0 }

const ARMY = { threatR: 18, bldR: 8, rally: 6, stage: 9, home: 40, regroup: .7, marchMax: 45, backMax: 50, wipe: .3, heal: .8 };
// čo na čo platí: proti jazde pešiak, proti pešiakom lukostrelec, proti lukostrelcom jazdec
const COUNTER = { cav: 'pike', pike: 'archer', archer: 'cav' };

// sila jednotky ≈ životy × poškodenie za sekundu
const uStr = u => isMil(u) ? u.hp * uStat(u.o, u.k).dmg / uStat(u.o, u.k).rof : u.k === 'exp' ? u.hp * EXP.dmg / EXP.rof * .7 : u.hp * .3;
const sumStr = us => us.reduce((a, u) => a + uStr(u), 0);
const center = us => { let x = 0, y = 0; for (const u of us) { x += u.x; y += u.y; } return [x / us.length, y / us.length]; };

function botArmy(o, pl, df, tc, my) {
  if (!df.army) return;
  const war = pl.war || (pl.war = { st: 'home', ids: [] });
  const army = S.units.filter(u => u.o === o && isMil(u) && !u.down);
  const hx = tc.x + 1.5, hy = tc.y + 1.5;
  const rp = botRally(o, pl, tc);
  botSeeArmy(o, pl, army);

  // ---- 1. stavby: kasárne, stajne, veže (od Koloniálneho veku) ----
  if (pl.age >= 2) botMilBuild(o, pl, df, tc, my);

  // ---- 2. tréning: vždy niečo v rade, mix podľa toho, čo bot videl ----
  if (pl.age >= 2) botTrainArmy(o, pl, df, army, my.length);

  // ---- 3. obrana: nepriatelia pri meste ----
  const threats = botThreats(o, tc);
  const tStr = sumStr(threats);
  const wave = new Set(war.ids);
  const home = army.filter(u => !wave.has(u.id) || D(u.x, u.y, hx, hy) < ARMY.home);
  if (threats.length) {
    pl.calm = S.time;
    // veľká hrozba a vlna je preč → vlna sa vracia brániť
    if (war.st !== 'home' && tStr > sumStr(home) * 1.2) { war.st = 'home'; war.ids = []; }
    const defenders = war.st === 'home' ? army : home;
    for (const u of defenders) {
      const cur = BYID.get(u.tgt);
      if (u.task === 'attack' && alive(cur) && cur.o !== undefined && cur.o >= 0 && !cur.type && D(cur.x, cur.y, hx, hy) < ARMY.threatR + 6) continue;
      const e = pickFoe(u, threats, 1e9);
      if (e) cmdAttack([u], e);
    }
    // zvon: vojaci na mesto nestačia a nepriateľ je pri centre
    if (df.bell && !pl.bell && threats.some(v => isMil(v) && D(v.x, v.y, hx, hy) < 12) && tStr > sumStr(defenders) * .8) ringBell(o);
  } else if (pl.bell && S.time - (pl.calm || 0) > 8) releaseBell(o);

  // ---- 4. ranení idú domov (od Stredného) a liečia sa pri centre ----
  if (df.wret) for (const u of army) {
    if (u.wr) { if (u.hp >= maxHp(u) * ARMY.heal) u.wr = 0; else if (u.task === 'idle' && D(u.x, u.y, hx, hy) > 6 && !threats.length) cmdMove([u], hx, hy + 3); continue; }
    if (wave.has(u.id) && u.hp < maxHp(u) * df.wret && D(u.x, u.y, hx, hy) > ARMY.home * .5) {
      u.wr = 1; war.ids = war.ids.filter(id => id !== u.id); cmdMove([u], hx, hy + 3);
    }
  }

  // ---- 5. útok vo vlnách ----
  if (!threats.length) botWave(o, pl, df, war, army, rp, hx, hy);

  // ---- 6. doma: nečinní vojaci sa zhromaždia pred mestom ----
  if (!threats.length) {
    const inWave = new Set(war.ids);
    const idle = army.filter(u => !inWave.has(u.id) && !u.wr && u.task === 'idle' && D(u.x, u.y, rp[0], rp[1]) > 5);
    if (idle.length) cmdMove(idle, rp[0], rp[1]);
  }
}

// zhromaždisko: pred centrom smerom k najbližšiemu nepriateľovi
function botRally(o, pl, tc) {
  if (pl.rp && pl.rpT > S.time - 60) return pl.rp;
  const e = botEnemyTc(o, tc);
  let dx = S.mw / 2 - tc.x, dy = S.mh / 2 - tc.y;
  if (e) { dx = e.x - tc.x; dy = e.y - tc.y; }
  const l = Math.hypot(dx, dy) || 1;
  const f = nearFree(Math.round(tc.x + 1.5 + dx / l * ARMY.rally), Math.round(tc.y + 1.5 + dy / l * ARMY.rally), 5) || [tc.x + 1, tc.y + 4];
  pl.rp = [f[0] + .5, f[1] + .5]; pl.rpT = S.time;
  return pl.rp;
}
// najbližšie nepriateľské centrum (štartové pozície pozná, ako AI v AoE)
function botEnemyTc(o, tc) {
  let best = null, bd = 1e9;
  for (const b of S.blds) if (b.o !== o && b.o >= 0 && b.type === 'tc') { const d = D(b.x, b.y, tc.x, tc.y); if (d < bd) { bd = d; best = b; } }
  return best;
}

// čo bot videl u nepriateľov (pamäť pomaly slabne) – podľa toho mieša jednotky
function botSeeArmy(o, pl, army) {
  const em = pl.em || (pl.em = { pike: 0, archer: 0, cav: 0 });
  for (const k in em) em[k] *= .97;
  const mine = army.concat(S.blds.filter(b => b.o === o));
  const now = { pike: 0, archer: 0, cav: 0 };
  for (const v of S.units) {
    if (v.o === o || v.o < 0 || v.down || !isMil(v)) continue;
    if (mine.some(m => D(m.x, m.y, v.x, v.y) < (m.type ? LOS.bld + 2 : UNIT[m.k].los))) now[v.k]++;
  }
  for (const k in em) em[k] = Math.max(em[k], now[k]);
}

// ---------- stavby vojska ----------
function botMilBuild(o, pl, df, tc, my) {
  const r = pl.res, n = my.length;
  const has = t => S.blds.filter(b => b.o === o && b.type === t);
  const building = S.blds.filter(b => b.o === o && b.done < 1 && b.type !== 'house');
  if (building.length > df.par) return;
  if (building.some(b => b.type === 'barracks' || b.type === 'stable' || b.type === 'tower_wood')) return;
  const brk = has('barracks'), stb = has('stable'), tow = has('tower_wood');
  const doneBrk = brk.some(b => b.done >= 1);
  if (brk.length < 1 && r.w >= BLD.barracks.cost.w) return botBuild(o, 'barracks', my, tc, df.bld);
  if (doneBrk && df.stb && stb.length < df.stb && r.w >= BLD.stable.cost.w + 50) return botBuild(o, 'stable', my, tc, df.bld);
  if (doneBrk && brk.length < df.brk && n >= 25 && r.w >= BLD.barracks.cost.w + 100) return botBuild(o, 'barracks', my, tc, df.bld);
  if (doneBrk && tow.length < df.tow && r.w >= BLD.tower_wood.cost.w + 150) return botBuild(o, 'tower_wood', my, tc, 1);
}

// ---------- tréning: druh, ktorého je v armáde najmenej oproti želanému pomeru ----------
function botTrainArmy(o, pl, df, army, nVil) {
  const armyPop = army.reduce((a, u) => a + popOf(u), 0) + queued(o);
  if (armyPop >= df.army) return;
  const r = pl.res, vilMax = botVilMax(df);
  const keepF = nVil < vilMax ? VIL.cost.f : 0;   // osadníci majú prednosť
  const em = pl.em || {};
  // základný pomer + čo bot videl (proti jazde pešiakov, proti pešiakom lukostrelcov, proti lukostrelcom jazdu)
  const want = { pike: 1, archer: 1, cav: .7 };
  if (df.mix) for (const k in COUNTER) want[COUNTER[k]] += (em[k] || 0) * .4;
  const have = { pike: 0, archer: 0, cav: 0 };
  for (const u of army) have[u.k]++;
  for (const b of S.blds) if (b.o === o && b.uq) for (const k of b.uq) have[k]++;
  const sumW = want.pike + want.archer + want.cav, sumH = have.pike + have.archer + have.cav + 1;
  for (const b of S.blds) {
    if (b.o !== o || b.done < 1 || !BLD[b.type].trains) continue;
    if ((b.uq ? b.uq.length : 0) >= df.mq) continue;
    const ks = BLD[b.type].trains.slice().sort((p, q) => (have[p] / sumH - want[p] / sumW) - (have[q] / sumH - want[q] / sumW));
    for (const k of ks) {
      const c = UNIT[k].cost;
      if ((r.f || 0) - (c.f || 0) < keepF) continue;
      if (!trainUnit(o, b, k)) { have[k]++; break; }
    }
  }
}
const botVilMax = df => Math.min(df.vil, POP_MAX - (df.army || 0));

// ---------- hrozby: nepriatelia pri meste alebo pri budovách ----------
function botThreats(o, tc) {
  const hx = tc.x + 1.5, hy = tc.y + 1.5, mine = S.blds.filter(b => b.o === o);
  return S.units.filter(v => {
    if (v.o === o || v.o < 0 || v.down || v.gar) return false;
    if (v.k === 'exp' && !(v.task === 'attack')) return false;   // prieskumník len keď útočí
    if (isVil(v)) return false;
    if (D(v.x, v.y, hx, hy) < ARMY.threatR) return true;
    return mine.some(b => rectDist(v, b.x, b.y, BLD[b.type].s) < ARMY.bldR);
  });
}

// nepriateľ pre vojaka: najbližší, vojaci majú prednosť, a ten, na ktorého má bonus
function pickFoe(u, list, r) {
  const st = uStat(u.o, u.k); let best = null, bs = 1e9;
  for (const v of list) {
    if (!alive(v)) continue;
    const d = D(u.x, u.y, v.x, v.y); if (d > r) continue;
    const bonus = (st.bonus && st.bonus[kindKey(v)]) || 1;
    const sc = d + (isMil(v) ? 0 : v.k === 'exp' ? 2 : 4) - (bonus - 1) * 3;
    if (sc < bs) { bs = sc; best = v; }
  }
  return best;
}

// ---------- vlna útoku ----------
function botWave(o, pl, df, war, army, rp, hx, hy) {
  const byId = new Set(army.map(u => u.id));
  war.ids = war.ids.filter(id => byId.has(id));
  const wave = army.filter(u => war.ids.includes(u.id));

  if (war.st === 'home') {
    if (S.time < df.atk * 60) return;
    const size = Math.min(df.army, df.wave + 2 * (pl.wn || 0));
    const ready = army.filter(u => !u.wr && u.hp >= maxHp(u) * .7);
    const rpop = ready.reduce((a, u) => a + popOf(u), 0);
    if (rpop < size) return;
    const t = botWaveTarget(o, hx, hy);
    if (!t) return;
    const s = BLD[t.type].s, tx = t.x + s / 2, ty = t.y + s / 2;
    const dx = hx - tx, dy = hy - ty, l = Math.hypot(dx, dy) || 1;
    const f = nearFree(Math.round(tx + dx / l * ARMY.stage), Math.round(ty + dy / l * ARMY.stage), 6) || [Math.round(tx), Math.round(ty)];
    Object.assign(war, { st: 'march', ids: ready.map(u => u.id), tgt: t.o, sx: f[0] + .5, sy: f[1] + .5, t: S.time, s0: sumStr(ready) });
    pl.wn = (pl.wn || 0) + 1;
    cmdMove(ready, war.sx, war.sy);
    return;
  }
  if (!wave.length) { war.st = 'home'; war.ids = []; return; }

  if (war.st === 'back') {
    const [cx, cy] = center(wave);
    if (D(cx, cy, rp[0], rp[1]) < 8 || S.time - war.t > ARMY.backMax) { war.st = 'home'; war.ids = []; }
    return;
  }

  // nepriatelia okolo vlny
  const [cx, cy] = center(wave);
  const foes = S.units.filter(v => v.o !== o && v.o >= 0 && !v.down && !v.gar && D(v.x, v.y, cx, cy) < 14);
  const foeMil = foes.filter(v => isMil(v) || (v.k === 'exp' && v.task === 'attack'));

  // ústup celej vlny: zostala menej ako tretina sily (vojaci alebo šípy z budov ju rozbili)
  const sNow = sumStr(wave);
  if (sNow < war.s0 * ARMY.wipe && (sumStr(foeMil) > sNow * .5 || wave.length <= 3)) {
    war.st = 'back'; war.t = S.time; cmdMove(wave, rp[0], rp[1]); return;
  }

  if (war.st === 'march') {
    const near = wave.filter(u => D(u.x, u.y, war.sx, war.sy) < 4).length;
    if (foeMil.length || near >= wave.length * ARMY.regroup || S.time - war.t > ARMY.marchMax) war.st = 'fight';
    else {   // kto zastal mimo cieľa, dôjde
      const lost = wave.filter(u => u.task === 'idle' && D(u.x, u.y, war.sx, war.sy) > 4);
      if (lost.length) cmdMove(lost, war.sx, war.sy);
      return;
    }
  }

  // boj: najprv nepriateľské jednotky v dosahu, potom najbližšia budova
  const bld = botWaveBld(o, war.tgt, cx, cy);
  if (!bld && !foes.length) { war.st = 'back'; war.t = S.time; cmdMove(wave, rp[0], rp[1]); return; }
  for (const u of wave) {
    const cur = BYID.get(u.tgt);
    const busyUnit = u.task === 'attack' && alive(cur) && !cur.type;
    if (busyUnit) continue;
    const e = pickFoe(u, foeMil.length ? foeMil : foes, UNIT[u.k].los + 3);
    if (e) { cmdAttack([u], e); continue; }
    if (u.task === 'attack' && alive(cur) && cur.type) continue;
    if (bld) cmdAttack([u], bld);
  }
}
// cieľ vlny: najbližší nepriateľ, jeho budova najbližšie k nám
function botWaveTarget(o, hx, hy) {
  let best = null, bd = 1e9;
  for (const b of S.blds) if (b.o !== o && b.o >= 0) { const d = D(b.x, b.y, hx, hy); if (d < bd) { bd = d; best = b; } }
  return best;
}
// ďalšia budova na zničenie (najprv cieľového hráča, potom kohokoľvek blízko)
function botWaveBld(o, to, x, y) {
  let best = null, bd = 1e9;
  for (const b of S.blds) {
    if (b.o === o || b.o < 0) continue;
    // budovy, ktoré strieľajú (centrum, veža), až keď nie je nič bližšie
    const s = BLD[b.type].s, d = D(b.x + s / 2, b.y + s / 2, x, y) + (b.o === to ? 0 : 15) + (BLD[b.type].arrows ? 6 : 0);
    if (d < bd) { bd = d; best = b; }
  }
  return best && bd < 60 ? best : null;
}
