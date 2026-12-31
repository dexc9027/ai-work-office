// Floor plans and walking paths for the 3D office. Pure logic, no drawing, so the
// tests can prove that every desk can be reached.
//
// Metres. The corridor runs along x, from the lift at x = 0. Rooms sit on both
// sides of it: side -1 is behind the corridor (z < 0), side 1 in front (z > 0).
import * as E from './engine.js';

export const HALL = 2.2; // half the width of the corridor
export const DEPTH = 10.6; // how deep a room is
export const BODY = 0.3; // how much room a walking person needs
const ROWS = 3, PITCH = 2.55, BOSS = 3.9;

// ---------- where you can go ----------
export function places(g) {
  const hq = [...new Set([10, ...g.depts.filter((d) => d.site === 'HQ Tower').map((d) => d.floor)])].sort((a, b) => b - a);
  const out = hq.map((f) => ({ id: 'HQ Tower|' + f, site: 'HQ Tower', floor: f, name: f === 10 ? 'President’s floor' : g.depts.filter((d) => d.site === 'HQ Tower' && d.floor === f).map((d) => d.n).join(', ') }));
  out.push({ id: 'HQ Tower|0', site: 'HQ Tower', floor: 0, name: 'Lobby and café' });
  for (const site of [...new Set(g.depts.map((d) => d.site))]) if (site !== 'HQ Tower') for (const f of [...new Set(g.depts.filter((d) => d.site === site).map((d) => d.floor))].sort((a, b) => b - a)) out.push({ id: site + '|' + f, site, floor: f, name: g.depts.filter((d) => d.site === site && d.floor === f).map((d) => d.n).join(', ') });
  out.push({ id: 'Outside|0', site: 'Outside', floor: 0, name: 'Plaza in front of the tower' });
  return out;
}
export const placeOf = (g, id) => places(g).find((p) => p.id === id);
export function placeOfStaff(g, s) {
  if (s.id === 'aide' || s.dept === 'exec') return 'HQ Tower|10';
  const d = E.dept(g, s.dept);
  return d ? d.site + '|' + d.floor : 'HQ Tower|10';
}

// ---------- building a floor ----------
// Everything solid goes into `solid` as [x0, z0, x1, z1].
function base(place) {
  return { place, w: 0, open: false, rooms: [], people: [], empty: [], props: [], solid: [], glass: [], spots: [], spawn: { x: 1.6, z: 0, a: Math.PI / 2 } };
}
const wall = (p, x0, z0, x1, z1, hue) => { p.glass.push({ x0, z0, x1, z1, hue }); p.solid.push([Math.min(x0, x1) - 0.06, Math.min(z0, z1) - 0.06, Math.max(x0, x1) + 0.06, Math.max(z0, z1) + 0.06]); };
function prop(p, kind, x, z, o = {}) { // hw, hd = half width and depth of the solid part
  p.props.push({ kind, x, z, a: 0, ...o });
  if (o.hw) p.solid.push([x - o.hw, z - o.hd, x + o.hw, z + o.hd]);
}

// A desk with somebody (or nobody) behind it. v is the distance from the corridor.
function desk(p, side, x, v, who) {
  const z = side * (HALL + v), a = side < 0 ? 0 : Math.PI; // people look towards the corridor
  p.solid.push([x - 0.78, z - 0.4, x + 0.78, z + 0.4]);
  const cz = z + side * 0.72;
  p.solid.push([x - 0.3, cz - 0.3, x + 0.3, cz + 0.3]);
  p.props.push({ kind: who.boss ? 'bossdesk' : 'desk', x, z, a, seed: p.props.length });
  if (who.id) p.people.push({ id: who.id, x, z: cz, a, hue: who.hue, boss: !!who.boss });
  else p.empty.push({ x, z: cz });
}

