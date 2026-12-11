// ===== Hlavné menu, Dobyvateľ, Panovník, Kronika činov, Nastavenia =====
const M = $('menu');
let menuOpts = { size: 96, diff: SET.diff == null ? 1 : SET.diff };

function showMenu(screen) {
  window.PAUSED = true; UI.place = null; save(); saveProf();
  M.hidden = false; $('tab').hidden = true; $('top').style.visibility = $('panel').style.visibility = $('zoom').style.visibility = $('mini').style.visibility = 'hidden';
  renderMenu(screen || 'main');
}
function hideMenu() {
  M.hidden = true; window.PAUSED = false; last = performance.now();
  $('top').style.visibility = $('panel').style.visibility = $('zoom').style.visibility = $('mini').style.visibility = '';
  UI.sig = '';
}
const fmtTime = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? h + ' h ' + m + ' min' : m + ' min'; };
const xpBar = () => {
  const max = PROF.lvl >= LEVELS - 1, need = xpNeed(PROF.lvl);
  return `<div class="xpb"><i style="width:${max ? 100 : PROF.xp / need * 100}%"></i></div><small>${max ? 'Najvyšší titul' : Math.floor(PROF.xp) + ' / ' + need + ' XP do titulu ' + titleOf(PROF.lvl + 1)}</small>`;
};
const back = `<button class="mb back" data-m="main">← Späť</button>`;

