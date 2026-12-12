// ===== Rozhranie: horná lišta, panel výberu (ako v AoE), stavanie =====
const $ = id => document.getElementById(id);
let SET = { grid: false, speed: 1 };              // nastavenia (menu.js ich načíta)
const PROFILE_NAME = () => (window.PROF && PROF.name) || 'Panovník';
const UI = { sel: { units: [], obj: 0 }, place: null, ping: null, sig: '', lastTap: 0, rally: 0 };

let msgT;
function msg(t) { const m = $('msg'); m.textContent = t; m.style.opacity = 1; clearTimeout(msgT); msgT = setTimeout(() => m.style.opacity = 0, 2000); }
const icon = (name, cls = '') => `<img class="${cls}" src="assets/${name}.png" alt="">`;
const costHtml = (c, o = 0) => Object.keys(c).map(k => `<span class="${S && S.pl[o].res[k] < c[k] ? 'no' : ''}">${icon(RES[k].icon, 'ri')}${c[k]}</span>`).join(' ');
const bldIcon = t => BLD[t].icon || BLD[t].imgs[0];
const nodeName = n => NODE[n.t].name;

function selUnits() { return UI.sel.units.map(id => BYID.get(id)).filter(u => u && u.o === 0 && !u.gar); }
function selectUnits(us) { UI.sel = { units: us.map(u => u.id), obj: 0 }; }
function selectObj(o) { UI.sel = { units: [], obj: o ? o.id : 0 }; }

// ---------- ťuknutie na mapu ----------
function onTap(sx, sy) {
  if (window.PAUSED) return;
  if (UI.place) { const pv = placeView(); cam.x += (sx - pv.x) / cam.z; cam.y += (sy - pv.y) / cam.z; clampCam(); return; }
  const o = hitTest(sx, sy), us = selUnits(), now = performance.now();
  if (UI.rally) { setRally(o, sx, sy); return; }
  // ťuknutie na nepriateľa = útok (vojaci; prieskumník len na jednotky)
  if (us.length && isFoe(o, 0)) {
    const f = us.filter(u => isMil(u) || (u.k === 'exp' && !u.down && !o.type));
    if (f.length) {
      cmdAttack(f, o); const s = o.type ? BLD[o.type].s : 0; setPing(o.x + s / 2, o.y + s / 2);
      msg('Útok: ' + nameOf(o) + (f.length < us.length ? ' (osadníci neútočia)' : '')); return;
    }
  }
  if (o && o.tr) {                                      // poklad
    if (us.length) { cmdTarget(us, o); setPing(o.x, o.y); msg(guardsOf(o).length ? 'Idú k pokladu – strážia ho!' : 'Idú zobrať poklad'); }
    else selectObj(o);
    return;
  }
  if (o && o.an) {                                      // zviera
    const ok = o.dead || ANIMAL[o.an].wild || o.o === 0;
    if (us.length && ok) {
      cmdTarget(us, o); setPing(o.x, o.y);
      msg(o.dead ? 'Spracúvajú: ' + ANIMAL[o.an].name : ANIMAL[o.an].guard ? 'Útočia na: ' + ANIMAL[o.an].name : ANIMAL[o.an].wild ? 'Idú loviť: ' + ANIMAL[o.an].name : 'Idú zabiť: ' + ANIMAL[o.an].name);
    } else selectObj(o);
    return;
  }
  if (o && o.task !== undefined) {                       // osadník
    if (o.o === 0) {
      if (UI.sel.units.length === 1 && UI.sel.units[0] === o.id && now - UI.lastTap < 450) {
        // dvojité ťuknutie: na osadníka = osadníci na obrazovke, na vojaka = vojsko na obrazovke
        const mil = isMil(o), vis = S.units.filter(u => u.o === 0 && (mil ? isMil(u) : isVil(u)) && onScreen(u.x, u.y));
        selectUnits(vis); msg((mil ? 'Vybrané vojsko na obrazovke: ' : 'Vybraní osadníci na obrazovke: ') + vis.length);
      } else selectUnits([o]);
      UI.lastTap = now;
    } else selectObj(o);
    return;
  }
  if (us.length && us.every(isMil) && o && (o.t || o.type)) {   // vojsko: k surovine alebo budove len dôjde
    cmdTarget(us, o); const s = o.type ? BLD[o.type].s : 1; setPing(o.x + s / 2, o.y + s / 2); msg('Pochodujú'); return;
  }
  if (us.length) {
    // vlastná budova: pošleme ich tam len keď je čo robiť (stavať, farma, odniesť suroviny), inak ju vyberieme
    const own = o && o.type && o.o === 0 && (o.done < 1 || o.type === 'farm' || (o.dmg > 0 && us.some(isVil)));
    if (o && (o.t || own)) {
      cmdTarget(us, o); setPing(o.x + (o.type ? BLD[o.type].s / 2 : .5), o.y + (o.type ? BLD[o.type].s / 2 : .5));
      if (o.t) msg('Zbierajú: ' + RES[NODE[o.t].k].name);
      else if (o.done < 1) msg('Idú stavať: ' + BLD[o.type].name);
      else if (o.dmg > 0) msg('Idú opraviť: ' + BLD[o.type].name);
      else msg('Idú obrábať farmu');
      return;
    }
    if (!o) { const w = toWorld(sx, sy); cmdMove(us, w.x, w.y); setPing(w.x, w.y); return; }
  }
  selectObj(o);
}
// zhromaždisko centra mesta
function setRally(o, sx, sy) {
  const tc = BYID.get(UI.rally); UI.rally = 0; UI.sig = '';
  if (!tc) return;
  if (o === tc) { tc.rally = null; msg('Zhromaždisko zrušené'); return; }
  if (tc.type !== 'tc') {   // kasárne, stajne: vojaci idú len na miesto
    const w = toWorld(sx, sy); tc.rally = { x: CL(w.x, .5, S.mw - .5), y: CL(w.y, .5, S.mh - .5) }; msg('Nové jednotky pôjdu sem');
    setPing(tc.rally.x, tc.rally.y); selectObj(tc); return;
  }
  if (o && o.t) { tc.rally = { id: o.id }; msg('Noví osadníci budú zbierať: ' + RES[NODE[o.t].k].name); }
  else if (o && o.type === 'farm' && o.o === 0) { tc.rally = { id: o.id }; msg('Noví osadníci pôjdu na farmu'); }
  else { const w = toWorld(sx, sy); tc.rally = { x: CL(w.x, .5, S.mw - .5), y: CL(w.y, .5, S.mh - .5) }; msg('Noví osadníci pôjdu sem'); }
  const p = rallyPoint(tc); if (p) setPing(p[0], p[1]);
  selectObj(tc);
}
function setPing(x, y) { UI.ping = { x, y, t: performance.now() / 1000 }; }
function onScreen(x, y) { const [a, b] = toScreen(x, y); return a > 0 && a < VW && b > 0 && b < VH; }

