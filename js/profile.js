// ===== Profil Panovníka: meno, XP, tituly, štatistiky, Kronika činov =====
const PROF_KEY = 'imperium_profil';
const ACH = [
  { id: 'drevo1', name: 'Prvá trieska', desc: 'Zozbieraj prvé drevo', test: p => p.tot.w >= 1 },
  { id: 'dom', name: 'Strecha nad hlavou', desc: 'Postav prvý dom', test: p => p.tot.b_house >= 1 },
  { id: 'farma', name: 'Roľník', desc: 'Postav farmu', test: p => p.tot.b_farm >= 1 },
  { id: 'vil10', name: 'Dedinka', desc: 'Maj naraz 10 osadníkov', test: p => p.best.pop >= 10 },
  { id: 'drevo', name: 'Drevorubač', desc: 'Zozbieraj spolu 1 000 dreva', test: p => p.tot.w >= 1000 },
  { id: 'jedlo', name: 'Plné sýpky', desc: 'Zozbieraj spolu 1 000 jedla', test: p => p.tot.f >= 1000 },
  { id: 'kamen', name: 'Kameňolom', desc: 'Vyťaž spolu 500 kameňa', test: p => p.tot.s >= 500 },
  { id: 'zlato', name: 'Zlatá horúčka', desc: 'Vyťaž spolu 500 zlata', test: p => p.tot.g >= 500 },
  { id: 'zelezo', name: 'Železná ruka', desc: 'Vyťaž spolu 500 železa', test: p => (p.tot.i || 0) >= 500 },
  { id: 'stav10', name: 'Staviteľ', desc: 'Postav spolu 10 budov', test: p => p.tot.built >= 10 },
  { id: 'vil20', name: 'Rastúca dedina', desc: 'Maj naraz 20 osadníkov', test: p => p.best.pop >= 20 },
  { id: 'tc2', name: 'Druhé mesto', desc: 'Postav ďalšie centrum mesta', test: p => p.tot.b_tc >= 1 },
  { id: 'panos', name: 'Pasovanie', desc: 'Získaj titul Panoš', test: p => p.lvl >= 3 },
  { id: 'bohac', name: 'Pokladnica', desc: 'Maj naraz 1 000 z každej suroviny', test: p => p.best.rich },
  { id: 'vil50', name: 'Mestečko', desc: 'Maj naraz 50 osadníkov', test: p => p.best.pop >= 50 },
  { id: 'stav50', name: 'Architekt', desc: 'Postav spolu 50 budov', test: p => p.tot.built >= 50 },
  { id: 'cas30', name: 'Vytrvalec', desc: 'Hraj spolu 30 minút', test: p => p.tot.time >= 1800 },
  { id: 'rytier', name: 'Rytier ríše', desc: 'Získaj titul Rytier', test: p => p.lvl >= 6 },
  { id: 'drevo10k', name: 'Pán lesov', desc: 'Zozbieraj spolu 10 000 dreva', test: p => p.tot.w >= 10000 },
  { id: 'vil100', name: 'Mesto', desc: 'Maj naraz 100 osadníkov', test: p => p.best.pop >= 100 }
];
const ACH_XP = 25;

function newProfile() {
  return { name: 'Panovník', xp: 0, lvl: 0, ach: {}, set: { grid: false, speed: 1 },
    tot: { f: 0, w: 0, s: 0, g: 0, built: 0, trained: 0, games: 0, wins: 0, time: 0, b_house: 0, b_farm: 0, b_tc: 0 },
    best: { pop: 0, rich: false } };
}
function loadProfile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PROF_KEY)); } catch (e) { }
  const d = newProfile();
  if (!p) return d;
  p.tot = Object.assign(d.tot, p.tot); p.best = Object.assign(d.best, p.best); p.set = Object.assign(d.set, p.set); p.ach = p.ach || {};
  return p;
}
window.PROF = loadProfile();
SET = PROF.set;
function saveProf() { try { localStorage.setItem(PROF_KEY, JSON.stringify(PROF)); } catch (e) { } }

function addXP(n) {
  if (PROF.lvl >= LEVELS - 1) return;
  PROF.xp += n;
  while (PROF.lvl < LEVELS - 1 && PROF.xp >= xpNeed(PROF.lvl)) {
    PROF.xp -= xpNeed(PROF.lvl); PROF.lvl++;
    toast('👑 Nový titul: ' + titleOf(PROF.lvl));
  }
}
let toastQ = [], toastBusy = false;
function toast(t) {
  toastQ.push(t); if (toastBusy) return;
  const next = () => { if (!toastQ.length) { toastBusy = false; return; } toastBusy = true; msg(toastQ.shift()); setTimeout(next, 2300); };
  next();
}

// udalosti z hry
window.gameEvent = (type, d) => {
  const T = PROF.tot;
  if (type === 'gather' && d.o === 0) { T[d.k] = (T[d.k] || 0) + d.n; if (d.k !== 'p') addXP(d.n * XP.res); }
  else if (type === 'bread' && d.o === 0) { T.f += d.n; T.bread = (T.bread || 0) + d.n; addXP(d.n * XP.res); }
  else if (type === 'built' && d.o === 0) { T.built++; T['b_' + d.type] = (T['b_' + d.type] || 0) + 1; addXP(XP.build); }
  else if (type === 'trained' && d.o === 0) { T.trained++; addXP(XP.vil); }
  else if (type === 'mil' && d.o === 0) { T.army = (T.army || 0) + 1; addXP(XP.vil); }
  else if (type === 'treasure' && d.o === 0) { T.treasures = (T.treasures || 0) + 1; addXP(XP.treasure); }
  else if (type === 'guard' && d.o === 0) { addXP(XP.guard); }
  else if (type === 'age' && d.o === 0) { T.age = Math.max(T.age || 1, d.age); addXP(100); }
  else if (type === 'tech' && d.o === 0) { addXP(15); }
  else if (type === 'kill' && d.o === 0 && d.vo !== 0) { T.kills = (T.kills || 0) + 1; addXP(XP.kill); }
  else if (type === 'razed' && d.o === 0 && d.vo !== 0) { T.razed = (T.razed || 0) + 1; addXP(XP.raze); }
  else if (type === 'start') { T.games++; }
};

// volá sa každých 0,2 s počas hry
let profT = 0;
window.tickProfile = () => {
  PROF.tot.time += .2;
  const p = pop(0); if (p > PROF.best.pop) PROF.best.pop = p;
  const r = S.pl[0].res; if (r.f >= 1000 && r.w >= 1000 && r.s >= 1000 && r.g >= 1000) PROF.best.rich = true;
  for (const a of ACH) if (!PROF.ach[a.id] && a.test(PROF)) {
    PROF.ach[a.id] = Date.now(); toast('🏆 Kronika činov: ' + a.name); addXP(ACH_XP);
  }
  if ((profT += .2) > 5) { profT = 0; saveProf(); }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) saveProf(); });
