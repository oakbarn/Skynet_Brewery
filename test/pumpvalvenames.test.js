// A name with both Pump and Valve in it (OakBarn Brewery, 2026-12-31, his Review page picture: VGC_8_do_BluePumpValve_On_B1 and
// VGC_15_do_YellowPumpValve_On_B1 showed Pumps: "IN the scripts and names these are valves. If there is a question because a name has
// both, it needs to see how used"). How the item is used decides, on the Importer's pages and in the import itself.
import assert from 'node:assert/strict';
import { importBruControl } from '../lib/bruimport.js';
import { itemKind, findParts, pumpOrValve, hasPumpAndValve } from '../public/importer/connect.js';

// ---- the rule on its own
assert.equal(pumpOrValve('MB_33_do_BluePump_B1'), null, 'only a name with both words is a question');
assert.ok(hasPumpAndValve('VGC_8_do_BluePumpValve_On_B1') && !hasPumpAndValve('MB_33_do_BluePump_B1') && !hasPumpAndValve('VGC_7_do_Left_MLT_Isolation_On_B1'));
// 1. its Off twin is a Close circuit: only a valve has one
assert.equal(pumpOrValve('VGC_8_do_BluePumpValve_On_B1', { names: ['VGC_8_do_BluePumpValve_On_B1', 'VGC_11_do_BluePumpValve_Off_V1'] }).as, 'valve');
// 2. the pump named the same without Valve, switched with it in a Script: the valve opened with its pump
{ const r = pumpOrValve('VGC_15_do_YellowPumpValve_On_B1', { names: ['VGC_15_do_YellowPumpValve_On_B1', 'MB_34_do_YellowPump_B1'],
    scripts: [{ name: 'Transfer', text: 'x\n"VGC_15_do_YellowPumpValve_On_B1" state = true\n"MB_34_do_YellowPump_B1" state = true' }] });
  assert.equal(r.as, 'valve'); assert.match(r.why, /Script "Transfer" switches it together with the pump MB_34_do_YellowPump_B1/); }
// ... and the other way round: a Drain Valve Pump next to its Drain Valve is the pump
assert.equal(pumpOrValve('MB_40_do_DrainValvePump_B1', { names: ['MB_40_do_DrainValvePump_B1', 'MB_41_do_DrainValve_B1'] }).as, 'pump');
// 3. nothing else to go by: the last of the two words names it
assert.equal(pumpOrValve('Pump Valve 2').as, 'valve');
assert.equal(pumpOrValve('Valve Pump 2').as, 'pump');

// ---- his own items through the import and the Importer's pages
const port = (kind, id, n) => `<DevicePort i:type="${kind}"><ID>${id}</ID><Number>${n}</Number></DevicePort>`;
const el = (id, name, p) => `<Element i:type="DeviceElement"><ID>${id}</ID><Name>${name}</Name><PortID>${p}</PortID></Element>`;
const script = `wait "tmBottomRight_B1" value <= 00:00:00
"VGC_8_do_BluePumpValve_On_B1" state = true
"MB_33_do_BluePump_B1" state = true
"VGC_15_do_YellowPumpValve_On_B1" state = true
"MB_34_do_YellowPump_B1" state = true`;
const xml = `<Configuration><Devices>
  <Device><Name>Brewery</Name><Interface>Serial</Interface><SerialPort>COM3</SerialPort><TypeName>Mega</TypeName><ID>d1</ID><Ports>
    ${port('DigitalOutPort', 'p33', 33)}${port('DigitalOutPort', 'p34', 34)}</Ports></Device>
  <Device><Name>Valve Grand Central</Name><Interface>Serial</Interface><SerialPort>COM4</SerialPort><TypeName>GrandCentral</TypeName><ID>d2</ID><Ports>
    ${port('DigitalOutPort', 'v8', 8)}${port('DigitalOutPort', 'v11', 11)}${port('DigitalOutPort', 'v15', 15)}${port('DigitalOutPort', 'v7', 7)}${port('DigitalOutPort', 'v9', 9)}</Ports></Device>
  </Devices><Workspaces><Workspace><Name>Brew</Name><Elements>
    ${el('e1', 'VGC_8_do_BluePumpValve_On_B1', 'v8')}${el('e2', 'VGC_11_do_BluePumpValve_Off_V1', 'v11')}${el('e3', 'VGC_15_do_YellowPumpValve_On_B1', 'v15')}
    ${el('e4', 'MB_33_do_BluePump_B1', 'p33')}${el('e5', 'MB_34_do_YellowPump_B1', 'p34')}
    ${el('e6', 'VGC_7_do_Left_MLT_Isolation_On_B1', 'v7')}${el('e7', 'VGC_9_do_Left_MLT_Isolation_Off_V1', 'v9')}
  </Elements></Workspace></Workspaces>
  <Processes><Process><ID>s1</ID><Name>Rinse Transfer</Name><Script>${script}</Script></Process></Processes></Configuration>`;