function roomSize(r) {
  if (r.w) return r.w;
  const cols = Math.max(2, Math.ceil((r.staff.length + r.vac) / ROWS));
  return (r.boss.length ? BOSS + 1.1 : 0.9) + cols * 2.35 + 0.7 + (r.kit ? 6 : 0);
}
function fillRoom(g, p, r, side, x0, x1) {
  const Z = (v) => side * (HALL + v), W = x1 - x0, hue = r.hue;
  const room = { id: r.id, name: r.name, hue, side, x0, x1, z0: Math.min(Z(0), Z(DEPTH)), z1: Math.max(Z(0), Z(DEPTH)), door: 0, open: !!r.open };
  p.rooms.push(room);
  const door = (room.door = r.door ?? (r.boss?.length && !r.solo ? x0 + BOSS + 1.6 : (x0 + x1) / 2));
  if (!r.open) { wall(p, x0, Z(0), door - 0.95, Z(0), hue); wall(p, door + 0.95, Z(0), x1, Z(0), hue); }
  if (r.build) return r.build(p, { side, x0, x1, Z, W, hue, room });
  let left = x0 + 0.9;
  if (r.boss.length) { // managers get their own glass office at the back
    left = x0 + BOSS + 1.1;
    r.boss.slice(0, 2).forEach((s, i) => {
      const v1 = DEPTH - i * 3.7, v0 = v1 - 3.7, xr = x0 + BOSS, mid = (v0 + v1) / 2 - 0.9;
      wall(p, x0, Z(v0), xr, Z(v0), hue);
      wall(p, xr, Z(v0), xr, Z(mid - 0.65), hue); wall(p, xr, Z(mid + 0.65), xr, Z(v1), hue);
      desk(p, side, x0 + 1.6, v0 + 2.05, { id: s.id, hue, boss: true });
    });
    const free = DEPTH - Math.min(2, r.boss.length) * 3.7;
    if (r.fn === 'infra' && free > 5) for (let i = 0; i < 3; i++) prop(p, 'rack', x0 + 0.9 + i * 1.05, Z(free - 1.1), { hw: 0.45, hd: 0.5, a: side < 0 ? 0 : Math.PI });
    else if (free > 5) { prop(p, 'sofa', x0 + 1.7, Z(free - 0.75), { hw: 1, hd: 0.45, a: side < 0 ? 0 : Math.PI }); prop(p, 'plant', x0 + 3.2, Z(free - 0.6), { hw: 0.25, hd: 0.25 }); }
  }
  const right = x1 - 0.7 - (r.kit ? 6 : 0), seats = [...r.boss.slice(2), ...r.staff].map((s) => ({ id: s.id, hue })).concat(Array.from({ length: r.vac }, () => ({})));
  const cols = Math.max(1, Math.ceil(seats.length / ROWS)), step = Math.min(3.2, (right - left) / cols);
  seats.forEach((s, i) => desk(p, side, left + step * (Math.floor(i / ROWS) + 0.5), 2.35 + (i % ROWS) * PITCH, s));
  const end = left + cols * step;
  if (right - end > 1.6) { prop(p, 'board', Math.min(right - 0.8, end + 1.4), Z(DEPTH - 0.45), { hw: 0.9, hd: 0.2, a: side < 0 ? 0 : Math.PI }); prop(p, 'plant', x1 - 0.55, Z(DEPTH - 0.55), { hw: 0.25, hd: 0.25 }); }
  if (r.kit) prop(p, 'kit', x1 - 3.2, Z(DEPTH / 2 + 0.4), { hw: 2.4, hd: 3.2, kit: r.kit, a: side < 0 ? 0 : Math.PI });
}

function lounge(name = 'Break area') {
  return { id: 'lounge', name, hue: 186, open: true, w: 12, boss: [], staff: [], vac: 0, build(p, { x0, x1, Z, side }) {
    const m = (x0 + x1) / 2, a = side < 0 ? 0 : Math.PI;
    prop(p, 'sofa', m - 3.4, Z(DEPTH - 1.2), { hw: 1, hd: 0.45, a }); prop(p, 'sofa', m - 0.6, Z(DEPTH - 1.2), { hw: 1, hd: 0.45, a });
    prop(p, 'table', m - 2, Z(DEPTH - 3.2), { hw: 0.6, hd: 0.6 }); prop(p, 'pingpong', m + 3.6, Z(5), { hw: 0.8, hd: 1.4 });
    prop(p, 'plant', x0 + 0.7, Z(DEPTH - 0.7), { hw: 0.25, hd: 0.25 }); prop(p, 'plant', x1 - 0.7, Z(DEPTH - 0.7), { hw: 0.25, hd: 0.25 });
    coffee(p, m - 3.4, Z(1.2), side < 0 ? Math.PI : 0);
  } };
}
function coffee(p, x, z, a = 0) { prop(p, 'coffee', x, z, { hw: 1.1, hd: 0.4, a }); p.spots.push({ kind: 'coffee', label: 'Have a coffee', x, z, h: 1.2 }); }

