// ===== Ovládanie: dotyk (posun, priblíženie, ťuknutie) a myš =====
const ZMIN = .45, ZMAX = 2.2;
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
  if (g) return g;
  for (let i = HIT.length - 1; i >= 0; i--) { const h = HIT[i]; if (!h.unit && ix >= h.x0 && ix <= h.x1 && iy >= h.y0 && iy <= h.y1) return h.o; }
  return null;
}

function zoomAt(z, sx, sy) {
  const wx = sx / cam.z + cam.x, wy = sy / cam.z + cam.y;
  cam.z = CL(z, ZMIN, ZMAX); cam.x = wx - sx / cam.z; cam.y = wy - sy / cam.z; clampCam();
}

cv.addEventListener('touchstart', e => {
  e.preventDefault(); const t = e.touches;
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
    if (tmoved) { cam.x = tst.cx - dx / cam.z; cam.y = tst.cy - dy / cam.z; clampCam(); }
  }
}, { passive: false });
cv.addEventListener('touchend', e => {
  e.preventDefault();
  if (!e.touches.length) { if (!tmoved && tst) onTap(tst.x, tst.y); tst = null; pinch = null; }
}, { passive: false });

// myš (na PC)
cv.addEventListener('mousedown', e => { tst = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; tmoved = false; });
addEventListener('mousemove', e => {
  if (!tst) return; const dx = e.clientX - tst.x, dy = e.clientY - tst.y;
  if (Math.abs(dx) + Math.abs(dy) > 6) tmoved = true;
  if (tmoved) { cam.x = tst.cx - dx / cam.z; cam.y = tst.cy - dy / cam.z; clampCam(); }
});
addEventListener('mouseup', e => { if (tst && !tmoved && e.target === cv) onTap(tst.x, tst.y); tst = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(cam.z * (e.deltaY < 0 ? 1.1 : .9), e.clientX, e.clientY); }, { passive: false });
