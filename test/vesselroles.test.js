// Skynet vessel roles (OakBarn Brewery, 2026-12-21, Rule 1.18): skn_HLT_1, skn_Mash~Tun_1, skn_Brew~Kettle_1 read while a Process runs,
// so one Brew Day fits any brewery: how each vessel is heated (.heat), Skynet or Manual (.control), its probe (.temp), and setting its
// heater (.setpoint, .heater) on a Port, or by a person when nothing on a Port heats it.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { roleOf, heatOf, controlOf, roleVessel, allInOne, applianceHeatProps } from '../public/vesselroles.js';

assert.deepEqual(roleOf('skn_brew~kettle_2'), { role: 'Brew~Kettle', vtype: 'Brew Kettle', n: 2, name: 'skn_Brew~Kettle_2' });
assert.equal(roleOf('skn_HLT_0'), null); assert.equal(roleOf('skn_Boil_Temp'), null); assert.equal(roleOf('skn_Fermenter_1'), null);
assert.deepEqual(applianceHeatProps('brewzilla65', true), ['power', 'heat', 'heat2', 'run']);
assert.deepEqual(applianceHeatProps('brewzilla65', false), ['heat', 'heat2']);

const three = JSON.parse(fs.readFileSync('samples/configs/three-vessel-one-pump/config.json', 'utf8'));
assert.equal(heatOf(three, roleVessel(three, 'skn_HLT_1')), 'Electric');
assert.equal(controlOf(three, roleVessel(three, 'skn_HLT_1')), 'Skynet');
assert.equal(heatOf(three, roleVessel(three, 'skn_Mash~Tun_1')), 'None', 'an unheated mash tun');
assert.equal(controlOf(three, roleVessel(three, 'skn_Mash~Tun_1')), 'None');
assert.equal(roleVessel(three, 'skn_Brew~Kettle_2'), null, 'one kettle only');
assert.equal(allInOne(three), false);
const bz = JSON.parse(fs.readFileSync('sample_schemas/brewzilla-3/config.json', 'utf8'));
for (const r of ['skn_HLT_1', 'skn_Mash~Tun_1', 'skn_Brew~Kettle_1']) assert.equal(roleVessel(bz, r)?.name, 'Brewzilla', `an All in One is ${r}`);
assert.equal(heatOf(bz, roleVessel(bz, 'skn_HLT_1')), 'Manual'); assert.equal(controlOf(bz, roleVessel(bz, 'skn_HLT_1')), 'Manual');
assert.equal(allInOne(bz), true);
// gas: by its Igniter (Rule 6.49)
const gas = ign => ({ graphics: [{ kind: 'vessel', id: 'k', name: 'BK', label: 'Kettle', vtype: 'Brew Kettle' }],
  elements: [{ name: 'Burner', type: 'digitalOut', typeCode: 'Valve_Sgas', gasValve: 'solenoid', ignition: ign, integratedIn: 'k' }] });
for (const [ign, w] of [['hand', 'Gas Hand Lit'], ['pilotTc', 'Gas Pilot'], ['elec', 'Gas Electronic']]) assert.equal(heatOf(gas(ign), gas(ign).graphics[0]), w, ign);