function presidentFloor(g, p, meeting) {
  const suite = { id: 'suite', name: 'President’s suite', hue: 42, w: 11, build(p, { x0, x1, Z, side, hue }) {
    const x = x0 + 4, z = Z(6.6);
    prop(p, 'grand', x, z, { hw: 1.35, hd: 0.55, a: 0 });
    p.solid.push([x - 0.35, z + side * 0.65, x + 0.35, z + side * 1.35]);
    p.spots.push({ kind: 'desk', label: 'Sit at your desk', x, z, h: 1.1 });
    prop(p, 'sofa', x0 + 1.5, Z(2.4), { hw: 1, hd: 0.45, a: Math.PI }); prop(p, 'plant', x0 + 0.6, Z(DEPTH - 0.6), { hw: 0.25, hd: 0.25 }); prop(p, 'plant', x1 - 0.6, Z(DEPTH - 0.6), { hw: 0.25, hd: 0.25 });
    prop(p, 'shelf', x0 + 2.4, Z(DEPTH - 0.4), { hw: 1.4, hd: 0.25 });
    desk(p, side, x1 - 2, 3.2, { id: 'aide', hue: 330 });
    p.home = { x: x + 2.2, z: z + side * 0.9, a: Math.PI };
  } };
  const board = { id: 'board', name: 'Boardroom', hue: 205, w: 12, build(p, { x0, x1, Z, side }) {
    const x = (x0 + x1) / 2, z = Z(5.6);
    prop(p, 'longtable', x, z, { hw: 3.1, hd: 1 });
    p.spots.push({ kind: 'meet', label: meeting ? 'Return to the meeting' : 'Call a meeting', x, z, h: 1, reach: 3 });
    const ids = meeting ? meeting.ids : [];
    p.chair = { x: x + 4.05, z, a: -Math.PI / 2 }; // yours, at the head of the table
    p.props.push({ kind: 'chair', ...p.chair });
    for (let i = 0; i < 14; i++) { // seven chairs on each long side, filled from your end
      const cx = x + 3 - (i >> 1), cz = z + (i % 2 ? 1.45 : -1.45), a = i % 2 ? Math.PI : 0;
      p.props.push({ kind: 'chair', x: cx, z: cz, a });
      const s = ids[i] && E.byId(g, ids[i]);
      if (s) { p.solid.push([cx - 0.28, cz - 0.28, cx + 0.28, cz + 0.28]); p.people.push({ id: s.id, x: cx, z: cz, a, hue: s.id === 'aide' ? 330 : E.dept(g, s.dept)?.hue, boss: true, guest: true }); }
    }
    prop(p, 'screen', x, Z(DEPTH - 0.25), { hw: 1.6, hd: 0.12, a: side < 0 ? 0 : Math.PI });
  } };
  const chiefs = E.inDept(g, 'exec').map((s) => ({ id: 'exec', name: E.role(g, s.role).name.replace(/.*\((.*)\)/, '$1'), hue: 42, w: 4.6, solo: true, build(p, { x0, x1, Z, side, hue }) {
    const x = (x0 + x1) / 2;
    desk(p, side, x, 6.2, { id: s.id, hue, boss: true });
    prop(p, 'shelf', x, Z(DEPTH - 0.4), { hw: 1.4, hd: 0.25, a: side < 0 ? 0 : Math.PI }); prop(p, 'plant', x1 - 0.55, Z(1), { hw: 0.25, hd: 0.25 });
  } }));
  return [[suite, board], chiefs.length ? chiefs : [lounge('Executive lounge')]];
}
function lobby() {
  const cafe = { id: 'cafe', name: 'Café', hue: 28, open: true, w: 14, build(p, { x0, x1, Z }) {
    coffee(p, x0 + 3, Z(DEPTH - 0.9)); prop(p, 'counter', x0 + 6.2, Z(DEPTH - 0.9), { hw: 1.6, hd: 0.4 });
    for (let i = 0; i < 6; i++) prop(p, 'cafe', x0 + 2.4 + (i % 3) * 4, Z(2.6 + Math.floor(i / 3) * 3.2), { hw: 0.45, hd: 0.45 });
    prop(p, 'plant', x1 - 0.7, Z(DEPTH - 0.7), { hw: 0.25, hd: 0.25 });
  } };
  const hall = { id: 'lobby', name: 'Lobby', hue: 186, open: true, w: 12, build(p, { x0, x1, Z, side }) {
    const m = (x0 + x1) / 2;
    prop(p, 'reception', m, Z(6.8), { hw: 2, hd: 0.45 });
    prop(p, 'sofa', x0 + 1.8, Z(3), { hw: 1, hd: 0.45, a: Math.PI }); prop(p, 'sofa', x1 - 1.8, Z(3), { hw: 1, hd: 0.45, a: Math.PI });
    prop(p, 'plant', x0 + 0.7, Z(DEPTH - 0.7), { hw: 0.25, hd: 0.25 }); prop(p, 'plant', x1 - 0.7, Z(DEPTH - 0.7), { hw: 0.25, hd: 0.25 });
  } };
  return [[hall, cafe], []];
}

