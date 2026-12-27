// Fly sparge flow meters (OakBarn Brewery, 2026-12-23: "Stop the Lauter for a Fly Sparge", Rule 16.23): with a flow meter on the wort to
// the boil kettle the fly sparge says when to heat the kettle, warns of a low flow and stops itself at the Boil Volume; a flow meter on the
// sparge water warns of a low flow only while its pump runs. show_Alarm / hide_Alarm are Process alarms that do not hold the Process.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile, KEYWORDS } from '../lib/engine.js';
import { expand, FIELDS, fieldFits } from '../lib/brewprocess.js';
import { PROCESS_WORDS } from '../public/names.js';
import { COMMANDS } from '../public/colorize.js';
import { ROLE_PROPS, ROLE_READ_ONLY } from '../public/vesselroles.js';

for (const w of ['show_alarm', 'hide_alarm']) assert.ok(KEYWORDS.has(w) && PROCESS_WORDS.has(w) && COMMANDS.includes(w), w + ' is known everywhere');
assert.ok(fs.readFileSync('docs/Skynet_Process_Notepad++.xml', 'utf8').includes('show_alarm hide_alarm'), 'Notepad++ colors them');
assert.ok(ROLE_PROPS.includes('safeVolume') && ROLE_READ_ONLY.includes('safeVolume'));
for (const f of ['Wort_Flow', 'Sparge_Flow']) assert.ok(FIELDS[f] && fieldFits(f, { type: 'flowMeter' }) && !fieldFits(f, { type: 'digitalIn' }), f);
assert.ok(compile('show_Alarm\n').errors.some(e => /needs the words/.test(e.msg)));
assert.deepEqual(compile('show_Alarm "A"\nhide_Alarm "A"\nhide_Alarm\n').errors, []);

