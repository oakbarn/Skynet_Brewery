// Connect your brewery (Rule 15.4, Fritz 2026-11-07): the parts, the guesses, the chains and reading an AI's answer
import assert from 'node:assert/strict';
import { findParts, guessChains, guessFermenters, chainLinks, addLink, looseItems, endText, readAiAnswer, aiQuestion, connectReport, guessBy } from '../public/importer/connect.js';
import { readClues } from '../lib/importer.js';

const el = (name, label, type = 'digitalOut', extra = {}) => ({ name, label, type, workspace: 'Main', x: 0, y: 0, w: 100, h: 60, bru: { name: label }, ...extra });
const conv = { elements: [
  el('MP_42_HE_HLT_Heat_BH', 'M_HLT Heat', 'digitalOut', { subtype: 'element' }),
  el('MP_45_DO_M_HLT_Pump', 'M_HLT Pump'), el('MP_46_DO_M_Mash_Pump', 'M_Mash Pump'), el('MP_47_DO_M_Boil_Pump', 'M_Boil Pump'),
  el('MP_9_PWM_M_HLT_PV2', 'M_HLT PV2', 'pwmOut'), el('MP_8_PWM_M_Boil_PV1', 'M_Boil PV1', 'pwmOut'),
  el('MP_35_DO_M_V1', 'M_V1'), el('MP_36_DO_M_V12', 'M_V12'), el('MP_5_DO_Whirl', 'M_120VAC Blue Outlet #5 Chugger MAX Whirlpool'),
  el('BS_27_DO_FV_1', 'FV 1'), el('BS_28_DO_FV_2', 'FV 2'), el('BS_29_DO_Block', 'Switch 2-24VDC Block FV 1+2'),
  el('BS_25_Hys_Cool_Pump', 'Cool Pump', 'hysteresis'), el('BS_26_Hys_Warm_Pump', 'Warm Pump', 'hysteresis'),
  el('BS_62_AI_S_Ferm_Temp', 'S_Ferm Temp', 'analogIn'), el('BS_55_AI_PSI', 'S_Fermentation PSI', 'analogIn'),
] };
const scripts = [{ name: 'Fermentation Script', text: '"Cool Pump" Enabled = true  //glycol chiller pump\n"FV 1" Enabled = true  // return glycol\n"FV 2" Enabled = true  // feed glycol' }];

// the parts: vessels from the names and Scripts; a power switch for the valves is not a valve; a heating element is neither
const parts = findParts(conv, scripts);
assert.deepEqual(parts.vessels.map(v => v.name), ['HLT', 'Mash Tun', 'Boil Kettle', 'Fermenter']);
assert.equal(parts.vessels.find(v => v.key === 'FV').side, 'cold', 'a Fermenter is on the Cold Side');
assert.deepEqual(parts.pumps.map(p => p.label), ['M_HLT Pump', 'M_Mash Pump', 'M_Boil Pump', 'M_120VAC Blue Outlet #5 Chugger MAX Whirlpool', 'Cool Pump', 'Warm Pump']);
assert.ok(!parts.valves.some(v => /Block|Heat/.test(v.label)), 'no power switch or heater among the valves');
assert.ok(parts.valves.some(v => v.label === 'M_V1') && parts.valves.some(v => v.label === 'FV 2'));

// the Fermenter questions start with guesses from the Script comments
const [fv] = guessFermenters(parts, conv, scripts);
assert.equal(fv.cooling, 'coil', 'glycol in the Scripts: a glycol coil');
assert.equal(fv.feed, 'BS_28_DO_FV_2'); assert.equal(fv.ret, 'BS_27_DO_FV_1');
assert.equal(fv.coolPump, 'BS_25_Hys_Cool_Pump'); assert.equal(fv.warmPump, 'BS_26_Hys_Warm_Pump');
assert.equal(fv.probe, 'BS_62_AI_S_Ferm_Temp'); assert.equal(fv.pressure, 'BS_55_AI_PSI');

