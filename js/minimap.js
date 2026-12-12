// ===== Minimapa (vpravo hore): celá mapa ako kosoštvorec, ťuknutím/ťahaním sa presunieš =====
const MM = { W: 160, H: 80, base: null, baseT: 0, world: null };
const mmCv = document.getElementById('mini'), mmX = mmCv.getContext('2d');

function mmResize() {
  const r = Math.min(3, window.devicePixelRatio || 1);
  mmCv.width = MM.W * r; mmCv.height = MM.H * r; mmCv.style.width = MM.W + 'px'; mmCv.style.height = MM.H + 'px';
  mmCv.style.top = ($('top').offsetHeight + 6) + 'px';
}
addEventListener('resize', mmResize);

// podklad: tráva a zdroje, 1 pixel = 1 dlaždica (prekresľuje sa raz za 3 s – stromy miznú)
const MM_COL = { oak: [38, 82, 30], pine: [30, 70, 34], berry: [170, 60, 70], stone: [175, 175, 170], gold: [235, 200, 60], iron: [140, 85, 70] };
function mmBase() {
  const w = S.mw, h = S.mh;
  if (!MM.base || MM.base.width !== w || MM.base.height !== h) { MM.base = document.createElement('canvas'); MM.base.width = w; MM.base.height = h; }
  const x = MM.base.getContext('2d'), d = x.createImageData(w, h), p = d.data;
  for (let i = 0; i < w * h; i++) {
    const g = S.ground[i], c = g === 1 ? [128, 124, 64] : g === 2 ? [92, 132, 52] : [98, 140, 56];
    p[i * 4] = c[0]; p[i * 4 + 1] = c[1]; p[i * 4 + 2] = c[2]; p[i * 4 + 3] = 255;
  }
  for (const n of S.nodes) { const i = (n.x + n.y * w) * 4, c = MM_COL[n.t]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; }
  x.putImageData(d, 0, 0);
  MM.world = S; MM.baseT = performance.now();
}

// dlaždice -> minimapa (izometria ako na veľkej mape)
function mmSet(r) {
  const a = MM.W / (S.mw + S.mh), b = MM.H / (S.mw + S.mh);
  mmX.setTransform(r * a, r * b, -r * a, r * b, r * MM.W * S.mh / (S.mw + S.mh), 0);
}
function drawMini() {
  if (!S) return;
  if (MM.world !== S || performance.now() - MM.baseT > 3000) mmBase();
  const r = mmCv.width / MM.W, X = mmX;
  X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, mmCv.width, mmCv.height);
  mmSet(r);
  X.imageSmoothingEnabled = false;
  X.drawImage(MM.base, 0, 0);
  // budovy a jednotky (aspoň 2 body veľké, aby boli vidieť aj na obrovskej mape)
  const px = (S.mw + S.mh) / MM.W;   // koľko dlaždíc je 1 bod
  for (const b of S.blds) if (b.o === 0 || seen(b.x + 1, b.y + 1)) { const s = BLD[b.type].s; X.fillStyle = S.pl[b.o].col; X.fillRect(b.x - px * .5, b.y - px * .5, Math.max(s, px * 2.5) , Math.max(s, px * 2.5)); }
  const us = Math.max(1, px * 1.6);
  for (const u of S.units) if (!u.down && !u.gar && (u.o === 0 || visible(u.x, u.y))) { X.fillStyle = S.pl[u.o].col; X.fillRect(u.x - us / 2, u.y - us / 2, us, us); }
  X.fillStyle = '#c8a26a'; for (const a of S.anim) if (!a.dead && a.o < 0 && visible(a.x, a.y)) X.fillRect(a.x - us / 3, a.y - us / 3, us * .66, us * .66);
  X.fillStyle = '#ffd84a'; for (const t of S.tr) if (seen(t.x, t.y)) X.fillRect(t.x - us / 2, t.y - us / 2, us, us);
  // hmla vojny
  if (FOG) {
    if (!MM.fog || MM.fog.width !== S.mw) { MM.fog = document.createElement('canvas'); MM.fog.width = S.mw; MM.fog.height = S.mh; MM.fogT = 0; }
    if (performance.now() - (MM.fogT || 0) > 400) {
      MM.fogT = performance.now(); const fx = MM.fog.getContext('2d'), d = fx.createImageData(S.mw, S.mh);
      for (let i = 0; i < FOG.length; i++) d.data[i * 4 + 3] = FOG[i] ? (VIS[i] ? 0 : 95) : 255;
      fx.putImageData(d, 0, 0);
    }
    X.drawImage(MM.fog, 0, 0);
  }
  // čo práve vidíš na obrazovke
  const c = [toWorld(0, 0), toWorld(VW, 0), toWorld(VW, VH), toWorld(0, VH)];
  X.strokeStyle = '#fff'; X.lineWidth = px * 1.2; X.beginPath();
  c.forEach((p, i) => i ? X.lineTo(p.x, p.y) : X.moveTo(p.x, p.y)); X.closePath(); X.stroke();
  // obrys mapy
  X.strokeStyle = '#1c1208'; X.lineWidth = px * 5; X.strokeRect(-px, -px, S.mw + 2 * px, S.mh + 2 * px);
  X.strokeStyle = '#c99a3c'; X.lineWidth = px * 1.6; X.strokeRect(-px * .3, -px * .3, S.mw + px * .6, S.mh + px * .6);
}

// ťuknutie / ťahanie po minimape = presun kamery
function mmGo(cx, cy) {
  if (!S) return;
  const rc = mmCv.getBoundingClientRect(), sx = cx - rc.left, sy = cy - rc.top;
  const a = MM.W / (S.mw + S.mh), b = MM.H / (S.mw + S.mh);
  const u = (sx - MM.W * S.mh / (S.mw + S.mh)) / a, v = sy / b;   // u = x - y, v = x + y
  camStop(); centerCam(CL((u + v) / 2, 0, S.mw), CL((v - u) / 2, 0, S.mh)); drawMini();
}
let mmDrag = false;
mmCv.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); mmDrag = true; mmGo(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
mmCv.addEventListener('touchmove', e => { e.preventDefault(); e.stopPropagation(); if (mmDrag) mmGo(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
mmCv.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); mmDrag = false; }, { passive: false });
mmCv.addEventListener('mousedown', e => { e.stopPropagation(); mmDrag = true; mmGo(e.clientX, e.clientY); });
addEventListener('mousemove', e => { if (mmDrag) mmGo(e.clientX, e.clientY); });
addEventListener('mouseup', () => { mmDrag = false; });
mmResize();
