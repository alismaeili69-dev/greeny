import { seedItems, seedSettings, isPlayer, courseUrl, videosFor } from './data.js';
import * as P from './planner.js';
import { artFor, picture, icon } from './art.js';
import { stamp, merge, sync } from './sync.js';

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => P.iso(new Date());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fmt = (d, o) => P.toDate(d).toLocaleDateString('en-GB', o);

// ---------- The frame ----------
// Three pages side by side that the finger can swipe, each with its own scroll position.
const TABS = ['today', 'library', 'progress'];
document.querySelectorAll('body > :is(header, main, nav, dialog, #toast)').forEach(n => n.remove()); // left by an older index.html
document.body.insertAdjacentHTML('afterbegin', `<main id="pages">
  <div class="snap"><section class="page" data-page="today" aria-label="Today"><header><div class="row"><div class="row"><p id="date"></p><button class="text" data-act="now" id="now">Back to today</button></div><button class="pill" data-act="settings">Settings</button></div>
    <div class="row"><h1 id="weekday"></h1><div class="weeks"><button data-week="-7" aria-label="Week before">${icon('back')}</button><button data-week="7" aria-label="Week after">${icon('next')}</button></div></div><div id="days"></div></header><div class="body"></div><p class="pad soft" id="status"></p></section></div>
  <div class="snap"><section class="page" data-page="library" aria-label="Library"><header class="plain"><div class="row"><h1>Library</h1><button class="pill" data-act="add" id="add"></button></div><div class="seg"><button data-kind="skill">Skills</button><button data-kind="song">Songs</button></div></header><div class="body"></div></section></div>
  <div class="snap"><section class="page" data-page="progress" aria-label="Progress"><header class="plain"><h1>Progress</h1></header><div class="body"></div></section></div></main>
<nav aria-label="Main"><i id="mark"></i>${TABS.map(t => `<button data-tab="${t}">${icon(t)}<span>${t[0].toUpperCase() + t.slice(1)}</span></button>`).join('')}</nav>
<div id="shade"></div><dialog id="sheet"></dialog><div id="toast" role="status"></div>`);
const pages = $('#pages'), page = t => pages.children[TABS.indexOf(t)].firstElementChild, body = t => page(t).querySelector('.body');

// ---------- Movement ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.32,.72,0,1)';
const move = (el, frames, duration = 300) => calm.matches ? null : el.animate(frames, { duration, easing: ease });
// Slides a row of pages to a new place: the scroll position jumps there and the pages glide after it. A browser's own
// smooth scrolling can skip on iPhones when it is combined with snapping. Pages always slide, also with Reduce Motion on.
function slideTo(box, left) {
  // The boxes that snap stay put. Only what is inside them moves, or the browser would snap to the moving pages.
  const kids = [...box.children].map(b => b.firstElementChild), here = kids[Math.round(box.scrollLeft / box.clientWidth)] || kids[0], from = here.getBoundingClientRect().left;
  for (const k of kids) k.getAnimations().forEach(a => a.cancel());
  box.scrollTo({ left, behavior: 'instant' });
  const by = from - here.getBoundingClientRect().left;
  if (Math.abs(by) > 1) for (const k of kids) if (Math.abs(k.parentElement.offsetLeft - left) < Math.abs(by) + box.clientWidth) k.animate([{ transform: `translateX(${by}px)` }, { transform: 'none' }], { duration: 420, easing: ease });
}
const glide = () => calm.matches ? 'instant' : 'smooth';
// Puts new content in place. Unchanged content is left alone, so saving in the background never makes the page flicker.
// With a direction it slides in from that side. Without one, rows marked data-k glide to their new spot.
function paint(el, html, dir = 0) {
  if (el.html === html) return;
  const seen = el.html !== undefined && el.closest('.page') === page(tab), was = new Map();
  if (seen && !dir) for (const n of el.querySelectorAll('[data-k]')) was.set(n.dataset.k, [n.getBoundingClientRect().top, n.innerHTML]);
  el.innerHTML = el.html = html;
  if (!seen || calm.matches) return;
  if (dir) return void move(el, [{ opacity: 0, transform: `translateX(${dir * 32}px)` }, { opacity: 1, transform: 'none' }]);
  const now = [...el.querySelectorAll('[data-k]')].map(n => [n, n.getBoundingClientRect().top]);
  for (const [n, top] of was.size ? now : []) {
    const [old, inner] = was.get(n.dataset.k) || [], from = old === undefined ? 12 : old - top, changed = inner !== n.innerHTML;
    if (changed) n.classList.add('fresh');
    if (changed || from) move(n, [{ opacity: changed ? 0 : 1, transform: `translateY(${from}px)` }, { opacity: 1, transform: 'none' }], 340);
  }
}
const say = (el, text) => { if (el.textContent !== text) { el.textContent = text; return true; } };

// ---------- Saved state ----------
const KEY = 'greeny-v1';
const blank = () => ({ items: seedItems(), sessions: [], settings: seedSettings(), plans: {}, myPlans: {} });
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
// New lessons in data.js reach a saved library. Untouched old entries follow data.js, edited ones stay.
function load() {
  const st = { ...blank(), ...get(KEY) }, seeds = new Map(seedItems().map(i => [i.id, i])), gone = st.gone || {};
  const touched = i => i.u || i.learning || i.focus || i.links.length || !/^(skill|song)-/.test(i.id) || st.sessions.some(s => s.itemId === i.id) || /^(skill|song)-m[a-z0-9]{12}$/.test(i.id);
  const kept = st.items.filter(i => touched(i)), have = new Set(kept.map(i => i.id));
  st.items = [...[...seeds.values()].filter(i => !gone[i.id]).map(i => have.has(i.id) ? kept.find(k => k.id === i.id) : i), ...kept.filter(i => !seeds.has(i.id))];
  // Changes you made to a day's plan used to stay on one device.
  for (const [d, p] of Object.entries(st.plans)) if (p.mine) st.myPlans[d] ??= { ...p, u: Date.now() };
  return st;
}
let state = load(), sample = false, storageOk = true, before = structuredClone(state);
let tab = 'today', day = today(), kind = 'skill', openDay = today(), shown = '';

