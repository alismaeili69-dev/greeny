// Planning rules. Pure functions: no page, no storage, no clock.
// A session is { id, itemId, date: 'YYYY-MM-DD', minutes, rating: 1-4, note, blockId }.
export const RATINGS = ['', 'Hard', 'Shaky', 'Good', 'Nailed it'];

export const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const isWeekend = s => [0, 6].includes(toDate(s).getDay());
export const monday = s => addDays(s, -((toDate(s).getDay() + 6) % 7));

// How an item is doing on a date. Better ratings earn a longer gap before it is due again.
export function itemStats(item, sessions, date) {
  const own = sessions.filter(s => s.itemId === item.id && s.date <= date).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const count = own.length;
  if (!count) return { count, status: 'new', since: null, avg: 0, gap: 0, own, minutes: 0 };
  const recent = own.slice(-3);
  const avg = recent.reduce((n, s) => n + s.rating, 0) / recent.length;
  const gap = item.learning ? 2 : avg < 2 ? 2 : avg < 3 ? 4 : avg < 3.5 ? 7 : 14;
  const since = daysBetween(own.at(-1).date, date);
  const status = since > gap ? 'behind'
    : count >= 3 && avg < 2.5 ? 'weak'
    : count >= 2 && avg >= 3.5 ? 'strong' : 'steady';
  return { count, status, since, avg, gap, own, minutes: own.reduce((n, s) => n + s.minutes, 0) };
}

// Best next items of one type, most useful first.
export function rank(type, state, date, used = new Set()) {
  const items = state.items.filter(i => i.type === type);
  const stats = new Map(items.map(i => [i.id, itemStats(i, state.sessions, date)]));
  const usedGroups = new Set(state.items.filter(i => used.has(i.id)).map(i => i.type + i.group));
  // Finish what is open before opening more: at most three courses or artists in progress per type.
  const begun = g => items.some(i => i.group === g && stats.get(i.id).count);
  const open = new Set(items.map(i => i.group).filter(g => begun(g) && items.some(i => i.group === g && !stats.get(i.id).count))).size;
  const lastInGroup = g => items.filter(i => i.group === g).reduce((d, i) => stats.get(i.id).own.at(-1)?.date > d ? stats.get(i.id).own.at(-1).date : d, '');
  const score = (i, index) => {
    const s = stats.get(i.id);
    let n = s.count ? 40 * Math.min(s.since / s.gap, 3) + (4 - s.avg) * 5 : 30 - index * 0.01;
    if (!s.count) {
      // New material: take a course in order, and prefer a group not touched lately.
      n -= items.filter(o => o.group === i.group && items.indexOf(o) < index && !stats.get(o.id).count).length * 3;
      if (!begun(i.group) && open >= 3) n -= 25;
      if (lastInGroup(i.group) && daysBetween(lastInGroup(i.group), date) < 3) n -= 6;
    }
    if (i.learning) n += 60;
    if (s.count && s.since === 0) n -= 80;
    if (usedGroups.has(i.type + i.group)) n -= 8;
    return n;
  };
  return items.map((i, index) => [score(i, index), i]).filter(([, i]) => !used.has(i.id)).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
}

export function reason(item, state, date) {
  const s = itemStats(item, state.sessions, date);
  if (item.learning) return s.count ? 'Learning now' : 'New song to learn'.replace('song', item.type);
  if (!s.count) return 'Not started yet';
  if (s.status === 'behind') return `${s.since} days since you played it, due every ${s.gap}`;
  if (s.avg < 2.5) return `Last ratings were low (${RATINGS[Math.round(s.avg)].toLowerCase()})`;
  return s.since ? `Last played ${s.since} day${s.since > 1 ? 's' : ''} ago` : 'Played today';
}

// Splits minutes over shares in steps of 5, keeping the exact total.
export function split(total, shares) {
  const sum = shares.reduce((a, b) => a + b, 0), want = shares.map(s => total * s / sum);
  const out = want.map(w => Math.max(5, Math.floor(w / 5) * 5));
  let left = total - out.reduce((a, b) => a + b, 0);
  const most = f => out.reduce((best, _, i) => f(i) > f(best) ? i : best, 0);
  for (; left < 0; left += 5) out[most(i => out[i])] -= 5;
  for (; left >= 5; left -= 5) out[most(i => want[i] - out[i])] += 5;
  out[out.length - 1] += left;
  return out;
}

