// ===== Bot (počítačový súper) – E2: hospodárstvo =====
// Stály tréning osadníkov, domy včas, práca podľa fázy:
// bobule → lov jeleňov → farmy + mlyny (+ ohrada od Stredného), drevo, zlato, kameň len keď treba.
// Prieskumník bota (E3), trh, vylepšenia a vek 2 (E4) prídu neskôr.

const BOT = { berryR: 16, huntR: 26, herdN: 6 };   // dosah bobúľ a lovu od centra, koľko zvierat chová v ohrade

function bot(o) {
  const pl = S.pl[o], r = pl.res;
  const tc = S.blds.find(b => b.o === o && b.type === 'tc' && b.done >= 1);
  if (!tc) return;
  const df = DIFF[pl.diff == null ? 1 : pl.diff];
  const cx = tc.x + 1.5, cy = tc.y + 1.5;
  const my = S.units.filter(u => u.o === o && u.k !== 'exp');
  const mine = t => S.blds.filter(b => b.o === o && b.type === t);
  const farms = mine('farm'), mills = mine('mill'), pens = mine('pen'), houses = mine('house');
  const n = my.length;

  // ---- 1. stály tréning osadníkov ----
  while (tc.q < df.q && pop(o) + tc.q < Math.min(df.vil, cap(o)) && r.f >= VIL.cost.f) if (train(o, tc)) break;

  // ---- 2. koľko jedla ešte dá príroda okolo centra ----
  let wild = 0;
  for (const t of S.nodes) if (t.t === 'berry' && D(cx, cy, t.x, t.y) < BOT.berryR) wild += t.a;
  if (df.hunt) for (const a of S.anim) if (a.an === 'deer' && a.food > 0 && D(cx, cy, a.x, a.y) < BOT.huntR && !guarded(a.x, a.y)) wild += a.food;

  // ---- 3. rozdelenie práce podľa fázy ----
  const want = shares(n, r, df, farms, mills, wild);
  const cnt = { f: 0, w: 0, g: 0, s: 0 }, by = { f: [], w: [], g: [], s: [] };
  for (const u of my) if (u.task === 'gather' && cnt[u.ck] != null) { cnt[u.ck]++; by[u.ck].push(u); }

  // ---- 4. stavby (dom má prednosť a môže sa stavať popri inej stavbe) ----
  const building = S.blds.filter(b => b.o === o && b.done < 1);
  const free = cap(o) - pop(o) - tc.q;
  if (cap(o) < POP_MAX && cap(o) < df.vil + 5 && free <= df.gap && !building.some(b => b.type === 'house') && r.w >= BLD.house.cost.w)
    botBuild(o, 'house', my, tc, 1);
  else if (building.filter(b => b.type !== 'house').length < df.par) {
    const farmSlots = farms.length * BLD.farm.slots, doneFarms = farms.filter(b => b.done >= 1).length;
    // farma, keď príroda dochádza alebo jedlári nemajú kde pracovať (pl.nf = minule nenašli jedlo)
    const needFarm = farmSlots < want.f && (wild < Math.max(400, want.f * 120) || pl.nf > 0);
    // mlyn: prvý hneď s prvou farmou, potom zhruba 1 mlyn na farmu (farma 3,3/s, mlyn melie 3/s)
    const needMill = farms.length > 0 && (mills.length < 1 || (mills.length < doneFarms && r.p > 150 && mills.every(b => b.done >= 1)));
    const needPen = df.pen && !pens.length && n >= 14 && farms.length > 0;
    if (needMill && canPay(o, BLD.mill.cost)) botBuild(o, 'mill', my, tc, df.bld);
    else if (needFarm && !needMill && r.w >= BLD.farm.cost.w) botBuild(o, 'farm', my, tc, df.bld);
    else if (needPen && !needFarm && !needMill && r.w >= BLD.pen.cost.w + 50) botBuild(o, 'pen', my, tc, 1);
  }

  // ---- 5. ohrada: chová ovce, keď je jedla nazvyš ----
  const pen = pens.find(b => b.done >= 1);
  if (pen && r.f >= 350) {
    const herd = S.anim.filter(a => a.o === o && !a.dead).length + (pen.pq ? pen.pq.length : 0);
    if (herd < BOT.herdN && (!pen.pq || pen.pq.length < 2)) trainAnimal(o, pen, 'sheep');
  }

  // lovci, ktorých zver utiekla k strážcom pokladu, ju nechajú tak
  for (const u of my) if (u.task === 'gather' && u.hk === 'deer') { const a = BYID.get(u.tgt); if (a && guarded(a.x, a.y)) { setIdle(u); cnt.f--; } }

  // ---- 6. prerozdelenie: z príliš plnej práce presunie ľudí tam, kde chýbajú (ľahší bot pomalšie) ----
  for (let i = 0; i < df.move; i++) {
    let lo = null, hi = null, ld = 0, hd = 0;
    for (const k in want) { const d = want[k] - cnt[k]; if (d > ld) { ld = d; lo = k; } if (-d > hd) { hd = -d; hi = k; } }
    if (!lo || !hi || (hd < 2 && !(hi === 's' && want.s === 0) && !(hi === 'g' && want.g === 0))) break;
    const u = by[hi].pop(); if (!u) break;
    setIdle(u); cnt[hi]--;
  }

  // ---- 7. nečinní osadníci idú tam, kde najviac chýba ----
  pl.nf = 0;
  for (const u of my) if (u.task === 'idle') {
    let k = 'f', bs = 1e9;
    for (const q in want) { if (!want[q]) continue; const sc = cnt[q] / want[q]; if (sc < bs) { bs = sc; k = q; } }
    let t = k === 'f' ? foodTarget(o, u, cx, cy, df) : nearestFree(k, cx, cy, u);
    if (!t && k === 'f') { pl.nf++; k = 'w'; t = nearestFree('w', cx, cy, u); }   // na jedlo nie je miesto – kým bude farma, rúbe
    if (t) { cmdTarget([u], t); u.ck = k; cnt[k]++; }
  }
}

