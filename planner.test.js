import test from 'node:test';
import assert from 'node:assert/strict';
import { seedItems, seedSettings } from './data.js';
import * as p from './planner.js';
const fresh = () => ({ items: seedItems(), sessions: [], settings: seedSettings() });
const ses = (itemId, date, rating, minutes = 15) => ({ id: itemId + date, itemId, date, rating, minutes });
const typeOf = (st, b) => st.items.find(i => i.id === b.itemId).type;

test('library ids are unique and every group has items', () => {
  const i = seedItems();
  assert.equal(new Set(i.map(x => x.id)).size, i.length);
  assert.equal(i.filter(x => x.type === 'song').length, 20);
  assert.equal(new Set(i.filter(x => x.type === 'skill').map(x => x.group)).size, 22);
});
test('weekday has a 60 minute morning at 6:30 and an evening', () => {
  const st = fresh(), d = p.planDay(st, '2026-12-28');
  assert.deepEqual(d.slots.map(s => [s.id, s.start, s.blocks.reduce((n, b) => n + b.minutes, 0)]), [['morning', '06:30', 60], ['evening', '', 30]]);
  assert.deepEqual(d.slots[0].blocks.map(b => typeOf(st, b)), ['skill', 'skill', 'song']);
  assert.equal(new Set(d.slots.flatMap(s => s.blocks.map(b => b.itemId))).size, 5);
});
test('weekend recaps only this week, shakiest first', () => {
  const st = fresh(), [a, b, c] = st.items;
  st.sessions = [ses(a.id, '2026-12-28', 4), ses(b.id, '2026-12-30', 1), ses(c.id, '2026-12-25', 1)];
  const d = p.planDay(st, '2027-01-02');
  assert.equal(d.recap, true);
  assert.deepEqual(d.slots[0].blocks.map(x => x.itemId), [b.id, a.id]);
  assert.equal(d.slots[0].blocks.reduce((n, x) => n + x.minutes, 0), 45);
});
test('Sunday skips what Saturday recapped while others remain', () => {
  const st = fresh(), [a, b] = st.items;
  st.sessions = [ses(a.id, '2026-12-28', 2), ses(b.id, '2026-12-28', 3), ses(a.id, '2027-01-02', 3)];
  assert.deepEqual(p.planDay(st, '2027-01-03').slots[0].blocks.map(x => x.itemId), [b.id]);
});
test('a song being learned is in both weekday sessions', () => {
  const st = fresh(), s = st.items.find(i => i.name === 'Kashmir'); s.learning = true;
  for (const slot of p.planDay(st, '2026-12-28').slots) assert.ok(slot.blocks.some(b => b.itemId === s.id));
});
test('behind and strong', () => {
  const st = fresh(), i = st.items[0];
  st.sessions = ['2026-12-01', '2026-12-02', '2026-12-03'].map(d => ses(i.id, d, 4));
  assert.equal(p.itemStats(i, st.sessions, '2026-12-10').status, 'strong');
  assert.equal(p.itemStats(i, st.sessions, '2026-12-28').status, 'behind');
  assert.equal(p.itemStats(i, st.sessions, '2026-11-30').status, 'new');
});
test('swap keeps the type and never repeats an item in the day', () => {
  const st = fresh(), d = p.planDay(st, '2026-12-28'), b = d.slots[0].blocks[2];
  for (let n = 0; n < 40; n++) {
    p.swapItem(st, d, b.id);
    assert.equal(typeOf(st, b), 'song');
    assert.equal(new Set(d.slots.flatMap(s => s.blocks.map(x => x.itemId))).size, 5);
  }
});
test('split keeps the total', () => {
  for (const t of [10, 15, 25, 45, 60, 90]) assert.equal(p.split(t, [1, 2, 1]).slice(0, 3).reduce((a, b) => a + b), t);
});
test('six weeks of following the plan brings in new items without neglecting started ones', () => {
  const st = fresh();
  for (let n = 0, d = '2026-12-28'; n < 42; n++, d = p.addDays(d, 1))
    for (const b of p.planDay(st, d).slots.flatMap(s => s.blocks)) st.sessions.push(ses(b.itemId, d, 3, b.minutes));
  const stats = st.items.map(i => p.itemStats(i, st.sessions, '2027-02-07'));
  assert.ok(stats.filter(s => s.count).length >= 20);
  const open = new Set(st.items.filter((i, n) => i.type === 'skill' && stats[n].count).map(i => i.group));
  assert.ok(open.size <= 8, `opened ${open.size} courses in six weeks`);
  assert.ok(Math.max(...stats.filter(s => s.count).map(s => s.since)) <= 14, 'nothing started goes unplayed for over two weeks');
});
test('a new plan suggests other items, and two learning songs share the day', () => {
  const st = fresh(), a = p.planDay(st, '2026-12-28'), ids = d => d.slots.flatMap(s => s.blocks.map(b => b.itemId));
  const b = p.planDay(st, '2026-12-28', new Set(ids(a)));
  assert.equal(ids(b).filter(i => ids(a).includes(i)).length, 0);
  const [x, y] = st.items.filter(i => i.type === 'song').slice(3); x.learning = y.learning = true;
  assert.deepEqual(p.planDay(st, '2026-12-28').slots.map(s => s.blocks.find(b => typeOf(st, b) === 'song').itemId).sort(), [x.id, y.id].sort());
});
test('any practice time gives whole minutes that add up, and 0 skips the session', () => {
  for (let m = 0; m <= 240; m++) for (const date of ['2026-12-28', '2027-01-02']) {
    const st = fresh(); Object.assign(st.settings, { morningMin: m, eveningMin: m, weekendMin: m });
    st.sessions = st.items.slice(0, 1 + m % 9).map((i, n) => ses(i.id, '2026-12-29', 1 + n % 4));
    const d = p.planDay(st, date);
    if (m < 10) assert.equal(d.slots.length, 0);
    for (const s of d.slots) { assert.equal(s.blocks.reduce((n, b) => n + b.minutes, 0), m); assert.ok(s.blocks.every(b => b.minutes > 0 && Number.isInteger(b.minutes)), JSON.stringify(s)); }
  }
});
