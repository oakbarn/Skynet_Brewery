// Probe Calibration (Rule 6.61, Help 272): node --no-warnings test/probecal.test.js
// OakBarn Brewery, 2026-12-30: "add the calibration steps in Skynet Panel Hamburger Menu and a Process to do it with ICE Bath and Boiling
// water or a Certified Thermometer"; "That calibration add a corrections to a probe"; "setting your true elevation and getting the current
// pressure from the nearest airport in Skynet gives a much more accurate test for boiling water".
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile, KEYWORDS } from '../lib/engine.js'; import { Control } from '../lib/control.js';
import { temperatureFrom } from '../lib/sensors.js';
import { PROCESS_WORDS } from '../public/names.js'; import { COMMANDS } from '../public/colorize.js'; import { SKYNET_SPECIAL } from '../public/procinsert.js';
import { probeAway } from '../public/movableprobe.js';
import { stationPressure, boilC } from '../public/boilpoint.js';
import { menuTopic } from '../public/helpmap.js';
import { CAL_PROCESS, CAL_PROCESS_TEXT, CALIBRATING, lineOf, plainRead, shownFor, newCorrection, farOff, corrText, putBack, probeBusy, boilWords, blockingLayers } from '../public/probecal.js';

const near = (a, b, d = 0.01, m = '') => assert.ok(Math.abs(a - b) <= d, `${m} ${a} is not ${b}`);

// --- the straight line is the same as the Brain's own two-point + offset (lib/sensors.js)
{
  const p = { units: '°F', calLowRead: 33, calLowTrue: 32, calHighRead: 211, calHighTrue: 209.3, offset: 0.2 };
  for (const f of [33, 100, 152.4, 211]) near(shownFor(p, f), temperatureFrom(p, 'T', f), 1e-9, 'same as the Brain');
  near(plainRead(p, temperatureFrom(p, 'T', 150)), 150, 1e-9, 'back to the plain reading');
  assert.deepEqual(lineOf({}), { a: 1, b: 0 });
  near(plainRead({ offset: -1.5 }, 60), 61.5, 1e-9);
  // More calibrations that are straight lines are worked back through; a Lookup Table is not
  const q = { units: '°F', calibrations: [{ type: 'offset', offset: -2 }, { type: 'multiplier', multiplier: 1.01 }] };
  near(shownFor(q, 100), (100 - 2) * 1.01, 1e-9); near(plainRead(q, (100 - 2) * 1.01), 100, 1e-9);
  assert.deepEqual(blockingLayers([{ type: 'lookupTable' }, { type: 'offset' }, { type: 'floor', enabled: false }]), ['lookupTable']);
}

// --- the new correction: two points fix the slope; one point keeps the other one; offset folded in (0)
{
  const p = { units: '°F', offset: 0.5 };
  const both = newCorrection(p, [{ read: 33, truth: 32 }, { read: 211, truth: 209.3 }]);
  assert.deepEqual(both.fields, { offset: 0, calLowRead: 33, calLowTrue: 32, calHighRead: 211, calHighTrue: 209.3 });
  const after = { ...p, ...both.fields };
  near(shownFor(after, 33), 32); near(shownFor(after, 211), 209.3);
  const ice = newCorrection({ ...after }, [{ read: 32.6, truth: 32 }]);
  assert.equal(ice.fields.calLowRead, 32.6); assert.equal(ice.fields.calHighRead, 211, 'an ice bath alone keeps the boil point it had');
  const thermo = newCorrection({ units: '°C' }, [{ read: 66.1, truth: 65.4 }]);
  assert.equal(thermo.fields.calHighTrue, 65.4, 'a thermometer point at mash heat is the high point');
  assert.equal(thermo.fields.calLowRead, '');
  // with More calibrations after it, the truth kept is the one before them, so the probe shows the truth in the end
  const q = { units: '°F', calibrations: [{ type: 'offset', offset: -2 }] };
  const qc = newCorrection(q, [{ read: 35, truth: 32 }]);
  near(shownFor({ ...q, ...qc.fields }, 35), 32);
}

