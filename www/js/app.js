// Screens, buttons, time and saving. The rules live in engine.js and chat.js.
import { INDUSTRIES, HABITS, GRADES } from './data.js';
import * as E from './engine.js';
import { respond } from './chat.js';
import { prompts, remark, compare } from './answers.js';
import { office, face, esc } from './office.js';
import * as store from './store.js';
import { places } from './plan.js';

const $ = (s, r = document) => r.querySelector(s);
const { money, fullMoney, dateText, byId, dept, role } = E;
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
let G = null;
const fresh = () => ({ view: 'office', play: false, speed: 1, thread: null, list: false, meet: null, open: new Set(), newFrom: Infinity, sheet: null, dirty: 0, chart: null, saved: null, warned: false });
let ui = fresh();
const mouse = matchMedia('(pointer:fine)');

const icon = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  office: '<path d="M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2"/>', inbox: '<path d="M4 13l3-9h10l3 9v7H4zM4 13h5l1 3h4l1-3h5"/>', people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2.500.7 3.500 2.800 3.500 5.500"/>',
  meet: '<path d="M4 5h16v11H9l-5 4z"/>', money: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pause: '<path d="M7 5v14M17 5v14" stroke-width="4"/>', ff: '<path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="currentColor"/>', back: '<path d="M15 5l-7 7 7 7"/>', send: '<path d="M4 12h15M13 6l6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>', walk: '<circle cx="13" cy="4" r="2"/><path d="M9 21l2.500-6 -1.500-3 1-5 3 2 3 1M10 8l-3 2v3M11.500 13l3.500 3 1 5"/>', check: '<path d="M5 13l4 4L19 7"/>', down: '<path d="M6 9l6 6 6-6"/>',
};

// ---------- rendering helpers ----------
function setHTML(el, html, force) { // repaint only on change, keep scroll and focus
  if (!el || el._h === html) return;
  const a = document.activeElement, inside = el.contains(a) && a !== el;
  if (inside && !force && a.matches('input:not([type=checkbox]),textarea,select')) return;
  const key = inside ? (a.id ? '#' + CSS.escape(a.id) : a.dataset.a ? '[data-a="' + a.dataset.a + '"]' + ['id', 'v', 'i'].map((k) => (a.dataset[k] != null ? `[data-${k}="${CSS.escape(a.dataset[k])}"]` : '')).join('') : null) : null;
  const top = el.scrollTop;
  el.innerHTML = html; el._h = html; el.scrollTop = top;
  if (key) $(key, el)?.focus({ preventScroll: true });
}
let toastTimer;
function toast(t, bad) { const el = $('#toast'); el.textContent = t; el.className = 'on' + (bad ? ' bad' : ''); if (el.showPopover) { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.className = ''), Math.min(7000, 2600 + t.length * 35)); }
const hue = (s) => (s?.id === 'aide' ? 330 : dept(G, s?.dept)?.hue);
const bar = (v, label, tone = '') => `<span class="bar ${tone}" role="img" aria-label="${esc(label)} ${Math.round(v)} of 100"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></span>`;
const tone = (v) => (v < 42 ? 'low' : v < 60 ? 'midd' : 'ok');
const short = (ms) => dateText(ms, { day: 'numeric', month: 'short' });
const signed = (v) => (v > 0 ? '+' : '') + money(v);

function render(force) {
  if (!G) return;
  header(); nav(); time();
  const main = $('#main');
  main.className = 'v-' + ui.view + (in3d() && ui.view === 'office' ? ' walk' : '');
  setHTML(main, VIEWS[ui.view](), force);
  if (talking()) setHTML(sheet, chat(true), force);
  show3d();
  paintLines(force); rail();
  if (ui.view === 'money') drawCharts();
}
function header() {
  const lm = E.lastMonth(G), L = E.load(G);
  setHTML($('#top'), `<div class="who"><strong>${esc(G.company)}</strong><div><span>${esc(G.session)}</span>${ui.saved === false ? '<em class="neg">Not saved</em>' : ui.saved ? `<em title="The game saves by itself every few seconds">${icon(I.check, 14)}Saved ${ui.saved}</em>` : ''}</div></div>
  <dl class="kpi"><div><dt>Cash</dt><dd class="${G.cash < 0 ? 'neg' : ''}">${money(G.cash)}</dd></div><div><dt>Last month</dt><dd class="${lm.profit < 0 ? 'neg' : ''}">${lm.rev ? signed(lm.profit) : 'New'}</dd></div><div class="wide"><dt>Morale</dt><dd>${Math.round(E.avgMorale(G))}%</dd></div><div class="wide"><dt>Workload</dt><dd class="${L > 1.15 ? 'neg' : ''}">${Math.round(L * 100)}%</dd></div><div class="wide"><dt>People</dt><dd>${G.staff.length}</dd></div></dl>
  <button class="aide" data-a="aide" aria-label="Ask ${esc(G.aide.name)}, your secretary">${face(G.aide, 330, 40)}${G.unread.aide ? '<i class="dot"></i>' : ''}</button>`);
}
function nav() {
  const un = Object.entries(G.unread).filter(([k, n]) => n && k !== 'aide').length;
  setHTML($('#nav'), [['office', 'Office', 0], ['inbox', 'Decisions', G.inbox.length], ['people', 'People', 0], ['meet', 'Talk', un], ['money', 'Finance', 0], ['menu', 'Sessions', 0]].map(([v, n, c]) => `<button data-a="view" data-v="${v}" ${ui.view === v ? 'aria-current="page"' : ''}>${icon(I[v])}<span>${n}</span>${c ? `<em>${c}</em>` : ''}</button>`).join(''));
}
function time() {
  setHTML($('#time'), `<div class="date"><b>${dateText(G.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b><span>${new Date(G.date).getUTCFullYear()}</span></div>
  <button class="play" data-a="play" aria-label="${ui.play ? 'Pause' : 'Play'}">${icon(ui.play ? I.pause : I.play)}</button>
  <div class="speed" role="group" aria-label="Speed">${[1, 3, 10].map((s) => `<button data-a="speed" data-v="${s}" aria-pressed="${ui.speed === s}">${s}x</button>`).join('')}</div>
  <div class="ff" role="group" aria-label="Fast forward">${icon(I.ff, 18)}<button data-a="skip" data-v="5">1 week</button><button data-a="skip" data-v="21">1 month</button></div>`);
}
function rail() {
  if (!matchMedia('(min-width:1160px)').matches) return;
  setHTML($('#rail'), `<section class="sec"><div class="sechead">${face(G.aide, 330, 48)}<div><strong>${esc(G.aide.name)}</strong><span>Your secretary</span></div></div>${adviceList(3)}<form data-f="askaide" class="ask"><input id="ask-aide" name="t" maxlength="300" autocomplete="off" placeholder="Ask ${esc(G.aide.first)} anything" aria-label="Ask your secretary"><button aria-label="Send">${icon(I.send, 20)}</button></form></section><section class="feed"><h2>Office news</h2>${feed(18)}</section>`);
}
const tips = () => E.advice(G).filter((x) => !(ui.meet && x.go === 'meet'));
const adviceList = (n) => `<ul class="advice">${tips().slice(0, n).map((x, i) => `<li class="${x.hot ? 'hot' : ''}"><p>${esc(x.t)}</p><button data-a="advice" data-i="${i}">${esc(x.b)}</button></li>`).join('')}</ul>`;
const feed = (n) => `<ul class="news">${G.log.slice(0, n).map((x) => `<li class="${esc(x.k)}"><time>${short(x.d)}</time><span>${esc(x.t)}</span></li>`).join('')}</ul>`;

