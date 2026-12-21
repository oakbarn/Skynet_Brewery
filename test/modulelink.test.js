// Every browser module in public/ must link: each name it imports must be exported by the file it names. A browser stops the WHOLE
// module (and every module that imports it) on one missing name, so the Panel opens with its menus drawn but nothing answers a click
// (2026-12-21: after the PR 935 Full install, app.js still imported GAS_BURNER_PICS, which PR 929 had taken out of setupinterview.js).
// The modules are only parsed and linked here, never run (no browser needed). Node needs --experimental-vm-modules for that, so this
// file starts itself again with it.
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(import.meta.url), ROOT = path.resolve(path.dirname(HERE), '..'), PUB = path.join(ROOT, 'public');
if (!process.argv.includes('--linking')) {
  const r = spawnSync(process.execPath, ['--no-warnings', '--experimental-vm-modules', HERE, '--linking'], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
const vm = await import('node:vm');
const cache = new Map(), context = vm.createContext({});
function modOf(file) {
  if (cache.has(file)) return cache.get(file);
  const m = new vm.SourceTextModule(fs.readFileSync(file, 'utf8'), { identifier: path.relative(ROOT, file), context });
  cache.set(file, m); return m;
}
// a bare name (a package): a stand-in with that package's own export names, never run
const stub = async spec => { const names = Object.keys(await import(spec)); return new vm.SyntheticModule(names, function () { }, { identifier: spec, context }); };
async function linker(spec, ref) {
  const from = path.resolve(ROOT, ref.identifier), abs = spec.startsWith('/') ? path.join(PUB, spec) : spec.startsWith('.') ? path.resolve(path.dirname(from), spec) : null;
  if (abs && fs.existsSync(abs)) return modOf(abs);
  if (abs) throw new Error(`${ref.identifier} imports ${spec}, which does not exist`);
  return stub(spec);
}
const entries = [];
for (const html of fs.readdirSync(PUB).filter(f => f.endsWith('.html')).map(f => path.join(PUB, f)).concat(path.join(PUB, 'importer', 'index.html')))
  if (fs.existsSync(html)) for (const m of fs.readFileSync(html, 'utf8').matchAll(/<script[^>]*type="module"[^>]*src="([^"]+\.js)"/g))
    entries.push(m[1].startsWith('/') ? path.join(PUB, m[1]) : path.resolve(path.dirname(html), m[1]));
for (const f of fs.readdirSync(PUB)) if (f.endsWith('.js')) entries.push(path.join(PUB, f));
const bad = [];
for (const f of [...new Set(entries)].filter(f => fs.existsSync(f))) {
  try { const m = modOf(f); if (m.status === 'unlinked') await m.link(linker); }
  catch (e) { bad.push(`${path.relative(ROOT, f)}: ${e.message}`); }
}
assert.deepStrictEqual(bad, [], 'browser modules that would not load');
console.log(`modulelink: ${cache.size} browser modules link`);
