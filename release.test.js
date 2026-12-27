import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stamped } from './tools/stamp.mjs';
test('index.html and sw.js carry the version of the current files', () => {
  for (const f in stamped) assert.equal(readFileSync(new URL(f, import.meta.url), 'utf8'), stamped[f], `run: node tools/stamp.mjs`);
});
