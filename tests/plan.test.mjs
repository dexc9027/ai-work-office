import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../www/js/engine.js';
import * as P from '../www/js/plan.js';
import { INDUSTRIES } from '../www/js/data.js';

const run = (g, days) => { for (let i = 0; i < days; i++) { const r = E.step(g); if (r.stop === 'over') return; if (r.stop) { const d = g.inbox.find((x) => x.id === r.id); E.decide(g, d.id, E.bestOption(g, d)); i--; } } };
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function check(g, meeting) {
  const seen = [];
  for (const pl of P.places(g)) {
    const p = P.floorPlan(g, pl.id, meeting), at = `${g.industry} ${g.size} ${pl.id}`, start = P.freeSpot(p, p.spawn.x, p.spawn.z);
    assert.ok(near(start, p.spawn) < 0.8, 'spawn is free: ' + at);
    for (const s of p.people) {
      const spot = P.freeSpot(p, s.x, s.z); assert.ok(near(spot, s) < 1.5, `can stand next to ${s.id}: ${at} ${near(spot, s).toFixed(2)}`);
      assert.ok(s.x > 0 && s.x < p.w && s.z > p.z0 && s.z < p.z1, 'inside the building'); if (!s.guest) seen.push(s.id);
    }
    for (const s of p.spots) assert.ok(near(P.freeSpot(p, s.x, s.z), s) < (s.reach || 1.7), `can use ${s.kind}: ${at}`);
    for (const [i, a] of p.people.entries()) for (const b of p.people.slice(i + 1)) assert.ok(near(a, b) > 0.85, 'nobody shares a chair: ' + at);
  }
  return seen;
}

test('everybody has one desk and every desk can be reached', () => {
  for (const [n, i] of INDUSTRIES.entries()) {
    const g = E.newGame({ industry: i.id, company: 'T', owner: 'O', size: ['small', 'medium', 'large'][n % 3], mode: 'auto', seed: n + 3 });
    for (let k = 0; k < 2; k++) { const seen = check(g).sort(); assert.deepEqual(seen, [...g.staff.map((s) => s.id), 'aide'].sort()); E.createDept(g, 'Robotics ' + k); E.createDept(g, 'Space ' + k); run(g, 180); }
  }
});
test('a very large company still fits', () => {
  const g = E.newGame({ industry: 'software', company: 'T', owner: 'O', size: 'large', mode: 'auto', seed: 9 });
  for (let i = 0; i < 90; i++) g.staff.push(E.makeStaff(g, 'se', 'be', 'mid'));
  assert.equal(new Set(check(g)).size, g.staff.length + 1);
});
test('people in a meeting sit in the boardroom', () => {
  const g = E.newGame({ industry: 'media', company: 'T', owner: 'O', size: 'medium', mode: 'mixed', seed: 2 }), ids = g.depts.filter((d) => d.id !== 'exec').map((d) => E.deptHead(g, d.id).id).slice(0, 14);
  check(g, { ids }); const p = P.floorPlan(g, 'HQ Tower|10', { ids }); assert.equal(p.people.filter((s) => s.guest).length, 14);
  assert.ok(!P.floorPlan(g, 'HQ Tower|8', { ids }).people.some((s) => ids.includes(s.id)));
});
test('paths never cross furniture and walking never enters it', () => {
  const g = E.newGame({ industry: 'logistics', company: 'T', owner: 'O', size: 'large', mode: 'mixed', seed: 4 });
  for (const pl of P.places(g)) {
    const p = P.floorPlan(g, pl.id); let from = P.freeSpot(p, p.spawn.x, p.spawn.z);
    for (const s of [...p.people, ...p.spots]) {
      const way = P.path(p, from, s); assert.ok(way?.length, pl.id); let at = from;
      for (const w of way) { assert.ok(P.clear(p, at, w), pl.id); at = w; }
      for (let i = 0, pos = from; i < 400 && way.length; i++) { const d = near(way[0], pos); if (d < 0.12) { way.shift(); continue; } const st = Math.min(0.1, d); pos = P.collide(p, pos.x + ((way[0].x - pos.x) / d) * st, pos.z + ((way[0].z - pos.z) / d) * st); from = pos; }
      assert.equal(way.length, 0, `arrives at ${s.id || s.kind} on ${pl.id}`);
    }
    for (const s of p.solid) { const q = P.collide(p, (s[0] + s[2]) / 2, (s[1] + s[3]) / 2); assert.ok(Number.isFinite(q.x + q.z)); }
  }
});
