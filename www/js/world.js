// The walkable 3D office: scene, camera, controls, people moving around.
// It reads the game state and reports what the player does through `on`.
import * as T from '../vendor/three.js';
import * as P from './plan.js';
import * as E from './engine.js';
import { Mold, PROPS, sitting, walkingParts, sign, hsl, color } from './models.js';

const WALK = 2.7, RUN = 5.2, TOP = 3, SKY = '#a9dcee';
const YOU = { look: [1, 4, 0], hue: 42, you: true };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; parent?.append(e); return e; };
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createWorld(on) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement; canvas.className = 'view'; canvas.tabIndex = 0; canvas.setAttribute('aria-label', 'Your office in 3D. Walk with the arrow keys or W A S D, press E to use what is next to you.'); canvas.setAttribute('role', 'application');
  const scene = new T.Scene(); scene.background = color(SKY); scene.fog = new T.Fog(color(SKY), 45, 150);
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 260);
  scene.add(new T.HemisphereLight('#ffffff', '#c9b79d', 2.1));
  const sun = new T.DirectionalLight('#fff1d6', 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  const solidMat = new T.MeshLambertMaterial({ vertexColors: true }), basicMat = new T.MeshBasicMaterial({ vertexColors: true }), glassMat = new T.MeshBasicMaterial({ color: '#dff4fa', transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false });

  // ---------- overlay ----------
  const hud = el('div', 'hud');
  const labels = el('div', 'labels', hud), prompt = el('button', 'prompt', hud), hint = el('p', 'hint', hud), stick = el('div', 'stick', hud), knob = el('i', '', stick), fade = el('div', 'fade', hud);
  prompt.type = 'button'; prompt.hidden = true; stick.setAttribute('aria-hidden', 'true'); labels.setAttribute('aria-hidden', 'true');
  hint.textContent = matchMedia('(pointer:coarse)').matches ? 'Use the stick to walk and drag to look around. Tap a person to go to them.' : 'Walk with W A S D or the arrow keys, Shift to run. Drag to look around. Click anywhere or on a person to go there.';

  let g = null, meeting = null, plan = null, root = null, key = '', host = null, raf = 0, last = 0, flags = {}, near = null, way = null, target = null, frames = 0, slow = 0, travelling = false, boost = 0, seen = '', table = false;
  const me = { x: 0, z: 0, a: 0, speed: 0, rig: null }, cam = { yaw: Math.PI / 2, pitch: 0.36, dist: 6.8, x: 0, z: 0 };
  const signs = [], seated = new Map(), walkers = [], keys = new Set(), joy = { x: 0, y: 0 }, tags = new Map(), bubbles = new Map(), greeted = new Map();

  // ---------- characters ----------
  function makeRig(who) {
    const p = walkingParts(who), group = new T.Group(), add = (geo, x, y) => { const m = new T.Mesh(geo, solidMat); m.position.set(x, y, 0); group.add(m); return m; };
    const rig = { group, body: add(p.body, 0, 0), legs: [add(p.leg, -0.1, 0.82), add(p.leg, 0.1, 0.82)], arms: [add(p.arm, -0.25, 1.36), add(p.arm, 0.25, 1.36)], phase: Math.random() * 6 };
    const shade = new T.Mesh(blob, shadeMat); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.025; group.add(shade);
    return rig;
  }
  const blob = new T.CircleGeometry(0.34, 20), shadeMat = new T.MeshBasicMaterial({ color: '#1c2a33', transparent: true, opacity: 0.22, depthWrite: false });
  function pose(rig, x, z, a, speed, dt) {
    rig.group.position.set(x, 0, z); rig.group.rotation.y = a; rig.phase += speed * dt * 3.1;
    const k = Math.min(1, speed / 1.2), sw = Math.sin(rig.phase) * 0.62 * k * (speed > 3.4 ? 1.35 : 1);
    rig.legs[0].rotation.x = sw; rig.legs[1].rotation.x = -sw; rig.arms[0].rotation.x = -sw * 0.8; rig.arms[1].rotation.x = sw * 0.8; rig.arms[0].rotation.z = -0.08; rig.arms[1].rotation.z = 0.08;
    rig.body.position.y = Math.abs(Math.cos(rig.phase)) * 0.035 * k;
  }
  me.rig = makeRig(YOU);
  const ring = new T.Mesh(new T.RingGeometry(0.4, 0.47, 32), new T.MeshBasicMaterial({ color: '#ffb81c' })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; me.rig.group.add(ring);
  const goal = new T.Mesh(new T.RingGeometry(0.16, 0.26, 24), new T.MeshBasicMaterial({ color: '#ffb81c', transparent: true, opacity: 0.9 })); goal.rotation.x = -Math.PI / 2; goal.position.y = 0.04; goal.visible = false;
  const myChair = new T.Mesh(sitting({ ...YOU, boss: true }), solidMat); myChair.visible = false;
  scene.add(me.rig.group, goal, myChair);
  if (matchMedia('(pointer:coarse)').matches) hud.classList.add('touch');

  // ---------- building the place ----------
  function dispose(o) { o.traverse((m) => { if (!m.isMesh || m.geometry === blob) return; m.geometry.dispose(); if (m.material.map) { m.material.map.dispose(); m.material.dispose(); } }); }
  const wallQuad = (m, c, x0, z0, x1, z1, y0, y1, inward) => m.put('quad', c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), y1 - y0, 1, 0, inward, 0);
  function outerWall(m, glass, x0, z0, x1, z1, inward) { // seen from inside only, so the camera can stand outside
    wallQuad(m, '#f4f1ea', x0, z0, x1, z1, 0, 0.75, inward); wallQuad(m, '#f4f1ea', x0, z0, x1, z1, 2.55, TOP, inward);
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3));
    for (let i = 0; i <= n; i++) { const t = i / n, w = 0.09 / L; wallQuad(m, '#dfe5e4', x0 + (x1 - x0) * Math.max(0, t - w), z0 + (z1 - z0) * Math.max(0, t - w), x0 + (x1 - x0) * Math.min(1, t + w), z0 + (z1 - z0) * Math.min(1, t + w), 0.75, 2.55, inward); }
    wallQuad(glass, '#ffffff', x0, z0, x1, z1, 0.75, 2.55, inward);
  }
  function city(m, height) { // pale blocks around the building
    const cx = plan.w / 2;
    for (let i = 0; i < 90; i++) {
      const a = i * 2.399, r = 48 + ((i * 37) % 80), h = 8 + ((i * 53) % 34), w = 8 + ((i * 17) % 9);
      m.box(['#8cc6dc', '#9fd2e3', '#7db9d2', '#b4dde8'][i % 4], cx + Math.sin(a) * (r + plan.w / 2), h / 2 - height, Math.cos(a) * r, w, h, w);
    }
  }
  function build() {
    if (root) { scene.remove(root); dispose(root); }
    signs.length = 0; seated.clear(); for (const w of walkers) { scene.remove(w.rig.group); dispose(w.rig.group); } walkers.length = 0;
    root = new T.Group();
    const m = new Mold(), ground = new Mold(), glass = new Mold(), far = new Mold(), p = plan, high = p.place.floor * 3.6;
    const slab = (c, x0, z0, x1, z1, y = 0) => ground.put('quad', c, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, z1 - z0, 1, -Math.PI / 2);
    city(far.at(0, 0), high);
    far.put('quad', '#8fbf8a', p.w / 2, -high - 0.12, 0, 420, 420, 1, -Math.PI / 2);
    if (p.blocks) outside(m, slab); else {
      slab('#efe6d6', 0, p.z0, p.w, p.z1);
      for (let x = 0; x < p.w; x += 1.2) slab(Math.round(x / 1.2) % 2 ? '#e6d8c0' : '#eadfca', x, -P.HALL, Math.min(p.w, x + 1.2), P.HALL, 0.004);
      for (const r of p.rooms) {
        slab(hsl(r.hue, 40, 78), r.x0, r.z0, r.x1, r.z1, 0.008); slab(hsl(r.hue, 38, 84), r.x0 + 0.35, r.z0 + 0.35, r.x1 - 0.35, r.z1 - 0.35, 0.012);
        const s = sign(r.name, `hsl(${Math.round(r.hue || 0)}, 48%, 26%)`, Math.min(r.x1 - r.x0 - 0.5, Math.max(1.5, r.name.length * 0.21 + 0.5)));
        s.position.set(r.open ? (r.x0 + r.x1) / 2 : r.door, 2.6, r.side * (P.HALL - 0.08)); s.rotation.y = r.side < 0 ? 0 : Math.PI; root.add(s); signs.push(s);
        const back = s.clone(); back.position.z = r.side * (P.HALL + 0.08); back.rotation.y = r.side < 0 ? Math.PI : 0; root.add(back); signs.push(back);
        if (!r.open) for (const x of [r.door - 0.95, r.door + 0.95]) m.at(0, 0).box(hsl(r.hue, 30, 42), x, 1.35, r.side * P.HALL, 0.1, 2.7, 0.14);
      }
      for (const w of p.glass) { // coloured base, glass, thin rail
        const L = Math.hypot(w.x1 - w.x0, w.z1 - w.z0), a = Math.abs(w.z1 - w.z0) > Math.abs(w.x1 - w.x0) ? Math.PI / 2 : 0, x = (w.x0 + w.x1) / 2, z = (w.z0 + w.z1) / 2; if (L < 0.05) continue;
        m.at(x, z, a).box(hsl(w.hue, 34, 62), 0, 0.22, 0, L, 0.44, 0.1);
        glass.at(x, z, a).put('quad', '#ffffff', 0, 1.38, 0, L, 1.9, 1).box('#ffffff', 0, 2.36, 0, L, 0.05, 0.06);
      }
      const shell = new Mold(), t = P.HALL; shell.at(0, 0); glass.at(0, 0); m.at(0, 0);
      outerWall(shell, glass, 0, p.z0, p.w, p.z0, 0);
      if (p.exit?.side === 'z') { outerWall(shell, glass, 0, p.z1, p.exit.x - 1.5, p.z1, Math.PI); outerWall(shell, glass, p.exit.x + 1.5, p.z1, p.w, p.z1, Math.PI); doors(shell, glass, p.exit.x, p.z1, Math.PI); } else outerWall(shell, glass, 0, p.z1, p.w, p.z1, Math.PI);
      outerWall(shell, glass, 0, p.z0, 0, -t, Math.PI / 2); if (p.z1 > t + 0.1) outerWall(shell, glass, 0, t, 0, p.z1, Math.PI / 2);
      if (p.exit?.side === 'x') { outerWall(shell, glass, p.w, p.z0, p.w, -1.5, -Math.PI / 2); outerWall(shell, glass, p.w, 1.5, p.w, p.z1, -Math.PI / 2); doors(shell, glass, p.w, 0, -Math.PI / 2); } else outerWall(shell, glass, p.w, p.z0, p.w, p.z1, -Math.PI / 2);
      wallQuad(shell, '#0f3443', 0, -t, 0, t, 0, TOP, Math.PI / 2); // lift wall
      shell.at(0.02, 0, Math.PI / 2).put('quad', '#c3cfd3', -0.52, 1.15, 0, 1, 2.3, 1).put('quad', '#d3dde0', 0.52, 1.15, 0, 1, 2.3, 1).put('quad', '#ffb81c', 1.35, 1.2, 0.01, 0.14, 0.3, 1);
      const num = sign(p.place.site === 'HQ Tower' ? (p.place.floor === 0 ? 'G' : String(p.place.floor)) : String(p.place.floor), '#0f3443', 0.9, 0.5, '#ffb81c'); num.position.set(0.03, 2.62, 0); num.rotation.y = Math.PI / 2; root.add(num);
      root.add(new T.Mesh(shell.geometry(), solidMat));
      const label = (text, x, z, a) => { const s = sign(text, '#14754f', 1.5, 0.32); s.position.set(x, 2.75, z); s.rotation.y = a; root.add(s); };
      if (p.exit) p.exit.side === 'z' ? label('Exit', p.exit.x, p.z1 - 0.06, Math.PI) : label('Exit', p.w - 0.06, 0, -Math.PI / 2);
      if (p.place.site === 'HQ Tower' && p.place.floor === 0) { const s = sign(g.company, '#0f3443', Math.min(8, 1.6 + g.company.length * 0.4), 0.8, '#ffb81c'); s.position.set(p.rooms[0].x0 + (p.rooms[0].x1 - p.rooms[0].x0) / 2, 2, p.z0 + 0.06); root.add(s); }
    }
    for (const q of p.props) PROPS[q.kind](m.at(q.x, q.z, q.a), q);
    for (const s of p.people) {
      const who = E.byId(g, s.id), mesh = new T.Mesh(sitting({ look: who?.look, hue: s.hue, boss: s.boss }), solidMat);
      mesh.position.set(s.x, 0, s.z); mesh.rotation.y = s.a; mesh.castShadow = true; root.add(mesh);
      seated.set(s.id, { ...s, mesh, home: { x: s.x, z: s.z, a: s.a }, phase: Math.random() * 6, walker: null });
    }
    const body = new T.Mesh(m.geometry(), solidMat); body.castShadow = true; body.receiveShadow = true;
    const floor = new T.Mesh(ground.geometry(), solidMat); floor.receiveShadow = true;
    const pane = new T.Mesh(glass.geometry(), glassMat); pane.renderOrder = 2;
    root.add(body, floor, pane, new T.Mesh(far.geometry(), basicMat)); scene.add(root);
    const cx = p.w / 2, cz = (p.z0 + p.z1) / 2, R = Math.max(p.w, p.z1 - p.z0) / 2 + 3, c = sun.shadow.camera;
    sun.position.set(cx - 14, 30, cz + 16); sun.target.position.set(cx, 0, cz); c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = 90; c.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
    for (const id of [...bubbles.keys()]) dropBubble(id);
    visitors();
  }
  function doors(shell, glass, x, z, a) { shell.at(x, z, a); shell.put('quad', '#f4f1ea', 0, (2.55 + TOP) / 2, 0, 3, TOP - 2.55, 1); for (const k of [-1.45, 0, 1.45]) shell.put('quad', '#3b5563', k, 1.27, 0.01, 0.1, 2.55, 1); shell.at(0, 0); glass.at(x, z, a).put('quad', '#ffffff', 0, 1.27, 0, 3, 2.55, 1); glass.at(0, 0); }
  function outside(m, slab) {
    const p = plan; slab('#cfd6d3', 0, p.z0, p.w, p.z1); slab('#e6e2d6', 0, -7, p.w, 12, 0.006); for (let x = 0; x < p.w; x += 3) slab('#dad5c6', x, -7, x + 0.08, 12, 0.012); slab('#7fb87d', 0, 14, p.w, p.z1, 0.014);
    for (const b of p.blocks) {
      const H = b.floors * 3.6, dark = b.site === 'HQ Tower' ? '#0f3443' : hsl(b.hue, 30, 36); m.at(b.x, b.z);
      m.box(dark, 0, H / 2, 0, b.w, H, b.d); m.box('#e9ecea', 0, H + 0.2, 0, b.w + 0.6, 0.4, b.d + 0.6); if (b.site === 'HQ Tower') { m.box('#e9ecea', 0, H + 1.4, 0, b.w * 0.5, 2.4, b.d * 0.5); m.cyl('#e9ecea', 0, H + 6, 0, 0.12, 8); m.box('#ffb81c', 1.3, H + 9, 0, 2.4, 1.4, 0.06); }
      for (let f = 0; f < b.floors; f++) { const y = f * 3.6 + 1.9, n = Math.floor(b.w / 2.4); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.4; if (f || Math.abs(x) > 2.4) m.box((i * 5 + f * 3) % 7 ? '#a9dcec' : '#ffd98a', x, y, b.d / 2 + 0.02, 1.7, 2, 0.06); } for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.box((i + f) % 4 ? '#a9dcec' : '#ffd98a', s * (b.w / 2 + 0.02), y, (i - 2) * 2.6, 0.06, 2, 1.7); }
      m.box('#cfe9f0', 0, 1.35, b.d / 2 + 0.05, 3, 2.7, 0.08); for (const x of [-1.5, 0, 1.5]) m.box('#3b5563', x, 1.35, b.d / 2 + 0.1, 0.1, 2.7, 0.08); m.box('#ffb81c', 0, 2.95, b.d / 2 + 0.7, 4.4, 0.18, 1.5);
      const s = sign(b.name, b.site === 'HQ Tower' ? '#0f3443' : `hsl(${Math.round(b.hue)}, 40%, 28%)`, Math.min(b.w - 2, 3 + b.name.length * 0.42), 1); s.position.set(b.x, 4, b.z + b.d / 2 + 0.14); root.add(s);
    }
  }

  // ---------- people who walk ----------
  function visitors() {
    const n = plan.blocks ? 7 : plan.place.site === 'HQ Tower' && plan.place.floor === 0 ? 4 : 0;
    for (let i = 0; i < n; i++) { const at = P.freeSpot(plan, 2 + Math.random() * (plan.w - 4), plan.z0 + 4 + Math.random() * (plan.z1 - plan.z0 - 6)), rig = makeRig({ look: [i % 6, (i * 5) % 6, (i * 3) % 7], hue: i * 67 }); scene.add(rig.group); walkers.push({ rig, ...at, a: i, way: [], wait: Math.random() * 3, visitor: true, speed: 0 }); }
  }
  function sendOut() { // somebody stands up for a coffee or a chat
    if (calm || plan.blocks || walkers.filter((w) => !w.visitor).length >= Math.min(5, seated.size / 5)) return;
    const list = [...seated.values()].filter((s) => !s.walker && !s.guest && s.id !== 'aide' && s.id !== near?.id && flags[s.id] !== 'quit'); if (!list.length) return;
    const s = list[Math.floor(Math.random() * list.length)], cup = plan.spots.find((q) => q.kind === 'coffee'), other = list[Math.floor(Math.random() * list.length)];
    const to = cup && Math.random() < 0.5 ? cup : other === s ? { x: 2 + Math.random() * (plan.w - 4), z: 0 } : other, from = P.freeSpot(plan, s.x, s.z), way2 = P.path(plan, from, to); if (!way2) return;
    const rig = makeRig({ look: E.byId(g, s.id)?.look, hue: s.hue, boss: s.boss }); scene.add(rig.group); s.mesh.visible = false; renderer.shadowMap.needsUpdate = true;
    s.walker = { rig, ...from, a: s.a, way: way2, wait: 0, seat: s, back: false, face: to, speed: 0 }; walkers.push(s.walker);
  }
  function moveWalker(w, dt) {
    const talking = w.seat && near?.id === w.seat.id && (on.busy() || Math.hypot(me.x - w.x, me.z - w.z) < 1.5);
    let speed = 0;
    if (talking) turn(w, Math.atan2(me.x - w.x, me.z - w.z), dt * 6);
    else if (w.wait > 0) { w.wait -= dt; if (w.face) turn(w, Math.atan2(w.face.x - w.x, w.face.z - w.z), dt * 5); }
    else if (w.way.length) {
      const t = w.way[0], dx = t.x - w.x, dz = t.z - w.z, d = Math.hypot(dx, dz), block = Math.hypot(me.x - w.x, me.z - w.z) < 0.75 && (me.x - w.x) * dx + (me.z - w.z) * dz > 0;
      if (d < 0.08) { w.way.shift(); if (!w.way.length) w.wait = w.back ? 0 : 3 + Math.random() * 4; } else { turn(w, Math.atan2(dx, dz), dt * 8); if (!block) { speed = 1.25; const st = Math.min(d, speed * dt); w.x += (dx / d) * st; w.z += (dz / d) * st; } }
    } else if (w.visitor) { w.way = P.path(plan, w, { x: 1.5 + Math.random() * (plan.w - 3), z: plan.blocks ? -5 + Math.random() * 20 : plan.z0 + 2 + Math.random() * (plan.z1 - plan.z0 - 3) }) || []; w.wait = 1 + Math.random() * 3; w.face = null; }
    else if (!w.back) { w.back = true; w.way = P.path(plan, w, w.seat.home) || []; w.face = null; }
    else { w.seat.mesh.visible = true; renderer.shadowMap.needsUpdate = true; w.seat.walker = null; scene.remove(w.rig.group); dispose(w.rig.group); walkers.splice(walkers.indexOf(w), 1); return; }
    pose(w.rig, w.x, w.z, w.a, speed, dt);
  }
  const turn = (o, a, k) => { o.a = angle(o.a + angle(a - o.a) * Math.min(1, k)); };
  const spotOf = (s) => (s.walker ? s.walker : s);

  // ---------- what is next to you ----------
  function findNear() {
    if (table) { near = null; prompt.hidden = true; return; }
    let best = null, bd = Infinity;
    const score = (x, z, reach) => { const d = Math.hypot(x - me.x, z - me.z); if (d > reach) return Infinity; return d + Math.abs(angle(Math.atan2(x - me.x, z - me.z) - me.a)) * 0.35; };
    for (const s of seated.values()) { const q = spotOf(s), k = score(q.x, q.z, 1.75); if (k < bd) { bd = k; best = { kind: 'person', id: s.id, s }; } }
    for (const s of plan.spots) { const k = score(s.x, s.z, s.reach || 1.7) + 0.35; if (k < bd) { bd = k; best = { ...s }; } }
    const id = best && (best.id || best.kind + (best.to || ''));
    if (id !== (near && (near.id || near.kind + (near.to || '')))) { near = best; if (best) { const who = best.s && E.byId(g, best.id); prompt.textContent = who ? `Talk to ${who.first}` : best.label; prompt.dataset.key = 'E'; } }
    prompt.hidden = !near || on.busy();
    if (best?.s && !on.busy()) { const t = performance.now(); if (t - (greeted.get(best.id) ?? -1e9) > 90000) { greeted.set(best.id, t); const who = E.byId(g, best.id); if (who) bubble(best.id, on.greet(who)); } }
  }
  function use(n = near) { if (!n || on.busy()) return; way = null; target = null; goal.visible = false; if (n.s) { const q = spotOf(n.s); me.a = Math.atan2(q.x - me.x, q.z - me.z); } on.use(n.kind, n.id || n.to); }
  prompt.addEventListener('click', (e) => { e.stopPropagation(); use(); canvas.focus({ preventScroll: true }); });

  function bubble(id, text) {
    if (table) for (const k of [...bubbles.keys()]) dropBubble(k); // one voice at a time
    dropBubble(id); const b = el('span', 'say', labels); b.textContent = text; bubbles.set(id, { b, end: performance.now() + 3600 });
  }
  const dropBubble = (id) => { bubbles.get(id)?.b.remove(); bubbles.delete(id); };

  // ---------- names and marks over heads ----------
  const vec = new T.Vector3();
  function place(node, x, y, z) {
    vec.set(x, y, z).project(camera); const vis = vec.z < 1 && Math.abs(vec.x) < 1.05 && Math.abs(vec.y) < 1.05;
    node.style.display = vis ? '' : 'none'; if (!vis) return;
    let left = ((vec.x + 1) / 2) * size.w, top = ((1 - vec.y) / 2) * size.h;
    if (node.className === 'say') { const w = node.offsetWidth / 2 + 6; left = w * 2 > size.w ? size.w / 2 : Math.max(w, Math.min(size.w - w, left)); top = Math.max(node.offsetHeight + 4, top); } // keep speech on the screen
    node.style.transform = `translate(-50%,-100%) translate(${left}px,${top}px)`;
  }
  function paintLabels(now) {
    const seen = new Set(), list = [], R = table ? 9 : 7.5;
    for (const s of seated.values()) { if (table && !s.guest) continue; const q = spotOf(s), d = Math.hypot(q.x - me.x, q.z - me.z); if (d < R || (flags[s.id] && d < 26)) list.push([d, s, q]); }
    list.sort((a, b) => a[0] - b[0]);
    for (const [d, s, q] of list.slice(0, 16)) {
      let t = tags.get(s.id); const who = E.byId(g, s.id); if (!who) continue;
      if (!t) { t = el('span', 'name', labels); tags.set(s.id, t); }
      const text = (d < R ? who.first : '') + '|' + (flags[s.id] || '') + '|' + (table ? '' : s.boss && d < R && who.id !== 'aide' ? E.role(g, who.role).name.replace(/.*\((.*)\)/, '$1') : who.id === 'aide' && d < 7.5 ? 'Secretary' : '');
      if (t.dataset.t !== text) { t.dataset.t = text; t.replaceChildren(); const [n, f, r] = text.split('|'); if (f) { const i = el('i', f, t); i.textContent = f === 'quit' ? 'Leaving?' : '!'; } if (n) { const b = el('b', '', t); b.textContent = n; } if (r) { const m = el('small', '', t); m.textContent = r; } }
      seen.add(s.id); place(t, q.x, s.walker ? 2.02 : 1.72, q.z);
      const b = bubbles.get(s.id); if (b) place(b.b, q.x, (s.walker ? 2.02 : 1.72) + (flags[s.id] ? 0.5 : 0.28) + d * 0.012, q.z);
    }
    for (const [id, t] of tags) if (!seen.has(id)) { t.remove(); tags.delete(id); }
    for (const [id, b] of bubbles) if (now > b.end || !seen.has(id)) dropBubble(id);
  }

  // ---------- controls ----------
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  const CODES = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
  const down = (e) => {
    if (!host || on.busy() || typing() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyE' || (e.code === 'Enter' && document.activeElement === canvas)) { if (!e.repeat) use(); e.preventDefault(); return; }
    const k = CODES[e.code]; if (!k || table) return; keys.add(k); if (k !== 'run') { way = null; target = null; e.preventDefault(); }
  };
  const release = () => { keys.clear(); joy.x = joy.y = 0; knob.style.transform = ''; };
  addEventListener('keydown', down); addEventListener('keyup', (e) => { const k = CODES[e.code]; if (k) keys.delete(k); }); addEventListener('blur', release);

  const fingers = new Map(); let pinch = 0, moved = 0, t0 = 0;
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') hud.classList.add('touch'); canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 1) { moved = 0; t0 = performance.now(); } else moved = 99; pinch = 0; });
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(pinch / d); pinch = d; return; }
    if (moved > 7) { cam.yaw = angle(cam.yaw - dx * 0.0065); cam.pitch = Math.max(0.06, Math.min(1.25, cam.pitch + dy * 0.005)); }
  });
  const lift = (e) => { if (!fingers.delete(e.pointerId)) return; if (e.type === 'pointerup' && moved <= 7 && performance.now() - t0 < 500) tap(e); };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  const zoom = (k) => { cam.dist = Math.max(2.6, Math.min(15, cam.dist * k)); };
  const ray = new T.Ray(), hit = new T.Vector3();
  function tap(e) {
    if (on.busy()) return; const r = canvas.getBoundingClientRect(); vec.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0.5).unproject(camera);
    ray.origin.copy(camera.position); ray.direction.copy(vec).sub(camera.position).normalize();
    let best = null, bd = 0.62; // the target closest to the line of sight wins
    const test = (x, y, z, o, k = 1) => { const d = ray.distanceToPoint(hit.set(x, y, z)) / k; if (d < bd) { bd = d; best = o; } };
    for (const s of seated.values()) { const q = spotOf(s); test(q.x, 1.2, q.z, { kind: 'person', id: s.id, s }); test(q.x, 0.8, q.z, { kind: 'person', id: s.id, s }); }
    for (const s of plan.spots) test(s.x, s.h, s.z, s, s.kind === 'meet' ? 2 : 1.15);
    if (table) return best?.s && on.use('person', best.id);
    if (best) return approach(best);
    if (ray.direction.y > -0.02) return; const t = -ray.origin.y / ray.direction.y, x = ray.origin.x + ray.direction.x * t, z = ray.origin.z + ray.direction.z * t;
    if (x < -1 || x > plan.w + 1 || z < plan.z0 - 1 || z > plan.z1 + 1) return;
    way = P.path(plan, me, { x, z }); target = null; mark();
  }
  function approach(o) { const q = o.s ? spotOf(o.s) : o; target = o; way = P.path(plan, me, q) || []; mark(); }
  const mark = () => { const e = way?.at(-1); goal.visible = !!e; if (e) goal.position.set(e.x, 0.04, e.z); hint.hidden = true; };

  let grab = null;
  stick.addEventListener('pointerdown', (e) => { grab = e.pointerId; stick.setPointerCapture(e.pointerId); steer(e); }); stick.addEventListener('pointermove', (e) => { if (e.pointerId === grab) steer(e); });
  for (const t of ['pointerup', 'pointercancel']) stick.addEventListener(t, () => { grab = null; joy.x = joy.y = 0; knob.style.transform = ''; });
  function steer(e) { const r = stick.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = -y; knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; way = null; target = null; }

  // ---------- one frame ----------
  const size = { w: 1, h: 1 };
  function fit() { if (!host) return; size.w = host.clientWidth || 1; size.h = host.clientHeight || 1; renderer.setPixelRatio(ratio); renderer.setSize(size.w, size.h, false); camera.aspect = size.w / size.h; camera.fov = camera.aspect < 0.8 ? 62 : 50; camera.updateProjectionMatrix(); }
  const watch = new ResizeObserver(fit);
  function movePlayer(dt) {
    let ix = joy.x + (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), iy = joy.y + (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0), len = Math.hypot(ix, iy), speed = 0;
    const quick = performance.now() < boost ? 1.35 : 1;
    if (on.busy() || travelling || table) { me.speed = 0; return; }
    if (len > 0.12) {
      hint.hidden = true; goal.visible = false; way = null; if (len > 1) { ix /= len; iy /= len; len = 1; }
      const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), dx = s * iy - c * ix, dz = c * iy + s * ix;
      speed = (keys.has('run') || (len > 0.93 && (joy.x || joy.y)) ? RUN * (keys.has('run') ? 1 : 0.75) : WALK * Math.min(1, len + 0.25)) * quick;
      turn(me, Math.atan2(dx, dz), dt * 11); step(me.x + (dx / len) * speed * dt, me.z + (dz / len) * speed * dt);
      if (!fingers.size) cam.yaw = angle(cam.yaw - ix * 1.5 * dt);
    } else if (way?.length) {
      const t = way[0], dx = t.x - me.x, dz = t.z - me.z, d = Math.hypot(dx, dz), left = d + way.slice(1).reduce((k, q, i) => k + Math.hypot(q.x - way[i].x, q.z - way[i].z), 0);
      speed = (left > 7 ? RUN * 0.8 : WALK) * quick;
      if (d < 0.12) way.shift(); else { const a = Math.atan2(dx, dz); turn(me, a, dt * 10); const st = Math.min(d, speed * dt); step(me.x + (dx / d) * st, me.z + (dz / d) * st); if (!fingers.size) cam.yaw = angle(cam.yaw + angle(a - cam.yaw) * Math.min(1, dt * 1.3)); }
      if (target && Math.hypot(spotOf(target.s || target).x - me.x, spotOf(target.s || target).z - me.z) < (target.s ? 1.3 : (target.reach || 1.4) * 0.8)) way = [];
      if (!way.length) { goal.visible = false; if (target) { const o = target; target = null; const q = o.s ? spotOf(o.s) : o; me.a = Math.atan2(q.x - me.x, q.z - me.z); findNear(); use(o); } }
    }
    me.speed = speed;
  }
  function step(x, z) { const q = P.collide(plan, x, z); me.x = q.x; me.z = q.z; }
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    movePlayer(dt); pose(me.rig, me.x, me.z, me.a, me.speed, dt);
    for (const w of [...walkers]) moveWalker(w, dt);
    if (!calm) for (const s of seated.values()) if (!s.walker) s.mesh.position.y = Math.sin(now / 620 + s.phase) * 0.008;
    if (frames % 6 === 0) { findNear(); on.area(area()); for (const s of signs) s.visible = s.position.distanceTo(camera.position) > Math.min(6, cam.dist * 0.75); }
    const k = 1 - Math.exp(-dt * 9); cam.x += (me.x - (table ? 2.5 : 0) - cam.x) * k; cam.z += (me.z - cam.z) * k;
    let d = cam.dist; const fx = Math.sin(cam.yaw) * Math.cos(cam.pitch), fz = Math.cos(cam.yaw) * Math.cos(cam.pitch), fy = Math.sin(cam.pitch);
    if (plan.blocks) for (let q = 0.5; q < cam.dist; q += 0.25) { const x = cam.x - fx * q, z = cam.z - fz * q; if (plan.blocks.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4)) { d = Math.max(0.8, q - 0.3); break; } }
    camera.position.set(cam.x - fx * d, 1.35 + fy * d, cam.z - fz * d); camera.lookAt(cam.x, 1.35, cam.z); camera.updateMatrixWorld();
    for (const w of walkers) w.rig.group.visible = Math.hypot(w.x - camera.position.x, w.z - camera.position.z) > 2.2; // nobody right in front of the lens
    renderer.render(scene, camera); if (frames % 2 === 0) paintLabels(now);
    frames++; slow = slow * 0.95 + (dt > 0.03 ? 0.05 : 0); if (frames > 90 && slow > 0.7 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); slow = 0; frames = 1; fit(); }
  }
  function area() { const r = plan.rooms.find((q) => me.x >= q.x0 && me.x <= q.x1 && me.z >= q.z0 && me.z <= q.z1); return { place: plan.place, room: r ? r.name : plan.blocks ? '' : 'Corridor' }; }

  // ---------- from the outside ----------
  function put(at, view) { const q = P.freeSpot(plan, at.x, at.z); me.x = cam.x = q.x; me.z = cam.z = q.z; me.a = at.a ?? 0; cam.yaw = view ?? me.a; way = null; target = null; near = null; prompt.hidden = true; goal.visible = false; }
  const signature = () => JSON.stringify([plan.place.id, plan.w, g.company, plan.rooms.map((r) => [r.name, r.x1]), plan.people.map((p) => [p.id, p.x, p.z]), plan.empty.length, plan.blocks?.length]);
  function load(id, at) {
    seen = ''; const next = P.floorPlan(g, id, meeting); plan = next; const k = signature(); if (k !== key || at) { key = k; build(); }
    if (at) put(at, at.yaw); else put({ ...me }, cam.yaw);
  }
  const quick = () => [plan.place.id, g.company, g.depts.map((d) => d.id + d.n + d.site + d.floor).join(), g.staff.map((s) => s.id + s.role + s.dept).join(), g.vac.map((v) => v.dept).join(), meeting?.ids.join()].join('|');
  function takeSeat() { put(plan.chair, plan.chair.a); me.x = cam.x = plan.chair.x; me.z = cam.z = plan.chair.z; myChair.position.set(me.x, 0, me.z); myChair.rotation.y = plan.chair.a; }
  const world = {
    sync(game, meet) {
      const other = g !== game; g = game; meeting = meet; flags = {};
      for (const d of g.inbox) if (d.kind === 'resign') flags[d.ref.sid] = 'quit'; else if (d.from !== 'aide') flags[d.from] ||= 'ask';
      if (g.unread.aide) flags.aide ||= 'ask';
      if (other) { key = ''; greeted.clear(); const p = g.pos && P.placeOf(g, g.pos.p) ? g.pos : null; if (p && [p.x, p.z, p.a].every(Number.isFinite)) return load(p.p, { ...p, yaw: p.a }); const s = P.floorPlan(g, 'HQ Tower|10').spawn; return load('HQ Tower|10', { x: s.x, z: s.z, a: 0, yaw: 0.5 }); }
      const now = quick(); if (now === seen) return; seen = now; // cheap check first, this runs every day of the game
      const next = P.floorPlan(g, plan.place.id, meeting), old = plan; plan = next; const k = signature();
      if (k === key) { plan = old; return; } key = k; if (table) { build(); return plan.chair ? takeSeat() : undefined; } const mine = { x: me.x, z: me.z, a: me.a }; build(); if (!P.isFree(plan, mine.x, mine.z)) put(mine, cam.yaw); else { way = null; target = null; near = null; prompt.hidden = true; goal.visible = false; }
    },
    attach(node) { if (host === node) return; host = node; node.append(canvas, hud); watch.disconnect(); watch.observe(node); fit(); release(); cancelAnimationFrame(raf); last = performance.now(); frames = 0; raf = requestAnimationFrame(frame); },
    detach() { if (!host) return; cancelAnimationFrame(raf); watch.disconnect(); host = null; release(); },
    sit(yes) { // take your chair at the head of the boardroom table, or get up
      if (yes === table) return; table = yes; me.rig.group.visible = !yes; myChair.visible = yes;
      if (yes) { load('HQ Tower|10', plan.place.id === 'HQ Tower|10' ? null : { x: 2, z: 0 }); takeSeat(); cam.x -= 2.5; cam.pitch = 0.56; cam.dist = 4.6; } else { put({ x: me.x + 0.9, z: me.z, a: -Math.PI / 2 }, -Math.PI / 2); cam.pitch = 0.36; cam.dist = 6.8; }
    },
    where: (game) => (plan && g === game && !travelling ? { p: plan.place.id, x: +me.x.toFixed(2), z: +me.z.toFixed(2), a: +me.a.toFixed(2) } : null),
    here: () => plan?.place.id,
    travel(id, then) { // fade out, change floor, fade in
      if (travelling) return; const from = plan.place, dest = P.placeOf(g, id); if (!dest) return; if (id === from.id) return then?.();
      travelling = true; fade.textContent = dest.site === 'HQ Tower' ? (dest.floor ? 'Floor ' + dest.floor : 'Ground floor') : dest.site === 'Outside' ? 'Plaza' : dest.site; fade.classList.add('on');
      setTimeout(() => {
        const next = P.floorPlan(g, id, meeting); let at = { x: 1.7, z: 0, a: Math.PI / 2, yaw: Math.PI / 2 };
        if (next.blocks) { const b = next.blocks.find((q) => q.site === from.site) || next.blocks[0]; at = { x: b.x, z: 2, a: 0, yaw: Math.PI }; cam.pitch = 0.1; cam.dist = 13; } else { if (from.site === 'Outside' && next.exit) at = next.exit.side === 'z' ? { x: next.exit.x, z: next.exit.z - 1.6, a: Math.PI, yaw: Math.PI } : { x: next.exit.x - 1.8, z: 0, a: -Math.PI / 2, yaw: -Math.PI / 2 }; if (plan.blocks) { cam.pitch = 0.36; cam.dist = 6.8; } }
        load(id, at); travelling = false; fade.classList.remove('on'); then?.();
      }, calm ? 0 : 380);
    },
    goTo(id) { const s = E.byId(g, id); if (!s) return; const seat = [...seated.values()].find((q) => q.id === id), find = () => { const q = seated.get(id); if (q) approach({ kind: 'person', id, s: q }); }; seat ? find() : world.travel(P.placeOfStaff(g, s), find); },
    nearby: () => [...tags.keys()], bubble, sendOut, coffee() { boost = performance.now() + 60000; },
    people: () => [...seated.keys()], debug: () => ({ me: { ...me, rig: undefined }, cam: { ...cam }, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio, slow, near: near && (near.id || near.kind), walkers: walkers.length, plan }),
  };
  canvas.addEventListener('webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true; });
  canvas.world = world; // handy in the browser console
  return world;
}
