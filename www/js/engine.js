// Company simulation. Pure logic: no DOM, no storage. The whole game is one
// plain object `g`, so it can be saved as JSON and tested in Node.
import { GRADES, HABITS, FIRST, LAST, RIVALS, CLIENTS, DEPTS, INDUSTRIES, NEW_DEPTS, PROPOSALS, INDUSTRY_EVENTS, PAY_TEXT, CRISES, FN_NAME } from './data.js';

export const VERSION = 1;
const DAY = 864e5;
const WORKDAYS = 21; // working days in a month, for daily bookings

// ---------- small helpers ----------
export function rnd(g) {
  g.rng = (g.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(g.rng ^ (g.rng >>> 15), 1 | g.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (g, a, b) => a + rnd(g) * (b - a);
export const int = (g, a, b) => Math.floor(between(g, a, b + 1));
export const pick = (g, list) => list[Math.floor(rnd(g) * list.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
const nice = (v) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.abs(v) || 1)) - 1)); return Math.round(v / p) * p; };

export function money(v) {
  const a = Math.abs(v), s = v < 0 ? '-$' : '$';
  if (a >= 1e9) return s + (a / 1e9).toFixed(2) + 'B';
  if (a >= 1e6) return s + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M';
  if (a >= 1e4) return s + Math.round(a / 1e3) + 'K';
  return s + Math.round(a).toLocaleString('en-US');
}
export const fullMoney = (v) => (v < 0 ? '-$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');
export const dateText = (ms, opt = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(ms).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opt });
export function addWorkdays(ms, n) {
  for (let i = 0; i < n; i++) { do ms += DAY; while ([0, 6].includes(new Date(ms).getUTCDay())); }
  return ms;
}
export const dueDate = (g, day) => addWorkdays(g.date, Math.max(0, day - g.day));

export const industry = (g) => INDUSTRIES.find((i) => i.id === g.industry);
export const grade = (id) => GRADES.find((x) => x.id === id);
export const dept = (g, id) => g.depts.find((d) => d.id === id);
export const byId = (g, id) => (g.aide.id === id ? g.aide : g.staff.find((s) => s.id === id));
export const first = (s) => s.first;
export const inDept = (g, id) => g.staff.filter((s) => s.dept === id);
export const inFn = (g, fn) => { const ids = g.depts.filter((d) => d.fn === fn).map((d) => d.id); return g.staff.filter((s) => ids.includes(s.dept)); };
export function role(g, id) {
  if (id === 'aide') return { id: 'aide', name: 'Executive Secretary', base: 4200, kind: 'i' };
  for (const d of g.depts) { const r = d.roles.find((x) => x.id === id); if (r) return r; }
  return { id, name: 'Staff', base: 4000, kind: 'i' };
}
export const deptHead = (g, id) => inDept(g, id).find((s) => role(g, s.role).kind !== 'i') || inDept(g, id).sort((a, b) => b.salary - a.salary)[0];
export const roleTitle = (g, s) => (role(g, s.role).kind === 'i' ? grade(s.grade).n + ' ' : '') + role(g, s.role).name;

export function log(g, t, k = 'info', sid = null) {
  g.log.unshift({ d: g.date, t, k, sid });
  if (g.log.length > 160) g.log.length = 160;
}
let quiet = false; // routine replies while staff decide alone do not count as unread
export function say(g, thread, from, t) {
  const m = (g.msgs[thread] ||= []);
  m.push({ f: from, t, d: g.date, n: from === 'me' ? undefined : byId(g, from)?.name });
  if (m.length > 80) m.splice(0, m.length - 80);
  if (from !== 'me' && !quiet) g.unread[thread] = (g.unread[thread] || 0) + 1;
}
function book(g, cat, amount) { // every cash movement goes through here
  g.cash += amount;
  g.m[cat] = (g.m[cat] || 0) + amount;
}

// ---------- people ----------
export const market = (g, s) => role(g, s.role).base * grade(s.grade).pay * industry(g).pay * g.wage * (0.85 + s.skill / 333);
const round50 = (v) => Math.round(v / 50) * 50;

export function makeStaff(g, deptId, roleId, gradeId, opt = {}) {
  const used = new Set(g.staff.flatMap((s) => [s.name, s.first]));
  if (g.aide) used.add(g.aide.first);
  let f, l, n = 0;
  do { f = pick(g, FIRST); l = pick(g, LAST); n++; } while ((used.has(f + ' ' + l) || (used.has(f) && n < 40)) && n < 90);
  const keys = Object.keys(HABITS);
  const h1 = pick(g, keys);
  let h2 = pick(g, keys);
  while (h2 === h1) h2 = pick(g, keys);
  const floor = { intern: 28, junior: 36, mid: 46, senior: 56, exec: 64 }[gradeId];
  const s = {
    id: 's' + g.nid++, name: f + ' ' + l, first: f, dept: deptId, role: roleId, grade: gradeId,
    skill: Math.round(opt.skill ?? between(g, floor, floor + 32)), morale: Math.round(between(g, 58, 78)),
    habits: [h1, h2], joined: g.date, day: g.day, look: [int(g, 0, 5), int(g, 0, 5), int(g, 0, 6)], counters: 0, talk: -99, salary: 0,
  };
  s.salary = round50(market(g, s) * between(g, 0.92, 1.1));
  return s;
}
const has = (s, h) => s.habits.includes(h);
const habitMul = (s, key) => s.habits.reduce((t, h) => t * (HABITS[h][key] ?? 1), 1);
const habitSum = (s, key) => s.habits.reduce((t, h) => t + (HABITS[h][key] ?? 0), 0);
export const output = (s) => grade(s.grade).out * (0.5 + s.skill / 120) * (0.55 + s.morale / 140) * habitMul(s, 'out');
export const replaceValue = (g, s) => s.salary * (2 + s.skill / 24 + (role(g, s.role).kind !== 'i' ? 2 : 0));

// ---------- company numbers ----------
export const power = (g, fn) => sum(inFn(g, fn), output);
export function ratio(g, fn) { // 1 = staffed as well as on day one for this company size
  const b = g.base[fn];
  if (!b) return 1;
  return power(g, fn) / (b * Math.pow(Math.max(1, g.staff.length) / g.head0, 0.8));
}
export const payroll = (g) => sum(g.staff, (s) => s.salary) + g.aide.salary;
export const overhead = (g) => (g.staff.length + 1) * 420 * industry(g).pay * g.wage + g.depts.length * 1500 + (g.loan ? g.loan.pay : 0);
export const monthlyCost = (g) => payroll(g) + overhead(g);
// Hosting, licences, goods: what it costs to serve one dollar of recurring revenue.
export const serviceCost = (g) => (g.pay ? 0.03 + fees(g) / Math.max(1, g.mrr) : 0.18 + industry(g).direct * 0.4);

