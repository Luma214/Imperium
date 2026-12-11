// ===== Zvieratá: divá zver (jeleň), domáce (ovca, krava), ohrada =====
// zviera: { id, an: 'deer', o: -1 (divé) alebo hráč, x, y, hp, food, dead, hd (stádo), hx, hy (domov), tx, ty, fl (útek), dir }

function addAnimal(an, x, y, o = -1, hd = 0) {
  const d = ANIMAL[an];
  const a = { id: S.id++, an, o, x, y, hp: d.hp, food: d.food || 0, dead: 0, hd, hx: x, hy: y, tx: x, ty: y, wt: R(0, 8), fl: 0, dir: Math.random() < .5 ? 1 : -1, anim: R(0, 5) };
  S.anim.push(a); BYID.set(a.id, a);
  return a;
}
function removeAnimal(a) {
  const i = S.anim.indexOf(a); if (i >= 0) S.anim.splice(i, 1);
  BYID.delete(a.id); GRIDV++;
}
// stádo jeleňov okolo bodu
function deerHerd(x, y, n) {
  let hd = 0;
  for (let k = 0, made = 0; k < n * 6 && made < n; k++) {
    const f = nearFree(Math.round(x + R(-2, 2)), Math.round(y + R(-2, 2)), 4); if (!f) continue;
    const a = addAnimal('deer', f[0] + R(.2, .8), f[1] + R(.2, .8), -1, hd); if (!hd) hd = a.id; a.hd = hd; made++;
  }
}
function spawnDeer(bases) {
  const mw = S.mw, mh = S.mh;
  // pri každej základni 1 stádo bližšie a 1 ďalej, rovnako pre všetkých
  bases.forEach(([x, y]) => {
    const dx = x < mw / 2 ? 1 : -1, dy = y < mh / 2 ? 1 : -1, cx = x + 1, cy = y + 1;
    deerHerd(cx + dx * 13, cy + dy * 2, 6);
    deerHerd(cx + dx * 20, cy + dy * 19, 7);
  });
  const far = (x, y) => bases.every(([bx, by]) => D(x, y, bx + 1, by + 1) > 18);
  for (let i = 0, k = 0; i < Math.round(mw * mh / 1400) && k < 300; k++) {
    const x = RI(6, mw - 7), y = RI(6, mh - 7);
    if (far(x, y) && S.anim.every(a => D(a.x, a.y, x, y) > 10)) { deerHerd(x, y, RI(4, 8)); i++; }
  }
}

// ---------- pohyb (krátke vzdialenosti, bez hľadania cesty) ----------
function stepAnimal(a, sp, dt) {
  const d = D(a.x, a.y, a.tx, a.ty);
  if (d < .05) return false;
  const k = Math.min(1, sp * dt / d), nx = a.x + (a.tx - a.x) * k, ny = a.y + (a.ty - a.y) * k;
  if (!walk(Math.floor(nx), Math.floor(ny))) { a.tx = a.x; a.ty = a.y; return false; }
  const sx = isoX(a.tx - a.x, a.ty - a.y); if (Math.abs(sx) > .01) a.dir = sx > 0 ? 1 : -1;
  a.x = nx; a.y = ny; return true;
}
function upAnimals(dt) {
  // ohrady: najbližších 10 zvierat priberá rýchlejšie
  const fast = new Set();
  for (const b of S.blds) if (b.type === 'pen' && b.done >= 1) {
    const cx = b.x + 1.5, cy = b.y + 1.5;
    S.anim.filter(a => a.o === b.o && !a.dead && D(a.x, a.y, cx, cy) < 5)
      .sort((p, q) => D(p.x, p.y, cx, cy) - D(q.x, q.y, cx, cy)).slice(0, BLD.pen.fatten).forEach(a => fast.add(a.id));
  }
  for (let i = S.anim.length - 1; i >= 0; i--) {
    const a = S.anim[i], d = ANIMAL[a.an];
    a.moving = false;
    if (d.guard) {   // strážcovia pokladov – mŕtvi po 20 s zmiznú
      if (a.dead) { a.rot = (a.rot || 0) + dt; if (a.rot > 20) removeAnimal(a); }
      else guardStep(a, d, dt);
      continue;
    }
    if (a.dead) continue;
    if (!d.wild && a.food < d.max) a.food = Math.min(d.max, a.food + d.fat * (fast.has(a.id) ? PEN_FAT : 1) * dt);
    if (a.fl > 0) { a.fl -= dt; a.moving = stepAnimal(a, d.speed, dt); continue; }
    a.wt -= dt;
    if (a.wt <= 0) {   // pomaly sa túla okolo domova
      a.wt = R(5, 14);
      const r = d.wild ? 2.5 : 1.5, f = nearFree(Math.round(a.hx + R(-r, r)), Math.round(a.hy + R(-r, r)), 3);
      if (f) { a.tx = f[0] + R(.2, .8); a.ty = f[1] + R(.2, .8); }
    }
    a.moving = stepAnimal(a, d.wander, dt);
  }
}
// zásah: jeleň uteká (aj celé stádo kúsok), pri 0 životoch padne
function hitAnimal(a, dmg, u) {
  a.hp -= dmg;
  if (a.hp <= 0) { killAnimal(a); if (ANIMAL[a.an].guard) ev('guard', { o: u.o, an: a.an }); return; }
  if (ANIMAL[a.an].guard) { a.tg = u.id; return; }   // strážca sa bráni
  for (const b of S.anim) if (!b.dead && ANIMAL[b.an].wild && (b === a || (b.hd && b.hd === a.hd && D(a.x, a.y, b.x, b.y) < 6))) {
    const dx = b.x - u.x, dy = b.y - u.y, l = Math.hypot(dx, dy) || 1, r = R(2.5, 4);
    b.tx = CL(b.x + dx / l * r, 1, S.mw - 1); b.ty = CL(b.y + dy / l * r, 1, S.mh - 1); b.fl = 1.6;
    b.hx = b.tx; b.hy = b.ty;
  }
}
function killAnimal(a) { a.dead = 1; a.hp = 0; a.fl = 0; a.moving = false; GRIDV++; }

