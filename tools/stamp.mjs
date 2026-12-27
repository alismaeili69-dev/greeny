// Writes a version made from the files themselves into index.html and sw.js. Run before every release.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const at = f => new URL('../' + f, import.meta.url), text = f => readFileSync(at(f), 'utf8');
const plain = { 'index.html': text('index.html').replace(/\?v=\w+/g, '?v=0'), 'sw.js': text('sw.js').replace(/const V = '\w+'/, "const V = '0'") };
const hash = createHash('sha256');
for (const f of ['style.css', 'app.js', 'planner.js', 'data.js', 'art.js', 'sync.js']) hash.update(text(f));
export const version = hash.update(plain['index.html']).update(plain['sw.js']).digest('hex').slice(0, 10);
export const stamped = { 'index.html': plain['index.html'].replaceAll('?v=0', '?v=' + version), 'sw.js': plain['sw.js'].replace("const V = '0'", `const V = '${version}'`) };
if (process.argv[1]?.endsWith('stamp.mjs')) { for (const f in stamped) writeFileSync(at(f), stamped[f]); console.log('Version', version); }