// --- a probe far off is not corrected without asking; a good one is
{
  const p = { units: '°F' };
  assert.equal(farOff(p, [{ read: 33.1, truth: 32 }], newCorrection(p, [{ read: 33.1, truth: 32 }]).fields), '');
  assert.match(farOff(p, [{ read: 38, truth: 32 }], {}), /reads 6 °F high .*probably faulty, in the wrong place or wired wrong/);
  assert.match(farOff({ units: '°C' }, [{ read: -3, truth: 0 }], {}), /reads 3 °C low/);
  const f = newCorrection(p, [{ read: 33, truth: 32 }, { read: 190, truth: 209 }]).fields;
  assert.match(farOff(p, [{ read: 33, truth: 32 }], f), /off by 13 %/);
}

// --- the way back, both ways
{
  const p = { calLowRead: 33, calLowTrue: 32, calAt: 'B', calPrev: { offset: 1, calLowRead: '', calLowTrue: '', calHighRead: '', calHighTrue: '', at: 'A' } };
  assert.equal(putBack(p), true);
  assert.equal(p.offset, 1); assert.equal(p.calLowRead, undefined); assert.equal(p.calAt, 'A');
  assert.equal(p.calPrev.calLowRead, 33, 'the one taken off is kept, so it can be put back again');
  putBack(p); assert.equal(p.calLowRead, 33); assert.equal(p.offset, undefined);
  assert.equal(putBack({}), false);
  assert.equal(corrText({ units: '°F', calLowRead: 33, calLowTrue: 32, offset: -0.5 }), 'low 33 → 32 °F, offset -0.5 °F');
  assert.equal(corrText({}), 'none');
}

// --- what uses the probe: a heater On by it, a heater following it, another running Process that names it (not in a comment)
{
  const p = { name: 'MT_Probe' }, els = [p, { name: 'MT_Heat', input: 'MT_Probe', label: 'Mash Heat' }, { name: 'HLT_Heat', follow: 'mt_probe' }, { name: 'X', input: 'Other' }];
  assert.deepEqual(probeBusy(p, els, n => n === 'MT_Heat', []), ['Mash Heat']);
  assert.deepEqual(probeBusy(p, els, () => true, []), ['Mash Heat', 'HLT_Heat']);
  assert.deepEqual(probeBusy(p, els, () => false, [{ name: 'Mash', text: 'wait MT_Probe > 150' }, { name: 'Note', text: '// MT_Probe' }, { name: 'Y', text: 'MT_Probe2 = 1' }, { name: CAL_PROCESS, text: 'MT_Probe' }]), ['the Process Mash']);
}