// ďalšie zviera rovnakého druhu na spracovanie (ulovené s voľným miestom, potom živé)
function nextAnimal(u, an, max = 14) {
  // pri domácich zvieratách berieme ovcu aj kravu
  const wild = ANIMAL[an].wild, same = a => wild ? a.an === an : !ANIMAL[a.an].wild && a.o === u.o;
  let best = null, bd = max;
  for (const a of S.anim) if (same(a) && a.dead && a.food > 0 && freeSlot(a, u) >= 0) { const d = D(u.x, u.y, a.x, a.y); if (d < bd) { bd = d; best = a; } }
  if (best) return best;
  bd = max;
  for (const a of S.anim) if (same(a) && !a.dead) { const d = D(u.x, u.y, a.x, a.y); if (d < bd) { bd = d; best = a; } }
  return best;
}
// osadník pri živom zvierati: jeleňa strieľa, vlastnú ovcu/kravu zabije hneď
function huntStep(u, a, dt) {
  const d = D(u.x, u.y, a.x, a.y), wild = ANIMAL[a.an].wild, rng = wild ? HUNT.range : .9;
  if (d > rng) {
    u.rp = (u.rp || 0) + dt;
    if (!u.path || !u.path.length || u.rp > 1) {
      u.rp = 0; u.pk = null; u.path = pathToPoint(u, a.x, a.y);
      if (!u.path) { setIdle(u); return; }
      if (!u.path.length) u.path = [[a.x, a.y]];
    }
    follow(u, dt); return;
  }
  u.path = null; face(u, a.x, a.y);
  if (!wild) { killAnimal(a); return; }
  u.working = true; u.at = (u.at || 0) + dt;
  if (u.at >= HUNT.rof) { u.at = 0; hitAnimal(a, HUNT.dmg, u); }
}

// ---------- ohrada: tréning oviec a kráv ----------
function trainAnimal(o, b, an) {
  if (!b || b.done < 1) return 'Ohrada ešte nie je hotová';
  b.pq = b.pq || [];
  if (b.pq.length >= 5) return 'Rad je plný (max 5)';
  if (!pay(o, ANIMAL[an].cost)) return 'Málo jedla';
  b.pq.push(an); return '';
}
function untrainAnimal(o, b) { if (b && b.pq && b.pq.length) { refund(o, ANIMAL[b.pq.pop()].cost); if (!b.pq.length) b.qt = 0; } }
function upPens(dt) {
  for (const b of S.blds) if (b.type === 'pen' && b.done >= 1 && b.pq && b.pq.length) {
    b.qt += dt;
    if (b.qt >= ANIMAL[b.pq[0]].time) {
      b.qt = 0; const an = b.pq.shift();
      const f = nearFree(b.x + 1, b.y + 3) || [b.x + 1, b.y + 3];
      const a = addAnimal(an, f[0] + .5, f[1] + .5, b.o);
      a.hx = b.x + 1.5 + R(-1.5, 1.5); a.hy = b.y + 3.5 + R(-.5, 1); a.wt = 0;
    }
  }
}
