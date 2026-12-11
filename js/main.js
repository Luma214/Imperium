// ===== Hlavná slučka, ukladanie, spustenie =====
window.PAUSED = false;
const SAVE_KEY = 'imperium2';

function save() { if (!S) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function hasSave() { try { const j = localStorage.getItem(SAVE_KEY); return !!j && JSON.parse(j).v === 2; } catch (e) { return false; } }
function loadGame() {
  try {
    const j = localStorage.getItem(SAVE_KEY); if (!j) return false;
    const s = JSON.parse(j); if (s.v !== 2) return false;
    S = s; rebuildGrid(); UI.sel = { units: [], obj: 0 }; UI.place = null; focusHome(); return true;
  } catch (e) { return false; }
}
function startGame(opts) {
  newWorld(opts || {}); UI.sel = { units: [], obj: 0 }; UI.place = null;
  focusHome(); save(); if (window.gameEvent) gameEvent('start', S);
}
function focusHome() {
  cam.z = 1;
  const tc = S.blds.find(b => b.o === 0 && b.type === 'tc');
  if (tc) centerCam(tc.x + 1.5, tc.y + 3);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

let last = performance.now(), mmT = 0, botT = 0, saveT = 0, uiT = 0;
function step(dt) {
  S.time += dt;
  for (const u of S.units) upUnit(u, dt);
  upBlds(dt);
  if ((botT += dt) > 1.5) { botT = 0; S.pl.forEach((p, o) => { if (p.bot) bot(o); }); }
}
function loop(now) {
  let dt = Math.min(.1, (now - last) / 1000); last = now;
  const fd = dt;
  if (S && !PAUSED) {
    dt *= SET.speed || 1;
    while (dt > 0) { const d = Math.min(.05, dt); step(d); dt -= d; }
    if ((saveT += fd) > 15) { saveT = 0; save(); }
    if ((uiT += fd) > .2) { uiT = 0; drawTop(); drawPanel(); if (window.tickProfile) tickProfile(); }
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
