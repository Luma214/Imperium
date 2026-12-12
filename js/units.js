// ===== Logika: osadníci, budovy, suroviny =====
const ev = (type, d) => { if (window.gameEvent) gameEvent(type, d); };

// prieskumník sa nepočíta, jazdec zaberá 2 miesta
const popOf = u => u.k === 'exp' ? 0 : u.k ? UNIT[u.k].pop : 1;
const pop = o => S.units.reduce((a, u) => a + (u.o === o ? popOf(u) : 0), 0);
// čo je v rade (rezervované miesto)
const queued = o => S.blds.reduce((a, b) => a + (b.o === o && b.uq ? b.uq.reduce((s, k) => s + UNIT[k].pop, 0) : 0), 0);
const cap = o => Math.min(POP_MAX, S.blds.reduce((a, b) => a + (b.o === o && b.done >= 1 ? (BLD[b.type].pop || 0) : 0), 0));
const kindOf = t => t.t ? NODE[t.t].k : 'f';
const rectDist = (u, x, y, s) => D(u.x, u.y, CL(u.x, x, x + s), CL(u.y, y, y + s));

function canPay(o, c) { const r = S.pl[o].res; for (const k in c) if (r[k] < c[k]) return false; return true; }
function pay(o, c) { if (!canPay(o, c)) return false; const r = S.pl[o].res; for (const k in c) r[k] -= c[k]; return true; }
function refund(o, c) { const r = S.pl[o].res; for (const k in c) r[k] += c[k]; }
// pripíše zozbierané suroviny (aj do skóre kráľovstva)
function gain(o, k, n) {
  const p = S.pl[o]; p.res[k] = (p.res[k] || 0) + n; p.got = (p.got || 0) + n;
  if (o === 0) S.stats.gathered[k] = (S.stats.gathered[k] || 0) + n;
  ev('gather', { o, k, n });
}
// mlyn: melie pšenicu na chlieb (jedlo), každý hotový mlyn 3 za sekundu
let millWarn = 0;
function upMills(dt) {
  S.pl.forEach((p, o) => {
    const n = S.blds.filter(b => b.o === o && b.type === 'mill' && b.done >= 1).length;
    if (!n) { if (o === 0 && p.res.p >= 100 && S.time - millWarn > 90) { millWarn = S.time; msg('Pšenica sa hromadí – postav mlyn'); } return; }
    p.mg = (p.mg || 0) + n * BLD.mill.grind * dt;
    const k = Math.min(Math.floor(p.mg), Math.floor(p.res.p || 0));
    if (k > 0) { p.res.p -= k; p.res.f += k; p.mg -= k; if (o === 0) S.stats.bread = (S.stats.bread || 0) + k; ev('bread', { o, n: k }); }
    if ((p.res.p || 0) < 1) p.mg = Math.min(p.mg, 1);
  });
}
function missing(o, c) { const r = S.pl[o].res; for (const k in c) if (r[k] < c[k]) return 'Málo: ' + RES[k].name; return ''; }

function nearestNode(k, x, y, max = 1e9) {
  let best = null, bd = max;
  for (const n of S.nodes) if (NODE[n.t].k === k) { const d = D(x, y, n.x + .5, n.y + .5); if (d < bd) { bd = d; best = n; } }
  return best;
}
function dropOf(u) {
  let best = null, bd = 1e9;
  for (const b of S.blds) if (b.o === u.o && BLD[b.type].drop && b.done >= 1) {
    const d = rectDist(u, b.x, b.y, BLD[b.type].s); if (d < bd) { bd = d; best = b; }
  }
  return best;
}

