// ===== Bot (počítačový súper) – celý Objaviteľský vek =====
// E2 hospodárstvo: stály tréning, domy včas, práca podľa fázy (bobule → lov → farmy + mlyny, ohrada od Stredného).
// E3 prieskumník: špirála okolo základne, poklady so strážcami, ktorých porazí, ústup pri málo životoch.
//    Bot vidí len to, čo objavil (vlastná hrubá mapa objavenia po bunkách 4×4).
// E4 trh: vylepšenia podľa toho, čo najviac zbiera, obchod (od Ťažkého), postup do Koloniálneho veku.

const BOT = { berryR: 16, huntR: 26, herdN: 6 };   // dosah bobúľ a lovu od centra, koľko zvierat chová v ohrade

function bot(o) {
  const pl = S.pl[o], r = pl.res;
  const tc = S.blds.find(b => b.o === o && b.type === 'tc' && b.done >= 1);
  if (!tc) { if (pl.bell) pl.bell = 0; return; }
  const df = DIFF[pl.diff == null ? 1 : pl.diff];
  const cx = tc.x + 1.5, cy = tc.y + 1.5;
  const my = S.units.filter(u => u.o === o && isVil(u));
  const mine = t => S.blds.filter(b => b.o === o && b.type === t);
  const farms = mine('farm'), mills = mine('mill'), pens = mine('pen'), houses = mine('house');
  const n = my.length;
  botReveal(o);
  botExplorer(o, df, tc);

  // ---- 1. stály tréning osadníkov ----
  // osadníkov najviac botVilMax (zvyšok miesta je pre vojsko – army.js)
  while (tc.q < df.q && n + tc.q < botVilMax(df) && pop(o) + tc.q + queued(o) < cap(o) && r.f >= VIL.cost.f) if (train(o, tc)) break;

  // ---- 2. koľko jedla ešte dá príroda okolo centra ----
  let wild = 0;
  for (const t of S.nodes) if (t.t === 'berry' && D(cx, cy, t.x, t.y) < BOT.berryR && botSees(o, t.x, t.y)) wild += t.a;
  if (df.hunt) for (const a of S.anim) if (a.an === 'deer' && a.food > 0 && D(cx, cy, a.x, a.y) < BOT.huntR && botSees(o, a.x, a.y) && !guarded(a.x, a.y)) wild += a.food;

  // ---- 3. rozdelenie práce podľa fázy ----
  const ready = pl.age === 1 && n >= df.ageVil && S.time >= df.ageMin * 60;   // čas na Koloniálny vek
  const want = shares(n, r, df, farms, mills, ready, pl.age, S.blds.some(b => b.o === o && b.type === 'stable'));
  const cnt = { f: 0, w: 0, g: 0, s: 0, i: 0 }, by = { f: [], w: [], g: [], s: [], i: [] };
  for (const u of my) if (u.task === 'gather' && cnt[u.ck] != null) { cnt[u.ck]++; by[u.ck].push(u); }

  // ---- 4. stavby (dom má prednosť a môže sa stavať popri inej stavbe) ----
  const building = S.blds.filter(b => b.o === o && b.done < 1);
  const free = cap(o) - pop(o) - tc.q - queued(o);
  if (cap(o) < POP_MAX && cap(o) < botVilMax(df) + (pl.age >= 2 ? df.army : 0) + 5 && free <= df.gap && !building.some(b => b.type === 'house') && r.w >= BLD.house.cost.w)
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
    else if ((df.techs || df.trade) && !mine('market').length && n >= 12 && !needFarm && !needMill && r.w >= BLD.market.cost.w) botBuild(o, 'market', my, tc, df.bld);
  }

  // ---- 4b. trh, vylepšenia, postup do veku ----
  botMarket(o, pl, df, my, tc, ready);
  botMilTech(o, pl, df);
  botArmy(o, pl, df, tc, my);   // v0.6f: vojsko (army.js)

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
    if (!lo || !hi || (hd < 2 && !(hi === 's' && want.s === 0) && !(hi === 'g' && want.g === 0) && !(hi === 'i' && want.i === 0))) break;
    const u = by[hi].pop(); if (!u) break;
    setIdle(u); cnt[hi]--;
  }

  // ---- 7. nečinní osadníci idú tam, kde najviac chýba ----
  pl.nf = 0;
  for (const u of my) if (u.task === 'idle') {
    let k = 'f', bs = 1e9;
    for (const q in want) { if (!want[q]) continue; const sc = cnt[q] / want[q]; if (sc < bs) { bs = sc; k = q; } }
    let t = k === 'f' ? foodTarget(o, u, cx, cy, df) : botNearest(o, k, cx, cy, u);
    if (!t && k === 'f') { pl.nf++; k = 'w'; t = botNearest(o, 'w', cx, cy, u); }   // na jedlo nie je miesto – kým bude farma, rúbe
    if (t) { cmdTarget([u], t); u.ck = k; cnt[k]++; }
  }
}