// ---------- stavanie ----------
function placeView() { const ph = $('panel').offsetHeight, th = $('top').offsetHeight; return { x: VW / 2, y: th + (VH - ph - th) / 2 }; }
function startPlace(type) {
  const d = BLD[type];
  if (d.age && plOf(0).age < d.age) { msg(d.name + ' – až v ' + AGES[d.age].replace('vek', 'veku')); return; }
  if (d.lock) { msg(d.name + ' príde vo verzii ' + d.lock); return; }
  const m = missing(0, d.cost); if (m) { msg(m); return; }
  UI.place = { type, x: 0, y: 0 }; updatePlace();
  // ponúkni voľné miesto pri vybranom osadníkovi (s voľným okrajom), inak pri strede obrazovky
  const us = selUnits(), p = UI.place;
  const ox = us.length ? Math.round(us[0].x - d.s / 2) : p.x, oy = us.length ? Math.round(us[0].y - d.s / 2) : p.y;
  let spot = null;
  for (const strict of [true, false]) {
    for (let r = 0; r < 16 && !spot; r++) for (let i = -r; i <= r && !spot; i++) for (let j = -r; j <= r && !spot; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const x = ox + i, y = oy + j;
      if (canPlace(type, x, y) && (!strict || canPlaceRing(x, y, d.s))) spot = [x, y];
    }
    if (spot) break;
  }
  if (spot) {
    const pv = placeView(), [sx, sy] = toScreen(spot[0] + d.s / 2, spot[1] + d.s / 2);
    cam.x += (sx - pv.x) / cam.z; cam.y += (sy - pv.y) / cam.z; clampCam(); updatePlace();
  }
  msg('Posuň mapu a potvrď ✓');
}
function updatePlace() {
  if (!UI.place) return;
  const pv = placeView(), w = toWorld(pv.x, pv.y), s = BLD[UI.place.type].s;
  UI.place.x = Math.round(w.x - s / 2); UI.place.y = Math.round(w.y - s / 2);
}
function confirmPlace() {
  const p = UI.place; if (!p) return;
  // stavajú len vybraní osadníci; ak nikto nie je vybraný, zoberie sa len nečinný (pracujúcich nikdy neberieme)
  let us = selUnits().filter(isVil);
  if (!us.length) {
    let best = null, bd = 1e9;
    for (const u of S.units) if (u.o === 0 && isVil(u) && u.task === 'idle') { const d = D(u.x, u.y, p.x, p.y); if (d < bd) { bd = d; best = u; } }
    if (best) us = [best];
  }
  if (!us.length) { msg('Najprv vyber osadníka, ktorý bude stavať'); return; }
  const r = placeBuilding(0, p.type, p.x, p.y, us);
  if (typeof r === 'string') { msg(r); return; }
  UI.place = null; setPing(p.x + BLD[p.type].s / 2, p.y + BLD[p.type].s / 2);
  msg('Stavia sa: ' + BLD[p.type].name);
}