// ---------- pohyb po ceste ----------
function follow(u, dt) {
  const sp = (u.k === 'exp' ? EXP.speed : u.k ? UNIT[u.k].speed : VIL.speed) * dt;
  if (u.path && u.path.length) u.wp = ((u.wp || 0) + sp) % 1000;   // prejdená dráha – rytmus krokov
  while (u.path && u.path.length) {
    const [px, py] = u.path[0], d = D(u.x, u.y, px, py);
    const sx = isoX(px - u.x, py - u.y); if (Math.abs(sx) > .01) u.dir = sx > 0 ? 1 : -1;
    if (d <= sp) { u.x = px; u.y = py; u.path.shift(); continue; }
    u.x += (px - u.x) / d * sp; u.y += (py - u.y) / d * sp; u.moving = true;
    return;
  }
}
// 1 = sme pri cieli, 0 = ideme, -1 = nedá sa dostať
function goNear(u, key, x, y, s, inside, pathFn, dt) {
  const lim = inside ? 0 : .8;
  if (rectDist(u, x, y, s) <= lim + 1e-6) { u.path = null; u.pk = null; return 1; }
  if (u.pk !== key || !u.path) {
    if (u.pk !== key) u.fail = 0;
    u.path = pathFn(); u.pk = key;
    if (!u.path) return -1;
  }
  if (!u.path.length) {
    // cesta skončila, ale cieľ ešte nie – dokrok do stredu políčka, po 3 pokusoch vzdáme
    u.fail = (u.fail || 0) + 1;
    if (u.fail > 3) return -1;
    u.path = inside ? [[x + s / 2, y + s / 2]] : (u.fail > 1 ? null : [[Math.floor(u.x) + .5, Math.floor(u.y) + .5]]);
    if (!u.path) return 0;
  }
  follow(u, dt);
  return 0;
}
function face(u, x, y) { const sx = isoX(x - u.x, y - u.y); if (Math.abs(sx) > .01) u.dir = sx > 0 ? 1 : -1; }
// zapamätá si zber, aby sa k nemu po stavbe vrátil
function rememberWork(u) { if (u.task === 'gather' && u.ck) u.prev = { tgt: u.tgt, ck: u.ck }; else if (u.task !== 'build') u.prev = null; }
function setIdle(u) { u.prev = null; u.gk = null; u.hk = null; u.task = 'idle'; u.path = null; u.pk = null; u.fail = 0; }

