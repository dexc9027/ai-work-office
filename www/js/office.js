// Draws the people and the buildings as SVG and HTML strings.
import * as E from './engine.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const SKIN = ['#f6d5bd', '#eabf9f', '#d9a27a', '#b97f56', '#8f5b3a', '#64402b'];
export const HAIR = ['#2a211d', '#4a3024', '#77502f', '#b07d3c', '#8d8f93', '#7a2f22', '#1c2f3b'];
export const SCARF = ['#2f7f86', '#a34a6b', '#3f5f9e', '#6d7f35', '#7a4d96', '#b5673a', '#31495a'];

// Head centred at 22,16. look = [skin, hair style, hair colour]
function head([skin, style, tone]) {
  const h = HAIR[tone % 7], f = `<circle cx="22" cy="16" r="8" fill="${SKIN[skin % 6]}"/>`, eyes = '<path d="M19 16v1.6M25 16v1.6" stroke="#22303a" stroke-width="1.5" stroke-linecap="round"/><path d="M20 20.3q2 1.4 4 0" stroke="#22303a" stroke-width="1" fill="none" stroke-linecap="round"/>';
  const top = `<path fill="${h}" d="M13.6 16C12.8 9.500 17 6.600 22 6.600s9.200 2.900 8.400 9.400c-1.300-3-3.200-4.700-6-4.800-3.500.2-8.600-.6-10.800 4.800z"/>`;
  switch (style % 6) {
    case 1: return `<circle cx="22" cy="5.500" r="3.600" fill="${h}"/>${f}${top}${eyes}`;
    case 2: return `<path fill="${h}" d="M12.600 25V15.500a9.400 9.400 0 0 1 18.800 0V25c-3 1.500-15.800 1.500-18.800 0z"/>${f}${top}${eyes}`;
    case 3: return `${f}<g fill="${h}"><circle cx="15.500" cy="11" r="3.600"/><circle cx="20" cy="8.200" r="3.800"/><circle cx="25" cy="8.400" r="3.800"/><circle cx="29" cy="11.500" r="3.300"/></g>${eyes}`;
    case 4: return `${f}<path fill="${h}" d="M13.700 15C13 8.500 18 6.200 23 6.800c5 .4 8 3 7.200 8.400-1.500-1-2.300-2.700-2.600-4-4 1.600-9.600 1.200-11.600.6-.3 1.300-1 2.500-2.300 3.200z"/>${eyes}`;
    case 5: return `<path fill="${SCARF[tone % 7]}" d="M11.800 27C11.500 11 15 6 22 6s10.500 5 10.200 21c-4 3-16.400 3-20.400 0z"/><ellipse cx="22" cy="16.400" rx="6.400" ry="7.200" fill="${SKIN[skin % 6]}"/>${eyes}`;
    default: return `${f}${top}${eyes}`;
  }
}
const shirt = (hue) => (hue == null ? '#ffb81c' : `hsl(${+hue || 0} 42% 42%)`);
export function face(s, hue, size = 40) {
  return `<svg class="face" width="${size}" height="${size}" viewBox="4 2 36 36" aria-hidden="true"><rect x="4" y="2" width="36" height="36" rx="18" fill="hsl(${+(hue ?? 42) || 0} 45% 84%)"/><g clip-path="inset(0 round 18px)"><path fill="${shirt(hue)}" d="M8 42c0-9 5-14 14-14s14 5 14 14z"/>${head(s?.look || [1, 0, 0])}</g></svg>`;
}
function figure(s, hue, boss) { // someone at a desk
  return `<svg class="fig" viewBox="0 0 44 48" aria-hidden="true"><g class="bob"><path fill="${shirt(hue)}" d="M9 42c0-10 4-15 13-15s13 5 13 15z"/>${boss ? '<path d="M22 28l-2 3 2 8 2-8z" fill="#fff"/>' : ''}${head(s.look)}</g><rect x="1" y="38" width="42" height="4" rx="1" fill="${boss ? '#6b3f22' : '#9a7650'}"/><path d="M4 42v6M40 42v6" stroke="${boss ? '#4d2c17' : '#7b5c3c'}" stroke-width="2"/><rect x="27" y="27.500" width="14" height="9" rx="1.200" fill="#22353f"/><path d="M34 36v2.500" stroke="#22353f" stroke-width="2"/></svg>`;
}
const EMPTY = '<svg class="fig" viewBox="0 0 44 48" aria-hidden="true"><path d="M15 24h14v16H15z" fill="#fff" opacity=".6"/><rect x="1" y="38" width="42" height="4" rx="1" fill="#9a7650"/><path d="M4 42v6M40 42v6" stroke="#7b5c3c" stroke-width="2"/></svg>';

