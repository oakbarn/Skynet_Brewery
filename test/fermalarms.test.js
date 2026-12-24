// The fermentor Alarms of a Brew Day (Rule 16.23), OakBarn Brewery 2026-12-23: "If a Fermentor is Dirty, the Dirty Alarms needs to be at
// the start of the Heating Strike (or water for the Extract)"; "Sanitization can be done while the WORT is Boiling"; "WE need the User to
// set the Status"
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skfa-'));
const fvx = (name, label, extra = {}) => ({ kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name, label, workspace: 'Fermenting', ...extra });
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [{ name: 'BD', type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Brew Day', processAlarms: true, workspace: 'Brew House' }],
  workspaces: [{ name: 'Brew House' }, { name: 'Fermenting' }],
  graphics: [fvx('FV1', 'Fermentor 1', { fermStatus: 'dirty' }), fvx('FV2', 'Fermentor 2', { fermStatus: 'clean' }), fvx('FV3', 'Fermentor 3', { fermStatus: 'dirty' })],
  fermPlan: { names: ['FV1', 'FV2'], at: Date.now(), recipe: 'Pale' } }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
const until = async (f, ms = 4000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const g = n => store.config.graphics.find(x => x.name === n);
const text = () => String(store.getProp('BD', 'string') ?? ''), on = () => store.getProp('BD', 'active') === true;
const tap = () => store.setProp('BD', 'active', false, 'user');

assert.deepEqual(eng.plannedFermentors().map(x => x.name), ['FV1', 'FV2'], 'only the ones planned for this brew');

// Heat Strike: the planned Dirty one only (not FV3, which is not in this brew), once, and the Brew Day goes on (never held)
eng.write('t_hs', '//t\nrecipe_steps "Heat Strike", "start"\nrecipe_steps "Heat Strike", "end"\nprint "heating"\n');
const lines = []; eng.on('print', p => lines.push(String(p.text)));
eng.start('t_hs', 'user');
assert.ok(await until(() => lines.some(t => /heating/.test(t))), 'not held');
assert.ok(await until(() => on() && /^Fermentor 1 is Dirty: clean it now, while the water heats/.test(text())), text());
assert.ok(!/Fermentor 3/.test(text()));
tap();
assert.ok(await until(() => g('FV1').fermStatus === 'clean'), 'the tap = the brewer sets it Clean');
assert.ok(await until(() => !on()));

// the Sanitize reminder: each planned one not Sanitized or Ready gets its alarm; the tap sets Sanitized
g('FV1').fermStatus = 'dirty';      // still Dirty by the boil: clean it first
eng.fermSanitizeAlarms('Process t_hs');
assert.ok(await until(() => on() && /^Sanitize: Fermentor 1 is still Dirty\. Clean it first/.test(text())), text());
tap();
assert.ok(await until(() => g('FV1').fermStatus === 'sanitized'));
assert.ok(await until(() => on() && /^Sanitize Fermentor 2 now, while the wort boils/.test(text())), 'the next one comes On: ' + text());
tap();
assert.ok(await until(() => g('FV2').fermStatus === 'sanitized'));
// nothing left to sanitize: no alarm
eng.fermSanitizeAlarms(''); await new Promise(r => setTimeout(r, 300)); assert.ok(!on());

// the server names the planned fermentors in the Sanitize alert
assert.match(fs.readFileSync('server.js', 'utf8'), /p\.remind === 'sanitize'[\s\S]{0,400}engine\.fermSanitizeAlarms\(a\.by\)/);
assert.match(fs.readFileSync('docs/Skynet_Rules.md', 'utf8'), /16\.23 \*\*The fermentor Alarms of a Brew Day/);
console.log('fermalarms ok');
process.exit(0);
