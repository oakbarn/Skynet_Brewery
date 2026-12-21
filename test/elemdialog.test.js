// Heating Element Add dialog (Fritz, 2026-11-05: "Same with Heating Element but instead of the Electric Kettle, Basic have Vessel
// Device Template and Choose then Build", Rule 18.24, Help 137).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { elementTopic } from '../public/helpmap.js';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /\['heat', 'Heating Element', \[\.\.\.HEAT_ROWS\(\), \['RIMs Tube: \(Skynet Device with Heating Element and Temperature Probe Embedded\)', \.\.\.am\('RIMS tube'\)\.slice\(1\)\],\s*\['Vessel Device Template \(Heating Element and Temperature Probe Embedded\)', \.\.\.VESSEL_ELEMENT\.slice\(1\)\]\]\]/, 'one row per Method, then RIMs Tube and the Vessel Device Template (entry 3)');
assert.match(app, /'Heating Element: ' \+ w, 'element', 'H_Element', \{ heatMethod: k[,} ]/, 'each row is one Heating Element on its Method');
assert.ok(!/\['heat', 'Heating Element',[^\n]*control outputs/.test(app), 'no separate control Devices for heaters (One Port, One Device)');
assert.match(app, /const VESSEL_ELEMENT = \['Vessel Device Template[^']*', 'vesselElement', 'H_Element'\]/);
assert.match(app, /const ELEM_MODELS = \[\['Skynet Heating Element', 'sky'[^\]]*\], \['User Defined Heating Element/, 'step 2 picks the element');
assert.match(app, /if \(pick === 'vesselElement'\) \{[\s\S]{0,200}pickElemVessel\(\)/, 'choose the Vessel first');
assert.match(app, /if \(elemVessel\) return elemVesselBuild\(elemVessel, e\);/, 'then Build');
const build = app.slice(app.indexOf('function elemVesselBuild('), app.indexOf('// ---- Skynet Device Templates'));
assert.match(build, /addTemplateToTab\('vessel', t,/, 'the Vessel copy goes on the Build Tab (Rule 4.1)');
assert.match(build, /installed: true \};\s*g\.heater = e\.name/, 'its Element Placed and linked');
const add = app.slice(app.indexOf('async function newDeviceDialog('), app.indexOf('// ---- Thermowell'));
assert.match(add, /elem = isElemDev\(e\)/);
assert.match(add, /\.\.\.\(elem \? \[\.\.\.ELEM_GRAPHIC_FIELDS\(e, after, true\), \.\.\.ELEM_OVERLAY\(e, after\)/);
const own = app.slice(app.indexOf('const ELEM_GRAPHIC_FIELDS'), app.indexOf('function elemDeviceFields'));
assert.ok(!/cover/i.test(own.replace(/\/\/.*$/gm, '')), 'no Cover on a Heating Element');
assert.match(own, /'orient', null, false, false, \{ tip: T\.eOrient, \.\.\.\(noTap \? \{\} : \{ with: tog \}\)/, 'Orientation and Toggle on one line in its Properties');
assert.match(add, /ELEM_GRAPHIC_FIELDS\(e, after, true\)/, 'no Toggle in the Add box (2026-11-30)');
assert.match(add, /\['heatMethod', 'Primary Heating Method', 'sel', methodChoices\(\)/, 'its Primary Heating Method in the Add box');
assert.match(add, /work\.heatMethod = heatMethodKey\(e\.heatMethod\) \|\| heatMethodKey\(S\.config\.brewDefaults\?\.defHeatMethod\) \|\| 'hysteresis'/, 'Heating Element Defaults, else Hysteresis to start (2026-12-05)');
assert.match(add, /missing === CONFIRM_WHY && wireKey\(work\)/, 'Save asks the Review when only it is left');
assert.match(own, /dbPop: true/, 'Overlay with Database and .API');
assert.match(app, /const isDrillDev = e => isPumpDev\(e\) \|\| isMbvDev\(e\)[^\n]* \|\| isElemDev\(e\)[^\n]*;/);
assert.match(app, /const isElemDev = e => e\?\.type === 'digitalOut' && e\.subtype === 'element' && !e\.kind && !e\.template && !e\.integratedIn;/, 'not a RIMS or Integrated kettle element (Rule 18.10)');
assert.match(app, /if \(isElemDev\(it\)\) return \[\.\.\.elemDeviceFields\(it, item\), \['typeCode', 'Device Type', 'ro'/);
assert.deepEqual(elementTopic({ type: 'digitalOut', subtype: 'element' }), ['heating-element-device-properties']);
assert.deepEqual(elementTopic({ type: 'digitalOut', subtype: 'element', integratedIn: 'x' }), ['skynet-integrated-devices']);
assert.ok(fs.existsSync(new URL('../help/137-heating-element-device-properties.md', import.meta.url)));
console.log('elemdialog tests passed');
// Fritz, 2026-11-05: Heating Element Labels fill in by control mode
{
  const HEAT_MODES = { pid: 'PID', hysteresis: 'HYS', dutyCycle: 'DutyC', deadband: 'DeadB' };
  const { heatMethodCode, startMethod } = await import('../public/heatmethod.js');      // the method it starts with (Rule 6.19)
  const src = app.match(/const heatMode = (e => .*);/)[1];
  const heatMode = eval(src);
  assert.equal(heatMode({ type: 'pid' }), 'PID'); assert.equal(heatMode({ type: 'hysteresis' }), 'HYS');
  assert.equal(heatMode({ type: 'dutyCycle' }), 'DutyC'); assert.equal(heatMode({ type: 'deadband' }), 'DeadB');
  assert.equal(heatMode({ type: 'digitalOut', subtype: 'element' }), ''); assert.equal(heatMode({ type: 'digitalOut', subtype: 'element', heatMethod: 'pid' }), '', 'no method in the Label: hE_1 (its method can change)'); assert.equal(heatMode({ type: 'pwmOut', subtype: 'element' }), 'PWM');
  assert.equal(heatMode({ type: 'digitalOut', subtype: 'pump' }), null); assert.equal(heatMode({ type: 'pid', integratedIn: 'x' }), null);
  assert.match(app, /work\.label = autoLabel\(hm \? 'hE_' \+ hm : 'hE'\)/);
  assert.ok(app.includes("['PWM (0 to 100%)', 'pwm']"), 'the Heating Element list PWM row is a Heating Element on the PWM Method (entry 3)');
  console.log('heating labels tests passed');
}

// The Primary Heating Method's settings on the Add dialog (OakBarn Brewery, 2026-12-04, his Heating Element markup: "When Hysteresis is
// chosen, add the addition attributes for Hysteresis on the Dialog ... add in line below Port")
{
  const { HEAT_SETTINGS } = await import('../public/heatmethod.js');
  const src = app.slice(app.indexOf('const ADD_METHOD_KEY'), app.indexOf("// One method's own dialog"));
  assert.ok(src.includes("showIf: it => (it.heatMethod || 'hysteresis') === k"), 'only the picked method\'s boxes show');
  const save = new Function('HEAT_SETTINGS', 'NEEDS_PROBE', src.slice(0, src.indexOf('\n')) + src.slice(src.indexOf('function addMethodSave')) + '; return addMethodSave;')(HEAT_SETTINGS, ['hysteresis', 'pid', 'deadband', 'precise']);
  const e = {}; save({ heatMethod: 'hysteresis', _hm_hysteresis_target: '152', _hm_hysteresis_onOffset: '1', _hm_hysteresis_onDelay: '', _hm_pid_kp: '5' }, e);
  assert.deepEqual(e, { target: 152, onOffset: -1 }, 'the shown method\'s typed boxes only; a heating Offset has a minus (Rule 6.19)');
  const e2 = {}; save({ heatMethod: 'onoff' }, e2); assert.deepEqual(e2, {}, 'Direct has nothing to set');
  assert.ok(app.includes('...(elem ? addMethodFields() : []),') && app.includes('addMethodSave(work, e); }'), 'on the Add dialog, saved with it');
  assert.ok(app.includes('...(voice ? [voice] : []), ...(hmeth ? [hmeth] : []), ...(ifaceRow ? [ifaceRow] : []), ...(sck ? [sck] : []), ...hmSets, ...(tab ? [tab] : [])'), 'Voice Command, Primary Heating Method, Interface, the SCK Port of a Scale (Rule 6.49), its settings, then Tab');
  console.log('heating method settings on Add tests passed');
}

// The Temperature Probe with the method's settings (OakBarn Brewery, 2026-12-04, Heating Element Properties markup)
{
  assert.ok(app.includes("['_hm_input', 'Temperature Probe', 'sel', temps,") && app.includes("showIf: it => NEEDS_PROBE.includes(it.heatMethod || 'hysteresis')"), 'the probe shows for the methods that read one');
  assert.ok(app.includes("if (NEEDS_PROBE.includes(k) && work._hm_input !== undefined) { if (work._hm_input) e.input = work._hm_input; else delete e.input; }"), 'saved as the Element\'s probe');
  assert.ok(app.includes("work._hm_input = e.input ?? '';") && app.includes('work[ADD_METHOD_KEY(k, key)] = e[key]; }'), 'a saved one shows its probe and settings again');
  console.log('heating method probe tests passed');
}
