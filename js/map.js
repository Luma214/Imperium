// ===== Svet: mapa, izometria, generovanie, hľadanie cesty =====
let S = null;          // stav hry (ukladá sa)
let G = [];            // mriežka: null | zdroj | budova (neukladá sa, dopočíta sa)
let BYID = new Map();  // id -> objekt
let GRIDV = 0;         // zvýši sa pri každej zmene mriežky (vyprázdni medzipamäť miest pri surovinách)

// Izometria: bod v dlaždicových súradniciach -> obrazovka (pred kamerou)
const isoX = (x, y) => (x - y) * TW / 2;
const isoY = (x, y) => (x + y) * TH / 2;
const unIso = (sx, sy) => ({ x: sy / TH + sx / TW, y: sy / TH - sx / TW });

const inMap = (x, y) => x >= 0 && y >= 0 && x < S.mw && y < S.mh;
const gAt = (x, y) => inMap(x, y) ? G[x + y * S.mw] : undefined;
// farma je pole – dá sa po nej chodiť
const walk = (x, y) => { if (!inMap(x, y)) return false; const o = G[x + y * S.mw]; return !o || !!(o.type && BLD[o.type].walk); };

function rebuildGrid() {
  GRIDV++;
  G = new Array(S.mw * S.mh).fill(null);
  BYID = new Map();
  for (const n of S.nodes) { G[n.x + n.y * S.mw] = n; BYID.set(n.id, n); }
  for (const b of S.blds) { stampBld(b); BYID.set(b.id, b); }
  for (const u of S.units) BYID.set(u.id, u);
  for (const a of (S.anim || [])) BYID.set(a.id, a);
  for (const t of (S.tr || [])) BYID.set(t.id, t);
}
function stampBld(b, clear) {
  GRIDV++;
  const s = BLD[b.type].s;
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) G[b.x + i + (b.y + j) * S.mw] = clear ? null : b;
}

// ---------- pridávanie objektov ----------
function addNode(t, x, y) {
  if (!inMap(x, y) || G[x + y * S.mw]) return null;
  const d = NODE[t], n = { id: S.id++, t, v: RI(0, d.imgs.length - 1), x, y, a: d.a, max: d.a };
  S.nodes.push(n); G[x + y * S.mw] = n; BYID.set(n.id, n); GRIDV++;
  return n;
}
function removeNode(n) {
  const i = S.nodes.indexOf(n); if (i >= 0) S.nodes.splice(i, 1);
  if (G[n.x + n.y * S.mw] === n) G[n.x + n.y * S.mw] = null;
  BYID.delete(n.id); GRIDV++;
}
function canPlace(type, x, y) {
  const s = BLD[type].s;
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) {
    const X = x + i, Y = y + j;
    if (X < 1 || Y < 1 || X >= S.mw - 1 || Y >= S.mh - 1 || G[X + Y * S.mw]) return false;
  }
  return true;
}
function addBld(o, type, x, y, done) {
  const d = BLD[type];
  const b = { id: S.id++, o, type, x, y, v: RI(0, d.imgs.length - 1), done: done ? 1 : 0, q: 0, qt: 0 };
  S.blds.push(b); stampBld(b); BYID.set(b.id, b);
  // osadníkov stojacich na mieste stavby vytlačíme von
  if (!d.walk) for (const u of S.units) {
    const tx = Math.floor(u.x), ty = Math.floor(u.y);
    if (tx >= x && tx < x + d.s && ty >= y && ty < y + d.s) { const f = nearFree(tx, ty); if (f) { u.x = f[0] + .5; u.y = f[1] + .5; u.path = null; } }
  }
  return b;
}
function removeBld(b) {
  const i = S.blds.indexOf(b); if (i >= 0) S.blds.splice(i, 1);
  stampBld(b, true); BYID.delete(b.id);
}
function addUnit(o, x, y) {
  const u = { id: S.id++, o, x, y, hp: VIL.hp, task: 'idle', tgt: 0, carry: 0, ck: null, t: 0, tx: 0, ty: 0, path: null, dir: 1, anim: R(0, 5) };
  S.units.push(u); BYID.set(u.id, u);
  return u;
}

