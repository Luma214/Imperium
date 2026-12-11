// ===== Bot (počítačový súper) – zatiaľ len hospodári; celý vek 1 príde v častiach E2–E4 =====
function bot(o) {
  const pl = S.pl[o], r = pl.res;
  const tc = S.blds.find(b => b.o === o && b.type === 'tc' && b.done >= 1);
  if (!tc) return;
  const my = S.units.filter(u => u.o === o && u.k !== 'exp');
  const farms = S.blds.filter(b => b.o === o && b.type === 'farm');
  const busy = S.blds.some(b => b.o === o && b.done < 1);
  const cx = tc.x + 1.5, cy = tc.y + 1.5;

  const df = DIFF[pl.diff == null ? 1 : pl.diff];
  if (tc.q < 2 && pop(o) + tc.q < df.vil) train(o, tc);
  const mills = S.blds.filter(b => b.o === o && b.type === 'mill');
  if (!busy) {
    if (cap(o) - pop(o) - tc.q <= 2 && cap(o) < POP_MAX && r.w >= BLD.house.cost.w) botBuild(o, 'house', my, tc);
    // farmy dávajú pšenicu – bez mlyna by nemal jedlo
    else if (farms.some(b => b.done >= 1) && (!mills.length || (r.p > 250 && mills.every(b => b.done >= 1))) && canPay(o, BLD.mill.cost)) botBuild(o, 'mill', my, tc);
    else if (!nearestFree('f', cx, cy, null, 12) && farms.length * BLD.farm.slots < my.length / 2 && r.w >= BLD.farm.cost.w) botBuild(o, 'farm', my, tc);
  }
  // rozdelenie práce
  const want = { f: 4, w: 4, g: 2, s: 1 }, cnt = { f: 0, w: 0, g: 0, s: 0 };
  for (const u of my) if (u.task === 'gather' && u.ck) cnt[u.ck]++;
  for (const u of my) if (u.task === 'idle') {
    let k = 'f', bs = 1e9;
    for (const q in want) { const sc = cnt[q] / want[q]; if (sc < bs) { bs = sc; k = q; } }
    let t = k === 'f' ? farms.find(b => b.done >= 1 && freeSlot(b, u) >= 0) : null;
    if (!t) t = nearestFree(k, cx, cy, u);
    if (t) { cmdTarget([u], t); u.ck = k; cnt[k]++; }
  }
}
function botBuild(o, type, my, tc) {
  const s = BLD[type].s;
  for (let i = 0; i < 80; i++) {
    const a = R(0, 6.28), d = R(4, 9), x = Math.round(tc.x + 1 + Math.cos(a) * d), y = Math.round(tc.y + 1 + Math.sin(a) * d);
    // necháme okolo budovy voľný okraj, aby sa nezastavali cesty
    if (!canPlace(type, x, y) || !canPlaceRing(x, y, s)) continue;
    const u = my.find(u => u.task !== 'build' && !u.carry) || my[0];
    if (!u) return;
    placeBuilding(o, type, x, y, [u]);
    return;
  }
}
function canPlaceRing(x, y, s) {
  for (let i = -1; i <= s; i++) for (let j = -1; j <= s; j++) if (!inMap(x + i, y + j) || G[x + i + (y + j) * S.mw]) return false;
  return true;
}
