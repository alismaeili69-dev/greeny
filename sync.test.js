import test from 'node:test';
import assert from 'node:assert/strict';
import { stamp, merge, sync } from './sync.js';
const base = () => ({ items: [{ id: 'a', name: 'A' }], sessions: [], settings: { m: 1 }, gone: {} });
const with_ = (o, s) => ({ ...base(), ...o, sessions: s });

test('sessions from two devices are both kept', () => {
  const m = merge(with_({}, [{ id: '1', u: 1 }]), with_({}, [{ id: '2', u: 2 }]));
  assert.deepEqual(m.sessions.map(s => s.id), ['1', '2']);
});
test('a deletion wins over the old copy, and an undo wins over the deletion', () => {
  const before = with_({}, [{ id: '1', u: 1 }]);
  const del = stamp(before, with_({}, []), 5);
  assert.equal(merge(del, before).sessions.length, 0);
  const undo = stamp(structuredClone(del), { ...structuredClone(del), sessions: [{ id: '1', u: 1 }] }, 9);
  assert.equal(merge(undo, del).sessions.length, 1);
});
test('a delete still wins when this device\'s clock is behind', () => {
  const before = with_({}, [{ id: '1', u: 100 }]);
  assert.equal(merge(before, stamp(before, with_({}, []), 5)).sessions.length, 0);
});
test('the newest edit wins and unchanged records keep their stamp', () => {
  const a = stamp(base(), { ...base(), items: [{ id: 'a', name: 'New' }] }, 5);
  assert.equal(merge(base(), a).items[0].name, 'New');
  assert.equal(stamp(base(), base(), 5).items[0].u, undefined);
});
// A small stand-in for GitHub's contents API.
const fake = (files, hook = () => {}) => async (url, o = {}) => {
  const path = url.split('/contents/')[1], res = (status, b) => ({ ok: status < 300, status, json: async () => b });
  if (o.headers.Authorization !== 'Bearer t') return res(401);
  if (!path) return res(200, {});
  if (o.method === 'PUT') { hook(files); const b = JSON.parse(o.body); if (files[path]?.sha !== b.sha) return res(409); files[path] = { sha: 's' + Math.random(), content: b.content }; return res(200, {}); }
  return files[path] ? res(200, files[path]) : res(404);
};
const conn = { repo: 'o/r', token: 't' };
test('first save creates the file, accents survive, and an unchanged save writes nothing', async () => {
  const files = {}; let puts = 0; globalThis.fetch = fake(files, () => puts++);
  const st = with_({}, [{ id: '1', note: 'Übung 🎸', u: 1 }]);
  await sync(conn, () => st);
  assert.equal((await sync(conn, () => base())).merged.sessions[0].note, 'Übung 🎸');
  assert.equal(puts, 1);
});
test('a save that collides is merged and retried', async () => {
  const files = {}; globalThis.fetch = fake(files); await sync(conn, () => with_({}, [{ id: '1', u: 1 }]));
  let once = true;
  globalThis.fetch = fake(files, f => { if (once) { once = false; const s = with_({}, [{ id: '1', u: 1 }, { id: '3', u: 3 }]); f['data/state.json'] = { sha: 'other', content: btoa(JSON.stringify(s)) }; } });
  const { merged } = await sync(conn, () => with_({}, [{ id: '1', u: 1 }, { id: '2', u: 2 }]));
  assert.deepEqual(merged.sessions.map(s => s.id).sort(), ['1', '2', '3']);
});
test('a wrong token is explained', async () => { globalThis.fetch = fake({}); await assert.rejects(sync({ ...conn, token: 'x' }, base), /did not accept the token/); });
test('a broken plan file does not stop practice from being saved', async () => {
  const files = { 'data/plans.json': { sha: 'p', content: btoa('{oops') } }; globalThis.fetch = fake(files);
  const { plans } = await sync(conn, () => with_({}, [{ id: '1', u: 1 }]));
  assert.ok(files['data/state.json'] && !plans);
});
test('a changed plan reaches the other device, the newest change wins, and undoing it does too', () => {
  const day = '2026-12-28', plan = n => ({ slots: [{ id: 'morning', n }] });
  const a = stamp(with_({}, []), { ...with_({}, []), myPlans: { [day]: plan(1) } }, 100);
  let b = merge(with_({}, []), a); assert.equal(b.myPlans[day].slots[0].n, 1);
  const b2 = stamp(structuredClone(b), { ...b, myPlans: { [day]: { ...plan(2), u: 100 } } }, 200);
  assert.equal(merge(a, b2).myPlans[day].slots[0].n, 2); assert.equal(merge(b2, a).myPlans[day].slots[0].n, 2);
  const undone = stamp(structuredClone(b2), { ...b2, myPlans: {} }, 300);
  assert.equal(merge(b2, undone).myPlans[day].slots, null);
});
test('a log without changed plans is not saved again for nothing', async () => {
  const st = { ...with_({}, [{ id: '1', u: 1 }]), myPlans: {} }, { items, sessions, settings, gone } = st;
  const files = { 'data/state.json': { sha: 's', content: btoa(JSON.stringify({ items, sessions, settings, gone })) } }; globalThis.fetch = fake(files);
  await sync(conn, () => st); assert.equal(files['data/state.json'].sha, 's');
});