function addMil(o, k, x, y) {
  const u = addUnit(o, x, y); u.k = k; u.hp = UNIT[k].hp; delete u.carry; delete u.ck;
  return u;
}
// najbližšie voľné políčko (špirála)
function nearFree(x, y, maxR = 12) {
  if (walk(x, y) && !G[x + y * S.mw]) return [x, y];
  for (let r = 1; r <= maxR; r++)
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      if (walk(x + i, y + j) && !G[x + i + (y + j) * S.mw]) return [x + i, y + j];
    }
  return null;
}

// ---------- generovanie mapy ----------
function cluster(t, x, y, n, r) {
  let made = 0;
  for (let k = 0; k < n * 4 && made < n; k++) if (addNode(t, x + RI(-r, r), y + RI(-r, r))) made++;
}
function forest(x, y, n, r) {
  const t = Math.random() < .5 ? 'oak' : 'pine';
  let made = 0;
  for (let k = 0; k < n * 4 && made < n; k++)
    if (addNode(Math.random() < .8 ? t : (t === 'oak' ? 'pine' : 'oak'), x + RI(-r, r), y + RI(-r, r))) made++;
}

function newWorld(opts) {
  const mw = opts.size || 96, mh = mw, players = opts.players || 2;
  S = {
    v: 2, ver: 5, id: 1, mw, mh, mode: opts.mode || 'dobyvatel', time: 0,
    nodes: [], blds: [], units: [], anim: [], tr: [], ground: [],
    pl: [], dead: [], stats: { gathered: { f: 0, w: 0, s: 0, g: 0, p: 0, i: 0 }, built: 0, trained: 0 }
  };
  G = new Array(mw * mh).fill(null); BYID = new Map();

  // tráva: väčšinou zelená, ostrovčeky suchej trávy (grass2)
  const dry = []; for (let i = 0; i < 7; i++) dry.push([R(0, mw), R(0, mh), R(3, 7)]);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    let v = Math.random() < .55 ? 0 : (Math.random() < .5 ? 2 : 3);
    for (const [dx, dy, r] of dry) if (D(x, y, dx, dy) < r * R(.7, 1.1)) v = 1;
    S.ground.push(v);
  }

  // základne v rohoch (na veľkej mape ďalej od okraja)
  const m = Math.round(Math.max(7, mw * .09)), corners = [[m, m], [mw - m - 3, mh - m - 3], [mw - m - 3, m], [m, mh - m - 3]];
  const bases = corners.slice(0, players);
  const names = KINGDOMS.slice().sort(() => Math.random() - .5);
  bases.forEach(([x, y], o) => {
    S.pl.push({ col: PCOL[o], name: o ? names[o - 1] : 'Ty', bot: o > 0, diff: o ? CL(opts.diff == null ? 1 : opts.diff, 0, 4) : null,
      res: { f: 200, w: 200, s: 100, g: 100, p: 0, i: 0 }, got: 0, age: 1, tech: {}, mkt: { f: 100, w: 100, s: 100, i: 100 } });
    addBld(o, 'tc', x, y, true);
    for (let i = 0; i < START_VIL; i++) addUnit(o, x + .4 + (i % 3) * .9, y + 3.5 + Math.floor(i / 3) * .8);
    addExplorer(o, x + 3.5, y + 3.5);
  });
  // pri každej základni rovnaké suroviny (smerom do stredu mapy): kríky, 2 lesíky, 1 kameňolom, 2 zlaté bane, 1 železná baňa
  bases.forEach(([x, y]) => {
    const dx = x < mw / 2 ? 1 : -1, dy = y < mh / 2 ? 1 : -1, cx = x + 1, cy = y + 1;
    cluster('berry', cx + dx * 6, cy - dy * 1, 5, 1);
    forest(cx - dx * 1, cy + dy * 7, 9, 2);
    forest(cx + dx * 8, cy + dy * 3, 6, 2);
    mine('stone', cx + dx * 7, cy + dy * 7);
    mine('gold', cx + dx * 2, cy + dy * 9);
    mine('gold', cx + dx * 15, cy + dy * 13);
    ironNear(x, y);
  });
  const far = (x, y, r = 9) => bases.every(([bx, by]) => D(x, y, bx + 1, by + 1) > r);
  // les po okrajoch mapy (len úzky pás)
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const e = Math.min(x, y, mw - 1 - x, mh - 1 - y);
    if (e < 2 && Math.random() < (e === 0 ? .7 : .25) && far(x, y)) addNode(Math.random() < .5 ? 'oak' : 'pine', x, y);
  }
  // menšie lesíky roztrúsené po mape (stromov je menej, ale každý dá veľa dreva)
  const area = mw * mh;
  for (let i = 0; i < area / 230; i++) { const x = RI(3, mw - 4), y = RI(3, mh - 4); if (far(x, y)) forest(x, y, RI(3, 9), 2); }
  for (let i = 0; i < area / 700; i++) { const x = RI(6, mw - 7), y = RI(6, mh - 7); if (far(x, y)) cluster('berry', x, y, 4, 1); }
  // ďalšie bane a lomy mimo základní – málo, aby sa o ne oplatilo bojovať
  const extra = players + Math.round(area / 9000);
  for (const t of ['gold', 'stone', 'iron']) for (let i = 0, k = 0; i < extra && k < 200; k++) {
    const x = RI(8, mw - 9), y = RI(8, mh - 9);
    if (far(x, y, 22) && S.nodes.every(n => !NODE[n.t].inf || D(n.x, n.y, x, y) > 14) && mine(t, x, y)) i++;
  }
  // stáda jeleňov
  spawnDeer(bases);
  spawnTreasures(bases);
}
// baňa / lom = 3 políčka vedľa seba, nikdy sa neminú
// všetky 3 políčka majú spoločné číslo skupiny „g“ – limit 10 osadníkov platí pre celú baňu
function mine(t, x, y) {
  const spots = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]];
  let made = 0, gid = 0;
  for (const [i, j] of spots) if (made < 3) { const n = addNode(t, x + i, y + j); if (n) { made++; if (!gid) gid = n.id; n.g = gid; } }
  return made > 0;
}
// železná baňa pri základni: skúša miesta smerom do stredu mapy, kým sa nezmestia všetky 3 políčka
function ironNear(x, y) {
  const dx = x < S.mw / 2 ? 1 : -1, dy = y < S.mh / 2 ? 1 : -1, cx = x + 1, cy = y + 1;
  const tries = [[12, -2], [11, 9], [-3, 13], [13, 4], [6, 14], [16, 0], [9, 16], [17, 8]];
  for (const [i, j] of tries) {
    const px = cx + dx * i, py = cy + dy * j;
    if (!inMap(px - 1, py - 1) || !inMap(px + 2, py + 2)) continue;
    let ok = true; for (let a = -1; a <= 2 && ok; a++) for (let b = -1; b <= 2; b++) if (G[px + a + (py + b) * S.mw]) { ok = false; break; }
    if (ok && mine('iron', px, py)) return true;
  }
  return mine('iron', cx + dx * 12, cy - dy * 2);
}
// staré uloženie (v0.4): spojí susedné políčka baní a lomov do skupín
function groupMines() {
  const at = new Map(); for (const n of S.nodes) if (NODE[n.t].inf) at.set(n.x + ',' + n.y, n);
  for (const n of S.nodes) if (NODE[n.t].inf && !n.g) {
    const st = [n]; n.g = n.id;
    while (st.length) {
      const c = st.pop();
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const m = at.get((c.x + i) + ',' + (c.y + j)); if (m && m.t === n.t && !m.g) { m.g = n.g; st.push(m); }
      }
    }
  }
}