// ---------- Saving to GitHub ----------
const CONN = 'greeny-connection', PLANS = 'greeny-plans';
const canSync = /(^localhost|\.github\.io)$/.test(location.hostname);
let conn = canSync ? get(CONN) : null, agent = get(PLANS), status = '', busy = false, again = false, timer;
// What gets saved is always your own log, also while the sample is showing.
const real = () => sample ? load() : state;
async function runSync() {
  if (!conn || sample) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    const { merged, plans } = await sync(conn, real);
    if (sample) { busy = false; return; }
    // Merge again, so anything logged while the save was under way is kept and goes out next.
    const now = merge(state, merged);
    again ||= JSON.stringify(now.sessions) !== JSON.stringify(merged.sessions) && now.sessions.length !== merged.sessions.length;
    state = { ...state, ...now }; before = structuredClone(state); put(KEY, state);
    if (plans) { agent = plans; put(PLANS, plans); }
    status = `Saved to GitHub at ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  } catch (e) { status = e.message; }
  busy = false;
  if (!sheetUp) draw();
  if (again) { again = false; soon(); }
}
const soon = () => { clearTimeout(timer); timer = setTimeout(runSync, 1500); };
function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); storageOk = true; } catch { storageOk = false; } }
function save() {
  if (sample) return;
  state = stamp(before, state); before = structuredClone(state);
  put(KEY, state); soon();
}
const item = id => state.items.find(i => i.id === id);

// Every device shows the same plan for a day: the one you changed yourself (saved with your log), else Claude's, else
// one made here from the practice before that day. `plans` only remembers what was shown, for looking back.
function plan(date) {
  const usable = p => p?.slots?.length && p.slots.every(s => (!s.start || /^\d\d?:\d\d$/.test(s.start)) && s.blocks?.length && s.blocks.every(b => b.id && item(b.itemId) && b.minutes > 0));
  const own = state.myPlans[date], kept = state.plans[date], theirs = !sample && agent?.days?.[date];
  if (date < today() && (own?.slots || kept)) return own?.slots ? own : kept;
  if (usable(own)) return { ...own, date, mine: true };
  const past = state.sessions.filter(s => s.date < date), basis = past.length;
  if (!usable(theirs) && usable(kept) && (kept.byClaude || kept.basis === basis)) return kept;
  const p = usable(theirs) ? { ...structuredClone(theirs), date, byClaude: true } : { ...P.planDay({ ...state, sessions: past }, date), basis };
  if (JSON.stringify(p) === JSON.stringify(kept)) return kept;
  if (date === today()) { state.plans[date] = p; save(); }
  return p;
}
const blocks = p => p.slots.flatMap(s => s.blocks);
// Which parts of a plan are done: block id to session. What counts is that you played it that day, whichever device
// or button it was logged with. The same item planned twice needs two sessions.
function ticks(date) {
  const left = state.sessions.filter(s => s.date === date), done = new Map(), all = blocks(plan(date));
  for (const fits of [(s, b) => s.blockId === b.id, () => true]) for (const b of all) {
    const n = done.has(b.id) ? -1 : left.findIndex(s => s.itemId === b.itemId && fits(s, b));
    if (n >= 0) done.set(b.id, left.splice(n, 1)[0]);
  }
  return done;
}
const begun = () => ticks(today()).size > 0;
const setPlan = p => { state.myPlans = { ...state.myPlans, [today()]: { ...(p || { slots: null }), u: state.myPlans[today()]?.u } }; };
// A fresh set of suggestions, leaving out what the current plan holds where there is a choice.
const replan = avoid => setPlan(P.planDay(state, today(), avoid));
// Changes part of today's plan and keeps the rest, also when Claude wrote it.
function edit(fn) { const p = structuredClone(plan(today())); if (fn(p) === false) return false; setPlan(p); return true; }

// ---------- Screens ----------
const linkUrl = u => { try { const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : ''; } catch { return ''; } };
const linkName = u => /(^|\.)(youtube\.com|youtu\.be)$/.test(new URL(u).hostname) ? 'YouTube video' : new URL(u).hostname.replace(/^www\./, '');
const anchors = list => list.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name || linkName(l.url))}</a>`).join('');
// On a plan card: your own links, and the academy's video, or a button to the list when there are more.
const ownLinks = i => { const v = videosFor(i); return anchors(i.links) + (v.length > 1 ? `<button class="quiet" data-item="${esc(i.id)}">${v.length} videos</button>` : anchors(v.map(x => ({ name: 'Video', url: x.url })))); };
const videoList = i => videosFor(i).length ? `<div><h3>Videos from Your Guitar Academy</h3>${videosFor(i).map(v => `<a class="item" href="${esc(v.url)}" target="_blank" rel="noopener"><span>${esc(v.name)}</span><span>${v.min ? v.min + ' min' : 'Short clip'}</span></a>`).join('')}</div>` : '';
const links = i => anchors([...i.links, ...(courseUrl(i) ? [{ name: 'Course page', url: courseUrl(i) }] : [])]);
const cells = own => `<div class="cells" role="img" aria-label="Ratings, oldest first: ${own.map(s => P.RATINGS[s.rating]).join(', ')}">${own.map(s => `<i class="dot r${s.rating}"></i>`).join('')}</div>`;
const key = () => `<p class="key">${[1, 2, 3, 4].map(n => `<span><i class="dot r${n}"></i>${P.RATINGS[n]}</span>`).join('')}</p>`;