// ---------- horná lišta ----------
function drawTop() {
  const r = S.pl[0].res;
  // pšenica sa ukáže, až keď máš farmu alebo nejakú pšenicu
  // železo od Koloniálneho veku (alebo keď ho už máš)
  const ks = ['f', 'w', 's', 'g'].concat(plOf(0).age >= 2 || r.i >= 1 || S.units.some(u => u.o === 0 && u.ck === 'i' && u.task === 'gather') ? ['i'] : [])
    .concat(r.p >= 1 || S.blds.some(b => b.o === 0 && b.type === 'farm') ? ['p'] : []);
  $('res').classList.toggle('many', ks.length > 5);
  $('res').innerHTML = ks.map(k => `<span>${icon(RES[k].icon, 'ti')}${Math.floor(r[k] || 0)}</span>`).join('') +
    `<span>${icon('ic_house', 'ti')}${pop(0)}/${cap(0)}</span>`;
}

// ---------- panel výberu ----------
function panelState() {
  if (UI.place) return { k: 'place' };
  if (UI.rally) return { k: 'rally' };
  const us = selUnits();
  UI.sel.units = us.map(u => u.id);
  if (us.length) return { k: 'units', us };
  const o = UI.sel.obj ? BYID.get(UI.sel.obj) : null;
  if (!o) { UI.sel.obj = 0; return { k: 'none' }; }
  if (o.tr) return { k: 'tr', o };
  if (o.an) return { k: 'anim', o };
  if (o.task !== undefined) return { k: 'enemyUnit', o };
  if (o.t) return { k: 'node', o };
  return { k: 'bld', o };
}
function taskTxt(u) {
  if (u.down) return 'Padol – vráti sa o ' + Math.ceil(u.down) + ' s';
  if (u.task === 'attack') { const a = BYID.get(u.tgt); return (isMil(u) ? 'Útočí' : 'Bojuje') + (a ? ': ' + nameOf(a) : ''); }
  if (u.task === 'repair') { const b = BYID.get(u.tgt); return 'Opravuje' + (b ? ': ' + BLD[b.type].name : ''); }
  if (u.task === 'garrison') return 'Beží do centra (zvon)';
  if (u.task === 'treasure') return 'Ide k pokladu';
  if (u.task === 'gather') { const t = BYID.get(u.tgt); return t && t.an ? (t.dead ? 'Spracúva: ' : ANIMAL[t.an].wild ? 'Loví: ' : 'Ide zabiť: ') + ANIMAL[t.an].name : t && !t.t ? 'Obrába farmu' : 'Zbiera ' + RES[u.ck || 'f'].name; }
  if (u.task === 'build') { const b = BYID.get(u.tgt); return b ? 'Stavia: ' + BLD[b.type].name : 'Stavia'; }
  if (u.task === 'move') return isMil(u) ? 'Pochoduje' : 'Ide';
  return isMil(u) ? 'Stojí' : 'Nečinný';
}
// zvon: poplach / späť do práce
const bellBtn = () => plOf(0).bell ? ['bell', icon('ic_bell'), 'Do práce', 'koniec poplachu', 'on'] : ['bell', icon('ic_bell'), 'Zvon', 'osadníci do centra'];
function barHtml(p, col) { return `<div class="pb"><i style="width:${CL(p, 0, 1) * 100}%;${col ? 'background:' + col : ''}"></i></div>`; }

