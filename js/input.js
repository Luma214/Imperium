// ===== Ovládanie: dotyk (posun, priblíženie, ťuknutie) a myš =====
const ZMIN = .35, ZMAX = 2.2;
let tst = null, tmoved = false, pinch = null;

function hitTest(sx, sy) {
  const ix = sx / cam.z + cam.x, iy = sy / cam.z + cam.y;
  // najprv osadníci (sú malí, dáme im prednosť), potom ostatné odpredu dozadu
  let best = null, bd = 1e9;
  for (const h of HIT) if (h.unit && ix >= h.x0 && ix <= h.x1 && iy >= h.y0 && iy <= h.y1) {
    const d = Math.abs(ix - (h.x0 + h.x1) / 2) + Math.abs(iy - (h.y1 - 18)) * .5; if (d < bd) { bd = d; best = h.o; }
  }
  if (best) return best;
  // políčko pod prstom má prednosť pred vysokým obrázkom stromu za ním
  const w = toWorld(sx, sy), g = gAt(Math.floor(w.x), Math.floor(w.y));
  if (g && (g.o === 0 || seen(w.x, w.y))) return g;
  for (let i = HIT.length - 1; i >= 0; i--) { const h = HIT[i]; if (!h.unit && ix >= h.x0 && ix <= h.x1 && iy >= h.y0 && iy <= h.y1) return h.o; }
  return null;
}

function zoomAt(z, sx, sy) {
  const wx = sx / cam.z + cam.x, wy = sy / cam.z + cam.y;
  cam.z = CL(z, ZMIN, ZMAX); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam();
}

// dojazd mapy po pustení prsta
let vel = null, fly = null;   // vel = rýchlosť prsta (body/s), fly = rýchlosť kamery
function trackVel(x, y) {
  const t = performance.now();
  if (vel && t > vel.t) { const k = Math.min(1, (t - vel.t) / 50), ix = (x - vel.x) / (t - vel.t) * 1000, iy = (y - vel.y) / (t - vel.t) * 1000; vel.vx += (ix - vel.vx) * k; vel.vy += (iy - vel.vy) * k; vel.x = x; vel.y = y; vel.t = t; }
  else vel = { x, y, t, vx: 0, vy: 0 };
}
function fling() {
  if (vel && performance.now() - vel.t < 90 && Math.hypot(vel.vx, vel.vy) > 120) {
    const sp = Math.min(3500, Math.hypot(vel.vx, vel.vy)) / Math.hypot(vel.vx, vel.vy);
    fly = { x: -vel.vx * sp / cam.z, y: -vel.vy * sp / cam.z };
  }
  vel = null;
}

cv.addEventListener('touchstart', e => {
  e.preventDefault(); camStop(); const t = e.touches;
  if (t.length === 1) { tst = { x: t[0].clientX, y: t[0].clientY, cx: cam.x, cy: cam.y, t: performance.now() }; tmoved = false; pinch = null; }
  else if (t.length === 2) {
    tmoved = true; const a = t[0], b = t[1];
    pinch = { d: D(a.clientX, a.clientY, b.clientX, b.clientY), z: cam.z, mx: (a.clientX + b.clientX) / 2, my: (a.clientY + b.clientY) / 2, cx: cam.x, cy: cam.y };
  }
}, { passive: false });
cv.addEventListener('touchmove', e => {
  e.preventDefault(); const t = e.touches;
  if (t.length === 2 && pinch) {
    const a = t[0], b = t[1], mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2;
    const wx = pinch.mx / pinch.z + pinch.cx, wy = pinch.my / pinch.z + pinch.cy;
    cam.z = CL(pinch.z * D(a.clientX, a.clientY, b.clientX, b.clientY) / pinch.d, ZMIN, ZMAX);
    cam.x = wx - mx / cam.z; cam.y = wy - my / cam.z; clampCam();
  } else if (t.length === 1 && tst && !pinch) {
    const dx = t[0].clientX - tst.x, dy = t[0].clientY - tst.y;
    if (Math.abs(dx) + Math.abs(dy) > 10) tmoved = true;
    if (tmoved) { cam.x = tst.cx - dx / cam.z; cam.y = tst.cy - dy / cam.z; clampCam(); trackVel(t[0].clientX, t[0].clientY); }
  }
}, { passive: false });
cv.addEventListener('touchend', e => {
  e.preventDefault();
  if (!e.touches.length) { if (!tmoved && tst) onTap(tst.x, tst.y); else if (tst && !pinch) fling(); tst = null; pinch = null; }
}, { passive: false });