const art = i => artFor(i.name, i.group);
const thumb = i => `<span class="art">${picture(art(i))}</span>`;
function drawToday() {
  const p = plan(day), isToday = day === today(), past = day < today();
  const dir = shown ? Math.sign(P.daysBetween(shown, day)) : 0;
  say($('#date'), fmt(day, { day: 'numeric', month: 'long' }));
  if (say($('#weekday'), fmt(day, { weekday: 'long' })) && dir) move($('#weekday'), [{ opacity: 0, transform: `translateX(${dir * 32}px)` }, { opacity: 1, transform: 'none' }]);
  drawDays();
  const logged = state.sessions.filter(s => s.date === day).sort((a, b) => (a.at || '') < (b.at || '') ? -1 : 1), showPlan = !past || state.plans[day] || state.myPlans[day]?.slots, done = ticks(day);
  const intro = p.byClaude && p.note && showPlan ? `<b>From Claude:</b> ${esc(p.note)}` : P.isWeekend(day) && showPlan ? p.recap ? 'Play through what you worked on this week, shakiest first. Do it whenever suits you.' : day > today() ? 'This becomes a recap of your week once you have logged some sessions. No fixed time.' : 'No weekday sessions logged this week, so there is nothing to recap. Here is a short practice instead, at any time.' : day > today() ? 'A look ahead. The plan can change with what you log before then.' : '';
  paint(body('today'), sampleNote() +
    (storageOk ? '' : '<div class="pad"><p class="note">This browser is not saving your changes. They will be lost when you close the page.</p></div>') + (intro ? `<div class="pad" data-k="intro"><p class="note">${intro}</p></div>` : '') +
    (showPlan ? p.slots.map(s => `<section><div class="slot" data-k="${esc(s.id)}"><h2>${esc(s.title)}</h2><span>${s.start ? timeRange(s.start, s.minutes) : s.minutes + ' min'}</span></div>${s.blocks.map(b => block(b, isToday, done.get(b.id))).join('')}</section>`).join('') : '') +
    (isToday && !p.slots.length ? '<div class="pad"><p>No practice time is set for today. You can change this in Settings.</p></div>' : '') +
    `<div class="pad">${logged.length ? `<h2 data-k="logged">Logged, ${logged.reduce((n, s) => n + s.minutes, 0)} min</h2><ul class="list">${logged.map(session).join('')}</ul>` : past ? '<p class="soft">Nothing logged on this day.</p>' : ''}</div>` +
    (day <= today() ? `<div class="pad wrap" data-k="more"><button class="quiet" data-act="pick">Log something else</button>${isToday && p.slots.length && !begun() ? `<button class="quiet" data-act="replan">Make a new plan</button>${p.mine && !sample && agent?.days?.[day] ? '<button class="quiet" data-act="theirs">Back to Claude\'s plan</button>' : ''}` : ''}</div>` : ''), dir);
  $('#status').textContent = conn && !sample ? status : '';
  shown = day;
}
// Every week side by side, swiped on its own. It covers all logged practice and a month ahead.
function drawDays() {
  const strip = $('#days'), t = today(), first = state.sessions.reduce((d, s) => s.date < d ? s.date : d, t), low = (...d) => d.sort()[0], high = (...d) => d.sort().at(-1);
  const from = low(P.monday(first), P.addDays(P.monday(t), -84), P.addDays(P.monday(day), -14)), to = high(P.addDays(P.monday(t), 28), P.addDays(P.monday(day), 14));
  const did = new Set(state.sessions.map(s => s.date)), weeks = Array.from({ length: P.daysBetween(from, to) / 7 + 1 }, (_, n) => P.addDays(from, n * 7));
  const html = weeks.map(w => `<div class="snap"><div class="week">${Array.from({ length: 7 }, (_, n) => P.addDays(w, n)).map(d => `<button data-day="${d}" class="${did.has(d) ? 'did' : ''} ${d === t ? 'now' : ''}" aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}">${fmt(d, { weekday: 'short' })}<b>${P.toDate(d).getDate()}</b><i></i></button>`).join('')}</div></div>`).join('');
  if (strip.html !== html) strip.innerHTML = strip.html = html;
  const at = d => P.daysBetween(from, P.monday(d)) / 7 * strip.clientWidth;
  if (strip.from !== from) strip.scrollTo({ left: at(day), behavior: 'instant' });
  else if (shown !== day) slideTo(strip, at(day));
  strip.from = from;
  strip.querySelectorAll('[aria-pressed=true]').forEach(b => b.dataset.day !== day && b.setAttribute('aria-pressed', false));
  strip.querySelector(`[data-day="${day}"]`).setAttribute('aria-pressed', true);
  $('#now').classList.toggle('off', day === t);
}
const timeRange = (t, min) => { const [h, m] = t.split(':').map(Number), e = h * 60 + m + min; return `${h}:${String(m).padStart(2, '0')}–${Math.floor(e / 60) % 24}:${String(e % 60).padStart(2, '0')}`; };
function block(b, live, done) {
  const i = item(b.itemId);
  if (!i) return '';
  return `<article class="strip ${done ? 'done' : ''}" data-k="${esc(b.id)}"><div class="art">${picture(art(i))}</div>
    <div><p class="top"><span>${esc(i.group)}</span><span>${b.minutes} min</span></p><button class="name" data-item="${esc(i.id)}"><h3>${esc(i.name)}</h3></button>${done ? '' : `<p class="soft">${esc(b.focus || i.focus || b.why)}</p>`}
    <div class="wrap">${done ? `<span class="rated"><i class="dot r${done.rating}"></i>${P.RATINGS[done.rating]}</span>` : live ? `<button data-log="${esc(i.id)}" data-block="${esc(b.id)}">Log it</button><button class="ghost" data-swap="${esc(b.id)}">Swap</button>` : ''}${ownLinks(i)}</div></div></article>`;
}
const session = s => `<li data-k="${esc(s.id)}"><div class="row"><h3>${esc(item(s.itemId)?.name || 'Deleted item')}</h3><button class="danger" data-unlog="${s.id}">Delete</button></div><p class="key"><span><i class="dot r${s.rating}"></i>${P.RATINGS[s.rating]}</span><span>${s.minutes} min</span></p>${s.note ? `<p>${esc(s.note)}</p>` : ''}</li>`;