function drawPanel() {
  const st = panelState();
  let info = '', sig = st.k, acts = [];
  if (st.k === 'none') {
    const idle = S.units.filter(u => u.o === 0 && isVil(u) && u.task === 'idle').length, army = S.units.filter(u => u.o === 0 && isMil(u)).length;
    info = `<img class="por" src="assets/ic_tc.png"><div class="pt"><b>${PROFILE_NAME()} · ${AGES[plOf(0).age]}</b><small>Ťukni na osadníka a potom na strom, kameň, zlato alebo kríky. Dvojité ťuknutie = všetci na obrazovke.</small></div>`;
    acts = [['idle', icon('ic_vil'), 'Nečinný', idle ? idle + '×' : '–'], ['all', icon('ic_vil'), 'Všetci', 'osadníci'], ['exp', icon('ic_exp'), 'Prieskumník', 'ukáž'], ['home', icon('ic_tc'), 'Centrum', 'ukáž']];
    if (army) acts.splice(2, 0, ['army', icon('ic_pike'), 'Vojsko', army + '×']);
    acts.push(bellBtn());
    sig += (idle > 0) + '' + (army > 0) + (plOf(0).bell ? 'B' : '');
  } else if (st.k === 'place') {
    const d = BLD[UI.place.type], ok = canPlace(UI.place.type, UI.place.x, UI.place.y);
    info = `<img class="por" src="assets/${bldIcon(UI.place.type)}.png"><div class="pt"><b>${d.name}</b><small>${costHtml(d.cost)} · ${ok ? 'Miesto je voľné' : '<span class=no>Tu sa nedá stavať</span>'}</small></div>`;
    acts = [['ok', '✓', 'Postaviť', ''], ['cancel', '✕', 'Zrušiť', '']];
  } else if (st.k === 'rally') {
    info = `<img class="por" src="assets/ic_tc.png"><div class="pt"><b>Zhromaždisko</b><small>Ťukni na surovinu, farmu alebo miesto na zemi. Ťuknutie na centrum ho zruší.</small></div>`;
    acts = [['rallyx', '✕', 'Zrušiť', '']];
  } else if (st.k === 'units') {
    const us = st.us;
    const vils = us.filter(isVil), mils = us.filter(isMil);
    if (mils.length === us.length) {   // len vojsko
      const c = {}; for (const u of mils) c[u.k] = (c[u.k] || 0) + 1;
      if (mils.length === 1) {
        const u = mils[0], d = UNIT[u.k];
        info = `<img class="por" src="assets/${d.icon}.png"><div class="pt"><b>${d.name}</b><small>${taskTxt(u)} · životy ${Math.ceil(u.hp)}/${maxHp(u)} · ${d.desc}</small>${barHtml(u.hp / maxHp(u), '#7fd35a')}</div>`;
      } else {
        const hp = mils.reduce((a, u) => a + u.hp, 0), mx = mils.reduce((a, u) => a + maxHp(u), 0), k0 = Object.keys(c).sort((a, b) => c[b] - c[a])[0];
        info = `<img class="por" src="assets/${UNIT[k0].icon}.png"><div class="pt"><b>Vojsko ×${mils.length}</b><small>${Object.keys(c).map(k => UNIT[k].name + ' ' + c[k]).join(' · ')} · ťukni na zem = pochod</small>${barHtml(hp / mx, '#7fd35a')}</div>`;
      }
    } else if (us.length === 1 && us[0].k === 'exp') {
      const u = us[0];
      info = `<img class="por" src="assets/ic_exp.png"><div class="pt"><b>${EXP.name}</b><small>${taskTxt(u)} · životy ${Math.ceil(u.hp)}/${EXP.hp} · ťukni na poklad alebo šelmu</small>${barHtml(u.hp / EXP.hp, '#7fd35a')}</div>`;
    } else if (us.length === 1) {
      const u = us[0], b = u.task === 'build' ? BYID.get(u.tgt) : null;
      info = `<img class="por" src="assets/ic_vil.png"><div class="pt"><b>${VIL.name}</b><small>${taskTxt(u)}${u.hp < VIL.hp ? ` · životy ${Math.ceil(u.hp)}/${VIL.hp}` : ''}</small>${b ? barHtml(b.done) : ''}</div>`;
    } else {
      const c = {}; for (const u of us) { const t = taskTxt(u); c[t] = (c[t] || 0) + 1; }
      info = `<img class="por" src="assets/ic_vil.png"><div class="pt"><b>${mils.length ? 'Jednotky' : 'Osadníci'} ×${us.length}</b><small>${Object.keys(c).map(k => k + ' ' + c[k]).join(' · ')}</small></div>`;
    }
    const ag = plOf(0).age, ageLock = t => BLD[t].age && ag < BLD[t].age;
    acts = !vils.length ? [] : BUILD_MENU.map(t => ['b:' + t, icon(bldIcon(t)), BLD[t].name, ageLock(t) ? AGES[BLD[t].age] : BLD[t].lock ? BLD[t].lock : costHtml(BLD[t].cost), ageLock(t) || BLD[t].lock ? 'lock' : canPay(0, BLD[t].cost) ? '' : 'poor']);
    acts.push(['stop', '✋', 'Zastaviť', ''], ['desel', '✕', 'Zrušiť výber', '']);
    sig += acts.map(a => a[4]).join();
  } else if (st.k === 'node') {
    const n = st.o, k = NODE[n.t].k, wk = `Zberači ${workers(n).length}/${NODE[n.t].slots}`;
    info = NODE[n.t].inf
      ? `<img class="por" src="assets/${NODE[n.t].imgs[n.v % 3]}.png"><div class="pt"><b>${nodeName(n)}</b><small>${RES[k].name} · nikdy sa neminie · ${wk}</small></div>`
      : `<img class="por" src="assets/${NODE[n.t].imgs[n.v % 3]}.png"><div class="pt"><b>${nodeName(n)}</b><small>${RES[k].name} ${n.a}/${n.max} · ${wk}</small>${barHtml(n.a / n.max, '#c9a35a')}</div>`;
  } else if (st.k === 'anim') {
    const a = st.o, d = ANIMAL[a.an], who = a.o < 0 ? 'Divá zver' : a.o === 0 ? 'Tvoje zviera' : S.pl[a.o].name;
    let sub, bar = '';
    if (a.dead) { sub = `Ulovené · jedlo ${Math.ceil(a.food)}/${d.wild ? d.food : Math.round(d.max)} · Zberači ${workers(a).length}/${d.slots}`; bar = barHtml(a.food / (d.wild ? d.food : d.max), '#e9a35a'); }
    else if (d.guard) { sub = `${a.trs ? 'Strážca pokladu' : 'Divá šelma'} · životy ${Math.ceil(a.hp)}/${d.hp} · napadne každého pri poklade`; bar = barHtml(a.hp / d.hp, '#d84a3a'); }
    else if (d.wild) { sub = `${who} · jedlo ${d.food} · Vyber osadníkov a ťukni naň – zastrelia ho`; bar = a.hp < d.hp ? barHtml(a.hp / d.hp, '#d84a3a') : ''; }
    else { sub = `${who} · jedlo ${Math.floor(a.food)}/${d.max}` + (a.food >= d.max ? ' · vykŕmené' : ' · priberá (pri ohrade rýchlejšie)'); bar = barHtml(a.food / d.max, '#e9a35a'); }
    info = `<img class="por" src="assets/${a.an}_${a.dead ? 'dead' : 'stand'}.png"><div class="pt"><b>${d.name}</b><small>${sub}</small>${bar}</div>`;
  } else if (st.k === 'tr') {
    const t = st.o, g = guardsOf(t), c = {}; g.forEach(a => c[ANIMAL[a.an].name] = (c[ANIMAL[a.an].name] || 0) + 1);
    info = `<img class="por" src="assets/treasure${t.v}.png"><div class="pt"><b>Poklad</b><small>${icon(RES[t.k].icon, 'ri')}${t.n} ${RES[t.k].name} · ${g.length ? 'strážia ho: ' + Object.keys(c).map(k => c[k] + '× ' + k).join(', ') : 'nestrážený'} · pošli prieskumníka</small></div>`;
  } else if (st.k === 'enemyUnit') {
    const u = st.o, ex = u.k === 'exp', d = isMil(u) ? UNIT[u.k] : null;
    info = `<img class="por" src="assets/${ex ? 'ic_exp' : d ? d.icon : 'ic_vil'}.png"><div class="pt"><b>${ex ? EXP.name : d ? d.name : VIL.name}</b><small>${S.pl[u.o].name} · životy ${Math.ceil(u.hp)}/${maxHp(u)}</small>${barHtml(u.hp / maxHp(u), '#d84a3a')}</div>`;
  } else {
    const b = st.o, d = BLD[b.type], mine = b.o === 0;
    let sub = mine ? d.desc : S.pl[b.o].name, extra = '';
    if (b.done < 1) { sub = `Stavia sa ${Math.floor(b.done * 100)} %`; extra = barHtml(b.done); if (mine) acts = [['cancelb', '✕', 'Zrušiť stavbu', '']]; }
    else if (b.type === 'tc') {
      sub = `Obyvatelia ${pop(b.o)}/${cap(b.o)} · šípy ${arrowsOf(b)}` + (garIn(b) ? ` · v centre ${garIn(b)}/${BELL.max}` : '') + (b.q ? ` · v rade ${b.q}` + (b.wait ? ' · <span class=no>málo miesta!</span>' : '') : '');
      if (b.q) extra = barHtml(b.qt / VIL.time, '#7fd35a');
      if (mine) acts = [['train', icon('ic_vil'), 'Osadník', costHtml(VIL.cost), canPay(0, VIL.cost) ? '' : 'poor']].concat(b.q ? [['untrain', '✕', 'Zrušiť', 'posledného']] : [])
        .concat([['rally', '⚑', 'Zhromaždisko', b.rally ? 'zmeniť' : 'nastaviť'], bellBtn()])
        .concat(b.rs === 'age' ? [['xtech', '✕', 'Zrušiť postup', '']] : AGE_UP[plOf(0).age + 1] ? [['age', '⬆', AGES[plOf(0).age + 1], costHtml(AGE_UP[plOf(0).age + 1].cost), canPay(0, AGE_UP[plOf(0).age + 1].cost) && !S.blds.some(x => x.o === 0 && x.rs === 'age') ? '' : 'poor']] : []);
      if (b.rs === 'age') { sub += ` · postup: ${AGES[plOf(0).age + 1]} ${Math.floor(b.rt / AGE_UP[plOf(0).age + 1].time * 100)} %`; extra = barHtml(b.rt / AGE_UP[plOf(0).age + 1].time, '#5ab0f2'); }
    } else if (b.type === 'market') {
      const p = plOf(b.o);
      sub = b.rs ? `Skúma: ${TECH[b.rs].name} ${Math.floor(b.rt / TECH[b.rs].time * 100)} %` : 'Kúpa / predaj po 100 kusoch za zlato';
      if (b.rs) extra = barHtml(b.rt / TECH[b.rs].time, '#5ab0f2');
      if (mine) {
        for (const k of ['f', 'w', 's', 'i']) acts.push(['buy:' + k, icon(RES[k].icon), 'Kúpiť 100', `${icon('ic_gold', 'ri')}${buyPrice(0, k)}`, p.res.g >= buyPrice(0, k) ? '' : 'poor'],
          ['sell:' + k, icon(RES[k].icon), 'Predať 100', `+${icon('ic_gold', 'ri')}${sellPrice(0, k)}`, p.res[k] >= 100 ? '' : 'poor']);
        if (b.rs) acts.push(['xtech', '✕', 'Zrušiť', TECH[b.rs].name]);
        for (const id in TECH) if (TECH[id].b === 'market' && !techDone(0, id) && !techBusy(0, id))
          acts.push(['tech:' + id, '⚒', TECH[id].name, costHtml(TECH[id].cost), b.rs || p.age < TECH[id].age ? 'lock' : canPay(0, TECH[id].cost) ? '' : 'poor']);
        const done = Object.keys(TECH).filter(id => techDone(0, id) && TECH[id].b === 'market');
        if (done.length) sub += ' · hotové: ' + done.map(id => TECH[id].name).join(', ');
      }
    } else if (b.type === 'pen') {
      const pq = b.pq || [], n = S.anim.filter(a => a.o === b.o && !a.dead && D(a.x, a.y, b.x + 1.5, b.y + 1.5) < 5).length;
      sub = `Pri ohrade ${Math.min(n, d.fatten)}/${d.fatten} zvierat priberá rýchlejšie` + (pq.length ? ` · v rade ${pq.map(x => ANIMAL[x].name).join(', ')}` : '');
      if (pq.length) extra = barHtml(b.qt / ANIMAL[pq[0]].time, '#7fd35a');
      if (mine) acts = ['sheep', 'cow'].map(x => ['ta:' + x, icon(x + '_stand'), ANIMAL[x].name, costHtml(ANIMAL[x].cost), canPay(0, ANIMAL[x].cost) ? '' : 'poor'])
        .concat(pq.length ? [['untra', '✕', 'Zrušiť', 'posledné']] : []);
    } else if (d.trains) {   // kasárne, stajne
      const uq = b.uq || [];
      sub = `Obyvatelia ${pop(b.o)}/${cap(b.o)}` + (uq.length ? ` · v rade ${uq.map(k => UNIT[k].name).join(', ')}` + (b.wait ? ' · <span class=no>málo miesta!</span>' : '') : ' · ' + d.desc);
      if (uq.length) extra = barHtml((b.qt || 0) / UNIT[uq[0]].time, '#7fd35a');
      if (b.rs) { sub += ` · skúma: ${TECH[b.rs].name} ${Math.floor(b.rt / TECH[b.rs].time * 100)} %`; if (!uq.length) extra = barHtml(b.rt / TECH[b.rs].time, '#5ab0f2'); }
      if (mine) {
        acts = d.trains.map(k => ['tu:' + k, icon(UNIT[k].icon), UNIT[k].name, costHtml(UNIT[k].cost), canPay(0, UNIT[k].cost) ? '' : 'poor'])
          .concat(uq.length ? [['untu', '✕', 'Zrušiť', 'poslednú']] : [])
          .concat([['rally', '⚑', 'Zhromaždisko', b.rally ? 'zmeniť' : 'nastaviť']]);
        if (b.rs) acts.push(['xtech', '✕', 'Zrušiť', TECH[b.rs].name]);
        for (const id in TECH) if (TECH[id].b === b.type && !techDone(0, id) && !techBusy(0, id))
          acts.push(['tech:' + id, '⚒', TECH[id].name, costHtml(TECH[id].cost), b.rs || plOf(0).age < TECH[id].age ? 'lock' : canPay(0, TECH[id].cost) ? '' : 'poor']);
        const dn = Object.keys(TECH).filter(id => techDone(0, id) && TECH[id].b === b.type);
        if (dn.length) sub += ' · hotové: ' + dn.map(id => TECH[id].name).join(', ');
      }
    } else if (d.arrows) sub = `${d.desc} · šípy ${d.arrows}`;
    else if (b.type === 'farm') sub = `Obrábajú ${workers(b).length}/${d.slots} · ` + d.desc;
    else if (b.type === 'mill' && mine) {
      const n = S.blds.filter(x => x.o === 0 && x.type === 'mill' && x.done >= 1).length, w = Math.floor(plOf(0).res.p || 0);
      sub = `Pšenica na sklade ${w} · ${w > 0 ? `mlyny (${n}) melú ${n * d.grind}/s na chlieb` : 'čaká na pšenicu z fariem'}`;
    }
    if (mine && b.done >= 1 && b.dmg > 0) { sub = `<span class=no>Poškodené – životy ${Math.ceil(bldHp(b))}/${bldMax(b)}</span> · osadníci ťuknutím opravia · ` + sub; if (!extra) extra = barHtml(bldHp(b) / bldMax(b), '#7fd35a'); }
    if (!mine) { sub = `${S.pl[b.o].name} · životy ${Math.ceil(bldHp(b))}/${bldMax(b)} · vyber vojsko a ťukni = útok`; extra = barHtml(bldHp(b) / bldMax(b), '#d84a3a'); acts = []; }
    info = `<img class="por" src="assets/${bldIcon(b.type)}.png"><div class="pt"><b>${d.name}</b><small>${sub}</small>${extra}</div>`;
    sig += b.done >= 1 ? 'd' : 'u'; sig += acts.map(a => a[0] + a[4]).join();
  }
  $('pinfo').innerHTML = info;
  sig += '|' + (UI.sel.obj || UI.sel.units.length);
  if (sig !== UI.sig) {
    UI.sig = sig;
    $('pact').innerHTML = acts.map(a => `<button class="ab ${a[4] || ''}" data-a="${a[0]}">${a[1].startsWith('<') ? a[1] : `<span class="big">${a[1]}</span>`}<span class="n">${a[2]}</span><span class="c">${a[3]}</span></button>`).join('');
  } else {
    // len prepočítať ceny (farba, keď chýbajú suroviny)
    $('pact').querySelectorAll('.ab').forEach((el, i) => { const a = acts[i]; if (a && a[3] && a[3].includes('<')) el.querySelector('.c').innerHTML = a[3]; });
  }
}