// koľko osadníkov chce bot na ktorej práci (podľa počtu ľudí a fázy hry)
function shares(n, r, df, farms, mills, wild) {
  let f = n < 10 ? .7 : n < 20 ? .6 : .55, g = n < 10 ? 0 : n < 20 ? .1 : .15;
  // kameň len na potrebu: mlyn potrebuje 50 kameňa
  const needS = farms.length && mills.length < farms.length + 1 ? BLD.mill.cost.s + 20 : 0;
  const s = r.s < needS ? (n >= 12 ? 2 : 1) : 0;
  const want = { f: Math.round(n * f), g: Math.round(n * g), s };
  want.w = Math.max(1, n - want.f - want.g - s);
  return want;
}

// jedlo pre osadníka: bobule pri centre → zver → vykŕmené zvieratá z ohrady → farma
function foodTarget(o, u, cx, cy, df) {
  const berry = nearestFree('f', cx, cy, u, BOT.berryR);
  if (berry) return berry;
  if (df.hunt) {
    let best = null, bd = BOT.huntR;
    for (const a of S.anim) if (a.an === 'deer' && a.dead && a.food > 0 && freeSlot(a, u) >= 0 && !guarded(a.x, a.y)) { const d = D(cx, cy, a.x, a.y); if (d < bd) { bd = d; best = a; } }
    if (best) return best;
    // na živého jeleňa naraz najviac 4 lovci, ostatní hľadajú ďalšieho
    bd = BOT.huntR;
    for (const a of S.anim) if (a.an === 'deer' && !a.dead && !guarded(a.x, a.y) && S.units.filter(x => x.tgt === a.id).length < 4) { const d = D(cx, cy, a.x, a.y); if (d < bd) { bd = d; best = a; } }
    if (best) return best;
  }
  for (const a of S.anim) if (a.o === o && (a.dead ? a.food > 0 && freeSlot(a, u) >= 0 : a.food >= ANIMAL[a.an].max * .9)) return a;
  return S.blds.find(b => b.o === o && b.type === 'farm' && b.done >= 1 && freeSlot(b, u) >= 0) || null;
}

// je pri bode živý strážca pokladu? (osadník by tam zahynul)
function guarded(x, y) { return S.anim.some(a => ANIMAL[a.an].guard && !a.dead && D(a.x, a.y, x, y) < GUARD.aggro + 3); }

// postaví budovu pri centre; stavajú drevorubači (aby nestál zber jedla)
function botBuild(o, type, my, tc, nb) {
  const s = BLD[type].s;
  for (let i = 0; i < 120; i++) {
    const a = R(0, 6.28), d = R(4, 8 + i / 12), x = Math.round(tc.x + 1 + Math.cos(a) * d), y = Math.round(tc.y + 1 + Math.sin(a) * d);
    // necháme okolo budovy voľný okraj, aby sa nezastavali cesty
    if (!canPlace(type, x, y) || !canPlaceRing(x, y, s)) continue;
    // poradie: drevorubač, nečinný, baník, ostatní – v rámci skupiny najbližší
    const rank = u => (u.task === 'idle' ? 15 : u.ck === 'w' ? 0 : u.ck === 'g' || u.ck === 's' ? 30 : 60) + D(u.x, u.y, x, y);
    const bs = my.filter(u => u.task !== 'build').sort((p, q) => rank(p) - rank(q)).slice(0, nb);
    if (!bs.length) return;
    placeBuilding(o, type, x, y, bs);
    return;
  }
}
function canPlaceRing(x, y, s) {
  for (let i = -1; i <= s; i++) for (let j = -1; j <= s; j++) if (!inMap(x + i, y + j) || G[x + i + (y + j) * S.mw]) return false;
  return true;
}