// the guesses from the names: outlet -> its valve -> its pump; the whirlpool pump back into the Boil Kettle
const chains = guessChains(parts, { fermenters: [fv] });
const say = c => [endText(c.start, parts), ...c.steps.map(s => endText(s.to, parts))].join(' > ');
assert.deepEqual(chains.map(say), [
  'HLT Center Bottom Outlet > M_HLT PV2 > M_HLT Pump In',
  'Mash Tun Center Bottom Outlet > M_Mash Pump In',
  'Boil Kettle Center Bottom Outlet > M_Boil PV1 > M_Boil Pump In',
  'M_120VAC Blue Outlet #5 Chugger MAX Whirlpool Out > Boil Kettle Right Tangential',
]);
assert.ok(chains.every(c => c.steps.every(s => s.source === 'name' && s.by === 'pipe')), 'each is a guess, by Pipe');
// the loose valves (no name says where they go) are listed, never guessed
assert.deepEqual(looseItems(parts, chains, [fv]).map(i => i.label), ['M_V1', 'M_V12']);

// the BruControl picture: only on a Tab with a background picture, a valve right next to a pump joins it
const near = { elements: [el('A', 'V9'), { ...el('B', 'Transfer Pump'), x: 105 }] };
const np = findParts(near, []);
assert.equal(guessChains(np).length, 0, 'no picture: no guess from the places');
const sayN = c => [endText(c.start, np), ...c.steps.map(s => endText(s.to, np))].join(' > ');
assert.equal(sayN(guessChains(np, { backgrounds: { Main: true } })[0]), 'V9 > Transfer Pump In');
assert.equal(guessChains(np, { backgrounds: { Main: true } })[0].steps[0].source, 'picture');

// a chain's links leave a pump from its Out
const links = chainLinks(chains[0]);
assert.equal(links.length, 2);
assert.deepEqual(links[1], { from: { kind: 'valve', id: 'MP_9_PWM_M_HLT_PV2' }, to: { kind: 'pump', id: 'MP_45_DO_M_HLT_Pump', side: 'in' }, by: 'pipe', source: 'name' });
const two = [...chains.slice(0, 1).map(c => structuredClone(c))];
addLink(two, { from: { kind: 'pump', id: 'MP_45_DO_M_HLT_Pump', side: 'out' }, to: { kind: 'vessel', key: 'MLT', at: 'lSparge' }, source: 'you' });
assert.equal(two.length, 1, 'a link from the end of a chain carries it on');
assert.equal(chainLinks(two[0])[2].from.side, 'out');
assert.equal(guessBy({ kind: 'qd' }, { kind: 'valve' }), 'hose', 'a QD end is a Hose');

// Ask an AI: the question lists the exact names; the answer is read back with plain matching, never guessed
const q = aiQuestion(parts);
assert.match(q, /From <name> To <name> by <Pipe or Hose>/);
assert.match(q, /- HLT Center Bottom Outlet/); assert.match(q, /- M_HLT Pump Out/); assert.match(q, /- Tap Water/);
assert.ok(!/Fermenter Center/.test(q), 'the AI is asked about the Hot Side only');
const a = readAiAnswer('Here you go:\nHot side vessels: 3\n1. **From HLT Center Bottom Outlet To M_V1 by Pipe**\n- from m_v1 to M_HLT Pump In by hose\nFrom M_HLT Pump Out to Tap Water\nFrom The Big Tank To M_V1 by Pipe', parts);
assert.equal(a.vessels, 3);
assert.equal(a.links.length, 3);
assert.deepEqual(a.links.map(l => l.by), ['pipe', 'hose', 'pipe']);
assert.ok(a.links.every(l => l.source === 'ai'));
assert.deepEqual(a.unread, ['From The Big Tank To M_V1 by Pipe'], 'a line it cannot read is listed');

// what goes in the Schema file
const rep = connectReport({ parts, chains, fermenters: [fv] });
assert.equal(rep.links.length, 6);
assert.equal(rep.links[0].fromText, 'HLT Center Bottom Outlet');
assert.deepEqual(rep.loose, ['MP_35_DO_M_V1', 'MP_36_DO_M_V12']);