// ---------- how the company earns ----------
// Fintech earns only the MDR, a percentage of every payment its merchants take, and
// pays interchange and scheme fees out of it. Everybody else earns only from products
// sold and from maintenance contracts on what was sold. g.mrr is the monthly total.
const CHANNELS = [['credit', 'Credit cards', 0.55, 1.9, 1.25], ['debit', 'Debit cards', 0.25, 0.9, 0.45], ['wallet', 'E-wallets and QR', 0.2, 0.8, 0.35]]; // share of volume, MDR %, fees %
export const CATS = { sales: 'Product sales', maint: 'Maintenance contracts', mdr: 'MDR from merchants', fees: 'Interchange and scheme fees', saved: 'Savings and refunds', payroll: 'Salaries', office: 'Rent and overhead', materials: 'Materials and hosting', spending: 'Hiring and investments', tax: 'Tax', recurring: 'Recurring revenue', projects: 'Projects', other: 'Other income' };
const REVENUE = ['sales', 'maint', 'mdr', 'recurring', 'projects', 'other']; // the last three are from older saves
const MDR_START = 1.3, MDR_DEAL = 0.085, MDR_WORK = 0.4; // balance: no money up front, but less work per merchant
const STD = 0.764; // what usually stays from a dollar of revenue, to compare fintech with the rest
const round2 = (v) => Math.round(v * 100) / 100;
export const volume = (g) => sum(g.pay.ch, (c) => c.vol);
export const mdr = (g) => (g.mrr / Math.max(1, volume(g))) * 100;
export const fees = (g) => sum(g.pay.ch, (c) => (c.vol * c.fee) / 100);
export const feeRate = (g) => (fees(g) / Math.max(1, volume(g))) * 100;
export const kept = (g) => g.mrr - fees(g); // MDR a month after interchange and scheme fees
const afterCosts = (g) => g.mrr * (1 - serviceCost(g)); // the same after hosting
export const productSales = (g) => (g.pay ? 0 : g.mrr - g.maint);
const tally = (g) => { if (g.pay) g.mrr = sum(g.pay.ch, (c) => (c.vol * c.mdr) / 100); };
const scale = (g) => (g.pay ? afterCosts(g) / STD : g.mrr); // monthly revenue at a usual margin
const jobs = (g) => (g.pay ? volume(g) * g.pay.unit : g.mrr); // how much daily business needs handling
function openBooks(g, m, work = m) { // m = monthly revenue at a usual margin
  if (industry(g).earns !== 'mdr') { g.mrr = m; g.maint = m * 0.45; g.contracts = Math.round(g.staff.length * 0.4); return; }
  const net = sum(CHANNELS, ([, , s, r, f]) => (s * (r * 0.97 - f)) / 100), vol = (m * STD) / net;
  g.pay = { unit: work / vol, merchants: Math.round(vol / 42000), month: 0, ch: CHANNELS.map(([id, n, s, r, f]) => ({ id, n, vol: vol * s, mdr: r, fee: f, e: r / (r - f), move: 0 })) };
  tally(g);
}
export function grow(g, amount, maint) { // change the monthly revenue: more or fewer merchants, sales or contracts
  if (g.pay) { const f = Math.max(0, 1 + amount / Math.max(1, g.mrr)); for (const c of g.pay.ch) c.vol *= f; g.pay.merchants *= f; return tally(g); }
  if (amount < 0) { const f = Math.max(0, 1 + amount / Math.max(1, g.mrr)); g.mrr *= f; g.maint *= f; return; }
  g.mrr += amount; if (maint) g.maint += amount;
}
// Merchants react to a new MDR over about two months: cheaper brings volume, dearer drives it away.
const reaction = (g, c, rate) => -Math.max(1.2, c.e * (1.25 - g.rep / 200)) * Math.log(rate / c.mdr);
const legal = (c, rate, fee = 0) => clamp(round2(rate), round2(c.fee + fee + 0.05), 6);
export function forecast(g, rates = {}, fee = 0) { // the month once merchants have reacted
  const r = { vol: 0, rev: 0, keep: 0, net: 0 };
  for (const c of g.pay.ch) { const m = rates[c.id] != null ? legal(c, rates[c.id], fee) : c.mdr, v = c.vol * Math.exp(c.move + reaction(g, c, m)); r.vol += v; r.rev += (v * m) / 100; r.keep += (v * (m - c.fee - fee)) / 100; r.net += (v * (m * 0.97 - c.fee - fee)) / 100; }
  return r;
}
export function setRates(g, rates) { for (const c of g.pay.ch) if (rates[c.id] != null) { const m = legal(c, rates[c.id]); c.move += reaction(g, c, m); c.mdr = m; } tally(g); }
export const shiftRates = (g, points) => { const f = Math.max(0.1, (mdr(g) + points) / mdr(g)); return Object.fromEntries(g.pay.ch.map((c) => [c.id, c.mdr * f])); };
export const pc = (v) => v.toFixed(2) + '%';
function terms(g, p) { // what a merchant brings: volume and the MDR it accepts
  const fee = feeRate(g); p.rate = Math.max(round2(fee + 0.12), round2(mdr(g) * between(g, 0.88, 1.05)));
  p.vol = nice((p.price * MDR_DEAL) / ((p.rate - fee) / 100));
  return p;
}
export const worthOf = (g, p) => (p.vol ? `${money(p.vol)} a month at ${pc(p.rate)} MDR` : money(p.price));
export function upgrade(g) { // sessions saved before revenue was split
  if (industry(g).earns === 'mdr') { if (!g.pay) { openBooks(g, g.mrr); for (const p of [...g.projects, ...g.inbox.filter((d) => d.kind === 'deal').map((d) => d.ref.p)]) terms(g, p); } } else if (g.maint == null) openBooks(g, g.mrr);
  return g;
}
export const runway = (g) => g.cash / monthlyCost(g);
export function capacity(g) {
  const lead = 0.85 + 0.15 * clamp(ratio(g, 'lead'), 0, 1.4);
  const it = 0.9 + 0.1 * clamp(ratio(g, 'itsup'), 0, 1.3);
  const up = 0.9 + g.infra / 600;
  const boost = g.boost && g.boost.until > g.day ? 1 + g.boost.v : 1;
  return power(g, 'deliver') * lead * it * up * boost;
}
export function load(g) { // 1 = delivery departments exactly full
  const need = jobs(g) * g.k + sum(g.projects, (p) => (p.effort - p.done) / Math.max(1, (p.due - g.day) / WORKDAYS));
  return need / Math.max(0.01, capacity(g));
}
export const monthSoFar = (g) => { const rev = sum(REVENUE, (k) => g.m[k] || 0); return { rev, cost: rev - Object.values(g.m).reduce((a, b) => a + b, 0) }; };
export const lastMonth = (g) => g.hist[g.hist.length - 1];
export function worth(g) { return Math.max(0, g.cash + scale(g) * 14 * (0.7 + g.rep / 160) - (g.loan ? g.loan.left : 0)); }
export const avgMorale = (g) => (g.staff.length ? sum(g.staff, (s) => s.morale) / g.staff.length : 0);

// ---------- new company ----------
export function newGame(o) {
  const ind = INDUSTRIES.find((i) => i.id === o.industry) || INDUSTRIES[0];
  const g = {
    v: VERSION, id: o.id || 'c1', session: o.session || o.company, opts: { ...o }, company: o.company, owner: o.owner, industry: ind.id, size: o.size || 'medium', mode: o.mode || 'mixed',
    rng: (o.seed ?? 1) | 0, nid: 1, day: 0, date: Date.UTC(2027, 0, 4), cash: 0, mrr: 0, k: 0, rep: 50, brand: 45, prod: 50, secu: 58, infra: 60,
    market: 1, wage: 1, depts: [], staff: [], aide: null, base: {}, head0: 0, projects: [], vac: [], tasks: [], inbox: [], done: [], log: [], msgs: {}, unread: {}, meets: [],
    hist: [], m: {}, auto: {}, stats: {}, cd: {}, recent: [], loan: null, boost: null, freeze: false, confirm: null, over: false,
  };
  for (const d of [...DEPTS, ind.ops]) {
    g.depts.push({ id: d.id, n: d.n, s: d.s, fn: d.fn, grp: d.grp, floor: d.floor, hue: d.hue, site: d.site || 'HQ Tower', pow0: 0,
      roles: d.roles.map((r) => ({ id: r.id, name: r.n, base: r.base, kind: r.kind })) });
    for (const r of d.roles) {
      if (g.size === 'small' && !r.small) continue;
      let start = g.size === 'small' ? r.start.slice(0, 1) : r.start;
      if (g.size === 'large' && r.kind === 'i') start = [...start, ...start.map((x) => (x === 'senior' ? 'mid' : x))];
      for (const gr of start) g.staff.push(makeStaff(g, d.id, r.id, gr));
    }
  }
  g.aide = { ...makeStaff(g, 'exec', 'recp', 'senior', { skill: 82 }), id: 'aide', role: 'aide', habits: ['loyal', 'coffee'], morale: 85, salary: 5200 };
  if (o.secretary) { g.aide.name = o.secretary; g.aide.first = o.secretary.split(' ')[0]; }
  g.head0 = g.staff.length;
  for (const fn of Object.keys(FN_NAME)) { const p = power(g, fn); if (p && fn !== 'rnd') g.base[fn] = p; }
  for (const d of g.depts) d.pow0 = sum(inDept(g, d.id), output);
  const cost = monthlyCost(g);
  g.mrr0 = Math.round(cost * 1.06); openBooks(g, g.mrr0 * (industry(g).earns === 'mdr' ? MDR_START : 1), g.mrr0);
  g.k = (0.74 * capacity(g)) / g.mrr0;
  g.cash = nice(cost * 5);
  setMode(g, g.mode);
  g.hist.push({ d: g.date, rev: 0, cost: 0, profit: 0, cash: g.cash, mrr: g.mrr, head: g.staff.length });
  for (let i = 0; i < 2; i++) { const p = makeProject(g, { price: g.mrr0 * between(g, 0.15, 0.3) }); p.done = p.effort * between(g, 0.2, 0.5); g.projects.push(p); }
  log(g, `${g.company} opens its doors with ${g.staff.length} people.`, 'good');
  say(g, 'aide', 'aide', `Good morning, ${g.owner}. I am ${g.aide.first}, your secretary. The whole team is at their desks. Press play when you are ready, or ask me "what should I do?" at any time.`);
  dealProposal(g);
  return g;
}

