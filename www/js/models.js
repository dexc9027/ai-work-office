// Everything you see in 3D, built from simple shapes. A Mold collects many
// coloured shapes into one mesh, which keeps the office fast on phones.
import * as T from '../vendor/three.js';
import { SKIN, HAIR, SCARF } from './office.js';

const flat = (g) => (g.index ? g.toNonIndexed() : g);
const SHAPE = {
  box: flat(new T.BoxGeometry(1, 1, 1)), cyl: flat(new T.CylinderGeometry(1, 1, 1, 14)), taper: flat(new T.CylinderGeometry(0.82, 1, 1, 14)), cone: flat(new T.CylinderGeometry(0.02, 1, 1, 12)),
  ball: flat(new T.SphereGeometry(1, 16, 12)), cap: flat(new T.SphereGeometry(1, 16, 9, 0, Math.PI * 2, 0, Math.PI * 0.54)), smile: flat(new T.TorusGeometry(1, 0.17, 5, 10, Math.PI)), quad: flat(new T.PlaneGeometry(1, 1)),
};
const COLORS = new Map(), tmp = new T.Matrix4(), rot = new T.Matrix4(), up = new T.Vector3(0, 1, 0), quat = new T.Quaternion(), eul = new T.Euler(), v1 = new T.Vector3(), v2 = new T.Vector3();
export const hsl = (h, s, l) => `${Math.round(h || 0)},${s},${l}`;
export function color(c) { // '#rrggbb' or the text made by hsl()
  let k = COLORS.get(c);
  if (!k) { k = new T.Color(); if (c[0] === '#') k.set(c); else { const [h, s, l] = c.split(',').map(Number); k.setHSL((((h % 360) + 360) % 360) / 360, s / 100, l / 100, T.SRGBColorSpace); } COLORS.set(c, k); }
  return k;
}
export class Mold {
  constructor() { this.parts = []; this.n = 0; this.base = new T.Matrix4(); }
  at(x, z, a = 0, y = 0) { this.base.makeRotationY(a).setPosition(x, y, z); return this; }
  add(shape, c, m) { const g = SHAPE[shape].clone().applyMatrix4(tmp.multiplyMatrices(this.base, m)); this.parts.push([g, color(c)]); this.n += g.attributes.position.count; return this; }
  put(shape, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) { return this.add(shape, c, rot.compose(v1.set(x, y, z), quat.setFromEuler(eul.set(rx, ry, rz)), v2.set(w, h, d))); }
  box(c, x, y, z, w, h, d, ry = 0) { return this.put('box', c, x, y, z, w, h, d, 0, ry); }
  cyl(c, x, y, z, r, h, rx = 0, rz = 0) { return this.put('cyl', c, x, y, z, r, h, r, rx, 0, rz); }
  ball(c, x, y, z, a, b = a, d = a) { return this.put('ball', c, x, y, z, a, b, d); }
  limb(c, a, b, r) { const p = new T.Vector3(...a), q = new T.Vector3(...b), d = q.clone().sub(p), l = d.length(); this.add('cyl', c, rot.compose(p.clone().add(q).multiplyScalar(0.5), quat.setFromUnitVectors(up, d.normalize()), v2.set(r, l, r))); return this.ball(c, ...b, r); }
  geometry() {
    const pos = new Float32Array(this.n * 3), nor = new Float32Array(this.n * 3), col = new Float32Array(this.n * 3); let i = 0;
    for (const [g, c] of this.parts) { const n = g.attributes.position.count; pos.set(g.attributes.position.array, i * 3); nor.set(g.attributes.normal.array, i * 3); for (let k = 0; k < n; k++) { col[(i + k) * 3] = c.r; col[(i + k) * 3 + 1] = c.g; col[(i + k) * 3 + 2] = c.b; } i += n; g.dispose(); }
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('color', new T.BufferAttribute(col, 3)); this.parts = []; return out;
  }
}

