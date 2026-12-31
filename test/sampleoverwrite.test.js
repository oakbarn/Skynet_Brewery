// Loading a sample asks first when it would write over Processes that are not the same as its own (OakBarn Brewery, 2026-12-31: his
// own Schema, made from a sample with the Wiring Table, got the sample's Device names back in its Brew Day Processes)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sampleOverwrites } from '../lib/samples.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skyover-'));
const sdir = path.join(dir, 'demo', 'processes'); fs.mkdirSync(sdir, { recursive: true });
fs.writeFileSync(path.join(dir, 'demo', 'sample.json'), JSON.stringify({ name: 'Demo' }));
fs.writeFileSync(path.join(sdir, 'BrewDay_Flow.txt'), 'on BM_22_DO@Pump_Pump_BH');
fs.writeFileSync(path.join(sdir, 'Same.txt'), 'wait 1');
fs.writeFileSync(path.join(sdir, 'New.txt'), 'wait 2');
const have = { BrewDay_Flow: 'on OM_22_DO@Pump_Pump_BH', Same: 'wait 1' };
const engine = { exists: n => n in have, read: n => have[n] };
assert.deepEqual(sampleOverwrites(dir, 'demo', engine), ['BrewDay_Flow'], 'only a Process of yours that is not the same as the sample\'s is named');
have.BrewDay_Flow = 'on BM_22_DO@Pump_Pump_BH';
assert.deepEqual(sampleOverwrites(dir, 'demo', engine), [], 'nothing to ask when they are all the same');
assert.deepEqual(sampleOverwrites(dir, 'nope', engine), [], 'no such sample: nothing');
fs.rmSync(dir, { recursive: true, force: true });
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.equal((app.match(/await sampleOverwriteOk\(/g) || []).length, 2, 'both ways of loading a sample ask first');
console.log('sampleoverwrite tests passed');
