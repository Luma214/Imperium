// ===== Načítanie obrázkov, zmenšenie a prefarbenie osadníkov =====
const IMG = {};          // originály
const SPR = {};          // zmenšené kópie (canvas) podľa cieľovej šírky
const QUAL = Math.min(3, window.devicePixelRatio || 1) * 1.3;  // rezerva na priblíženie

function loadAssets(onDone, onProgress) {
  let n = 0;
  const done = () => { n++; onProgress && onProgress(n / ASSETS.length); if (n === ASSETS.length) onDone(); };
  for (const name of ASSETS) {
    const im = new Image();
    im.onload = () => { IMG[name] = im; done(); };
    im.onerror = () => { console.warn('Chýba obrázok', name); done(); };
    im.src = 'assets/' + name + '.png';
  }
}

// Kvalitné zmenšenie po polovičkách (Safari inak robí „zubaté“ okraje)
function downscale(src, w, h) {
  let cur = src, cw = src.width, ch = src.height;
  while (cw / 2 > w) {
    const c = document.createElement('canvas');
    c.width = Math.round(cw / 2); c.height = Math.round(ch / 2);
    c.getContext('2d').drawImage(cur, 0, 0, c.width, c.height);
    cur = c; cw = c.width; ch = c.height;
  }
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(cur, 0, 0, c.width, c.height);
  return c;
}

// Vráti sprite zmenšený pre zobrazenú šírku w (v bodoch pri priblížení 1)
function spr(name, w) {
  const key = name + '|' + w;
  if (SPR[key]) return SPR[key];
  const im = IMG[name];
  if (!im) return null;
  const tw = Math.min(im.width, w * QUAL);
  const c = downscale(im, tw, im.height * tw / im.width);
  c.dw = w; c.dh = w * im.height / im.width;   // rozmery pri kreslení
  return SPR[key] = c;
}

// Vojak (v0.6): biela tunika -> farba hráča. Prefarbuje sa celý obrázok, ale len krémovo biele miesta
// (oceľ je modrosivá, kôň a koža hnedé – tie ostanú)
function unitSpr(name, owner, w) {
  const key = 'u|' + name + '|' + owner + '|' + w;
  if (SPR[key]) return SPR[key];
  const base = spr(name, w);
  if (!base) return null;
  const c = document.createElement('canvas');
  c.width = base.width; c.height = base.height; c.dw = base.dw; c.dh = base.dh;
  const x = c.getContext('2d');
  x.drawImage(base, 0, 0);
  try {
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, col = hexRgb(PCOL[owner] || '#ffffff');
    // jazdec: nohy koňa (biele pätky) sa neprefarbujú
    const end = name.startsWith('cav_') && !name.endsWith('dead') ? Math.floor(c.height * .62) * c.width * 4 : p.length;
    for (let i = 0; i < end; i += 4) {
      if (p[i + 3] < 40) continue;
      const r = p[i], g = p[i + 1], b = p[i + 2], lum = (r + g + b) / 3, rg = r - g, gb = g - b;
      // látka je teplá (r − b aspoň 14), oceľ studená (r ≈ b)
      if (lum > 110 && rg > -6 && rg < 26 && gb >= 6 && gb < 44 && r - b >= 14) {
        const f = Math.min(1.25, 0.25 + lum / 230);
        p[i] = Math.min(255, col[0] * f); p[i + 1] = Math.min(255, col[1] * f); p[i + 2] = Math.min(255, col[2] * f);
      }
    }
    x.putImageData(d, 0, 0);
  } catch (e) { }
  return SPR[key] = c;
}
// Osadník: biela tunika -> farba hráča (len pásmo trupu)
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function vilSpr(pose, owner, w) {
  const key = 'vil|' + pose + '|' + owner + '|' + w;
  if (SPR[key]) return SPR[key];
  const base = spr('vil_' + pose, w);
  if (!base) return null;
  const c = document.createElement('canvas');
  c.width = base.width; c.height = base.height; c.dw = base.dw; c.dh = base.dh;
  const x = c.getContext('2d');
  x.drawImage(base, 0, 0);
  try {
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, col = hexRgb(PCOL[owner] || '#ffffff');
    // ležiaci osadník (dead) má tuniku po celej výške obrázka
    const y0 = pose === 'dead' ? 0 : Math.floor(c.height * 0.19), y1 = pose === 'dead' ? c.height : Math.floor(c.height * 0.64);
    // pri nosení je vrece hore vľavo – to neprefarbujeme
    const sackX = pose === 'carry' ? c.width * 0.55 : -1, sackY = c.height * 0.36;
    // ležiaci: hlava vľavo, nohavice vpravo – prefarbí sa len trup
    const x0 = pose === 'dead' ? Math.floor(c.width * 0.12) : 0, x1 = pose === 'dead' ? Math.floor(c.width * 0.56) : c.width;
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
      if (pose === 'carry' && xx < sackX && yy < sackY) continue;
      const i = (yy * c.width + xx) * 4, r = p[i], g = p[i + 1], b = p[i + 2];
      if (p[i + 3] < 40) continue;
      const lum = (r + g + b) / 3, rg = r - g, gb = g - b;
      if (lum > 105 && rg > -6 && rg < 30 && gb > 0 && gb < 48) {
        const f = Math.min(1.25, 0.25 + lum / 230);
        p[i] = Math.min(255, col[0] * f); p[i + 1] = Math.min(255, col[1] * f); p[i + 2] = Math.min(255, col[2] * f);
      }
    }
    x.putImageData(d, 0, 0);
  } catch (e) { /* spustené zo súboru – necháme bielu */ }
  return SPR[key] = c;
}