// ---------- people ----------
// They face +z. `lift` raises or lowers the upper body for sitting and standing.
const outfit = (hue, boss, you) => (you ? { top: '#16415a', leg: '#122f40' } : { top: boss ? hsl(hue, 42, 32) : hsl(hue, 46, 47), leg: ['#2d3b46', '#4a4038', '#33415c'][Math.round(hue || 0) % 3] });
function upper(m, look, hue, boss, you, lift) {
  const [skin, style, tone] = look || [1, 0, 0], sk = SKIN[skin % 6], hair = HAIR[tone % 7], o = outfit(hue, boss, you), y = 1.66 + lift;
  m.put('taper', o.top, 0, 1.12 + lift, 0, 0.21, 0.6, 0.155); m.ball(o.top, 0, 1.39 + lift, 0, 0.2, 0.09, 0.14); m.cyl(sk, 0, 1.46 + lift, 0, 0.065, 0.12);
  if (boss || you) { m.box('#ffffff', 0, 1.33 + lift, 0.135, 0.13, 0.17, 0.03); m.box(you ? '#ffb81c' : hsl(hue + 180, 45, 38), 0, 1.25 + lift, 0.155, 0.05, 0.3, 0.02); }
  m.ball(sk, 0, y, 0, 0.2, 0.225, 0.2);
  const eye = (z) => { m.ball('#1c2a33', -0.075, y + 0.01, z, 0.024, 0.032, 0.016); m.ball('#1c2a33', 0.075, y + 0.01, z, 0.024, 0.032, 0.016); m.put('smile', '#7a3b33', 0, y - 0.07, z, 0.048, 0.036, 0.05, 0, 0, Math.PI); };
  if (style % 6 === 5) {
    const c = SCARF[tone % 7]; m.ball(c, 0, y + 0.01, -0.035, 0.235, 0.255, 0.225); m.put('taper', c, 0, y - 0.25, -0.01, 0.23, 0.24, 0.19); m.ball(sk, 0, y - 0.005, 0.055, 0.155, 0.185, 0.16); eye(0.208); return;
  }
  eye(0.19);
  const cap = (s = 1, rz = 0) => m.put('cap', hair, 0, y + 0.02, -0.015, 0.222 * s, 0.235 * s, 0.222 * s, -0.42, 0, rz);
  if (style % 6 === 3) { for (const [a, b, c] of [[0, 0.2, 0], [-0.13, 0.15, 0.06], [0.13, 0.15, 0.06], [-0.16, 0.08, -0.08], [0.16, 0.08, -0.08], [0, 0.12, -0.16], [0, 0.17, 0.11], [-0.09, 0, -0.17], [0.09, 0, -0.17]]) m.ball(hair, a, y + b, c, 0.098); return; }
  cap();
  if (style % 6 === 1) m.ball(hair, 0, y + 0.25, -0.1, 0.09);
  if (style % 6 === 2) m.ball(hair, 0, y - 0.1, -0.11, 0.2, 0.29, 0.12);
  if (style % 6 === 4) m.ball(hair, 0.06, y + 0.155, 0.12, 0.13, 0.06, 0.08);
}
export function sitting({ look, hue, boss, you }) {
  const m = new Mold(), o = outfit(hue, boss, you), sk = SKIN[(look || [1])[0] % 6], L = -0.33;
  upper(m, look, hue, boss, you, L);
  for (const s of [-1, 1]) {
    m.limb(o.leg, [s * 0.1, 0.53, 0], [s * 0.11, 0.52, 0.42], 0.08); m.limb(o.leg, [s * 0.11, 0.52, 0.42], [s * 0.11, 0.1, 0.42], 0.065); m.box('#20282e', s * 0.11, 0.05, 0.47, 0.11, 0.09, 0.24);
    m.limb(o.top, [s * 0.235, 1.35 + L, 0], [s * 0.27, 1.13 + L, 0.13], 0.058); m.limb(sk, [s * 0.27, 1.13 + L, 0.13], [s * 0.15, 1.15 + L, 0.38], 0.045);
  }
  return m.geometry();
}
export function walkingParts({ look, hue, boss, you }) {
  const o = outfit(hue, boss, you), sk = SKIN[(look || [1])[0] % 6], body = new Mold(), leg = new Mold(), arm = new Mold();
  upper(body, look, hue, boss, you, 0); body.ball(o.leg, 0, 0.84, 0, 0.18, 0.1, 0.14);
  leg.limb(o.leg, [0, 0, 0], [0, -0.4, 0], 0.08); leg.limb(o.leg, [0, -0.4, 0], [0, -0.72, 0], 0.065); leg.box('#20282e', 0, -0.78, 0.05, 0.11, 0.09, 0.25);
  arm.limb(o.top, [0, 0, 0], [0, -0.28, 0], 0.058); arm.limb(o.top, [0, -0.28, 0], [0, -0.46, 0.04], 0.05); arm.ball(sk, 0, -0.52, 0.05, 0.055);
  return { body: body.geometry(), leg: leg.geometry(), arm: arm.geometry() };
}