const PLANT = '<svg class="prop" width="26" height="48" viewBox="0 0 26 48" aria-hidden="true"><path d="M13 34C4 28 3 16 6 10c4 5 6 9 7 15C14 17 17 11 22 8c2 9-1 20-9 26z" fill="#2f8a5b"/><path d="M13 34c-1-9 0-16 2-22" stroke="#1d6641" stroke-width="1.500" fill="none"/><path d="M6 34h14l-2 14H8z" fill="#c96f3b"/></svg>';
const RACK = '<svg class="prop" width="62" height="52" viewBox="0 0 62 52" aria-hidden="true"><g fill="#22353f"><rect width="18" height="52" rx="2"/><rect x="22" width="18" height="52" rx="2"/><rect x="44" width="18" height="52" rx="2"/></g><g stroke="#3d5866" stroke-width="2"><path d="M3 8h12M3 16h12M3 24h12M3 32h12M3 40h12M25 8h12M25 16h12M25 24h12M25 32h12M25 40h12M47 8h12M47 16h12M47 24h12M47 32h12M47 40h12"/></g><g class="blink" fill="#5fe0a0"><circle cx="13" cy="12" r="1.500"/><circle cx="35" cy="28" r="1.500"/><circle cx="57" cy="20" r="1.500"/><circle cx="13" cy="36" r="1.500"/></g></svg>';
const COFFEE = '<svg class="prop" width="64" height="48" viewBox="0 0 64 48" aria-hidden="true"><rect x="0" y="26" width="64" height="22" fill="#8a5a36"/><rect x="0" y="23" width="64" height="4" fill="#5d3a20"/><rect x="8" y="4" width="18" height="19" rx="2" fill="#c33d2c"/><rect x="11" y="13" width="12" height="10" fill="#3a1712"/><path d="M14 18h6v5h-6z" fill="#fff"/><path d="M38 15h9v8h-9zM47 17q4 0 0 4" fill="#fff" stroke="#fff" stroke-width="1.500"/></svg>';
const SOFA = '<svg class="prop" width="66" height="34" viewBox="0 0 66 34" aria-hidden="true"><rect x="6" y="2" width="54" height="20" rx="6" fill="#26778a"/><rect x="0" y="12" width="66" height="16" rx="6" fill="#1d6072"/><path d="M8 28v5M58 28v5" stroke="#3a2a1c" stroke-width="3"/></svg>';
export const SITE_ART = {
  'East Warehouse': 'M0 48V18l30-14 30 14v30z', 'North Factory': 'M0 48V22l14-10v10l14-10v10l14-10v36zM46 48V4h8v44z', 'Care Clinic': 'M4 48V14h52v34zM26 20h8v6h6v8h-6v6h-8v-6h-6v-8h6z', 'Port Depot': 'M0 48V30h20v18zM22 48V20h18v28zM42 48V34h18v14z',
};

