// ===== Vylepšenia, trh, postup do vekov =====
const plOf = o => { const p = S.pl[o]; if (!p.tech) p.tech = {}; if (!p.mkt) p.mkt = { f: 100, w: 100, s: 100, i: 100 }; if (p.mkt.i == null) p.mkt.i = 100; if (p.res.i == null) p.res.i = 0; if (!p.age) p.age = 1; return p; };
// násobok rýchlosti zberu podľa vylepšení
function gMul(o, rate) { const t = plOf(o).tech; let m = 1; for (const id in t) if (t[id] === 1 && TECH[id].eff[rate]) m += TECH[id].eff[rate]; return m; }
// jednotka po vylepšeniach (kasárne, stajne): životy a útok × násobok; výsledok sa pamätá podľa násobku
function uMul(o, k) { const t = plOf(o).tech; let m = 1; for (const id in t) if (t[id] === 1 && TECH[id] && TECH[id].u && TECH[id].u[k]) m += TECH[id].u[k]; return m; }
const UST = new Map();
function uStat(o, k) {
  const m = uMul(o, k), key = k + ':' + m; let st = UST.get(key);
  if (!st) { const d = UNIT[k]; st = Object.assign({}, d, { hp: Math.round(d.hp * m), dmg: d.dmg * m }); UST.set(key, st); }
  return st;
}
const techDone = (o, id) => plOf(o).tech[id] === 1;
const techBusy = (o, id) => S.blds.some(b => b.o === o && b.rs === id);
function startTech(o, b, id) {
  const d = TECH[id];
  if (!b || b.done < 1 || b.type !== d.b) return 'Budova nie je hotová';
  if (techDone(o, id) || techBusy(o, id)) return 'Už sa skúma';
  if (b.rs) return 'Budova už niečo skúma';
  if (plOf(o).age < d.age) return 'Potrebuješ ' + AGES[d.age];
  const m = missing(o, d.cost); if (m) return m;
  pay(o, d.cost); b.rs = id; b.rt = 0; return '';
}
function cancelTech(o, b) { if (b && b.rs) { refund(o, b.rs === 'age' ? AGE_UP[plOf(o).age + 1].cost : TECH[b.rs].cost); b.rs = null; b.rt = 0; } }
// postup do ďalšieho veku (v centre mesta)
function startAge(o, b) {
  const p = plOf(o), nx = AGE_UP[p.age + 1];
  if (!nx) return 'Ďalší vek ešte nie je v hre';
  if (!b || b.type !== 'tc' || b.done < 1) return 'Centrum nie je hotové';
  if (S.blds.some(x => x.o === o && x.rs === 'age')) return 'Postup už prebieha';
  const m = missing(o, nx.cost); if (m) return m;
  pay(o, nx.cost); b.rs = 'age'; b.rt = 0; return '';
}
function upTech(dt) {
  for (const b of S.blds) if (b.rs && b.done >= 1) {
    const p = plOf(b.o), time = b.rs === 'age' ? AGE_UP[p.age + 1].time : TECH[b.rs].time;
    b.rt += dt;
    if (b.rt < time) continue;
    if (b.rs === 'age') { p.age++; ev('age', { o: b.o, age: p.age }); if (b.o === 0) msg('🎉 ' + AGES[p.age] + '!'); else if (window.msg) msg(p.name + ' postúpil do: ' + AGES[p.age]); }
    else {
      const d = TECH[b.rs], hurt = [];
      if (d.u) for (const u of S.units) if (u.o === b.o && d.u[u.k]) hurt.push([u, maxHp(u)]);
      p.tech[b.rs] = 1;
      for (const [u, old] of hurt) u.hp = u.hp * maxHp(u) / old;   // ranení si zachovajú pomer životov
      ev('tech', { o: b.o, id: b.rs }); if (b.o === 0) msg('Vylepšenie hotové: ' + TECH[b.rs].name); }
    b.rs = null; b.rt = 0;
  }
  // ceny na trhu sa pomaly vracajú k základu
  for (let o = 0; o < S.pl.length; o++) { const m = plOf(o).mkt; for (const k in m) m[k] += (MARKET.base - m[k]) * Math.min(1, MARKET.back / 100 * dt); }
}
const buyPrice = (o, k) => Math.round(plOf(o).mkt[k]);
const sellPrice = (o, k) => Math.round(plOf(o).mkt[k] * MARKET.sell);
function trade(o, k, buy) {
  const p = plOf(o), r = p.res;
  if (!S.blds.some(b => b.o === o && b.type === 'market' && b.done >= 1)) return 'Potrebuješ trh';
  if (buy) { const c = buyPrice(o, k); if (r.g < c) return 'Málo zlata'; r.g -= c; r[k] += 100; p.mkt[k] = Math.min(MARKET.max, p.mkt[k] + MARKET.step); }
  else { if (r[k] < 100) return 'Málo: ' + RES[k].name; const c = sellPrice(o, k); r[k] -= 100; r.g += c; p.mkt[k] = Math.max(MARKET.min, p.mkt[k] - MARKET.step); }
  return '';
}