export function floorPlan(g, id, meeting = null) {
  if (id === 'Outside|0') return plaza(g);
  const place = placeOf(g, id) || placeOf(g, 'HQ Tower|10'), p = base(place);
  let back = [], front = [];
  if (place.site === 'HQ Tower' && place.floor === 10) [back, front] = presidentFloor(g, p, meeting);
  else if (place.site === 'HQ Tower' && place.floor === 0) [back, front] = lobby();
  else {
    const list = g.depts.filter((d) => d.site === place.site && d.floor === place.floor).map((d) => {
      const all = E.inDept(g, d.id).filter((s) => !(meeting && place.floor !== 10 && meeting.ids.includes(s.id)));
      const boss = all.filter((s) => E.role(g, s.role).kind !== 'i');
      return { id: d.id, name: d.n, hue: d.hue, fn: d.fn, boss, staff: all.filter((s) => !boss.includes(s)), vac: Math.min(9, g.vac.filter((v) => v.dept === d.id).length), kit: d.id === 'ops' ? g.industry : null };
    }).sort((a, b) => roomSize(b) - roomSize(a));
    for (const r of list) { const len = (s) => s.reduce((t, x) => t + roomSize(x), 0); (len(back) <= len(front) ? back : front).push(r); }
    if (!front.length) front.push(lounge());
  }
  const len = (s) => s.reduce((t, r) => t + roomSize(r), 0);
  p.w = Math.max(18, len(back), len(front)) + 3;
  for (const [side, list] of [[-1, back], [1, front]]) {
    if (!list.length) continue;
    const extra = (p.w - 3 - len(list)) / list.length;
    let x = 0;
    list.forEach((r, i) => { const w = roomSize(r) + extra; fillRoom(g, p, r, side, x, x + w); if (i || !r.open) wall(p, x, side * HALL, x, side * (HALL + DEPTH), r.hue); x += w; });
    if (!list.at(-1).open) wall(p, x, side * HALL, x, side * (HALL + DEPTH), list.at(-1).hue);
  }
  p.z0 = -HALL - DEPTH; p.z1 = front.length ? HALL + DEPTH : HALL + 1.4;
  prop(p, 'plant', p.w - 0.7, -HALL + 0.6, { hw: 0.25, hd: 0.25 });
  if (!(place.site === 'HQ Tower' && place.floor === 0)) prop(p, 'cooler', p.w - 0.6, HALL - 0.7, { hw: 0.25, hd: 0.25 });
  const top = place.site === 'HQ Tower' || places(g).filter((x) => x.site === place.site).length > 1;
  p.spots.push({ kind: 'lift', label: top ? 'Take the lift' : 'Go somewhere else', x: 0, z: 0, h: 1.4, reach: 2 });
  if (place.floor === 0 || (place.site !== 'HQ Tower' && place.floor === 1)) {
    const dx = place.floor === 0 ? p.w / 2 : p.w - 0.05, dz = place.floor === 0 ? p.z1 : 0;
    p.exit = { x: dx, z: dz, side: place.floor === 0 ? 'z' : 'x' };
    p.spots.push({ kind: 'out', label: 'Go outside', x: dx, z: dz, h: 1.4, reach: 2 });
  }
  if (p.home) p.spawn = { ...p.home, first: true };
  return finish(p);
}