// ---------- furniture ----------
const WOOD = '#b98753', DARK = '#6b4226', INK = '#22353f', STEEL = '#8b9aa3', LEAF = '#2f8a5b', WHITE = '#f7f8f6';
const chair = (m, z, c = '#33474f', x = 0) => { m.box(c, x, 0.46, z, 0.46, 0.08, 0.46); m.box(c, x, 0.78, z - 0.24, 0.44, 0.52, 0.07); m.cyl(STEEL, x, 0.24, z, 0.035, 0.38); m.box(INK, x, 0.05, z, 0.5, 0.05, 0.07); m.box(INK, x, 0.05, z, 0.07, 0.05, 0.5); };
const monitor = (m, x, z, w = 0.58) => { m.box(INK, x, 1.08, z, w, 0.36, 0.035); m.box('#9fdcea', x, 1.08, z - 0.02, w - 0.05, 0.31, 0.01); m.box(STEEL, x, 0.85, z, 0.05, 0.16, 0.05); m.box(STEEL, x, 0.78, z, 0.24, 0.02, 0.16); };
const cup = (m, x, y, z, c = '#ffffff') => m.cyl(c, x, y + 0.05, z, 0.04, 0.1);
const books = (m, x, y, z, n) => { for (let i = 0; i < n; i++) m.box(['#c33d2c', '#0a7cb5', '#ffb81c', '#2f8a5b', '#7a4d96'][i % 5], x + i * 0.065, y + 0.13 + (i % 3) * 0.01, z, 0.05, 0.26 + (i % 3) * 0.02, 0.18); };