// ---------- jeden osadník ----------
function upUnit(u, dt) {
  u.moving = false; u.working = false;
  if (u.gar) return;   // v centre mesta (zvon)
  if (u.k === 'exp') { expStep(u, dt); if (u.task !== 'move') return; }
  if (u.k && UNIT[u.k]) { milStep(u, dt); return; }
  if (u.task === 'treasure') { treasureStep(u, dt); return; }
  if (u.task === 'repair') { repairStep(u, dt); return; }
  if (u.task === 'garrison' && window.garStep) { garStep(u, dt); return; }
  if (u.task === 'move') {
    if (!u.path) { u.path = pathToPoint(u, u.tx, u.ty); if (!u.path) { setIdle(u); return; } }
    follow(u, dt);
    if (!u.path.length) setIdle(u);
    return;
  }
  if (u.task === 'build') {
    const b = BYID.get(u.tgt);
    if (!b) { setIdle(u); return; }
    if (b.done >= 1) {
      if (b.type === 'farm' && freeSlot(b, u) >= 0) { u.task = 'gather'; u.ck = 'f'; u.gk = null; u.prev = null; return; }
      // po dostavaní sa osadník vráti k práci, ktorú robil predtým
      if (u.prev) { const p = u.prev; u.prev = null; u.task = 'gather'; u.ck = p.ck; u.gk = null; u.tgt = BYID.has(p.tgt) ? p.tgt : 0; u.path = null; u.pk = null; u.fail = 0; return; }
      // pomôž s inou rozostavanou budovou nablízku
      const nb = S.blds.find(o => o.o === u.o && o.done < 1 && rectDist(u, o.x, o.y, BLD[o.type].s) < 8);
      if (nb) { u.tgt = nb.id; return; }
      setIdle(u); return;
    }
    const s = BLD[b.type].s, r = goNear(u, 'b' + b.id, b.x, b.y, s, false, () => pathToBld(u, b), dt);
    if (r === -1) { setIdle(u); return; }
    if (r === 1) {
      u.working = true; face(u, b.x + s / 2, b.y + s / 2);
      b.done = Math.min(1, b.done + dt / BLD[b.type].time);
      if (b.done >= 1) { ev('built', b); if (b.o === 0) S.stats.built++; }
    }
    return;
  }
  if (u.task === 'gather') {
    let t = BYID.get(u.tgt);
    if (t && !t.t && !t.an && (t.type !== 'farm' || t.done < 1)) t = null;
    if (t && t.an && t.dead && !(t.food > 0)) { t = null; if (u.hk && ANIMAL[u.hk].guard) { setIdle(u); return; } }
    // surovina zmizla – nájdeme najbližšiu rovnakú s voľným miestom (po zvierati ďalšie zviera)
    if (!t) {
      const k = u.ck || 'f';
      t = (u.hk && nextAnimal(u, u.hk)) || nearestFree(k, u.x, u.y, u, 14) || (k === 'f' ? freeFarm(u) : null);
      if (t) { u.tgt = t.id; u.gk = null; u.pk = null; } else idleFull(u);
      return;
    }
    // živé zviera: lov / zabitie
    if (t.an) { u.hk = t.an; if (!t.dead) { u.gk = null; huntStep(u, t, dt); return; } } else u.hk = null;
    // obsadíme si miesto (strom 3, kríky 3, farma 5, baňa a lom 10, zviera 5)
    if (u.gk !== gkey(t)) {
      const sl = freeSlot(t, u);
      if (sl < 0) {
        const alt = t.an ? nextAnimal(u, t.an) : t.t ? nearestFree(kindOf(t), t.x, t.y, u, NODE[t.t].inf ? 24 : 14) : freeFarm(u);
        if (alt && alt !== t) { u.tgt = alt.id; u.pk = null; return; }
        idleFull(u); return;
      }
      u.gk = gkey(t); u.slot = sl; u.pk = null; u.fail = 0;
    }
    const sps = slotSpots(t), sp = sps[u.slot % Math.max(1, sps.length)];
    const r = sp ? goPoint(u, 'g' + t.id + ':' + u.slot, sp[0], sp[1], dt) : -1;
    if (r === -1) {
      // nedá sa k nemu dostať – skúsime iný rovnakého druhu
      u.gk = null; u.tried = (u.tried || 0) + 1;
      if (u.tried > 3 || !t.t) { u.tried = 0; if (t.an) { const nx = nextAnimal(u, t.an); if (nx && nx !== t) { u.tgt = nx.id; return; } } setIdle(u); return; }
      const k = kindOf(t); let best = null, bd = 1e9;
      for (const n of S.nodes) if (gkey(n) !== gkey(t) && NODE[n.t].k === k && freeSlot(n, u) >= 0) { const d = D(u.x, u.y, n.x, n.y) + (gkey(n) === u.lastBad ? 999 : 0); if (d < bd) { bd = d; best = n; } }
      u.lastBad = gkey(t); if (best) { u.tgt = best.id; u.pk = null; } else setIdle(u);
      return;
    }
    if (r === 1) {
      u.tried = 0; u.ck = kindOf(t); u.working = true;
      if (t.t) face(u, sp[2].x + .5, sp[2].y + .5); else if (t.an) face(u, t.x, t.y); else if (Math.random() < dt * .3) u.dir = -u.dir;
      // AoE3: bez nosenia – kus ide hneď do zásob
      const rk = t.t ? NODE[t.t].rate : t.an ? ANIMAL[t.an].rate : 'farm';
      u.t += dt * GATHER[rk] * gMul(u.o, rk);
      if (u.t >= 1) {
        let n = Math.floor(u.t); u.t -= n;
        if (t.t && !NODE[t.t].inf) { n = Math.min(n, t.a); t.a -= n; }
        if (t.an) { n = Math.min(n, Math.ceil(t.food)); t.food -= n; }
        // farma dáva pšenicu (na jedlo ju zmelie mlyn), ostatné idú priamo do zásob
        const rk2 = rk === 'farm' ? 'p' : u.ck;
        gain(u.o, rk2, n);
        u.fl = (u.fl || 0) + n;
        if (u.fl >= FLOAT_N) { u.fl -= FLOAT_N; if (u.o === 0) addFloat(u, FLOAT_N, rk2, t.an ? 'ic_meat' : 0); }
        if (t.t && !NODE[t.t].inf && t.a <= 0) { removeNode(t); u.gk = null; }
        if (t.an && t.food <= 0) { removeAnimal(t); u.gk = null; }
      }
    }
  }
}
// ---------- nečinní sa rozostúpia (nestoja jeden v druhom) ----------
function spread(dt) {
  // nečinní a stojaci vojaci (aj v boji) – nech sa neprekrývajú
  const idle = S.units.filter(u => !u.down && !u.gar && (u.task === 'idle' || (isMil(u) && !u.moving)));
  if (!idle.length) return;
  for (const u of idle) {
    let px = 0, py = 0;
    for (const v of S.units) {
      if (v === u || v.down || v.gar) continue;
      const dx = u.x - v.x, dy = u.y - v.y, d = Math.hypot(dx, dy);
      if (d >= .5) continue;
      if (d < .01) { const a = (u.id % 12) / 12 * 6.283; px += Math.cos(a) * .5; py += Math.sin(a) * .5; }
      else { px += dx / d * (.5 - d); py += dy / d * (.5 - d); }
    }
    const l = Math.hypot(px, py); if (l < .01) continue;
    const m = Math.min(l, .8 * dt), nx = u.x + px / l * m, ny = u.y + py / l * m;
    if (walk(Math.floor(nx), Math.floor(ny))) { u.x = nx; u.y = ny; }
  }
}

