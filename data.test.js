import test from 'node:test';
import assert from 'node:assert/strict';
import { seedItems, videosFor, videoGroups } from './data.js';
test('every video belongs to a skill or song in the library', () => {
  const items = seedItems(), linked = items.flatMap(videosFor);
  assert.equal(linked.length, Object.values(videoGroups).flatMap(g => Object.values(g).flat()).length);
  for (const v of linked) { assert.match(v.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/); assert.ok(v.name); }
  for (const i of items) assert.equal(new Set(videosFor(i).map(v => v.url)).size, videosFor(i).length);
});
