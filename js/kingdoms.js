// ===== Kráľovstvá: skóre a tabuľka kráľovstiev (ako v AoE3) =====

// Skóre: zozbierané suroviny, budovy, obyvatelia, vylepšenia a vek
function score(o) {
  const p = plOf(o);
  let sc = (p.got || 0) / 10 + pop(o) * 10 + (p.age - 1) * 400;
  for (const b of S.blds) if (b.o === o && b.done >= 1) { const c = BLD[b.type].cost || {}; for (const k in c) sc += c[k] / 10; }
  for (const id in p.tech) if (p.tech[id] === 1) sc += 50;
  return Math.floor(sc);
}
const diffName = p => p.bot ? DIFF[p.diff == null ? 1 : p.diff].name : '–';

let tabT = 0;
function drawTable(force) {
  const T = $('tab'); if (!S || T.hidden) return;
  const now = performance.now(); if (!force && now - tabT < 1000) return; tabT = now;
  const rows = S.pl.map((p, o) => ({ p, o, sc: score(o) })).sort((a, b) => b.sc - a.sc);
  T.innerHTML = `<div class="tbox"><div class="thead"><b>👑 Kráľovstvá</b><button id="tabX" aria-label="Zavrieť">✕</button></div>
    <table><tr><th></th><th>Kráľovstvo</th><th>Vek</th><th>Skóre</th><th>${icon('ic_vil', 'ri')}</th></tr>` +
    rows.map((r, i) => `<tr class="${r.o === 0 ? 'me' : ''}"><td><i class="dot" style="background:${r.p.col}"></i>${i + 1}.</td>
      <td><b>${r.o === 0 ? esc(PROFILE_NAME()) + ' (ty)' : r.p.name}</b><small>${r.o === 0 ? 'Hráč' : 'Bot · ' + diffName(r.p)}</small></td>
      <td>${['', 'I', 'II', 'III', 'IV', 'V'][r.p.age || 1]}<small>${AGES[r.p.age || 1].replace(' vek', '')}</small></td>
      <td>${r.sc}</td><td>${pop(r.o)}/${cap(r.o)}</td></tr>`).join('') +
    `</table><small class="hint">Skóre: suroviny, budovy, obyvatelia, vylepšenia a vek.</small></div>`;
}
$('bTab').addEventListener('click', () => { const T = $('tab'); T.hidden = !T.hidden; drawTable(true); });
$('tab').addEventListener('click', e => { if (e.target.id === 'tabX' || e.target.id === 'tab') $('tab').hidden = true; });
