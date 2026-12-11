// ===== Logika: osadníci, budovy, suroviny =====
const ev = (type, d) => { if (window.gameEvent) gameEvent(type, d); };

const pop = o => S.units.filter(u => u.o === o).length;
const cap = o => Math.min(POP_MAX, S.blds.reduce((a, b) => a + (b.o === o && b.done >= 1 ? (BLD[b.type].pop || 0) : 0), 0));
const kindOf = t => t.t ? NODE[t.t].k : 'f';
const rectDist = (u, x, y, s) => D(u.x, u.y, CL(u.x, x, x + s), CL(u.y, y, y + s));

function canPay(o, c) { const r = S.pl[o].res; for (const k in c) if (r[k] < c[k]) return false; return true; }
function pay(o, c) { if (!canPay(o, c)) return false; const r = S.pl[o].res; for (const k in c) r[k] -= c[k]; return true; }
function refund(o, c) { const r = S.pl[o].res; for (const k in c) r[k] += c[k]; }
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
  const sp = VIL.speed * dt;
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
function setIdle(u) { u.prev = null; u.task = 'idle'; u.path = null; u.pk = null; u.fail = 0; }

// ---------- jeden osadník ----------
function upUnit(u, dt) {
  u.moving = false; u.working = false;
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
      if (b.type === 'farm' && !farmTaken(b, u)) { u.task = 'gather'; u.ck = 'f'; u.prev = null; return; }
      // po dostavaní sa osadník vráti k práci, ktorú robil predtým
      if (u.prev) { const p = u.prev; u.prev = null; u.task = 'gather'; u.ck = p.ck; u.tgt = BYID.has(p.tgt) ? p.tgt : 0; u.path = null; u.pk = null; u.fail = 0; return; }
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
    // plné ruky (alebo iný druh) -> do centra
    if (u.carry >= CARRY || (u.carry && (!t || kindOf(t) !== u.ck))) {
      const d = dropOf(u); if (!d) { setIdle(u); return; }
      const s = BLD[d.type].s, r = goNear(u, 'd' + d.id, d.x, d.y, s, false, () => pathToBld(u, d), dt);
      if (r === -1) { setIdle(u); return; }
      if (r === 1) {
        S.pl[u.o].res[u.ck] += u.carry;
        if (u.o === 0) S.stats.gathered[u.ck] += u.carry;
        ev('gather', { o: u.o, k: u.ck, n: u.carry });
        u.carry = 0; u.pk = null;
      }
      return;
    }
    if (!t) {
      const k = u.ck || 'f', n = nearestNode(k, u.x, u.y, 14);
      if (n) { u.tgt = n.id; u.pk = null; } else if (k === 'f' && (t = freeFarm(u))) { u.tgt = t.id; } else setIdle(u);
      return;
    }
    const isFarm = !t.t, s = isFarm ? BLD.farm.s : 1;
    const r = goNear(u, 'g' + t.id, t.x, t.y, s, isFarm, () => isFarm ? pathToBld(u, t) : pathToNode(u, t), dt);
    if (r === -1) {
      // nedá sa k nemu dostať – skúsime iný rovnakého druhu
      u.tried = (u.tried || 0) + 1;
      if (u.tried > 3 || isFarm) { u.tried = 0; setIdle(u); return; }
      const k = kindOf(t); let best = null, bd = 1e9;
      for (const n of S.nodes) if (n !== t && NODE[n.t].k === k) { const d = D(u.x, u.y, n.x, n.y) + (n.id === u.lastBad ? 999 : 0); if (d < bd) { bd = d; best = n; } }
      u.lastBad = t.id; if (best) { u.tgt = best.id; u.pk = null; } else setIdle(u);
      return;
    }
    if (r === 1) {
      u.tried = 0; u.ck = kindOf(t); u.working = true;
      if (!isFarm) face(u, t.x + .5, t.y + .5); else if (Math.random() < dt * .3) u.dir = -u.dir;
      u.t += dt;
      const rate = isFarm ? GATHER.farm : GATHER[u.ck];
      while (u.t >= rate) {
        u.t -= rate; u.carry++;
        if (!isFarm && !NODE[t.t].inf) { t.a--; if (t.a <= 0) { removeNode(t); break; } }
        if (u.carry >= CARRY) break;
      }
    }
  }
}
function farmTaken(f, me) { return S.units.some(x => x !== me && x.task === 'gather' && x.tgt === f.id); }
function freeFarm(u) {
  let best = null, bd = 1e9;
  for (const b of S.blds) if (b.o === u.o && b.type === 'farm' && b.done >= 1 && !farmTaken(b, u)) { const d = D(u.x, u.y, b.x, b.y); if (d < bd) { bd = d; best = b; } }
  return best;
}