const tpl = fs.readFileSync('templates/process/Mash/Skynet_Mash.txt', 'utf8');
const ALL = { Sparge_Pump: 'SP', Wort_Pump: 'WP', Wort_Flow: 'WF', Sparge_Flow: 'SFM' };
for (const f of [{}, { Wort_Flow: 'WF' }, { Sparge_Flow: 'SFM' }, { Sparge_Flow: 'SFM', Sparge_Pump: 'SP' }, { ...ALL, Sparge_Float: 'SF', Grant_Float: 'GF' }]) assert.deepEqual(compile(expand(tpl, f)).errors, [], 'compiles: ' + Object.keys(f).join(', '));
assert.doesNotMatch(expand(tpl, {}), /show_Alarm|Fly_Sparge_Full"|Stop the lauter/, 'no flow meter: as before (Override only)');

const part = fields => { const t = expand(tpl, fields), a = t.indexOf('step "Fly sparge"'), b = t.indexOf('print "Fly sparge done"');
  return t.slice(a, b).split('\n').filter(l => !/^\s*ask "Fly sparge with/.test(l)).join('\n') + '\nprint "end"\n'; };
const nap = ms => new Promise(r => setTimeout(r, ms));
async function rig(safeVolume) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skff-'));
  const el = (name, type, subtype) => ({ name, type, ...(subtype ? { subtype } : {}), workspace: 'Brew House' });
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [el('SP', 'digitalOut', 'valve'), el('WP', 'digitalOut', 'pump'), { ...el('WF', 'flowMeter'), units: 'L' }, { ...el('SFM', 'flowMeter'), units: 'L' },
    { name: 'BD', type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Brew Day', processAlarms: true, workspace: 'Brew House' }],
  graphics: [{ kind: 'vessel', name: 'BK', vtype: 'Brew Kettle', units: 'Metric', ...(safeVolume ? { safeVolume } : {}) }] }));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
  fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
  const real = eng.recipe; eng.recipe = () => ({ ...real(), skn_rcp_Boil_Volume: 24, skn_rcp_Sparge_Type: 'fly' });
  const out = []; eng.on('print', p => out.push(String(p.text)));
  return { store, eng, out, d };
}
const flow = (store, n, rate, total) => { store.setProp(n, 'rate', rate, 'hw'); if (total !== undefined) store.setProp(n, 'total', total, 'hw'); };
const alarm = store => ({ on: store.getProp('BD', 'active') === true, text: String(store.getProp('BD', 'string') ?? '') });

// the role: the kettle's Safe Element Volume in litres
{
  const { store, eng } = await rig(6);
  assert.equal(eng._roleGet('skn_Brew~Kettle_1', 'safeVolume'), 6);
  store.config.graphics[0].units = 'US'; assert.equal(eng._roleGet('skn_Brew~Kettle_1', 'safeVolume'), 22.712);
  store.config.graphics[0].safeVolume = 0; assert.equal(eng._roleGet('skn_Brew~Kettle_1', 'safeVolume'), 0);
  assert.deepEqual(eng.check('new value vV\nvV = skn_Brew~Kettle_1.safeVolume\n').errors, []);
  assert.ok(eng.check('skn_Brew~Kettle_1.safeVolume = 3\n').errors.some(e => /read only/.test(e.msg)), 'read only');
  clearTimeout(store._persistTimer);
}

// the whole fly sparge with both flow meters
{
  const { store, eng, out, d } = await rig(6);
  const src = part(ALL); assert.deepEqual(eng.check(src).errors, [], 'no errors');
  fs.writeFileSync(path.join(d, 'scripts', 'fs.txt'), src);
  flow(store, 'WF', 1, 0); flow(store, 'SFM', 1, 0);
  eng.start('fs'); await nap(300);
  assert.ok(store.getProp('SP', 'value') === true && store.getProp('WP', 'value') === true, 'both run');
  const inst = eng.running.get('fs'); assert.ok(inst, 'running');
  // Light the Boil Kettle at its Safe Element Volume (no heater on a Port: the plain words)
  flow(store, 'WF', 1, 6.5); await nap(2300);
  assert.ok(alarm(store).on && /start heating it now/.test(alarm(store).text), 'heat the kettle: ' + alarm(store).text);
  assert.ok(eng.running.get('fs') && !inst.waiting, 'the Process did not wait for it');
  store.setProp('BD', 'active', false, 'user'); await nap(700);
  assert.equal(eng.freeAlarms.size, 0, 'tapped Off: gone');
  // Low Flow: none in the first minute
  flow(store, 'WF', 0.05); await nap(6500);
  assert.ok(!alarm(store).on, 'the flows settle for the first minute');
  inst.vars.get('vV_Fly_Loops').val = 40;      // a minute on
  await nap(7000);
  assert.ok(alarm(store).on && /wort to the boil kettle has slowed/.test(alarm(store).text), 'low wort flow: ' + alarm(store).text);
  flow(store, 'WF', 1); await nap(2300);
  assert.ok(!alarm(store).on, 'the flow came back: the Low Flow alarm went');
  // the sparge water slow while its valve is on
  flow(store, 'SFM', 0.01); await nap(7000);
  assert.ok(alarm(store).on && /sparge water into the mash tun has slowed/.test(alarm(store).text), 'low sparge flow');
  flow(store, 'SFM', 1); await nap(2300); assert.ok(!alarm(store).on);
  // Stop the Lauter at the Boil Volume: both off, the ask holds on the Alarm
  // gallons on screen (6.34 gal), litres inside the Process: not stopped short of the 24 litres
  flow(store, 'WF', 1, 23); await nap(2300); assert.equal(store.getProp('WP', 'value'), true, 'not at 23 litres');
  flow(store, 'WF', 1, 24.1); await nap(2300);
  assert.ok(store.getProp('SP', 'value') === false && store.getProp('WP', 'value') === false, 'Skynet stopped the sparge');
  assert.ok(alarm(store).on && /Stop the lauter: the boil kettle has its 6.34 gal of wort, so Skynet turned the sparge off/.test(alarm(store).text), 'Stop the lauter: ' + alarm(store).text);
  assert.ok(!out.includes('end'), 'held until it is tapped');
  store.setProp('BD', 'active', false, 'user');
  const t0 = Date.now(); while (!out.includes('end')) { if (Date.now() - t0 > 3000) throw new Error('the ask did not end'); await nap(20); }
  eng.stopAll(); clearTimeout(store._persistTimer);
}

// a stopped Process takes its show_Alarm with it; one that ends by itself leaves it up
{
  const { store, eng, d } = await rig(0);
  fs.writeFileSync(path.join(d, 'scripts', 'a.txt'), 'show_Alarm "Hello"\nsleep 60000\n');
  fs.writeFileSync(path.join(d, 'scripts', 'b.txt'), 'show_Alarm "Bye"\nshow_Alarm "Bye"\n');
  eng.start('a'); await nap(200);
  assert.ok(alarm(store).on && /Hello/.test(alarm(store).text));
  eng.stop('a'); await nap(200);
  assert.ok(!alarm(store).on, 'stopped: gone');
  eng.start('b'); await nap(300);
  assert.ok(alarm(store).on && /Bye/.test(alarm(store).text), 'ended by itself: still up');
  assert.equal(store.rt.get('BD')._asks.length, 1, 'the same words twice: one');
  store.setProp('BD', 'active', false, 'user'); await nap(700);
  assert.equal(eng.freeAlarms.size, 0);
  eng.stopAll(); clearTimeout(store._persistTimer);
}
console.log('fly sparge flow meter tests passed');
process.exit(0);
