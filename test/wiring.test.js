// The Wiring Table (Rule 6.43, Help 253), checked on the 3 Vessel 1 Pump sample
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wiringRows, wiringKind, portChoices, owChoiceText, owChoiceOf, wiredAs, rowProblem, applyWiring, saveAsStart, saveAsCheck } from '../public/wiring.js';
import { suggestName, defaultCode, oneWirePort, owCircuitOf, isDevice } from '../public/naming.js';

const c = JSON.parse(fs.readFileSync(new URL('../samples/configs/three-vessel-one-pump/config.json', import.meta.url)));
const BM = 'Brewery Mega', SM = 'Spare Mega';
const cfg = { ...c, devices: [...c.devices, { name: SM, id: 'SM', board: 'mega' }] };
const ids = { [BM]: 'BM', [SM]: 'SM' };
const tabId = e => (cfg.workspaces.find(w => w.name === e.workspace) || {}).id || '';
const isOw = e => e.type === 'temperature' && (!e.sensor || e.sensor === 'ds18b20');
const sug = e => suggestName({ iface: ids[e.device], port: isOw(e) ? oneWirePort(e.probeIndex, owCircuitOf(e)) : e.channel, code: e.typeCode ?? defaultCode(e), type: e.type, label: e.label, tab: tabId(e) });

// every wired Device of the sample is a row; each one's name is its Suggested Name
const rows = wiringRows(cfg);
assert.equal(rows.length, c.elements.filter(e => e.device && isDevice(e)).length, 'every Device on an Interface is a row');
assert.ok(rows.length >= 15);
for (const e of rows) assert.equal(sug(e), e.name, `${e.name} has its Suggested Name`);
assert.equal(rows.filter(e => wiringKind(e) === 'onewire').length, 3, 'the three DS18B20 probes');
assert.equal(wiringKind({ type: 'hydrometer', name: 'x' }), '', 'a Hydrometer is not wired');
assert.equal(wiringKind({ type: 'scale', name: 'x', device: BM, channel: '26,28' }), 'fixed', 'a scale is set in its Properties');
// no problem in the sample as it is
for (const e of rows) assert.equal(rowProblem(e, c.elements, cfg.devices)?.error, undefined, e.name);

// the free Ports: its own, never one another Device has
const pump = rows.find(e => e.name === 'BM_22_DO@Pump_Pump_BH'), valve = rows.find(e => e.name === 'BM_24_DO@Valve_E_HLT~out_BH');
const free = portChoices(pump, BM, c.elements, cfg.devices);
assert.ok(free.includes('22') && !free.includes('24') && !free.includes('8'), 'own pin offered, used pins not');
assert.ok(portChoices(pump, SM, c.elements, cfg.devices).includes('24'), 'every pin is free on a new board');
// 1-Wire: the free Indexes on the circuit, one past the highest
const probe = rows.find(e => e.name === 'BM_1wire_1x2_Mash_BH');
assert.deepEqual(portChoices(probe, BM, c.elements, cfg.devices), ['1_2', '1_4']);
assert.equal(owChoiceText('1_4', 'BM'), 'BM_1wire_1x4');
assert.equal(owChoiceOf(probe), '1_2');

// a Port another Device has: an error that stops Save
const clash = wiredAs(pump, BM, '24');
assert.match(rowProblem(clash, c.elements.map(e => e.name === pump.name ? clash : e), cfg.devices).error, /Port 24 is used by BM_24_DO@Valve_E_HLT~out_BH/);
assert.match(rowProblem(wiredAs(pump, '', ''), c.elements, cfg.devices).error, /Pick its Interface/);
assert.match(rowProblem(wiredAs(pump, BM, ''), c.elements, cfg.devices).error, /Pick its Port/);

// Save: the Pump to pin 23 and the HLT out valve to the new board, both follow their Suggested Name; the Kettle probe to Index 4, kept name
const picks = new Map([[pump.name, { iface: BM, port: '23', rename: true }], [valve.name, { iface: SM, port: '24', rename: true }],
  ['BM_1wire_1x3_Kettle_BH', { iface: BM, port: '1_4', rename: false }]]);
