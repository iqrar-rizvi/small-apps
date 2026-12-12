// Fails if any published file names the employer, its products or its clients.
// Same pattern as portfolio-tools/ship.ps1.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const bad = /jonas|providex|\bpvx\b|drawing ?control|\bjdc\b|\bjdoc\b|jonasconstruction/i;
const skip = new Set(['node_modules', '.git', 'test-results', 'playwright-report']);
let hits = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) { walk(f); continue; }
    if (e.name === 'package-lock.json' || e.name === 'scan-names.mjs' || /\.(woff2|png)$/.test(e.name)) continue;
    const m = fs.readFileSync(f, 'utf8').match(bad);
    if (m) { console.error('FAIL', path.relative(root, f), 'contains', m[0]); hits++; }
  }
})(root);
if (hits) process.exit(1);
console.log('names scan: clean');
