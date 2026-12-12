// ===== Hlavná slučka, ukladanie, spustenie =====
window.PAUSED = false;
const SAVE_KEY = 'imperium2';

function save() { if (!S) return; fogSave(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function hasSave() { try { const j = localStorage.getItem(SAVE_KEY); return !!j && JSON.parse(j).v === 2; } catch (e) { return false; } }
function loadGame() {
  try {
    const j = localStorage.getItem(SAVE_KEY); if (!j) return false;
    const s = JSON.parse(j); if (s.v !== 2) return false;
    S = s; migrate(); rebuildGrid(); if (!S.ver) { groupMines(); S.ver = 1; }
    if (S.ver < 3) { S.tr = S.tr || []; for (const u of S.units) if (u.hp == null) u.hp = VIL.hp; }
    if (S.ver < 2) { S.anim = []; spawnDeer(S.blds.filter(b => b.type === 'tc').sort((a, b) => a.o - b.o).slice(0, S.pl.length).map(b => [b.x, b.y])); S.ver = 2; }
    if (S.ver < 3) { const bs = S.blds.filter(b => b.type === 'tc').sort((a, b) => a.o - b.o).slice(0, S.pl.length); bs.forEach(b => addExplorer(b.o, b.x + 3.5, b.y + 3.5)); spawnTreasures(bs.map(b => [b.x, b.y])); S.ver = 3; }
    if (S.ver < 4) {   // v0.5e1: pšenica, mlyn, kráľovstvá a obtiažnosť
      const names = KINGDOMS.slice().sort(() => Math.random() - .5);
      S.pl.forEach((p, o) => { p.res.p = p.res.p || 0; p.got = p.got || 0; if (o && PNAME.includes(p.name)) p.name = names[o - 1]; if (o && p.diff == null) p.diff = 1; });
      S.stats.gathered.p = S.stats.gathered.p || 0; S.ver = 4;
    }
    if (S.ver < 5) {   // v0.6a: železo – nová surovina a železné bane (pri každom centre 1 + pár po mape)
      S.pl.forEach(p => { p.res.i = p.res.i || 0; if (p.mkt) p.mkt.i = p.mkt.i || 100; });
      S.dead = []; S.stats.gathered.i = 0;
      const bs = S.blds.filter(b => b.type === 'tc').sort((a, b) => a.o - b.o).slice(0, S.pl.length);
      bs.forEach(b => ironNear(b.x, b.y));
      for (let i = 0, k = 0; i < S.pl.length && k < 300; k++) {
        const x = RI(8, S.mw - 9), y = RI(8, S.mh - 9);
        if (bs.every(b => D(x, y, b.x + 1, b.y + 1) > 22) && S.nodes.every(n => !NODE[n.t].inf || D(n.x, n.y, x, y) > 14) && mine('iron', x, y)) i++;
      }
      S.ver = 5;
    }
    fogInit(); UI.sel = { units: [], obj: 0 }; UI.place = null; focusHome(); return true;
  } catch (e) { return false; }
}
// staré uloženie (v0.4) -> v0.5a
function migrate() {
  if (S.ver) return;
  for (const u of S.units) { if (u.carry) { S.pl[u.o].res[u.ck || 'f'] += u.carry; u.carry = 0; } u.gk = null; }
  // farmy mali 2×2 a 1 osadníka – nové sú 3×3 pre 5, staré zbúrame a vrátime drevo
  S.blds = S.blds.filter(b => { if (b.type !== 'farm') return true; S.pl[b.o].res.w += 60; return false; });
  for (const b of S.blds) if (typeof b.rally === 'number') b.rally = { id: b.rally };
}
function startGame(opts) {
  newWorld(opts || {}); fogInit(); UI.sel = { units: [], obj: 0 }; UI.place = null;
  focusHome(); save(); if (window.gameEvent) gameEvent('start', S);
}
function focusHome() {
  cam.z = 1;
  const tc = S.blds.find(b => b.o === 0 && b.type === 'tc');
  if (tc) centerCam(tc.x + 1.5, tc.y + 3);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

let fogT = 0, last = performance.now(), mmT = 0, saveT = 0, uiT = 0;
function step(dt) {
  S.time += dt;
  for (const u of S.units) upUnit(u, dt);
  if (S.dead && S.dead.length && S.time - S.dead[0].t > CORPSE) S.dead = S.dead.filter(c => S.time - c.t <= CORPSE);
  spread(dt); upBlds(dt); if (window.upDefense) upDefense(dt); upPens(dt); upAnimals(dt); upTech(dt); upMills(dt);
  if ((fogT += dt) > .25) { fogT = 0; fogUpdate(); }
  // každý bot rozmýšľa tak často, ako mu dovolí obtiažnosť
  S.pl.forEach((p, o) => { if (!p.bot) return; p.bt = (p.bt || 0) + dt; if (p.bt >= DIFF[p.diff == null ? 1 : p.diff].think) { p.bt = 0; bot(o); } });
}
function loop(now) {
  let dt = Math.min(.1, (now - last) / 1000); last = now;
  const fd = dt;
  if (S && !PAUSED) {
    dt *= SET.speed || 1;
    while (dt > 0) { const d = Math.min(.05, dt); step(d); dt -= d; }
    if ((saveT += fd) > 15) { saveT = 0; save(); }
    if ((uiT += fd) > .2) { uiT = 0; drawTop(); drawPanel(); if (window.tickProfile) tickProfile(); if (window.drawTable) drawTable(); }
  }
  camStep(fd);
  updatePlace();
  draw();
  if (S && (mmT += fd) > .07) { mmT = 0; drawMini(); }
  requestAnimationFrame(loop);
}

loadAssets(() => {
  $('loading').style.display = 'none'; mmResize();
  if (window.showMenu) showMenu();
  else { if (!loadGame()) startGame({}); }
  requestAnimationFrame(loop);
}, p => { $('lbar').style.width = Math.round(p * 100) + '%'; });