// ---------- who decides ----------
export const allRoles = (g) => g.depts.flatMap((d) => d.roles.map((r) => ({ ...r, dept: d.id })));
export function setMode(g, mode) {
  g.mode = mode;
  for (const r of allRoles(g)) g.auto[r.id] = mode === 'auto' ? true : mode === 'manual' ? false : r.kind === 'i';
}
export function setAuto(g, roleIds, on) { // switching on also settles what is already waiting
  for (const id of roleIds) g.auto[id] = !!on;
  if (!on) return [];
  return g.inbox.filter((d) => roleIds.includes(d.role)).map((d) => decide(g, d.id, bestOption(g, d), { by: 'auto' })).filter(Boolean);
}
const actor = (g, fn, prefer = []) => {
  for (const id of prefer) { const s = g.staff.find((x) => x.role === id); if (s) return s; }
  const pool = inFn(g, fn).filter((s) => s.grade !== 'intern');
  return pool.length ? pick(g, pool) : null;
};

// Rough 12-month value of an effect, in dollars. Used for the hint on each
// option and by staff who decide on their own.
export function value(g, fx) {
  const M = scale(g);
  let v = (fx.cash || 0) + (fx.mrrp || 0) * M * 9 + (fx.mrr || 0) * 9 + (fx.rep || 0) * 0.02 * M + (fx.brand || 0) * 0.012 * M + (fx.morale || 0) * 0.014 * M
    + (fx.mdept || 0) * 0.002 * M + (fx.prod || 0) * 0.018 * M + (fx.secu || 0) * 0.006 * M + (fx.infra || 0) * 0.007 * M + (fx.skill || 0) * 0.03 * M;
  if (g.pay && (fx.mdr || fx.fee)) v += ((forecast(g, fx.mdr ? shiftRates(g, fx.mdr) : {}, fx.fee || 0).net - forecast(g).net) * 9) / STD;
  if (fx.boost) v += fx.boost * M * 0.9 * clamp((load(g) - 0.9) * 4, 0, 1.4);
  if (fx.win || fx.lose) v += fx.p * value(g, fx.win || {}) + (1 - fx.p) * value(g, fx.lose || {});
  return v;
}
export const costOf = (opt) => Math.max(0, -(opt.cash || 0));

export function bestOption(g, d) {
  const reserve = monthlyCost(g) * 0.8;
  let best = -1, ev = -Infinity;
  d.opts.forEach((o, i) => {
    if (d.ordered && o.no) return;
    const c = costOf(o);
    if (c && g.cash - c < reserve && !d.crisis && !d.ordered) return;
    if (o.ev > ev) { ev = o.ev; best = i; }
  });
  return best < 0 ? d.opts.length - 1 : best;
}

function raise(g, d) {
  d.id = 'd' + g.nid++;
  d.day = g.day;
  d.due = g.day + (d.days || 7);
  for (const o of d.opts) o.ev = Math.round(o.ev ?? value(g, o));
  if (g.auto[d.role] && d.role) { g.inbox.push(d); return decide(g, d.id, bestOption(g, d), { by: 'auto' }); }
  g.inbox.push(d);
  return null;
}

const fill = (g, t) => t.replace('{product}', industry(g).product).replace('{client}', () => pick(g, CLIENTS)).replace('{rival}', () => pick(g, RIVALS));
function resolve(g, fx) { // turn cost shares into dollars at the moment of the proposal
  const { c, gain, win, lose, ...rest } = fx;
  const base = monthlyCost(g);
  if (c || gain) rest.cash = nice(((gain || 0) - (c || 0)) * base);
  if (win || lose) { rest.p = fx.p; rest.win = resolve(g, win || {}); rest.lose = resolve(g, lose || {}); }
  return rest;
}
export function propose(g, tpl, by, extra = {}) {
  if (g.pay) tpl = PAY_TEXT[tpl.id] || tpl;
  return raise(g, { kind: 'idea', tpl: tpl.id, title: fill(g, tpl.t), body: fill(g, tpl.d), from: by ? by.id : 'aide', role: by ? by.role : null, dept: by ? by.dept : null, opts: tpl.opts.map((x) => resolve(g, x)), ...extra });
}

// ---------- effects ----------
const SOLD = ['collect', 'i-sale', 'i-season', 'i-hit', 'i-land']; // cash from these is product income, the rest is money saved
const STATS = { rep: 'reputation', brand: 'brand', prod: 'quality', secu: 'security', infra: 'uptime' };
export function applyFx(g, fx, d) {
  const out = [];
  if (fx.cash) { book(g, fx.cash < 0 ? 'spending' : SOLD.includes(d?.tpl) && !g.pay ? 'sales' : 'saved', fx.cash); out.push((fx.cash > 0 ? '+' : '') + money(fx.cash) + ' cash'); }
  const m = Math.round((fx.mrrp || 0) * g.mrr + (fx.mrr || 0));
  if (m) { grow(g, m); out.push((m > 0 ? '+' : '') + money(m) + (g.pay ? ' monthly MDR revenue' : ' monthly revenue')); }
  if (g.pay && fx.fee) { for (const c of g.pay.ch) c.fee = round2(c.fee + fx.fee); out.push(`scheme fees ${fx.fee > 0 ? '+' : ''}${fx.fee} points`); }
  if (g.pay && fx.mdr) { setRates(g, shiftRates(g, fx.mdr)); out.push(`average MDR now ${pc(mdr(g))}`); }
  for (const k in STATS) if (fx[k]) { g[k] = clamp(g[k] + fx[k], 0, 100); out.push((fx[k] > 0 ? '+' : '') + fx[k] + ' ' + STATS[k]); }
  if (fx.morale) { for (const s of g.staff) s.morale = clamp(s.morale + fx.morale, 0, 100); out.push((fx.morale > 0 ? '+' : '') + fx.morale + ' morale'); }
  if (fx.mdept && d) { for (const s of inDept(g, d.dept)) s.morale = clamp(s.morale + fx.mdept, 0, 100); out.push((fx.mdept > 0 ? '+' : '') + fx.mdept + ' department morale'); }
  if (fx.skill) { for (const s of g.staff) s.skill = clamp(s.skill + fx.skill, 0, 100); out.push('+' + fx.skill + ' skill'); }
  if (fx.boost) { g.boost = { until: g.day + 21, v: fx.boost }; out.push(`+${Math.round(fx.boost * 100)}% delivery speed for a month`); }
  if (fx.win || fx.lose) {
    const won = rnd(g) < fx.p;
    out.unshift(won ? 'It worked' : 'It did not work out');
    out.push(...applyFx(g, (won ? fx.win : fx.lose) || {}, d));
  }
  if (fx.act) { const r = ACTS[fx.act](g, d, fx); if (r) out.push(r); }
  return out;
}

export function decide(g, id, choice, extra = {}) {
  const i = g.inbox.findIndex((d) => d.id === id);
  if (i < 0) return null;
  const d = g.inbox[i];
  const opt = choice === 'custom' ? { l: `Offer ${fullMoney(extra.amount)}${extra.promote ? ' and a promotion' : ''}`, act: 'counter', amount: extra.amount, promote: !!extra.promote, ev: 0 } : d.opts[choice];
  if (!opt) return null;
  g.inbox.splice(i, 1);
  const was = quiet; quiet = quiet || extra.by === 'auto';
  const out = applyFx(g, opt, d);
  quiet = was;
  const by = extra.by === 'auto' ? role(g, d.role).name : 'You';
  const entry = { d: g.date, title: d.title, by, choice: opt.l, out: out.join(', ') || 'No change', ev: opt.ev, auto: extra.by === 'auto' };
  g.done.unshift(entry);
  if (g.done.length > 120) g.done.length = 120;
  if (d.role) { const st = (g.stats[d.role] ||= { n: 0, ev: 0 }); st.n++; st.ev += opt.ev || 0; }
  flush();
  return entry;
}