// ---------- miesta pri surovine ----------
function workers(t, me) { const k = gkey(t); return S.units.filter(x => x !== me && x.task === 'gather' && x.gk === k); }
function freeSlot(t, me) {
  const n = Math.min(slotsOf(t), slotSpots(t).length); if (!n) return -1;
  const used = new Set(workers(t, me).map(x => x.slot));
  for (let i = 0; i < n; i++) if (!used.has(i)) return i;
  return -1;
}
// najbližšia surovina druhu k s voľným miestom
function nearestFree(k, x, y, me, max = 1e9) {
  let best = null, bd = max; const full = new Set();
  for (const n of S.nodes) if (NODE[n.t].k === k) {
    const g = gkey(n); if (full.has(g)) continue;
    const d = D(x, y, n.x + .5, n.y + .5); if (d >= bd) continue;
    if (freeSlot(n, me) < 0) { full.add(g); continue; }
    bd = d; best = n;
  }
  return best;
}
function freeFarm(u) {
  let best = null, bd = 1e9;
  for (const b of S.blds) if (b.o === u.o && b.type === 'farm' && b.done >= 1 && freeSlot(b, u) >= 0) { const d = D(u.x, u.y, b.x, b.y); if (d < bd) { bd = d; best = b; } }
  return best;
}
function idleFull(u) { setIdle(u); if (u.o === 0 && window.msg) msg('Žiadne voľné miesto pri surovine'); }
// presun na presný bod (miesto pri surovine). 1 = sme tam, 0 = ideme, -1 = nedá sa
function goPoint(u, key, x, y, dt) {
  if (D(u.x, u.y, x, y) < .06) { u.path = null; u.pk = null; return 1; }
  if (u.pk !== key || !u.path) {
    if (u.pk !== key) u.fail = 0;
    const p = pathToPoint(u, x, y); u.pk = key;
    if (!p) { u.path = null; return -1; }
    const e = p.length ? p[p.length - 1] : [u.x, u.y];
    if (Math.floor(e[0]) !== Math.floor(x) || Math.floor(e[1]) !== Math.floor(y)) { u.path = null; return -1; }
    p.push([x, y]); u.path = p;
  }
  if (!u.path.length) { u.fail = (u.fail || 0) + 1; if (u.fail > 3) return -1; u.path = [[x, y]]; }
  follow(u, dt);
  return 0;
}
// „+5“ nad hlavou (len na obrazovke, neukladá sa)
const FLOATS = [];
function addFloat(u, n, k, ic) { FLOATS.push({ x: u.x, y: u.y, n, k, ic, t: performance.now() / 1000 }); if (FLOATS.length > 60) FLOATS.shift(); }

