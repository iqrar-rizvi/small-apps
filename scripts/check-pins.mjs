// Fails if any dependency uses a range instead of an exact version.
import fs from 'node:fs';
const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
let bad = 0;
for (const k of ['dependencies', 'devDependencies'])
  for (const [n, v] of Object.entries(pkg[k] || {}))
    if (!/^\d+\.\d+\.\d+$/.test(v)) { console.error('FAIL', n, v, 'is not an exact version'); bad++; }
if (bad) process.exit(1);
console.log('pins: all exact');