// running: a generic All in One with nothing on a Port asks a person, naming itself; the 3 Vessel HLT element is set on its Port
async function run(cfg, code) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skr-'));
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify(cfg));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
  fs.mkdirSync(path.join(d, 's'));
  const eng = new Engine(store, path.join(d, 's'), { logNow() {} });
  const out = [], asked = []; eng.on('print', p => out.push(String(p.text)));
  const errors = eng.check(code).errors;
  fs.writeFileSync(path.join(d, 's', 't.txt'), code + '\nprint "end"\n'); eng.start('t');
  const t0 = Date.now();
  while (!out.includes('end')) {
    for (const v of eng.valveAsks.values()) if (v.ask && !v.done) { asked.push(v.label); v.done = true; }
    const s = eng.list().find(x => x.name === 't'); if (s?.state === 'error') { out.push('ERROR ' + s.error); break; }
    if (Date.now() - t0 > 5000) throw new Error('never ended: ' + out.join(' | '));
    await new Promise(r => setTimeout(r, 20));
  }
  eng.stopAll(); clearTimeout(store._persistTimer);
  return { out, asked, errors, store };
}
const gf = { brewDefaults: { units: 'US' }, graphics: [{ kind: 'vessel', id: 'g', name: 'GF', label: 'Grainfather', vtype: 'All In One' }], elements: [] };
{ const r = await run(gf, 'print skn_All_In_One\nprint skn_HLT_1.heat + " " + skn_HLT_1.control\nskn_HLT_1.setpoint = 66.7\nskn_Brew~Kettle_1.heater = on\nif skn_Mash~Tun_1.temp == NULL\n\tprint "no probe"\nendif');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.out.slice(0, 3), ['true', 'Manual Manual', 'no probe']);
  assert.deepEqual(r.asked, ['Set the temperature on your Grainfather to 152.1 °F.', 'Turn the heat on your Grainfather ON.']); }
{ const r = await run(three, 'skn_HLT_1.setpoint = 70\nskn_HLT_1.heater = on\nprint skn_HLT_1.label');
  assert.deepEqual(r.asked, [], 'on a Port: nothing to ask');
  assert.equal(Number(r.store.getProp('BM_8_DO@H_Element_HLT~element_BH', 'setpoint')) > 0, true);
  assert.equal(!!r.store.getProp('BM_8_DO@H_Element_HLT~element_BH', 'state'), true, 'the HLT element is on');
  assert.equal(r.out[0], 'Hot liquor tank'); }
{ const r = await run(bz, 'skn_Brew~Kettle_1.setpoint = 66.7\nskn_Brew~Kettle_1.heater = on');
  assert.ok(r.asked.some(a => /Set the Brewzilla .*temperature set point/.test(a)) && r.asked.some(a => /Heater 2 switch (\(\d+ W\) )?ON/.test(a)), `the Brewzilla's own buttons (${r.asked})`); }
// the BrewZilla Gen 4 (OakBarn Brewery, 2026-12-21: "User Choice as the Rapt is subscription based"): its controller's buttons to start,
// the RAPT Portal's Manual Control when picked on its Controls
for (const [setBy, set, heat] of [[undefined, /Set the Brewzilla Target to .+, in the RAPT App or on its Control Panel \(press Select until Target is highlighted, then Up or Down\)/, /Turn the Brewzilla heating ON, in the RAPT App or with Play\/Pause on its Control Panel/],
  ['rapt', /In the RAPT Portal, open the Brewzilla Manual Control and set Target to/, /RAPT Portal Manual Control of the Brewzilla, turn ENABLE HEATING ON/]]) {
  const g4 = JSON.parse(JSON.stringify(bz)); const c = g4.elements.find(e => e.name === 'Brewzilla_Controls'); c.appliance = 'brewzilla4'; c.label = 'Brewzilla'; if (setBy) c.setBy = setBy;
  const r = await run(g4, 'skn_Brew~Kettle_1.setpoint = 66.7\nskn_Brew~Kettle_1.heater = on\nskn_Brew~Kettle_1.pump = on');
  assert.ok(r.asked.some(x => set.test(x)) && r.asked.some(x => heat.test(x)), `Gen 4 ${setBy || 'unit'} (${r.asked})`);
  assert.equal(r.asked.length, 3, `set point, heating and pump, nothing else (${r.asked})`);
}
// read only, and no such vessel
{ const r = await run(three, 'skn_HLT_1.heat = "Electric"');
  assert.match(r.errors[0]?.msg ?? '', /read only/); }
{ const r = await run(three, 'skn_Brew~Kettle_2.heater = on');
  assert.match(r.out.at(-1), /no vessel is Brew Kettle 2/); }
console.log('vessel roles tests passed');
process.exit(0);