export function weekItems(state, date) {
  const from = monday(date), done = state.sessions.filter(s => s.date >= from && s.date <= addDays(from, 4));
  return state.items.filter(i => done.some(s => s.itemId === i.id)).map(i => {
    const own = done.filter(s => s.itemId === i.id);
    return { item: i, avg: own.reduce((n, s) => n + s.rating, 0) / own.length, times: own.length };
  }).sort((a, b) => a.avg - b.avg || b.times - a.times);
}

// `avoid` holds items to leave out where there is something else to suggest.
export function planDay(state, date, avoid = new Set()) {
  const { settings: c } = state, used = new Set();
  const make = (slot, spec) => {
    const mins = split(slot.minutes, spec.map(s => s[1]));
    slot.blocks = spec.map(([type], n) => {
      const ranked = rank(type, state, date, used);
      let item = ranked.find(i => i.learning || !avoid.has(i.id)) || ranked[0];
      // A song you are learning may come back in the evening, if there isn't another one to learn.
      if (slot.id === 'evening' && type === 'song' && !item?.learning) item = state.items.find(i => i.type === 'song' && i.learning) || item;
      if (!item) return null;
      used.add(item.id);
      return { id: `${date}-${slot.id}-${n}`, itemId: item.id, minutes: mins[n], why: reason(item, state, date) };
    }).filter(Boolean);
    return slot;
  };
  if (isWeekend(date)) {
    if (c.weekendMin < 10) return { date, recap: false, slots: [] };
    const slot = { id: 'recap', title: 'Weekend recap', start: '', minutes: c.weekendMin };
    let week = weekItems(state, date);
    const already = new Set(state.sessions.filter(s => s.date >= addDays(monday(date), 5) && s.date < date).map(s => s.itemId));
    const left = week.filter(w => !already.has(w.item.id));
    if (left.length) week = left;
    if (!week.length) return { date, recap: false, slots: [make({ ...slot, title: 'Weekend practice' }, [['skill', 1], ['song', 2]])] };
    week = [...week.filter(w => !avoid.has(w.item.id)), ...week.filter(w => avoid.has(w.item.id))];
    week = week.slice(0, Math.max(1, Math.floor(c.weekendMin / 10)));
    const mins = split(c.weekendMin, week.map(w => w.avg < 2.5 ? 2 : 1));
    slot.blocks = week.map((w, n) => ({ id: `${date}-recap-${n}`, itemId: w.item.id, minutes: mins[n],
      why: `Played ${w.times === 1 ? 'once' : w.times + ' times'} this week, ${w.avg < 2.5 ? 'still shaky' : w.avg < 3.5 ? 'going well' : 'nailed'}` }));
    return { date, recap: true, slots: [slot] };
  }
  const slots = [];
  if (c.morningMin >= 10) slots.push(make({ id: 'morning', title: 'Morning', start: c.morningStart, minutes: c.morningMin },
    c.morningMin >= 30 ? [['skill', 1], ['skill', 1], ['song', 2]] : [['skill', 1], ['song', 1]]));
  if (c.eveningMin >= 10) slots.push(make({ id: 'evening', title: 'Evening', start: c.eveningStart, minutes: c.eveningMin }, [['song', 2], ['skill', 1]]));
  return { date, recap: false, slots };
}

// The next best item for a block, skipping what the day already holds.
export function swapItem(state, plan, blockId) {
  const all = plan.slots.flatMap(s => s.blocks), block = all.find(b => b.id === blockId);
  const type = state.items.find(i => i.id === block.itemId)?.type || 'skill';
  const tried = new Set([...all.map(b => b.itemId), ...(block.tried || [])]);
  let next = rank(type, state, plan.date, tried)[0];
  if (!next) { block.tried = []; next = rank(type, state, plan.date, new Set(all.map(b => b.itemId)))[0]; }
  if (!next) return false;
  block.tried = [...(block.tried || []), block.itemId];
  block.itemId = next.id;
  delete block.focus; // it was about the item that was swapped out
  block.why = reason(next, state, plan.date);
  return true;
}