export const PROPS = {
  desk(m, p) {
    m.box(WOOD, 0, 0.74, 0, 1.5, 0.05, 0.74); m.box(WHITE, -0.71, 0.36, 0, 0.05, 0.72, 0.66); m.box(WHITE, 0.71, 0.36, 0, 0.05, 0.72, 0.66); m.box(WHITE, 0, 0.5, 0.31, 1.38, 0.36, 0.03);
    monitor(m, 0.36, 0.12); m.box('#d9e1e3', 0.1, 0.775, -0.2, 0.42, 0.02, 0.14);
    const k = p.seed % 4; if (k === 0) cup(m, -0.45, 0.76, -0.1, '#c96f3b'); else if (k === 1) { m.box('#ffffff', -0.42, 0.775, -0.12, 0.22, 0.02, 0.3, 0.2); m.box('#ffb81c', -0.5, 0.78, 0.12, 0.1, 0.02, 0.1); } else if (k === 2) { m.cyl('#ffffff', -0.5, 0.82, 0.12, 0.07, 0.12); m.ball(LEAF, -0.5, 0.95, 0.12, 0.1, 0.12, 0.1); } else books(m, -0.6, 0.76, 0.16, 4);
    chair(m, -0.72);
  },
  bossdesk(m, p) {
    m.box(DARK, 0, 0.74, 0, 1.56, 0.07, 0.8); m.box(DARK, -0.6, 0.36, 0, 0.32, 0.7, 0.7); m.box(DARK, 0.6, 0.36, 0, 0.32, 0.7, 0.7); m.box(DARK, 0, 0.42, 0.33, 0.9, 0.58, 0.04);
    monitor(m, 0.42, 0.12, 0.62); m.box(WHITE, 0.05, 0.785, -0.2, 0.42, 0.02, 0.14); cup(m, -0.58, 0.77, -0.1); m.box('#ffffff', -0.3, 0.785, 0.02, 0.22, 0.02, 0.3, p.seed % 2 ? 0.15 : -0.1); chair(m, -0.72, '#4d2f22');
  },
  grand(m) {
    m.box('#5a3420', 0, 0.76, 0, 2.6, 0.08, 1); m.box('#4a2a19', -1, 0.36, 0, 0.5, 0.72, 0.86); m.box('#4a2a19', 1, 0.36, 0, 0.5, 0.72, 0.86); m.box('#4a2a19', 0, 0.44, 0.38, 1.6, 0.56, 0.05); m.box('#ffb81c', 0, 0.71, 0.505, 2.6, 0.03, 0.02);
    m.box('#1d5a45', 0, 0.805, -0.1, 0.9, 0.01, 0.5); monitor(m, 0.85, 0.05, 0.7); m.cyl('#ffb81c', -0.95, 0.95, 0.1, 0.025, 0.3); m.put('cone', '#1d7a58', -0.95, 1.14, 0.1, 0.17, 0.16, 0.17); m.box('#ffb81c', 0, 0.85, 0.38, 0.6, 0.1, 0.05);
    m.box('#3a2016', 0, 0.48, -1, 0.62, 0.12, 0.58); m.box('#3a2016', 0, 1.02, -1.3, 0.62, 1, 0.12); m.cyl(STEEL, 0, 0.24, -1, 0.05, 0.4); m.box('#3a2016', -0.34, 0.66, -1, 0.08, 0.08, 0.46); m.box('#3a2016', 0.34, 0.66, -1, 0.08, 0.08, 0.46);
  },
  chair(m) { chair(m, 0, '#4d2f22'); },
  sofa(m, p) { const c = p.x % 2 > 1 ? '#26778a' : '#c4683f'; m.box(c, 0, 0.3, 0.05, 1.9, 0.3, 0.8); m.box(c, 0, 0.62, -0.32, 1.9, 0.55, 0.2); m.box(c, -0.92, 0.45, 0.05, 0.18, 0.42, 0.8); m.box(c, 0.92, 0.45, 0.05, 0.18, 0.42, 0.8); m.box('#ffd98a', -0.55, 0.6, -0.12, 0.38, 0.34, 0.14, 0.2); m.box(DARK, 0, 0.08, 0.05, 1.8, 0.1, 0.7); },
  plant(m) { m.put('taper', '#d8753f', 0, 0.22, 0, 0.21, 0.44, 0.21, Math.PI); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.13 + (i % 3) * 0.05; m.put('ball', i % 2 ? LEAF : '#3da06c', Math.sin(a) * r, 0.75 + i * 0.085, Math.cos(a) * r, 0.11, 0.26, 0.07, Math.cos(a) * 0.7, a, -Math.sin(a) * 0.7); } },
  table(m) { m.cyl(WOOD, 0, 0.42, 0, 0.6, 0.05); m.cyl(STEEL, 0, 0.2, 0, 0.05, 0.4); books(m, -0.15, 0.44, 0, 3); },
  cafe(m) { m.cyl(WHITE, 0, 0.74, 0, 0.45, 0.04); m.cyl(STEEL, 0, 0.37, 0, 0.04, 0.72); m.cyl(STEEL, 0, 0.02, 0, 0.25, 0.03); cup(m, 0.15, 0.76, 0.1); for (const a of [0, Math.PI]) { const s = a ? -1 : 1; m.cyl('#e0884f', s * 0.72, 0.45, 0, 0.2, 0.05); m.cyl(STEEL, s * 0.72, 0.22, 0, 0.03, 0.44); } },
  pingpong(m) { m.box('#1f7a63', 0, 0.75, 0, 1.5, 0.05, 2.7); m.box(WHITE, 0, 0.78, 0, 0.03, 0.005, 2.7); m.box(WHITE, 0, 0.86, 0, 1.6, 0.16, 0.02); for (const x of [-0.6, 0.6]) for (const z of [-1.1, 1.1]) m.box(INK, x, 0.37, z, 0.07, 0.74, 0.07); m.ball('#ffb81c', 0.3, 0.81, 0.5, 0.03); m.cyl('#c33d2c', -0.35, 0.79, -0.9, 0.09, 0.02); },
  coffee(m) { m.box('#8a5a36', 0, 0.45, 0, 2.2, 0.9, 0.7); m.box('#efe7da', 0, 0.92, 0, 2.3, 0.05, 0.8); m.box('#c33d2c', -0.6, 1.2, -0.05, 0.55, 0.52, 0.42); m.box(INK, -0.6, 1.12, 0.18, 0.36, 0.24, 0.04); m.box(STEEL, -0.6, 0.97, 0.2, 0.4, 0.04, 0.2); cup(m, -0.6, 0.98, 0.22); for (let i = 0; i < 4; i++) cup(m, 0.05 + i * 0.12, 0.945, 0.05, i % 2 ? '#ffb81c' : '#ffffff'); m.cyl('#e8c27a', 0.8, 1.0, 0, 0.2, 0.1); m.ball('#b8743a', 0.74, 1.08, 0.05, 0.08); m.ball('#b8743a', 0.88, 1.08, -0.04, 0.08); },
  counter(m) { m.box('#8a5a36', 0, 0.5, 0, 3.2, 1, 0.7); m.box('#efe7da', 0, 1.03, 0, 3.3, 0.06, 0.8); m.box('#cfe9f0', -0.7, 1.28, 0, 1.4, 0.44, 0.5); for (let i = 0; i < 4; i++) m.ball(['#e8a0b4', '#b8743a', '#f2d27a', '#7a3b2a'][i], -1.2 + i * 0.33, 1.14, 0.05, 0.1, 0.07, 0.1); m.box(INK, 0.9, 1.2, 0, 0.34, 0.26, 0.2); },
  reception(m) { m.box('#0f3443', 0, 0.55, 0.12, 4, 1.1, 0.35); m.box('#ffb81c', 0, 0.98, 0.3, 4, 0.05, 0.02); m.box(WHITE, 0, 1.12, 0.05, 4.1, 0.05, 0.6); m.box(WOOD, 0, 0.74, -0.25, 3.8, 0.04, 0.5); monitor(m, -0.9, -0.2); monitor(m, 0.9, -0.2); m.cyl(WHITE, 1.6, 1.22, 0.1, 0.09, 0.18); m.ball('#e0557f', 1.6, 1.42, 0.1, 0.15); m.ball('#ffd36b', 1.72, 1.38, 0.14, 0.09); },
  longtable(m) { m.box('#8a5530', 0, 0.75, 0, 5, 0.08, 1.9); m.cyl('#8a5530', -2.5, 0.75, 0, 0.95, 0.08); m.cyl('#8a5530', 2.5, 0.75, 0, 0.95, 0.08); m.box(DARK, -1.7, 0.36, 0, 0.25, 0.72, 1); m.box(DARK, 1.7, 0.36, 0, 0.25, 0.72, 1); m.cyl('#cfe9f0', 0, 0.9, 0, 0.07, 0.24); for (let i = 0; i < 6; i++) { m.box('#ffffff', -2.5 + i, 0.8, -0.68, 0.22, 0.01, 0.3, (i % 3) * 0.1); m.box('#ffffff', -2.5 + i, 0.8, 0.68, 0.22, 0.01, 0.3, -(i % 3) * 0.1); } },
  screen(m) { m.box(INK, 0, 1.75, 0, 3.2, 1.6, 0.08); m.box('#dff3f7', 0, 1.75, 0.045, 3.05, 1.46, 0.01); for (let i = 0; i < 5; i++) m.box(i === 4 ? '#ffb81c' : '#0a7cb5', -1 + i * 0.5, 1.25 + (0.25 + i * 0.16) / 2, 0.06, 0.28, 0.25 + i * 0.16, 0.02); },
  board(m) { m.box(STEEL, -0.8, 0.9, 0, 0.05, 1.8, 0.05); m.box(STEEL, 0.8, 0.9, 0, 0.05, 1.8, 0.05); m.box(WHITE, 0, 1.35, 0.02, 1.7, 0.95, 0.04); m.box('#0a7cb5', -0.4, 1.6, 0.045, 0.6, 0.03, 0.01); m.box('#d9480f', -0.3, 1.45, 0.045, 0.8, 0.03, 0.01); ['#ffd36b', '#a9dcec', '#f3a6b8'].forEach((c, i) => m.box(c, 0.2 + i * 0.2, 1.2, 0.045, 0.14, 0.14, 0.01)); },
  shelf(m) { m.box(DARK, 0, 1, -0.13, 2.8, 2, 0.04); for (const x of [-1.38, 0, 1.38]) m.box(DARK, x, 1, 0, 0.05, 2, 0.3); for (let i = 0; i < 5; i++) m.box(DARK, 0, 0.04 + i * 0.48, 0, 2.8, 0.04, 0.3); for (let i = 0; i < 4; i++) { books(m, -1.25, 0.06 + i * 0.48, 0, 9 - i); books(m, 0.12 + (i % 2) * 0.3, 0.06 + i * 0.48, 0, 7 + i); } },
  rack(m) { m.box('#1c2a33', 0, 1, 0, 0.8, 2, 0.9); for (let i = 0; i < 8; i++) { m.box('#30444f', 0, 0.25 + i * 0.22, 0.455, 0.7, 0.16, 0.02); m.box(i % 3 ? '#5fe0a0' : '#ffb81c', 0.25, 0.25 + i * 0.22, 0.47, 0.05, 0.04, 0.01); m.box('#5fc4e0', -0.2, 0.25 + i * 0.22, 0.47, 0.2, 0.02, 0.01); } },
  cooler(m) { m.box(WHITE, 0, 0.5, 0, 0.36, 1, 0.36); m.cyl('#8fd3ea', 0, 1.2, 0, 0.15, 0.38); m.box('#0a7cb5', -0.19, 0.8, 0, 0.02, 0.06, 0.1); },
  tree(m, p) { const h = 1 + ((p.x * 7) % 5) * 0.12; m.cyl('#7b5638', 0, 0.8 * h, 0, 0.13, 1.6 * h); m.ball('#4c9a5e', 0, 2.3 * h, 0, 1.05, 1, 1.05); m.ball('#5fae6c', 0.45, 2.9 * h, 0.2, 0.7); m.ball('#428a55', -0.5, 2.7 * h, -0.2, 0.72); },
  bench(m) { m.box(WOOD, 0, 0.45, 0, 1.8, 0.07, 0.5); m.box(WOOD, 0, 0.8, -0.24, 1.8, 0.3, 0.05); m.box(INK, -0.7, 0.22, 0, 0.07, 0.44, 0.46); m.box(INK, 0.7, 0.22, 0, 0.07, 0.44, 0.46); },
  fountain(m) { m.cyl('#d9d4c8', 0, 0.25, 0, 2.4, 0.5); m.cyl('#6fc3dd', 0, 0.48, 0, 2.15, 0.08); m.cyl('#d9d4c8', 0, 0.8, 0, 0.25, 1.4); m.cyl('#d9d4c8', 0, 1.5, 0, 0.9, 0.12); m.ball('#c9ecf5', 0, 1.75, 0, 0.35, 0.45, 0.35); },
  kit(m, p) { (KITS[p.kit] || KITS.software)(m); },
};
const crate = (m, x, y, z, c = '#c99a5f', s = 0.6) => { m.box(c, x, y + s / 2, z, s, s, s); m.box('#e9d3a8', x, y + s / 2, z + s / 2 + 0.005, s * 0.2, s, 0.01); };
const pallet = (m, x, z) => { m.box(WOOD, x, 0.06, z, 1.4, 0.12, 1.2); crate(m, x - 0.33, 0.12, z - 0.28); crate(m, x + 0.33, 0.12, z - 0.28, '#b98753'); crate(m, x - 0.33, 0.12, z + 0.33, '#b98753'); crate(m, x + 0.05, 0.72, z - 0.2); };
const rackShelf = (m, z) => { for (const x of [-2.2, 0, 2.2]) m.box('#d9480f', x, 1.3, z, 0.08, 2.6, 0.9); for (const y of [0.1, 1, 1.9]) { m.box('#0a5f8c', 0, y, z, 4.4, 0.08, 0.95); for (let i = 0; i < 5; i++) if ((i + Math.round(y * 3)) % 4) crate(m, -1.8 + i * 0.88, y + 0.04, z, i % 2 ? '#c99a5f' : '#b98753'); } };
const KITS = {
  ecommerce(m) { rackShelf(m, -2.4); rackShelf(m, 0); pallet(m, -1.2, 2.4); pallet(m, 1.2, 2.4); },
  logistics(m) { m.box('#ffb81c', 0, 1.35, -1.2, 2, 1.9, 3.6); m.box(WHITE, 0, 1.1, 1.5, 1.9, 1.4, 1.6); m.box('#9fdcea', 0, 1.35, 2.31, 1.6, 0.6, 0.02); for (const x of [-0.9, 0.9]) for (const z of [-2, 1.6]) m.cyl(INK, x, 0.42, z, 0.42, 0.28, 0, Math.PI / 2); crate(m, 1.9, 0, -2); crate(m, 1.9, 0.6, -2, '#b98753', 0.5); crate(m, -1.8, 0, 2.4); },
  manufacturing(m) { m.box(STEEL, 0, 0.75, 0.8, 4.4, 0.12, 0.9); m.box(INK, 0, 0.83, 0.8, 4.4, 0.04, 0.7); for (const x of [-2, -0.7, 0.7, 2]) m.box(STEEL, x, 0.37, 0.8, 0.1, 0.7, 0.8); for (let i = 0; i < 4; i++) m.box(['#c33d2c', '#0a7cb5'][i % 2], -1.6 + i, 1, 0.8, 0.35, 0.3, 0.35); m.box('#ffb81c', -1.3, 1, -1.9, 1.8, 2, 1.6); m.box(INK, -1.3, 1.2, -1.08, 1.1, 0.8, 0.04); m.cyl('#ffb81c', 1.2, 0.4, -1.8, 0.4, 0.8); m.limb('#ffb81c', [1.2, 0.8, -1.8], [1.3, 2.2, -1.4], 0.16); m.limb('#ffb81c', [1.3, 2.2, -1.4], [1, 1.9, 0], 0.12); m.cyl(INK, 1, 1.75, 0, 0.09, 0.3); },
  healthcare(m) { for (const x of [-1.3, 1.3]) { m.box(WHITE, x, 0.55, -1.2, 1.1, 0.25, 2.2); m.box('#8fd3ea', x, 0.7, -0.8, 1.12, 0.08, 1.4); m.box('#ffffff', x, 0.76, -1.95, 0.7, 0.14, 0.4); m.box(STEEL, x, 0.8, -2.32, 1.1, 0.7, 0.06); m.box(STEEL, x, 0.24, -1.2, 0.9, 0.08, 2); m.cyl(STEEL, x + 0.75, 1, -2, 0.025, 2); m.box('#dff3f7', x + 0.75, 1.75, -2, 0.2, 0.3, 0.1); } m.box(WHITE, 0, 0.5, 2.2, 3, 1, 0.6); m.box('#d8322b', 0, 0.6, 2.52, 0.5, 0.15, 0.02); m.box('#d8322b', 0, 0.6, 2.52, 0.15, 0.5, 0.02); },
  construction(m) { for (const x of [-2, 0, 2]) for (const z of [-2.2, -1]) m.cyl(STEEL, x, 1.5, z, 0.04, 3); for (const y of [1, 2]) m.box(WOOD, 0, y, -1.6, 4.2, 0.07, 1.2); m.box('#c8694a', -1.4, 0.4, 1.4, 1.3, 0.8, 0.8); m.box('#d9d4c8', 1.2, 0.25, 1.6, 1.4, 0.5, 1); for (const x of [-0.2, 0.3]) { m.put('cone', '#f26b1d', x, 0.3, 2.6, 0.18, 0.6, 0.18); m.box('#f26b1d', x, 0.03, 2.6, 0.42, 0.05, 0.42); } m.put('cap', '#ffb81c', 1.2, 0.5, 1.6, 0.18, 0.18, 0.2); },
  hospitality(m) { for (const [x, z] of [[-1.3, -1.8], [1.3, -1.8], [0, 0.8]]) { m.cyl('#ffffff', x, 0.72, z, 0.7, 0.06); m.put('taper', '#ffffff', x, 0.5, z, 0.75, 0.4, 0.75); m.cyl(DARK, x, 0.3, z, 0.06, 0.6); m.cyl('#ffd36b', x, 0.85, z, 0.03, 0.2); m.cyl('#e9eef0', x + 0.35, 0.76, z, 0.16, 0.015); m.cyl('#e9eef0', x - 0.35, 0.76, z, 0.16, 0.015); for (const a of [-1, 1]) { m.box('#a33b4b', x + a * 0.95, 0.45, z, 0.42, 0.08, 0.42); m.box('#a33b4b', x + a * 1.15, 0.8, z, 0.06, 0.6, 0.42); } } m.box(DARK, 0, 0.55, 2.7, 4, 1.1, 0.6); for (let i = 0; i < 6; i++) m.cyl(['#2f8a5b', '#c96f3b', '#0a7cb5'][i % 3], -1.5 + i * 0.6, 1.3, 2.7, 0.06, 0.36); },
  software(m) { m.box(INK, 0, 1.6, -2.9, 4.4, 2, 0.1); for (let i = 0; i < 9; i++) m.box(['#5fe0a0', '#5fc4e0', '#ffd36b'][i % 3], -1.9 + (i % 3) * 0.2, 2.35 - i * 0.18, -2.83, 0.8 + ((i * 7) % 5) * 0.4, 0.06, 0.01); for (const [x, z, c] of [[-1.4, -0.6, '#7a4d96'], [0.2, 0.3, '#0a7cb5'], [1.6, -0.7, '#c4683f'], [-0.6, 1.8, '#2f8a5b']]) m.ball(c, x, 0.28, z, 0.55, 0.36, 0.55); m.cyl(WOOD, 0.4, 0.4, 1.3, 0.45, 0.05); m.cyl(STEEL, 0.4, 0.2, 1.3, 0.04, 0.4); },
  banking(m) { m.box('#0f3443', 0, 0.6, 1.6, 4.4, 1.2, 0.6); m.box(WHITE, 0, 1.23, 1.6, 4.5, 0.06, 0.75); for (const x of [-1.4, 0, 1.4]) { m.box('#cfe9f0', x, 1.75, 1.6, 1.2, 0.95, 0.03); m.box('#ffb81c', x, 2.28, 1.6, 1.3, 0.08, 0.08); } m.box(STEEL, 0, 1.2, -2.6, 2.6, 2.4, 0.7); m.cyl('#a9b6bc', 0, 1.25, -2.2, 0.95, 0.18, Math.PI / 2); m.cyl('#ffb81c', 0, 1.25, -2.06, 0.26, 0.1, Math.PI / 2); for (let i = 0; i < 5; i++) m.box('#ffc83d', -1.9 + (i % 3) * 0.22, 0.06 + Math.floor(i / 3) * 0.11, -1.2, 0.2, 0.1, 0.42); },
  media(m) { m.box('#3a2a5e', 0, 1.5, -2.9, 4.4, 3, 0.1); for (const [x, c] of [[-1.7, '#c33d2c'], [-0.7, '#0a7cb5'], [0.3, '#2f8a5b']]) { m.box(c, x, 0.9, -2.2, 0.75, 1.8, 0.7); m.box('#9fdcea', x, 1.25, -1.84, 0.55, 0.45, 0.02); m.box(INK, x, 0.88, -1.78, 0.6, 0.06, 0.25); } m.cyl(INK, 1.7, 0.85, 1, 0.03, 1.7); m.box(INK, 1.7, 1.75, 1, 0.3, 0.3, 0.5); m.cyl('#5fc4e0', 1.7, 1.75, 0.7, 0.09, 0.14, Math.PI / 2); m.cyl(INK, -1.7, 1, 1.6, 0.03, 2); m.box('#fff3c9', -1.7, 2.1, 1.6, 0.6, 0.45, 0.15, 0.6); m.box('#c33d2c', 0, 0.45, 1.8, 0.6, 0.07, 0.5); m.box('#c33d2c', 0, 0.8, 2.05, 0.6, 0.4, 0.05); },
  education(m) { m.box('#1f5a45', 0, 1.6, -2.9, 4, 1.4, 0.08); m.box(WOOD, 0, 0.86, -2.85, 4.1, 0.08, 0.2); m.box('#ffffff', -1, 1.8, -2.85, 1.2, 0.03, 0.01); m.box('#ffd36b', -0.7, 1.55, -2.85, 1.6, 0.03, 0.01); for (let i = 0; i < 6; i++) { const x = -1.5 + (i % 3) * 1.5, z = -0.8 + Math.floor(i / 3) * 1.8; m.box(WOOD, x, 0.7, z, 0.9, 0.05, 0.5); m.box(STEEL, x - 0.38, 0.35, z, 0.05, 0.7, 0.4); m.box(STEEL, x + 0.38, 0.35, z, 0.05, 0.7, 0.4); m.box(['#0a7cb5', '#c4683f', '#2f8a5b'][i % 3], x, 0.43, z + 0.6, 0.42, 0.06, 0.4); m.box(['#0a7cb5', '#c4683f', '#2f8a5b'][i % 3], x, 0.72, z + 0.8, 0.42, 0.35, 0.05); books(m, x - 0.1, 0.72, z, 2); } },
};

export function sign(text, bg, w, h = 0.42, fg = '#ffffff') { // a readable plate
  const c = document.createElement('canvas'), k = 128 / h; c.width = Math.min(2048, Math.round(w * k)); c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, 128); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 76; const font = () => (x.font = `700 ${size}px Bahnschrift, "DIN Alternate", "Roboto Condensed", "Arial Narrow", sans-serif`); font(); while (x.measureText(text).width > c.width - 40 && size > 20) { size -= 4; font(); }
  x.fillText(text, c.width / 2, 68);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }));
}
