// Runs Skynet's whole test suite (`npm test`): each line of test/suite.txt, in order, as `node <line>`, stopping at the first test
// that fails with its exit code, exactly as the old one-line `node a && node b && ...` list in package.json did. The list moved to its
// own file, one test per line, so pull requests that each add a test stop clashing on that one line (OakBarn Brewery, 2027-01-01).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const suiteLines = (text = fs.readFileSync(path.join(root, 'test', 'suite.txt'), 'utf8')) =>
  text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const line of suiteLines()) {
    const r = spawnSync(process.execPath, line.split(/\s+/), { cwd: root, stdio: 'inherit' });
    if (r.status !== 0) { console.error(`\nFailed: node ${line}`); process.exit(r.status ?? 1); }
  }
}