// ---------- miesta pri surovine (aby sa osadníci neprekrývali) ----------
const gkey = t => t.t ? (t.g || t.id) : t.id;                          // skupina (baňa = 3 políčka)
const slotsOf = t => t.t ? NODE[t.t].slots : t.an ? ANIMAL[t.an].slots : BLD[t.type].slots || 1;
const groupTiles = t => t.g ? S.nodes.filter(n => n.g === t.g) : [t];
// zoznam bodov, kde môžu osadníci stáť pri surovine / na farme
const SPOTC = new Map();
function slotSpots(t) {
  const k = gkey(t), c = SPOTC.get(k);
  if (c && c.v === GRIDV) return c.s;
  const s = calcSpots(t); SPOTC.set(k, { v: GRIDV, s });
  if (SPOTC.size > 3000) SPOTC.clear();
  return s;
}
function calcSpots(t) {
  if (t.an) {   // zabité zviera: osadníci v kruhu okolo
    const out = [];
    for (let k = 0; k < slotsOf(t); k++) {
      const a = k / slotsOf(t) * 6.283 + .4, x = t.x + Math.cos(a) * .55, y = t.y + Math.sin(a) * .55;
      if (walk(Math.floor(x), Math.floor(y))) out.push([x, y, t]);
    }
    return out.length ? out : [[t.x, t.y, t]];
  }
  if (!t.t) {   // farma: body vnútri poľa
    const s = BLD[t.type].s, P = [[.5, .5], [.8, .25], [.2, .8], [.25, .25], [.8, .78], [.5, .2], [.5, .82], [.2, .5], [.82, .5], [.5, .5]];
    return P.slice(0, slotsOf(t)).map(([a, b]) => [t.x + a * s, t.y + b * s]);
  }
  const tiles = groupTiles(t), mine = new Set(tiles.map(n => n.x + ',' + n.y)), seen = new Set(), out = [];
  for (const n of tiles) for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const x = n.x + i, y = n.y + j, k = x + ',' + y;
    if (mine.has(k) || seen.has(k) || !walk(x, y)) continue;
    seen.add(k);
    // bod bližšie k surovine, nech osadník „stojí pri nej“
    out.push([x + .5 - i * .18, y + .5 - j * .18, n]);
  }
  if (!out.length) return [];
  // ak je voľných políčok menej ako miest, na jednom políčku stoja dvaja vedľa seba
  const res = [], need = slotsOf(t);
  for (let k = 0; k < need; k++) {
    const p = out[k % out.length], r = Math.floor(k / out.length);
    res.push(r ? [p[0] + (r % 2 ? .22 : -.22), p[1] + (r % 2 ? -.12 : .12), p[2]] : p);
  }
  return res;
}

