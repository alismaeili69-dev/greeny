import { seedItems, seedSettings, isPlayer, courseUrl } from './data.js';
import * as P from './planner.js';
import { artFor, picture, poster } from './art.js';
import { stamp, merge, sync } from './sync.js';

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => P.iso(new Date());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fmt = (d, o) => P.toDate(d).toLocaleDateString('en-GB', o);

// ---------- Saved state ----------
const KEY = 'greeny-v1';
const blank = () => ({ items: seedItems(), sessions: [], settings: seedSettings(), plans: {} });
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
// New lessons in data.js reach a saved library. Untouched old entries follow data.js, edited ones stay.
function load() {
  const st = { ...blank(), ...get(KEY) }, seeds = new Map(seedItems().map(i => [i.id, i])), gone = st.gone || {};
  const touched = i => i.u || i.learning || i.focus || i.links.length || !/^(skill|song)-/.test(i.id) || st.sessions.some(s => s.itemId === i.id) || /^(skill|song)-m[a-z0-9]{12}$/.test(i.id);
  const kept = st.items.filter(i => touched(i)), have = new Set(kept.map(i => i.id));
  st.items = [...[...seeds.values()].filter(i => !gone[i.id]).map(i => have.has(i.id) ? kept.find(k => k.id === i.id) : i), ...kept.filter(i => !seeds.has(i.id))];
  return st;
}
let state = load(), sample = false, storageOk = true, before = structuredClone(state);
let tab = 'today', day = today(), kind = 'skill', openDay = today();

// ---------- Saving to GitHub ----------
const CONN = 'greeny-connection', PLANS = 'greeny-plans';
const canSync = /(^localhost|\.github\.io)$/.test(location.hostname);
let conn = canSync ? get(CONN) : null, agent = get(PLANS), status = '', busy = false, again = false, timer;
async function runSync() {
  if (!conn || sample) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    const { merged, plans } = await sync(conn, () => state);
    if (sample) { busy = false; return; }
    // Merge again, so anything logged while the save was under way is kept and goes out next.
    const now = merge(state, merged);
    again ||= JSON.stringify(now.sessions) !== JSON.stringify(merged.sessions) && now.sessions.length !== merged.sessions.length;
    state = { ...state, ...now }; before = structuredClone(state); put(KEY, state);
    if (plans) { agent = plans; put(PLANS, plans); }
    status = `Saved to GitHub at ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  } catch (e) { status = e.message; }
  busy = false;
  if (!sheet.open) draw();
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

// Today's plan is kept once made, so logging a session doesn't reshuffle it.
function plan(date) {
  const usable = p => p?.slots?.length && p.slots.every(s => s.blocks?.length && s.blocks.every(b => b.id && item(b.itemId) && b.minutes > 0));
  if (usable(state.plans[date])) return state.plans[date];
  const theirs = !sample && agent?.days?.[date];
  const p = usable(theirs) ? { ...structuredClone(theirs), date, byClaude: true } : P.planDay(state, date);
  if (date === today()) { state.plans[date] = p; save(); }
  return p;
}
const replan = () => { delete state.plans[today()]; };

// ---------- Screens ----------
const linkUrl = u => { try { const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : ''; } catch { return ''; } };
const linkName = u => /(^|\.)(youtube\.com|youtu\.be)$/.test(new URL(u).hostname) ? 'YouTube video' : new URL(u).hostname.replace(/^www\./, '');
const anchors = list => list.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name || linkName(l.url))}</a>`).join('');
const ownLinks = i => anchors(i.links);
const links = i => anchors([...i.links, ...(courseUrl(i) ? [{ name: 'Course page', url: courseUrl(i) }] : [])]);
const cells = own => `<div class="cells" role="img" aria-label="Ratings, oldest first: ${own.map(s => P.RATINGS[s.rating]).join(', ')}">${own.map(s => `<i class="r${s.rating}"></i>`).join('')}</div>`;
const key = () => `<p class="key">${[1, 2, 3, 4].map(n => `<span><i class="r${n}"></i>${P.RATINGS[n]}</span>`).join('')}</p>`;