const label = i => { const s = P.itemStats(i, state.sessions, today()); return i.learning ? '<span class="learn">Learning now</span>' : `<span>${{ new: 'Not started', behind: 'Falling behind', weak: 'Needs work', strong: 'Going well', steady: plural(s.count, 'session') }[s.status]}</span>`; };
const rowOf = i => `<button class="item" data-item="${esc(i.id)}"><span>${esc(i.name)}</span>${label(i)}</button>`;
const shelf = groups => `<div class="shelf">${groups.map(g => { const all = state.items.filter(i => i.type === kind && i.group === g), n = all.filter(i => state.sessions.some(s => s.itemId === i.id)).length; return `<button class="sleeve" data-group="${esc(g)}">${thumb({ name: '', group: g })}<b>${esc(g)}</b><span>${n} of ${all.length} started</span></button>`; }).join('')}</div>`;
function drawLibrary(dir = 0) {
  say($('#add'), `Add ${kind}`);
  document.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
  const groups = [...new Set(state.items.filter(i => i.type === kind).map(i => i.group))], part = (t, g) => g.length ? `<section class="pad"><h2>${t}</h2>${shelf(g)}</section>` : '';
  paint(body('library'), sampleNote() +
    (!groups.length ? `<p class="pad">No ${kind}s yet. Add your first one.</p>` : kind === 'song' ? part('Songs by artist', groups) : part('Courses', groups.filter(g => !isPlayer(g))) + part('Player studies', groups.filter(isPlayer))), dir);
}
const groupSheet = g => openSheet(`<div class="cover">${picture(artFor(g))}<button class="pill" data-act="close">Close</button></div><h2 style="margin:16px 0 8px;font-size:34px">${esc(g)}</h2>${state.items.filter(i => i.type === kind && i.group === g).map(rowOf).join('')}`);

// The week as seven strings: the bigger the circle, the longer you played.
function disc(week, start) {
  const mins = Array.from({ length: 7 }, (_, n) => { const d = P.addDays(start, n); return [d, week.filter(s => s.date === d).reduce((t, s) => t + s.minutes, 0)]; });
  const top = Math.max(90, ...mins.map(m => m[1])), x = n => 24 + n * 48.6;
  return `<div class="disc"><svg class="line" viewBox="0 0 340 190" role="img" aria-label="${mins.map(([d, m]) => `${fmt(d, { weekday: 'long' })} ${m} minutes`).join(', ')}">${mins.map(([d, m], n) => `${m ? `<circle cx="${x(n)}" cy="${128 - m / top * 88}" r="${(23 * Math.sqrt(m / top)).toFixed(1)}" fill="var(--c1)" stroke="none"/>` : ''}<path d="M${x(n)} 12V140" stroke-width="1.4"/><text class="n" x="${x(n)}" y="162">${m || ''}</text><text x="${x(n)}" y="182">${fmt(d, { weekday: 'short' })}</text>`).join('')}</svg></div>`;
}
function drawProgress() {
  const t = today(), all = state.items.map(i => ({ i, s: P.itemStats(i, state.sessions, t) })), week = state.sessions.filter(s => s.date >= P.monday(t) && s.date <= t);
  const min = k => week.filter(s => item(s.itemId)?.type === k).reduce((n, s) => n + s.minutes, 0);
  const part = (title, rows, text) => `<section class="pad"><h2>${title}</h2>${rows.length ? `<ul class="list">${rows.map(({ i, s }) => `<li class="track">${thumb(i)}<div><button class="name" data-item="${esc(i.id)}"><h3>${esc(i.name)}</h3></button><p class="soft">${esc(i.group)}. ${text(s)}</p>${cells(s.own.slice(-20))}</div></li>`).join('')}</ul>` : '<p class="soft">Nothing here right now.</p>'}</section>`;
  const played = s => s.since ? `Last played ${plural(s.since, 'day')} ago` : 'Played today';
  const is = (...x) => all.filter(o => x.includes(o.s.status));
  paint(body('progress'), sampleNote() + (!sample && agent?.summary && state.sessions.length ? `<div class="pad"><p class="note"><b>From Claude:</b> ${esc(agent.summary)}</p></div>` : '') + `<section class="pad"><h2>This week</h2>${disc(week, P.monday(t))}<p class="soft">Skills ${min('skill')} min, songs ${min('song')} min</p></section>` + (state.sessions.length ? part('Falling behind', is('behind', 'weak').sort((x, y) => y.s.since / y.s.gap - x.s.since / x.s.gap), s => s.status === 'weak' ? 'Recent ratings are low' : `${plural(s.since, 'day')} since you played it, due every ${s.gap}`) +
    part('Going well', is('strong'), played) + part('In progress', is('steady'), played) + `<div class="pad">${key()}<p class="soft" style="margin-top:14px">${plural(is('new').length, 'item')} in your library not started yet.</p></div>`
    : `<div class="pad"><div class="note"><h2>Nothing logged yet</h2><p style="margin-bottom:10px">Rate each session after you play. This page then shows what is falling behind and what is going well.</p>${key()}<button class="main" data-act="sample">See it with sample practice</button></div></div>`));
}
const sampleNote = () => sample ? '<div class="pad"><div class="note"><p>You are looking at three weeks of made-up practice. Nothing you do here is kept.</p><button class="main" data-act="unsample">Back to my own log</button></div></div>' : '';

