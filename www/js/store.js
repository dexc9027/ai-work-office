// Saved sessions in localStorage. Nothing leaves the device.
const P = 'aiwo:';
const get = (k) => { try { return JSON.parse(localStorage.getItem(P + k)); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch { return false; } };

export const list = () => (get('index') || []).filter((x) => x && x.id).sort((a, b) => b.at - a.at);
export const pref = (k, v) => (v === undefined ? get('pref:' + k) : put('pref:' + k, v));
export const lastId = () => get('last');
export const load = (id) => { const g = get('s:' + id); return valid(g) ? g : null; };
export function save(g) {
  if (!put('s:' + g.id, g)) return false;
  const row = { id: g.id, session: g.session, company: g.company, industry: g.industry, date: g.date, cash: g.cash, staff: g.staff.length, over: g.over, at: Date.now() };
  return put('index', [row, ...list().filter((x) => x.id !== g.id)]) && put('last', g.id);
}
export function remove(id) {
  localStorage.removeItem(P + 's:' + id);
  put('index', list().filter((x) => x.id !== id));
  if (lastId() === id) localStorage.removeItem(P + 'last');
}
export function wipe() { for (const k of Object.keys(localStorage)) if (k.startsWith(P)) localStorage.removeItem(k); }

const ARR = ['depts', 'staff', 'projects', 'vac', 'tasks', 'inbox', 'done', 'log', 'meets', 'hist', 'recent'], OBJ = ['msgs', 'unread', 'auto', 'stats', 'cd', 'm', 'base', 'aide', 'opts'];
export const valid = (g) => !!g && g.v === 1 && typeof g.id === 'string' && ARR.every((k) => Array.isArray(g[k])) && OBJ.every((k) => g[k] && typeof g[k] === 'object') && ['cash', 'mrr', 'date', 'day', 'rng'].every((k) => Number.isFinite(g[k])) && (!g.pay || (Array.isArray(g.pay.ch) && g.pay.ch.length > 0 && g.pay.ch.every((c) => c && ['vol', 'mdr', 'fee', 'e', 'move'].every((k) => Number.isFinite(c[k])))));
export function parse(text) { // for pasted or uploaded saves: drop markup characters
  let g; try { g = JSON.parse(text); } catch { return null; }
  const clean = (v) => (typeof v === 'string' ? v.replace(/[<>"`]/g, '') : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').map(([k, x]) => [k.replace(/[<>"`]/g, ''), clean(x)])) : v);
  g = clean(g);
  return valid(g) ? g : null;
}
// Removes downloaded app files so the next load is fresh. Saved sessions stay.
export async function clearCache() {
  if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k);
  if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
}