$('pact').addEventListener('click', e => {
  const btn = e.target.closest('.ab'); if (!btn) return;
  const a = btn.dataset.a, us = selUnits(), o = UI.sel.obj ? BYID.get(UI.sel.obj) : null;
  if (a.startsWith('b:')) startPlace(a.slice(2));
  else if (a === 'ok') confirmPlace();
  else if (a === 'cancel') UI.place = null;
  else if (a === 'rally') { if (o) { UI.rally = o.id; msg(o.type === 'tc' ? 'Ťukni, kam pôjdu noví osadníci' : 'Ťukni, kam pôjdu nové jednotky'); } }
  else if (a.startsWith('tu:')) { const k = a.slice(3), r = trainUnit(0, o, k); msg(r || UNIT[k].name + ' sa pripravuje'); }
  else if (a === 'untu') untrainUnit(0, o);
  else if (a === 'army') {
    const all = S.units.filter(u => u.o === 0 && isMil(u));
    if (!all.length) { msg('Nemáš vojsko'); return; }
    selectUnits(all); let x = 0, y = 0; all.forEach(u => { x += u.x; y += u.y; }); centerCam(x / all.length, y / all.length); msg('Vybrané vojsko: ' + all.length);
  }
  else if (a === 'rallyx') UI.rally = 0;
  else if (a === 'bell') {
    if (plOf(0).bell) { releaseBell(0); msg('Koniec poplachu – osadníci sa vracajú do práce'); }
    else { const r = ringBell(0); msg(r || '🔔 Poplach! Osadníci bežia do centra mesta'); }
  }
  else if (a === 'stop') us.forEach(setIdle);
  else if (a === 'desel') selectObj(null);
  else if (a === 'train') { const r = train(0, o); msg(r || 'Osadník sa pripravuje'); }
  else if (a === 'untrain') untrain(0, o);
  else if (a.startsWith('buy:') || a.startsWith('sell:')) { const k = a.split(':')[1], r = trade(0, k, a.startsWith('buy')); msg(r || (a.startsWith('buy') ? 'Kúpené: 100 ' : 'Predané: 100 ') + RES[k].name); }
  else if (a.startsWith('tech:')) { const id = a.slice(5), r = startTech(0, o, id); msg(r || 'Skúma sa: ' + TECH[id].name + ' – ' + TECH[id].desc); }
  else if (a === 'xtech') { cancelTech(0, o); msg('Zrušené, suroviny vrátené'); }
  else if (a === 'age') { const r = startAge(0, o); msg(r || 'Postup do veku: ' + AGES[plOf(0).age + 1]); }
  else if (a.startsWith('ta:')) { const r = trainAnimal(0, o, a.slice(3)); msg(r || ANIMAL[a.slice(3)].name + ' sa pripravuje'); }
  else if (a === 'untra') untrainAnimal(0, o);
  else if (a === 'cancelb') { if (o) { cancelBuilding(o); selectObj(null); msg('Stavba zrušená, suroviny vrátené'); } }
  else if (a === 'idle') {
    const id = S.units.filter(u => u.o === 0 && isVil(u) && u.task === 'idle');
    if (!id.length) { msg('Všetci pracujú'); return; }
    const u = id[(UI.idleI = (UI.idleI || 0) + 1) % id.length]; selectUnits([u]); centerCam(u.x, u.y);
  } else if (a === 'all') { const all = S.units.filter(u => u.o === 0 && isVil(u) && !u.gar); selectUnits(all); msg('Vybraní všetci osadníci: ' + all.length); }
  else if (a === 'exp') { const e = S.units.find(u => u.o === 0 && u.k === 'exp'); if (e) { selectUnits([e]); if (!e.down) centerCam(e.x, e.y); else msg(taskTxt(e)); } }
  else if (a === 'home') { const tc = S.blds.find(b => b.o === 0 && b.type === 'tc'); if (tc) { centerCam(tc.x + 1.5, tc.y + 1.5); selectObj(tc); } }
  UI.sig = ''; drawPanel();
});