const art = i => artFor(i.name, i.group);
const thumb = i => `<span class="art">${picture(art(i))}</span>`;
function drawToday() {
  const p = plan(day), isToday = day === today(), start = P.monday(day), past = day < today();
  const week = Array.from({ length: 7 }, (_, n) => P.addDays(start, n));
  const scene = P.isWeekend(day) ? 'day' : isToday && new Date().getHours() >= 15 ? 'night' : 'dawn';
  $('#top').className = 'poster ' + scene;
  $('#top').innerHTML = `${poster(scene)}<div class="row"><p>${fmt(day, { day: 'numeric', month: 'long' })}</p><button class="pill" data-act="settings">Settings</button></div>
    <h1>${fmt(day, { weekday: 'long' })}</h1>
    <div class="days">${week.map(d => `<button data-day="${d}" aria-pressed="${d === day}" class="${state.sessions.some(s => s.date === d) ? 'did' : ''}" aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}">${fmt(d, { weekday: 'short' })}<b>${P.toDate(d).getDate()}</b><i></i></button>`).join('')}</div>`;
  const logged = state.sessions.filter(s => s.date === day), showPlan = !past || state.plans[day];
  const intro = p.byClaude && p.note && showPlan ? `<b>From Claude:</b> ${esc(p.note)}` : P.isWeekend(day) && showPlan ? p.recap ? 'Play through what you worked on this week, shakiest first. Do it whenever suits you.' : day > today() ? 'This becomes a recap of your week once you have logged some sessions. No fixed time.' : 'No weekday sessions logged this week, so there is nothing to recap. Here is a short practice instead, at any time.' : day > today() ? 'A look ahead. The plan can change with what you log before then.' : '';
  $('#view').innerHTML = `<div class="weeks"><button class="text" data-day="${P.addDays(day, -7)}">Week before</button>${isToday ? '' : `<button class="text" data-day="${today()}">Today</button>`}<button class="text" data-day="${P.addDays(day, 7)}">Week after</button></div>` + sampleNote() +
    (storageOk ? '' : '<div class="pad"><p class="note">This browser is not saving your changes. They will be lost when you close the page.</p></div>') + (intro ? `<div class="pad"><p class="note">${intro}</p></div>` : '') +
    (showPlan ? p.slots.map(s => `<section><div class="slot"><h2>${esc(s.title)}</h2><span>${s.start ? timeRange(s.start, s.minutes) : s.minutes + ' min'}</span></div>${s.blocks.map(b => block(b, isToday)).join('')}</section>`).join('') : '') +
    (isToday && !p.slots.length ? '<div class="pad"><p>No practice time is set for today. You can change this in Settings.</p></div>' : '') +
    `<div class="pad">${logged.length ? `<h2>Logged, ${logged.reduce((n, s) => n + s.minutes, 0)} min</h2><ul class="list">${logged.map(session).join('')}</ul>` : past ? '<p class="soft">Nothing logged on this day.</p>' : ''}</div>` +
    (day <= today() ? `<div class="pad wrap"><button class="quiet" data-act="pick">Log something else</button>${isToday && !p.slots.some(s => s.blocks.some(doneBy)) ? '<button class="quiet" data-act="replan">Make a new plan</button>' : ''}</div>` : '') +
    (conn && status ? `<p class="pad soft">${esc(status)}</p>` : '');
}
const timeRange = (t, min) => { const [h, m] = t.split(':').map(Number), e = h * 60 + m + min; return `${h}:${String(m).padStart(2, '0')}–${Math.floor(e / 60) % 24}:${String(e % 60).padStart(2, '0')}`; };
const doneBy = b => state.sessions.find(s => s.blockId === b.id);
function block(b, live) {
  const i = item(b.itemId), done = doneBy(b), a = i && art(i);
  if (!i) return '';
  return `<article class="strip ${done ? 'done' : ''}" style="--b:${a.bg};--i:${a.ink}"><div class="art">${picture(a)}${done ? `<div class="stamp"><b class="r${done.rating}">${P.RATINGS[done.rating]}</b></div>` : ''}<span class="min">${b.minutes} min</span></div>
    <div><p>${esc(i.group)}</p><button class="name" data-item="${esc(i.id)}"><h3 class="t">${esc(i.name)}</h3></button>${done ? '' : `<p class="why">${esc(b.focus || i.focus || b.why)}</p>`}
    <div class="wrap">${done ? '' : live ? `<button data-log="${esc(i.id)}" data-block="${esc(b.id)}">Log it</button><button class="ghost" data-swap="${esc(b.id)}">Swap</button>` : ''}${ownLinks(i)}</div></div></article>`;
}
const session = s => `<li><div class="row"><h3>${esc(item(s.itemId)?.name || 'Deleted item')}</h3><button class="danger" data-unlog="${s.id}">Delete</button></div><p class="key"><span><i class="r${s.rating}"></i>${P.RATINGS[s.rating]}</span><span>${s.minutes} min</span></p>${s.note ? `<p>${esc(s.note)}</p>` : ''}</li>`;