// ---------- budovy ----------
function upBlds(dt) {
  for (const b of S.blds) if (b.uq) upTrain(b, dt);
  for (const b of S.blds) if (b.type === 'tc' && b.done >= 1 && b.q > 0) {
    if (pop(b.o) >= cap(b.o)) { b.wait = true; continue; }
    b.wait = false; b.qt += dt;
    if (b.qt >= VIL.time) {
      b.qt = 0; b.q--;
      const f = nearFree(b.x + 1, b.y + 3) || [b.x + 1, b.y + 3];
      const u = addUnit(b.o, f[0] + .5, f[1] + .5);
      if (b.o === 0) S.stats.trained++;
      ev('trained', u);
      // zhromaždisko: surovina/farma = ide rovno pracovať, bod na zemi = ide tam
      const ra = b.rally;
      if (ra && ra.id) { const t = BYID.get(ra.id); if (t) cmdTarget([u], t); else b.rally = null; }
      else if (ra && ra.x !== undefined) cmdMove([u], ra.x, ra.y);
    }
  }
}
// kasárne a stajne: rad jednotiek
function upTrain(b, dt) {
  if (!b.uq || !b.uq.length || b.done < 1) return;
  const k = b.uq[0], d = UNIT[k];
  if (pop(b.o) + d.pop > cap(b.o)) { b.wait = true; return; }
  b.wait = false; b.qt = (b.qt || 0) + dt;
  if (b.qt < d.time) return;
  b.qt = 0; b.uq.shift();
  const s = BLD[b.type].s, f = nearFree(b.x + 1, b.y + s) || [b.x + 1, b.y + s];
  const u = addMil(b.o, k, f[0] + .5, f[1] + .5);
  if (b.o === 0) { S.stats.army = (S.stats.army || 0) + 1; }
  ev('mil', u);
  const p = rallyPoint(b); if (p) cmdMove([u], p[0], p[1]);
}
function trainUnit(o, b, k) {
  const d = UNIT[k];
  if (!b || b.done < 1) return BLD[b.type].name + ' ešte nie sú hotové';
  if (!b.uq) b.uq = [];
  if (b.uq.length >= UQ_MAX) return 'Rad je plný (max ' + UQ_MAX + ')';
  if (pop(o) + queued(o) + (S.blds.filter(x => x.o === o && x.type === 'tc').reduce((a, x) => a + x.q, 0)) + d.pop > cap(o)) return 'Málo miesta – postav dom';
  const m = missing(o, d.cost); if (m) return m;
  pay(o, d.cost); b.uq.push(k); return '';
}
function untrainUnit(o, b) { if (b && b.uq && b.uq.length) { const k = b.uq.pop(); if (!b.uq.length) b.qt = 0; refund(o, UNIT[k].cost); } }
// milStep (boj vojakov) je v combat.js
function train(o, b) {
  if (!b || b.done < 1) return 'Centrum ešte nie je hotové';
  if (pop(o) + b.q + queued(o) >= cap(o)) return 'Málo miesta – postav dom';
  if (b.q >= 5) return 'Rad je plný (max 5)';
  if (!pay(o, VIL.cost)) return 'Málo jedla';
  b.q++; return '';
}
function untrain(o, b) { if (b && b.q > 0) { b.q--; if (!b.q) b.qt = 0; refund(o, VIL.cost); } }