// the clues read from the config file: the Scripts and each workspace's background picture
const xml = `<?xml version="1.0"?><Configuration><Processes><Process><Name>Mash</Name><Script>"M_V1" State = on</Script></Process></Processes>
<Workspaces><Workspace><Name>Brewhouse</Name><BackgroundImagePath>C:\\Pics\\brewery.jpg</BackgroundImagePath><BackgroundImageWidth>1800</BackgroundImageWidth><BackgroundImageHeight>900</BackgroundImageHeight><Elements/></Workspace>
<Workspace><Name>Empty</Name><BackgroundImagePath/><Elements/></Workspace></Workspaces></Configuration>`;
const clues = readClues(xml);
assert.deepEqual(clues.scripts, [{ name: 'Mash', text: '"M_V1" State = on' }]);
assert.deepEqual(clues.backgrounds, { Brewhouse: { path: 'C:\\Pics\\brewery.jpg', w: 1800, h: 900 } });
console.log('connect tests passed');

// a line removed on the picture: a link in the middle splits its chain (Fritz, 2026-11-08)
{
  const { removeLink } = await import('../public/importer/connect.js');
  const cs = [{ start: { kind: 'vessel', key: 'HLT', at: 'cBottomOutlet' }, steps: [{ to: { kind: 'valve', id: 'A' } }, { to: { kind: 'valve', id: 'B' } }, { to: { kind: 'tap' } }] }];
  removeLink(cs, 0, 1);
  assert.equal(cs.length, 2); assert.deepEqual(cs[0].steps.map(s => s.to.id), ['A']); assert.deepEqual(cs[1].start, { kind: 'valve', id: 'B' }); assert.equal(cs[1].steps[0].to.kind, 'tap');
  removeLink(cs, 0, 0); assert.equal(cs.length, 1, 'a chain with no links left is gone');
}
// the Chart Widget tests run here too, so package.json stays as it is (no clash with other open PRs)
await import('./graph.test.js');
// the picture screen's tidy start and its Set button (OakBarn Brewery, 2026-11-08)
{
  const { layoutPieces, pipePath, hosePath } = await import('../public/importer/connect.js');
  const ps = [{ key: 'vessel:HLT', kind: 'vessel' }, { key: 'vessel:MLT', kind: 'vessel' }, { key: 'vessel:BK', kind: 'vessel' }, { key: 'V1', kind: 'valve' }, { key: 'P1', kind: 'pump' }, { key: 'X', kind: 'valve' }];
  const ch = [{ start: { kind: 'vessel', key: 'HLT' }, steps: [{ to: { kind: 'valve', id: 'V1' }, by: 'pipe' }, { to: { kind: 'pump', id: 'P1' }, by: 'hose' }] }];
  const a = layoutPieces(ps, ch), col = x => Math.round(x * 6 - 0.5);
  assert.equal(col(a['vessel:HLT'].x), 0); assert.equal(col(a['vessel:BK'].x), 5, 'the first and last columns');
  assert.equal(a.V1.x, a['vessel:HLT'].x, 'joined by a Pipe: the same column'); assert.ok(a.V1.y > a['vessel:HLT'].y, '... below it');
  assert.equal(col(a.P1.x), 1, 'a Hose step moves one column over');
  assert.ok(a.X.y > 0.85, 'joined to nothing: the bottom row');
  const b = layoutPieces(ps, ch, { set: true });
  assert.equal(col(b['vessel:HLT'].x), 1); assert.equal(col(b['vessel:BK'].x), 4, 'Set: one column in from each side');
  assert.match(pipePath({ x: 0, y: 0 }, { x: 10, y: 50 }), /^M0\.0 0\.0 V20\.0 L10\.0 30\.0 V50\.0$/, 'down, 45 degrees, down');
  assert.match(pipePath({ x: 0, y: 0 }, { x: 50, y: 10 }), /H20\.0 L30\.0 10\.0 H50\.0$/);
  assert.match(hosePath({ x: 0, y: 0 }, { x: 100, y: 0 }), /^M0\.0 0\.0 C/);
}