const label = i => { const s = P.itemStats(i, state.sessions, today()); return i.learning ? '<span class="learn">Learning now</span>' : `<span>${{ new: 'Not started', behind: 'Falling behind', weak: 'Needs work', strong: 'Going well', steady: plural(s.count, 'session') }[s.status]}</span>`; };
const rowOf = i => `<button class="item" data-item="${esc(i.id)}"><span>${esc(i.name)}</span>${label(i)}</button>`;
const shelf = groups => `<div class="shelf">${groups.map(g => { const all = state.items.filter(i => i.type === kind && i.group === g), n = all.filter(i => state.sessions.some(s => s.itemId === i.id)).length; return `<button class="sleeve" data-group="${esc(g)}">${thumb({ name: '', group: g })}<b>${esc(g)}</b><span>${n} of ${all.length} started</span></button>`; }).join('')}</div>`;
function drawLibrary() {
  $('#top').className = 'plain lib';
  $('#top').innerHTML = `<div class="row"><h1>Library</h1><button class="pill" data-act="add">Add ${kind}</button></div>`;
  const groups = [...new Set(state.items.filter(i => i.type === kind).map(i => i.group))], part = (t, g) => g.length ? `<section class="pad"><h2>${t}</h2>${shelf(g)}</section>` : '';
  $('#view').innerHTML = sampleNote() + `<div class="pad"><div class="seg">${['skill', 'song'].map(k => `<button data-kind="${k}" aria-pressed="${k === kind}">${k === 'skill' ? 'Skills' : 'Songs'}</button>`).join('')}</div></div>` +
    (!groups.length ? `<p class="pad">No ${kind}s yet. Add your first one.</p>` : kind === 'song' ? part('Songs by artist', groups) : part('Courses', groups.filter(g => !isPlayer(g))) + part('Player studies', groups.filter(isPlayer)));
}
const groupSheet = g => openSheet(`<div class="cover">${picture(artFor(g))}<button class="pill" data-act="close">Close</button></div><h2 style="margin:18px 0 12px;font-size:34px">${esc(g)}</h2>${state.items.filter(i => i.type === kind && i.group === g).map(rowOf).join('')}`);