const r = applyWiring(cfg, picks, sug, tabId);
assert.deepEqual(r.changed.sort(), ['BM_1wire_1x3_Kettle_BH', pump.name, valve.name].sort());
assert.deepEqual([...r.renames], [[pump.name, 'BM_23_DO@Pump_Pump_BH'], [valve.name, 'SM_24_DO@Valve_E_HLT~out_BH']]);
const nP = r.elements.find(e => e.name === 'BM_23_DO@Pump_Pump_BH');
assert.equal(nP.channel, '23'); assert.equal(nP._key ?? nP.key, pump._key ?? pump.key, 'its hidden key stays (Processes follow it)');
assert.equal(r.elements.find(e => e.name === 'SM_24_DO@Valve_E_HLT~out_BH').device, SM);
const k = r.elements.find(e => e.name === 'BM_1wire_1x3_Kettle_BH');
assert.equal(k.probeIndex, 4, 'the probe has its new Index'); assert.equal(k.owCircuit ?? 1, 1, 'still circuit 1');
// everything that named them follows: settings, pictures, pipe ends on its IPs
const all = JSON.stringify({ e: r.elements, g: r.graphics });
assert.ok(!all.includes(`"${pump.name}"`) && !all.includes(`dev:${pump.name}:`), 'nothing still names the old Pump');
assert.equal(JSON.stringify(cfg.elements).includes(pump.name), true, 'the config given is not changed');
// a Clone follows its parent
{ const cc = { ...cfg, graphics: [...cfg.graphics, { kind: 'clone', name: pump.name + '_Clone_1', of: pump.name }, { kind: 'pipe', from: `dev:${pump.name}_Clone_1:in`, to: 'x' }] };
  const r2 = applyWiring(cc, new Map([[pump.name, { iface: BM, port: '23', rename: true }]]), sug, tabId);
  const cl = r2.graphics.find(g => g.kind === 'clone' && String(g.name).endsWith('Pump_BH_Clone_1'));
  assert.equal(cl.of, 'BM_23_DO@Pump_Pump_BH'); assert.equal(cl.name, 'BM_23_DO@Pump_Pump_BH_Clone_1');
  assert.equal(r2.graphics.find(g => g.kind === 'pipe' && g.to === 'x').from, 'dev:BM_23_DO@Pump_Pump_BH_Clone_1:in'); }
// a taken Suggested Name gets _2 before the Tab ID; unticked keeps its Name
{ const cc = { ...cfg, elements: [...cfg.elements, { name: 'BM_23_DO@Pump_Pump_BH', type: 'switch', workspace: 'Brew House' }] };
  const r3 = applyWiring(cc, new Map([[pump.name, { iface: BM, port: '23', rename: true }]]), sug, tabId);
  assert.ok(r3.renames.get(pump.name) === 'BM_23_DO@Pump_Pump_2_BH', r3.renames.get(pump.name));
  const r4 = applyWiring(cfg, new Map([[pump.name, { iface: BM, port: '23', rename: false }]]), sug, tabId);
  assert.equal(r4.renames.size, 0); assert.equal(r4.elements.find(e => e.name === pump.name).channel, '23'); }