// ---------- hľadanie cesty (A*, 8 smerov, bez rezania rohov) ----------
// polia sa nevytvárajú pri každom hľadaní znova (na veľkej mape by to sekalo) – platnosť určuje číslo kola „gen“
let PF = null;
function pfBuf(N) {
  if (!PF || PF.N !== N) PF = { N, g: new Float32Array(N), from: new Int32Array(N), seen: new Uint32Array(N), cl: new Uint32Array(N), gen: 0 };
  PF.gen++; return PF;
}
function findPath(sx, sy, isGoal, hx, hy, maxIter = Math.min(30000, Math.max(5000, S.mw * S.mh))) {
  const mw = S.mw, N = S.mw * S.mh, start = sx + sy * mw;
  if (isGoal(sx, sy)) return [];
  const B = pfBuf(N), g = B.g, from = B.from, seen = B.seen, cl = B.cl, gen = B.gen;
  const G0 = i => seen[i] === gen ? g[i] : 1e9;
  const heap = [];  // [f, idx]
  const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const h = (x, y) => { const dx = Math.abs(x - hx), dy = Math.abs(y - hy); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
  g[start] = 0; seen[start] = gen; from[start] = -1; push(h(sx, sy), start);
  let best = start, bestH = h(sx, sy), it = 0;
  while (heap.length && it++ < maxIter) {
    const [, cur] = pop();
    if (cl[cur] === gen) continue; cl[cur] = gen;
    const x = cur % mw, y = (cur / mw) | 0;
    if (isGoal(x, y)) return buildPath(from, cur, mw, start);
    const hh = h(x, y); if (hh < bestH) { bestH = hh; best = cur; }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (!walk(nx, ny)) continue;
      if (dx && dy && (!walk(x + dx, y) || !walk(x, y + dy))) continue;
      const ni = nx + ny * mw, ng = g[cur] + (dx && dy ? 1.414 : 1);
      if (ng < G0(ni)) { g[ni] = ng; seen[ni] = gen; from[ni] = cur; push(ng + h(nx, ny), ni); }
    }
  }
  // cieľ nedosiahnuteľný – ideme aspoň čo najbližšie
  return best === start ? null : buildPath(from, best, mw, start);
}
function buildPath(from, i, mw, start) {
  const p = [];
  while (i !== start) { p.push([i % mw + .5, ((i / mw) | 0) + .5]); i = from[i]; }
  return smoothPath(p.reverse(), start % mw + .5, ((start / mw) | 0) + .5);
}
// dá sa ísť rovno z A do B? (osadník má okolo seba rezervu 0,3 políčka)
function clearLine(ax, ay, bx, by) {
  const n = Math.ceil(D(ax, ay, bx, by) / .25);
  for (let i = 1; i <= n; i++) {
    const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
    if (!walk(Math.floor(x - .3), Math.floor(y - .3)) || !walk(Math.floor(x + .3), Math.floor(y - .3)) ||
        !walk(Math.floor(x - .3), Math.floor(y + .3)) || !walk(Math.floor(x + .3), Math.floor(y + .3))) return false;
  }
  return true;
}
// vynechá body cesty, ktoré sa dajú obísť rovnou čiarou – chôdza je plynulá, nie po schodíkoch
function smoothPath(p, sx, sy) {
  if (p.length < 3) return p;
  const out = []; let ax = sx, ay = sy, i = 0;
  while (i < p.length) {
    let j = Math.min(p.length - 1, i + 16);
    while (j > i && !clearLine(ax, ay, p[j][0], p[j][1])) j--;
    out.push(p[j]); ax = p[j][0]; ay = p[j][1]; i = j + 1;
  }
  return out;
}

// ciele
const adjTo = (x0, y0, s) => (x, y) => x >= x0 - 1 && x <= x0 + s && y >= y0 - 1 && y <= y0 + s && !(x >= x0 && x < x0 + s && y >= y0 && y < y0 + s);
function pathToNode(u, n) { return findPath(Math.floor(u.x), Math.floor(u.y), adjTo(n.x, n.y, 1), n.x, n.y); }
function pathToBld(u, b) {
  const s = BLD[b.type].s;
  if (BLD[b.type].walk) return findPath(Math.floor(u.x), Math.floor(u.y), (x, y) => x >= b.x && x < b.x + s && y >= b.y && y < b.y + s, b.x + s / 2, b.y + s / 2);
  return findPath(Math.floor(u.x), Math.floor(u.y), adjTo(b.x, b.y, s), b.x + s / 2, b.y + s / 2);
}
function pathToPoint(u, x, y) {
  let tx = Math.floor(x), ty = Math.floor(y);
  if (!walk(tx, ty)) { const f = nearFree(tx, ty); if (!f) return null; tx = f[0]; ty = f[1]; }
  return findPath(Math.floor(u.x), Math.floor(u.y), (a, b) => a === tx && b === ty, tx, ty);
}
