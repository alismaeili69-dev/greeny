// Saves progress to a private GitHub repo as one JSON file. Records merge by id, newest stamp wins.
const API = 'https://api.github.com/repos/';
const FILE = 'data/state.json', PLANS = 'data/plans.json';
export const PARTS = ['items', 'sessions'];

const same = (a, b) => JSON.stringify({ ...a, u: 0 }) === JSON.stringify({ ...b, u: 0 });
// Stamps what changed since `before`, and remembers deletions so they don't come back on merge.
export function stamp(before, state, now = Date.now()) {
  state.gone ||= {};
  for (const part of PARTS) {
    const old = new Map(before[part].map(r => [r.id, r])), ids = new Set(state[part].map(r => r.id));
    state[part] = state[part].map(r => old.has(r.id) && same(old.get(r.id), r) ? r : { ...r, u: Math.max(now, (old.get(r.id)?.u || 0) + 1, (state.gone[r.id] || 0) + 1) });
    for (const [id, r] of old) if (!ids.has(id)) state.gone[id] = Math.max(now, (r.u || 0) + 1);
  }
  // Days whose plan you changed. One you undid stays behind as empty, so other devices undo it too.
  const was = before.myPlans || {}, days = { ...state.myPlans };
  for (const d in was) days[d] ||= { slots: null };
  for (const d in days) if (!was[d] || !same(was[d], days[d])) days[d] = { ...days[d], u: Math.max(now, (was[d]?.u || 0) + 1) };
  state.myPlans = days;
  if (!same(before.settings, state.settings)) state.settings = { ...state.settings, u: now };
  return state;
}
export function merge(a, b) {
  const gone = { ...a.gone };
  for (const [id, t] of Object.entries(b.gone || {})) gone[id] = Math.max(t, gone[id] || 0);
  const out = { ...a, gone, settings: (b.settings?.u || 0) > (a.settings?.u || 0) ? b.settings : a.settings };
  const days = { ...a.myPlans };
  for (const [d, p] of Object.entries(b.myPlans || {})) if (!days[d] || (p.u || 0) > (days[d].u || 0)) days[d] = p;
  out.myPlans = Object.fromEntries(Object.entries(days).sort(([x], [y]) => x < y ? -1 : 1).slice(-14));
  for (const part of PARTS) {
    const all = new Map(a[part].map(r => [r.id, r]));
    for (const r of b[part] || []) if (!all.has(r.id) || (r.u || 0) > (all.get(r.id).u || 0)) all.set(r.id, r);
    out[part] = [...all.values()].filter(r => !(gone[r.id] >= (r.u || 0) && gone[r.id]));
  }
  return out;
}
const encode = o => { const b = new TextEncoder().encode(JSON.stringify(o, null, 1)); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const decode = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0))));

const WHY = { 401: 'GitHub did not accept the token. It may have expired.', 403: 'The token is not allowed to save to this repo. It needs Contents: read and write.', 404: 'GitHub cannot find that repo with this token. Check the repo name and the token\'s repo access.' };
async function call(conn, path, init = {}) {
  let r;
  try { r = await fetch(API + conn.repo + path, { ...init, cache: 'no-store', headers: { Authorization: `Bearer ${conn.token}`, Accept: 'application/vnd.github+json' } }); }
  catch { throw Object.assign(new Error('No connection. Your practice is safe on this device and will be saved later.'), { offline: true }); }
  if (!r.ok) throw Object.assign(new Error(WHY[r.status] || `GitHub answered with error ${r.status}.`), { status: r.status });
  return r.json();
}
const read = async (conn, file) => { try { const f = await call(conn, `/contents/${file}`); return { sha: f.sha, data: decode(f.content) }; } catch (e) { if (e.status === 404) return { data: null }; throw e; } };

// Pull, merge, push. Tries again if something else saved in between.
export async function sync(conn, getState) {
  await call(conn, ''); // a clear error if the repo or token is wrong
  // A plan file that can't be read must never stop your practice from being saved.
  const plans = (await read(conn, PLANS).catch(() => ({}))).data;
  for (let n = 0; ; n++) {
    const remote = await read(conn, FILE), mine = getState();
    const merged = remote.data ? merge(mine, remote.data) : mine;
    const body = { items: merged.items, sessions: merged.sessions, settings: merged.settings, gone: merged.gone || {}, myPlans: merged.myPlans || {} };
    const order = o => JSON.stringify(PARTS.map(p => [...o[p]].sort((x, y) => x.id < y.id ? -1 : 1)).concat([o.settings, o.gone, Object.entries(o.myPlans).sort()]));
    if (remote.data && order(body) === order({ gone: {}, myPlans: {}, ...remote.data })) return { merged, plans };
    try { await call(conn, `/contents/${FILE}`, { method: 'PUT', body: JSON.stringify({ message: 'Save practice', content: encode(body), sha: remote.sha }) }); return { merged, plans }; }
    catch (e) { if (![409, 422].includes(e.status) || n > 2) throw e; }
  }
}
