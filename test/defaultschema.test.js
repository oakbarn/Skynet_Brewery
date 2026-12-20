// The default Schema (config/brewery.json + processes/) is the 3 Vessel 1 Pump sample (Rule 16.8): node --no-warnings test/defaultschema.test.js
// OakBarn Brewery, 2026-12-16: a clean install, Start Brew Day -> "BrewDay_Flow: Unknown name BM_34_DO@Valve_E_To~HLT_BH". The sample had
// been brought up to date, the Processes too, but config/brewery.json (what a first install starts with) was an older copy of the sample.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAMPLE = path.join(ROOT, 'samples', 'configs', 'three-vessel-one-pump');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const def = read(path.join(ROOT, 'config', 'brewery.json')), sample = read(path.join(SAMPLE, 'config.json'));

// the same Devices and Widgets, by name
const names = c => (c.elements ?? []).map(e => e.name).filter(n => n !== 'SoundPlayer').sort();
assert.deepEqual(names(def), names(sample), 'config/brewery.json has the Devices and Widgets of the 3 Vessel sample');
assert.deepEqual(def.manifoldSets, sample.manifoldSets, 'the same Manifold Sets');
assert.deepEqual(def.transfers, sample.transfers, 'the same Transfer Profile');

// the same Processes, and every one checks clean against the Schema it ships with
const txt = dir => fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort();
for (const f of txt(path.join(SAMPLE, 'processes')))
  assert.equal(fs.readFileSync(path.join(ROOT, 'processes', f), 'utf8'), fs.readFileSync(path.join(SAMPLE, 'processes', f), 'utf8'), `processes/${f} is the sample's`);
function checkAll(cfgFile, dir, label) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'defs'));
  fs.mkdirSync(path.join(d, 'config')); fs.copyFileSync(cfgFile, path.join(d, 'config', 'brewery.json'));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  const engine = new Engine(store, dir, { logNow() { }, scriptStarted() { } });
  for (const f of txt(dir)) assert.deepEqual(engine.check(fs.readFileSync(path.join(dir, f), 'utf8')).errors, [], `${label}: ${f} checks clean`);
}
checkAll(path.join(ROOT, 'config', 'brewery.json'), path.join(ROOT, 'processes'), 'default Schema');
checkAll(path.join(SAMPLE, 'config.json'), path.join(SAMPLE, 'processes'), '3 Vessel sample');
console.log('default schema tests passed');
await import('./steppanel.test.js');      // the Brew Day step panel the sample ships (Rule 16.19)
process.exit(0);