function renderMenu(scr) {
  let h = '';
  if (scr === 'main') {
    const canCont = !!S || hasSave();
    h = `<div class="mlogo"><img src="assets/towncenter.png" alt=""><h1>Imperium</h1><h2>Zrod Ríše</h2></div>
      <div class="badge" data-m="prof"><img src="assets/ic_vil.png"><div><b>${esc(PROF.name)}</b><span>${titleOf(PROF.lvl)}</span>${xpBar()}</div></div>
      <div class="mlist">
        ${canCont ? `<button class="mb gold" data-m="cont">▶ Pokračovať</button>` : ''}
        <button class="mb" data-m="dob">⚔️ Dobyvateľ<small>bitka proti botom</small></button>
        <button class="mb lock" data-m="vek">♾️ Vek bez konca<small>pripravujeme – v1.1</small></button>
        <button class="mb" data-m="prof">👑 Panovník<small>tvoj profil a titul</small></button>
        <button class="mb" data-m="kron">📜 Kronika činov<small>${Object.keys(PROF.ach).length} / ${ACH.length} činov</small></button>
        <button class="mb" data-m="set">⚙️ Nastavenia</button>
      </div><div class="ver">verzia ${VERZIA}</div>`;
  } else if (scr === 'dob') {
    const sz = MAP_SIZES;
    h = `<h3>⚔️ Dobyvateľ</h3><div class="card">
      <p>Postav ríšu skôr než súper. Boj, výhra a prehra prídu vo verzii 0.6 – zatiaľ si zmeráš sily v hospodárení. Lomy a zlaté bane sa nikdy neminú, ale je ich málo – dobre si ich stráž.</p>
      <label>Veľkosť mapy</label><div class="seg">${sz.map(([v, n]) => `<button data-sz="${v}" class="${menuOpts.size === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <label>Súperi</label><div class="seg"><button class="on">1 bot</button><button class="dis">2–7 (v1.0)</button></div>
      <label>Obtiažnosť bota</label><div class="seg wrap">${DIFF.map((d, i) => `<button data-df="${i}" class="${menuOpts.diff === i ? 'on' : ''}">${d.name}</button>`).join('')}</div>
      <small class="hint">Súper dostane náhodné kráľovstvo (podľa civilizácií AoE3). Poradie uvidíš cez 👑 v hornej lište.</small>
      </div><button class="mb gold" data-m="start">Začať hru</button>${back}`;
  } else if (scr === 'prof') {
    const T = PROF.tot;
    h = `<h3>👑 Panovník</h3><div class="card">
      <label>Meno panovníka</label><input id="pname" maxlength="20" value="${esc(PROF.name)}">
      <div class="ttl">${titleOf(PROF.lvl)}</div>${xpBar()}
      <div class="ranks">${TITLES.map((t, i) => `<span class="${Math.floor(PROF.lvl / 3) >= i ? 'on' : ''}">${t}</span>`).join('')}</div>
      <table>
        <tr><td>${icon('ic_food', 'ri')} Jedlo</td><td>${Math.floor(T.f)}</td><td>${icon('ic_wood', 'ri')} Drevo</td><td>${Math.floor(T.w)}</td></tr>
        <tr><td>${icon('ic_stone', 'ri')} Kameň</td><td>${Math.floor(T.s)}</td><td>${icon('ic_gold', 'ri')} Zlato</td><td>${Math.floor(T.g)}</td></tr>
        <tr><td>${icon('ic_iron', 'ri')} Železo</td><td>${Math.floor(T.i || 0)}</td><td></td><td></td></tr>
        <tr><td>Budovy</td><td>${T.built}</td><td>Osadníci</td><td>${T.trained}</td></tr>
        <tr><td>Hry</td><td>${T.games}</td><td>Výhry</td><td>${T.wins}</td></tr>
        <tr><td>Čas hrania</td><td colspan="3">${fmtTime(T.time)}</td></tr>
      </table><small class="hint">XP získaš za suroviny (1 XP za 10), stavby (10), osadníkov (5), činy v Kronike (25) a výhry (od v0.6).</small></div>${back}`;
  } else if (scr === 'kron') {
    h = `<h3>📜 Kronika činov</h3><div class="sub">${Object.keys(PROF.ach).length} / ${ACH.length}</div><div class="achs">` +
      ACH.map(a => { const d = PROF.ach[a.id]; return `<div class="ach ${d ? 'on' : ''}"><span>${d ? '🏆' : '🔒'}</span><div><b>${a.name}</b><small>${a.desc}${d ? ' · ' + new Date(d).toLocaleDateString('sk-SK') : ''}</small></div></div>`; }).join('') + `</div>${back}`;
  } else if (scr === 'set') {
    h = `<h3>⚙️ Nastavenia</h3><div class="card">
      <label>Rýchlosť hry</label><div class="seg">${[1, 1.5, 2].map(v => `<button data-sp="${v}" class="${SET.speed === v ? 'on' : ''}">${String(v).replace('.', ',')}×</button>`).join('')}</div>
      <label>Mriežka na mape</label><div class="seg"><button data-gr="0" class="${!SET.grid ? 'on' : ''}">Vypnutá</button><button data-gr="1" class="${SET.grid ? 'on' : ''}">Zapnutá</button></div>
      <label>Uložená hra</label><div class="seg"><button data-m="delsave">Vymazať uloženú hru</button></div>
      <label>Profil</label><div class="seg"><button data-m="delprof">Vymazať profil a Kroniku</button></div>
      <small class="hint">Hra sa ukladá sama každých 15 s a pri odchode z hry. Tip: v Safari daj „Zdieľať → Pridať na plochu“ a hra pôjde na celú obrazovku.</small></div>${back}`;
  }
  M.innerHTML = `<div class="mwrap">${h}</div>`;
  M.scrollTop = 0;
  const pn = $('pname');
  if (pn) pn.addEventListener('change', () => { PROF.name = pn.value.trim() || 'Panovník'; saveProf(); });
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }

M.addEventListener('click', e => {
  const t = e.target.closest('button,[data-m]'); if (!t) return;
  const m = t.dataset.m;
  if (t.dataset.sz) { menuOpts.size = +t.dataset.sz; renderMenu('dob'); return; }
  if (t.dataset.df) { menuOpts.diff = SET.diff = +t.dataset.df; saveProf(); renderMenu('dob'); return; }
  if (t.dataset.sp) { SET.speed = +t.dataset.sp; saveProf(); renderMenu('set'); return; }
  if (t.dataset.gr) { SET.grid = t.dataset.gr === '1'; saveProf(); renderMenu('set'); return; }
  if (!m) return;
  if (m === 'cont') { if (!S && !loadGame()) { msg('Uloženú hru sa nepodarilo načítať'); return; } hideMenu(); }
  else if (m === 'vek') msg('Vek bez konca príde vo verzii 1.1');
  else if (m === 'start') {
    if ((S || hasSave()) && !confirm('Začať novú hru? Rozohraná hra sa prepíše.')) return;
    startGame({ size: menuOpts.size, players: 2, mode: 'dobyvatel', diff: menuOpts.diff }); hideMenu();
    msg('Ťukni na osadníka a potom na strom, kríky alebo kameň');
  } else if (m === 'delsave') {
    if (confirm('Naozaj vymazať uloženú hru?')) { localStorage.removeItem(SAVE_KEY); S = null; msg('Uložená hra vymazaná'); renderMenu('main'); }
  } else if (m === 'delprof') {
    if (confirm('Naozaj vymazať profil, titul aj Kroniku činov?')) { PROF = window.PROF = newProfile(); SET = PROF.set; saveProf(); renderMenu('main'); }
  } else renderMenu(m);
});
$('bMenu').addEventListener('click', () => showMenu());