// ---------- príkazy ----------
function cmdTarget(us, t) {
  // t = zdroj alebo budova
  for (const u of us) {
    u.path = null; u.pk = null; u.fail = 0; u.gk = null; u.trq = 0;
    if (t.tr) { u.task = 'treasure'; u.tgt = t.id; continue; }
    if (u.k && UNIT[u.k]) {   // vojak: nepriateľa a divú zver napadne, inak dôjde k cieľu
      if (isFoe(t, u.o) || (t.an && !t.dead && ANIMAL[t.an].wild)) { cmdAttack([u], t); continue; }
      const s = t.type ? BLD[t.type].s : 1; u.task = 'move'; u.path = null; u.prev = null;
      u.tx = t.type ? t.x + s / 2 : t.x + .5; u.ty = t.type ? t.y + s + .6 : t.y + 1.2; continue;
    }
    if (u.k === 'exp') {   // prieskumník: útok na zver, inak len dôjde k cieľu
      if (u.down) continue;
      if ((t.an && !t.dead && ANIMAL[t.an].wild) || (isFoe(t, u.o) && !t.type)) { u.task = 'attack'; u.tgt = t.id; u.at = 0; u.man = 1; }
      else { const s = t.type ? BLD[t.type].s : 1; u.task = 'move'; u.tx = t.an ? t.x : t.x + s / 2; u.ty = t.an ? t.y + .8 : t.y + s + .5; }
      continue;
    }
    if (isFoe(t, u.o)) continue;   // osadníci neútočia
    // poškodená vlastná budova: oprava (potom sa vráti k práci)
    if (t.type && t.o === u.o && t.done >= 1 && t.dmg > 0) { rememberWork(u); u.task = 'repair'; u.tgt = t.id; continue; }
    if (!t.t && t.done < 1) rememberWork(u); else u.prev = null;
    if (t.an) { u.task = 'gather'; u.tgt = t.id; u.ck = 'f'; u.hk = t.an; u.at = 0; }
    else if (t.t) { u.task = 'gather'; u.tgt = t.id; u.ck = NODE[t.t].k; }
    else if (t.done < 1) { u.task = 'build'; u.tgt = t.id; }
    else if (t.type === 'farm') { u.task = 'gather'; u.tgt = t.id; u.ck = 'f'; }
    else { u.task = 'move'; u.tx = t.x + BLD[t.type].s / 2; u.ty = t.y + BLD[t.type].s + .5; }
  }
}
// presun: skupina ide v útvare (štvorec okolo cieľa), vojaci s väčšími rozostupmi
function cmdMove(us, x, y) {
  const n = us.length, cols = Math.max(1, Math.ceil(Math.sqrt(n))), rows = Math.ceil(n / cols);
  const gap = us.some(u => u.k === 'cav') ? 1.15 : us.some(u => u.k && UNIT[u.k]) ? .9 : .7;
  // jazda vpredu, potom pešiaci, lukostrelci vzadu
  const ord = { cav: 0, pike: 1, archer: 3 };
  const list = us.slice().sort((a, b) => (ord[a.k] ?? 2) - (ord[b.k] ?? 2));
  list.forEach((u, i) => {
    u.task = 'move'; u.path = null; u.pk = null; u.prev = null; u.gk = null;
    const c = i % cols, r = Math.floor(i / cols);
    let tx = x + (c - (cols - 1) / 2) * gap, ty = y + (r - (rows - 1) / 2) * gap;
    if (!walk(Math.floor(tx), Math.floor(ty))) { tx = x; ty = y; }
    u.tx = CL(tx, .5, S.mw - .5); u.ty = CL(ty, .5, S.mh - .5);
  });
}
function placeBuilding(o, type, x, y, builders) {
  if (!canPlace(type, x, y)) return 'Tu sa nedá stavať';
  const m = missing(o, BLD[type].cost); if (m) return m;
  pay(o, BLD[type].cost);
  const b = addBld(o, type, x, y, false);
  builders.forEach(u => { rememberWork(u); u.gk = null; u.task = 'build'; u.tgt = b.id; u.path = null; u.pk = null; });
  return b;
}
function cancelBuilding(b) {
  if (b.done >= 1) return;
  const c = BLD[b.type].cost, r = {}; for (const k in c) r[k] = Math.floor(c[k] * (1 - b.done));
  refund(b.o, r); removeBld(b);
}
