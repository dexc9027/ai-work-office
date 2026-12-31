// How the company earns: fintech by MDR, everybody else by product sales and maintenance.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../www/js/engine.js';
import { respond } from '../www/js/chat.js';
import { INDUSTRIES } from '../www/js/data.js';

const game = (industry, o = {}) => E.newGame({ industry, company: 'Test Co', owner: 'Sam', size: 'medium', mode: 'auto', seed: 5, ...o });
const run = (g, days, seen = {}) => { for (let i = 0; i < days && !g.over; i++) { E.step(g); for (const [k, v] of Object.entries(g.m)) if (v > 0) seen[k] = true; } return seen; };
const near = (a, b, m) => assert.ok(Math.abs(a - b) <= Math.max(1, Math.abs(b)) * 1e-6, `${m}: ${a} is not ${b}`);
const talk = (g, fn, t) => respond(g, t, [E.deptHead(g, g.depts.find((d) => d.fn === fn).id)]);

test('fintech earns only MDR, other industries only sales and maintenance', () => {
  for (const { id } of INDUSTRIES) {
    const g = game(id), seen = run(g, 150), income = Object.keys(seen).filter((k) => k !== 'saved').sort();
    assert.deepEqual(income, id === 'banking' ? ['mdr'] : ['maint', 'sales'], id);
    if (id !== 'banking') { assert.equal(g.pay, undefined); assert.ok(g.maint > 0 && g.maint < g.mrr); }
  }
});
test('MDR revenue is payment volume times the rate, for every payment type', () => {
  const g = game('banking'), sum = () => g.pay.ch.reduce((a, c) => a + (c.vol * c.mdr) / 100, 0);
  near(g.mrr, sum(), 'start'); near(E.volume(g) * E.mdr(g) / 100, g.mrr, 'average'); run(g, 200); near(g.mrr, sum(), 'after 200 days');
  E.setRates(g, { credit: 2.4 }); near(g.mrr, sum(), 'after a new rate'); assert.equal(g.pay.ch[0].mdr, 2.4);
});
test('what we keep is the same number everywhere', () => {
  const g = game('banking'), rows = g.pay.ch.reduce((a, c) => a + (c.vol * (c.mdr - c.fee)) / 100, 0); near(E.kept(g), rows, 'table'); near(E.forecast(g).keep, rows, 'forecast');
});
test('a higher MDR drives merchants away, a lower one brings them in', () => {
  const after = (points) => { const g = game('banking'), v = E.volume(g); if (points) E.setRates(g, E.shiftRates(g, points)); for (const c of g.pay.ch) c.vol *= Math.exp(c.move); return E.volume(g) / v; };
  assert.ok(after(0.3) < 0.9); assert.ok(after(-0.3) > 1.1); assert.equal(after(0), 1);
});
test('the MDR never goes below what the card schemes cost or above 6%', () => {
  const g = game('banking'); E.setRates(g, { credit: 0.01, debit: 99, wallet: 0.01 });
  for (const c of g.pay.ch) assert.ok(c.mdr > c.fee && c.mdr <= 6, c.id + ' ' + c.mdr);
});
test('the owner changes the MDR by talking', () => {
  let g = game('banking'); const was = E.mdr(g); assert.ok(talk(g, 'finance', 'Set the MDR to 1.6%').act); assert.ok(Math.abs(E.mdr(g) - 1.6) < 0.02, String(E.mdr(g)));
  g = game('banking'); talk(g, 'finance', 'Please lower the MDR by 0.1'); assert.ok(Math.abs(was - 0.1 - E.mdr(g)) < 0.02);
  g = game('banking'); const [credit, debit] = g.pay.ch.map((c) => c.mdr); talk(g, 'sales', 'Raise the credit card MDR by 0.2'); assert.ok(g.pay.ch[0].mdr > credit + 0.15); assert.equal(g.pay.ch[1].mdr, debit);
  g = game('banking'); talk(g, 'finance', 'Should we raise the MDR to 2%?'); assert.equal(E.mdr(g), was, 'a question must not change the rate');
  g = game('software'); const m = g.mrr; assert.equal(talk(g, 'finance', 'Set the MDR to 2%').act, null); assert.equal(g.mrr, m);
});
test('delivering an order brings a payment and a maintenance contract', () => {
  const g = game('manufacturing'), p = g.projects[0], maint = g.maint, n = g.contracts; g.inbox = []; g.projects = [p]; p.done = p.effort; let paid = 0;
  for (let i = 0; i < 3; i++) { const b = g.maint; E.step(g); if (g.maint > b) paid = g.maint - b; }
  assert.ok(!g.projects.includes(p)); assert.ok(g.maint > maint && paid > 0); assert.ok(g.contracts > n);
});
test('sessions saved before the change still open and play', () => {
  for (const id of ['banking', 'software']) {
    const g = game(id); if (g.pay) { g.k *= g.pay.unit * E.volume(g) / g.mrr; for (const p of g.projects) { delete p.vol; delete p.rate; } }
    for (const k of ['pay', 'maint', 'contracts']) delete g[k];
    const m = g.mrr, o = E.upgrade(JSON.parse(JSON.stringify(g))); assert.ok(o.mrr > m * 0.5); assert.equal(!!o.pay, id === 'banking'); for (const p of o.projects) assert.equal(!!p.vol, id === 'banking');
    run(o, 80); assert.ok(Number.isFinite(o.cash) && Number.isFinite(o.mrr) && !o.over, id);
    assert.equal(E.upgrade(o), o);
  }
});
