// The Importer's server (importer.js) serves only a fixed list of shared Panel files. Every file the Importer page imports, and every file
// those import, must be on that list, or the browser stops the whole page (2026-12-20: semi.js began importing flameout.js, which the
// Importer did not serve, so Next on the Welcome page did nothing).
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB = path.join(ROOT, 'public');
const server = fs.readFileSync(path.join(ROOT, 'importer.js'), 'utf8');
const list = new Set([...server.matchAll(/'(\/[\w.-]+\.(?:js|css|svg|ico))'/g)].map(m => m[1]));
const seen = new Set(), missing = [];
function walk(file) {
  if (seen.has(file)) return; seen.add(file);
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(/(?:^|\n)\s*import\s[^'"]*?['"](\.{1,2}\/[^'"]+|\/[^'"]+)['"]|import\(\s*['"](\.{1,2}\/[^'"]+|\/[^'"]+)['"]\s*\)/g)) {
    const spec = m[1] ?? m[2];
    const abs = spec.startsWith('/') ? path.join(PUB, spec) : path.resolve(path.dirname(file), spec);
    const url = '/' + path.relative(PUB, abs).split(path.sep).join('/');
    if (!url.startsWith('/importer/') && !list.has(url)) missing.push(`${url} (imported by ${path.relative(ROOT, file)})`);
    if (fs.existsSync(abs)) walk(abs);
  }
}
for (const f of fs.readdirSync(path.join(PUB, 'importer'))) if (f.endsWith('.js')) walk(path.join(PUB, 'importer', f));
for (const m of fs.readFileSync(path.join(PUB, 'importer', 'index.html'), 'utf8').matchAll(/<script[^>]+src="(\/[\w.-]+\.js)"/g))
  if (!list.has(m[1])) missing.push(`${m[1]} (index.html)`); else walk(path.join(PUB, m[1].slice(1)));
assert.deepStrictEqual(missing, [], 'files the Importer page needs but importer.js does not serve');
console.log(`importerserve: ${seen.size} files checked, all served`);