// koľko osadníkov chce bot na ktorej práci (podľa počtu ľudí a fázy hry)
function shares(n, r, df, farms, mills, ready, age, stable) {
  // pred vekom 2 šetrí jedlo (800); zlato potrebuje len na vylepšenia a obchod
  let f = ready ? .65 : n < 10 ? .7 : n < 20 ? .6 : .55, g = n < 10 ? 0 : df.trade ? (n < 20 ? .1 : .15) : .06;
  // v0.6f: vo veku 2 menej jedla (nehromadí ho), viac dreva na domy, vojsko a stavby; zlato na jazdu a vylepšenia
  if (age >= 2) {
    f = r.f > 2000 ? .3 : r.f > 1000 ? .38 : .45;
    g = r.g > 1500 ? .03 : stable || df.trade ? .1 : .06;
  }
  // kameň len na potrebu: mlyn potrebuje 50 kameňa
  const needS = farms.length && mills.length < farms.length + 1 ? BLD.mill.cost.s + 20 : 0;
  const s = r.s < needS ? (n >= 12 ? 2 : 1) : 0;
  // v0.6: od Koloniálneho veku ťaží železo na vojsko (zásoba do 1000)
  const i = age >= 2 && r.i < 1000 ? Math.round(n * (n < 20 ? .1 : .13)) : 0;
  const want = { f: Math.round(n * f), g: Math.round(n * g), s, i };
  want.w = Math.max(1, n - want.f - want.g - s - i);
  return want;
}