function draw() { drawToday(); drawLibrary(); drawProgress(); }

// ---------- Tabs ----------
let spots = [], settle;
function measure() {
  const left = $('nav').getBoundingClientRect().left;
  spots = [...document.querySelectorAll('nav svg')].map(n => { const r = n.getBoundingClientRect(); return r.left - left + r.width / 2; });
  follow();
}
// The spot of color behind the tab icons follows the finger, and takes on the color of the page it moves to.
const COLORS = ['var(--c1)', 'var(--c3)', 'var(--c4)'];
function follow() {
  const p = Math.max(0, Math.min(TABS.length - 1, pages.scrollLeft / pages.clientWidth || 0)), a = Math.floor(p), b = Math.ceil(p), f = p % 1, mark = $('#mark').style;
  mark.transform = `translateX(${spots[a] + (spots[b] - spots[a]) * f}px)`;
  mark.background = f ? `color-mix(in srgb, ${COLORS[b]} ${(f * 100).toFixed(1)}%, ${COLORS[a]})` : COLORS[a];
  tab = TABS[Math.round(p)];
  document.querySelectorAll('nav button').forEach(n => n.dataset.tab === tab ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'));
}
// Pages out of sight can't be reached by keyboard or VoiceOver, but all stay awake during a swipe.
let finger = false;
const rest = () => { if (!finger) for (const t of TABS) page(t).inert = t !== tab; };
const settled = () => { clearTimeout(settle); settle = setTimeout(rest, 120); };
pages.addEventListener('touchstart', () => { finger = true; }, { passive: true });
for (const end of ['touchend', 'touchcancel']) pages.addEventListener(end, e => { finger = e.touches.length > 0; settled(); }, { passive: true });
pages.addEventListener('scroll', e => {
  if (e.target !== pages) return;
  for (const t of TABS) page(t).inert = false;
  follow(); settled();
}, { passive: true });
const toTop = () => page(tab).scrollTo({ top: 0, behavior: glide() });
function go(t) {
  const mark = $('#mark'), look = () => { const { transform, backgroundColor } = getComputedStyle(mark); return { transform, backgroundColor }; }, from = look();
  mark.getAnimations().forEach(a => a.cancel());
  slideTo(pages, TABS.indexOf(t) * pages.clientWidth); follow(); settled();
  mark.animate([from, look()], { duration: 420, easing: ease });
}
addEventListener('resize', () => { const t = tab; pages.scrollTo({ left: TABS.indexOf(t) * pages.clientWidth, behavior: 'instant' }); measure(); });
// Sliding a finger along the tab bar switches too.
let sliding = null;
$('nav').addEventListener('pointerdown', e => { sliding = e.target.closest('[data-tab]')?.dataset.tab; });
addEventListener('pointermove', e => {
  if (!sliding) return;
  const t = document.elementFromPoint(e.clientX, innerHeight - $('nav').offsetHeight / 2)?.closest('[data-tab]')?.dataset.tab;
  if (t && t !== sliding) { sliding = t; go(t); }
});
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { sliding = null; });

// ---------- Sheets ----------
const sheet = $('#sheet'), shade = $('#shade');
let sheetUp = false, typed = false, offset = 0, pull = null;
function slide(from, to, ms) {
  sheet.getAnimations().forEach(a => a.cancel());
  offset = to; sheet.style.transform = to ? `translateY(${to}px)` : ''; shade.style.cssText = '';
  return move(sheet, [{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], ms);
}
function openSheet(html) {
  const was = sheetUp ? sheet.offsetHeight : 0;
  sheet.innerHTML = html; typed = false; sheetUp = true;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0; shade.className = 'on';
  // From one sheet to the next only the top edge moves, while the new content fades in.
  slide(sheet.offsetHeight - was, 0, 380);
  if (was) for (const n of sheet.children) move(n, [{ opacity: 0 }, { opacity: 1 }], 260);
}
function closeSheet() {
  if (!sheetUp) return;
  sheetUp = false; shade.className = '';
  const done = () => { if (!sheetUp) { sheet.close(); slide(0, 0, 0); draw(); } }, a = slide(offset, sheet.offsetHeight, 260);
  a ? a.finished.then(done, () => {}) : done();
}
sheet.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
sheet.addEventListener('input', e => { if (e.target.matches('textarea, input:not([type=radio], [type=checkbox])')) typed = true; });
// Pull down to close. Once you have typed something it springs back, so a note isn't lost by accident.
sheet.addEventListener('touchstart', e => { const t = e.touches[0]; pull = sheetUp && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, at: e.timeStamp, on: false, by: 0, speed: 0 } : null; }, { passive: true });
sheet.addEventListener('touchmove', e => {
  if (!pull) return;
  const t = e.touches[0], dx = t.clientX - pull.x, dy = t.clientY - pull.y;
  if (!pull.on) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
    if (dy <= Math.abs(dx) || sheet.scrollTop > 0 || !e.cancelable) { pull = null; return; }
    pull.on = true; pull.y = t.clientY; sheet.getAnimations().forEach(a => a.cancel());
  }
  e.preventDefault();
  const by = Math.max(0, t.clientY - pull.y);
  pull.speed = (by - pull.by) / Math.max(1, e.timeStamp - pull.at); pull.at = e.timeStamp; pull.by = by;
  offset = typed ? by / 5 : by;
  sheet.style.transform = `translateY(${offset}px)`; shade.style.cssText = `transition:none;opacity:${1 - offset / sheet.offsetHeight}`;
}, { passive: false });
for (const end of ['touchend', 'touchcancel']) sheet.addEventListener(end, e => {
  if (pull?.on) end === 'touchend' && !typed && (pull.by > 120 || pull.speed > .5) ? closeSheet() : slide(offset, 0, 320);
  pull = null;
});
const head = t => `<div class="row"><h2>${esc(t)}</h2><button type="button" class="text" data-act="close">Close</button></div>`;

