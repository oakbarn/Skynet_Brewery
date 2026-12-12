// Save as User sample (Rule 9.27, Help 83): a Schema and its Processes kept as a sample of your own, add-only
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { listSamples, saveUserSample } from '../lib/samples.js';
import { SCHEMA_KEYS } from '../lib/schemas.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'usmp-'));
const ship = new URL('../samples/configs', import.meta.url).pathname, mine = path.join(tmp, 'user_samples');
const dirs = [ship, mine];
const config = { title: 'Home', workspaces: [{ name: 'Main' }], elements: [{ name: 'x' }], graphics: [], devices: [], sample: 'three-vessel-one-pump', buildDraft: { a: 1 }, effLog: [1], port: 8080, users: ['secret'] };
const before = fs.readdirSync(ship);
const a = saveUserSample(dirs, mine, { name: 'OakBarn', description: 'my wiring', config, keys: SCHEMA_KEYS, processes: [{ name: 'BrewDay_Flow', text: 'wait 1' }, { name: '../evil', text: 'x' }] });
assert.equal(a.name, 'OakBarn');
const cfg = JSON.parse(fs.readFileSync(path.join(mine, a.id, 'config.json'), 'utf8'));
assert.deepEqual(cfg.elements, [{ name: 'x' }], 'the Schema is copied');
for (const k of ['sample', 'buildDraft', 'effLog', 'port', 'users']) assert.equal(cfg[k], undefined, `${k} is not in a User sample`);
assert.ok(fs.existsSync(path.join(mine, a.id, 'processes', 'BrewDay_Flow.txt')), 'its Processes are copied');
assert.ok(!fs.existsSync(path.join(mine, 'evil.txt')) && !fs.existsSync(path.join(mine, a.id, 'evil.txt')), 'a bad Process name is skipped');
const meta = listSamples(dirs).find(s => s.id === a.id);
assert.ok(meta?.user && meta.description === 'my wiring', 'listed as a User sample');
// add-only: the same name again gets #2 and its own folder; a Skynet sample's name gets #2 too
const b = saveUserSample(dirs, mine, { name: 'oakbarn', config, keys: SCHEMA_KEYS });
assert.equal(b.name, 'oakbarn #2'); assert.notEqual(b.id, a.id);
const shipName = listSamples([ship])[0].name, c = saveUserSample(dirs, mine, { name: shipName, config, keys: SCHEMA_KEYS });
assert.equal(c.name, `${shipName} #2`, 'a Skynet sample is never written over');
assert.deepEqual(fs.readdirSync(ship), before, 'nothing written in samples/configs');
assert.throws(() => saveUserSample(dirs, mine, { name: '  ', config, keys: SCHEMA_KEYS }), /name/);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('User sample tests passed');