// ---------- screens ----------
const VIEWS = {
  office() {
    if (in3d()) return `<div id="world" class="world"><p>Opening the office…</p></div><div class="walkbar"><button id="place" data-a="places"><span></span>${icon(I.down, 18)}</button><button data-a="lookas" data-v="map">${icon(I.map, 20)}Map</button></div>`;
    const { html, sites } = office(G, ui.meet);
    return `<div class="sky"><div class="jump" role="group" aria-label="Go to building">${can3d ? `<button class="on" data-a="lookas" data-v="walk">${icon(I.walk, 20)}Walk around</button>` : ''}${sites.map((s) => `<button data-a="jump" data-v="site-${esc(s.replace(/\W/g, ''))}">${esc(s)}</button>`).join('')}</div>${html}</div>`;
  },
  inbox() {
    return `<div class="page"><div class="title"><h1>Decisions</h1>${G.inbox.length > 1 ? '<button class="btn quiet" data-a="settle">Follow all suggestions</button>' : ''}</div>
    ${G.inbox.length ? [...G.inbox].sort((a, b) => a.due - b.due).map(card).join('') : `<div class="none"><p>Your desk is clear. Let time run, or call a meeting to start something new.</p><button class="btn" data-a="callmeet">Call a meeting</button></div>`}
    <h2>Recently decided</h2>${G.done.length ? `<ul class="done">${G.done.slice(0, 30).map((d) => `<li><time>${short(d.d)}</time><div><b>${esc(d.title)}</b><p>${esc(d.choice)}. <span>${esc(d.out)}</span></p></div><em>${esc(d.auto ? d.by : 'You')}</em></li>`).join('')}</ul>` : '<p class="mute">Nothing yet.</p>'}</div>`;
  },
  people() {
    const modes = [['manual', 'I approve everything'], ['mixed', 'Managers ask me'], ['auto', 'Everybody decides']], groups = [...new Set(G.depts.map((d) => d.grp))];
    return `<div class="page"><div class="title"><h1>People</h1><div class="row"><button class="btn" data-a="hire">Hire</button><button class="btn quiet" data-a="newdept">New department</button></div></div>
    <section class="panel"><h2>Who may decide without you?</h2><p class="mute">A ticked position accepts its own decisions, always picking what earns the most. Without the tick, everything comes to your desk.</p><div class="seg" role="group" aria-label="Decision mode">${modes.map(([m, n]) => `<button data-a="mode" data-v="${m}" aria-pressed="${G.mode === m}">${n}</button>`).join('')}</div></section>
    ${groups.map((gr) => `<h2>${esc(gr)}</h2>${G.depts.filter((d) => d.grp === gr).map(deptBlock).join('')}`).join('')}</div>`;
  },
  meet() {
    if (ui.meet) return meetingRoom();
    const ids = Object.keys(G.msgs).filter((k) => G.msgs[k].length).sort((a, b) => (a === 'aide' ? -1 : b === 'aide' ? 1 : (G.unread[b] ? 1 : 0) - (G.unread[a] ? 1 : 0) || G.msgs[b].at(-1).d - G.msgs[a].at(-1).d));
    if (!ui.thread) ui.thread = 'aide';
    const old = G.meets;
    return `<div class="talk ${ui.list ? '' : 'inchat'}"><div class="threads"><div class="title"><h1>Talk</h1><button class="btn" data-a="callmeet">Call a meeting</button></div>
      <div class="scrolly">${ids.map((k) => { const s = byId(G, k), last = G.msgs[k].at(-1), nm = s?.name || G.msgs[k].find((m) => m.f === k)?.n || 'Former colleague'; return `<button class="th" data-a="thread" data-id="${esc(k)}" ${ui.thread === k ? 'aria-current="true"' : ''}>${face(s, hue(s))}<span><b>${esc(nm)}</b><small>${esc(k === 'aide' ? 'Secretary' : s ? role(G, s.role).name : 'Left the company')}</small><i>${esc((last.f === 'me' ? 'You: ' : '') + last.t)}</i></span>${G.unread[k] ? '<em class="dot" aria-label="Unread"></em>' : ''}</button>`; }).join('')}
      ${old.length ? `<h2>Past meetings</h2>${old.map((m) => `<button class="th past" data-a="minutes" data-id="${esc(m.id)}"><span><b>${esc(m.title)}</b><small>${short(m.d)}, ${m.ids.length} people${m.acts.length ? `, ${m.acts.length} action${m.acts.length > 1 ? 's' : ''}` : ''}</small></span></button>`).join('')}` : ''}</div></div>${chat()}</div>`;
  },
  money: finance,
  menu() {
    const ind = E.industry(G), rows = store.list();
    return `<div class="page"><div class="title"><h1>Sessions</h1><button class="btn" data-a="newgame">New company</button></div>
    <section class="panel"><h2>This session</h2><form class="inline" data-f="rename"><label for="sname">Name</label><input id="sname" name="t" value="${esc(G.session)}" maxlength="40" required><button class="btn">Rename</button></form><p class="mute">${esc(G.company)}, ${esc(ind.n)}. The game saves by itself every few seconds on this device and remembers where you are standing.</p>
    <div class="row"><button class="btn" data-a="save">Save now</button><button class="btn quiet" data-a="export">Export</button><button class="btn quiet" data-a="import">Import</button><button class="btn danger" data-a="reset">Reset session</button></div></section>
    <h2>Saved sessions</h2><ul class="saves">${rows.map((x) => `<li><div><b>${esc(x.session)}</b><span>${esc(x.company)}, ${short(x.date)} ${new Date(x.date).getUTCFullYear()}, ${money(x.cash)}, ${+x.staff || 0} people${x.over ? ', closed' : ''}</span></div>${x.id === G.id ? '<em>Open now</em>' : `<button class="btn quiet" data-a="load" data-id="${esc(x.id)}">Open</button>`}<button class="btn quiet" data-a="del" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.session)}">Delete</button></li>`).join('')}</ul>
    <section class="panel"><h2>Storage</h2><p class="mute">Clearing the cache removes downloaded app files and loads the newest version. Your saved sessions stay.</p><div class="row"><button class="btn quiet" data-a="cache">Clear cache</button><button class="btn danger" data-a="wipe">Delete all sessions</button></div></section>
    <h2>Office news</h2>${feed(40)}</div>`;
  },
};

function card(d) {
  const s = byId(G, d.from) || G.aide, best = E.bestOption(G, d), left = d.due - G.day, r = d.role && role(G, d.role);
  const hint = (o) => { const c = E.costOf(o), out = []; if (d.kind === 'resign' && o.act === 'counter') { const p = byId(G, d.ref.sid); if (p) out.push(E.chanceWord(E.stayChance(G, p, d.ref, o.amount, o.promote))); return out.join(''); } if (c) out.push('costs ' + money(c)); if (o.cash > 0) out.push('brings ' + money(o.cash)); if (o.p) out.push(Math.round(o.p * 100) + '% chance it works'); if (Math.abs(o.ev) >= 500 && !['resign', 'hire', 'head'].includes(d.kind)) out.push(`about ${signed(o.ev)} over a year`); return out.join(', '); };
  const optBtn = (o, i) => `<button class="opt ${i === best ? 'best' : ''}" data-a="pick" data-id="${d.id}" data-i="${i}"><span><b>${esc(o.l)}</b>${hint(o) ? `<small>${esc(hint(o))}</small>` : ''}</span>${i === best ? '<em>Suggested</em>' : ''}</button>`;
  let body = '';
  if (d.kind === 'hire') body = `<div class="cands">${d.ref.people.map((p, i) => `<div class="cand ${i === best ? 'best' : ''}">${face(p, dept(G, d.dept)?.hue, 48)}<div><b>${esc(p.name)}</b><small>${fullMoney(p.salary)} a month</small><small>${esc(HABITS[p.habits[0]].n)}: ${esc(HABITS[p.habits[0]].d)}</small><label>Skill ${p.skill} ${bar(p.skill, 'Skill')}</label></div><button class="btn" data-a="pick" data-id="${d.id}" data-i="${i}" aria-label="Hire ${esc(p.name)}">Hire</button></div>`).join('')}</div><div class="opts">${optBtn(d.opts[3], 3)}</div>`;
  else body = `<div class="opts">${d.opts.map(optBtn).join('')}</div>`;
  if (d.kind === 'resign') { const p = byId(G, d.ref.sid); if (p) body += `<form class="inline offer" data-f="offer" data-id="${d.id}"><label for="o-${d.id}">Your own offer per month</label><input id="o-${d.id}" name="a" type="number" inputmode="numeric" min="100" step="50" value="${Math.round((d.ref.offer * 1.05) / 50) * 50}">${p.grade !== 'exec' && role(G, p.role).kind === 'i' ? '<label class="chk"><input type="checkbox" name="p"> with promotion</label>' : ''}<button class="btn">Make offer</button><button type="button" class="btn quiet" data-a="talk" data-id="${esc(p.id)}">Talk first</button></form>`; }
  return `<article class="card" id="card-${d.id}"><header>${face(s, hue(s), 44)}<div><b>${esc(s.name)}</b><small>${esc(s.id === 'aide' ? 'Secretary' : E.roleTitle(G, s))}</small></div><time class="${left <= 1 ? 'soon' : ''}">${left <= 0 ? 'Answer today' : `By ${short(E.dueDate(G, d.due))}`}</time></header><h3>${esc(d.title)}</h3><p>${esc(d.body)}</p>${body}${r ? `<label class="chk auto"><input type="checkbox" data-a="autorole" data-id="${esc(d.role)}"> Let the ${esc(r.name)} decide from now on</label>` : ''}</article>`;
}

function deptBlock(d) {
  const list = E.inDept(G, d.id), on = d.roles.filter((r) => G.auto[r.id]).length, cover = d.fn === 'deliver' ? null : Math.round(E.ratio(G, d.fn) * 100), open = ui.open.has(d.id);
  return `<section class="dept" id="dept-${esc(d.id)}" style="--h:${+d.hue || 0}"><div class="dh"><button data-a="toggle" data-id="${esc(d.id)}" aria-expanded="${open}"><b>${esc(d.n)}</b><small>${list.length} ${list.length === 1 ? 'person' : 'people'}, ${esc(d.site)}${d.site === 'HQ Tower' ? ` floor ${+d.floor}` : ''}${cover != null && G.base[d.fn] ? `, covers ${cover}% of the need` : ''}</small></button><label class="chk"><input type="checkbox" id="ad-${esc(d.id)}" data-a="autodept" data-id="${esc(d.id)}" ${on === d.roles.length ? 'checked' : ''} ${on && on < d.roles.length ? 'data-some' : ''}> Auto accept</label></div>
  ${open ? `<ul class="roles">${d.roles.map((r) => { const ps = list.filter((s) => s.role === r.id), st = G.stats[r.id], v = G.vac.filter((x) => x.role === r.id && x.dept === d.id).length; return `<li><div class="rh"><b>${esc(r.name)}</b><label class="chk"><input type="checkbox" id="ar-${esc(r.id)}" data-a="autorole" data-id="${esc(r.id)}" ${G.auto[r.id] ? 'checked' : ''}> Auto accept</label></div>${st ? `<small>${st.n} decision${st.n > 1 ? 's' : ''} so far, about ${signed(st.ev)} over a year</small>` : ''}<div class="chips">${ps.map((s) => `<button data-a="person" data-id="${esc(s.id)}">${face(s, d.hue, 32)}<span>${esc(s.name)}<small>${esc(E.grade(s.grade).n)}</small></span></button>`).join('')}${v ? `<span class="vac">${v} position${v > 1 ? 's' : ''} open</span>` : ''}${!ps.length && !v ? '<span class="mute">Nobody yet</span>' : ''}</div></li>`; }).join('')}</ul><div class="row"><button class="btn quiet" data-a="hire" data-id="${esc(d.id)}">Hire for ${esc(d.s)}</button><button class="btn quiet" data-a="meetdept" data-id="${esc(d.id)}">Meet this department</button></div>` : ''}</section>`;
}

function promptsFor(aud) {
  return `<div class="prompts">${prompts(G, aud).map((t) => `<button data-a="prompt" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
}
const composer = (ph, aud) => `${promptsFor(aud)}<form class="compose" data-f="send"><input id="msg" name="t" maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="${esc(ph)}" aria-label="${esc(ph)}"><button aria-label="Send">${icon(I.send)}</button></form>`;
const waiting = (id) => G.inbox.filter((d) => d.from === id || (d.kind === 'resign' && d.ref.sid === id));
function chat(popup) {
  const k = ui.thread, s = byId(G, k), nm = s?.name || G.msgs[k]?.find((m) => m.f === k)?.n || 'Former colleague';
  return `<section class="chat"><header>${popup ? '' : `<button class="icon back" data-a="threads" aria-label="All conversations">${icon(I.back)}</button>`}${face(s, hue(s), 44)}<div><b ${popup ? 'id="sheet-title"' : ''}>${esc(nm)}</b><small>${esc(k === 'aide' ? 'Your secretary' : s ? `${E.roleTitle(G, s)}, ${dept(G, s.dept)?.n}` : 'Left the company')}</small></div>${s && k !== 'aide' ? `<button class="btn quiet" data-a="person" data-id="${esc(k)}">Profile</button>` : ''}${popup ? `<button class="icon" data-a="close" aria-label="Close">${icon(I.x)}</button>` : ''}</header>${k === 'aide' ? adviceList(2) : s && waiting(k).length ? `<ul class="advice">${waiting(k).slice(0, 2).map((d) => `<li class="hot"><p>${esc(d.title)}</p><button data-a="decide" data-id="${esc(d.id)}">Answer now</button></li>`).join('')}</ul>` : ''}<div id="lines" class="lines" aria-live="polite"></div>${s ? composer('Message ' + s.first, [s]) : ''}</section>`;
}
function seats(n) { // n places spread evenly along the table edge, leaving a gap for you
  const pts = [], from = Math.PI * 0.64, to = Math.PI * 2.36; let len = 0;
  for (let i = 0; i <= 240; i++) { const a = from + ((to - from) * i) / 240, p = [42 * Math.cos(a), 36 * Math.sin(a)]; if (i) len += Math.hypot((p[0] - pts[i - 1][0]) * 1.5, p[1] - pts[i - 1][1]); pts.push([...p, len]); }
  return Array.from({ length: n }, (_, i) => pts.find((p) => p[2] >= (len * (i + 0.5)) / n));
}
function meetingRoom() {
  const m = ui.meet, ps = m.ids.map((i) => byId(G, i)).filter(Boolean), last = m.lines.at(-1)?.f;
  const spots = seats(ps.length), size = ps.length > 9 ? 36 : 44;
  const seat = (s, i) => { const [x, y] = spots[i]; return `<button class="seat ${last === s.id ? 'speaking' : ''}" style="left:${(50 + x).toFixed(1)}%;top:${(51 + y).toFixed(1)}%" data-a="mention" data-v="${esc(s.first)}" aria-label="Address ${esc(s.name)}">${face(s, hue(s), size)}<b>${esc(s.first)}</b></button>`; };
  return `<div class="meeting"><header><div><h1>${esc(m.title)}</h1><small>${ps.length} ${ps.length === 1 ? 'person' : 'people'} in the boardroom. Tap somebody to speak to them.</small></div><button class="btn danger" data-a="endmeet">End meeting</button></header>${in3d() ? '<div id="world" class="world"><p>Everybody is walking to the boardroom…</p></div>' : `<div class="boardroom"><div class="oval"></div>${ps.map(seat).join('')}<span class="seat me">${face({ look: [1, 4, 0] }, null, 48)}<b>You</b></span></div>`}<div id="lines" class="lines" aria-live="polite"></div>${composer('Speak to the room', ps)}</div>`;
}
function paintLines(force) {
  const el = $('#lines'); if (!el) return;
  const meet = room(), list = meet ? meet.lines : G.msgs[ui.thread] || [];
  if (!meet && G.unread[ui.thread] && !(ui.list && matchMedia('(max-width:759px)').matches)) { G.unread[ui.thread] = 0; ui.dirty++; nav(); header(); }
  const html = list.map((m, i) => { const s = byId(G, m.f), group = meet || (m.f !== 'me' && m.f !== ui.thread), isNew = i >= ui.newFrom; return m.f === 'note' ? `<p class="note">${esc(m.t)}</p>` : `<div class="line ${m.f === 'me' ? 'me' : ''} ${isNew ? 'new' : ''}" ${isNew ? `style="--i:${i - ui.newFrom}"` : ''}>${m.f === 'me' ? '' : face(s, hue(s), 34)}<p>${group && m.f !== 'me' ? `<b>${esc(m.n || s?.name)}${s && s.id !== 'aide' ? `<small>${esc(role(G, s.role).name)}</small>` : ''}</b>` : ''}${esc(m.t)}</p></div>`; }).join('') || '<p class="note">Say hello, ask a question or give an instruction.</p>';
  if (el._h !== html) { el.innerHTML = html; el._h = html; el.scrollTop = el.scrollHeight; }
}

const rateForm = (f) => { const r = Object.fromEntries(G.pay.ch.map((c) => [c.id, parseFloat(f.get(c.id))])); return Object.values(r).every((v) => v > 0) ? r : null; };
function finance() {
  const lm = E.lastMonth(G), names = E.CATS, pay = G.pay, share = (v, all) => Math.round((v / Math.max(1, all)) * 100) + '%';
  const stat = (n, v, sub) => `<div><dt>${n}</dt><dd>${v}</dd>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const h = G.hist.slice(1);
  return `<div class="page"><div class="title"><h1>Finance</h1></div><dl class="stats">${stat('Company value', money(E.worth(G)))}${stat('Cash', money(G.cash), `lasts ${Math.max(0, E.runway(G)).toFixed(1)} months without income`)}${pay ? stat('MDR revenue', money(G.mrr), `per month, ${money(E.kept(G))} after card fees`) : stat('Sales and maintenance', money(G.mrr), 'per month')}${stat('Fixed costs', money(E.monthlyCost(G)), 'per month')}</dl>
  <section class="panel"><h2>How you earn</h2>${pay ? `<p>You earn an MDR, a percentage of every payment your merchants take. ${Math.round(pay.merchants).toLocaleString('en-US')} merchants process ${money(E.volume(G))} a month at ${E.pc(E.mdr(G))} on average.</p><div class="scrollx"><table><thead><tr><th>Payment type</th><th>Volume</th><th>Your MDR</th><th>Card fees</th><th>You keep</th></tr></thead><tbody>${pay.ch.map((c) => `<tr><td>${esc(c.n)}</td><td>${money(c.vol)}</td><td>${E.pc(c.mdr)}</td><td>${E.pc(c.fee)}</td><td>${money((c.vol * (c.mdr - c.fee)) / 100)}</td></tr>`).join('')}</tbody></table></div>
    <form class="rates" data-f="rates">${pay.ch.map((c) => `<label>${esc(c.n)}<span><input name="${esc(c.id)}" type="number" step="0.01" min="${(c.fee + 0.05).toFixed(2)}" max="6" value="${c.mdr.toFixed(2)}" inputmode="decimal" required>%</span></label>`).join('')}<button class="btn primary">Set MDR</button></form><p class="mute" id="fc">A higher MDR earns more per payment, but merchants leave over the next two months. A lower one attracts them.</p>`
    : `<p>You earn from selling your ${esc(E.industry(G).product)} and from maintenance contracts afterwards. Every delivered order adds a contract.</p><div class="scrollx"><table><thead><tr><th>Income</th><th>Per month</th><th>Share</th></tr></thead><tbody><tr><td>Product sales</td><td>${money(E.productSales(G))}</td><td>${share(E.productSales(G), G.mrr)}</td></tr><tr><td>Maintenance, ${Math.round(G.contracts)} contracts</td><td>${money(G.maint)}</td><td>${share(G.maint, G.mrr)}</td></tr></tbody></table></div>`}</section>
  <section class="panel"><h2>Revenue and cost per month</h2>${h.length ? '<div class="legend"><span class="k1">Revenue</span><span class="k2">Cost</span></div><div class="plot" id="c1"></div><h2>Profit per month</h2><div class="plot small" id="c2"></div>' : '<p class="mute">The chart starts when the first month closes.</p>'}</section>
  ${h.length ? `<details class="panel" ${ui.open.has('_table') ? 'open' : ''} data-key="_table"><summary>All months as a table</summary><div class="scrollx"><table><thead><tr><th>Month</th><th>Revenue</th><th>Cost</th><th>Profit</th><th>Cash</th></tr></thead><tbody>${[...h].reverse().map((x) => `<tr><td>${dateText(x.d, { month: 'short', year: 'numeric' })}</td><td>${money(x.rev)}</td><td>${money(x.cost)}</td><td class="${x.profit < 0 ? 'neg' : ''}">${money(x.profit)}</td><td>${money(x.cash)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}
  <div class="two"><section class="panel"><h2>${pay ? 'Merchants being connected' : 'Orders in progress'}</h2>${G.projects.length ? `<ul class="proj">${[...G.projects].sort((a, b) => a.due - b.due).map((p) => `<li><b>${esc(p.n)}</b><span>${esc(p.client)}, ${E.worthOf(G, p)}</span>${bar((p.done / p.effort) * 100, 'Progress', p.late ? 'low' : 'ok')}<small class="${p.late ? 'neg' : ''}">${p.late ? 'Late' : 'Due ' + short(E.dueDate(G, p.due))}, ${Math.round((p.done / p.effort) * 100)}% done</small></li>`).join('')}</ul>` : `<p class="mute">${pay ? 'Nobody is being connected. Ask Sales for more merchants.' : 'No active orders. Ask Sales for more customers.'}</p>`}</section>
  <section class="panel"><h2>${lm.cats ? 'Where the money went last month' : 'This month so far'}</h2><table class="plain"><tbody>${Object.entries(lm.cats || G.m).filter(([, v]) => Math.abs(v) > 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${names[k] || esc(k)}</td><td class="${v < 0 ? 'neg' : ''}">${money(v)}</td></tr>`).join('')}</tbody></table></section></div>
  <section class="panel"><h2>Company health</h2><ul class="health">${[['Reputation', G.rep], ['Brand', G.brand], ['Quality', G.prod], ['Security', G.secu], ['Systems uptime', G.infra], ['Morale', E.avgMorale(G)]].map(([n, v]) => `<li><span>${n}</span>${bar(v, n, tone(v))}<b>${Math.round(v)}</b></li>`).join('')}</ul></section></div>`;
}

// ---------- charts ----------
function ticks(lo, hi, n = 4) { const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= raw), a = []; for (let v = Math.floor(lo / st) * st; v <= hi + st * 0.999; v += st) a.push(v); return a; }
function plot(el, rows, kind) {
  if (!el) return;
  const W = el.clientWidth, H = el.clientHeight, L = 54, R = kind === 'line' ? 14 : 14, T = 12, B = 26; if (W < 50) return;
  const vals = kind === 'line' ? rows.flatMap((r) => [r.rev, r.cost]) : rows.map((r) => r.profit), ty = ticks(Math.min(0, ...vals), Math.max(1, ...vals), kind === 'line' ? 4 : 2), lo = ty[0], hi = ty.at(-1);
  const band = (W - L - R) / rows.length, x = (i) => L + band * (i + 0.5), y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo)), every = Math.ceil(46 / band);
  const grid = ty.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="${Math.abs(v) < 1e-6 ? 'zero' : 'grid'}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${money(v)}</text>`).join('') + rows.map((r, i) => (i % every ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${dateText(r.d, { month: 'short' })}</text>`)).join('');
  const path = (k) => rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(r[k]).toFixed(1)}`).join('');
  const w = Math.min(24, Math.max(3, band - 2)), rb = (i, v) => { const a = y(0), b = y(v), r = Math.min(4, Math.abs(a - b), w / 2), s = v >= 0 ? 1 : -1, l = x(i) - w / 2; return `<path class="${v >= 0 ? 'up' : 'down'}" d="M${l} ${a}V${b + s * r}Q${l} ${b} ${l + r} ${b}H${l + w - r}Q${l + w} ${b} ${l + w} ${b + s * r}V${a}z"/>`; };
  const marks = kind === 'line' ? `<path class="s1" d="${path('rev')}"/><path class="s2" d="${path('cost')}"/>${['rev', 'cost'].map((k, n) => `<circle class="e${n + 1}" cx="${x(rows.length - 1)}" cy="${y(rows.at(-1)[k])}" r="4.500"/>`).join('')}` : rows.map((r, i) => rb(i, r.profit)).join('');
  const html = `<svg width="${W}" height="${H}" role="img" aria-label="${kind === 'line' ? 'Revenue and cost' : 'Profit'} per month, see the table for values">${grid}${marks}<line class="cross" y1="${T}" y2="${H - B}" hidden/></svg><div class="tip" hidden></div>`;
  if (el._h === html) return; el.innerHTML = html; el._h = html;
  el.onpointermove = (e) => { const i = Math.max(0, Math.min(rows.length - 1, Math.floor((e.clientX - el.getBoundingClientRect().left - L) / band))), r = rows[i], c = $('.cross', el), t = $('.tip', el); c.removeAttribute('hidden'); c.setAttribute('x1', x(i)); c.setAttribute('x2', x(i)); t.hidden = false; t.innerHTML = `<b>${dateText(r.d, { month: 'long', year: 'numeric' })}</b>${kind === 'line' ? `<span class="k1">Revenue ${money(r.rev)}</span><span class="k2">Cost ${money(r.cost)}</span>` : `<span>Profit ${money(r.profit)}</span>`}`; t.style.left = Math.max(0, Math.min(W - t.offsetWidth, x(i) + (x(i) > W / 2 ? -t.offsetWidth - 10 : 10))) + 'px'; };
  el.onpointerleave = () => { $('.cross', el)?.setAttribute('hidden', ''); const t = $('.tip', el); if (t) t.hidden = true; };
}
function drawCharts() { const h = G.hist.slice(1).slice(-24); if (h.length) { plot($('#c1'), h, 'line'); plot($('#c2'), h, 'bar'); } }

// ---------- sheets ----------
const sheet = $('#sheet');
function openSheet(title, html, kind = '') { sheet.dataset.k = kind; sheet._h = null; sheet.innerHTML = `<div class="sh"><header><h2 id="sheet-title">${esc(title)}</h2><button class="icon" data-a="close" aria-label="Close">${icon(I.x)}</button></header>${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const closeSheet = () => sheet.open && sheet.close();
function ask(title, text, yes, fn, danger = true) { ui.confirm = fn; openSheet(title, `<p>${esc(text)}</p><div class="row end"><button class="btn quiet" data-a="close">Cancel</button><button class="btn ${danger ? 'danger' : ''}" data-a="confirm">${esc(yes)}</button></div>`); }
sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
sheet.addEventListener('close', () => { if (sheet.open) return; sheet.dataset.k = ''; if (G) { render(); if (ui.view === 'office') $('.view')?.focus({ preventScroll: true }); } });
// In the 3D office people answer in a window on top of it, so you stay where you are.
const talking = () => sheet.open && sheet.dataset.k === 'talk', room = () => (talking() ? null : ui.meet);
function talkSheet(id) {
  Object.assign(ui, { thread: id, list: false, newFrom: Infinity }); G.msgs[id] ||= []; sheet.dataset.k = 'talk'; sheet._h = null; setHTML(sheet, chat(true), true);
  if (!sheet.open) sheet.showModal(); if (mouse.matches) $('#msg')?.focus(); render(true);
}
const cardSheet = (d) => openSheet('Needs your answer', card(d), 'card');
function placesSheet() {
  const here = world?.here(), all = places(G), sites = [...new Set(all.map((p) => p.site))], staff = [G.aide, ...[...G.staff].sort((a, b) => a.name.localeCompare(b.name))];
  openSheet('Where to?', `<form class="inline" data-f="find"><select name="id" aria-label="Person">${staff.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}, ${esc(s.id === 'aide' ? 'Secretary' : role(G, s.role).name)}</option>`).join('')}</select><button class="btn">Go to this person</button></form>
  ${sites.map((site) => `<div><h3>${esc(site)}</h3><ul class="lifts">${all.filter((p) => p.site === site).map((p) => `<li><button data-a="travel" data-v="${esc(p.id)}" ${p.id === here ? 'aria-current="true"' : ''}><b>${p.floor || 'G'}</b><span>${esc(p.name)}${p.id === here ? '<small>You are here</small>' : ''}</span></button></li>`).join('')}</ul></div>`).join('')}`);
}