// one vessel at a time; Left, Right, Vertical or Hose; an Elbow or a Tee (OakBarn Brewery, 2026-11-08)
{
  const { joinOf, setJoin, setFit, addTee, chainVessel, layoutPieces, endText } = await import('../public/importer/connect.js');
  const s = { by: 'pipe' };
  assert.equal(joinOf(s), 'pipe'); setJoin(s, 'left'); assert.equal(joinOf(s), 'left'); setJoin(s, 'hose'); assert.equal(joinOf(s), 'hose'); assert.equal(s.dir, undefined);
  const ch = [{ start: { kind: 'vessel', key: 'HLT', at: 'cBottomOutlet' }, steps: [{ to: { kind: 'valve', id: 'V1' }, by: 'pipe' }, { to: { kind: 'pump', id: 'P1', side: 'in' }, by: 'pipe', dir: 'right' }] },
    { start: { kind: 'valve', id: 'V9' }, steps: [{ to: { kind: 'none' }, by: 'pipe' }] }];
  setFit(ch, 0, 1, 'tee');
  assert.deepEqual(ch[0].steps.map(t => t.to.kind), ['valve', 'tee', 'pump'], 'the Tee goes in the line');
  assert.equal(ch[0].steps[1].dir, 'right'); assert.equal(ch[0].steps[2].dir, undefined, 'the Tee goes on down');
  assert.equal(ch[1].start.kind, 'tee', 'its branch is a chain'); assert.equal(endText(ch[1].start), 'Tee 1');
  assert.equal(chainVessel(ch, 1), 'HLT', 'a branch belongs to its Tee\'s vessel'); assert.equal(chainVessel(ch, 2), '', 'no vessel: Other chains');
  const L = layoutPieces([{ key: 'vessel:HLT', kind: 'vessel' }, { key: 'V1', kind: 'valve' }, { key: 'P1', kind: 'pump' }, { key: 'tee:1', kind: 'tee' }], ch);
  assert.ok(L['tee:1'].x > L.V1.x && L['tee:1'].y === L.V1.y, 'Pipe to the right: beside it on the same row');
  assert.ok(L.P1.x === L['tee:1'].x && L.P1.y > L['tee:1'].y, 'then down under the Tee');
  setFit(ch, 0, 1, 'elbow');
  assert.deepEqual(ch[0].steps.map(t => t.to.kind), ['valve', 'pump'], 'back to an Elbow takes the Tee out');
  assert.equal(ch[0].steps[1].dir, 'right'); assert.equal(ch.length, 2, 'and its empty branch');
  const t = addTee(ch, 0, 0); assert.equal(t.n, 1); assert.equal(ch[0].steps[1].to.kind, 'tee');
  ch[1].steps[0].to = { kind: 'drain' };
  assert.match(setFit(ch, 0, 1, 'elbow'), /remove the branch first/, 'a joined branch is kept');
}

// which template matches your vessel the best: the first guess from the name (OakBarn Brewery, 2026-11-08)
{
  const { guessVesselTemplate } = await import('../public/importer/connect.js');
  const t = ['HLT', 'Mash_Tun', 'Brew_Kettle', 'Fermenter', 'Generic_Brew_Vessel_Widget'].map(id => ({ id }));
  assert.equal(guessVesselTemplate({ key: 'HLT', name: 'HLT' }, t), 'HLT');
  assert.equal(guessVesselTemplate({ key: 'MT', name: 'Mash Tun' }, t), 'Mash_Tun');
  assert.equal(guessVesselTemplate({ key: 'BK', name: 'Boil Kettle' }, t), 'Brew_Kettle');
  assert.equal(guessVesselTemplate({ key: 'F1', name: 'FV 1', side: 'cold' }, t), 'Fermenter');
  assert.equal(guessVesselTemplate({ key: 'X', name: 'Big pot' }, t), 'Generic_Brew_Vessel_Widget');
}