// ---------- budovy ----------
function upBlds(dt) {
  for (const b of S.blds) if (b.type === 'tc' && b.done >= 1 && b.q > 0) {
    if (pop(b.o) >= cap(b.o)) { b.wait = true; continue; }
    b.wait = false; b.qt += dt;
    if (b.qt >= VIL.time) {
      b.qt = 0; b.q--;
      const f = nearFree(b.x + 1, b.y + 3) || [b.x + 1, b.y + 3];
      const u = addUnit(b.o, f[0] + .5, f[1] + .5);
      if (b.o === 0) S.stats.trained++;
      ev('trained', u);
      // zhromaždisko: ak je nastavené, osadník ide rovno pracovať
      if (b.rally) { const t = BYID.get(b.rally); if (t) cmdTarget([u], t); }
    }
  }
}
function train(o, b) {
  if (!b || b.done < 1) return 'Centrum ešte nie je hotové';
  if (pop(o) + b.q >= cap(o)) return 'Málo miesta – postav dom';
  if (b.q >= 5) return 'Rad je plný (max 5)';
  if (!pay(o, VIL.cost)) return 'Málo jedla';
  b.q++; return '';
}
function untrain(o, b) { if (b && b.q > 0) { b.q--; if (!b.q) b.qt = 0; refund(o, VIL.cost); } }

// ---------- príkazy ----------
function cmdTarget(us, t) {
  // t = zdroj alebo budova
  for (const u of us) {
    u.path = null; u.pk = null; u.fail = 0;
    if (!t.t && t.done < 1) rememberWork(u); else u.prev = null;
    if (t.t) { u.task = 'gather'; u.tgt = t.id; if (u.ck !== NODE[t.t].k && !u.carry) u.ck = NODE[t.t].k; }
    else if (t.done < 1) { u.task = 'build'; u.tgt = t.id; }
    else if (t.type === 'farm') { u.task = 'gather'; u.tgt = t.id; }
    else if (BLD[t.type].drop && u.carry) { u.task = 'gather'; u.tgt = 0; }
    else { u.task = 'move'; u.tx = t.x + BLD[t.type].s / 2; u.ty = t.y + BLD[t.type].s + .5; }
  }
}
function cmdMove(us, x, y) {
  us.forEach((u, i) => {
    u.task = 'move'; u.path = null; u.pk = null; u.prev = null;
    u.tx = x + (i % 3 - 1) * .7; u.ty = y + Math.floor(i / 3) * .7;
  });
}
function placeBuilding(o, type, x, y, builders) {
  if (!canPlace(type, x, y)) return 'Tu sa nedá stavať';
  const m = missing(o, BLD[type].cost); if (m) return m;
  pay(o, BLD[type].cost);
  const b = addBld(o, type, x, y, false);
  builders.forEach(u => { rememberWork(u); u.task = 'build'; u.tgt = b.id; u.path = null; u.pk = null; });
  return b;
}
function cancelBuilding(b) {
  if (b.done >= 1) return;
  const c = BLD[b.type].cost, r = {}; for (const k in c) r[k] = Math.floor(c[k] * (1 - b.done));
  refund(b.o, r); removeBld(b);
}