function person(g, s, hue, flags, boss) {
  const r = E.role(g, s.role), t = flags[s.id];
  return `<button class="p${boss ? ' boss' : ''}" data-a="person" data-id="${esc(s.id)}" aria-label="${esc(s.name)}, ${esc(E.roleTitle(g, s))}${t ? ', ' + (t === 'quit' ? 'wants to resign' : 'waiting for your answer') : ''}">${figure(s, hue, boss)}${t ? `<i class="tag ${t}">${t === 'quit' ? 'Leaving?' : '!'}</i>` : ''}<b>${esc(s.first)}</b>${boss ? `<small>${esc(r.name.replace(/.*\((.*)\)/, '$1'))}</small>` : ''}</button>`;
}
function room(g, d, flags) {
  const list = E.inDept(g, d.id), boss = list.filter((s) => E.role(g, s.role).kind !== 'i'), rest = list.filter((s) => E.role(g, s.role).kind === 'i'), vac = g.vac.filter((v) => v.dept === d.id);
  const cells = Math.max(3, boss.length * 1.7 + rest.length + vac.length);
  return `<section class="room" style="--h:${+d.hue || 0};--n:${cells}"><button class="plate" data-a="dept" data-id="${esc(d.id)}"><span>${esc(d.n)}</span><em>${list.length}</em></button><div class="desks">${boss.length ? `<div class="glass">${boss.map((s) => person(g, s, d.hue, flags, true)).join('')}</div>` : ''}${rest.map((s) => person(g, s, d.hue, flags)).join('')}${vac.map(() => `<span class="p empty">${EMPTY}<b>Hiring</b></span>`).join('')}${d.fn === 'infra' ? RACK : ''}</div></section>`;
}
const floorRow = (label, inner, cls = '') => `<div class="floor ${cls}"><div class="lift"><b>${label}</b></div><div class="rooms">${inner}</div></div>`;

export function office(g, meeting) {
  const flags = {};
  for (const d of g.inbox) if (d.kind === 'resign') flags[d.ref.sid] = 'quit'; else if (d.from !== 'aide') flags[d.from] ||= 'ask';
  const sites = [...new Set(g.depts.map((d) => d.site))];
  const you = { look: [1, 4, 0], first: 'You' };
  let html = '';
  for (const site of sites) {
    const ds = g.depts.filter((d) => d.site === site), floors = [...new Set(ds.map((d) => d.floor))].sort((a, b) => b - a);
    let rows = '';
    if (site === 'HQ Tower') {
      const c = E.inDept(g, 'exec');
      const hue = 42;
      rows += floorRow('10', `<section class="room suite" style="--h:42;--n:8"><button class="plate" data-a="view" data-v="inbox"><span>President’s suite</span>${g.inbox.length ? `<em>${g.inbox.length} waiting</em>` : ''}</button><div class="desks"><button class="p boss you" data-a="view" data-v="inbox" aria-label="Your desk, open decisions">${figure(you, null, true)}<b>${esc(g.owner)}</b><small>President</small></button>${PLANT}<button class="p boss" data-a="aide" aria-label="${esc(g.aide.name)}, your secretary">${figure(g.aide, 330, false)}${g.unread.aide ? '<i class="tag ask">!</i>' : ''}<b>${esc(g.aide.first)}</b><small>Secretary</small></button></div></section>
      <section class="room" style="--h:205;--n:7"><button class="plate" data-a="callmeet"><span>Boardroom</span><em>${meeting ? 'in use' : 'free'}</em></button><div class="desks board"><button data-a="callmeet" class="table">${meeting ? 'Meeting in progress' : 'Call a meeting'}</button></div></section>
      ${c.map((s) => `<section class="room private" style="--h:${hue};--n:1.900"><button class="plate" data-a="dept" data-id="exec"><span>${esc(E.role(g, s.role).name.replace(/.*\((.*)\)/, '$1'))}</span></button><div class="desks">${person(g, s, hue, flags, true)}</div></section>`).join('')}`, 'top');
    }
    for (const f of floors) if (!(site === 'HQ Tower' && f === 10)) rows += floorRow(f, ds.filter((d) => d.floor === f).map((d) => room(g, d, flags)).join(''));
    if (site === 'HQ Tower') rows += floorRow('G', `<section class="room lobby" style="--h:186;--n:9"><span class="plate"><span>Lobby and café</span></span><div class="desks">${PLANT}${SOFA}${PLANT}${COFFEE}<span class="doors" aria-hidden="true"></span></div></section>`);
    const note = site === 'HQ Tower' ? g.company : site === 'West Wing' ? 'New departments' : ds[0].n;
    html += `<article class="site ${site === 'HQ Tower' ? 'hq' : ''}" id="site-${esc(site.replace(/\W/g, ''))}"><div class="roof"><strong>${esc(site === 'HQ Tower' ? g.company : site)}</strong><span>${esc(site === 'HQ Tower' ? 'Headquarters' : note)}</span></div>${rows}<div class="ground"></div></article>`;
  }
  return { html, sites };
}
