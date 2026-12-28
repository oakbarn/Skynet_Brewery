// The Gas Burner Valve of the Setup Interview: built off the real valve, On / Off only, the gas warning, a user_ Label (OakBarn Brewery, 2026-11-30)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAS_VALVE_TYPES, GAS_VALVE_POWER } from '../public/setupinterview.js';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

test('gas valve types come from real valves, each with a power it opens on', () => {
  const powers = GAS_VALVE_POWER.map(([k]) => k);
  // the Gas Burner (Rule 6.49): Solenoid, Thermocouple combination valve (24 VAC or 24 VDC), and the Motorized Gas Ball Valve kept
  assert.deepEqual(GAS_VALVE_TYPES.map(([k]) => k), ['solenoid', 'thermocouple', 'ballValve']);
  assert.match(GAS_VALVE_TYPES[0][1], /Solenoid/); assert.match(GAS_VALVE_TYPES[1][1], /Thermocouple Combination.*24 VAC or 24 VDC/);
  assert.ok(GAS_VALVE_TYPES.some(([, w]) => /Ball Valve/.test(w)));
  for (const [, , p] of GAS_VALVE_TYPES) assert.ok(powers.includes(p), p);
});

test('the Gas Burner: its kind, Igniter and Method from its vessel box, then the warning, user_GV Label', () => {
  assert.match(app, /x\.k === 'burner'\) \{[\s\S]{0,300}burnerFromBox\(e, a, x\.t\)/);
  assert.match(app, /e\.gasValve \? \[\['_gasWarn', POT_GAS_WARNING, 'warn'\]\]/);
  assert.match(app, /it\.gasValve \? \[\['toggle', 'On \/ Off'\]\]/);
  assert.match(app, /'GasValveNew', \.\.\.clone\(PRESETS\.valve\), typeCode: 'Valve_Sgas', gasValve: 'solenoid'/);
  assert.match(app, /autoLabel\(e\.gasValve \? 'user_GV' : 'mBV'\)/);
  assert.match(app, /if \(e\.gasValve\) \{[^}]*e\.tap = 'toggle'/);
});

test('a SAVED Device opens whole with Change: no shortened box, no new As its picture is drawn', () => {
  assert.match(app, /let e = was \? \{ \.\.\.clone\(was\), _ivSaved: true \} : null;/);
  assert.match(app, /if \(ivSaved \|\| ivImported\) confirmed = wireKey\(work\);/);      // an Importer's Port is already wired: no Review (Rule 18.35)
  assert.doesNotMatch(app, /'As its picture is drawn'/);
});