// ---------- special decisions ----------
export function levelUp(g, s) {
  const i = GRADES.findIndex((x) => x.id === s.grade);
  if (i >= GRADES.length - 1) return false;
  s.grade = GRADES[i + 1].id;
  return true;
}
export function leave(g, s, why, bad = true) {
  g.staff = g.staff.filter((x) => x.id !== s.id);
  g.inbox = g.inbox.filter((d) => d.ref?.sid !== s.id);
  for (const d of g.inbox) if (d.from === s.id) d.from = 'aide';
  for (const t of g.tasks) if (t.sid === s.id) t.sid = 'aide';
  log(g, `${s.name}, ${roleTitle(g, s)}, ${why}.`, bad ? 'bad' : 'info');
  const r = role(g, s.role);
  if (r.kind !== 'i' && dept(g, s.dept)) replaceHead(g, s, r);
}
function replaceHead(g, old, r) {
  const d = dept(g, old.dept);
  const best = inDept(g, d.id).filter((s) => role(g, s.role).kind === 'i' && s.grade !== 'intern').sort((a, b) => b.skill + b.morale / 3 - a.skill - a.morale / 3)[0];
  const by = actor(g, 'hr', ['hrm', 'chro', 'rec']);
  const opts = [];
  if (best) opts.push({ l: `Promote ${best.name}`, act: 'fillHead', sid: best.id, ev: scale(g) * 0.12 + best.skill * 60 });
  opts.push({ l: 'Hire from outside', act: 'openHead', ev: scale(g) * 0.1 });
  opts.push({ l: 'Leave the seat empty', no: true, ev: 0 });
  raise(g, { kind: 'head', title: `Who becomes ${r.name}?`, body: `${old.name} has left ${d.n}. The department needs somebody in charge.`, from: by ? by.id : 'aide', role: by ? by.role : null, dept: d.id, ref: { role: r.id, grade: old.grade }, opts, days: 9 });
}
export function stayChance(g, s, ref, amount, promote) {
  const greed = habitMul(s, 'money');
  let x = ((amount - ref.offer) / ref.offer) * 9 * greed + (s.morale - 52) / 26 + habitSum(s, 'loyal') - s.counters * 0.45 + (ref.plea ? 0.45 : 0) + 0.25;
  if (promote) x += 0.55 + habitSum(s, 'title');
  if (ref.burnout) x -= 0.5;
  return 1 / (1 + Math.exp(-x * 1.6));
}
export const chanceWord = (p) => (p > 0.75 ? 'very likely to stay' : p > 0.55 ? 'likely to stay' : p > 0.4 ? 'could go either way' : p > 0.2 ? 'probably leaving' : 'almost certainly leaving');

export function resignation(g, s, opt = {}) {
  if (g.inbox.some((d) => d.kind === 'resign' && d.ref.sid === s.id)) return null;
  const by = actor(g, 'hr', ['hrbp', 'hrm', 'chro', 'rec']);
  const ref = opt.ref || { sid: s.id, offer: round50(s.salary * between(g, 1.1, 1.38) * (opt.burnout ? 0.92 : 1)), rival: pick(g, RIVALS), round: 1, burnout: !!opt.burnout };
  const val = replaceValue(g, s);
  const mk = (l, amount, promote) => ({ l, act: 'counter', amount, promote, ev: stayChance(g, s, ref, amount, promote) * (val - Math.max(0, amount - s.salary) * 12) });
  const canUp = s.grade !== 'exec' && role(g, s.role).kind === 'i';
  const opts = [mk(`Match it: ${fullMoney(ref.offer)}`, ref.offer), mk(`Beat it: ${fullMoney(round50(ref.offer * 1.1))}`, round50(ref.offer * 1.1))];
  if (canUp) opts.push(mk(`Match it and promote`, ref.offer, true));
  opts.push({ l: 'Wish them well', act: 'letGo', no: true, ev: 0 });
  const why = ref.burnout ? `${s.name} is worn out and wants to leave for ${ref.rival}, which offers ${fullMoney(ref.offer)} a month.` : `${ref.rival} offered ${s.name} ${fullMoney(ref.offer)} a month. They earn ${fullMoney(s.salary)} here.`;
  if (ref.round === 1) say(g, s.id, s.id, ref.burnout ? `I am exhausted, ${g.owner}. ${ref.rival} made me an offer and I think I need a fresh start.` : `I wanted to tell you in person: ${ref.rival} has offered me ${fullMoney(ref.offer)} a month. I am seriously thinking about it.`);
  return raise(g, { kind: 'resign', title: ref.round === 1 ? `${s.name} wants to resign` : `${s.name} turned down the offer`, body: (ref.round === 1 ? why : opt.reply + ' This is the last chance to change their mind.') + ` ${roleTitle(g, s)}, skill ${Math.round(s.skill)}, morale ${Math.round(s.morale)}.`, from: by ? by.id : 'aide', role: by ? by.role : null, dept: s.dept, ref, opts, days: 5 });
}

function makeProject(g, o) {
  const days = o.days || int(g, 25, 60);
  const p = { id: 'p' + g.nid++, n: o.n || pick(g, industry(g).jobs), client: o.client || pick(g, CLIENTS), price: nice(o.price), effort: o.price * g.k * (g.pay ? MDR_WORK : 1) * (o.hard || between(g, 0.85, 1.2)), done: 0, due: g.day + days, late: false };
  return g.pay ? terms(g, p) : p;
}
const merchantNet = (g, p) => (p.vol * (p.rate * 0.97 - feeRate(g))) / 100; // a month
export function dealProposal(g) {
  const p = makeProject(g, { price: Math.max(scale(g), monthlyCost(g) * 0.4) * between(g, 0.1, 0.38) });
  const by = actor(g, 'sales') || actor(g, 'lead');
  const L = load(g) + (p.effort / Math.max(1, (p.due - g.day) / WORKDAYS)) / Math.max(0.01, capacity(g));
  const base = g.pay ? (merchantNet(g, p) * 9) / STD - p.price * industry(g).direct : p.price * (1 - industry(g).direct) + p.price * 0.05 * 9;
  const strain = Math.max(0, L - 1.08) * p.price * 2.6 + Math.max(0, L - 1.08) * scale(g) * 0.5;
  const state = L > 1.25 ? 'Our delivery teams are already overloaded.' : L > 1 ? 'It will be tight for the delivery teams.' : 'We have room for it.';
  raise(g, { kind: 'deal', title: `${p.n} for ${p.client}`, body: `${g.pay ? `They take ${money(p.vol)} in payments a month and would pay an MDR of ${pc(p.rate)}. Our average is ${pc(mdr(g))}. That is ${money((p.vol * p.rate) / 100)} a month, and we keep ${money((p.vol * (p.rate - feeRate(g))) / 100)} after interchange and scheme fees. Go-live by` : `A product sale worth ${money(p.price)}, plus about ${money(p.price * 0.05)} a month in maintenance afterwards. Due`} ${dateText(dueDate(g, p.due), { day: 'numeric', month: 'short' })}. Workload after signing: ${Math.round(L * 100)}%. ${state}`, from: by ? by.id : 'aide', role: by ? by.role : null, dept: by ? by.dept : null, ref: { p },
    opts: [{ l: g.pay ? `Sign at ${pc(p.rate)} MDR` : 'Sign the contract', act: 'sign', ev: base - strain }, { l: g.pay ? `Ask for ${pc(round2(p.rate * 1.06))} MDR` : 'Ask for 15% more', act: 'haggle', ev: (base * 1.15 - strain) * (0.4 + g.rep / 400) }, { l: 'Turn it down', no: true, ev: 0 }], days: 6 });
}

export function openVacancy(g, deptId, roleId, gradeId, opt = {}) {
  const wait = Math.max(1, Math.round(int(g, 3, 6) / clamp(ratio(g, 'hr'), 0.5, 1.6)));
  const v = { id: 'v' + g.nid++, dept: deptId, role: roleId, grade: gradeId, ready: g.day + (opt.wait ?? wait), ordered: !!opt.ordered };
  g.vac.push(v);
  return v;
}
function hireValue(g, d, s) {
  const pay = (s.salary + 420) * 12;
  if (d.fn === 'deliver') {
    const cap = capacity(g), add = output(s) * (cap / Math.max(0.01, power(g, 'deliver')));
    return (Math.min(Math.max(0, load(g) * cap - cap * 0.95), add) / g.k) * 12 * 0.55 - pay;
  }
  if (!g.base[d.fn]) return scale(g) * 0.004 * s.skill - pay * 0.5;
  const gain = output(s) / (g.base[d.fn] * Math.pow(g.staff.length / g.head0, 0.8));
  return Math.min(gain, Math.max(0, 1.08 - ratio(g, d.fn))) * scale(g) * 12 * 0.25 - pay;
}
function shortlist(g, v) {
  const d = dept(g, v.dept);
  if (!d) return;
  const by = actor(g, 'hr', ['rec', 'hrm', 'chro', 'hrbp']);
  const r = role(g, v.role);
  const people = [0, 1, 2].map(() => makeStaff(g, v.dept, v.role, v.grade));
  const hv = people.map((s) => hireValue(g, d, s) + s.skill * s.salary * 0.03);
  raise(g, { kind: 'hire', title: `Hire a ${r.kind === 'i' ? grade(v.grade).n + ' ' : ''}${r.name}`, body: `Three people for ${d.n}. One habit came up in each interview, the rest you will find out later.`, from: by ? by.id : 'aide', role: by ? by.role : null, dept: v.dept, ordered: v.ordered, ref: { people, v },
    opts: [...people.map((s, i) => ({ l: `${s.name}, ${fullMoney(s.salary)}/month`, act: 'hire', i, ev: hv[i] })), { l: 'Nobody for now', act: 'noHire', no: true, ev: 0 }], days: 8 });
}