// the Vessels page: what the import can tell about each vessel, in the Setup Interview's fields and choices (OakBarn Brewery, 2026-12-15)
{
  const { findVesselDetails } = await import('../public/importer/connect.js');
  const conv = { elements: [{ name: 'a', label: 'M_HLT Heat', type: 'pid' }, { name: 'b', label: 'M_HLT Temp', type: 'analogIn' }, { name: 'c', label: 'M_Whirlpool', type: 'digitalOut' },
    { name: 'MP_9_PWM_M~HLT~PV2_MD', label: 'M HLT PV2', type: 'pwmOut', bru: { name: 'M_HLT PV2' } }] };
  const d = findVesselDetails(conv, [{ name: 's', text: 'if HLT herms then' }], [{ key: 'HLT', name: 'HLT' }, { key: 'BK', name: 'Boil Kettle' }]);
  assert.deepEqual(d.HLT.heaters.map(h => h.label), ['M_HLT Heat']); assert.equal(d.HLT.probe.label, 'M_HLT Temp');
  assert.equal(d.HLT.herms, 'none', 'HERMS starts at None'); assert.ok(d.HLT.found.herms, 'a Script mentions it'); assert.equal(d.HLT.outlet, 'low'); assert.equal(d.HLT.motorValve, 'MP_9_PWM_M~HLT~PV2_MD', 'its own motorized valve'); assert.equal(d.HLT.outletValve, 'motor', 'its Drain Valve is the motorized one');
  assert.equal(d.HLT.heat, 'element'); assert.equal(d.BK.heat, 'none'); assert.equal(d.BK.outletValve, 'mballElbow'); assert.equal(d.BK.steam, 'none');
  assert.equal(d.BK.tangential, 'left', 'a whirlpool pump means a tangential inlet on the Boil Kettle'); assert.equal(d.BK.sparge, 'none'); assert.equal(d.BK.tangentialValve, 'mballElbow');
}
// Heated read from the Scripts (OakBarn Brewery, 2026-12-15): a heater the Script runs, or "Light <vessel>" = gas lit by hand
{
  const { findVesselDetails } = await import('../public/importer/connect.js');
  const conv = { elements: [{ name: 'g', type: 'hysteresis', bru: { name: 'MTun GAS Cntl' } }, { name: 'h', type: 'hysteresis', bru: { name: 'HLT Heat' } }] };
  const d = findVesselDetails(conv, [{ name: 's', text: '"MTun GAS Cntl" Enabled = False\n"Info" value = "Light Boil Kettle Now"\n"Hop Text" value = "Boil the hops, then the light goes off"' }],
    [{ key: 'HLT', name: 'HLT' }, { key: 'MLT', name: 'Mash Tun' }, { key: 'BK', name: 'Boil Kettle' }]);
  assert.equal(d.MLT.heat, 'gas', 'MTun found, its gas valve run by the Script');
  assert.equal(d.BK.heat, 'gas'); assert.ok(d.BK.handLit, 'lit by hand: nothing on a Port heats it'); assert.ok(d.BK.found.heatScript); assert.match(d.BK.heatScript, /Light Boil Kettle Now/);
  assert.equal(d.HLT.heat, 'element'); assert.ok(!d.HLT.found.heatScript, 'a name guess is not marked from Script');
  const e = findVesselDetails({ elements: [] }, [{ name: 's', text: '"Hop Text" value = "Boil the hops, then the light goes off"' }], [{ key: 'BK', name: 'Boil Kettle' }]);
  assert.equal(e.BK.heat, 'none', 'light and boil far apart in a long text: not taken');
}
// the item pages (OakBarn Brewery, 2026-11-08): each item on a port has one kind, with first guesses; only known answers are saved
{
  const { itemKind, guessPartDetails, cleanPartDetails, PART_PAGES } = await import('../public/importer/connect.js');
  // the new pages (OakBarn Brewery, 2026-11-08): pH, Pressure, Hydrometers, Volume, Floats and Digital Inputs; their order follows the 2026-12-15 markup
  assert.deepEqual(PART_PAGES.map(p => p.kind), ['pump', 'heater', 'burner', 'igniter', 'probe', 'valve', 'flow', 'pressure', 'hydro', 'volume', 'float', 'ph', 'din', 'fermheat', 'fermcool', 'gchiller', 'fan', 'contactor', 'alight', 'gdo', 'gdi', 'gai', 'gpwm', 'other']);      // + the plain Panel types (2026-12-21); Fans, Contactors, Alarm Lights (Rule 6.63)
  // Ferment Heating and Ferment Cooling (OakBarn Brewery markup, 2026-12-20): a fermentor's heater or cooler gets its page, not Other items
  assert.equal(itemKind({ type: 'digitalOut', name: 'MB_32_DO_COOL_FE', bru: { name: 'Ferm1Cool', display: 'COOL' } }), 'fermcool');
  assert.equal(itemKind({ type: 'digitalOut', subtype: 'element', name: 'MB_33_DO_HEAT_FE', bru: { name: 'Ferm2Heat', display: 'HEAT' } }), 'fermheat');
  assert.equal(itemKind({ type: 'digitalOut', name: 'MB_5_DO_X_FE', bru: { name: 'Out5' } }, 'cool'), 'fermcool');      // a Fermentor Control's cooler
  assert.equal(itemKind({ type: 'digitalOut', name: 'MB_18_DO_Chiller_BH', bru: { name: 'Chiller', display: 'CHILLER' } }), 'other');      // not named for a fermentor
  assert.equal(itemKind({ type: 'digitalOut', name: 'MB_7_DO_P_FE', bru: { name: 'Ferm1 Glycol Pump' } }), 'pump');      // a pump stays a pump
  assert.deepEqual(Object.keys(guessPartDetails({ type: 'hysteresis', bru: { name: 'Ferm1Cool' } }, 'fermcool')).sort(), ['methods', 'primary']);
  // no list may stay "Not sure": every list starts at Pick one… (blank, so it must be picked) and every type list has User defined
  for (const p of PART_PAGES) for (const f of p.fields) if (f.list) { assert.equal(f.list[0][0], '', `${p.kind} ${f.k} starts at Pick one`); assert.ok(!f.list.some(([, n]) => /not sure/i.test(n)), `${p.kind} ${f.k} has no Not sure`); }
  // 2026-12-16 (OakBarn Brewery: "Any DDLB in the Importer should match the one in Skynet"): the Panel's own lists
  const { TEMP_PROBE_KINDS, DIGITAL_INPUT_KINDS } = await import('../public/devicekinds.js');
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'probe').fields[0].list.map(([, w]) => w), ['Choose Probe', ...TEMP_PROBE_KINDS.map(k => k[0])]);
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'din').fields[0].list.slice(1).map(([, w]) => w), DIGITAL_INPUT_KINDS.map(k => k[0]));
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'valve').fields.map(f => f.k), ['valve'], 'only the Panel valve type: no Connection, Size or Voltage');
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'other').fields, []);
  const pump = { type: 'digitalOut', subtype: 'pump', bru: { name: 'M_120VAC Chugger Pump' } };
  assert.equal(itemKind(pump), 'pump');
  // 2026-12-16 (OakBarn Brewery: "If the Pump Type, Pump Power, and Pump Control do not come over to Skynet, remove them"): nothing asked
  assert.deepEqual(guessPartDetails(pump, 'pump'), {});
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'pump').fields, []);
  assert.ok(!PART_PAGES.find(p => p.kind === 'pump').methods && !PART_PAGES.find(p => p.kind === 'burner').methods);
  // 2026-12-19 (OakBarn Brewery: "And a method to change it to a gas valve"): only Comes in as, right of the Port
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'burner').fields.map(f => f.k), ['as'], 'Gas Burners: only Comes in as right of the Port');
  // 2026-12-21 (Rule 6.49): every Comes in as is the one Gas Burner, by its Method; it starts on the way BruControl ran it
  assert.equal(guessPartDetails({ type: 'hysteresis', bru: { name: 'HLT GAS Cntl' } }, 'burner').as, 'hysteresis');
  assert.equal(guessPartDetails({ type: 'pid', bru: { name: 'BK Gas PID' } }, 'burner').as, 'hysteresis', 'no PID for gas: Hysteresis');
  assert.equal(guessPartDetails({ type: 'digitalOut', bru: { name: 'BK Gas' } }, 'burner').as, 'onoff');
  assert.equal(itemKind({ type: 'digitalOut', subtype: 'valve', gasBurner: true, label: 'HLT Fire', bru: { name: 'X' } }), 'burner', 'a Gas Valve stays a Gas Burner whatever its Label');
  assert.equal(PART_PAGES.find(p => p.kind === 'heater').title, 'Electric Temperature Control');
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'heater').fields.map(f => f.k), ['source'], 'no Watts or Volts');
  assert.deepEqual(PART_PAGES.find(p => p.kind === 'float').fields.map(f => f.k), ['contact', 'mount'], 'the Panel Float has no Float type; Fixed or Movable (Rule 6.59)');
  assert.equal(guessPartDetails({ type: 'digitalIn', activeLow: true, bru: { name: 'HLT Float' } }, 'float').contact, 'nc');
  assert.equal(itemKind({ type: 'digitalOut', subtype: 'element', bru: { name: 'HLT Heat' } }), 'heater');
  assert.equal(itemKind({ type: 'temperature', bru: { name: 'HLT Temp' } }), 'probe');
  assert.equal(guessPartDetails({ type: 'temperature', sensor: 'ds18b20' }, 'probe').probe, 'DS18B20 (OneWire, waterproof probe)');
  assert.equal(guessPartDetails({ type: 'temperature', sensor: 'pt100' }, 'probe').probe, 'PT100 RTD (MAX31865 board)');
  assert.equal(itemKind({ type: 'digitalOut', bru: { name: 'M_HLT PV2 valve' } }), 'valve');
  assert.equal(itemKind({ type: 'flowMeter', bru: { name: 'Flow 1' } }), 'flow');
  assert.equal(itemKind({ type: 'analogIn', bru: { name: 'S_FM3 Flow' } }), 'flow', 'an analog flow meter by its name');
  assert.equal(itemKind({ type: 'analogIn', bru: { name: 'S_FM3 Temp' } }), 'probe', 'its temperature is a probe');
  assert.equal(itemKind({ type: 'analogIn', bru: { name: 'S_PH Meter' } }), 'ph');
  assert.equal(itemKind({ type: 'analogIn', bru: { name: 'S_Fermentation PSI' } }), 'pressure');
  assert.equal(itemKind({ type: 'digitalIn', bru: { name: 'HLT Float' } }), 'float');
  assert.equal(itemKind({ type: 'digitalIn', bru: { name: 'Door' } }), 'din');
  assert.equal(itemKind({ type: 'digitalOut', bru: { name: 'Lamp' } }), 'other');
  assert.deepEqual(cleanPartDetails('heater', { watts: '5500', volts: 'ac240', source: 'cool', junk: 1 }), { source: 'cool', methods: ['onoff'], primary: 'onoff' });
  assert.deepEqual(cleanPartDetails('pump', { model: 'nope', methods: ['pwm', 'bad'], primary: 'pwm' }), {});
  assert.deepEqual(cleanPartDetails('probe', { probe: 'user', probeUser: ' My own probe ' }), {}, 'only the Panel\'s own choices');
  assert.deepEqual(cleanPartDetails('probe', { probe: 'PT1000 RTD (MAX31865 board)' }), { probe: 'PT1000 RTD (MAX31865 board)' });
  assert.deepEqual(cleanPartDetails('heater', { methods: ['pwm'], primary: 'pwm', override: ['pwm'] }).override, ['pwm'], 'a method used anyway is recorded');
}

// Minor fixes of 2026-11-08: a pump model made for one voltage fills in its Power; a heater's first column is On/Off Only; Watts optional
{
  const { onePower, methodName, PART_PAGES, guessPartDetails } = await import('../public/importer/connect.js');
  assert.equal(onePower('td5'), 'dc24'); assert.equal(onePower('hbmp20'), 'dc12'); assert.equal(onePower('gf30'), 'dc12');
  assert.equal(onePower('march809dc'), '', '12 or 24 V DC is left to pick'); assert.equal(onePower('chugger'), '', 'AC can be 120 or 240 V');
  assert.equal(methodName('heater', 'onoff'), 'Direct'); assert.equal(methodName('pump', 'onoff'), 'On/Off'); assert.equal(methodName('heater', 'pid'), 'PID');
}