// The week as a record: one petal a day, longer for more minutes.
function disc(week, start) {
  const mins = Array.from({ length: 7 }, (_, n) => { const d = P.addDays(start, n), of = k => week.filter(s => s.date === d && item(s.itemId)?.type === k).reduce((t, s) => t + s.minutes, 0); return [d, of('skill'), of('song')]; });
  const top = Math.max(90, ...mins.map(([, a, b]) => a + b)), xy = (r, a) => `${(160 + r * Math.sin(a)).toFixed(1)} ${(160 - r * Math.cos(a)).toFixed(1)}`;
  const petal = (r0, r1, n, f) => { const a = (n - .44) * 2 * Math.PI / 7, b = (n + .44) * 2 * Math.PI / 7; return r1 > r0 ? `<path d="M${xy(r0, a)}L${xy(r1, a)}A${r1} ${r1} 0 0 1 ${xy(r1, b)}L${xy(r0, b)}A${r0} ${r0} 0 0 0 ${xy(r0, a)}Z" fill="${f}"/>` : ''; };
  const total = mins.reduce((t, [, a, b]) => t + a + b, 0), len = m => m / top * 84;
  return `<div class="disc"><svg viewBox="0 0 320 320" role="img" aria-label="${mins.map(([d, a, b]) => `${fmt(d, { weekday: 'long' })} ${a + b} minutes`).join(', ')}"><circle cx="160" cy="160" r="134" fill="#160b15"/>${[60, 72, 84, 96, 108, 120].map(r => `<circle cx="160" cy="160" r="${r}" fill="none" stroke="#3b2436"/>`).join('')}
    ${mins.map(([, a, b], n) => petal(48, 48 + len(a), n, '#2fb0a5') + petal(48 + len(a), 48 + len(a + b), n, '#f2673a')).join('')}<circle cx="160" cy="160" r="45" fill="#ffb93b"/><text x="160" y="164" style="font-size:30px;fill:#2a130b">${total}</text><text x="160" y="181" style="font-size:13px;fill:#2a130b">minutes</text>
    ${mins.map(([d], n) => { const [x, y] = xy(147, n * 2 * Math.PI / 7).split(' '); return `<text x="${x}" y="${+y + 5}">${fmt(d, { weekday: 'short' })}</text>`; }).join('')}</svg></div>`;
}
function drawProgress() {
  const t = today(), all = state.items.map(i => ({ i, s: P.itemStats(i, state.sessions, t) })), week = state.sessions.filter(s => s.date >= P.monday(t) && s.date <= t);
  const min = k => week.filter(s => item(s.itemId)?.type === k).reduce((n, s) => n + s.minutes, 0);
  $('#top').className = 'plain';
  $('#top').innerHTML = `<h1>Progress</h1>`;
  const part = (title, rows, text) => `<section class="pad"><h2>${title}</h2>${rows.length ? `<ul class="list">${rows.map(({ i, s }) => `<li class="track">${thumb(i)}<div><button class="name" data-item="${esc(i.id)}"><h3>${esc(i.name)}</h3></button><p class="soft">${esc(i.group)}. ${text(s)}</p>${cells(s.own.slice(-20))}</div></li>`).join('')}</ul>` : '<p class="soft">Nothing here right now.</p>'}</section>`;
  const played = s => s.since ? `Last played ${plural(s.since, 'day')} ago` : 'Played today';
  const is = (...x) => all.filter(o => x.includes(o.s.status));
  $('#view').innerHTML = sampleNote() + (!sample && agent?.summary && state.sessions.length ? `<div class="pad"><p class="note"><b>From Claude:</b> ${esc(agent.summary)}</p></div>` : '') + `<section class="pad"><h2>This week</h2>${disc(week, P.monday(t))}<p class="key" style="justify-content:center"><span><i style="background:#2fb0a5"></i>Skills ${min('skill')} min</span><span><i style="background:#f2673a"></i>Songs ${min('song')} min</span></p></section>` + (state.sessions.length ? part('Falling behind', is('behind', 'weak').sort((x, y) => y.s.since / y.s.gap - x.s.since / x.s.gap), s => s.status === 'weak' ? 'Recent ratings are low' : `${plural(s.since, 'day')} since you played it, due every ${s.gap}`) +
    part('Going well', is('strong'), played) + part('In progress', is('steady'), played) + `<div class="pad">${key()}<p class="soft" style="margin-top:14px">${plural(is('new').length, 'item')} in your library not started yet.</p></div>`
    : `<div class="pad"><div class="note"><h2>Nothing logged yet</h2><p style="margin-bottom:10px">Rate each session after you play. This page then shows what is falling behind and what is going well.</p>${key()}<button class="main" data-act="sample">See it with sample practice</button></div></div>`);
}
const sampleNote = () => sample ? '<div class="pad"><div class="note"><p>You are looking at three weeks of made-up practice. Nothing you do here is kept.</p><button class="main" data-act="unsample">Back to my own log</button></div></div>' : '';

function draw() {
  ({ today: drawToday, library: drawLibrary, progress: drawProgress })[tab]();
  document.querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}