// --- the boil point: the airport's sea-level pressure taken to YOUR Elevation, once (not 212 °F, not counted twice)
{
  const hpa = stationPressure(1013.25, 1609.3);      // a mile up, standard day
  near(boilC(hpa), 94.7, 0.1, 'a mile up (Denver) water boils near 94.7 °C (202.4 °F)');
  near(stationPressure(1013.25, 0), 1013.25, 1e-6, 'at sea level the airport\'s number is the pressure');
  const b = boilWords({ boilC: 94.9, source: 'airport', station: { id: 'KDEN' }, settings: { airport: 'KDEN', elevationM: 1609.3, elevationAuto: false } }, '°F');
  assert.equal(b.truth, 202.8);
  assert.match(b.words, /Water boils at 202\.8 °F here now, from KDEN's air pressure now, taken to your Elevation \(5,280 ft\)/);
  assert.deepEqual(b.notes, []);
  assert.match(boilWords({ boilC: 100, source: 'airport', settings: { elevationM: 10, elevationAuto: true } }, '°C').notes[0], /Your Elevation is the airport's. Type your brewery's own Elevation/);
  assert.match(boilWords({ boilC: 100, source: 'standard', settings: { elevationM: 0 } }, '°F').words, /standard air at your Elevation \(0 ft\): no airport report now/);
  const none = boilWords({ boilC: 100, source: 'standard', settings: { elevationM: null } }, '°F');
  assert.match(none.words, /at sea level \(no Elevation set yet\)/); assert.match(none.notes[0], /Type your brewery's Elevation and your airport/);
}

// --- the command is known everywhere a command is listed; the Menu tab, its Help and its Rule
assert.ok(KEYWORDS.has('calibrate_probe') && PROCESS_WORDS.has('calibrate_probe') && COMMANDS.includes('calibrate_probe') && SKYNET_SPECIAL.includes('calibrate_probe'));
for (const f of ['docs/Process_Skynet_Commands.md', 'docs/Skynet_Process_Notepad++.xml', 'help/22-process-language.md', 'help/fr/22-process-language.md', 'help/272-probe-calibration.md', 'help/fr/272-probe-calibration.md'])
  assert.match(fs.readFileSync(f, 'utf8'), /calibrate_probe/, f);
assert.equal(compile('calibrate_probe').stmts[0].op, 'calprobe');
assert.equal(compile('calibrate_probe MT_Probe, "Both"').stmts[0].way, 'both');
assert.match(compile('calibrate_probe MT_Probe, "hot"').errors[0]?.msg ?? '', /the way is one of "ice", "boil", "both", "thermometer"/);
assert.equal(compile(CAL_PROCESS_TEXT).errors.length, 0, 'the Process Probe_Calibrate compiles');
const app = fs.readFileSync('public/app.js', 'utf8');
assert.match(app, /key: 'probecal', title: 'Probe Calibration'/, 'the ☰ Menu tab');
assert.deepEqual(menuTopic('probecal', 'Probe Calibration'), ['probe-calibration']);
assert.match(fs.readFileSync('docs/Skynet_Rules.md', 'utf8'), /^6\.61 \*\*Probe Calibration\*\*/m);

// --- the Brain: the whole calibration, ice then boiling water
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skcal-'));
fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [
  { name: 'MT_Probe', type: 'temperature', label: 'Mash Probe', units: '°F', offset: 0.5 },
  { name: 'MT_Heat', type: 'hysteresis', input: 'MT_Probe', target: 150, onOffset: -1 }] }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const ctl = new Control(store);
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
eng.calSteady = { secs: 0.3, bandF: 0.2, maxSecs: 3 };
eng.boilInfo = () => ({ boilC: (209.3 - 32) * 5 / 9, source: 'airport', station: { id: 'KXYZ' }, settings: { airport: 'KXYZ', elevationM: 500, elevationAuto: false } });
const out = []; let asks = [];
eng.on('print', p => out.push(String(p.text))); eng.on('valves', l => { asks = l; });
const wait = ms => new Promise(res => setTimeout(res, ms));
const answer = async (re, ans, proc = CAL_PROCESS) => {
  for (let i = 0; i < 60; i++) { const a = eng.valveAsks.get('ask:' + proc); if (a && re.test(a.label)) { Object.assign(a, { answer: ans, done: true }); await wait(150); return a; } await wait(50); }
  assert.fail(`no ask like ${re}; asks: ${asks.map(a => a.label).join(' | ')}`);
};
// ice water: it shows 33.5 (with its offset 0.5), so its plain reading is 33
store.setProp('MT_Probe', 'value', 33.5, 'test');
const r = eng.startCalibration('MT_Probe');
assert.notEqual(r?.ok, false);
assert.ok(fs.existsSync(path.join(d, 'scripts', CAL_PROCESS + '.txt')), 'Probe_Calibrate is made the first time');
const how = await answer(/How do you want to calibrate Mash Probe\?/, 'both');
assert.ok(how.choices.some(c => c[1] === 'thermometer') && how.title === '🌡 Probe Calibration');
await answer(/Ice bath for Mash Probe: .*The truth is 32 °F \(0 °C\)/s, 'done');
// while it is in the ice, the Mash heater gets no reading: it stays Off even when turned On
assert.ok(CALIBRATING.has('MT_Probe') && probeAway(store.get('MT_Probe'), 'MT_Heat'));
store.setProp('MT_Heat', 'enabled', true, 'test'); ctl.tick(Date.now());
assert.equal(store.getProp('MT_Heat', 'state'), false, 'Off while the probe is in the ice bath');
store.setProp('MT_Heat', 'enabled', false, 'test');
await wait(700);
store.setProp('MT_Probe', 'value', 211.5, 'test');
const boil = await answer(/Boiling water for Mash Probe/, 'done');
assert.match(boil.label, /Water boils at 209\.3 °F here now, from KXYZ's air pressure now, taken to your Elevation \(1,640 ft\)/);
await wait(700);
const cmp = await answer(/the old and the new correction/, 'save');
assert.match(cmp.label, /Now: offset \+0\.5 °F\nNew: low 33 → 32 °F, high 211 → 209\.3 °F/);
assert.match(cmp.label, /In the ice bath: shows 33\.5 °F now, 32 °F with the new correction/);
await wait(200);
const p = store.get('MT_Probe');
assert.deepEqual([p.calLowRead, p.calLowTrue, p.calHighRead, p.calHighTrue, p.offset], [33, 32, 211, 209.3, undefined]);
assert.equal(p.calPrev.offset, 0.5, 'the old correction is kept for ↩ Put back');
near(temperatureFrom(p, 'T', 211), 209.3, 1e-9, 'the Brain now shows the boil point');
assert.equal(JSON.parse(fs.readFileSync(path.join(d, 'c.json'), 'utf8')).elements[0].calHighTrue, 209.3, 'saved in the Schema');
assert.ok(!CALIBRATING.has('MT_Probe'), 'done: the heater works by it again');
// ↩ Put back
assert.match(eng.undoCalibration('MT_Probe').now, /offset \+0\.5 °F/);
assert.equal(store.get('MT_Probe').calLowRead, undefined);
eng.undoCalibration('MT_Probe'); assert.equal(store.get('MT_Probe').calLowRead, 33, 'and back again');

// --- far off: told, and not saved unless Save anyway
store.setProp('MT_Probe', 'value', 40, 'test');
eng.startCalibration('MT_Probe');
await answer(/How do you want/, 'ice'); await answer(/Ice bath/, 'done'); await wait(700);
const far = await answer(/probably faulty, in the wrong place or wired wrong/, 'no');
assert.ok(far.bad, 'a red pop-up');
await wait(200);
assert.equal(store.get('MT_Probe').calLowRead, 33, 'nothing changed');

// --- a heater On by the probe: not started, nothing changed
store.setProp('MT_Heat', 'enabled', true, 'test');
eng.startCalibration('MT_Probe');
await answer(/Mash Probe is in use now by MT_Heat\. Calibrate it when that is done or Off\. Nothing was changed\./, 'ok');
assert.ok(out.some(t => /not started: in use by MT_Heat/.test(t)));
store.setProp('MT_Heat', 'enabled', false, 'test');

// --- a certified thermometer: the typed number is the truth
store.setProp('MT_Probe', 'value', 150, 'test');
const plain150 = plainRead(store.get('MT_Probe'), 150);
fs.writeFileSync(path.join(d, 'scripts', 'th.txt'), 'calibrate_probe MT_Probe, "thermometer"\n');
eng.start('th');
await answer(/Certified thermometer for Mash Probe/, 'done', 'th'); await wait(700);
await answer(/reads a steady 150 °F\. Type what the certified thermometer reads now/, '149.2', 'th');
await answer(/the old and the new correction/, 'save', 'th'); await wait(200);
near(temperatureFrom(store.get('MT_Probe'), 'T', plain150), 149.2, 0.02, 'it now shows what the thermometer read');
assert.equal(store.get('MT_Probe').calLowRead, 33, 'the ice point it had is kept');

eng.stopAll?.();
fs.rmSync(d, { recursive: true, force: true });
console.log('probecal ok');
process.exit(0);