const ACTS = {
  sign(g, d) { const p = d.ref.p; g.projects.push(p); if (p.vol) { log(g, `Signed ${p.client} for ${p.n}: ${worthOf(g, p)}.`, 'good'); return `They go live by ${dateText(dueDate(g, p.due), { day: 'numeric', month: 'short' })}`; } const up = Math.round(p.price * 0.3); book(g, 'sales', up); log(g, `Signed ${p.n} for ${p.client}, worth ${money(p.price)}.`, 'good'); return `${money(up)} paid up front`; },
  haggle(g, d) {
    if (rnd(g) < 0.4 + g.rep / 400) { const p = d.ref.p; if (p.vol) p.rate = round2(p.rate * 1.06); else p.price = nice(p.price * 1.15); return 'They agreed to pay more, ' + ACTS.sign(g, d); }
    log(g, `${d.ref.p.client} walked away from the price talks.`, 'bad'); return 'They walked away';
  },
  hire(g, d, fx) {
    const s = d.ref.people[fx.i]; s.joined = g.date; s.day = g.day; s.morale = 74; g.staff.push(s);
    book(g, 'spending', -Math.round(s.salary * 0.4));
    log(g, `${s.name} joins ${dept(g, s.dept)?.n} as ${roleTitle(g, s)}.`, 'hr', s.id);
    say(g, s.id, s.id, `Thank you for having me, ${g.owner}. I am happy to be here at ${g.company}.`);
    return `${s.name} joined`;
  },
  noHire(g, d) { g.cd['hire:' + d.dept] = g.day + 30; return 'Vacancy closed'; },
  counter(g, d, fx) {
    const s = byId(g, d.ref.sid); if (!s) return '';
    const p = stayChance(g, s, d.ref, fx.amount, fx.promote);
    if (rnd(g) < p) {
      s.salary = Math.max(s.salary, round50(fx.amount)); if (fx.promote) levelUp(g, s);
      s.counters++; s.morale = clamp(s.morale + 12, 45, 100); s.safe = g.day + 90;
      say(g, s.id, s.id, pick(g, [`I will stay. Thank you for fighting for me, ${g.owner}.`, 'That means a lot. I have told them no.', 'You convinced me. Let us get back to work.']));
      log(g, `${s.name} accepted the counter-offer and stays.`, 'good', s.id);
      return `${s.name} stays for ${fullMoney(s.salary)} a month`;
    }
    const reply = d.ref.burnout ? 'It is not about the money, I need a rest.' : has(s, 'ambitious') && !fx.promote ? 'The money is fine, but there I get a bigger role.' : fx.amount < d.ref.offer ? 'Thank you, but their offer is still higher.' : 'It is a kind offer. I am still leaning towards the change.';
    say(g, s.id, s.id, reply);
    if (d.ref.round < 2) { const next = { ...d.ref, round: 2 }; LATER.push(() => resignation(g, s, { ref: next, reply })); return `${s.name} said no: "${reply}"`; }
    leave(g, s, `left for ${d.ref.rival}`);
    return `${s.name} left for ${d.ref.rival}`;
  },
  letGo(g, d) { const s = byId(g, d.ref.sid); if (!s) return ''; say(g, s.id, s.id, `Thank you for everything, ${g.owner}. I learned a lot here.`); leave(g, s, `left for ${d.ref.rival}`); return `${s.name} left on good terms`; },
  payRise(g, d, fx) { const s = byId(g, d.ref.sid); if (!s) return ''; giveRaise(g, s, fx.pct); if (fx.up) levelUp(g, s); say(g, s.id, s.id, fx.up ? 'A promotion! Thank you, I will not let you down.' : 'Thank you for the raise. I really appreciate it.'); return `${s.name} now earns ${fullMoney(s.salary)}`; },
  noRise(g, d) { const s = byId(g, d.ref.sid); if (!s) return ''; s.morale = clamp(s.morale - 13, 0, 100); say(g, s.id, s.id, 'I understand. I am disappointed, but thank you for being direct.'); return `${s.name} is disappointed`; },
  fillHead(g, d, fx) { const s = byId(g, fx.sid); if (!s) return ACTS.openHead(g, d); const was = s.dept; s.role = d.ref.role; s.dept = d.dept || was; if (['intern', 'junior', 'mid'].includes(s.grade)) s.grade = 'senior'; if (role(g, s.role).kind === 'c') s.grade = 'exec'; s.salary = Math.max(round50(s.salary * 1.15), round50(market(g, s) * 0.92)); s.morale = clamp(s.morale + 15, 0, 100); log(g, `${s.name} is promoted to ${role(g, s.role).name}.`, 'good', s.id); return `${s.name} takes over`; },
  openHead(g, d) { openVacancy(g, d.dept, d.ref.role, d.ref.grade, { ordered: true }); return 'Search started'; },
  loan(g, d, fx) { const total = fx.amount; g.loan = { left: total, pay: Math.round(total / 24 + total * 0.007) }; g.cash += total; log(g, `Bank loan of ${money(total)} received.`, 'money'); return `${money(total)} loan, ${money(g.loan.pay)} a month for 24 months`; },
  layoff(g, d, fx) {
    const list = g.staff.filter((s) => role(g, s.role).kind === 'i').sort((a, b) => output(a) / a.salary - output(b) / b.salary).slice(0, fx.n);
    for (const s of list) { book(g, 'spending', -Math.round(s.salary * 1.5)); leave(g, s, 'was let go in the cost cut'); }
    for (const s of g.staff) s.morale = clamp(s.morale - 9, 0, 100);
    return `${list.length} people left`;
  },
  crunch(g, d) { const p = g.projects.find((x) => x.id === d.ref.pid); g.boost = { until: g.day + 15, v: 0.18 }; for (const s of inFn(g, 'deliver')) s.morale = clamp(s.morale - (has(s, 'family') ? 10 : 6), 0, 100); return p ? `Overtime for ${p.n}` : 'Overtime started'; },
  extend(g, d) { const p = g.projects.find((x) => x.id === d.ref.pid); if (!p) return ''; p.due += 15; if (p.vol) p.vol = nice(p.vol * 0.94); else p.price = nice(p.price * 0.94); return p.vol ? `${p.client} waits three more weeks and sends 6% less volume` : `${p.client} accepts three more weeks for 6% off`; },
  review(g, d, fx) { for (const s of g.staff) giveRaise(g, s, fx.pct, true); return `Everybody gets ${fx.pct}% more`; },
};
// Follow-up decisions are queued so that one decision never edits the inbox
// while another is still being applied.
const LATER = [];
function flush() { while (LATER.length) LATER.shift()(); }

export function giveRaise(g, s, pct, quiet) {
  s.salary = round50(s.salary * (1 + pct / 100));
  s.morale = clamp(s.morale + clamp(pct * 1.1, 0, 16), 0, 100);
  if (!quiet) log(g, `${s.name} gets a ${pct}% raise.`, 'hr', s.id);
}

// ---------- orders from the owner ----------
export function dismiss(g, s) {
  const pay = Math.round(s.salary * 1.5);
  book(g, 'spending', -pay);
  for (const x of inDept(g, s.dept)) x.morale = clamp(x.morale - 5, 0, 100);
  leave(g, s, 'was let go');
  return pay;
}
export function transfer(g, s, deptId) {
  const d = dept(g, deptId);
  const r = d.roles.find((x) => x.kind === 'i') || d.roles[0];
  s.dept = d.id; s.role = r.id; s.skill = clamp(s.skill - 6, 10, 100);
  log(g, `${s.name} moves to ${d.n} as ${roleTitle(g, s)}.`, 'hr', s.id);
}
export function bonus(g, list, each) {
  book(g, 'spending', -Math.round(each * list.length));
  for (const s of list) s.morale = clamp(s.morale + clamp((each / s.salary) * 18, 2, 16) * (has(s, 'money') ? 1.4 : 1), 0, 100);
}
export function spend(g, amount) { book(g, 'spending', -Math.round(amount)); }
export function takeLoan(g, amount) { return ACTS.loan(g, null, { amount: nice(amount) }); }
export function templateFor(name) { return NEW_DEPTS.find((x) => x.re.test(name)); }
export function suggestDept(g) { return NEW_DEPTS.find((x) => x.n && !g.depts.some((d) => d.n === x.n)); }
const titleCase = (s) => s.trim().replace(/\s+/g, ' ').split(' ').map((w) => (/^(ai|it|hr|pr|vr|ar|r&d|qa|ux|esg|seo)$/i.test(w) ? w.toUpperCase() : /^(and|of|for|the|&)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1))).join(' ');

