// Understands what the owner types and makes the right person answer and act.
// Rule based, so it works offline. `respond` returns [{ from, t }] and changes `g`.
import { HABITS, FN_NAME, PROPOSALS } from './data.js';
import * as E from './engine.js';
import { findAnswer, inCharacter, income, wantedRates, compare, fnOf } from './answers.js';

const { money, fullMoney, pick, dept, byId, role, inDept, inFn, clamp } = E;
const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, few: 3, some: 2, several: 3, another: 1 };
const GRADE_RE = [['intern', /\bintern(s|ship)?\b/], ['junior', /\b(junior|jr|fresh grad\w*|entry.level)s?\b/], ['senior', /\b(senior|sr|experienced)s?\b/], ['exec', /\b(executive|principal|expert)s?\b(?! officer)/], ['mid', /\b(mid|middle|mid.level|intermediate)\b/]];
const DEPT_RE = {
  exec: /c.?level|c.?suite|executives?\b|executive office|directors\b/, mgmt: /management( office| team)?\b/, finance: /\bfinance|accounting|accounts?\b(?! exec)|payroll/, legal: /\blegal|compliance|lawyers?/, hr: /\bhr\b|human resources?|hiring team|people team/,
  admin: /\badmin(istration)?\b|facilities/, sales: /\bsales\b/, marketing: /\bmarketing\b/, pmo: /project management|\bpmo?\b|project managers?/, ba: /business analy\w+|\bba\b/, se: /software( engineering)?|\bse\b|engineering|developers?|programmers?|coders?|engineers?/,
  qa: /\bqa\b|quality|testers?|testing/, devops: /dev ?ops|\bsre\b/, infra: /\binfra(structure)?\b|network team|servers team/, security: /\b(cyber ?)?security\b/, itsup: /it support|help ?desk|tech support/, cs: /customer (service|support)|service team/,
};
const ROLE_RE = [['ceo', /\bceo\b/], ['coo', /\bcoo\b/], ['cfo', /\bcfo\b/], ['cto', /\bcto\b/], ['cmo', /\bcmo\b/], ['chro', /\bchro\b/], ['be', /back.?end/], ['fe', /front.?end/], ['mob', /mobile|android|ios/], ['arch', /architect/], ['pm', /project managers?|\bpms?\b/], ['sm', /scrum/], ['ba', /business analysts?|\bbas?\b/], ['ux', /\bux\b|ui designer/],
  ['sdet', /automation tester/], ['qae', /\bqa\b|testers?|quality/], ['sre', /\bsre\b|reliability/], ['doe', /dev ?ops/], ['cloud', /cloud/], ['net', /network/], ['dba', /\bdba\b|database/], ['sys', /sys ?admin|system admin/], ['pen', /penetration|pen ?test|ethical hack/], ['soc', /security/], ['hd', /help ?desk|it support/],
  ['acc', /accountants?/], ['aud', /auditors?/], ['pay', /payroll/], ['rec', /recruiters?/], ['trn', /trainers?/], ['compl', /compliance/], ['recp', /receptionists?/], ['proc', /procurement|buyers?/], ['ae', /account exec/], ['srep', /sales( ?(person|people|rep\w*|staff|guys?))?/], ['dig', /digital|market(er|ing)s?/], ['cont', /content|copywriter/], ['brnd', /designers?/], ['csa', /(service|support) agents?|customer service|customer support/], ['csx', /customer success/], ['be', /engineers?|developers?|programmers?|coders?|\bses?\b/]];
const isQ = (t) => /\?|^(how|why|what|who|when|where|which|did|is|are|do|does|have|has|should|was|were)\b/.test(t);