// myš (na PC)
cv.addEventListener('mousedown', e => { camStop(); tst = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; tmoved = false; });
addEventListener('mousemove', e => {
  if (!tst) return; const dx = e.clientX - tst.x, dy = e.clientY - tst.y;
  if (Math.abs(dx) + Math.abs(dy) > 6) tmoved = true;
  if (tmoved) { cam.x = tst.cx - dx / cam.z; cam.y = tst.cy - dy / cam.z; clampCam(); trackVel(e.clientX, e.clientY); }
});
addEventListener('mouseup', e => { if (tst && !tmoved && e.target === cv) onTap(tst.x, tst.y); else if (tst && tmoved) fling(); tst = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); camStop(); zoomAt(cam.z * (e.deltaY < 0 ? 1.1 : .9), e.clientX, e.clientY); }, { passive: false });

// ===== Plynulý pohyb kamery: tlačidlá +, −, návrat k centru =====
let camA = null;   // cieľ animácie: { z: priblíženie, px, py: bod mapy (v izo bodoch), ktorý má byť v strede }
const ZSTEP = 1.4;
const viewMid = () => [cam.x + VW / 2 / cam.z, cam.y + VH / 2 / cam.z];
function zoomBy(f) {
  const z = CL((camA && camA.z ? camA.z : cam.z) * f, ZMIN, ZMAX);
  camA = Object.assign(camA || {}, { z });
}
function goHome() {
  if (!S) return;
  const tc = S.blds.find(b => b.o === 0 && b.type === 'tc'), u = S.units.find(u => u.o === 0);
  const t = tc ? [tc.x + 1.5, tc.y + 3] : u ? [u.x, u.y] : null; if (!t) return;
  camA = Object.assign(camA || {}, { px: isoX(t[0], t[1]), py: isoY(t[0], t[1]) });
}
function camStop() { camA = null; fly = null; vel = null; }
function camStep(dt) {
  if (fly && S) {   // dojazd: rýchlosť postupne klesá
    cam.x += fly.x * dt; cam.y += fly.y * dt; clampCam();
    const f = Math.exp(-dt * 4.2); fly.x *= f; fly.y *= f;
    if (Math.hypot(fly.x, fly.y) * cam.z < 15) fly = null;
  }
  if (!camA || !S) return;
  const k = 1 - Math.exp(-dt * 12);
  let [mx, my] = viewMid(), done = true;
  if (camA.z) { cam.z += (camA.z - cam.z) * k; if (Math.abs(camA.z - cam.z) > .002) done = false; else cam.z = camA.z; }
  if (camA.px !== undefined) {
    mx += (camA.px - mx) * k; my += (camA.py - my) * k;
    if (Math.abs(camA.px - mx) + Math.abs(camA.py - my) > 1) done = false; else { mx = camA.px; my = camA.py; }
  }
  cam.x = mx - VW / 2 / cam.z; cam.y = my - VH / 2 / cam.z; clampCam();
  if (done) camA = null;
}
const zBtn = (id, fn) => document.getElementById(id).addEventListener('click', e => { e.stopPropagation(); fn(); });
zBtn('zIn', () => zoomBy(ZSTEP));
zBtn('zOut', () => zoomBy(1 / ZSTEP));
zBtn('zHome', goHome);