export function createDept(g, rawName) { // opens now, with a head on the first day
  const name = titleCase(rawName).slice(0, 34);
  const same = g.depts.find((d) => d.n.toLowerCase() === name.toLowerCase() || d.s.toLowerCase() === name.toLowerCase());
  if (same) return { exists: same };
  const tpl = templateFor(name);
  const id = 'x' + g.nid++;
  const floor = Math.floor(g.depts.filter((d) => d.custom).length / 2) + 1;
  const d = { id, n: name, s: name.length > 14 ? name.slice(0, 13).trim() + '.' : name, fn: tpl.fn, grp: 'New departments', floor, hue: (g.nid * 47) % 360, site: 'West Wing', custom: true, pow0: 0,
    roles: [{ id: id + 'h', name: 'Head of ' + name, base: 6000, kind: 'm' }, ...tpl.roles.map(([n, base], i) => ({ id: id + i, name: tpl.n ? n : `${name} ${n}`, base, kind: 'i' }))] };
  g.depts.push(d);
  for (const r of d.roles) g.auto[r.id] = g.mode === 'auto' ? true : g.mode === 'manual' ? false : r.kind === 'i';
  const head = makeStaff(g, id, id + 'h', 'senior', { skill: int(g, 66, 90) });
  g.staff.push(head);
  d.pow0 = output(head);
  for (const r of d.roles.slice(1)) openVacancy(g, id, r.id, pick(g, ['junior', 'mid', 'mid']), { ordered: true });
  log(g, `New department: ${name}. ${head.name} is in charge.`, 'good', head.id);
  say(g, head.id, head.id, `Good to meet you, ${g.owner}. I am setting up ${name} on floor ${floor} of the West Wing. Two more people are being recruited.`);
  return { dept: d, head };
}
export function closeDept(g, d) {
  const list = inDept(g, d.id);
  const pay = sum(list, (s) => s.salary * 1.5);
  book(g, 'spending', -Math.round(pay));
  g.depts = g.depts.filter((x) => x.id !== d.id);
  g.vac = g.vac.filter((v) => v.dept !== d.id);
  g.inbox = g.inbox.filter((x) => x.dept !== d.id);
  for (const s of list) leave(g, s, `left when ${d.n} closed`);
  delete g.cd['hire:' + d.id];
  for (const s of g.staff) s.morale = clamp(s.morale - 4, 0, 100);
  return { n: list.length, pay };
}

// ---------- time ----------
export function step(g) {
  if (g.over) return { stop: 'over' };
  const due = g.inbox.find((d) => d.due <= g.day);
  if (due) return { stop: 'due', id: due.id }; // time never decides for the owner
  const month = new Date(g.date).getUTCMonth();
  g.day++;
  g.date = addWorkdays(g.date, 1);
  if (new Date(g.date).getUTCMonth() !== month) closeMonth(g);
  workday(g);
  const leads = 3.4 * Math.pow(Math.max(0.1, ratio(g, 'sales')), 0.7) * (0.5 + g.rep / 100) * (0.7 + g.brand / 150) * g.market;
  if (rnd(g) < leads / WORKDAYS) dealProposal(g);
  if (rnd(g) < 0.18) randomProposal(g);
  for (const v of g.vac.filter((x) => x.ready <= g.day)) { g.vac = g.vac.filter((x) => x !== v); shortlist(g, v); }
  for (const t of g.tasks.filter((x) => x.due <= g.day)) finishTask(g, t);
  if (g.day % 5 === 0) weekly(g);
  flush();
  if (g.cash < -2 * monthlyCost(g)) { g.over = true; log(g, `${g.company} ran out of money and closed.`, 'bad'); }
  return { stop: null };
}

function workday(g) {
  if (g.pay) {
    for (const c of g.pay.ch) if (c.move) { const s = Math.abs(c.move) < 0.001 ? c.move : c.move * 0.06; c.vol *= Math.exp(s); c.move -= s; }
    tally(g); g.pay.month += volume(g) / WORKDAYS;
    book(g, 'mdr', g.mrr / WORKDAYS); book(g, 'fees', -fees(g) / WORKDAYS); book(g, 'materials', (-g.mrr * 0.03) / WORKDAYS);
  } else {
    book(g, 'sales', productSales(g) / WORKDAYS); book(g, 'maint', g.maint / WORKDAYS);
    book(g, 'materials', (-g.mrr * serviceCost(g)) / WORKDAYS);
  }
  book(g, 'payroll', -payroll(g) / WORKDAYS);
  book(g, 'office', -overhead(g) / WORKDAYS);
  let free = (capacity(g) - jobs(g) * g.k) / WORKDAYS;
  if (free < 0) g.rep = clamp(g.rep - 0.04, 0, 100);
  free = Math.max(0.02 * capacity(g) / WORKDAYS, free);
  for (const p of [...g.projects].sort((a, b) => a.due - b.due)) {
    if (free <= 0) break;
    const w = Math.min(free, p.effort / 9, p.effort - p.done);
    p.done += w; free -= w;
    book(g, 'materials', -(w / p.effort) * p.price * industry(g).direct);
    if (p.effort - p.done < p.effort * 0.001) finishProject(g, p);
  }
  for (const p of g.projects) {
    if (p.due < g.day && !p.late) { p.late = true; g.rep = clamp(g.rep - 1.5, 0, 100); if (p.vol) p.vol = nice(p.vol * 0.93); else p.price = nice(p.price * 0.93); log(g, `${p.n} for ${p.client} is late. ${p.vol ? 'They gave 7% of their payments to another processor.' : 'The client cut the price by 7%.'}`, 'bad'); }
    const left = p.due - g.day;
    if (left === 8 && !p.late && (p.effort - p.done) / Math.max(0.001, capacity(g) / WORKDAYS - (jobs(g) * g.k) / WORKDAYS) > left * 1.1) lateWarning(g, p);
  }
  // Slow-moving numbers drift towards what the departments can sustain.
  const drift = (k, to, sp) => { g[k] = clamp(g[k] + (to - g[k]) * sp, 0, 100); };
  drift('infra', 28 + 32 * Math.min(1.7, ratio(g, 'infra')), 0.008);
  drift('secu', 26 + 32 * Math.min(1.7, ratio(g, 'security')), 0.008);
  const qa = dept(g, 'qa') ? clamp(sum(inDept(g, 'qa'), output) / Math.max(0.1, dept(g, 'qa').pow0), 0, 1.8) : 0;
  drift('prod', 34 + 14 * qa + (avgMorale(g) - 60) * 0.2 + Math.min(16, power(g, 'rnd') * 2.2), 0.008);
  drift('brand', 24 + 22 * Math.min(1.8, ratio(g, 'marketing')), 0.006);
}
function lateWarning(g, p) {
  const by = actor(g, 'deliver', ['pm', 'pmm', 'sm']);
  raise(g, { kind: 'late', title: `${p.n} may miss its deadline`, body: `${p.client} expects delivery in 8 working days and we are ${Math.round((p.done / p.effort) * 100)}% done.`, from: by ? by.id : 'aide', role: by ? by.role : null, dept: by ? by.dept : null, ref: { pid: p.id },
    opts: [{ l: 'Overtime for three weeks', act: 'crunch', ev: p.price * 0.12 - scale(g) * 0.012 }, { l: p.vol ? 'Ask for more time, 6% less volume' : 'Ask for more time, 6% off', act: 'extend', ev: p.price * 0.03 }, { l: 'Carry on as planned', no: true, ev: 0 }], days: 3 });
}
function finishProject(g, p) {
  g.projects = g.projects.filter((x) => x !== p);
  if (!p.vol) book(g, 'sales', p.price * 0.7);
  const good = rnd(g) < 0.45 + g.prod / 180 - (p.late ? 0.3 : 0);
  const add = p.price * between(g, 0.035, 0.07) * (good ? 1.3 : 0.6) * (p.late ? 0.5 : 1);
  g.rep = clamp(g.rep + (good ? 1.4 : -0.6), 0, 100);
  if (p.vol) {
    const all = volume(g), v = p.vol * (good ? 1.1 : 0.85), f = p.rate / mdr(g);
    for (const c of g.pay.ch) { const x = (v * c.vol) / Math.max(1, all); c.mdr = Math.max(c.fee + 0.02, (c.mdr * c.vol + c.mdr * f * x) / (c.vol + x || 1)); c.vol += x; }
    g.pay.merchants += v / 60000; tally(g);
    log(g, `${p.client} is live with ${p.n}: about ${money(v)} in payments a month at ${pc(p.rate)} MDR.`, 'good'); return;
  }
  grow(g, add, true); g.contracts++;
  log(g, `Delivered ${p.n} to ${p.client}: ${money(p.price * 0.7)} paid, plus maintenance for ${money(add)} a month${good ? '. They are delighted' : ''}.`, 'good');
}
function randomProposal(g) {
  const fns = [...new Set(g.depts.map((d) => d.fn))].filter((f) => PROPOSALS[f]);
  const special = rnd(g) < 0.12;
  const fn = pick(g, fns);
  const pool = (special ? INDUSTRY_EVENTS[g.industry] : PROPOSALS[fn]).filter((t) => !g.recent.includes(t.id));
  const by = special ? actor(g, 'lead', [pick(g, ['ceo', 'opsm', 'coo'])]) : actor(g, fn);
  if (!pool.length || !by) return;
  const t = pick(g, pool);
  g.recent.push(t.id);
  if (g.recent.length > 34) g.recent.shift();
  propose(g, t, by, t.id === 'suit' || t.id === 'i-audit' ? { crisis: true } : {});
}

