import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../www/js/engine.js';
import { respond } from '../www/js/chat.js';
import { INDUSTRIES } from '../www/js/data.js';

const game = (o = {}) => E.newGame({ industry: 'software', company: 'Test Co', owner: 'Sam', size: 'medium', mode: 'mixed', seed: 5, ...o });
const hr = (g) => g.staff.find((s) => s.role === 'hrm');
const run = (g, days, choose = (d) => E.bestOption(g, d)) => {
  for (let i = 0; i < days; i++) { const r = E.step(g); if (r.stop === 'over') return; if (r.stop) { const d = g.inbox.find((x) => x.id === r.id); E.decide(g, d.id, choose(d)); i--; } }
};

test('every industry starts with every department staffed', () => {
  for (const i of INDUSTRIES) for (const size of ['small', 'medium', 'large']) {
    const g = game({ industry: i.id, size });
    assert.equal(g.depts.length, 18);
    for (const d of g.depts) assert.ok(E.inDept(g, d.id).length > 0, i.id + ' ' + d.id);
  }
});
test('a year of play keeps the state valid and JSON safe', () => {
  for (const [n, i] of INDUSTRIES.entries()) {
    let g = game({ industry: i.id, seed: n + 1 });
    run(g, 130); g = JSON.parse(JSON.stringify(g)); run(g, 130);
    for (const k of ['cash', 'mrr', 'rep', 'brand', 'prod', 'secu', 'infra']) assert.ok(Number.isFinite(g[k]), k);
    for (const s of g.staff) { assert.ok(E.dept(g, s.dept)); assert.ok(s.salary > 0 && s.morale >= 0 && s.morale <= 100); }
    assert.equal(new Set(g.staff.map((s) => s.id)).size, g.staff.length);
    assert.ok(!JSON.stringify([g.log, g.msgs, g.done]).match(/undefined|NaN|\{product|\{client|\{rival/));
  }
});
test('manual mode never decides for the owner', () => {
  const g = game({ mode: 'manual' });
  let r; for (let i = 0; i < 300 && !(r = E.step(g)).stop; i++);
  assert.equal(r.stop, 'due'); const day = g.day; E.step(g); assert.equal(g.day, day); assert.equal(g.done.length, 0);
});
test('auto mode decides alone', () => {
  const g = game({ mode: 'auto' }); for (let i = 0; i < 200; i++) assert.equal(E.step(g).stop, null);
  assert.ok(g.done.length > 20); assert.ok(g.done.every((d) => d.auto)); assert.equal(g.inbox.length, 0);
});
test('staff pick the most profitable option the company can afford', () => {
  let seen = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const g = game({ mode: 'manual', seed });
    run(g, 150, (d) => {
      const i = E.bestOption(g, d), reserve = E.monthlyCost(g) * 0.8, can = d.opts.filter((o) => !(d.ordered && o.no) && (d.crisis || d.ordered || !E.costOf(o) || g.cash - E.costOf(o) >= reserve));
      assert.equal(d.opts[i].ev, Math.max(...can.map((o) => o.ev)), d.title); seen++; return i;
    });
  }
  assert.ok(seen > 200);
});
test('switching auto on settles what that position has waiting', () => {
  const g = game({ mode: 'manual' }); while (!g.inbox.length) E.step(g);
  const d = g.inbox[0]; E.setAuto(g, [d.role], true); assert.ok(!g.inbox.some((x) => x.role === d.role)); assert.ok(g.done.length);
});
test('asking HR for a department opens it with that name', () => {
  for (const [text, name] of [['Please introduce a new department called Data Science', 'Data Science'], ['Introduce a new AI department', 'AI'], ['can you set up a customer success team?', 'Customer Success'], ['I want a new legal research division please', 'Legal Research'], ['We should create a department for robotics', 'Robotics'], ['open a new R&D department and hire people', 'R&D'], ['introduce new department finance tech and hire 3 people', 'Finance Tech'], ['Create new department: Cloud Gaming', 'Cloud Gaming'], ['please introduce a new department to handle exports', 'Data & Analytics']]) {
    const g = game(), n = g.staff.length, r = respond(g, text, [hr(g)]);
    const d = g.depts.at(-1); assert.equal(d.n, name, text); assert.equal(g.staff.length, n + 1); assert.equal(g.vac.length, 2); assert.equal(r.lines[0].from, hr(g).id);
  }
  const g = game(); respond(g, 'introduce a new department', [hr(g)]); assert.equal(g.depts.length, 19);
  run(g, 25); assert.ok(E.inDept(g, g.depts.at(-1).id).length >= 3, 'the new department is filled');
});
test('orders reach the right person even when they are not in the room', () => {
  const g = game(), eng = g.staff.find((s) => s.role === 'be'), r = respond(g, 'hire 2 senior backend engineers', [eng]);
  assert.equal(g.vac.length, 2); assert.ok(g.vac.every((v) => v.role === 'be' && v.grade === 'senior')); assert.equal(r.lines[0].from, eng.id); assert.equal(E.dept(g, E.byId(g, r.lines[1].from).dept).id, 'hr');
});
test('orders are understood', () => {
  const g = game(), all = g.depts.map((d) => E.deptHead(g, d.id)), kai = g.staff.find((s) => s.role === 'be');
  const say = (t, a = all) => respond(g, t, a);
  const pay = kai.salary; say(`Give ${kai.name} a 20% raise`); assert.ok(kai.salary > pay * 1.15);
  const cash = g.cash; say('run a campaign with $50k'); assert.equal(Math.round(cash - g.cash), 50000);
  say(`transfer ${kai.name} to Sales`); assert.equal(kai.dept, 'sales');
  say('add one new position for security'); assert.equal(g.vac.at(-1).dept, 'security'); say('stop hiring'); assert.ok(g.freeze); say('hire three interns for QA'); assert.equal(g.vac.length, 3); assert.equal(g.vac[0].grade, 'intern'); assert.equal(g.vac[0].dept, 'qa');
  assert.match(say('how are our finances?').lines[0].t, /Cash is/); assert.equal(say('how is the hiring going?').act, null);
  const n = g.staff.length; say(`fire ${kai.name}`); assert.equal(g.staff.length, n); say('yes'); assert.equal(g.staff.length, n - 1);
  say('close the marketing department'); assert.ok(E.dept(g, 'marketing')); say('no'); assert.ok(E.dept(g, 'marketing')); say('close the marketing department'); say('yes'); assert.ok(!E.dept(g, 'marketing'));
  const t = g.tasks.length; say('Prepare the annual gala for our partners in spring'); assert.equal(g.tasks.length, t + 1);
  run(g, 60);
});
test('staff weigh a counter-offer: more money and better morale help', () => {
  const g = game({ mode: 'manual' }), s = g.staff.find((x) => x.role === 'be'); s.habits = ['money', 'late']; s.morale = 55;
  E.resignation(g, s); const d = g.inbox.find((x) => x.kind === 'resign');
  const low = E.stayChance(g, s, d.ref, d.ref.offer * 0.9), high = E.stayChance(g, s, d.ref, d.ref.offer * 1.2); assert.ok(low < 0.45 && high > 0.8, `${low} ${high}`);
  let stay = 0, go = 0;
  for (let i = 0; i < 60; i++) { const h = structuredClone(g); h.rng = i * 991; E.decide(h, d.id, 'custom', { amount: d.ref.offer }); (h.staff.find((x) => x.id === s.id) && !h.inbox.some((x) => x.kind === 'resign')) ? stay++ : go++; }
  assert.ok(stay > 5 && go > 5, `${stay} ${go}`);
});
test('department heads are replaced when they leave', () => {
  const g = game({ mode: 'auto' }), m = g.staff.find((s) => s.role === 'salm'); E.dismiss(g, m); run(g, 20); assert.ok(g.staff.some((s) => s.role === 'salm'));
});
