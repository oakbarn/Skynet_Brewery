// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Every Panel file the Importer's page imports is served by importer.js: one missing file stops the whole page (OakBarn Brewery,
// 2026-12-14: "Importer Next does nothing" — processwidget.js was not served).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const seen = new Set(), todo = ['public/importer/importer.js'];
while (todo.length) {
  const f = todo.pop(); if (seen.has(f)) continue; seen.add(f);
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/(?:^|\n)\s*import[^'"]*['"](\.[^'"]+)['"]/g)) todo.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
}
const src = fs.readFileSync('importer.js', 'utf8');
const list = src.match(/if \(\[('\/style\.css'[^\]]*)\]\.includes\(p\)\)/);
assert.ok(list, 'importer.js has its list of Panel files');
const served = new Set([...list[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
for (const f of seen) {
  if (f.startsWith('public/importer/')) continue;      // served by the /importer/ folder rule
  const url = '/' + f.slice('public/'.length);
  assert.ok(served.has(url), `importer.js does not serve ${url}, which the Importer's page imports`);
}
console.log(`importerfiles: ${seen.size} files, all served`);