// jedlo pre osadníka: bobule pri centre → zver → vykŕmené zvieratá z ohrady → farma
function foodTarget(o, u, cx, cy, df) {
  const berry = botNearest(o, 'f', cx, cy, u, BOT.berryR);
  if (berry) return berry;
  if (df.hunt) {
    let best = null, bd = BOT.huntR;
    for (const a of S.anim) if (a.an === 'deer' && a.dead && a.food > 0 && freeSlot(a, u) >= 0 && botSees(o, a.x, a.y) && !guarded(a.x, a.y)) { const d = D(cx, cy, a.x, a.y); if (d < bd) { bd = d; best = a; } }
    if (best) return best;
    // na živého jeleňa naraz najviac 4 lovci, ostatní hľadajú ďalšieho
    bd = BOT.huntR;
    for (const a of S.anim) if (a.an === 'deer' && !a.dead && botSees(o, a.x, a.y) && !guarded(a.x, a.y) && S.units.filter(x => x.tgt === a.id).length < 4) { const d = D(cx, cy, a.x, a.y); if (d < bd) { bd = d; best = a; } }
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
    const rank = u => (u.task === 'idle' ? 15 : u.ck === 'w' ? 0 : u.ck === 'g' || u.ck === 's' || u.ck === 'i' ? 30 : 60) + D(u.x, u.y, x, y);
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

// najbližšia surovina s voľným miestom, ktorú bot už objavil
function botNearest(o, k, x, y, me, max = 1e9) {
  let best = null, bd = max; const full = new Set();
  for (const n of S.nodes) if (NODE[n.t].k === k) {
    const g = gkey(n); if (full.has(g)) continue;
    const d = D(x, y, n.x + .5, n.y + .5); if (d >= bd || !botSees(o, n.x, n.y)) continue;
    if (freeSlot(n, me) < 0) { full.add(g); continue; }
    bd = d; best = n;
  }
  return best;
}

// ---------- E3: mapa objavenia bota (bunky 4×4 dlaždice, ukladá sa) ----------
const BOTC = 4;
const botW = () => Math.ceil(S.mw / BOTC), botH = () => Math.ceil(S.mh / BOTC);
function botSeen(o) {
  const p = S.pl[o], N = botW() * botH();
  if (!p.sg || p.sg.length !== N) p.sg = new Array(N).fill(0);
  return p.sg;
}
function botSees(o, x, y) { const sg = S.pl[o].sg; return !sg || sg[Math.floor(x / BOTC) + Math.floor(y / BOTC) * botW()] === 1; }
function botReveal(o) {
  const sg = botSeen(o), w = botW(), h = botH();
  const mark = (x, y, r) => {
    const c0 = Math.max(0, Math.floor((x - r) / BOTC)), c1 = Math.min(w - 1, Math.floor((x + r) / BOTC)),
      d0 = Math.max(0, Math.floor((y - r) / BOTC)), d1 = Math.min(h - 1, Math.floor((y + r) / BOTC)), rr = r + BOTC * .5;
    for (let j = d0; j <= d1; j++) for (let i = c0; i <= c1; i++) if (D(x, y, (i + .5) * BOTC, (j + .5) * BOTC) <= rr) sg[i + j * w] = 1;
  };
  for (const u of S.units) if (u.o === o && !u.down) mark(u.x, u.y, losOf(u));
  for (const b of S.blds) if (b.o === o) { const s = BLD[b.type].s; mark(b.x + s / 2, b.y + s / 2, (b.type === 'tc' ? LOS.tc : LOS.bld) + s / 2); }
}

// ---------- E3: prieskumník bota ----------
function botExplorer(o, df, tc) {
  const u = S.units.find(v => v.o === o && v.k === 'exp');
  if (!u || u.down) { if (u) u.ret = 0; return; }
  const hx = tc.x + 1.5, hy = tc.y + 4.5;
  // ústup: domov, kým sa nevylieči
  if (u.ret) {
    if (u.hp >= EXP.hp * .6) u.ret = 0;   // vylieči sa (mimo boja) a pokračuje
    else { if (u.task !== 'move' && D(u.x, u.y, hx, hy) > 3) cmdMove([u], hx, hy); return; }
  }
  // ústup len z boja; pri obyčajnom prieskume chodí aj zranený, len si nevyberá ťažké poklady
  if (u.hp < EXP.hp * df.ret && (u.task === 'attack' || u.task === 'treasure')) { u.ret = 1; u.trq = 0; cmdMove([u], hx, hy); return; }
  if (u.task === 'attack' || u.task === 'treasure') return;
  // poklad, ktorého strážcov porazí (najbližší)
  let best = null, bd = 1e9;
  for (const t of S.tr) if (t.lvl <= df.trs && botSees(o, t.x, t.y) && canBeat(u, guardsOf(t))) { const d = D(u.x, u.y, t.x, t.y); if (d < bd) { bd = d; best = t; } }
  if (best && (u.task === 'idle' || bd < 14)) { cmdTarget([u], best); return; }
  if (u.task === 'move') return;
  // špirála: najbližšia neobjavená bunka (bližšie k základni má prednosť)
  const sg = botSeen(o), w = botW(), h = botH();
  let bx = -1, by = -1, bs = 1e9;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!sg[i + j * w]) {
    const x = (i + .5) * BOTC, y = (j + .5) * BOTC;
    const sc = D(x, y, hx, hy) + D(x, y, u.x, u.y) * .6 + (u.bad && u.bad.includes(i + j * w) ? 999 : 0);
    if (sc < bs) { bs = sc; bx = i; by = j; }
  }
  if (bx < 0) return;   // celá mapa objavená
  const f = nearFree(Math.floor((bx + .5) * BOTC), Math.floor((by + .5) * BOTC), 3);
  if (!f) { sg[bx + by * w] = 1; return; }   // bunka plná stromov/kameňa – berieme ako objavenú
  // keď sa k bunke nedá dostať, nabudúce ju preskočí
  if (u.lastEx === bx + by * w && D(u.x, u.y, f[0], f[1]) > 3) { u.bad = (u.bad || []).concat(u.lastEx).slice(-20); }
  u.lastEx = bx + by * w;
  cmdMove([u], f[0] + .5, f[1] + .5);
}
// zvládne prieskumník strážcov? (hrubý odhad boja: najprv najslabší, všetci živí útočia naraz)
function canBeat(u, gs) {
  if (!gs.length) return true;
  const my = EXP.dmg / EXP.rof, l = gs.map(a => ({ h: a.hp, dps: ANIMAL[a.an].dmg / ANIMAL[a.an].rof })).sort((a, b) => a.h - b.h);
  let hp = u.hp;
  for (let i = 0; i < l.length; i++) { let dps = 0; for (let k = i; k < l.length; k++) dps += l[k].dps; hp -= dps * l[i].h / my; }
  return hp > EXP.hp * .3;
}

// ---------- E4: trh, vylepšenia, postup do veku ----------
// práca → vylepšenia na trhu (najprv vek 1, potom vek 2)
const TECH_FOR = { hunt: ['dogs'], berry: ['basket'], tree: ['saw', 'gangsaw'], gold: ['placer', 'shafts'], stone: ['chisel'], iron: ['carts'], farm: ['drill'] };
const nextTech = (o, rk) => TECH_FOR[rk].find(id => !techDone(o, id) && plOf(o).age >= TECH[id].age);
function botMarket(o, pl, df, my, tc, ready) {
  const r = pl.res;
  const mk = S.blds.find(b => b.o === o && b.type === 'market' && b.done >= 1);
  const aging = tc.rs === 'age';
  // postup do Koloniálneho veku
  if (ready && !aging && AGE_UP[pl.age + 1]) {
    if (canPay(o, AGE_UP[pl.age + 1].cost)) { startAge(o, tc); return; }
    if (mk && df.trade) {   // chýbajúce jedlo dokúpi: predá drevo, za zlato kúpi jedlo
      if (r.w >= 400 && r.g < buyPrice(o, 'f')) trade(o, 'w', false);
      if (r.g >= buyPrice(o, 'f') + 50 && r.f < AGE_UP[pl.age + 1].cost.f) trade(o, 'f', true);
    }
  }
  if (!mk) return;
  // vylepšenie podľa toho, na čom robí najviac ľudí
  const done = Object.keys(pl.tech).filter(id => pl.tech[id] === 1 && TECH[id] && TECH[id].b === 'market').length;
  if (!mk.rs && done < df.techs) {
    const cnt = {};
    for (const u of my) if (u.task === 'gather') {
      const t = BYID.get(u.tgt); if (!t) continue;
      const rk = t.t ? NODE[t.t].rate : t.an ? ANIMAL[t.an].rate : 'farm';
      cnt[rk] = (cnt[rk] || 0) + 1;
    }
    const order = Object.keys(TECH_FOR).filter(rk => (cnt[rk] || 0) >= 3 && nextTech(o, rk)).sort((a, b) => cnt[b] - cnt[a]);
    const keep = ready && !aging ? AGE_UP[pl.age + 1].cost.f : VIL.cost.f;   // jedlo na vek / na osadníka necháva
    for (const rk of order) {
      const id = nextTech(o, rk), c = TECH[id].cost;
      if ((r.f || 0) - (c.f || 0) >= keep && (r.w || 0) - (c.w || 0) >= 50 && canPay(o, c)) { startTech(o, mk, id); break; }
    }
  }
  // obchod (Ťažký a Najťažší): prebytky premení na to, čo chýba
  if (df.trade) {
    if (r.w > 1200) trade(o, 'w', false);
    if (r.s < 60 && r.g > buyPrice(o, 's') + 200) trade(o, 's', true);
    if (pl.age > 1 && r.g > 800 && r.f < 600) trade(o, 'f', true);
    // v0.6f: chýba drevo na vojsko a domy – predá prebytok jedla a za zlato kúpi drevo
    if (pl.age > 1 && r.w < 250) {
      if (r.f > 1500) trade(o, 'f', false);
      if (r.g > buyPrice(o, 'w') + 150) trade(o, 'w', true);
    }
  }
}

// ---------- v0.6e: vylepšenia v kasárňach a stajniach (počet podľa obtiažnosti – mtech) ----------
// najprv pre druh jednotky, ktorého má najviac; jedlo si necháva na osadníka
function botMilTech(o, pl, df) {
  if (!df.mtech || pl.age < 2) return;
  const done = Object.keys(pl.tech).filter(id => pl.tech[id] === 1 && TECH[id] && TECH[id].u).length;
  if (done >= df.mtech) return;
  const cnt = {}; for (const u of S.units) if (u.o === o && isMil(u)) cnt[u.k] = (cnt[u.k] || 0) + 1;
  const ids = Object.keys(TECH).filter(id => TECH[id].u && !techDone(o, id) && !techBusy(o, id))
    .sort((a, b) => (cnt[Object.keys(TECH[b].u)[0]] || 0) - (cnt[Object.keys(TECH[a].u)[0]] || 0));
  for (const id of ids) {
    const b = S.blds.find(x => x.o === o && x.type === TECH[id].b && x.done >= 1 && !x.rs);
    if (!b) continue;
    const c = TECH[id].cost;
    if ((pl.res.f || 0) - (c.f || 0) >= VIL.cost.f && canPay(o, c)) { startTech(o, b, id); return; }
  }
}
