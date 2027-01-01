// A whole BruControl import walked through the Setup Interview, 2027-01-01: what stopped it, each fixed (made-up names, no brewer's file)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importBruControl } from '../lib/bruimport.js';
import { rolePicks, namePicks, matchChoices, namedVesselPicks } from '../public/importports.js';
import { rowProblem } from '../public/wiring.js';
import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { ProcessTemplates, brewSetup, buildBrewDay } from '../lib/brewprocess.js';

// 1. On / Off valve pairs (Rule 6.22) are paired even when the Valves page already made the On output a valve
{
  const port = (id, n) => `<DevicePort i:type="DigitalOutPort"><ID>${id}</ID><Number>${n}</Number><DualThrowDelay>0</DualThrowDelay><DualThrowPortNum>-1</DualThrowPortNum></DevicePort>`;
  const el = (id, name, p, x) => `<Element i:type="DeviceElement"><ID>${id}</ID><Name>${name}</Name><DisplayName>${name.replace(/^VB_\d+_do_/, '').replace(/_/g, ' ')}</DisplayName><PortID>${p}</PortID><X>${x}</X><Y>0</Y><Width>50</Width><Height>50</Height></Element>`;
  const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance">
<Devices><Device><Name>Valve Board</Name><Interface>Serial</Interface><SerialPort>6</SerialPort><TypeName>Mega 2560</TypeName><Enabled>true</Enabled>
 <Ports>${port('p1', 30)}${port('p2', 31)}${port('p3', 32)}${port('p4', 33)}</Ports></Device></Devices>
<Workspaces><Workspace><Name>Valves</Name><Elements>
 ${el('e1', 'VB_30_do_Tank_Drain_On', 'p1', 0)}${el('e2', 'VB_31_do_Tank_Drain_Off', 'p2', 60)}${el('e3', 'VB_32_do_HotFill_On', 'p3', 120)}${el('e4', 'VB_33_do_HotFill_Off', 'p4', 180)}
</Elements></Workspace></Workspaces><Processes/></Configuration>`;
  const kinds = { e1: 'valve', e2: 'valve', e3: 'valve', e4: 'valve' };      // every one ticked Valve on the Valves page
  const els = importBruControl(xml, { kinds }).conv.elements.filter(e => e.device === 'Valve Board');
  assert.equal(els.length, 2, 'two valves, each with its Close Port: ' + els.map(e => e.bru?.name).join(', '));
  const drain = els.find(e => e.bru.name === 'VB_30_do_Tank_Drain_On');
  assert.equal(drain.dualThrowChannel, 31);
  assert.equal(drain.label, 'Tank Drain', 'the whole valve: its On is dropped from the Label');
  assert.equal(els.find(e => e.bru.name === 'VB_32_do_HotFill_On').dualThrowChannel, 33);
}

// 2. Vessel parts: a Contactor ticked for a vessel is never its Outlet valve, and a Contactor row takes only a Contactor
{
  const items = [
    { key: 'B|60', name: 'B_60_Tun_Out', type: 'temperature', iface: 'B', port: '60' },
    { key: 'B|14', name: 'B_14_do_Tun_Contactor', type: 'digitalOut', subtype: 'contactor', iface: 'B', port: '14' },
    { key: 'B|9', name: 'B_09_PWM_Tun_Heat', type: 'pwmOut', iface: 'B', port: '9' }];
  const ip = { items, picks: {}, roles: { 'B|60': 'mlt', 'B|14': 'mlt', 'B|9': 'mlt' }, kinds: { 'B|14': 'contactor' } };
  const a = { vesselCount: '1', v1Use: 'mlt' };
  const list = [{ id: 'v1_outletValve', t: 'v1', k: 'outletValve', kind: 'valve' }, { id: 'v1_contactor', t: 'v1', k: 'contactor', kind: 'relay' }];
  const p = rolePicks(a, list, ip);
  assert.equal(p.v1_outletValve, undefined, 'no Contactor as the Outlet Motorized Ball Valve');
  assert.equal(p.v1_contactor, 'B|14', 'the Contactor row gets the Contactor, not the PWM heat output');
}

// 3. Names: an Isolation valve is the vessel's Outlet valve; a Gas Burner is never a valve row's pick
{
  const items = [
    { key: 'V|34', name: 'V_34_do_HotTank_Isolation_On', type: 'digitalOut', subtype: 'valve', iface: 'V', port: '34' },
    { key: 'V|47', name: 'V_47_do_HotTankTangental_On', type: 'digitalOut', subtype: 'valve', iface: 'V', port: '47' },
    { key: 'B|24', name: 'B_24_do_KettleBurner', type: 'digitalOut', gas: true, iface: 'B', port: '24' },
    { key: 'V|41', name: 'V_41_do_KettleIsolation_On', type: 'digitalOut', subtype: 'valve', iface: 'V', port: '41' }];
  const ip = { items, picks: {}, kinds: { 'V|34': 'valve', 'V|47': 'valve', 'B|24': 'valve', 'V|41': 'valve' } };
  const here = new Set(['V', 'B']), labels = { v1: 'Hot Tank', v2: 'Kettle' };
  const list = [{ id: 'v1_outletValve', t: 'v1', k: 'outletValve', kind: 'valve', words: 'Outlet Motorized Ball Valve' },
    { id: 'v2_outletValve', t: 'v2', k: 'outletValve', kind: 'valve', words: 'Outlet Motorized Ball Valve' },
    { id: 'v1_tangentialValve', t: 'v1', k: 'tangentialValve', kind: 'valve', words: 'Tangential Inlet Motorized Ball Valve' }];
  const p = namePicks(list, ip, here, t => labels[t]);
  assert.equal(p.v1_outletValve, 'V|34', 'Isolation beats Tangental for the Outlet');
  assert.equal(p.v2_outletValve, 'V|41', 'the Kettle Isolation valve, never the Kettle Burner');
  assert.equal(p.v1_tangentialValve, 'V|47', 'Tangental, a common spelling, is the Tangential Inlet');
  const { best } = matchChoices({ ...list[1], owner: 'Kettle' }, items, new Map(), here, ip.kinds);
  assert.ok(!best.some(it => it.key === 'B|24'), 'the Gas Burner is not of a valve row\'s own sort');
}

// 4. Vessel parts of a use two vessels share: the vessel named in the item's name is picked (Hot Tank 2 Heat: the second HLT)
{
  const a = { vesselCount: '2', v1Use: 'hlt', v1Label: 'Big Pot', v2Use: 'hlt', v2Label: 'Small Pot' };
  const items = [{ key: 'B|5', name: 'B_05_Hys_BigPot_H', display: 'Big Pot Heat' }, { key: 'B|22', name: 'B_22_do_SmallPotIgnitor' }, { key: 'B|57', name: 'B_57_Probe' }];
  const roles = { 'B|5': 'hlt', 'B|22': 'hlt', 'B|57': 'hlt' };
  assert.deepEqual(namedVesselPicks(items, roles, a), { 'B|5': 'v1', 'B|22': 'v2' }, 'a name with neither Label: the brewer picks');
  assert.deepEqual(namedVesselPicks(items, roles, a, { 'B|5': 'v2' }), { 'B|22': 'v2' }, 'a pick already made stays');
}

// 5. 🔨 Save and Build all: the spare PWM pin heads-up is not asked for a Port the Importer's file had used (the wire is already there)
{
  const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const line = src.split('\n').find(l => l.startsWith('const spareOnly = '));
  assert.ok(line, 'spareOnly is there');
  const spareOnly = eval(line.replace(/^const spareOnly = /, '').replace(/;\s*$/, ''));
  const warn = rowProblem({ name: 'Heat', type: 'digitalOut', subtype: 'element', device: 'MB', channel: 5 }, [], [{ name: 'MB', board: 'mega', connection: 'serial' }])?.warn;
  assert.ok(warn && spareOnly(warn), 'a heater on PWM pin 5: ' + warn);
  assert.ok(!spareOnly(warn + ' While this Device is on pin 5 you can\'t add RTD or thermocouple probes to MB.'), 'one that blocks probes still shows');
  assert.match(src, /isLinkLaterWarning\(pr\.warn\) \|\| spareOnly\(pr\.warn\)\) && importedPort\(dv\)/, 'only for an imported Port');
  // 6. the Exchanger Wort Out probe list has the file's probes before the Interface step keeps the Importer's picks
  assert.match(src, /function ivProbeChoices\(a, fileItems\)/);
  assert.match(src, /work\._extProbes = ivProbeChoices\(a, ctx\.importItems\)/);
  // 7. Order your vessels: a vessel used for Other shows no BK code
  assert.match(src, /t === 'vessel' \|\| a\[`\$\{t\}Use`\] === 'other' \? '' : 'BK'/);
  // 8. Vessel parts: the names pick the vessel when two share a use
  assert.match(src, /Object\.assign\(vessels, namedVesselPicks\(parts, roles, a, vessels\)\)/);
}
// 9. the Brew Day built for vessels whose probe and heater are built in (every Setup Interview vessel): VesselName.DeviceName in the
// Processes (Rule 5.31), so no Brew_ Process stops on "is built into" when it starts
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'rehearsal')), cfg = path.join(d, 'c.json');
  const elements = [{ name: 'T_Kettle', type: 'temperature', integratedIn: 'g1', vpKind: 'thermowell' }, { name: 'H_Kettle', type: 'digitalOut', subtype: 'element', heatMethod: 'hysteresis', integratedIn: 'g1', vpKind: 'element' },
    { name: 'T_Hot', type: 'temperature' }, { name: 'H_Hot', type: 'digitalOut', subtype: 'element', heatMethod: 'hysteresis' }, { name: 'tm_Boil', type: 'timer' }];
  fs.writeFileSync(cfg, JSON.stringify({ brewDefaults: { units: 'US' }, elements, graphics: [{ id: 'g1', name: 'Kettle_Vessel', type: 'vessel' }] }));
  const store = new Store(cfg, path.join(d, 'data')); store.load();
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
  const pt = new ProcessTemplates(path.resolve('templates/process'), path.join(d, 'user'));
  const setup = { ...brewSetup({}), fields: { Boil_Probe: 'T_Kettle', Boil_Heater: 'H_Kettle', HLT_Probe: 'T_Hot', HLT_Heater: 'H_Hot', Boil_Timer: 'tm_Boil', Mash_Timer: 'tm_Boil' } };
  const ref = n => (v => v ? `${v}.${n}` : n)(store.builtInVessel(n));
  const out = buildBrewDay(setup, pt, elements, ref);
  assert.ok(out.some(x => x.text.includes('wait Kettle_Vessel.T_Kettle >=')), 'the kettle probe by VesselName.DeviceName');
  assert.ok(out.some(x => /\bH_Hot\.setpoint/.test(x.text)) && !out.some(x => x.text.includes('.H_Hot')), 'one not built in keeps its own name');
  for (const x of out) assert.deepEqual(eng.check(x.text).errors.filter(e => /built into/.test(e.msg)), [], `${x.name}: nothing built in is called by its name alone`);
  const bare = buildBrewDay(setup, pt, elements);
  assert.ok(bare.some(x => eng.check(x.text).errors.some(e => /built into/.test(e.msg))), 'without it the check stops the Process (what happened)');
  assert.match(fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8'), /buildBrewDay\(setup, processTemplates, store\.config\.elements \?\? \[\], n => \(v => v \? `\$\{v\}\.\$\{n\}` : n\)\(store\.builtInVessel\(n\)\)\)/);
  clearTimeout(store._persistTimer);
}
// 10. one Step timer for the Mash and the Boil: the Mash starting it is not the boil (no hop alerts, no boil video)
{
  const src = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const line = src.split('\n').find(l => l.startsWith('const isBoilStep = '));
  const isBoilStep = eval(line.replace(/^const isBoilStep = /, '').replace(/;\s*$/, ''));
  assert.ok(isBoilStep('Brew_5_Boil') && isBoilStep('Brew_3_Boil.2'));
  assert.ok(!isBoilStep('Brew_4_Mash') && !isBoilStep('Brew_5_Boil_Extra') && !isBoilStep(undefined));
  assert.match(src, /if \(name === boil && f\.Mash_Timer === boil && !isBoilStep\(process\)\) return;/);
}
console.log('import rehearsal tests passed');
process.exit(0);