// ---------- Sheets ----------
const sheet = $('#sheet');
function openSheet(html) { sheet.innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const head = t => `<div class="row"><h2>${esc(t)}</h2><button type="button" class="text" data-act="close">Close</button></div>`;

function logSheet(id, blockId = '') {
  const i = item(id), b = blockId && plan(today()).slots.flatMap(s => s.blocks).find(x => x.id === blockId);
  openSheet(`<form data-form="log" data-id="${esc(id)}" data-block="${esc(blockId)}">${head(i.name)}
    <fieldset><legend>How did it go?</legend><div class="rate">${[1, 2, 3, 4].map(n => `<label><input type="radio" name="rating" value="${n}" required><span class="r${n}">${P.RATINGS[n]}</span></label>`).join('')}</div></fieldset>
    <label for="minutes">Minutes</label><div class="step" style="margin-top:-10px"><button type="button" class="quiet" data-step="-5" aria-label="5 minutes less">−5</button><input id="minutes" name="minutes" type="number" inputmode="numeric" min="1" max="600" required value="${b?.minutes || 15}"><button type="button" class="quiet" data-step="5" aria-label="5 minutes more">+5</button></div>
    <label>Note (optional)<textarea id="note" name="note" rows="2" placeholder="Tempo, tricky bar, what to fix next"></textarea></label>
    <button class="main">Save session</button></form>`);
}

function itemSheet(id) {
  const i = item(id), s = P.itemStats(i, state.sessions, today()), notes = s.own.filter(x => x.note).slice(-3).reverse();
  openSheet(`<div class="stack"><div class="cover">${picture(art(i))}<button class="pill" data-act="close">Close</button></div><h2 style="font-size:32px">${esc(i.name)}</h2><p class="soft" style="margin-top:-12px">${esc(i.group)}. ${s.count ? `${plural(s.count, 'session')}, ${s.minutes} min` : 'Not started yet'}</p>
    ${s.count ? cells(s.own) : ''}<div class="wrap"><button class="main" data-log="${esc(id)}">Log practice</button>${links(i)}</div>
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
function settingsSheet() {
  const c = state.settings, num = (n, t) => `<label>${t}<input id="${n}" name="${n}" type="number" inputmode="numeric" min="0" max="240" required value="${c[n]}"></label>`, time = (n, t) => `<label>${t}<input id="${n}" name="${n}" type="time" value="${esc(c[n])}"></label>`;
  openSheet(`<form data-form="settings">${head('Practice times')}<div class="two">${time('morningStart', 'Weekday morning')}${num('morningMin', 'Minutes')}${time('eveningStart', 'Weekday evening')}${num('eveningMin', 'Minutes')}</div>${num('weekendMin', 'Weekend recap, minutes a day')}<p class="soft">Leave a time empty if it varies. Set minutes to 0 to skip a session.</p><button class="main">Save times</button></form>${connectForm()}`);
}

function connectForm() {
  const intro = '<h2 style="margin:30px 0 8px">Save to GitHub</h2>';
  if (!canSync) return intro + '<p class="soft">This preview keeps practice in this browser only. Saving to your private repo works once the app is hosted on GitHub.</p>';
  if (conn) return `${intro}<div class="stack"><p>Saving to ${esc(conn.repo)}. ${esc(status)}</p><div class="wrap"><button class="quiet" data-act="syncnow">Save now</button><button class="danger" data-act="disconnect">Remove the token from this phone</button></div></div>`;
  const owner = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';
  return `${intro}<form data-form="connect"><p class="soft">Create a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a>. Under repository access pick only the progress repo, and give it Contents: read and write. The token stays on this phone.</p>
    <label>Progress repo<input id="repo" name="repo" required pattern="[\\w.\\-]+/[\\w.\\-]+" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="name/greeny-progress" value="${esc(owner && owner + '/greeny-progress')}"></label><label>Token<input id="token" name="token" type="password" required autocomplete="off"></label><p class="err" role="alert"></p><button class="main">Connect</button></form>`;
}

// ---------- Actions ----------
let toastTimer;
function toast(text, undo) {
  $('#toast').innerHTML = `<span>${esc(text)}</span>${undo ? '<button>Undo</button>' : ''}`;
  if (undo) $('#toast button').onclick = () => { undo(); save(); draw(); $('#toast').className = ''; };
  $('#toast').className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').className = '', 6000);
}
const change = (text, undo) => { save(); draw(); toast(text, undo); };

const acts = {
  close: () => sheet.close(), add: addSheet, pick: pickSheet, settings: settingsSheet,
  replan() { const old = state.plans[today()]; replan(); change('New plan made', () => state.plans[today()] = old); },
  remove() {
    const id = sheet.querySelector('form').dataset.id, items = state.items, plans = structuredClone(state.plans);
    state.items = items.filter(i => i.id !== id);
    if (plan(today()).slots.some(s => s.blocks.some(b => b.itemId === id))) replan();
    sheet.close(); change('Deleted from your library', () => { state.items = items; state.plans = plans; });
  },
  syncnow() { sheet.close(); toast('Saving'); runSync(); },
  disconnect() { conn = null; status = ''; try { localStorage.removeItem(CONN); } catch {} sheet.close(); draw(); toast('Token removed from this phone'); },
  sample() { sample = true; state = sampleState(); day = today(); draw(); scrollTo(0, 0); },
  unsample() { sample = false; state = load(); before = structuredClone(state); draw(); scrollTo(0, 0); },
};

document.addEventListener('click', e => {
  if (e.target === sheet) return sheet.close();
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.tab) { tab = d.tab; if (tab === 'today') day = today(); draw(); scrollTo(0, 0); }
  else if (d.day) { day = d.day; draw(); }
  else if (d.kind) { kind = d.kind; draw(); }
  else if (d.group) groupSheet(d.group);
  else if (d.log) logSheet(d.log, d.block);
  else if (d.item) itemSheet(d.item);
  else if (d.swap) { const p = plan(today()), old = structuredClone(p); if (P.swapItem(state, p, d.swap)) change('Swapped', () => state.plans[today()] = old); else toast('Nothing else to swap in'); }
  else if (d.unlog) { const old = state.sessions; state.sessions = old.filter(s => s.id !== d.unlog); change('Session deleted', () => state.sessions = old); }
  else if (d.step) { const m = $('#minutes'); m.value = Math.min(600, Math.max(5, (+m.value || 0) + +d.step)); }
  else if (d.act) acts[d.act]();
});

document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, v = new FormData(f), txt = n => String(v.get(n) || '').trim();
  if (f.dataset.form === 'log') {
    // A session logged while looking at an earlier day belongs to that day.
    const s = { id: uid(), itemId: f.dataset.id, date: !f.dataset.block && tab === 'today' && day < today() ? day : today(), at: new Date().toISOString(), minutes: +v.get('minutes'), rating: +v.get('rating'), note: txt('note'), blockId: f.dataset.block };
    state.sessions.push(s); sheet.close();
    change('Session saved', () => state.sessions = state.sessions.filter(x => x.id !== s.id));
  } else if (f.dataset.form === 'item') {
    const names = v.getAll('ln'), found = v.getAll('lu').map((u, n) => ({ name: names[n].trim(), raw: u.trim() })).filter(l => l.raw);
    const bad = found.find(l => !linkUrl(l.raw));
    if (bad) { f.querySelector('.err').textContent = `"${bad.raw}" is not a web address. Paste the full link.`; return; }
    if (!txt('name') || !txt('group')) { f.querySelector('.err').textContent = 'Fill in both the name and the ' + (f.dataset.type === 'song' ? 'artist.' : 'group.'); return; }
    const data = { name: txt('name'), group: txt('group'), focus: txt('focus'), learning: v.has('learning'), links: found.map(l => ({ name: l.name, url: linkUrl(l.raw) })) };
    const old = item(f.dataset.id), was = state.items, plans = structuredClone(state.plans);
    if (old) state.items = was.map(i => i === old ? { ...i, ...data } : i);
    else state.items = [...was, { id: `${f.dataset.type}-${uid()}`, type: f.dataset.type, ...data }];
    // Something newly marked as learning should reach today's plan, unless practice has begun.
    if (data.learning && !old?.learning && !plan(today()).slots.some(s => s.blocks.some(doneBy))) replan();
    sheet.close(); change(old ? 'Changes saved' : `${data.name} added`, () => { state.items = was; state.plans = plans; });
  } else if (f.dataset.form === 'connect') {
    const next = { repo: txt('repo'), token: txt('token') }, button = f.querySelector('.main');
    button.disabled = true; button.textContent = 'Connecting';
    try { await sync(next, () => state); conn = next; put(CONN, conn); sheet.close(); toast('Connected. Practice now saves to GitHub.'); runSync(); }
    catch (err) { f.querySelector('.err').textContent = err.message; button.disabled = false; button.textContent = 'Connect'; }
  } else {
    const was = state.settings, plans = structuredClone(state.plans);
    state.settings = { morningStart: txt('morningStart'), eveningStart: txt('eveningStart'), morningMin: +v.get('morningMin'), eveningMin: +v.get('eveningMin'), weekendMin: Math.max(10, +v.get('weekendMin')) };
    if (!plan(today()).slots.some(s => s.blocks.some(doneBy))) replan();
    sheet.close(); change('Practice times saved', () => { state.settings = was; state.plans = plans; });
  }
});

// Left open overnight: move on to the new day.
document.addEventListener('visibilitychange', () => { if (document.hidden) return; runSync(); if (today() !== openDay) { if (day === openDay) day = today(); openDay = today(); if (!sheet.open) draw(); } });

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

draw();
runSync();
addEventListener('online', runSync);
if (canSync && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