function personSheet(s) {
  const m = E.market(G, s), pay = s.salary / m, r = role(G, s.role), quit = G.inbox.find((d) => d.kind === 'resign' && d.ref.sid === s.id);
  openSheet(s.name, `<div class="prof">${face(s, hue(s), 88)}<div><b>${esc(E.roleTitle(G, s))}</b><span>${esc(dept(G, s.dept)?.n)}, since ${dateText(s.joined, { month: 'short', year: 'numeric' })}</span>${quit ? `<em class="warn">Has an offer from ${esc(quit.ref.rival)}</em>` : ''}</div></div>
  <ul class="health"><li><span>Skill</span>${bar(s.skill, 'Skill')}<b>${Math.round(s.skill)}</b></li><li><span>Morale</span>${bar(s.morale, 'Morale', tone(s.morale))}<b>${Math.round(s.morale)}</b></li></ul>
  <p>Earns <b>${fullMoney(s.salary)}</b> a month, ${pay > 1.06 ? 'more than the market pays' : pay < 0.94 ? `below the market rate of ${fullMoney(Math.round(m / 50) * 50)}` : 'about the market rate'}.</p>
  <h3>Habits</h3><ul class="habits">${s.habits.map((h) => `<li><b>${esc(HABITS[h].n)}</b> ${esc(HABITS[h].d)}</li>`).join('')}</ul>
  ${can3d ? `<button class="btn quiet" data-a="visit" data-id="${esc(s.id)}">Walk to their desk</button>` : ''}<div class="grid2"><button class="btn" data-a="talk" data-id="${esc(s.id)}">Send a message</button><button class="btn quiet" data-a="tell" data-id="${esc(s.id)}" data-v="Good job, I am proud of your work">Praise</button><button class="btn quiet" data-a="tell" data-id="${esc(s.id)}" data-v="Let's grab a coffee together">Coffee together</button><button class="btn quiet" data-a="tell" data-id="${esc(s.id)}" data-v="I want to give you a raise of 10%">Raise 10%</button><button class="btn quiet" data-a="tell" data-id="${esc(s.id)}" data-v="You get a bonus of $${Math.round(s.salary / 2)}">Bonus ${money(s.salary / 2)}</button>${r.kind === 'i' && s.grade !== 'exec' ? `<button class="btn quiet" data-a="tell" data-id="${esc(s.id)}" data-v="I want to promote you">Promote</button>` : ''}<button class="btn quiet" data-a="tell" data-id="${esc(s.id)}" data-v="Take a day off, you earned it">Day off</button><button class="btn danger" data-a="tell" data-id="${esc(s.id)}" data-v="I have to fire you">Let go</button></div>`);
}
function hireSheet(id) {
  const d = dept(G, id) || G.depts.find((x) => x.id === 'se') || G.depts[0];
  openSheet('Hire people', `<form data-f="hire" class="stack"><label for="h-d">Department</label><select id="h-d" name="d" data-c="hiredept">${G.depts.map((x) => `<option value="${esc(x.id)}" ${x === d ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</select><label for="h-r">Position</label><select id="h-r" name="r">${roleOptions(d)}</select><label for="h-g">Grade</label><select id="h-g" name="g">${GRADES.map((x) => `<option value="${x.id}" ${x.id === 'mid' ? 'selected' : ''}>${x.n}</option>`).join('')}</select><label for="h-n">How many</label><input id="h-n" name="n" type="number" inputmode="numeric" min="1" max="10" value="1"><p class="mute">HR brings you three candidates for each position within a few days.</p><button class="btn">Start the search</button></form>`);
}
const roleOptions = (d) => d.roles.map((r) => { const taken = r.kind !== 'i' && (G.staff.some((s) => s.role === r.id) || G.vac.some((v) => v.role === r.id)); return `<option value="${esc(r.id)}" ${taken ? 'disabled' : ''}>${esc(r.name)}${taken ? ' (taken)' : ''}</option>`; }).join('');
function meetSheet(pre) {
  const heads = G.depts.filter((d) => d.id !== 'exec').map((d) => E.deptHead(G, d.id)).filter(Boolean), c = E.inDept(G, 'exec'), extra = pre ? E.inDept(G, pre).filter((s) => !heads.includes(s) && !c.includes(s)) : [];
  const box = (s, on) => `<label class="pick"><input type="checkbox" name="w" value="${esc(s.id)}" ${on ? 'checked' : ''}>${face(s, hue(s), 32)}<span>${esc(s.name)}<small>${esc(role(G, s.role).name)}</small></span></label>`;
  openSheet('Call a meeting', `<form data-f="meet" class="stack"><label for="m-t">Topic</label><input id="m-t" name="t" maxlength="60" value="${esc(pre ? dept(G, pre).n + ' meeting' : 'Management meeting')}"><div class="row"><button type="button" class="btn quiet" data-a="who" data-v="heads">Department heads</button><button type="button" class="btn quiet" data-a="who" data-v="c">C-level</button><button type="button" class="btn quiet" data-a="who" data-v="none">Clear</button></div>${extra.length ? `<h3>${esc(dept(G, pre).n)}</h3><div class="picks">${extra.map((s) => box(s, true)).join('')}</div>` : ''}<h3>C-level</h3><div class="picks" data-g="c">${c.map((s) => box(s, pre === 'exec')).join('')}</div><h3>Department heads</h3><div class="picks" data-g="heads">${heads.map((s) => box(s, pre ? s.dept === pre : ['hr', 'finance', 'sales', 'marketing', 'se'].includes(s.dept))).join('')}</div><p class="mute">Up to 14 people fit around the table.</p><button class="btn">Start the meeting</button></form>`);
}

// ---------- time ----------
let timer;
function loop() { clearTimeout(timer); if (!ui.play || !G) return; timer = setTimeout(() => { if (!talking()) tick(); loop(); }, { 1: 1500, 3: 500, 10: 150 }[ui.speed]); }
function stopped(r) {
  ui.play = false;
  if (r.stop === 'over') { save(); openSheet('The company has closed', `<p>${esc(G.company)} ran out of money on ${dateText(G.date)}. You kept it going for ${G.hist.length - 1} months.</p><div class="row end"><button class="btn quiet" data-a="close">Look around</button><button class="btn" data-a="doreset">Start again</button></div>`); return; }
  const d = G.inbox.find((x) => x.id === r.id);
  if (in3d() && ui.view === 'office') return cardSheet(d);
  if (talking()) closeSheet(); go('inbox');
  toast(`Time stopped. "${d.title}" needs your answer today.`);
  requestAnimationFrame(() => $('#card-' + r.id)?.scrollIntoView({ block: 'center' }));
}
function tick() { const r = E.step(G); if (r.stop) { stopped(r); render(); return false; } ui.dirty++; render(); return true; }
function skip(n) {
  ui.play = false; const cash = G.cash; let i = 0, r = {};
  for (; i < n; i++) { r = E.step(G); if (r.stop) break; }
  save(); if (r.stop) stopped(r); else toast(`${i} working days later. Cash ${signed(G.cash - cash)}.`);
  render();
}
function save() {
  if (!G) return false;
  const at = world?.where(G), ok = store.save(at ? Object.assign(G, { pos: at }) : G);
  ui.dirty = 0; ui.saved = ok && new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (!ok && !ui.warned) toast('This device is out of storage. Export the session to keep it.', true);
  ui.warned = !ok; header(); return ok;
}
setInterval(() => { // autosave: whenever something changed, also when you only walked somewhere
  if (!G || $('#game').hidden || document.hidden) return;
  const at = world?.where(G); if (ui.dirty || (at && JSON.stringify(at) !== JSON.stringify(G.pos))) save();
}, 5000);
function go(v) { if (ui.view !== v) $('#main').scrollTop = 0; ui.view = v; ui.newFrom = Infinity; }

// ---------- the 3D office ----------
let world = null, can3d = true, opening = null;
const in3d = () => can3d && store.pref('view') !== 'map';
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const hooks = {
  busy: () => sheet.open || (ui.view !== 'office' && !ui.meet),
  area({ place, room: r }) { const el = $('#place span'), t = place.site === 'Outside' ? 'Plaza' : `${place.site === 'HQ Tower' ? (place.floor ? 'Floor ' + place.floor : 'Ground floor') : place.site}${r ? ', ' + r : ''}`; if (el && el.textContent !== t) el.textContent = t; },
  greet(s) {
    const n = G.owner, w = waiting(s.id);
    if (w.some((d) => d.kind === 'resign')) return `${n}, can we talk?`;
    if (w.length) return `${n}, do you have a minute?`;
    if (s.morale < 42) return pickOne(['Oh. Hello.', 'Hi. Long day.', `Hello, ${n}.`]);
    if (Math.random() < 0.55) return remark(G, s);
    return pickOne([`Hello, ${n}!`, `Good to see you, ${n}.`, 'Hi, boss!', 'Nice of you to come by.', 'Hello! All good here.']);
  },
  use(kind, id) {
    if (kind === 'person') { const s = byId(G, id); if (!s) return; if (ui.view === 'meet') return A.mention({ v: s.first }); if (ui.meet?.ids.includes(id)) return A.callmeet(); return talkSheet(id); }
    if (kind === 'lift') return placesSheet();
    if (kind === 'out') return world.travel('Outside|0');
    if (kind === 'enter') return world.travel(id);
    if (kind === 'meet') return A.callmeet();
    if (kind === 'desk') { go('inbox'); return render(true); }
    if (kind === 'coffee') { world.coffee(); toast('Fresh coffee. You walk faster for a minute.'); }
  },
};
function open3d() { // loaded only when needed; devices without 3D get the map
  return (opening ||= import('./world.js').then((m) => { world = m.createWorld(hooks); }).catch((e) => { console.warn(e); can3d = false; toast('This device cannot show the office in 3D, so you see the map instead.'); }).then(() => { if (G && !$('#game').hidden) render(true); }));
}
function show3d() {
  const meet = ui.view === 'meet' && ui.meet, el = in3d() && (ui.view === 'office' || meet) ? $('#world') : null;
  if (!el) return world?.detach();
  if (!world) return void open3d();
  world.sync(G, ui.meet); world.sit(!!meet); world.attach(el);
}

setInterval(() => { // small signs of life in the office
  if (!G || ui.view !== 'office' || document.hidden || sheet.open) return;
  if (in3d()) { if (!world) return; const s = byId(G, pickOne(world.nearby())); if (s && Math.random() < 0.6) world.bubble(s.id, s.morale < 38 ? 'sighing at the screen' : pickOne(HABITS[pickOne(s.habits || ['early'])]?.acts || ['checking your calendar'])); if (Math.random() < 0.4) world.sendOut(); return; }
  const list = [...document.querySelectorAll('.floor .p[data-id]')].filter((x) => { const r = x.getBoundingClientRect(); return r.top > 120 && r.bottom < innerHeight - 90; }); if (!list.length) return;
  const el = list[Math.floor(Math.random() * list.length)], s = byId(G, el.dataset.id); if (!s) return;
  const acts = HABITS[s.habits[Math.floor(Math.random() * 2)]].acts, b = document.createElement('span'); b.className = 'bubble'; b.textContent = s.morale < 38 ? 'sighing at the screen' : acts[Math.floor(Math.random() * acts.length)]; el.append(b); setTimeout(() => b.remove(), 3400);
}, 2300);

// ---------- talking ----------
function send(text, typed) {
  text = text.trim(); if (!text) return;
  const m = room(), aud = m ? m.ids.map((i) => byId(G, i)).filter(Boolean) : [byId(G, ui.thread)].filter(Boolean); if (!aud.length) return;
  const k = ui.thread, count = () => (m ? m.lines : G.msgs[k]).length;
  if (m) m.lines.push({ f: 'me', t: text }); else E.say(G, k, 'me', text);
  ui.newFrom = count();
  const r = respond(G, text, aud);
  for (const l of r.lines) if (m) m.lines.push({ f: l.from, n: l.name, t: l.t }); else E.say(G, k, l.from, l.t);
  if (m && r.act) m.acts.push(r.act);
  if (!m) G.unread[k] = 0;
  if (count() < ui.newFrom + r.lines.length) ui.newFrom = Math.max(0, count() - r.lines.length);
  save(); render(true);
  if (typed || mouse.matches) $('#msg')?.focus({ preventScroll: true });
  if (m && world) r.lines.forEach((l, i) => setTimeout(() => world.bubble(l.from, l.t.length > 70 ? l.t.slice(0, 66).replace(/\s\S*$/, '') + '…' : l.t), 150 + i * 550));
  if (r.cmd?.days) setTimeout(() => skip(r.cmd.days), 900);
}
function openThread(id) { if (in3d() && ui.view === 'office') return talkSheet(id); closeSheet(); ui.meet && minutes(); ui.thread = id; ui.list = false; if (!G.msgs[id]) G.msgs[id] = []; go('meet'); render(true); }
function minutes() { // ending a meeting files the minutes
  const m = ui.meet; if (!m) return; ui.meet = null;
  if (m.lines.length > 1) { G.meets.unshift(m); if (G.meets.length > 12) G.meets.length = 12; E.log(G, `Meeting "${m.title}" ended${m.acts.length ? ` with ${m.acts.length} action${m.acts.length > 1 ? 's' : ''}` : ''}.`); E.say(G, 'aide', 'aide', `Minutes of "${m.title}": ${m.acts.length ? m.acts.join('; ') + '.' : 'no actions were agreed.'}`); }
  save();
}

// ---------- start screen ----------
function start(cancel) {
  ui.play = false; clearTimeout(timer); world?.detach();
  const rows = store.list(), el = $('#start'); $('#game').hidden = true; el.hidden = false;
  el.innerHTML = `<div class="hero"><svg viewBox="0 0 1200 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#a9dcec"><path d="M0 250V130h90V90h80v80h70V70h110v110h60v70z"/><path d="M760 250V100h100v60h70V50h90v130h80v-50h100v120z"/></g><g fill="#5fb3cf"><path d="M60 250V160h100v-30h70v60h90v60zM880 250V150h110v30h80v-60h90v130z"/></g><g fill="#0f3443"><path d="M470 250V62h190v188z"/><path d="M500 62V42h130v20zM560 42V6h6v36z"/></g><g fill="#ffd36b">${[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => ((r * 3 + c * 2) % 4 ? `<path d="M${488 + c * 32} ${78 + r * 34}h20v20h-20z"/>` : '')).join('')).join('')}</g><path fill="#ffb81c" d="M566 6l36 10-36 10z"/></svg><h1>AI Work Office</h1><p>Your company, your people, your decisions.</p></div>
  <div class="setup">${rows.length ? `<section><h2>Continue</h2><ul class="saves">${rows.slice(0, 6).map((x) => `<li><div><b>${esc(x.session)}</b><span>${esc(x.company)}, ${money(x.cash)}, ${+x.staff || 0} people</span></div><button class="btn" data-a="load" data-id="${esc(x.id)}">Open</button></li>`).join('')}</ul></section>` : ''}
  <form data-f="new"><h2>${rows.length ? 'Start another company' : 'Start your company'}</h2><div class="fields"><div><label for="n-c">Company name</label><input id="n-c" name="company" required maxlength="30" placeholder="Golden Lion Group"></div><div><label for="n-o">Your name</label><input id="n-o" name="owner" required maxlength="24" placeholder="How staff address you"></div><div><label for="n-s">Your secretary’s name</label><input id="n-s" name="secretary" maxlength="30" placeholder="Leave empty for a surprise"></div></div>
  <fieldset><legend>Industry</legend><div class="inds">${INDUSTRIES.map((i, n) => `<label><input type="radio" name="industry" value="${i.id}" ${n ? '' : 'checked'}><span><b>${esc(i.n)}</b><small>${esc(i.d)}</small></span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Company size</legend><div class="inds three">${[['small', 'Small', 'About 40 people, the leaders and one or two in each department.'], ['medium', 'Medium', 'About 80 people, every position filled.'], ['large', 'Large', 'About 140 people. Big teams, big bills.']].map(([v, n, d]) => `<label><input type="radio" name="size" value="${v}" ${v === 'medium' ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Who decides?</legend><div class="inds three">${[['manual', 'I approve everything', 'Every decision lands on your desk.'], ['mixed', 'Managers ask me', 'Staff settle small things, managers and C-level ask you.'], ['auto', 'Everybody decides', 'The company runs itself. You step in when you like.']].map(([v, n, d]) => `<label><input type="radio" name="mode" value="${v}" ${v === 'mixed' ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div><p class="mute">You can change this for each position later.</p></fieldset>
  <div class="row"><button class="btn big">Open the office</button>${cancel ? '<button type="button" class="btn quiet big" data-a="cancelnew">Back to the game</button>' : ''}<button type="button" class="btn quiet big" data-a="import">Import a session</button></div></form></div>`;
  scrollTo(0, 0);
}
function enter(g) { G = E.upgrade(g); ui = fresh(); $('#start').hidden = true; $('#start').innerHTML = ''; $('#game').hidden = false; closeSheet(); for (const id of ['top', 'nav', 'main', 'rail', 'time']) $('#' + id)._h = null; save(); render(true); $('#main').scrollTop = 0; }
const newId = () => 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
const seed = () => Math.floor(Math.random() * 2 ** 31);

// ---------- actions ----------
const rerun = (fn) => (d, el) => { fn(d, el); save(); render(true); };
const A = {
  view: (d) => { if (d.v === 'meet' && !ui.meet) ui.list = true; go(d.v); render(true); }, play: () => { if (G.over) return stopped({ stop: 'over' }); ui.play = !ui.play; if (ui.play && !tick()) return; render(); loop(); }, speed: (d) => { ui.speed = +d.v; time(); loop(); }, skip: (d) => skip(+d.v),
  jump: (d) => $('#' + CSS.escape(d.v))?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }),
  aide: () => openThread('aide'), person: (d) => { const s = byId(G, d.id); if (s) personSheet(s); }, close: closeSheet, talk: (d) => openThread(d.id), tell: (d) => { openThread(d.id); send(d.v); },
  dept: (d) => { ui.open.add(d.id); go('people'); render(true); requestAnimationFrame(() => $('#dept-' + CSS.escape(d.id))?.scrollIntoView({ block: 'start' })); },
  toggle: (d) => { ui.open.has(d.id) ? ui.open.delete(d.id) : ui.open.add(d.id); render(true); },
  places: placesSheet, travel: (d) => { closeSheet(); world?.travel(d.v); }, decide: (d) => { const x = G.inbox.find((q) => q.id === d.id); if (x) cardSheet(x); },
  lookas: (d) => { store.pref('view', d.v); render(true); $(d.v === 'walk' ? '.view' : '[data-v=walk]')?.focus({ preventScroll: true }); },
  visit: async (d) => { closeSheet(); store.pref('view', 'walk'); go('office'); render(true); await open3d(); world?.goTo(d.id); },
  pick: rerun((d) => { const r = E.decide(G, d.id, +d.i); closeSheet(); if (r) toast(r.out); }),
  settle: rerun(() => { let n = 0; for (const x of [...G.inbox]) if (E.decide(G, x.id, E.bestOption(G, x))) n++; toast(`${n} decisions settled. The results are listed below.`); }),
  autorole: rerun((d, el) => { const on = el.checked, done = E.setAuto(G, [d.id], on); if (sheet.dataset.k === 'card') closeSheet(); toast(`${role(G, d.id).name} ${on ? 'now decides alone' : 'will ask you first'}.${done.length ? ` ${done.length} waiting decision${done.length > 1 ? 's' : ''} settled.` : ''}`); }),
  autodept: rerun((d, el) => { const x = dept(G, d.id), done = E.setAuto(G, x.roles.map((r) => r.id), el.checked); toast(`${x.n} ${el.checked ? 'now decides alone' : 'will ask you first'}.${done.length ? ` ${done.length} waiting decision${done.length > 1 ? 's' : ''} settled.` : ''}`); }),
  mode: rerun((d) => { E.setMode(G, d.v); if (d.v === 'auto') E.setAuto(G, E.allRoles(G).map((r) => r.id), true); toast({ manual: 'Everything comes to your desk now.', mixed: 'Managers and C-level ask you, the others decide.', auto: 'The company decides alone and picks what earns the most.' }[d.v]); }),
  advice: (d) => { const x = tips()[+d.i]; if (!x) return; if (x.sid) return openThread(x.sid); if (x.hire) return hireSheet(); if (x.say) { openThread('aide'); return send(x.say); } if (x.go === 'meet') return meetSheet(); closeSheet(); go(x.go); render(true); },
  hire: (d) => hireSheet(d.id), newdept: () => openSheet('New department', `<form data-f="newdept" class="stack"><label for="nd">Name</label><input id="nd" name="t" maxlength="34" required placeholder="Data Science, Public Relations, Robotics"><p class="mute">HR opens it today with a head of department and starts recruiting two more people.</p><button class="btn">Ask HR to open it</button></form>`),
  callmeet: () => { if (ui.meet) { closeSheet(); go('meet'); return render(true); } meetSheet(); }, meetdept: (d) => meetSheet(d.id),
  who: (d) => { for (const c of sheet.querySelectorAll('input[name=w]')) c.checked = d.v !== 'none' && c.closest('.picks').dataset.g === d.v; },
  endmeet: () => { const n = ui.meet.acts.length; minutes(); ui.thread = 'aide'; ui.list = false; render(true); toast(n ? `Meeting ended with ${n} action${n > 1 ? 's' : ''}. ${G.aide.first} wrote the minutes.` : 'Meeting ended.'); },
  minutes: (d) => { const m = G.meets.find((x) => x.id === d.id); if (m) openSheet(m.title, `<p class="mute">${dateText(m.d)}</p>${m.acts.length ? `<h3>Actions</h3><ul class="habits">${m.acts.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}<h3>What was said</h3><div class="said">${m.lines.map((l) => `<p><b>${esc(l.f === 'me' ? 'You' : l.f === 'note' ? '' : l.n)}</b> ${esc(l.t)}</p>`).join('')}</div>`); },
  thread: (d) => { ui.thread = d.id; ui.list = false; ui.newFrom = Infinity; render(true); }, threads: () => { ui.list = true; render(true); },
  prompt: (d) => send(d.v), mention: (d) => { const i = $('#msg'); i.value = d.v + ', ' + i.value; i.focus(); },
  save: () => { ui.warned = false; if (save()) toast('Session saved.'); render(true); }, newgame: () => { save(); start(true); }, cancelnew: () => { $('#start').hidden = true; $('#game').hidden = false; render(true); },
  load: (d) => { if (G && !$('#game').hidden) save(); const g = store.load(d.id); g ? enter(g) : toast('This session cannot be read.', true); },
  del: (d) => { const x = store.list().find((r) => r.id === d.id); ask('Delete session', `"${x.session}" will be gone for good.`, 'Delete', () => { store.remove(d.id); if (G?.id === d.id) { G = null; const n = store.list()[0], g = n && store.load(n.id); g ? enter(g) : start(); } else render(true); toast('Session deleted.'); }); },
  reset: () => ask('Reset session', `${G.company} goes back to its first day with new staff. The progress of "${G.session}" is lost.`, 'Reset', A.doreset),
  doreset: () => { const { id, session } = G; enter(E.newGame({ ...G.opts, company: G.company, owner: G.owner, id, session, seed: seed() })); toast('A fresh start. Good luck!'); },
  confirm: () => { const f = ui.confirm; closeSheet(); f?.(); },
  export: () => { save(); openSheet('Export session', `<p>Keep this text somewhere safe, or paste it into the app on another device.</p><textarea id="ex" readonly rows="6" aria-label="Session data">${esc(JSON.stringify(G))}</textarea><div class="row end">${NATIVE ? '' : '<button class="btn quiet" data-a="download">Download file</button>'}<button class="btn" data-a="copy">Copy text</button></div>`); },
  copy: async () => { const t = $('#ex'); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } toast('Copied.'); },
  download: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(G)], { type: 'application/json' })); a.download = G.session.replace(/[^\w-]+/g, '-') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  import: () => openSheet('Import a session', `<form data-f="import" class="stack"><label for="im-f">Choose a file</label><input id="im-f" name="f" type="file" accept=".json,application/json"><label for="im-t">Or paste the text</label><textarea id="im-t" name="t" rows="5"></textarea><button class="btn">Import</button></form>`),
  cache: () => { if (!NATIVE && !navigator.onLine) return toast('You are offline. Clear the cache when you are connected again.', true); ask('Clear cache', 'The app reloads with fresh files. Your saved sessions stay.', 'Clear cache', async () => { save(); await store.clearCache(); location.reload(); }, false); },
  wipe: () => ask('Delete all sessions', `All ${store.list().length} saved sessions on this device will be gone for good.`, 'Delete everything', () => { G = null; store.wipe(); start(); toast('All sessions deleted.'); }),
};
document.addEventListener('pointerdown', () => { $('#toast').className = ''; });
document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (el && !el.disabled && A[el.dataset.a]) A[el.dataset.a](el.dataset, el); });
document.addEventListener('change', (e) => { if (e.target.dataset.c === 'hiredept') $('#h-r').innerHTML = roleOptions(dept(G, e.target.value)); });
document.addEventListener('toggle', (e) => { const k = e.target.dataset?.key; if (k) e.target.open ? ui.open.add(k) : ui.open.delete(k); }, true);

const F = {
  rates(f) { if (!G.pay) return; const r = rateForm(f); if (!r) return toast('Please enter a rate for every payment type.', true); E.setRates(G, r); E.log(G, `You set the MDR to ${E.pc(E.mdr(G))} on average.`, 'info'); save(); render(true); toast(`Average MDR is now ${E.pc(E.mdr(G))}. Merchants react over two months.`); },
  new(f) { const o = Object.fromEntries(f); for (const k of ['company', 'owner', 'secretary']) o[k] = o[k].trim(); if (!o.company || !o.owner) return toast('Please fill in the company name and your name.', true); enter(E.newGame({ ...o, id: newId(), session: o.company, seed: seed() })); },
  rename(f) { const t = f.get('t').trim(); if (!t) return; G.session = t; save(); render(true); toast('Session renamed.'); },
  send(f, el) { const t = f.get('t'); el.reset(); send(t, true); }, find(f) { A.visit({ id: f.get('id') }); }, askaide(f, el) { const t = f.get('t'); if (!t.trim()) return; el.reset(); openThread('aide'); send(t); },
  offer(f, el) { const a = +f.get('a'); if (!(a >= 100)) return; const r = E.decide(G, el.dataset.id, 'custom', { amount: a, promote: !!f.get('p') }); closeSheet(); if (r) toast(r.out); save(); render(true); },
  hire(f) { const d = dept(G, f.get('d')), r = d.roles.find((x) => x.id === f.get('r')); if (!r) return toast('Pick a position that is free.', true); const n = r.kind === 'i' ? Math.max(1, Math.min(10, +f.get('n') || 1)) : 1; for (let i = 0; i < n; i++) E.openVacancy(G, d.id, r.id, f.get('g'), { ordered: true }); G.freeze = false; E.log(G, `You opened ${n} position${n > 1 ? 's' : ''} for ${r.name}.`, 'hr'); closeSheet(); save(); render(true); toast(`HR starts looking for ${n} ${r.name}${n > 1 ? 's' : ''}.`); },
  newdept(f) { const t = f.get('t').replace(/["']/g, '').trim(); if (!t) return; const w = G.staff.find((s) => s.role === 'hrm') || G.staff.find((s) => s.role === 'chro') || G.aide; openThread(w.id); send(`Please introduce a new department called ${t}`); },
  meet(f) { const all = f.getAll('w'), ids = all.slice(0, 14); if (all.length > 14) toast('Only 14 people fit around the table, so the first 14 joined.'); if (!ids.length) return toast('Invite at least one person.', true); ui.play = false; ui.meet = { id: 'm' + G.nid++, title: f.get('t').trim() || 'Meeting', ids, lines: [{ f: 'note', t: 'Everybody is seated. The floor is yours.' }], acts: [], d: G.date, day: G.day }; ui.newFrom = Infinity; closeSheet(); go('meet'); render(true); },
  async import(f) { const file = f.get('f'), g = store.parse(file?.size ? await file.text() : f.get('t')); if (!g) return toast('That is not a valid session file.', true); if (G) save(); g.id = newId(); enter(g); toast('Session imported.'); },
};
document.addEventListener('submit', (e) => { const k = e.target.dataset.f; if (!k) return; e.preventDefault(); F[k](new FormData(e.target), e.target); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !$('#game').hidden) { if (ui.play) { ui.play = false; clearTimeout(timer); render(); } save(); } });
addEventListener('pagehide', () => { if (G && !$('#game').hidden) save(); });
document.addEventListener('input', (e) => { const f = e.target.closest?.('form.rates'), out = $('#fc'); if (!f || !out || !G?.pay) return; const r = rateForm(new FormData(f)); out.textContent = r ? compare(G, r).t + '.' : 'Please enter a rate for every payment type.'; });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => G && !$('#game').hidden && render(), 150); });

const last = store.lastId(), g0 = last && store.load(last);
g0 ? enter(g0) : start();
if ('serviceWorker' in navigator && !NATIVE && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