function logSheet(id, blockId = '') {
  const date = !blockId && tab === 'today' && day < today() ? day : today();
  // Logged from the library or the item's own page, it still ticks off the same item in today's plan.
  const i = item(id), done = ticks(date), b = date === today() ? blocks(plan(date)).find(x => blockId ? x.id === blockId : x.itemId === id && !done.has(x.id)) : null;
  openSheet(`<form data-form="log" data-id="${esc(id)}" data-block="${esc(b?.id || '')}" data-date="${date}">${head(i.name)}${date === today() ? '' : `<p class="soft">Saves to ${fmt(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>`}
    <fieldset><legend>How did it go?</legend><div class="rate">${[1, 2, 3, 4].map(n => `<label><input type="radio" name="rating" value="${n}" required><span><i class="dot r${n}"></i>${P.RATINGS[n]}</span></label>`).join('')}</div></fieldset>
    <label for="minutes">Minutes</label><div class="step" style="margin-top:-10px"><button type="button" class="quiet" data-step="-5" aria-label="5 minutes less">−5</button><input id="minutes" name="minutes" type="number" inputmode="numeric" min="1" max="600" required value="${b?.minutes || 15}"><button type="button" class="quiet" data-step="5" aria-label="5 minutes more">+5</button></div>
    <label>Note (optional)<textarea id="note" name="note" rows="2" placeholder="Tempo, tricky bar, what to fix next"></textarea></label>
    <button class="main">Save session</button></form>`);
}

function itemSheet(id) {
  const i = item(id), s = P.itemStats(i, state.sessions, today()), notes = s.own.filter(x => x.note).slice(-3).reverse();
  openSheet(`<div class="stack"><div class="cover">${picture(art(i))}<button class="pill" data-act="close">Close</button></div><h2 style="font-size:32px">${esc(i.name)}</h2><p class="soft" style="margin-top:-12px">${esc(i.group)}. ${s.count ? `${plural(s.count, 'session')}, ${s.minutes} min` : 'Not started yet'}</p>
    ${s.count ? cells(s.own) : ''}<div class="wrap"><button class="main" data-log="${esc(id)}">Log practice</button>${links(i)}</div>
    ${videoList(i)}
    ${notes.length ? `<div><h3>Recent notes</h3>${notes.map(n => `<p>${fmt(n.date, { day: 'numeric', month: 'short' })}: ${esc(n.note)}</p>`).join('')}</div>` : ''}
    ${itemForm(i)}</div>`);
}
function itemForm(i) {
  const isNew = !i.id, groups = [...new Set(state.items.filter(x => x.type === i.type).map(x => x.group))];
  return `<form data-form="item" data-id="${esc(i.id || '')}" data-type="${i.type}">
    <label class="check"><input type="checkbox" id="learning" name="learning" ${i.learning ? 'checked' : ''}>Learning now (planned more often)</label>
    <label>${i.type === 'song' ? 'Song' : 'Skill'}<input id="name" name="name" required maxlength="80" value="${esc(i.name)}"></label>
    <label>${i.type === 'song' ? 'Artist' : 'Group'}<input id="group" name="group" required maxlength="60" list="groups" value="${esc(i.group)}"></label><datalist id="groups">${groups.map(g => `<option value="${esc(g)}">`).join('')}</datalist>
    <label>What to work on (optional)<input id="focus" name="focus" maxlength="200" value="${esc(i.focus)}" placeholder="Solo from 2:10 at 70% speed"></label>
    <fieldset><legend>Video and other links</legend>${i.links.map((l, n) => `<div class="two" style="grid-template-columns:1fr 2fr"><input name="ln" aria-label="Link name" placeholder="Name" value="${esc(l.name)}"><input name="lu" aria-label="Link address" inputmode="url" value="${esc(l.url)}"></div>`).join('')}
      <div class="two" style="grid-template-columns:1fr 2fr"><input name="ln" aria-label="New link name" placeholder="Name"><input name="lu" aria-label="New link address" inputmode="url" placeholder="Paste a YouTube link"></div>${i.links.length ? '<p class="soft" style="font-weight:400">To remove a link, clear its address.</p>' : ''}</fieldset>
    <p class="err" role="alert"></p><button class="${isNew ? 'main' : 'quiet'}">${isNew ? 'Add ' + i.type : 'Save changes'}</button>${isNew ? '' : '<button type="button" class="danger" data-act="remove">Delete from library</button>'}</form>`;
}
const addSheet = () => openSheet(`<div class="stack">${head(kind === 'song' ? 'Add a song' : 'Add a skill')}${itemForm({ type: kind, name: '', group: '', focus: '', links: [], learning: true })}</div>`);
const pickSheet = () => openSheet(`<div class="stack">${head('What did you play?')}${['song', 'skill'].map(k => `<div><h3 style="margin-bottom:6px">${k === 'song' ? 'Songs' : 'Skills'}</h3>${state.items.filter(i => i.type === k).sort((a, b) => state.sessions.filter(s => s.itemId === b.id).length - state.sessions.filter(s => s.itemId === a.id).length).map(i => `<button class="item" data-log="${esc(i.id)}"><span>${esc(i.name)}</span><span>${esc(i.group)}</span></button>`).join('')}</div>`).join('')}</div>`);
const version = new URL(import.meta.url).searchParams.get('v');
function settingsSheet() {
  const c = state.settings, num = (n, t) => `<label>${t}<input id="${n}" name="${n}" type="number" inputmode="numeric" min="0" max="240" required value="${c[n]}"></label>`, time = (n, t) => `<label>${t}<input id="${n}" name="${n}" type="time" value="${esc(c[n])}"></label>`;
  openSheet(`<form data-form="settings">${head('Practice times')}<div class="two">${time('morningStart', 'Weekday morning')}${num('morningMin', 'Minutes')}${time('eveningStart', 'Weekday evening')}${num('eveningMin', 'Minutes')}</div>${num('weekendMin', 'Weekend recap, minutes a day')}<p class="soft">Leave a time empty if it varies. Set minutes to 0 to skip a session. The shortest is 10.</p><button class="main">Save times</button></form>${connectForm()}<p class="about"><img src="logo-180.png" alt="" width="56" height="56"><span>Greeny practice${version ? `<br>Version ${version.slice(0, 4)}` : ''}</span></p>`);
}

function connectForm() {
  const intro = '<h2 style="margin:30px 0 8px">Save to GitHub</h2>';
  if (!canSync) return intro + '<p class="soft">This preview keeps practice in this browser only. Saving to your private repo works once the app is hosted on GitHub.</p>';
  if (conn) return `${intro}<div class="stack"><p>Saving to ${esc(conn.repo)}. ${esc(status)}</p><div class="wrap"><button class="quiet" data-act="syncnow">Save now</button><button class="quiet" data-act="copytoken">Copy the token</button><button class="danger" data-act="disconnect">Remove the token from this device</button></div></div>`;
  const owner = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';
  return `${intro}<form data-form="connect"><p class="soft">Create a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a>. Under repository access pick only the progress repo, and give it Contents: read and write. The token stays on this device.</p>
    <label>Progress repo<input id="repo" name="repo" required pattern="[\\w.\\-]+/[\\w.\\-]+" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="name/greeny-progress" value="${esc(owner && owner + '/greeny-progress')}"></label><label>Token<input id="token" name="token" type="password" required autocomplete="off"></label><p class="err" role="alert"></p><button class="main">Connect</button></form>`;
}

// ---------- Actions ----------
let toastTimer;
function toast(text, act, label = 'Undo') {
  $('#toast').innerHTML = `<span>${esc(text)}</span>${act ? `<button>${label}</button>` : ''}`;
  if (act) $('#toast button').onclick = () => { hush(); act(); };
  $('#toast').className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(hush, 6000);
}
const hush = () => { clearTimeout(toastTimer); $('#toast').className = ''; };
const change = (text, undo) => { save(); draw(); toast(text, undo && (() => { undo(); save(); draw(); })); };

// Puts something you just started learning into today's plan, in the longest open place of its kind.
function planIn(i) {
  if (blocks(plan(today())).some(b => b.itemId === i.id)) return;
  const done = ticks(today());
  edit(p => {
    const b = blocks(p).filter(b => !done.has(b.id) && item(b.itemId)?.type === i.type).sort((a, b) => b.minutes - a.minutes)[0];
    if (!b) return false;
    b.itemId = i.id; b.why = P.reason(i, state, today()); delete b.focus;
  });
}
const showDay = d => { day = d; drawToday(); };
const acts = {
  close: closeSheet, now() { showDay(today()); }, add: addSheet, pick: pickSheet, settings: settingsSheet,
  replan() {
    const old = state.myPlans, ids = () => blocks(plan(today())).map(b => b.itemId), was = ids();
    replan(new Set(was));
    if (ids().sort().join() === was.sort().join()) { state.myPlans = old; return toast('Nothing else to suggest right now'); }
    change('New plan made', () => state.myPlans = old);
  },
  theirs() { const old = state.myPlans; setPlan(null); change("Claude's plan is back", () => state.myPlans = old); },
  remove() {
    const id = sheet.querySelector('form').dataset.id, items = state.items, plans = state.myPlans;
    // Only its own places in today's plan are filled again.
    const done = ticks(today()), open = p => blocks(p).filter(b => b.itemId === id && !done.has(b.id));
    if (open(plan(today())).length && !edit(p => open(p).every(b => P.swapItem(state, p, b.id)))) replan(new Set([id]));
    state.items = items.filter(i => i.id !== id);
    closeSheet(); change('Deleted from your library', () => { state.items = items; state.myPlans = plans; });
  },
  syncnow() { closeSheet(); toast('Saving'); runSync(); },
  disconnect() { conn = null; status = ''; try { localStorage.removeItem(CONN); } catch {} closeSheet(); draw(); toast('Token removed from this device'); },
  sample() { hush(); sample = true; state = sampleState(); day = today(); draw(); toTop(); },
  copytoken() { navigator.clipboard.writeText(conn.token).then(() => toast('Token copied. Only paste it into Greeny.'), () => toast('Copying did not work')); },
  unsample() { hush(); sample = false; state = load(); before = structuredClone(state); draw(); toTop(); },
};

document.addEventListener('click', e => {
  if (e.target === sheet && e.clientY < sheet.getBoundingClientRect().top) return typed ? null : closeSheet();
  const b = e.target.closest('button'); if (!b || (sheet.contains(b) && !sheetUp)) return;
  const d = b.dataset;
  if (d.tab) { if (d.tab !== tab) go(d.tab); else { if (tab === 'today') showDay(today()); toTop(); } }
  else if (d.day) showDay(d.day);
  else if (d.week) showDay(P.addDays(day, +d.week));
  else if (d.kind) { if (d.kind !== kind) { kind = d.kind; drawLibrary(kind === 'song' ? 1 : -1); } }
  else if (d.group) groupSheet(d.group);
  else if (d.log) logSheet(d.log, d.block);
  else if (d.item) itemSheet(d.item);
  else if (d.swap) { const old = state.myPlans; if (edit(p => P.swapItem(state, p, d.swap))) change('Swapped', () => state.myPlans = old); else toast('Nothing else to swap in'); }
  else if (d.unlog) { const gone = state.sessions.find(s => s.id === d.unlog); state.sessions = state.sessions.filter(s => s !== gone); change('Session deleted', () => state.sessions = [...state.sessions, gone]); }
  else if (d.step) { const m = $('#minutes'); m.value = Math.min(600, Math.max(5, (+m.value || 0) + +d.step)); }
  else if (d.act) acts[d.act]();
});

document.addEventListener('submit', async e => {
  e.preventDefault();
  if (!sheetUp) return; // a second tap while the sheet slides away
  const f = e.target, v = new FormData(f), txt = n => String(v.get(n) || '').trim();
  if (f.dataset.form === 'log') {
    const s = { id: uid(), itemId: f.dataset.id, date: f.dataset.date, at: new Date().toISOString(), minutes: +v.get('minutes'), rating: +v.get('rating'), note: txt('note'), blockId: f.dataset.block };
    state.sessions.push(s); closeSheet();
    change('Session saved', () => state.sessions = state.sessions.filter(x => x.id !== s.id));
  } else if (f.dataset.form === 'item') {
    const names = v.getAll('ln'), found = v.getAll('lu').map((u, n) => ({ name: names[n].trim(), raw: u.trim() })).filter(l => l.raw);
    const bad = found.find(l => !linkUrl(l.raw));
    if (bad) { f.querySelector('.err').textContent = `"${bad.raw}" is not a web address. Paste the full link.`; return; }
    if (!txt('name') || !txt('group')) { f.querySelector('.err').textContent = 'Fill in both the name and the ' + (f.dataset.type === 'song' ? 'artist.' : 'group.'); return; }
    const data = { name: txt('name'), group: txt('group'), focus: txt('focus'), learning: v.has('learning'), links: found.map(l => ({ name: l.name, url: linkUrl(l.raw) })) };
    const old = item(f.dataset.id), was = state.items, plans = state.myPlans;
    if (old) state.items = was.map(i => i === old ? { ...i, ...data } : i);
    else state.items = [...was, { id: `${f.dataset.type}-${uid()}`, type: f.dataset.type, ...data }];
    if (data.learning && !old?.learning) planIn(state.items.find(i => old ? i.id === old.id : !was.includes(i)));
    closeSheet(); change(old ? 'Changes saved' : `${data.name} added`, () => { state.items = was; state.myPlans = plans; });
  } else if (f.dataset.form === 'connect') {
    const next = { repo: txt('repo'), token: txt('token') }, button = f.querySelector('.main');
    button.disabled = true; button.textContent = 'Connecting';
    try { await sync(next, real); conn = next; put(CONN, conn); closeSheet(); toast('Connected. Practice now saves to GitHub.'); runSync(); }
    catch (err) { f.querySelector('.err').textContent = err.message; button.disabled = false; button.textContent = 'Connect'; }
  } else {
    const was = state.settings, plans = state.myPlans;
    state.settings = { morningStart: txt('morningStart'), eveningStart: txt('eveningStart'), morningMin: +v.get('morningMin'), eveningMin: +v.get('eveningMin'), weekendMin: +v.get('weekendMin') };
    const now = state.settings, length = ['morningMin', 'eveningMin', 'weekendMin'];
    if (length.some(k => now[k] !== was[k])) { if (!begun()) replan(); }
    else if (now.morningStart !== was.morningStart || now.eveningStart !== was.eveningStart) edit(p => { for (const s of p.slots) if (s.id !== 'recap') s.start = now[s.id + 'Start'] ?? s.start; });
    closeSheet(); change('Practice times saved', () => { state.settings = was; state.myPlans = plans; });
  }
});

// "Learning now" on something you already have works at once, like a switch.
sheet.addEventListener('change', e => {
  const old = e.target.name === 'learning' && item(e.target.form.dataset.id);
  if (!old) return;
  const i = { ...old, learning: e.target.checked };
  state.items = state.items.map(x => x === old ? i : x);
  if (i.learning) planIn(i);
  save();
});

// Coming back to the app: use a new version if one is ready, save, and move on to a new day if it was left open overnight.
let renewed = false, worker;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (renewed && !sheetUp) return location.reload();
  worker?.update().catch(() => {}); runSync();
  newDay();
});
function newDay() { if (today() !== openDay && !sheetUp) { if (day === openDay) day = today(); openDay = today(); draw(); } }
setInterval(newDay, 60000);
// Left open next to another device, it picks up what was logged there.
setInterval(() => { if (!document.hidden) runSync(); }, 120000);