// ---------- reading the message ----------
export function read(g, text, aud) {
  const t = ' ' + text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim() + ' ';
  const c = { g, text, t, aud, q: isQ(t.trim()) };
  const order = [...aud, ...g.staff];
  c.who = g.staff.find((s) => t.includes(s.name.toLowerCase())) || order.find((s) => s.id !== 'aide' && new RegExp(`\\b${s.first.toLowerCase()}\\b`).test(t));
  if (aud.length === 1 && aud[0].id !== 'aide' && !c.who && /\b(you|your|yourself|u)\b/.test(t)) c.you = aud[0];
  c.dept = [...g.depts].reverse().find((d) => d.custom && t.includes(d.n.toLowerCase())) || g.depts.find((d) => t.includes(d.n.toLowerCase())) || g.depts.find((d) => DEPT_RE[d.id]?.test(t)) || g.depts.find((d) => d.id === 'ops' && t.includes(d.s.toLowerCase()));
  for (const d of g.depts) for (const r of d.roles) if (!c.role && t.includes(r.name.toLowerCase().replace(/ \(.*/, ''))) c.role = { ...r, dept: d.id };
  if (!c.role) for (const [id, re] of ROLE_RE) if (re.test(t)) { const d = g.depts.find((x) => x.roles.some((r) => r.id === id)); if (d) { c.role = { ...d.roles.find((r) => r.id === id), dept: d.id }; break; } }
  c.grade = GRADE_RE.find(([, re]) => re.test(t))?.[0];
  const pct = t.match(/(\d+(?:\.\d+)?)\s*(%|percent)/); if (pct) c.pct = +pct[1];
  const amt = t.match(/\$\s*([\d,]+(?:\.\d+)?)\s*(k|m|million|thousand)?\b/) || t.match(/\b([\d,]+(?:\.\d+)?)\s*(k|m|million|thousand)\b/) || t.match(/\b(\d{4,}|\d{1,3}(?:,\d{3})+)\b/);
  if (amt) c.amount = +amt[1].replace(/,/g, '') * ({ k: 1e3, thousand: 1e3, m: 1e6, million: 1e6 }[amt[2]] || 1);
  const n = t.replace(/\$\s*[\d,.]+\s*(k|m)?/g, '').match(/\b(\d{1,2})\b(?!\s*(%|percent|k\b|m\b))/) || t.match(/\b(two|three|four|five|six|seven|eight|nine|ten|few|some|several)\b/);
  c.n = n ? clamp(+n[1] || WORDS[n[1]] || 1, 1, 20) : 0;
  return c;
}
const cool = (g, key, days) => { const ago = g.day - (g.cd['say:' + key] ?? -999); if (ago < days) return false; g.cd['say:' + key] = g.day; return true; };

// The person who should handle a topic: somebody in the room first, then anyone.
function owner(c, fn, prefer = []) {
  const { g, aud } = c, ok = (s) => s.id !== 'aide' && (prefer.includes(s.role) || dept(g, s.dept)?.fn === fn);
  const rank = (s) => (prefer.indexOf(s.role) + 1 || 9) + (role(g, s.role).kind === 'i' ? 3 : 0) + (s.grade === 'intern' ? 5 : 0);
  const inRoom = aud.filter(ok).sort((a, b) => rank(a) - rank(b))[0];
  return inRoom || g.staff.filter(ok).sort((a, b) => rank(a) - rank(b))[0] || g.aide;
}
const RAPPORT = { money: 'I will watch the cost.', perfect: 'I will double-check every detail.', workaholic: 'I can start tonight.', late: 'First thing tomorrow, well, mid-morning.', family: 'I will plan it inside office hours.', coffee: 'Let me get a coffee and start.', ambitious: 'Happy to lead this one.', quiet: 'On it.', social: 'I will get everybody on board.', gossip: 'People were already guessing you would ask this.', frugal: 'I will do it without wasting a cent.', gamer: 'Challenge accepted.', owl: 'I do my best work tonight anyway.', mentor: 'I will bring a junior along to learn.', loyal: 'You can count on me.', hopper: 'Sure.' };
const flavour = (g, s) => (s.id === 'aide' || E.rnd(g) < 0.45 ? '' : ' ' + RAPPORT[pick(g, s.habits)]);

// ---------- things the owner can ask for ----------
const deptName = (text) => {
  const clean = (s) => s.replace(/^((called|named|for|of|the|a|an|new|brand|another|our|own|dedicated|proper)\s+|[:"'\s]+)/i, '').replace(/\b(please|asap|now|today|immediately|soon|in|to|so|because|that|which|with|and hire).*$/i, '').replace(/["'.?!,]/g, '').trim();
  const V = '(?:create|introduce|add|open|set ?up|start|build|establish|form|launch|make|need|want|have|new)';
  const N = '(?:department|dept|division|unit|team)';
  const tries = [new RegExp(`${N}\\s*(?:called|named|for|of|:)\\s*["']?([\\w&/ -]{2,40})`, 'i'), new RegExp(`${V}\\s+(?:a|an|the|our|one|another)?\\s*(?:brand )?(?:new )?["']?([\\w&/ -]{2,40}?)["']?\\s+${N}\\b`, 'i'), new RegExp(`\\bnew ${N}\\s+([\\w&/ -]{2,40})`, 'i')];
  for (const re of tries) { let s = text.match(re)?.[1] || ''; for (let i = 0; i < 4; i++) s = clean(s); if (s.length > 1 && !/^(new|more|one|department|it all|me|us)$/i.test(s)) return s; }
  return '';
};
const CREATE = /\b(create|introduce|add|open|set ?up|start|build|establish|form|launch|make)\b[^.?!]*\b(department|dept|division|unit)\b|\b(need|want|like|have)\b[^.?!]*\bnew\b[^.?!]*\b(department|dept|division|unit)\b|\b(create|introduce|set ?up|establish|form|build)\b[^.?!]*\bteam\b|\bnew (department|dept|division)\b/;

const ORDERS = [
  { id: 'yes', re: /^ (yes|yep|yeah|confirm|confirmed|do it|go ahead|sure|ok do it|proceed)\b/, when: (c) => c.g.confirm, run(c) {
    const { g } = c, k = g.confirm; g.confirm = null;
    if (k.type === 'close') { const d = dept(g, k.id); if (!d) return say1(g.aide, 'That department is already closed.'); const w = owner(c, 'hr', ['hrm', 'chro']); const r = E.closeDept(g, d); return act(byId(g, w.id) || g.aide, `Done. ${d.n} is closed and ${r.n} people have left with a fair package, ${money(r.pay)} in total. The other departments are a bit shaken.`, `Closed ${d.n}`); }
    const s = byId(g, k.id); if (!s) return say1(g.aide, 'They have already left the company.');
    const w = owner(c, 'hr', ['hrm', 'chro', 'hrbp']); const p = E.dismiss(g, s); return act(w.id === s.id ? g.aide : w, `It is done. ${s.name} has left with ${money(p)} severance.`, `Let ${s.name} go`);
  } },
  { id: 'no', re: /^ (no|cancel|stop|never ?mind|wait|forget it)\b/, when: (c) => c.g.confirm, run(c) { c.g.confirm = null; return say1(owner(c, 'hr'), 'Understood, I will leave everything as it is.'); } },
  { id: 'time', re: /\b(skip|fast.?forward|jump|advance)\b[^.]*\b(days?|weeks?|months?|quarter|year)\b/, run(c) { const u = /year/.test(c.t) ? 252 : /quarter/.test(c.t) ? 63 : /month/.test(c.t) ? 21 : /week/.test(c.t) ? 5 : 1, days = Math.min(252, u * (c.n || 1)); return { ...say1(c.g.aide, 'Very well. I will wake you if something needs your decision.'), cmd: { days } }; } },
  { id: 'settle', re: /\b(approve|accept|settle|decide|handle|clear)\b[^.]*\b(all|everything|the rest|decisions|inbox)\b/, run(c) { const { g } = c, list = [...g.inbox]; if (!list.length) return say1(g.aide, 'Your desk is empty. There is nothing to decide right now.'); let n = 0; for (const d of list) if (E.decide(g, d.id, E.bestOption(g, d))) n++; return act(g.aide, `I settled ${n} decision${n > 1 ? 's' : ''}, each with the most profitable option. You can read the results under Decisions.`, `Settled ${n} decisions`); } },
  { id: 'auto', re: /\b(let|allow|trust)\b[^.]*\b(decide|approve|handle)\b|\bauto.?(accept|approve|decide|mode)?\b/, not: /automat|\bdepartment\b/, run(c) { const { g } = c, on = !/\b(off|stop|don't|do not|disable|no longer|never)\b/.test(c.t), roles = c.dept ? c.dept.roles : E.allRoles(g); E.setAuto(g, roles.map((r) => r.id), on); return act(g.aide, on ? `${c.dept ? c.dept.n : 'Every position'} may now decide without you, as long as it is good for profit.` : `${c.dept ? c.dept.n : 'Every position'} will ask you first from now on.`, `Auto-accept ${on ? 'on' : 'off'} for ${c.dept ? c.dept.n : 'everybody'}`); } },
  { id: 'closeDept', re: /\b(close|shut ?down|remove|dissolve|disband|get rid of|eliminate)\b[^.]*\b(department|dept|division|unit|team)\b/, run(c) {
    const { g } = c, w = owner(c, 'hr', ['hrm', 'chro']);
    if (!c.dept) return say1(w, 'Which department do you want to close? Tell me the name and I will prepare it.');
    if (['exec', 'hr'].includes(c.dept.id)) return say1(w, `We cannot run the company without ${c.dept.n}. Pick another department, please.`);
    g.confirm = { type: 'close', id: c.dept.id };
    return say1(w, `Closing ${c.dept.n} means ${inDept(g, c.dept.id).length} people lose their job, and we pay severance. Type "yes" if you are sure, or "no" to cancel.`);
  } },
  { id: 'newDept', re: CREATE, not: /^ (how|why|what|who|when|which|did)\b/, run(c) {
    const { g } = c, w = owner(c, 'hr', ['hrm', 'chro', 'rec', 'hrbp']);
    let name = deptName(c.text), note = '';
    if (!name) { const s = E.suggestDept(g); name = s ? s.n : 'Special Projects ' + (g.depts.length); note = ` You did not give me a name, so I picked the one we are missing most.`; }
    const r = E.createDept(g, name);
    if (r.exists) return say1(w, `We already have ${r.exists.n}, with ${inDept(g, r.exists.id).length} people. Shall I hire more for them? Just tell me how many.`);
    const roles = r.dept.roles.slice(1).map((x) => (/^[AEIOU]/.test(x.name) ? 'an ' : 'a ') + x.name).join(' and ');
    return act(w, `Done, ${g.owner}. ${r.dept.n} is open on floor ${r.dept.floor} of the West Wing.${note} ${r.head.name} starts today as ${r.dept.roles[0].name}. I am now looking for ${roles}.`, `Opened ${r.dept.n}`, [[r.head, `Thank you for the trust. I will have a first plan for ${r.dept.n} on your desk this week.`]]);
  } },
  { id: 'freeze', re: /\b(freeze|stop|pause|don't|do not|no more)\b[^.]*\b(hir\w+|recruit\w*)\b/, run(c) { const { g } = c; g.freeze = true; const n = g.vac.length; g.vac = []; return act(owner(c, 'hr', ['hrm', 'chro', 'rec']), `Hiring is frozen.${n ? ` I cancelled ${n} open position${n > 1 ? 's' : ''}.` : ''} Tell me "resume hiring" when you want to start again.`, 'Hiring freeze'); } },
  { id: 'unfreeze', re: /\b(resume|restart|unfreeze|continue)\b[^.]*\b(hir\w+|recruit\w*)\b/, run(c) { c.g.freeze = false; return act(owner(c, 'hr', ['hrm', 'chro', 'rec']), 'We are hiring again. I will watch which departments are short of people.', 'Hiring resumed'); } },
  { id: 'hire', re: /\b(add|open|create|introduce|need|want)\b[^.]*\b(positions?|vacanc\w+|headcount|job openings?)\b|\b(hire|recruit|employ|bring in|onboard|headhunt)\b|\b(need|want|get|add)\b[^.]*\b(more|new|another|extra|additional)\b[^.]*\b(people|staff|engineers?|developers?|testers?|interns?|analysts?|managers?|designers?|accountants?|agents?|sales ?\w*|employees?|hands|heads)\b/, not: /^ (how|why|what|who|when|did|is|are|which)\b|\bbring in\b[^.]*\b(customers?|merchants?|clients?|deals?|revenue|business|orders|money|volume|payments?)\b|\b(more|new) (sales|customers|merchants|clients)\b/, run(c) {
    const { g } = c, w = owner(c, 'hr', ['rec', 'hrm', 'chro', 'hrbp']);
    let d = c.role ? dept(g, c.role.dept) : c.dept, r = c.role;
    if (c.dept && c.role && c.role.dept !== c.dept.id && c.dept.custom) { d = c.dept; r = null; }
    if (!d) d = g.depts.filter((x) => x.fn === 'deliver').sort((a, b) => inDept(g, a.id).length - inDept(g, b.id).length)[0];
    const list = d.roles.filter((x) => x.kind === 'i'), n = c.n || (/\b(people|staff|engineers|developers|testers|interns|analysts|agents|employees|designers|accountants)\b/.test(c.t) ? 2 : 1);
    const gr = r && r.kind !== 'i' ? (r.kind === 'c' ? 'exec' : 'senior') : c.grade || 'mid';
    if (r && r.kind !== 'i' && g.staff.some((s) => s.role === r.id)) return say1(w, `${g.staff.find((s) => s.role === r.id).name} is already our ${r.name}. Do you want to replace them? Then tell me to let them go first.`);
    const made = []; g.freeze = false;
    for (let i = 0; i < n; i++) { const x = r || list[i % list.length] || d.roles[0]; E.openVacancy(g, d.id, x.id, gr, { ordered: true }); made.push(x.name); }
    const uniq = [...new Set(made)].join(', ');
    return act(w, `Understood. I am opening ${n} ${E.grade(gr).n} position${n > 1 ? 's' : ''} in ${d.n}: ${uniq}. You will see candidates within a week.${g.auto[w.role] ? ' I will pick the best ones myself, as you allowed.' : ' You make the final choice.'}`, `Recruiting ${n} for ${d.n}`);
  } },
  { id: 'fire', re: /\b(fire|sack|dismiss|terminate|lay ?off|let go|let .{2,25} go)\b/, not: /^ (how|why|what|who|when|did)\b/, run(c) {
    const { g } = c, w = owner(c, 'hr', ['hrm', 'chro', 'hrbp']);
    if (!c.who && c.you) { g.confirm = { type: 'fire', id: c.you.id }; return say1(c.you, 'You want to let me go? Please say "yes" if you really mean it. "No" and I will get back to work.'); }
    if (!c.who) { const low = [...g.staff].filter((s) => role(g, s.role).kind === 'i').sort((a, b) => E.output(a) / a.salary - E.output(b) / b.salary)[0]; return say1(w, `Who do you mean? I need a name. If this is about cost, ${low.name} in ${dept(g, low.dept).n} gives the least for their salary right now.`); }
    g.confirm = { type: 'fire', id: c.who.id };
    return say1(w, `You want to let ${c.who.name}, ${E.roleTitle(g, c.who)}, go. Severance is ${money(c.who.salary * 1.5)}. Type "yes" to confirm or "no" to cancel.`);
  } },
  { id: 'offer', re: /\b(offer|match|counter|stay|raise|salary|pay|increase|earn|increment|promot\w*)\b/, when: (c) => { const s = c.who || c.you; return s && c.g.inbox.some((d) => d.kind === 'resign' && d.ref.sid === s.id) && (c.amount || c.pct || /promot|match/.test(c.t)); }, run(c) {
    const { g } = c, s = c.who || c.you, d = g.inbox.find((x) => x.kind === 'resign' && x.ref.sid === s.id);
    const amount = c.amount >= 300 ? c.amount : c.pct ? s.salary * (1 + c.pct / 100) : d.ref.offer, name = s.name;
    const r = E.decide(g, d.id, 'custom', { amount: Math.round(amount), promote: /promot/.test(c.t) && s.grade !== 'exec' && role(g, s.role).kind === 'i' });
    const last = (g.msgs[s.id] || []).at(-1); if (last?.f === s.id) { g.msgs[s.id].pop(); g.unread[s.id] = 0; }
    return act(s, last?.t || r.out, `Counter-offer to ${name}: ${r.out}`);
  } },
  { id: 'plead', re: /\b(stay|don't (go|leave)|do not (go|leave)|need you|value you|important to|sorry|appreciate|listen|understand)\b/, when: (c) => { const s = c.who || c.you || c.aud[0]; return s && c.g.inbox.some((d) => d.kind === 'resign' && d.ref.sid === s.id); }, run(c) {
    const s = c.who || c.you || c.aud[0], d = c.g.inbox.find((x) => x.kind === 'resign' && x.ref.sid === s.id), was = d.ref.plea; d.ref.plea = true;
    return say1(s, was ? 'I heard you, and I am still thinking. A concrete offer would help me decide.' : `Thank you for saying that, ${c.g.owner}. It does make a difference. If you make me an offer now, I will consider it seriously.`);
  } },
  { id: 'promote', re: /\bpromot(e|ion|ing)\b/, not: /^ (how|why|what|when|did)\b/, run(c) {
    const { g } = c, s = c.who || c.you, w = owner(c, 'hr', ['hrm', 'chro', 'hrbp']);
    if (!s) return say1(w, `Who should be promoted? ${[...g.staff].filter((x) => x.grade !== 'exec' && role(g, x.role).kind === 'i').sort((a, b) => b.skill - a.skill)[0].name} has earned it, in my opinion.`);
    if (role(g, s.role).kind !== 'i' || !E.levelUp(g, s)) return say1(c.you ? s : w, `${c.you ? 'I am' : s.name + ' is'} already at the top grade for this position.`);
    E.giveRaise(g, s, 15); s.safe = g.day + 90;
    return act(c.you ? s : w, c.you ? `Really? Thank you, ${g.owner}! I will make you proud as ${E.roleTitle(g, s)}.` : `${s.name} is now ${E.roleTitle(g, s)}, with a 15% raise. They will be thrilled.`, `Promoted ${s.name}`);
  } },
  { id: 'cut', re: /\b(cut|reduce|lower|decrease|slash|trim|save)\b[^.]*\b(costs?|spending|expenses?|budget|money|salar\w+|pay)\b/, run(c) {
    const { g } = c, w = owner(c, 'finance', ['cfo', 'finm', 'ctrl']);
    if (/salar|\bpay\b/.test(c.t)) { for (const s of g.staff) { s.salary = Math.round(s.salary * 0.95); s.morale = clamp(s.morale - 12, 0, 100); } return act(w, `Every salary goes down by 5%, which saves ${money((E.payroll(g) / 0.95) * 0.05)} a month. Be prepared for resignations, people are angry.`, 'Salaries cut by 5%'); }
    if (!cool(g, 'cut', 45)) return say1(w, 'We just went through every budget. There is nothing left to cut without letting people go.');
    const gain = Math.round(E.overhead(g) * 0.35); g.cash += gain; g.m.saved = (g.m.saved || 0) + gain; for (const s of g.staff) s.morale = clamp(s.morale - 3, 0, 100);
    return act(w, `I went through every subscription, trip and supplier. We recover ${money(gain)}. People will notice the cheaper coffee.`, `Cost cut: ${money(gain)}`);
  } },
  { id: 'mdr', re: /\b(set|raise|increase|lower|reduce|cut|drop|decrease|change|charge|make|put|bring)\b[^.]*\b(mdr|merchant (discount )?(rate|fee)s?|(our|the|credit|debit|wallet|qr|card) (rate|fee)s?)\b|\bcharge\b[^.]*\b\d+(\.\d+)?\s*(%|percent)/, run(c) {
    const { g } = c, w = owner(c, 'finance', ['cfo', 'finm', 'ctrl', 'salm']);
    if (!g.pay) return say1(w, `We do not charge an MDR, only payment companies do. ${income(g)}. I can change our prices or the maintenance fee if you like.`);
    if (/\b(set|change|make|put)\b/.test(c.t) && !/\d/.test(c.t)) return say1(w, `Our average MDR is ${E.pc(E.mdr(g))}. Which rate do you want? For example "set the MDR to 1.6%" or "lower the credit card MDR by 0.1".`);
    const x = wantedRates(c), was = E.mdr(g), r = compare(g, x.rates), floor = x.list.some((ch) => x.rates[ch.id] < ch.fee + 0.05), top = x.list.some((ch) => x.rates[ch.id] > 6); E.setRates(g, x.rates);
    const note = floor ? ` You asked for less than interchange and scheme fees cost us, so I stopped where we still earn a little.` : top ? ' I stopped at 6%, no merchant would accept more.' : '';
    return act(w, `Done. ${x.what === 'all payments' ? 'Our average MDR' : `The MDR on ${x.what}`} goes from ${E.pc(x.from)} to ${E.pc(x.list.reduce((a, y) => a + y.vol * y.mdr, 0) / Math.max(1, x.list.reduce((a, y) => a + y.vol, 0)))}.${note} Merchants react over the next two months. ${r.t}.`, `MDR from ${E.pc(was)} to ${E.pc(E.mdr(g))}`);
  } },
  { id: 'maint', re: /\b(sell|push|offer|get|win|more|raise|increase|lower|reduce|cut)\b[^.]*\bmaintenance\b/, run(c) {
    const { g } = c, w = owner(c, 'support', ['csm', 'csx', 'salm']);
    if (g.pay) return say1(w, 'We do not sell maintenance. Merchants pay us an MDR on every payment, and support is included. I can look for more merchants instead.');
    const fee = /\b(raise|increase|lower|reduce|cut)\b[^.]*\b(fees?|prices?|rates?|costs?)\b|\bmaintenance (fees?|prices?|rates?)\b/.test(c.t);
    if (!cool(g, fee ? 'maintfee' : 'maint', fee ? 60 : 25)) return say1(w, fee ? 'We changed the maintenance fee recently. Give customers two months before the next change.' : 'We called every customer about it this month. Let us wait for their answers.');
    if (fee) { const up = !/\b(lower|reduce|cut)\b/.test(c.t), p = clamp(c.pct || 5, 1, 30), lost = up ? (p / 100) * (0.4 + (60 - g.rep) / 100 + p / 40) : -p / 500, was = g.maint, now = g.maint * (1 + (up ? p : -p) / 100) * (1 - lost); g.mrr += now - g.maint; g.maint = now; g.contracts *= 1 - lost; g.rep = clamp(g.rep + (up ? -p * 0.15 : p * 0.2), 0, 100); return act(w, `The maintenance fee is ${up ? 'up' : 'down'} ${p}%. ${up ? `About ${Math.round(Math.max(0, lost) * 100)}% of customers cancelled` : 'Customers are pleased'}, and maintenance now brings ${money(g.maint)} a month instead of ${money(was)}.`, `Maintenance fee ${up ? '+' : '-'}${p}%`); }
    const add = E.productSales(g) * (0.02 + g.rep / 2500); E.grow(g, add, true); const n = Math.max(1, Math.round(g.contracts * 0.05)); g.contracts += n;
    return act(w, `We called customers who bought from us but had no contract. ${n} signed up for maintenance, which is ${money(add)} more every month.`, `${n} maintenance contract${n > 1 ? 's' : ''}`);
  } },
  { id: 'raise', re: /\b(raise|increment|pay (rise|increase|more)|increase\b[^.]*\b(salary|salaries|pay)|salary increase)\b/, not: /^ (how|why|what|when|did)\b|\bprice/, run(c) {
    const { g } = c, w = owner(c, 'hr', ['hrbp', 'hrm', 'chro', 'pay']), s = c.who || c.you;
    const pct = clamp(c.pct || (s && c.amount > s.salary ? (c.amount / s.salary - 1) * 100 : 10), 1, 60);
    if (s) { E.giveRaise(g, s, Math.round(pct * 10) / 10); s.safe = g.day + 60; return act(c.you ? s : w, c.you ? `${inCharacter(g, s, 'raise', `That is very kind, ${g.owner}.`)} That makes ${fullMoney(s.salary)} a month.` : `Done, ${s.name} now earns ${fullMoney(s.salary)} a month.`, `${s.name}: +${Math.round(pct)}%`); }
    const list = c.dept ? inDept(g, c.dept.id) : /everyone|everybody|all|whole|company/.test(c.t) ? g.staff : null;
    if (!list) return say1(w, 'Who gets the raise? Give me a name, a department, or say "everyone".');
    const p = c.pct || 5; for (const x of list) E.giveRaise(g, x, p, true);
    return act(w, `${c.dept ? c.dept.n : 'The whole company'} gets ${p}% more from today. That adds ${money(list.reduce((a, x) => a + x.salary, 0) * (p / (100 + p)))} to our monthly cost, and morale is up.`, `${p}% raise for ${c.dept ? c.dept.n : 'everyone'}`);
  } },
  { id: 'bonus', re: /\bbonus(es)?\b/, not: /^ (how|why|what|when|did)\b/, run(c) {
    const { g } = c, w = owner(c, 'finance', ['cfo', 'finm', 'pay']), s = c.who || c.you, list = s ? [s] : c.dept ? inDept(g, c.dept.id) : g.staff, each = c.amount || Math.round(list.reduce((a, x) => a + x.salary, 0) / list.length / 2);
    if (each * list.length > g.cash) return say1(w, `That would cost ${money(each * list.length)} and we have ${money(g.cash)}. I cannot pay it.`);
    E.bonus(g, list, each);
    return act(c.you ? s : w, c.you ? `A bonus of ${fullMoney(each)}? ${inCharacter(g, s, 'bonus', 'You made my month!')}` : `${s ? s.name + ' receives' : list.length + ' people receive'} ${fullMoney(each)}${s ? '' : ' each'}. Total ${money(each * list.length)}.`, `Bonus ${money(each * list.length)}`);
  } },
  { id: 'move', re: /\b(transfer|move|relocate|reassign)\b/, when: (c) => (c.who || c.you) && c.dept, run(c) { const { g } = c, s = c.who || c.you; if (s.dept === c.dept.id) return say1(owner(c, 'hr'), `${s.name} already works in ${c.dept.n}.`); if (role(g, s.role).kind !== 'i') return say1(owner(c, 'hr'), `${s.name} leads a department, so I cannot simply move them. Promote a successor first.`); E.transfer(g, s, c.dept.id); return act(c.you ? s : owner(c, 'hr', ['hrm', 'hrbp']), c.you ? `${c.dept.n}? A fresh challenge. I will pack my desk today.` : `${s.name} moves to ${c.dept.n} today as ${E.roleTitle(g, s)}.`, `${s.name} to ${c.dept.n}`); } },
  { id: 'party', re: /\b(party|team ?building|celebrat\w+|lunch|dinner|drinks|outing|company trip|karaoke|pizza)\b/, not: /\btable\b|\bfor (me|two|us two)\b|\b(my|your) (lunch|dinner)\b|\b(bring|get|buy|order) me\b/, run(c) {
    const { g } = c; if (c.aud.length === 1 && c.aud[0].id !== 'aide' && /\b(lunch|coffee|dinner|drinks)\b/.test(c.t)) return ORDERS.find((x) => x.id === 'lunch').run(c);
    const w = owner(c, 'hr', ['hrm', 'hrbp', 'adm']), cost = g.staff.length * 110, fresh = cool(g, 'party', 15); E.spend(g, cost); for (const s of g.staff) s.morale = clamp(s.morale + (fresh ? 6 : 1), 0, 100);
    return act(w, fresh ? `Booked for Friday. ${money(cost)} for ${g.staff.length} people, and the group chat is already full of photos.` : 'Another one? It is booked, though people are still tired from the last one.', 'Company event');
  } },
  { id: 'lunch', re: /\b(coffee|lunch|walk) (with|together)\b|\bgrab (a )?(coffee|lunch)\b/, when: (c) => c.aud.length === 1 && c.aud[0].id !== 'aide', run(c) { const s = c.aud[0]; if (!cool(c.g, 'lunch' + s.id, 10)) return say1(s, 'Again? I am flattered, but I really should finish something today.'); s.morale = clamp(s.morale + 7, 0, 100); return say1(s, `I would love that. ${secret(c.g, s)}`); } },
  { id: 'train', re: /\b(train|training|workshop|course|upskill|coach)\b/, not: /^ (how|why|what|did)\b/, run(c) { const { g } = c, w = owner(c, 'hr', ['trn', 'hrm', 'chro']), list = c.who ? [c.who] : c.dept && c.dept.id !== 'hr' ? inDept(g, c.dept.id) : g.staff, fresh = cool(g, 'train', 30), cost = list.length * 380; E.spend(g, cost); for (const s of list) { s.skill = clamp(s.skill + (fresh ? 3 : 1), 0, 100); s.morale = clamp(s.morale + 2, 0, 100); } return act(w, `Training for ${c.who ? c.who.name : c.dept && c.dept.id !== 'hr' ? c.dept.n : 'every department'} is arranged, ${money(cost)} in total.${fresh ? ' Skills go up by about 3 points.' : ' They had a course recently, so expect less from it.'}`, 'Training'); } },
  { id: 'rest', re: /\b(day off|holiday|vacation|time off|rest day|long weekend|take a break|leave early|go home)\b/, run(c) { const { g } = c, s = c.who || c.you, list = s ? [s] : c.dept ? inDept(g, c.dept.id) : g.staff, fresh = cool(g, 'rest' + (s?.id || c.dept?.id || ''), 20); for (const x of list) x.morale = clamp(x.morale + (fresh ? 8 : 2), 0, 100); if (!s) E.spend(g, list.length * 60); return act(c.you ? s : owner(c, 'hr', ['hrm', 'hrbp']), c.you ? inCharacter(g, s, 'rest', 'Thank you, I needed that. I will be back with fresh energy.') : `${s ? s.name : c.dept ? c.dept.n : 'Everybody'} gets the day off. You just became very popular.`, 'Day off'); } },
  { id: 'overtime', re: /\b(overtime|work (harder|faster|late|weekend)|speed up|hurry|faster|push (the )?(team|project))\b/, run(c) { const { g } = c, w = owner(c, 'deliver', ['pmm', 'pm', 'sem', 'coo']); if (g.boost && g.boost.until > g.day) return say1(w, 'We are already pushing at full speed. Any more and people will break.'); g.boost = { until: g.day + 15, v: 0.18 }; for (const s of inFn(g, 'deliver')) s.morale = clamp(s.morale - (s.habits.includes('family') ? 11 : 6), 0, 100); return act(w, 'Understood. Three weeks of overtime, about 18% more output. It costs us some goodwill, so please thank them afterwards.', 'Overtime for three weeks'); } },
  { id: 'wfh', re: /\b(work from home|wfh|remote work|hybrid|home office)\b/, run(c) { const f = cool(c.g, 'wfh', 120); if (f) for (const s of c.g.staff) s.morale = clamp(s.morale + 5, 0, 100); return act(owner(c, 'hr', ['hrm', 'chro']), f ? 'Two home days a week, starting now. Most people are delighted, one manager is not.' : 'The home office rule is already in place, and people like it.', 'Home office'); } },
  { id: 'campaign', re: /\b(campaign|marketing budget|advertis\w+|\bads?\b|promotion campaign|brand awareness|social media|influencer)\b/, not: /^ (how|why|what|did)\b/, run(c) { const { g } = c, w = owner(c, 'marketing', ['mktm', 'cmo', 'dig']), base = E.monthlyCost(g), cost = Math.min(c.amount || Math.round(base * 0.08), g.cash * 0.8); if (cost < 500) return say1(w, 'We do not have the cash for a campaign at the moment.'); E.spend(g, cost); const pw = Math.min(12, Math.sqrt(cost / base) * 16) * (cool(g, 'camp', 20) ? 1 : 0.4) * (0.6 + E.rnd(g) * 0.8); g.brand = clamp(g.brand + pw, 0, 100); const m = g.mrr * pw * 0.0016; E.grow(g, m); return act(w, `The campaign runs with ${money(cost)}. First numbers: brand +${pw.toFixed(1)} and about ${money(m)} new monthly revenue.${flavour(g, w)}`, `Campaign ${money(cost)}`); } },
  { id: 'price', re: /\b(raise|increase|lower|reduce|cut|drop)\b[^.]*\bprices?\b/, run(c) { const { g } = c, w = owner(c, 'sales', ['salm', 'ceo', 'ae']); if (g.pay) return ORDERS.find((x) => x.id === 'mdr').run(c); if (!cool(g, 'price', 60)) return say1(w, 'We changed prices recently. Customers need a couple of months before the next change.'); const up = /raise|increase/.test(c.t), p = clamp(c.pct || 5, 1, 30); if (up) { const lost = (p / 100) * (0.35 + (60 - g.rep) / 100 + p / 40); const net = p / 100 - lost; E.grow(g, g.mrr * net); g.rep = clamp(g.rep - p * 0.25, 0, 100); return act(w, `Prices are up ${p}%. After the customers who left, monthly revenue changed by ${net >= 0 ? '+' : ''}${(net * 100).toFixed(1)}%.`, `Prices +${p}%`); } E.grow(g, -g.mrr * (p / 260)); g.rep = clamp(g.rep + p * 0.3, 0, 100); g.brand = clamp(g.brand + p * 0.3, 0, 100); return act(w, `Prices are down ${p}%. Customers like it. We earn a little less now and should win more deals.`, `Prices -${p}%`); } },
  { id: 'audit', re: /\b(security (audit|test|review|check)|audit[^.]*security|(improve|strengthen|fix|increase)[^.]*security|penetration|hackers?|firewall)\b/, not: /^ (how|why|what|did)\b/, run(c) { const { g } = c, w = owner(c, 'security', ['secm', 'soc', 'cto']), cost = Math.round(E.monthlyCost(g) * 0.05), v = cool(g, 'audit', 25) ? 13 : 3; E.spend(g, cost); g.secu = clamp(g.secu + v, 0, 100); return act(w, `Audit finished for ${money(cost)}. We closed ${E.int(g, 4, 19)} weak spots, security is now ${Math.round(g.secu)} out of 100.`, `Security +${v}`); } },
  { id: 'infra', re: /\b(upgrade|improve|fix|replace|move)\b[^.]*\b(infra\w*|servers?|network|cloud|systems?|wi-?fi|hardware)\b/, not: /^ (how|why|what|did)\b/, run(c) { const { g } = c, w = owner(c, 'infra', ['infm', 'dom', 'cto']), cost = Math.round(E.monthlyCost(g) * 0.06), v = cool(g, 'infra', 25) ? 12 : 3; E.spend(g, cost); g.infra = clamp(g.infra + v, 0, 100); return act(w, `The upgrade is live and cost ${money(cost)}. System health is at ${Math.round(g.infra)} out of 100.${flavour(g, w)}`, `Uptime +${v}`); } },
  { id: 'loan', re: /\b(loan|borrow|bank credit|financing)\b/, not: /^ (how|why|what|did)\b/, run(c) { const { g } = c, w = owner(c, 'finance', ['cfo', 'finm']); if (g.loan) return say1(w, `We still owe the bank ${money(g.loan.left)}. They will not lend more until that is paid.`); const a = clamp(c.amount || E.monthlyCost(g) * 2, 1000, E.monthlyCost(g) * 4); const r = E.takeLoan(g, a); return act(w, `The bank agreed: ${r}.`, 'Bank loan'); } },
  { id: 'product', re: /\b(launch|develop|build|create|design|release|invent)\b[^.]*\b(product|app|feature|service|platform|website|system|software|tool|game)\b/, not: /^ (how|why|what|when|did)\b/, run(c) { const { g } = c, w = owner(c, 'rnd').id !== 'aide' && inFn(g, 'rnd').length ? owner(c, 'rnd') : owner(c, 'deliver', ['cto', 'opsm', 'sem', 'pmm']), cost = Math.round(E.monthlyCost(g) * 0.07); E.spend(g, cost); const t = E.addTask(g, w, c.text, 25); return act(w, `I like it. I am putting a small team on it with a budget of ${money(cost)}. You get the result on ${E.dateText(E.dueDate(g, t.due), { day: 'numeric', month: 'short' })}.${flavour(g, w)}`, 'New product work'); } },
  { id: 'deals', re: /\b(more|new|find|get|win|bring|increase|boost|push|grow)\b[^.]*\b(sales|deals?|customers?|clients?|merchants?|leads?|contracts?|revenue|orders|business)\b/, not: /^ (how|why|what|when|did)\b/, run(c) { const { g } = c, w = owner(c, 'sales', ['salm', 'ae', 'srep']); if (!inFn(g, 'sales').length) return say1(g.aide, 'We have no sales people left. Shall I ask HR to hire some? Just say "hire two sales people".'); if (!cool(g, 'deals', 10)) return say1(w, 'We called everybody on the list this week. Give us a few more days, the next ones are warming up.'); const n = E.rnd(g) < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) E.dealProposal(g); for (const s of inFn(g, 'sales')) s.morale = clamp(s.morale - 2, 0, 100); return act(w, `We spent the day on the phone and have ${n} serious lead${n > 1 ? 's' : ''}. ${g.auto[w.role] ? 'The team is already negotiating.' : `Look in your decisions.`}`, `${n} new lead${n > 1 ? 's' : ''}`); } },
];

// ---------- questions and small talk ----------
const secret = (g, s) => pick(g, [`Between us, my habit is this: ${HABITS[s.habits[0]].d.toLowerCase()}`, `Colleagues describe me as "${HABITS[s.habits[1]].n.toLowerCase()}". ${HABITS[s.habits[1]].d}`, `I have been here since ${E.dateText(s.joined, { month: 'long', year: 'numeric' })} and I still like coming in.`]);
export function mood(g, s) {
  if (g.inbox.some((d) => d.kind === 'resign' && d.ref.sid === s.id)) return 'Honestly? I have an offer from another company on my table and I have not decided yet.';
  const pay = s.salary / E.market(g, s), tail = pay < 0.92 ? ' My salary is below what others pay, if I may say so.' : '';
  return (s.morale > 78 ? 'Really good, thank you. I enjoy coming to work.' : s.morale > 60 ? 'I am doing well. Busy, but in a good way.' : s.morale > 42 ? 'It has been better. I could use a break or a kind word.' : 'Not great. I am tired, and I have started to look around.') + tail;
}
export function status(g, s) {
  const d = dept(g, s.dept), L = Math.round(E.load(g) * 100), r = Math.round(E.ratio(g, d?.fn) * 100), n = d ? inDept(g, d.id).length : 0, lm = E.lastMonth(g);
  const late = g.projects.filter((p) => p.late).length;
  switch (s.id === 'aide' ? 'aide' : d?.fn) {
    case 'aide': case 'lead': return `We have ${money(g.cash)} in the bank. ${income(g)}. We are ${g.staff.length} people, ${g.projects.length} active projects, delivery teams at ${L}%. ${lm.rev ? `Last month: ${money(lm.profit)} ${lm.profit >= 0 ? 'profit' : 'loss'}.` : 'Our first month is still running.'}`;
    case 'finance': return `Cash is ${money(g.cash)}, enough for ${Math.max(0, E.runway(g)).toFixed(1)} months of costs. We spend ${money(E.monthlyCost(g))} a month before materials, of which ${money(E.payroll(g))} is salaries.${lm.rev ? ` Last month closed at ${money(lm.profit)}.` : ''}${g.loan ? ` We owe the bank ${money(g.loan.left)}.` : ''}`;
    case 'sales': return `${income(g)}. ${g.inbox.filter((x) => x.kind === 'deal').length} deals wait for an answer. ${g.market > 1.08 ? 'The market is hot.' : g.market < 0.92 ? 'The market is slow right now.' : 'The market is normal.'} My team covers ${r}% of what this company size needs.`;
    case 'marketing': return `Brand strength is ${Math.round(g.brand)} and reputation ${Math.round(g.rep)}, both out of 100. ${g.brand < 45 ? 'We need a campaign to get noticed.' : 'People know our name.'}`;
    case 'hr': return `We are ${g.staff.length} people with an average morale of ${Math.round(E.avgMorale(g))}. ${g.vac.length ? `${g.vac.length} position${g.vac.length > 1 ? 's are' : ' is'} open.` : 'No open positions.'} ${g.staff.filter((x) => x.morale < 42).length} people look unhappy.${g.freeze ? ' Hiring is frozen.' : ''}`;
    case 'deliver': { const p = [...g.projects].sort((a, b) => a.due - b.due)[0]; return `${d.n} has ${n} people and the delivery teams run at ${L}%. ${p ? `Next deadline: ${p.n} for ${p.client}, ${Math.round((p.done / p.effort) * 100)}% done.` : 'No projects right now, we could take more.'}${late ? ` ${late} project${late > 1 ? 's are' : ' is'} late.` : ''}`; }
    case 'infra': return `System health is ${Math.round(g.infra)} out of 100. ${g.infra < 50 ? 'I am worried about an outage. We need an upgrade.' : 'No outages expected.'}`;
    case 'security': return `Security is at ${Math.round(g.secu)} out of 100. ${g.secu < 50 ? 'We have gaps. An audit would help.' : 'No open incidents.'}`;
    case 'itsup': return `${E.int(g, 6, 40)} open tickets, most of them passwords. My team covers ${r}% of what the company needs.`;
    case 'support': return `Customers rate us ${(2.6 + g.rep / 45).toFixed(1)} out of 5. My team covers ${r}% of the demand.${r < 85 ? ' The queue is getting long.' : ''}`;
    case 'legal': return 'No open lawsuits that worry me. Contracts are reviewed within two days.';
    case 'rnd': return `${n} people in ${d.n}. Product quality is ${Math.round(g.prod)} out of 100, and our work shows up there over time.`;
    default: return `${d ? d.n : 'My desk'} is running normally with ${n} people.`;
  }
}
const IDEAS = {
  lead: (g) => (E.load(g) > 1.1 ? 'Hire before we sign more. Late projects cost us reputation.' : 'We have room, so let us push sales this month.'), finance: (g) => (E.runway(g) < 3 ? 'Protect the cash. No big spending until we have three months in the bank.' : 'We have a healthy cushion. I would invest in people who bring in revenue.'),
  hr: (g) => (E.avgMorale(g) < 60 ? 'Morale is slipping. A team event or a small raise would pay for itself.' : 'Keep our best people close. Check who is paid below market.'), sales: (g) => (g.pay ? 'Small shops accept a higher MDR than large chains. Give us one more person and we will visit every street.' : 'Every product we sell can bring a maintenance contract. Let us call old customers first, then find new ones.'), marketing: () => 'A bold video campaign. People forget quiet companies.', deliver: (g) => (g.pay ? 'A shorter checkout. Every payment that does not fail earns us MDR.' : 'Fewer things at once. Quality brings customers back.'),
  infra: () => 'Replace what is old before it breaks on a Friday evening.', security: () => 'A yearly audit. It is boring until the day it is not.', itsup: () => 'New laptops. You would not believe how much time we lose.', support: (g) => (g.pay ? 'Call back every merchant with a failed payment within an hour.' : 'Offer maintenance to everybody who bought last year.'), legal: () => 'Read the contracts before signing, not after.', admin: () => 'Better coffee. I am completely serious.', rnd: () => 'Let us try three small ideas and keep the best one.',
};
const idea = (g, s) => (IDEAS[dept(g, s.dept)?.fn] || IDEAS.lead)(g);
const aside = (g, s) => (s.id === 'aide' ? 'You know me, I keep such things to myself. Ask me about your day or the company instead.' : `I have never been asked that at work. ${secret(g, s)} But ask me about ${dept(g, s.dept).n}, there I know every detail.`);
const low = (x) => (/^([A-Z]{2}|I\b)/.test(x) ? x : x[0].toLowerCase() + x.slice(1));
const JOKES = ['Why do programmers prefer dark mode? Because light attracts bugs.', 'I told my computer I needed a break. It froze.', 'Our meeting about shorter meetings ran over by an hour.', 'I asked Finance for a joke. They said it was not in the budget.', 'The lift and I have a lot in common. We both have ups and downs.'];

const TALK = [
  { id: 'help', re: /\b(help|what can (you|i)|commands?|how does this work)\b/, run: (c) => say1(c.aud[0], 'You can tell us things like: "introduce a new AI department", "hire 2 senior engineers", "give Marketing a 5% raise", "run a campaign with $50k", "how are our finances?", "transfer Kai to Sales" or simply ask how somebody feels.') },
  { id: 'todo', re: /\b(what should (i|we)|advice|advise|recommend|next step|to ?do|priorit\w+|what now|briefing|brief me)\b/, run: (c) => (c.aud.length === 1 && c.aud[0].id !== 'aide' ? say1(c.aud[0], idea(c.g, c.aud[0])) : c.aud.some((s) => s.id !== 'aide') ? { lines: speakers(c, 3).map((s) => [s, idea(c.g, s)]) } : say1(c.g.aide, E.advice(c.g).slice(0, 3).map((x) => x.t).join(' '))) },
  { id: 'hiringq', re: /\b(hiring|recruit\w*|vacanc\w+|candidates?|open positions?)\b/, run: (c) => { const w = owner(c, 'hr', ['rec', 'hrm']); return say1(w, c.g.vac.length ? `I am working on ${c.g.vac.length}: ${c.g.vac.slice(0, 4).map((v) => role(c.g, v.role).name).join(', ')}. Candidates arrive within days.` : 'No open positions at the moment. Tell me who you need.'); } },
  { id: 'who', re: /\bwho\b[^.]*\b(best|top|star|good|worst|lazy|weak|unhappy|sad|leaving|resign|quit|paid|earns?)\b/, run: (c) => { const { g } = c, w = owner(c, 'hr', ['hrm', 'hrbp', 'chro']); const by = (f) => [...g.staff].sort(f).slice(0, 3).map((s) => `${s.name} (${dept(g, s.dept).s})`).join(', '); if (/unhappy|sad|leav|resign|quit/.test(c.t)) return say1(w, `Keep an eye on ${by((a, b) => a.morale - b.morale)}.`); if (/worst|lazy|weak/.test(c.t)) return say1(w, `Between us: ${by((a, b) => E.output(a) / a.salary - E.output(b) / b.salary)} deliver the least for their salary.`); if (/paid|earn/.test(c.t)) return say1(w, `The highest salaries go to ${by((a, b) => b.salary - a.salary)}.`); return say1(w, `Our strongest people are ${by((a, b) => b.skill - a.skill)}.`); } },
  { id: 'offerq', re: /\b(your|current) (salary|pay)\b|\bhow much (do you|are you)\b/, when: (c) => c.aud.length === 1 && c.aud[0].id !== 'aide', run: (c) => { const s = c.aud[0], r = s.salary / E.market(c.g, s); return say1(s, `I earn ${fullMoney(s.salary)} a month. ${r < 0.94 ? 'Friends in the same job elsewhere earn more.' : r > 1.08 ? 'I have no complaints.' : 'I think that is fair.'}`); } },
  { id: 'feel', re: /\b(how are you|how do you feel|how's it going|how is it going|are you (ok|okay|happy|alright|fine)|you good|feeling|enjoy)\b/, run: (c) => ({ lines: speakers(c, 3).map((s) => [s, s.id === 'aide' ? 'Always well when the calendar is in order. And you? Do not forget to eat something.' : mood(c.g, s)]) }) },
  { id: 'habit', re: /\b(habit|hobby|about yourself|who are you|weekend|family|free time|introduce yourself)\b/, run: (c) => { const s = speakers(c, 1)[0]; return say1(s, s.id === 'aide' ? `${s.name}, your secretary. I keep your calendar, your messages and your secrets.` : `I am ${s.name}, ${E.roleTitle(c.g, s)}. ${secret(c.g, s)}`); } },
  { id: 'status', re: /\b(status|report|update|progress|how (is|are|was|were|much|many|long|did)|numbers|results|performance|situation|overview|profit|revenue|cash|money|budget|runway|finances?|morale|projects?|deadline|workload|load|market|customers?|competitors?)\b/, run: (c) => {
    const { g } = c; let s = null; const named = c.who || (c.dept && (c.aud.find((x) => x.dept === c.dept.id) || E.deptHead(g, c.dept.id)));
    if (named) s = named; else if (/profit|revenue|cash|money|budget|runway|financ/.test(c.t)) s = owner(c, 'finance', ['cfo', 'finm', 'ctrl']); else if (/morale|people|staff|headcount/.test(c.t)) s = owner(c, 'hr', ['hrm', 'chro']); else if (/customers?|market|deals/.test(c.t)) s = owner(c, 'sales', ['salm', 'ae']); else if (/project|deadline|workload|\bload\b/.test(c.t)) s = owner(c, 'deliver', ['pmm', 'pm']);
    return s ? say1(s, status(g, s)) : { lines: speakers(c, 4).map((x) => [x, status(g, x)]) };
  } },
  { id: 'idea', re: /\b(ideas?|suggest\w*|think|opinion|improve|better|problems?|issues?|challenges?|grow|strategy|plan)\b/, not: /\b(prepare|write|draft|make|create|send|build|set up|organi[sz]e|arrange|schedule|finish)\b/, run: (c) => ({ lines: speakers(c, 3).map((s) => [s, s.id === 'aide' ? E.advice(c.g)[0].t : idea(c.g, s)]) }) },
  { id: 'scold', re: /\b(disappoint\w*|lazy|terrible|awful|useless|bad (job|work)|unacceptable|angry|stupid|idiots?|too slow|poor (job|work|performance)|shame|fail\w*)\b/, run: (c) => { const list = targets(c); for (const s of list) { s.morale = clamp(s.morale - 6, 0, 100); s.skill = clamp(s.skill + 0.5, 0, 100); } return { lines: list.slice(0, 2).map((s) => [s, s.id === 'aide' ? 'I am sorry. I will do better.' : s.morale < 40 ? 'I am giving everything I have. That was hard to hear.' : c.g.projects.some((p) => p.late) && fnOf(c.g, s) === 'deliver' ? 'You are right. We have a late project, and I will not make excuses for it.' : inCharacter(c.g, s, 'scold', '') || pick(c.g, ['You are right, that was not good enough. I will fix it.', 'Understood. I take responsibility for it.', 'I hear you. Give me a week to turn it around.'])]), act: 'Harsh words: morale down' }; } },
  { id: 'praise', re: /\b(good job|great|well done|excellent|amazing|awesome|proud|fantastic|nice work|good work|brilliant|love (it|your|the)|congrat\w*|keep it up|thank you|thanks|appreciate|perfect|impressive|best)\b/, run: (c) => { const list = targets(c); let hit = 0; for (const s of list) if (s.id !== 'aide' && cool(c.g, 'praise' + s.id, 8)) { s.morale = clamp(s.morale + 5, 0, 100); hit++; } return { lines: (list.length ? list : c.aud).slice(0, 2).map((s) => [s, s.id === 'aide' ? 'It is a pleasure.' : inCharacter(c.g, s, 'praise', '') || pick(c.g, ['Thank you! That means a lot coming from you.', `Thanks, ${c.g.owner}. I will tell the others too.`, 'That made my day. We will keep going.'])]), act: hit ? 'Praise: morale up' : null }; } },
  { id: 'joke', re: /\b(joke|funny|make me laugh)\b/, run: (c) => say1(speakers(c, 1)[0], pick(c.g, JOKES)) },
  { id: 'hello', re: /^ (hi|hello|hey|good (morning|afternoon|evening)|morning|yo|greetings|dear all|hi all)\b/, run: (c) => ({ lines: speakers(c, 2).map((s, i) => [s, i ? pick(c.g, ['Morning!', 'Hello everyone.', 'Good to see you.']) : `Hello, ${c.g.owner}. ${s.id === 'aide' ? 'What can I arrange for you?' : 'What can I do for you?'}`]) }) },
  { id: 'bye', re: /\b(bye|goodbye|see you|that's all|that is all|meeting (is )?over)\b/, run: (c) => say1(c.aud[0], 'Thank you for your time. Back to work, then.') },
];

const say1 = (s, t) => ({ lines: [[s, t]] });
const act = (s, t, what, more = []) => ({ lines: [[s, t], ...more], act: what });
const targets = (c) => (c.who ? [c.who] : c.aud.length === 1 ? c.aud : c.dept ? inDept(c.g, c.dept.id) : c.aud);
function speakers(c, n) { // named person, then the named department, then whoever spoke least recently
  if (c.who) return [c.who];
  if (c.aud.length <= 1) return c.aud;
  const key = (s) => (c.dept && s.dept === c.dept.id ? -1000 : 0) + (s.talk ?? -99);
  const list = [...c.aud].sort((a, b) => key(a) - key(b)).slice(0, Math.min(n, c.aud.length));
  const base = Math.max(0, ...c.aud.map((s) => s.talk ?? 0)); list.forEach((s, i) => { s.talk = base + i + 1; });
  return list;
}
// "Should we", "why did", "do we need": wants an answer, not an action.
const ASKING = /^ (how|why|what|who|when|where|which|whose|should|is|are|was|were|am|will (we|it|they|the)|would (it|we)|can (you|we|they|the team) (finish|deliver|be (ready|faster)|make it|go faster|work faster|do it (faster|sooner))|(do|does|did|have|has) (we|you|they|i|it|the|our|any\w*))\b(?! about (we|hiring|opening|adding))/;
function reply(c, x) { // the right person answers; somebody from another field says who knows best
  const { g, aud } = c;
  if (x.each && aud.length > 1) return { lines: speakers(c, x.each).map((s) => [s, x.t(c, s)]) };
  if (!x.fn) { const s = aud.length > 1 ? (c.dept && aud.find((p) => p.dept === c.dept.id)) || speakers({ ...c, who: null }, 1)[0] : aud[0]; return say1(s, x.t(c, s)); }
  if (aud.length > 1) { const s = owner(c, x.fn); return say1(s, x.t(c, s)); }
  const s = aud[0], fn = fnOf(g, s), t = x.t(c, s);
  if (fn === x.fn || fn === x.also || fn === 'aide' || fn === 'lead') return say1(s, t);
  const w = owner(c, x.fn);
  return say1(s, w.id === 'aide' || w.id === s.id ? t : `${pick(g, [`${w.first} in ${dept(g, w.dept).s} knows this better than I do, but here is what I know.`, `That is more a question for ${w.first} in ${dept(g, w.dept).s}. As far as I know:`])} ${t}`);
}
// "I had a bad day", "we lost a client": wants a human reaction, not a task.
const TELLING = /^ (i|i'm|i am|i've|we|we're|we've|it|it's|this|that|he|she|they|you|you're|my|our|the|yesterday|today)\b/, WANTS = /\b(want|need|would like|should|must|have to|let's|please|make sure|expect|you (will|can|could))\b/;
const SUBJECT = [['finance', /\b(cash|money|profits?|costs?|revenue|budget|loss(es)?)\b/], ['deliver', /\b(deadlines?|projects?|deliver\w*|workload|requirements?|scope)\b/], ['security', /\b(security|hack\w*|breach|data)\b/], ['infra', /\b(servers?|systems?|outage|network)\b/], ['hr', /\b(morale|staff|people|resign\w*|team)\b/], ['sales', /\b(sales|customers?|clients?|merchants?|mdr|competit\w*)\b/]];
const SAD = /\b(again|cancel\w*|changed|complain\w*|tired|bad|sad|stress\w*|worr\w+|afraid|sick|ill|lost|lose|losing|difficult|hard|problem|terrible|exhausted|fail\w*|unhappy|concerned|nervous|late)\b/, GLAD = /\b(happy|glad|good|great|won|win|excited|proud|better|pleased|fun|nice|love)\b/;
function feeling(c, s) {
  const mine = /^ (i|i'm|i am|i've|my)\b/.test(c.t), v = s.id === 'aide';
  const about = SAD.test(c.t) && SUBJECT.find(([, re]) => re.test(c.t));
  if (about) { const w = owner(c, about[0]); return `${mine ? 'I understand.' : pick(c.g, ['That is not good.', 'I heard about it too.'])} ${w.id === 'aide' ? '' : status(c.g, w)} ${about[0] === fnOf(c.g, s) ? `What I suggest: ${low(idea(c.g, s))}` : w.id === 'aide' || w.id === s.id ? 'Tell me what you want us to do.' : `${w.first} can do something about it. Shall I get them?`}`.replace(/\s+/g, ' '); }
  if (SAD.test(c.t)) return mine ? (v ? 'I am sorry to hear that. Shall I clear your afternoon? The company will survive a few hours.' : `I am sorry to hear that, ${c.g.owner}. ${s.morale > 55 ? 'You are not alone in this. Tell me what I can take off your hands.' : 'It has been a hard time for us too.'}`) : 'That worries me too. Tell me what you want us to do and I will start today.';
  if (GLAD.test(c.t)) return mine ? 'That is good to hear. It helps all of us when you are in a good mood.' : 'Good to hear. I will tell the others.';
  return `Thank you for telling me. ${v ? 'Shall I arrange something, or is it just for my information?' : 'Do you want us to act on it, or is it just for my information?'}`;
}
const forward = (c, w) => w.id !== 'aide' && !c.aud.some((s) => s.id === w.id);

function react(c, r) { // colleagues in a meeting comment on a decision
  const { g } = c, spoke = new Set(r.lines.map(([s]) => s.id)), room = c.aud.filter((s) => !spoke.has(s.id) && s.id !== 'aide');
  if (!room.length || c.aud.length < 2) return [];
  const fin = room.find((s) => dept(g, s.dept)?.fn === 'finance' || s.role === 'cfo'), out = [];
  if (fin) out.push([fin, E.runway(g) < 3 ? `Noted, but please be careful. We have cash for ${Math.max(0, E.runway(g)).toFixed(1)} months.` : `Finance is fine with it. We have cash for ${E.runway(g).toFixed(1)} months.`]);
  const other = room.filter((s) => s !== fin); if (other.length) { const s = pick(g, other); out.push([s, pick(g, [`${FN_NAME[dept(g, s.dept)?.fn] || 'My team'} will support this.`, 'Good call. Tell us when you need something from our side.', RAPPORT[s.habits[0]], 'I have one question, but we can take it offline.'])]); }
  return out.slice(0, 2);
}

// ---------- entry point ----------
export function respond(g, text, aud) {
  aud = aud.filter(Boolean); if (!aud.length) aud = [g.aide];
  const c = read(g, text, aud);
  const hit = (list) => list.find((x) => x.re.test(c.t) && !(x.not && x.not.test(c.t)) && (!x.when || x.when(c)));
  const asking = ASKING.test(c.t) || /\bafford\b/.test(c.t);
  let x = asking ? ORDERS.find((o) => ['offer', 'plead'].includes(o.id) && o.re.test(c.t) && o.when(c)) : hit(ORDERS), r;
  if (!['yes', 'no', 'fire', 'closeDept'].includes(x?.id)) g.confirm = null;
  if (!x && !c.q && TELLING.test(c.t) && !WANTS.test(c.t)) c.tell = true;
  const known = !x && !(c.tell && SAD.test(c.t)) && findAnswer(c);
  const more = !x && /^ (why|why not|how so|how come|explain( that| it| more)?|tell me more|go on|more details?|details|really|are you sure)( please)?[ ?!.]*$/.test(c.t);
  if (x) r = x.run(c);
  else if (more) { const s = speakers(c, 1)[0]; r = say1(s, s.id === 'aide' ? `Because of what I see every day: ${E.advice(g).slice(0, 2).map((y) => y.t).join(' ')}` : `Here is what is behind it. ${status(g, s)} My advice: ${low(idea(g, s))}`); }
  else if (known) r = reply(c, known);
  else if (!c.tell && (x = hit(TALK)) || c.tell && (x = hit(TALK.filter((y) => ['scold', 'praise', 'hello', 'bye'].includes(y.id))))) r = x.run(c);
  else if (c.tell) { const s = speakers(c, 1)[0]; r = say1(s, feeling(c, s)); }
  else if (c.q && c.aud.length === 1 && /\b(you|your)\b/.test(c.t) && !c.dept && !c.role) r = say1(aud[0], aside(g, aud[0]));
  else if (c.q) { // nobody knows it by heart, so somebody finds out
    const w = c.dept ? aud.find((s) => s.dept === c.dept.id) || E.deptHead(g, c.dept.id) || aud[0] : speakers(c, 1)[0], k = E.addTask(g, w, text.trim(), E.int(g, 3, 7), true);
    const or = text.match(/\b([\w.+#-]+(?: [\w.+#-]+)?) or ([\w.+#-]+(?: [\w.+#-]+)?)\s*\?/i);
    r = say1(w, `${or ? `My first thought is ${[or[1].replace(/^(use|the|a|an|buy|take|pick|choose) /i, ''), or[2]][(g.day + w.id.length) % 2]}, but I want to check it.` : 'I cannot answer that properly without checking.'} ${w.id === 'aide' ? '' : `In ${dept(g, w.dept)?.s || 'my team'} we have some of the information. `}I will look into it and report to you by ${E.dateText(E.dueDate(g, k.due), { day: 'numeric', month: 'long' })}.`);
  } else if (c.text.trim().split(/\s+/).length < 3) r = say1(speakers(c, 1)[0], 'I am listening. Could you tell me a little more about what you need?');
  else { // any other instruction becomes a real assignment with a report at the end
    const w = c.who || (c.dept && (aud.find((s) => s.dept === c.dept.id) || E.deptHead(g, c.dept.id))) || (aud.length > 1 ? speakers(c, 1)[0] : aud[0]);
    const k = E.addTask(g, w, text.trim(), E.int(g, 5, 11));
    r = act(w, `Understood, I will take care of it. You will have my report by ${E.dateText(E.dueDate(g, k.due), { day: 'numeric', month: 'long' })}.${flavour(g, w)}`, `Assignment for ${w.name}`);
  }
  const lines = [...r.lines];
  const lead = lines[0]?.[0];
  if (lead && forward(c, lead) && aud[0].id !== lead.id && !c.g.over) lines.unshift([aud.find((s) => s.id === 'aide') || aud[0], `That is a matter for ${lead.name}, ${role(g, lead.role).name}. I have asked them to join us.`]);
  if (r.act) { if (ORDERS.includes(x) || !x) lines.push(...react(c, r)); E.log(g, `You asked: ${r.act}.`, 'info'); }
  return { lines: lines.filter(([s, t]) => s && t).map(([s, t]) => ({ from: s.id, name: s.name, t })), act: r.act || null, cmd: r.cmd || null };
}