// the dialog: on the Devices page and in the ☰ Menu, Save · Undo · Close · ✕, the shared Add Interface pop-up
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
assert.match(html, /id="wiringBtn"/);
assert.match(app, /\['Wiring Table', '#wiringBtn'\]/);
const dlgAt = app.indexOf('async function wiringDialog'), dlg = app.slice(dlgAt, app.indexOf('\n}\n', dlgAt) + 2);
assert.match(dlg, /dlgBtnGroup' }, save, undo, close, x\)/, 'Save · Undo · Close · ✕');
assert.match(dlg, /addInterfaceDialog\(\{\}\)/, 'the same Add Interface pop-up');
assert.ok(!/\bconfirm\(|alert\(/.test(dlg.replace(/skyConfirm\(/g, '')), 'no browser pop-ups');
// no Port picked yet: no new Name
{ const r5 = applyWiring(cfg, new Map([[pump.name, { iface: BM, port: '', rename: true }]]), sug, tabId); assert.equal(r5.renames.size, 0); }
// Rule 18.35 exception: only a Sample Interface's Ports change; a Port on a real Interface stays
{ const { portLocked, isSampleIface } = await import('../public/wiring.js');
  assert.ok(isSampleIface(c.devices[0]), 'the sample board is a Sample Interface');
  const real = { ...cfg, devices: cfg.devices.map(d => d.name === BM ? { ...d, connection: 'serial' } : d) };
  assert.ok(portLocked(pump, real.devices) && !portLocked(pump, cfg.devices));
  const r6 = applyWiring(real, new Map([[pump.name, { iface: BM, port: '23', rename: true }]]), sug, tabId);
  assert.equal(r6.changed.length, 0, 'a real Port is not changed'); }
console.log('wiring tests passed');

// Save asks for the Schema's name (Rule 6.45): a sample's Schema is never saved over; your own starts on its own name
{
  const names = ['3 Vessel 1 Pump', '3 Vessel 1 Pump #2', 'Home'];
  assert.equal(saveAsStart('3 Vessel 1 Pump', true, names), '3 Vessel 1 Pump #3', 'a sample starts on the first free #n');
  assert.equal(saveAsStart('Home', false, names), 'Home', 'your own Schema starts on its own name');
  assert.ok(saveAsCheck('3 vessel 1 pump', { active: '3 Vessel 1 Pump', fromSample: true, names }).error, 'a sample never saves over itself');
  assert.deepEqual(saveAsCheck('Home', { active: 'Home', fromSample: false, names }), { same: true });
  assert.deepEqual(saveAsCheck(' OakBarn ', { active: 'Home', fromSample: false, names }), { fresh: true });
  assert.ok(saveAsCheck('home', { active: '3 Vessel 1 Pump', fromSample: true, names }).error, 'a taken name is refused');
  assert.ok(saveAsCheck('  ', { active: 'Home', fromSample: false, names }).error, 'a name is needed');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const fn = app.slice(app.indexOf('function wiringSaveAs('), app.indexOf('async function brewJobsFromVessels('));
  assert.ok(/go\.focus\(\)/.test(fn), 'the pop-up starts on Save (Rule 2.83)');
  assert.ok(app.includes("api('POST', '/ui/schemas', { name: to.name, own: true })"), 'a new name makes a new Schema first');
  assert.ok(/b\.own && store\.config\.sample\) \{ delete store\.config\.sample/.test(srv), 'the new Schema is your own, not the sample');
}
// the BruControl MEGA UniShield (Rule 6.47): one warning for Invert or more than 2.5 A on a driver output; only on Mega format boards
{ const { shieldWarning, shieldOf, shieldSave, runAmpsOf } = await import('../public/unishield.js');
  const devs = [{ name: 'VGC', board: 'grandCentral', shield: 'unishield' }, { name: 'ESP', board: 'esp32', shield: 'unishield' }, { name: 'MB', board: 'mega' }];
  assert.equal(shieldOf(devs[0]), 'unishield'); assert.equal(shieldOf(devs[1]), '', 'an ESP32 never has the MEGA UniShield'); assert.equal(shieldOf(devs[2]), '');
  assert.equal(shieldWarning({ device: 'VGC', type: 'digitalOut', runAmps: '0.17' }, devs), '', 'a valve at 0.17 A: nothing to say');
  assert.match(shieldWarning({ device: 'VGC', type: 'digitalOut', activeLow: true }, devs), /Active High only/);
  assert.match(shieldWarning({ device: 'VGC', type: 'pwmOut', runAmps: 3 }, devs), /more than a driver output's 2.5 A/);
  assert.equal(shieldWarning({ device: 'MB', type: 'digitalOut', activeLow: true, runAmps: 9 }, devs), '', 'no shield: no warning');
  assert.equal(shieldWarning({ device: 'VGC', type: 'digitalIn', activeLow: true }, devs), '', 'an input is on a P pin');
  assert.equal(runAmpsOf({ runAmps: '' }), null); assert.equal(runAmpsOf({ runAmps: '1.5' }), 1.5);
  const d = { board: 'due' }; shieldSave(d, { shield: 'unishield' }); assert.equal(d.shield, 'unishield');
  const e = { board: 'pi', shield: 'unishield' }; shieldSave(e, { shield: 'unishield' }); assert.equal(e.shield, undefined, 'a Pi keeps no shield'); }
console.log('UniShield tests passed');

// an imported Port is offered even where the Port list keeps it for a Device that needs PWM (Rule 5.48, the brewer's wires are there)
{ const { portFree, portChoices } = await import('../public/wiring.js');
  const devs = [{ name: 'VG', board: 'grandCentral', connection: 'serial' }], v = { name: 'V1', type: 'digitalOut', subtype: 'valve' };
  assert.ok(!portChoices(v, 'VG', [], devs).includes('39'), 'a valve is not offered a PWM pin when plain ones are free (Rule 4.2)');
  assert.ok(portFree(v, 'VG', '39', [], devs), 'but its own old Port 39 is free for it');
  assert.ok(!portFree(v, 'VG', '39', [{ name: 'X', type: 'digitalOut', device: 'VG', channel: '39' }], devs), 'not when another Device has it');
  assert.ok(portChoices(v, 'VG', [], devs).length > 0, 'a Grand Central gives Ports (its SPI, 1-Wire and I2C lists were lost before)'); }
console.log('wiring import Port tests passed');

// the Wiring Table lists every free Port that can do the job, so wiring already made can be matched (OakBarn Brewery, 2026-12-31:
// "change the sample ports and interfaces to mine"; his own file has heaters on Mega pins 2, 5, 7 and 8)
{ const { portChoices, rowProblem, saveAsStart } = await import('../public/wiring.js');
  const devs = [{ name: 'OakBarn Mega', board: 'mega', connection: 'serial' }];
  const heat = { name: 'H', type: 'digitalOut', subtype: 'element', heatMethod: 'hysteresis', device: 'Brewery Mega', channel: 8 };
  const all = portChoices(heat, 'OakBarn Mega', [], devs, { all: true }), short = portChoices(heat, 'OakBarn Mega', [], devs);
  for (const p of ['2', '5', '7', '8']) assert.ok(all.includes(p), `the Wiring Table offers Mega pin ${p} to a plain heater`);
  assert.ok(!short.includes('5'), 'everywhere else the PWM pins stay kept back (Rule 4.2)');
  assert.ok(all.indexOf('14') < all.indexOf('5'), 'the best Ports come first');
  const used = [{ name: 'P', type: 'digitalOut', subtype: 'pump', device: 'OakBarn Mega', channel: 5 }];
  assert.ok(!portChoices(heat, 'OakBarn Mega', used, devs, { all: true }).includes('5'), 'a Port in use is never offered');
  const pr = rowProblem({ ...heat, device: 'OakBarn Mega', channel: '5' }, [], devs);
  assert.ok(pr && !pr.error && /PWM/.test(pr.warn), 'a plain heater on a PWM pin is a heads-up, and Save still works');
  // a sample loaded twice is "<name> #2" already: Save starts on the next plain number
  assert.equal(saveAsStart('Three vessels, one pump #2', true, ['Three vessels, one pump', 'Three vessels, one pump #2']), 'Three vessels, one pump #3');
  assert.equal(saveAsStart('Three vessels, one pump', true, ['Three vessels, one pump']), 'Three vessels, one pump #2');
}
console.log('wiring all Ports tests passed');

// the Label and the Voice Command are typed in the Wiring Table too, and the Name starts on the Suggested one (OakBarn Brewery,
// 2026-12-31: "allow the user in a dialog to also change the Label, add or change the voice command, and the name use the suggested
// Skynet name by default")
{ const { applyWiring, labelProblem, voiceProblem } = await import('../public/wiring.js');
  const cfg = { devices: [{ name: 'Brewery Mega', board: 'mega', connection: 'simulator', sample: true }],
    elements: [{ name: 'BM_22_DO@Pump_Pump_BH', type: 'digitalOut', subtype: 'pump', device: 'Brewery Mega', channel: '22', label: 'Pump', workspace: 'Brew House' },
      { name: 'Kettle', type: 'digitalOut', subtype: 'valve', device: 'Brewery Mega', channel: '24', label: 'Kettle out', apiName: 'Kettle out', workspace: 'Brew House' }], graphics: [] };
  const sug = e => `BM_${e.channel}_DO@Pump_${e.label.replace(/ /g, '~')}_BH`;
  const r = applyWiring(cfg, new Map([['BM_22_DO@Pump_Pump_BH', { iface: 'Brewery Mega', port: '22', label: ' Wort  Pump ', voice: ' wort pump ', rename: true }],
    ['Kettle', { iface: 'Brewery Mega', port: '24', voice: '' }]]), sug);
  assert.equal(r.elements[0].label, 'Wort  Pump'.replace('  ', '  '), 'the Label is trimmed');
  assert.equal(r.elements[0].apiName, 'wort pump', 'the Voice Command is saved');
  assert.equal(r.elements[0].name, 'BM_22_DO@Pump_Wort~~Pump_BH'.replace('~~', '~~'), 'the Name follows the new Label');
  assert.equal(r.elements[1].apiName, undefined, 'a blank Voice Command is none');
  assert.deepEqual(r.edited.sort(), ['BM_22_DO@Pump_Pump_BH', 'Kettle']);
  const keep = applyWiring(cfg, new Map([['BM_22_DO@Pump_Pump_BH', { iface: 'Brewery Mega', port: '22', label: '   ' }]]), sug);
  assert.equal(keep.elements[0].label, 'Pump', 'a blank Label is never saved');
  assert.ok(labelProblem('  '), 'a blank Label is a problem'); assert.equal(labelProblem('HLT'), '');
  assert.match(voiceProblem('KETTLE  OUT', 'X', cfg.elements), /Unique/, 'capitals and spaces do not count');
  assert.equal(voiceProblem('Kettle out', 'Kettle', cfg.elements), '', 'its own Voice Command is fine');
  assert.match(voiceProblem('Done', 'X', []), /Voice Command/, 'a Skynet Voice Command is refused');
  const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes("const renameOf = e => picks.get(e.name)?.rename ?? true;"), 'the Name starts on the Suggested Name');
}
console.log('wiring Label and Voice Command tests passed');