function weekly(g) {
  const vol = industry(g).vol;
  g.market = clamp(g.market + between(g, -vol, vol) * 0.5 + (1 - g.market) * 0.06, 0.65, 1.35);
  const L = load(g), care = clamp(ratio(g, 'hr'), 0, 1.5) - 1, office = clamp(ratio(g, 'admin'), 0, 1.5) - 1;
  for (const d of g.depts) {
    const list = inDept(g, d.id), team = clamp(sum(list, (s) => habitSum(s, 'team')), -4, 5), grow = sum(list, (s) => habitSum(s, 'grow'));
    for (const s of list) {
      const target = 64 + clamp(s.salary / market(g, s) - 1, -0.4, 0.4) * 60 + care * 7 + office * 4 + team + habitSum(s, 'mood') - (d.fn === 'deliver' ? Math.max(0, L - 1.05) * 28 : 0);
      s.morale = clamp(s.morale + (target - s.morale) * 0.07 + between(g, -1.6, 1.6), 0, 100);
      s.skill = clamp(s.skill + (s.grade === 'intern' || s.grade === 'junior' ? 0.2 : 0.06) * (1 + Math.min(1, grow * 0.4)), 0, 100);
    }
  }
  for (const s of [...g.staff]) { // other companies call
    if (g.day - s.day < 25 || (s.safe || 0) > g.day || !byId(g, s.id)) continue;
    const p = 0.0034 * habitMul(s, 'offer') * Math.pow(market(g, s) / s.salary, 3) * (1 + Math.max(0, 60 - s.morale) / 18);
    if (rnd(g) < p) resignation(g, s, { burnout: s.morale < 30 });
    else if (rnd(g) < 0.004 * (market(g, s) / s.salary > 1.08 ? 2.2 : 0.5) * (has(s, 'ambitious') || has(s, 'money') ? 1.8 : 1)) payRequest(g, s);
  }
  if (!g.freeze) hireRequests(g);
  if (g.day > 25 && rnd(g) < Math.max(0, 62 - g.secu) * 0.0012 && !g.inbox.some((d) => d.tpl === 'breach')) propose(g, CRISES.breach, actor(g, 'security', ['secm', 'cto']), { crisis: true, days: 3 });
  if (g.day > 25 && rnd(g) < Math.max(0, 64 - g.infra) * 0.0014 && !g.inbox.some((d) => d.tpl === 'outage')) propose(g, CRISES.outage, actor(g, 'infra', ['infm', 'dom']), { crisis: true, days: 3 });
  if (runway(g) < 1.5 && (g.cd.cash || 0) <= g.day) cashAlarm(g);
}
function payRequest(g, s) {
  if (g.inbox.some((d) => d.ref?.sid === s.id)) return;
  const by = actor(g, 'hr', ['hrbp', 'hrm', 'chro']);
  const pct = clamp(Math.round((market(g, s) / s.salary - 1) * 100), 5, 15), val = replaceValue(g, s), yr = (s.salary * pct * 12) / 100;
  const up = s.grade !== 'exec' && role(g, s.role).kind === 'i' && s.skill > 55;
  raise(g, { kind: 'raise', title: `${s.name} asks for a raise`, body: `${roleTitle(g, s)}, ${fullMoney(s.salary)} a month. The market pays about ${fullMoney(round50(market(g, s)))}. Skill ${Math.round(s.skill)}, morale ${Math.round(s.morale)}.`, from: s.id, role: by ? by.role : null, dept: s.dept, ref: { sid: s.id },
    opts: [{ l: `Give ${pct}%`, act: 'payRise', pct, ev: val * 0.3 - yr * 0.5 }, ...(up ? [{ l: 'Promote with 18%', act: 'payRise', pct: 18, up: true, ev: val * 0.34 - s.salary * 0.18 * 12 * 0.5 }] : []), { l: 'Say no', act: 'noRise', no: true, ev: -val * 0.12 }] });
}
function hireRequests(g) {
  if (g.vac.length > 4 || runway(g) < 2) return;
  const fns = [...new Set(g.depts.map((d) => d.fn))].filter((f) => g.base[f] && f !== 'lead');
  for (const fn of fns) {
    const short = fn === 'deliver' ? load(g) > 1.06 : ratio(g, fn) < 0.84;
    if (!short) continue;
    const list = g.depts.filter((d) => d.fn === fn && (g.cd['hire:' + d.id] || 0) <= g.day && !g.vac.some((v) => v.dept === d.id) && !g.inbox.some((x) => x.kind === 'hire' && x.dept === d.id));
    if (!list.length) continue;
    const d = list.sort((a, b) => sum(inDept(g, a.id), output) / (a.pow0 || 1) - sum(inDept(g, b.id), output) / (b.pow0 || 1))[0];
    const roles = d.roles.filter((r) => r.kind === 'i');
    if (!roles.length) continue;
    openVacancy(g, d.id, pick(g, roles).id, pick(g, ['junior', 'mid', 'mid', 'senior']));
    log(g, `${d.n} is short of hands. HR is looking for candidates.`, 'hr');
  }
}
function cashAlarm(g) {
  g.cd.cash = g.day + 40;
  const by = actor(g, 'finance', ['cfo', 'finm']) || g.staff.find((s) => s.role === 'cfo');
  const amount = nice(monthlyCost(g) * 2.5), n = Math.max(2, Math.round(g.staff.length * 0.1));
  const opts = [];
  if (!g.loan) opts.push({ l: `Borrow ${money(amount)}`, act: 'loan', amount, ev: monthlyCost(g) });
  const losing = lastMonth(g).profit < 0;
  opts.push({ l: `Let ${n} people go`, act: 'layoff', n, ev: losing ? monthlyCost(g) * 0.7 : -scale(g) * 0.1 }, { l: 'Hold on', no: true, ev: 0 });
  raise(g, { kind: 'cash', title: 'We are running low on cash', body: `At today’s costs the money lasts ${Math.max(0, runway(g)).toFixed(1)} months.`, from: by ? by.id : 'aide', role: by ? by.role : null, dept: by ? by.dept : null, opts, crisis: true, days: 4 });
}
const FOUND = { // conclusions of a small investigation, by field
  lead: (g) => (load(g) > 1.05 ? 'My conclusion: possible, but not before we have more hands. The teams are full.' : 'My conclusion: we have the people for it, and I would start small.'), finance: (g) => `The numbers allow it as long as it costs less than ${money(Math.max(0, g.cash - monthlyCost(g) * 2))}. Above that we touch the reserve.`,
  sales: (g) => (g.market < 0.95 ? 'Customers I asked would wait. The market is slow right now.' : 'I asked five customers. Three liked it, one wants a discount, one did not call back.'), marketing: (g) => (g.brand < 45 ? 'People do not know us well enough yet. I would advertise first.' : 'Our followers reacted well. It fits our name.'), hr: (g) => (avgMorale(g) < 60 ? 'I asked around. People are tired and want fewer changes at the moment.' : 'I asked around. Most colleagues support it.'),
  deliver: (g) => (load(g) > 1.05 ? 'The team can do it, but something else would have to wait.' : 'We looked at it together. It is doable in about three weeks.'), infra: (g) => (g.infra < 50 ? 'Our systems are not ready for it. An upgrade has to come first.' : 'Our systems can handle it.'), security: (g) => (g.secu < 50 ? 'I see risks. Fix our known gaps first.' : 'I see no serious risk.'), legal: () => 'It is allowed. I would put two points in writing before we start.', support: (g) => (g.rep < 45 ? 'Customers asked us to fix the basics first.' : 'Customers like the thought.'),
};
export function addTask(g, s, text, days, ask) { const t = { id: 't' + g.nid++, sid: s.id, text: text.slice(0, 140), due: g.day + days }; if (ask) t.ask = true; g.tasks.push(t); return t; }
function finishTask(g, t) {
  g.tasks = g.tasks.filter((x) => x !== t);
  const s = byId(g, t.sid) || g.aide, d = dept(g, s.dept);
  const ok = rnd(g) < 0.45 + s.skill / 170;
  const key = { sales: 'mrrp', marketing: 'brand', security: 'secu', infra: 'infra', hr: 'morale', admin: 'morale', support: 'rep', legal: 'rep' }[d?.fn] || 'prod';
  const fx = ok ? { [key]: key === 'mrrp' ? 0.004 : 2 } : {};
  const res = applyFx(g, fx, { dept: s.dept });
  if (t.ask) say(g, s.id, s.id, `You asked: "${t.text}". I looked into it. ${FOUND[d?.fn] ? FOUND[d.fn](g) : FOUND.lead(g)}${res.length ? ` While at it we improved something: ${res.join(', ')}.` : ''}`);
  else say(g, s.id, s.id, ok ? `Done: "${t.text}". Result: ${res.join(', ')}.` : `I finished "${t.text}", but honestly it changed very little. I would try another angle next time.`);
  log(g, `${s.name} reports back on your request.`, ok ? 'good' : 'info', s.id);
}