const r = importBruControl(xml), els = r.conv.elements, by = n => els.find(e => e.bru?.name === n);
const kindOf = n => itemKind(by(n));
assert.equal(kindOf('VGC_8_do_BluePumpValve_On_B1'), 'valve', 'Blue Pump Valve (with its Close circuit) is on the Valves page, not Pumps');
assert.equal(kindOf('VGC_15_do_YellowPumpValve_On_B1'), 'valve', 'Yellow Pump Valve (no Close circuit) is on the Valves page, not Pumps');
assert.equal(kindOf('MB_33_do_BluePump_B1'), 'pump', 'the Blue Pump is still a pump');
assert.equal(kindOf('MB_34_do_YellowPump_B1'), 'pump', 'the Yellow Pump is still a pump');
assert.equal(kindOf('VGC_7_do_Left_MLT_Isolation_On_B1'), 'valve');
assert.notEqual(by('VGC_15_do_YellowPumpValve_On_B1').subtype, 'pump', 'the import never makes a Pump Valve a Pump Device');
assert.equal(by('VGC_15_do_YellowPumpValve_On_B1').bru.usedAs, 'valve');
assert.equal(by('VGC_8_do_BluePumpValve_On_B1').subtype, 'valve');
// the connection pages' pump list: the two pumps only
assert.deepEqual(findParts(r.conv).pumps.map(p => p.bru).sort(), ['MB_33_do_BluePump_B1', 'MB_34_do_YellowPump_B1']);
// what each became, and why, is in the import's notes
const note = r.conv.warnings.find(w => /both Pump and Valve/.test(w));
assert.match(note, /VGC_15_do_YellowPumpValve_On_B1 is a Valve \(the Script "Rinse Transfer" switches it together with the pump MB_34_do_YellowPump_B1\)/);
assert.match(note, /VGC_8_do_BluePumpValve_On_B1 is a Valve \(it has a Close circuit/);
console.log('pump valve names ok');

// ---- put right on a later page (OakBarn Brewery, 2026-12-31: "I will do the interview again and put a pump as a valve and then try to
// fix that"): the page picked with Belongs To is sent as kinds, by BruControl element ID, and the Device made follows it, with nothing
// of the wrong kind left on it
{ const r2 = importBruControl(xml, { kinds: { e3: 'pump', e5: 'valve', e1: 'valve', e4: 'pump' } }), els2 = r2.conv.elements, by2 = n => els2.find(e => e.bru?.name === n);
  const yv = by2('VGC_15_do_YellowPumpValve_On_B1'), yp = by2('MB_34_do_YellowPump_B1');
  assert.equal(yv.subtype, 'pump', 'a valve moved to Pumps comes in as a Pump');
  assert.match(yv.name, /DO@Pump/, 'its Skynet name says Pump');
  assert.equal(itemKind(yv), 'pump', 'and it stays on the Pumps page after the next read');
  assert.equal(yp.subtype, 'valve', 'a pump moved to Valves comes in as a Valve');
  assert.match(yp.name, /DO@Valve_E/, 'its Skynet name says Valve_E');
  for (const k of ['imageOff', 'imageOverlay', 'cover', 'hideValue', 'heatMethod']) assert.equal(yp[k], undefined, `no pump ${k} left on the valve`);
  assert.notEqual(yp.w, 150, 'not the pump size');
  assert.equal(itemKind(yp), 'valve', 'and it stays on the Valves page after the next read');
  // the picks that agree with the guess change nothing
  assert.equal(by2('VGC_8_do_BluePumpValve_On_B1').subtype, 'valve'); assert.equal(by2('VGC_8_do_BluePumpValve_On_B1').dualThrowChannel, 11);
  assert.equal(by2('MB_33_do_BluePump_B1').subtype, 'pump');
  // a pick is not a name question, so the note does not list it
  assert.doesNotMatch(r2.conv.warnings.find(w => /both Pump and Valve/.test(w)) ?? '', /YellowPumpValve/); }
// the Importer page sends every pump and valve's page with the convert, and the server passes it on
{ const fs = await import('node:fs');
  const page = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8'), server = fs.readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  assert.match(page, /if \(e\.bruId && \(k === 'pump' \|\| k === 'valve' \|\| k === 'igniter' \|\| \(e\.kind === 'igniter' && k\)\)\) kinds\[e\.bruId\] = k;/);
  assert.match(page, /return \{ labels, shows, styles, links, skips, kinds,/);
  assert.match(server, /skips, kinds, (ownTypes, )?future,/);
  assert.match(server, /kinds: kinds && typeof kinds === 'object'/); }
console.log('pump valve picks ok');

// ---- Valve type on the Valves page (OakBarn Brewery, 2026-12-31: "the Pick one cannot be optional. It must be Motorized Valve Controlled
// By Skynet {change Electro_Mechanical (switched by pin) too technical} or Manual Valve"; "Yes the new wording for valves", "and all the rows")
{ const fs = await import('node:fs');
  const { PART_PAGES, PANEL_VALVE_TYPES, guessPartDetails } = await import('../public/importer/connect.js');
  const vf = PART_PAGES.find(p => p.kind === 'valve').fields.find(f => f.k === 'valve');
  assert.ok(!vf.optional, 'Valve type is a must');
  assert.deepEqual(PANEL_VALVE_TYPES.slice(1), [['electric', 'Motorized Valve Controlled By Skynet'], ['manual', 'Manual Valve']]);
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /\['valveType', 'Valve type', 'sel', \[\['electric', 'Motorized Valve Controlled By Skynet'\], \['manual', 'Manual Valve'\]\]/, 'the same words in the Panel');
  for (const f of ['public/app.js', 'public/importer/connect.js', 'help/29-manual-valves.md', 'help/165-importer-item-and-widget-pages.md', 'help/31-tap-water-valves.md', 'help/100-brew-process.md'])
    assert.doesNotMatch(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/^\/\/.*$/gm, ''), /'Electro_Mechanical \(switched by its pin\)'|\*\*Electro_Mechanical\*\*|\(Electro_Mechanical/, `${f}: no old wording`);
  // a Pump Valve moved here from Pumps starts on the page's own guess, not blank
  assert.deepEqual(guessPartDetails({ type: 'digitalOut', subtype: 'valve', label: '', bru: { name: 'VGC_49_do_WhitePumpValve_On_B1' } }, 'valve'), { valve: 'electric' });
  const page = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  assert.match(page, /e\.kind === page\.kind \? e\.guess \?\? \{\} : guessPartDetails\(/, 'a moved item gets this page\'s guess');
  assert.match(page, /page\.kind === 'valve' && f === 'valve'/, 'every valve row starts filled in');
  assert.doesNotMatch(page, /e\.kind === page\.kind \? e\.guess \?\? \{\} : \{\}\)/, 'never blank for a moved item again'); }
console.log('valve type words ok');

// ---- the suggested name follows a move at once (2026-12-31: WhitePumpValve moved back to Pumps still read VGC_49_DO@Valve_E_..., and a
// new Label changed only the end of the name)
{ const fs = await import('node:fs');
  const page = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const src = page.match(/const MOVED_TYPE = [^\n]+\nconst movedPre = [\s\S]+?: e\.pre; \};/)[0];
  const mk = kindOf => new Function('kindOfItem', `${src}; return movedPre;`)(kindOf);
  assert.equal(mk(() => 'pump')({ kind: 'valve', pre: 'VG_49_DO@Valve_E' }), 'VG_49_DO@Pump', 'moved to Pumps: DO@Pump');
  assert.equal(mk(() => 'valve')({ kind: 'pump', pre: 'MB_32_DO@Pump' }), 'MB_32_DO@Valve_E', 'moved to Valves: DO@Valve_E');
  assert.equal(mk(() => 'valve')({ kind: 'valve', pre: 'VG_49_DO@Valve_E' }), 'VG_49_DO@Valve_E', 'not moved: as the file made it');
  assert.equal(mk(() => 'heater')({ kind: 'pump', pre: 'MB_32_DO@Pump' }), 'MB_32_DO@Pump', 'other pages keep their own rules');
  // the Igniters page (2026-12-31): to it DO@Igniter, off it a plain DO
  assert.equal(mk(() => 'igniter')({ kind: 'other', pre: 'BM_17_DO' }), 'BM_17_DO@Igniter', 'moved to Igniters: DO@Igniter');
  assert.equal(mk(() => 'other')({ kind: 'igniter', pre: 'BM_23_DO@Igniter' }), 'BM_23_DO', 'moved off Igniters: DO');
  assert.equal(mk(() => 'pump')({ kind: 'igniter', pre: 'BM_23_DO@Igniter' }), 'BM_23_DO@Pump', 'moved to Pumps: DO@Pump');
  assert.match(page, /: movedPre\(e\); \};/, 'the name cells use it'); }
console.log('moved name ok');