// Three weeks of invented sessions, made by following the plan and skipping some days.
function sampleState() {
  const st = blank(), t = today(); let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 21; n > 0; n--) {
    const d = P.addDays(t, -n);
    if (n % 6 === 2) continue;
    for (const b of P.planDay(st, d).slots.flatMap(s => s.blocks)) {
      const ease = [...b.itemId].reduce((a, c) => a + c.charCodeAt(0), 0) % 3;
      if (rnd() < .8) st.sessions.push({ id: 'x' + st.sessions.length, itemId: b.itemId, date: d, minutes: b.minutes, rating: Math.max(1, Math.min(4, Math.round(1.4 + ease + rnd()))), note: '', blockId: '' });
    }
  }
  return st;
}

draw(); measure(); rest(); runSync();
document.fonts?.ready.then(measure);
addEventListener('online', runSync);
document.addEventListener('touchstart', () => {}, { passive: true }); // lets iPhones show the pressed state
if (canSync && 'serviceWorker' in navigator) {
  const had = navigator.serviceWorker.controller;
  // A new version just arrived. Nothing is lost by starting again if the app was only just opened.
  let touched = false;
  for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, () => { touched = true; }, { once: true, capture: true });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) return;
    if (!touched) return location.reload();
    renewed = true; toast('A new version is ready', () => location.reload(), 'Reload');
  });
  navigator.serviceWorker.register('sw.js').then(r => { worker = r; return r.update(); }).catch(() => {});
}