export function closeMonth(g) {
  const cats = { ...g.m };
  let profit = Object.values(cats).reduce((a, b) => a + b, 0);
  if (profit > 0) { cats.tax = -profit * 0.15; g.cash += cats.tax; profit += cats.tax; }
  const rev = sum(REVENUE, (k) => cats[k] || 0);
  const L = load(g), sup = clamp(ratio(g, 'support'), 0, 1.4);
  const churn = clamp(0.034 + 0.016 * Math.log2(Math.max(0.5, jobs(g) / g.mrr0)) + 0.03 * (1 - sup) + 0.14 * Math.max(0, L - 1.05) + (50 - g.rep) * 0.0004 + (50 - g.prod) * 0.0004, 0.006, 0.16);
  const gain = 0.011 * (g.brand / 45) * g.market * Math.sqrt(clamp(ratio(g, 'sales'), 0, 2)) + Math.min(0.006, power(g, 'rnd') * 0.0008);
  const how = g.pay ? `Merchants processed ${money(g.pay.month)} and we earned ${money(cats.mdr || 0)} in MDR, of which ${money((cats.mdr || 0) + (cats.fees || 0))} is ours after interchange and scheme fees` : `Product sales ${money((cats.sales || 0) + (cats.projects || 0))}, maintenance ${money(cats.maint || 0)}`, vol = g.pay ? g.pay.month : undefined;
  if (g.pay) { const f = Math.max(0, 1 + gain - churn); for (const c of g.pay.ch) c.vol *= f; g.pay.merchants *= f; g.pay.month = 0; tally(g); } else {
    const fresh = productSales(g) * 0.03, all = Math.max(0, g.mrr * (1 + gain - churn)); // part of what we sell comes with maintenance
    g.maint = clamp(g.maint * (1 - churn) + fresh, 0, all * 0.75); g.contracts = Math.max(1, g.contracts * (1 - churn) + (g.contracts * fresh) / Math.max(1, g.maint)); g.mrr = all;
  }
  const label = addWorkdays(g.date, 0) - 6 * DAY;
  g.hist.push({ d: label, rev, cost: rev - profit, profit, cash: g.cash, mrr: g.mrr, vol, head: g.staff.length, cats });
  if (g.hist.length > 60) g.hist.shift();
  if (g.loan) { g.loan.left -= g.loan.pay * 0.855; if (g.loan.left <= 0) { g.loan = null; log(g, 'The bank loan is paid off.', 'good'); } }
  g.m = {};
  log(g, `${dateText(label, { month: 'long' })} closed with a ${profit >= 0 ? 'profit' : 'loss'} of ${money(Math.abs(profit))}.`, profit >= 0 ? 'good' : 'bad');
  say(g, 'aide', 'aide', `${dateText(label, { month: 'long' })} is closed. ${how}. ${profit >= 0 ? 'Profit' : 'Loss'} ${money(Math.abs(profit))}, ${money(g.cash)} in the bank.`);
  if (new Date(g.date).getUTCMonth() === 0) {
    g.wage *= 1.025;
    const by = actor(g, 'hr', ['chro', 'hrm']), yr = payroll(g) * 12;
    raise(g, { kind: 'review', title: 'Annual salary review', body: 'Salaries in the market went up about 2.5% this year. What do we do for our people?', from: by ? by.id : 'aide', role: by ? by.role : null, dept: 'hr', opts: [
      { l: '3% for everybody', act: 'review', pct: 3, ev: scale(g) * 0.35 - yr * 0.015 }, { l: '6% for everybody', act: 'review', pct: 6, ev: scale(g) * 0.5 - yr * 0.045 }, { l: 'No increase this year', no: true, morale: -5 }] });
  }
}

// ---------- the secretary's view ----------
export function advice(g) {
  const a = [];
  const soon = g.inbox.filter((d) => d.due - g.day <= 1).length;
  if (g.over) return [{ t: 'The company has closed. You can reset this session or open an older one.', go: 'menu', b: 'Open sessions' }];
  if (soon) a.push({ t: `${soon} decision${soon > 1 ? 's need' : ' needs'} an answer by tomorrow. Time stops until you decide.`, go: 'inbox', b: 'Decide now', hot: true });
  if (runway(g) < 2) a.push({ t: `Cash covers only ${Math.max(0, runway(g)).toFixed(1)} months of costs.`, go: 'money', b: 'See the numbers', hot: true });
  const quit = g.inbox.find((d) => d.kind === 'resign');
  if (quit) { const s = byId(g, quit.ref.sid); a.push({ t: `${s.name} may leave us for ${quit.ref.rival}. A personal word from you helps.`, sid: s.id, b: `Talk to ${s.first}`, hot: true }); }
  const L = load(g);
  if (L > 1.12) a.push({ t: `The delivery teams are at ${Math.round(L * 100)}% workload. Projects will slip unless we hire.`, hire: true, b: 'Hire people' });
  if (L < 0.7) a.push({ t: `The delivery teams are only ${Math.round(L * 100)}% busy. We could use more contracts.`, say: 'Please push sales to find more deals', b: 'Push sales' });
  const low = [...g.staff].sort((x, y) => x.morale - y.morale)[0];
  if (low && low.morale < 42) a.push({ t: `${low.name} from ${dept(g, low.dept)?.n} is unhappy (morale ${Math.round(low.morale)}).`, sid: low.id, b: `Talk to ${low.first}` });
  if (g.secu < 45) a.push({ t: 'Our security is weak. A breach would be expensive.', say: 'Run a security audit', b: 'Order an audit' });
  if (g.infra < 45) a.push({ t: 'Our servers are getting unreliable.', say: 'Upgrade the infrastructure', b: 'Upgrade servers' });
  const un = Object.keys(g.unread).find((k) => g.unread[k] && k !== 'aide' && byId(g, k));
  if (un) a.push({ t: `${byId(g, un).name} sent you a message.`, sid: un, b: 'Read it' });
  if (g.inbox.length && !soon) a.push({ t: `${g.inbox.length} decision${g.inbox.length > 1 ? 's are' : ' is'} waiting, none urgent.`, go: 'inbox', b: 'Review them' });
  const met = g.meets[0];
  if (!met || g.day - met.day > 30) a.push({ t: met ? 'We have not had a meeting for over a month.' : 'You have not held a meeting yet. The department heads would like to meet you.', go: 'meet', b: 'Call a meeting' });
  if (!a.length) a.push({ t: 'Everything is calm. A good moment to fast forward.', go: 'office', b: 'Back to the office' });
  return a;
}