test('interview Devices: Voice Command on every one, a SAVED one keeps its Label and Name and has Change Name (OakBarn Brewery, 2026-11-30)', () => {
  assert.match(app, /\.\.\.\(ivDevice \? \[\['apiName', 'Voice Command', 'text', null, false, false, \{ tip: DB_TIPS\.apiName \}\]\] : \[\]\)/);
  assert.match(app, /e\._ivSaved \? \[\['name', n\(\) \+ 'Name', 'namechg'/);
  assert.match(app, /if \(e\._ivSaved\) Object\.assign\(work, \{ label: e\.label \?\? '', name: e\.name, _ivName: true \}\)/);
  assert.match(app, /obj\._ref \|\| obj\._ivName/);
  assert.match(app, /else if \(ivDevice\) \{[\s\S]{0,200}cleanApiName\(work\.apiName\)/);
  assert.match(app, /Home Assistant knows what kind of item it is and uses its main value/);
});

test('the Probe and Gas Valve type buttons: short, one line, the same width, the rest in Hover Help', () => {
  assert.match(app, /function choose\(title, buttons, current, same = false(, first = 'Choose')?\)/);
  assert.match(app, /PROBE_SHORT = \{ ds18b20: 'One Wire Probe'/);
  // the Probe Types in the Build Tab's own words (OakBarn Brewery, 2026-12-05: "just copy what you would select on the Normal Build Tab")
  assert.match(app, /choose\(`Type of Temperature Probe: \$\{title\}`, tempKinds\(\)\.map\(\(\[k, l, x\]\) => \[l, k, PROBE_SHORT_TIPS\[probeShortKey\(x\)\]\]\), key \|\| undefined, true\)/);
  assert.match(app, /const probeChoices = \(\) => \[\['', CHOOSE_PROBE\], \.\.\.tempKinds\(\)\.map\(\(\[, l\]\) => \[l, l\]\)\];/, 'Choose Probe first, then the Build Tab words');
  assert.ok((app.match(/'sel', probeChoices\(\)/g) || []).length >= 1 && (app.match(/'sel', (\[\.\.\.)?probe4Choices\(w\)/g) || []).length === 2 && app.includes("[['none', 'None'], ...probe4Choices(w)]") && app.includes("'sel', [...probeChoices(), ...PROBE4_MORE]"), 'every Probe Type drop down: the Sparge Probe; Default settings, the vessel box and Build a Vessel with Analog Gauge and External Controlled (2026-12-07); the vessel lists follow its heat (2026-12-08)');
  assert.match(app, /async function askDefaultProbe\(label, box\)[\s\S]{0,500}box\?\.closest\?\.\('\.ivVesselBox'\) \|\| set\) return;/, 'outside the interview: only while the Default is Choose Probe, offered again while unticked (2026-12-27)');
  assert.match(app, /select\[data-k="probeType"\]/);
  const css0 = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
  assert.match(css0, /--hhBg: #fffbe0; --hhInk: #000;/); assert.match(css0, /dialog\.tipDlg \{ background: var\(--hhBg\); color: var\(--hhInk\);/, 'the Help on screen: black on tan, like the Hover Help');
  assert.match(app, /\['gasValve', 'Gas Valve Type', 'sel', GAS_VALVE_TYPES\.map/, 'a drop down on the Burner (Rule 6.49)');
  const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.vdBtns\.vdSame \{ display: grid; grid-template-columns: max-content;/);
  assert.match(css, /\.vdBtns\.vdSame button\.big \{ white-space: nowrap; width: 100%; \}/);
});

test('a 1-Wire circuit made on one interview probe is there for the next one', () => {
  assert.match(app, /S\.config\.devices = ifaces\.map\(i => \(\{ name: i\.name, id: i\.id, board: i\.board, connection: i\.connection, port: i\.port, host: i\.host, \.\.\.\(Array\.isArray\(i\.oneWire\) \? \{ oneWire: clone\(i\.oneWire\), oneWireLast: i\.oneWireLast \} : \{\}\) \}\)\);/);
});

test('External Control on a Peltier or Fermentation Chamber: ticked to start, on the title line, no Interface or Port', () => {
  assert.match(app, /const EXT_KINDS = \['peltier', 'chamber'\];/);
  assert.match(app, /\[\['external', 'External Control', 'bool', null, false, false, \{ tip: EXT_CTL_TIP, inTitle: true \}\]\]/);
  assert.match(app, /const xt = ext && !!w\.external;/);
  assert.match(app, /x\.classList\.toggle\('hidden', xt\)/);
  assert.match(app, /extKind === 'peltier'\) bluePopup\(PELTIER_DB_POP\.title, PELTIER_DB_POP\.lines\)/);
  assert.match(app, /if \(dv\.external\) \{[\s\S]{0,200}type: 'switch'[\s\S]{0,80}confirmation: true/);
});

test('an unfinished Setup Interview opens on its first question not answered', () => {
  assert.match(app, /let at = answered\.size && !ctx\.defaults\?\.setupFinished \? nextOpen\(shownQuestions\(a, ctx\), answered\) : -SETUP_INTRO\.length/);
});

test('Boil Probe is a Vessel Type drop down: the probe in the Brew Kettle; the interview fills it from its vessel', () => {
  assert.match(app, /\[\['probeVessel', 'Vessel Type', 'sel', PROBE_VESSELS/);
  assert.match(app, /const isBoilProbeEl = e => e\?\.type === 'temperature' && e\.probeVessel === 'Brew Kettle';/);
  assert.match(app, /e\.probeVessel = x\.t\[0\] === 'f' \? 'Fermenter' : interviewPot\(a, x\.t\)\.vtype/);
  assert.doesNotMatch(app, /'boilProbe', 'Boil Probe', 'bool'/);
  const eng = fs.readFileSync(new URL('../lib/engine.js', import.meta.url), 'utf8');
  assert.match(eng, /e\.type === 'temperature' && e\.probeVessel === 'Brew Kettle'/);
});

test('a Peltier run by Skynet is built with its Fermentor Control: Peltier Cool and Peltier Heat on the fermentor probe', () => {
  // every way of cooling under Skynet Control, on its Method of Control (2026-12-07): Dead Band adds its Heat Port, on the one probe
  assert.match(app, /const \[ck, hk, word\] = c === 'peltier' \? \['peltier', 'peltierHeat', 'Peltier'\]/);
  assert.match(app, /if \(!cool \|\| cool\.external \|\| !probe \|\| !fermSkyOn\(a, n\)\) continue;/);
  assert.match(app, /const heat = fermDeadBand\(a, n\) \? devs\[`\$\{t\}_\$\{hk\}`\] : null;/);
  assert.match(app, /type: FERM_TYPE, label, workspace: tabOf\(cool, t\), input: probe\.name, heat: heat\?\.name \?\? '', cool: cool\.name, mode: 'auto'/);
});

test('interview probe: no type pop-up when the vessel box picked it; Device Type is a drop down that opens the box again as that type', () => {
  assert.match(app, /let key = ivProbeSwap\?\.key \|\| ivItemProbeKey\(pickedItem\(importPortsClean\(S\.config\.brewDefaults\?\.importPorts\), x\.id\)\); if \(!key\) \{ let pt = ''; try \{ pt = x\.t\[0\] === 'f' \? a\?\.\[`\$\{x\.t\}\$\{x\.k === 'chamberProbe' \? 'ChProbeType' : 'ProbeType'\}`\] \|\| '' : interviewPot\(a, x\.t\)\[x\.k === 'spargeProbe' \? 'spargeProbeType' : 'probeType'\]; \} catch \{ \}/);
  assert.match(app, /l === \(pt \|\| S\.config\.brewDefaults\?\.defProbeType \|\| a\?\.defProbeType\)/, 'none picked: the Default Probe Type, no pop-up');
  assert.match(app, /if \(!key \|\| askType\) \{ key = await choose\(`Type of Temperature Probe: \$\{title\}`/);      // ➕ Add a new asks it again (2026-12-20)
  assert.match(app, /\['_probeKind', 'Device Type', 'sel', tempKinds\(\)\.map/);
  assert.match(app, /\$\('#dlg'\)\.close\('ivKind'\)/);
});

test('interview pump: the Label set in its Manifold box carries into its Set box', () => {
  assert.match(app, /if \(\(ivDevice \|\| e\._labelStart\) && !e\._ivSaved && String\(e\._ivBox\?\.label \?\? ''\)\.trim\(\)\) work\.label = e\._ivBox\.label;/);
});

test('the Welcome sample picker opens only from the Menu', () => {
  assert.match(app, /item\('🍺 Sample Schemas', guard\(openSamples\)/);
  assert.doesNotMatch(app, /if \(!S\.config\.chooseSample\) return;\n  const d = \$\('#sampleDlg'\);/);
});

// The Igniter and the Gas Burner picture (OakBarn Brewery, 2026-12-04, his Igniter Device markup and "where is gas burner image?")
test('the Igniter: its type, its picture group and pictures; the Gas Burner under its vessel', async () => {
  const { SKYNET_PICTURES } = await import('../lib/picgroups.js');
  for (const n of ['Igniter_Flat_Plate_Off.svg', 'Igniter_Flat_Plate_On.svg', 'Igniter_Pilot_Off.svg', 'Igniter_Pilot_On.svg']) {
    assert.equal(SKYNET_PICTURES.get(n.toLowerCase()), 'Other_Equipment', n + ' is a Skynet picture');
    assert.ok(fs.existsSync(new URL('../media/Images/Skynet/Other_Equipment/' + n, import.meta.url)), n + ' is there');
  }
  assert.ok(app.includes("const IGNITER_TYPES = [['flat', 'Electronic (Flat Plate)'], ['pilot', 'Pilot Light'], ['pilotValve', 'Pilot with Valve Control']];"), 'the Igniter Device by its picture (Rule 6.49)');
  assert.ok(app.includes("if (x.k === 'igniter') { e.igniter = 'flat'; [e.imageOff, e.imageOn] = IGNITER_BURNER.flat.pics; }"), 'an Igniter of the interview is Electronic, on the Gas Burner\'s jet (Rule 6.49)');
  assert.ok(app.includes("else if (x.k === 'igniter' && u.burner && !igniterAlone(e)) { e.burnerOf = u.burner.name; u.burner.flameIgniter = e.name; seatIgniter(e, u.burner); }"), 'the Igniter is built into its Burner');
  assert.ok(app.includes("digitalOut: it => [...(it.igniter ? [['igniter', 'Igniter Type', 'sel', IGNITER_TYPES,"), 'Igniter Type on its Properties');
  assert.ok(app.includes("...(e.igniter ? [['igniter', 'Igniter Type', 'sel', IGNITER_TYPES,"), 'and on its Add box');
  assert.ok(app.includes("g === IGNITER_GROUP ? IGNITER_PICS.has(p)") && app.includes("if (ign) groups.unshift([IGNITER_GROUP, 'Igniter']);") && app.includes('let g = ign ? IGNITER_GROUP'), 'the Igniter group, picked to start');
  assert.ok(app.includes("await choose(IGNITER_LEAVE, [['Back', 'back'], ['Change groups', 'change']], 'back', true)) !== 'change') { gs.value = g; return; }"), 'leaving it: one warning, Back or Change groups');
  assert.ok(app.includes("if (x.k === 'burner' && !u.burner) { const bw = BURNER_START; burnerPicsFit(e);") && !app.includes('follow: dv.name'), 'the Gas Burner IS the Burner picture (no picture that follows it, 2026-12-07)');
  assert.ok(!app.includes('and Igniter (${word(POT_IGNITER, w.igniter)}): come in the next update'), 'no longer "next update"');
});

// The Gas Burner, a combo Device like a Vessel Device (OakBarn Brewery, 2026-12-07: "a sort of a combo device like a Vessel"; picked "Fold it
// into the Burner"): its Igniter is built in (.burnerOf), drawn on the jet, moves, sizes and deletes with it, and can't be taken out alone
test('the Gas Burner combo: its Igniter built in', () => {
  assert.ok(app.includes("const burnerOfIg = (e, els = L().elements) => e?.burnerOf && !igniterAlone(e) ? els.find(x => x.name === e.burnerOf && x.gasValve) || null : null;"), 'a Stand Alone Igniter is not built in (2026-12-08)');
  assert.ok(app.includes('if (burnerOfIg(o)) continue;') && app.includes('const ig = burnerIgniter(o); if (ig && ig.workspace === w.name) ws.append(buildEl(ig));'), 'drawn just above its Burner, not on its own');
  assert.ok(app.includes("if (bHost) { item = bHost; sel = { kind: 'el', id: bHost.name };"), 'a drag on the Igniter moves the Burner');
  assert.ok(app.includes('if (de.gasValve) seatIgniterNode(de);') && app.includes('if (drag.item.gasValve) seatIgniterNode(drag.item);'), 'it goes with the Burner while moved or resized');
  assert.ok(app.includes("is built into the Burner ${bHost.label || bHost.name}, so it can't be taken out of it."), 'not deleted alone');
  assert.ok(app.includes('!(item.gasValve && e.burnerOf === item.name)'), 'deleted with its Burner');
  assert.equal((app.match(/seatIgniters\(draft\)/g) || []).length, 3, 'Edit layout open, the build and Save layout'); assert.ok(app.includes('  seatIgniters(L());'), 'and every Tab drawn');
  assert.ok(app.includes('[e.imageOff, e.imageOn] = burnerPicsOf(e);'), 'a new Gas Burner shows the Burner by its kind and Igniter');
});

// An Elbow or Tee flips and turns in its Properties too (OakBarn Brewery, 2026-12-08: "Need to be able to flip both Horizontal and Vertical
// so I can set orientation almost any way. For Tees, the same."; Rule 5.5)
test('an Elbow or Tee: Flip Horizontal, Flip Vertical and Rotate in its Properties', () => {
  assert.ok(app.includes("['name', 'Name', 'text'], ...PLAIN_FLIPS(it), ...(isSightGlass(it)"), 'on the plain TC Pipe Fittings Widget box');
  assert.ok(app.includes("const PLAIN_FLIPS = it => isCapOnly(it) ? [] : isUprightFit(it) ? [['flipH', 'Flip Horizontal'"), 'no End Cap; a Priming Tee Flip Horizontal only');
  assert.ok(app.includes("if (isUnit(item) && before && ['rot', 'flipH', 'flipV'].some(k => String(item[k] || '') !== String(before[k] || ''))) { renderWs(); letGoBentEnds(); }"), 'a pipe end it no longer meets lets go');
});

// A valve dropped on a pipe cuts the pipe nearest its IPs, not the one nearest the middle of its box (OakBarn Brewery, 2026-12-08: "Place
// Valve Here but jumps to" the pipe above; Rule 5.26)
test('a valve dropped between two pipes goes on the pipe at its IPs', () => {
  assert.ok(app.includes('const mid = [(ports[0].c[0] + ports[1].c[0]) / 2, (ports[0].c[1] + ports[1].c[1]) / 2];'));
  assert.ok(!app.includes('const mid = [box.x + box.w / 2, box.y + box.h / 2];'));
  assert.ok(app.includes('if (why && (!best || why.d < best.d)) best = null;'), 'the pipe at its IPs too short: it says so, never jumps to another pipe (2026-12-08)');
});

// the vessel readouts the interview builds show their Label on top, as the 3 Vessel sample's do (OakBarn Brewery, 2026-12-08)
test('vessel readouts: Label shown, like the sample', () => {
  assert.ok(app.includes("probe: { w: 170, h: 74, look: 'lcd', hideName: false } };"));
  assert.ok(app.includes("if (e.vpKind === 'element' || e.type === 'temperature') e.hideName = false;"));
});

// a vessel's readouts are never under its own Sight Glass (OakBarn Brewery, 2026-12-08; Rule 1.29)
test('the fittings on a vessel are drawn under its built-in parts', () => {
  assert.ok(app.includes("[...run(layerStack(vesselParts(src, o))), ...stack.filter(f => onV(f) && f.onVessel === o.id), o]"));
});

// Layer zero: Temperature readouts and Heater controls always on top (OakBarn Brewery, 2026-12-08; Rule 1.29)
test('Temperature readouts and Heater controls are always on top, in a Top Layer of their own', () => {
  assert.ok(app.includes("return isTopReadout(item) ? layerStack(topItems(src, wsName)) : v ? layerStack(vesselParts(src, v)) : layerStack(regItems(src, wsName)); };"), 'numbered only among themselves');
  assert.ok(app.includes("['layer', top ? 'Top Layer' : inV ? 'Vessel Layer' : 'Layer Order'"), 'its Properties row');
  assert.ok(app.includes("const isTopReadout = o => !!o && !o.kind && (o.type === 'temperature' || o.subtype === 'element') && (['lcd', 'led', 'dark', 'dial', 'bar'].includes(o.look) || (!o.imageOff && !o.image));      // a readout look wins over its picture (a vessel's Heater has both)"));
  assert.ok(app.includes('for (const o of alwaysTop(withParts(L(), runStack(layerStack(tabItems(L(), w.name, gTab))), runStack)).reverse()) {'));
});

// Voice Command same as Label ticked: no "Voice Command is blank" warning (OakBarn Brewery, 2026-12-08, his Thermowell picture)
test('no blank Voice Command warning when it is the Label', () => {
  assert.ok(app.includes("...(cleanApiName(it.apiName) || (it._apiSame && cleanApiName(it.label)) ? [] : [['_apiw',"));
});