// The street level between the buildings.
function plaza(g) {
  const p = base({ id: 'Outside|0', site: 'Outside', floor: 0, name: 'Plaza' });
  p.open = true;
  const sites = [...new Set(g.depts.map((d) => d.site))], w = 26;
  p.w = 20 + sites.length * (w + 8); p.z0 = -34; p.z1 = 20; p.blocks = [];
  sites.forEach((site, i) => {
    const all = places(g).filter((x) => x.site === site), low = Math.min(...all.map((x) => x.floor)), bw = site === 'HQ Tower' ? 22 : w, x = 14 + i * (w + 8) + bw / 2, n = site === 'HQ Tower' ? 11 : all.length;
    p.blocks.push({ site, name: site === 'HQ Tower' ? g.company : site, x, z: -14, w: bw, d: 14, floors: n, hue: site === 'HQ Tower' ? 200 : g.depts.find((d) => d.site === site).hue });
    p.solid.push([x - bw / 2, -21, x + bw / 2, -7]);
    p.spots.push({ kind: 'enter', to: `${site}|${low}`, label: `Enter ${site === 'HQ Tower' ? 'the tower' : site}`, x, z: -7, h: 1.4, reach: 2 });
    prop(p, 'tree', x - bw / 2 - 2.6, -5, { hw: 0.3, hd: 0.3 }); prop(p, 'tree', x + bw / 2 + 2, 11, { hw: 0.3, hd: 0.3 });
    prop(p, 'bench', x - 5, 1, { hw: 0.9, hd: 0.3, a: Math.PI });
  });
  prop(p, 'fountain', p.blocks[0].x + p.blocks[0].w / 2 + 7, 6, { hw: 2.4, hd: 2.4 });
  for (let x = 6; x < p.w; x += 9) prop(p, 'tree', x, 17, { hw: 0.3, hd: 0.3 });
  p.spawn = { x: p.blocks[0].x, z: -4, a: 0 };
  return finish(p);
}

