// Staff must answer what was asked, from their own field, with the real numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../www/js/engine.js';
import { respond } from '../www/js/chat.js';
import { prompts, remark } from '../www/js/answers.js';
import { INDUSTRIES } from '../www/js/data.js';

const base = {};
const game = (industry) => { base[industry] ||= (() => { const g = E.newGame({ industry, company: 'Test Co', owner: 'Sam', size: 'medium', mode: 'auto', seed: 11 }); for (let i = 0; i < 70; i++) E.step(g); return JSON.stringify(g); })(); return JSON.parse(base[industry]); };
const who = (g, fn) => (fn === 'aide' ? g.aide : E.deptHead(g, g.depts.find((d) => d.fn === fn).id));
const LOST = /cannot answer that properly|You will have my report|never been asked that|Thank you for telling me/;
const ask = (industry, fn, q) => { const g = game(industry), before = JSON.stringify([g.cash, g.mrr, g.boost, g.vac.length]), r = respond(g, q, [who(g, fn)]); return { g, r, t: r.lines.map((l) => l.t).join(' '), same: before === JSON.stringify([g.cash, g.mrr, g.boost, g.vac.length]) }; };

const F = 'banking', S = 'software';
const CASES = [
  [F, 'finance', 'How do we earn money?', /MDR.*percentage of every payment/], [S, 'finance', 'How do we earn money?', /sell our.*maintenance/], [F, 'finance', 'What is our MDR?', /average MDR is \d\.\d\d%/], [S, 'finance', 'What is our MDR?', /do not charge an MDR/],
  [F, 'sales', 'What is MDR?', /merchant discount rate/], [F, 'sales', 'Should we lower the MDR?', /I expect payments/], [F, 'finance', 'What if we raise the MDR by 0.2?', /I expect payments/], [F, 'legal', 'Can we change the MDR?', /MDR is/], [F, 'sales', 'How many merchants do we have?', /\d merchants/],
  [F, 'finance', 'What about chargebacks?', /Chargebacks are at/], [F, 'finance', 'When do merchants get their settlement?', /next working day/], [F, 'sales', 'How much would 500 more merchants bring?', /500 more would add/], [F, 'support', 'How is maintenance going?', /do not sell maintenance/],
  [S, 'support', 'How is maintenance going?', /pay us for maintenance/], [S, 'sales', 'How are product sales?', /Product sales run at/], [S, 'sales', 'How many customers do we have?', /maintenance contract/], [S, 'sales', 'What would 20 more contracts bring?', /20 more customers/], [S, 'sales', 'Who are our competitors?', /meet most often/], [S, 'sales', 'Why do customers choose us?', /Mostly for our/],
  [S, 'finance', 'Can we afford $90m?', /So no/], [S, 'finance', 'Can we afford $10k?', /Yes\./], [S, 'finance', 'Why did our profit change?', /The largest cost/], [S, 'finance', 'How was last month?', /in, .* out/], [S, 'finance', 'How much do we pay for salaries?', /Salaries cost us/], [S, 'finance', 'Do we have any debts?', /no debts|owe the bank/], [S, 'finance', 'How much tax do we pay?', /tax/], [S, 'finance', 'What is our runway?', /months today/], [S, 'finance', 'What will next month look like?', /market is/],
  [S, 'hr', 'Should we hire more people?', /delivery teams|Every department|covers/], [S, 'hr', 'How many engineers do we have?', /people in Software Engineering/], [S, 'hr', 'Who leads Marketing?', /leads Marketing as/], [S, 'hr', 'Who should be promoted?', /start with/], [S, 'hr', 'Why do people leave?', /money, titles and workload/], [S, 'hr', 'What is the average salary?', /On average \$/], [S, 'hr', 'Who is our CEO?', /Chief Executive/], [S, 'hr', 'Do we need a new CFO?', /in that position|has that position/], [S, 'hr', 'Is anyone sick today?', /sick/], [S, 'hr', 'Who is unhappy?', /Keep an eye on/],
  [S, 'deliver', 'What are you working on?', /done and it is due|the usual|request|time/i], [S, 'deliver', 'What slows you down?', /./], [S, 'deliver', 'Which projects are running?', /projects?:|Nothing is running/], [S, 'deliver', 'Can you finish faster?', /overtime|nothing to speed up/], [S, 'infra', 'Any risk of an outage?', /outage/], [S, 'security', 'How safe are we?', /Security is at/], [S, 'support', 'What do customers complain about?', /customers rate us/], [S, 'marketing', 'How well are we known?', /Brand strength/],
  [S, 'aide', 'What day is it?', /Today is \w+day/], [S, 'aide', 'What is on my calendar today?', /decision/i], [S, 'aide', 'Can you bring me coffee?', /on your desk/], [S, 'aide', 'Any news?', /./], [S, 'aide', 'Where is HR?', /on floor \d+ of the/],
  [S, 'deliver', 'Did you have lunch?', /lunch|curry|desk|coffee|own|floor|Noodles|queue/i], [S, 'deliver', 'Do you like football?', /Football/i], [S, 'deliver', 'How was your weekend?', /./], [S, 'deliver', 'Where do you live?', /train|walk|drive/], [S, 'deliver', 'What do you think about Finance?', /Finance/], [S, 'deliver', 'What do you think about AI?', /^AI\?/], [S, 'deliver', 'Is the CEO good at the job?', /Skill \d+/], [S, 'deliver', 'Am I a good boss?', /./], [S, 'deliver', 'Are you going to leave?', /like it here|Never|listen|think about it|offer/],
  [S, 'deliver', 'I had a bad day', /sorry to hear/], [S, 'finance', 'I am worried about the cash', /Cash is/], [S, 'finance', 'why?', /behind it/],
];
test('each question gets an answer about its own subject', () => { const bad = CASES.map(([i, fn, q, re]) => [i, fn, q, re, ask(i, fn, q).t]).filter(([, , , re, t]) => !re.test(t) || LOST.test(t) || /undefined|NaN|\[object|null|  /.test(t)).map(([i, fn, q, , t]) => `${i}/${fn}: ${q} -> ${t}`); assert.deepEqual(bad, []); });
test('asking never spends money or changes anything', () => { for (const [i, fn, q] of CASES) assert.ok(ask(i, fn, q).same, `${i}/${fn}: ${q}`); });
test('every suggestion under the message box works, in every industry and department', () => {
  const bad = new Set();
  for (const { id } of INDUSTRIES) { const g = game(id); for (const d of g.depts) for (const q of prompts(g, [E.deptHead(g, d.id)])) { const x = JSON.parse(JSON.stringify(g)), t = respond(x, q, [E.deptHead(x, d.id)]).lines.map((l) => l.t).join(' '); if (!t || LOST.test(t) || /undefined|NaN/.test(t)) bad.add(`${d.fn}: ${q} -> ${t}`); }
    const all = g.depts.slice(0, 6).map((d) => E.deptHead(g, d.id)); for (const q of prompts(g, all)) { const x = JSON.parse(JSON.stringify(g)), t = respond(x, q, all.map((s) => E.byId(x, s.id))).lines.map((l) => l.t).join(' '); if (!t || LOST.test(t)) bad.add(`meeting: ${q} -> ${t}`); }
    for (const s of g.staff) assert.doesNotMatch(remark(g, s), /undefined|NaN/); }
  assert.deepEqual([...bad], []);
});
test('orders still act, and reach the right people', () => {
  assert.ok(ask(S, 'sales', 'Bring in 3 more engineers').g.vac.length > game(S).vac.length); assert.equal(ask(S, 'sales', 'Bring in more customers').g.vac.length, game(S).vac.length); assert.equal(ask(F, 'sales', 'Bring in more merchants').g.vac.length, game(F).vac.length);
  assert.ok(ask(S, 'deliver', 'Work faster please').g.boost); assert.ok(ask(S, 'support', 'Sell more maintenance contracts').g.maint > game(S).maint); assert.equal(ask(S, 'aide', 'Book a table for dinner').g.cash, game(S).cash);
});
test('a question nobody can answer is looked into and reported', () => {
  const { g, t } = ask(S, 'deliver', 'Should we use React or Vue?'); assert.match(t, /report to you by/); const n = g.msgs[who(g, 'deliver').id]?.length || 0; for (let i = 0; i < 10; i++) E.step(g); assert.ok(Object.values(g.msgs).flat().some((m) => /You asked: "Should we use React or Vue\?"/.test(m.t)), String(n));
});