// ---------- walking ----------
const CELL = 0.3;
function finish(p) {
  const nx = Math.ceil(p.w / CELL), nz = Math.ceil((p.z1 - p.z0) / CELL), blocked = new Uint8Array(nx * nz), pad = BODY + 0.02;
  const mark = ([a, b, c, d]) => {
    const i0 = Math.max(0, Math.ceil((a - pad) / CELL - 0.5)), i1 = Math.min(nx - 1, Math.floor((c + pad) / CELL - 0.5)), j0 = Math.max(0, Math.ceil((b - pad - p.z0) / CELL - 0.5)), j1 = Math.min(nz - 1, Math.floor((d + pad - p.z0) / CELL - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[j * nx + i] = 1;
  };
  p.solid.forEach(mark);
  for (let i = 0; i < nx; i++) for (const j of [0, nz - 1]) blocked[j * nx + i] = 1;
  for (let j = 0; j < nz; j++) for (const i of [0, nx - 1]) blocked[j * nx + i] = 1;
  p.nav = { nx, nz, blocked, z0: p.z0 };
  // Only cells connected to the entrance count as reachable.
  const reach = new Uint8Array(nx * nz), s = p.blocks ? { x: p.spawn.x, z: p.spawn.z } : { x: 1.6, z: 0 }, q = [nearest(p, s.x, s.z, blocked)];
  reach[q[0]] = 1;
  while (q.length) { const c = q.pop(), i = c % nx; for (const n of [i > 0 ? c - 1 : -1, i < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (n >= 0 && n < reach.length && !reach[n] && !blocked[n]) { reach[n] = 1; q.push(n); } }
  for (let i = 0; i < reach.length; i++) blocked[i] = reach[i] ? 0 : 1;
  return p;
}
const cellOf = (p, x, z) => { const { nx, nz, z0 } = p.nav; return Math.max(0, Math.min(nz - 1, Math.floor((z - z0) / CELL))) * nx + Math.max(0, Math.min(nx - 1, Math.floor(x / CELL))); };
const centre = (p, c) => ({ x: ((c % p.nav.nx) + 0.5) * CELL, z: (Math.floor(c / p.nav.nx) + 0.5) * CELL + p.nav.z0 });
function nearest(p, x, z, blocked = p.nav.blocked) {
  const start = cellOf(p, x, z); if (!blocked[start]) return start;
  const { nx, nz } = p.nav, ci = start % nx, cj = Math.floor(start / nx); let best = -1, bd = Infinity;
  for (let r = 1; r < 60; r++) {
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (i < 0 || j < 0 || i >= nx || j >= nz || (Math.abs(i - ci) !== r && Math.abs(j - cj) !== r) || blocked[j * nx + i]) continue;
      const c = centre(p, j * nx + i), d = (c.x - x) ** 2 + (c.z - z) ** 2; if (d < bd) { bd = d; best = j * nx + i; }
    }
    if (best >= 0 && bd <= (r * CELL) ** 2) break;
  }
  return best < 0 ? start : best;
}
export const isFree = (p, x, z) => !p.nav.blocked[cellOf(p, x, z)] && x > 0 && x < p.w && z > p.z0 && z < p.z1;
export const freeSpot = (p, x, z) => (isFree(p, x, z) ? { x, z } : centre(p, nearest(p, x, z)));

export function clear(p, a, b) { // can you walk straight from a to b?
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / (CELL / 2));
  for (let i = 0; i <= n; i++) if (!isFree(p, a.x + ((b.x - a.x) * i) / (n || 1), a.z + ((b.z - a.z) * i) / (n || 1))) return false;
  return true;
}
export function path(p, from, to) { // A* on the grid, then cut the corners
  const { nx, nz, blocked } = p.nav, s = nearest(p, from.x, from.z), t = nearest(p, to.x, to.z), ti = t % nx, tj = Math.floor(t / nx);
  const cost = new Float32Array(nx * nz).fill(Infinity), prev = new Int32Array(nx * nz).fill(-1), done = new Uint8Array(nx * nz), heap = [];
  const h = (c) => { const dx = Math.abs((c % nx) - ti), dy = Math.abs(Math.floor(c / nx) - tj); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  const push = (c, f) => { let i = heap.push([f, c]) - 1; while (i) { const u = (i - 1) >> 1; if (heap[u][0] <= heap[i][0]) break; [heap[u], heap[i]] = [heap[i], heap[u]]; i = u; } };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let m = i; const l = 2 * i + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
  cost[s] = 0; push(s, h(s));
  while (heap.length) {
    const c = pop(); if (c === t) break; if (done[c]) continue; done[c] = 1;
    const i = c % nx, j = Math.floor(c / nx);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if ((!di && !dj) || i + di < 0 || i + di >= nx || j + dj < 0 || j + dj >= nz) continue;
      const n = c + dj * nx + di; if (blocked[n] || (di && dj && (blocked[c + di] || blocked[c + dj * nx]))) continue;
      const k = cost[c] + (di && dj ? 1.414 : 1); if (k < cost[n]) { cost[n] = k; prev[n] = c; push(n, k + h(n)); }
    }
  }
  if (t !== s && prev[t] < 0) return null;
  const cells = []; for (let c = t; c >= 0; c = prev[c]) cells.unshift(centre(p, c));
  const out = []; let at = isFree(p, from.x, from.z) ? { x: from.x, z: from.z } : cells[0], i = 0;
  while (i < cells.length - 1) { let j = Math.min(cells.length - 1, i + 60); while (j > i + 1 && !clear(p, at, cells[j])) j--; at = cells[j]; i = j; out.push(at); }
  return out.length ? out : [cells.at(-1)];
}
// Pushes a walking person out of walls and furniture, so they slide along them.
export function collide(p, x, z) {
  for (let k = 0; k < 2; k++) for (const [a, b, c, d] of p.solid) {
    const nx = Math.max(a, Math.min(c, x)), nz = Math.max(b, Math.min(d, z)), dx = x - nx, dz = z - nz, q = dx * dx + dz * dz;
    if (q >= BODY * BODY) continue;
    if (q > 1e-8) { const l = Math.sqrt(q); x = nx + (dx / l) * BODY; z = nz + (dz / l) * BODY; continue; }
    const e = [x - a, c - x, z - b, d - z], m = e.indexOf(Math.min(...e)); // started inside: leave by the closest side
    if (m === 0) x = a - BODY; else if (m === 1) x = c + BODY; else if (m === 2) z = b - BODY; else z = d + BODY;
  }
  return { x: Math.max(BODY, Math.min(p.w - BODY, x)), z: Math.max(p.z0 + BODY, Math.min(p.z1 - BODY, z)) };
}
