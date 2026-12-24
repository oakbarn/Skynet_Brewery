// Movable Temperature Probes (Rule 6.58, Help 265): node --no-warnings test/movableprobe.test.js
// OakBarn Brewery, 2026-12-24: "Moveable rule. I move the Sparge Return to the Plate Outlet"; "we could allow a couple ... an HLT is never
// finished"; "You could move one in a sparge arm"; "it is up to the user to make sure that it is possible and safe to do so".
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile, KEYWORDS } from '../lib/engine.js'; import { Control } from '../lib/control.js';
import { PROCESS_WORDS } from '../public/names.js'; import { COMMANDS } from '../public/colorize.js'; import { SKYNET_SPECIAL } from '../public/procinsert.js';
import { isMovable, probePlaces, placeNow, probeAway, movableProblem, movesDue, MOVABLE_MAX, MOVE_WHEN } from '../public/movableprobe.js';

const probe = (o = {}) => ({ name: 'MT_Probe', type: 'temperature', movable: true, probeVessel: 'Mash Tun', place1: 'Mash Tun', placeUse1: 'MT_Heat',
  placeWhen1: 'rs:Mash:start', place2: 'Sparge Arm', placeWhen2: 'sec:Transfer_Sparge_Water', place3: 'Plate Chiller', placeWhen3: 'rs:Whirlpool and Chill:start', ...o });

// --- the places, where it is now, and who it is away from
{
  const p = probe();
  assert.deepEqual(probePlaces(p).map(x => x.name), ['Mash Tun', 'Sparge Arm', 'Plate Chiller']);
  assert.equal(placeNow(p), 'Mash Tun', 'none saved: Place 1, where it normally is');
  assert.equal(placeNow({ ...p, placeNow: 'gone' }), 'Mash Tun', 'a place no longer on the list: Place 1');
  assert.equal(probeAway(p, 'MT_Heat'), false);
  assert.equal(probeAway({ ...p, placeNow: 'sparge arm' }, 'MT_Heat'), true, 'moved: what heats by it in the Mash Tun gets no reading');
  assert.equal(probeAway({ ...p, placeNow: 'Plate Chiller' }, 'Other'), true, 'a Device no place names uses Place 1');
  assert.equal(probeAway({ ...p, movable: false, placeNow: 'Plate Chiller' }, 'MT_Heat'), false, 'not Movable: never away');
  assert.equal(isMovable({ ...p, probeVessel: 'HLT' }), false, 'an HLT probe is never Movable');
}

// --- the limits: at most 2, never an HLT, Place 1 needed
{
  assert.equal(MOVABLE_MAX, 2);
  const a = probe({ name: 'A' }), b = probe({ name: 'B' }), c = probe({ name: 'C', label: 'Third' });
  assert.equal(movableProblem([a, b], b), '');
  assert.match(movableProblem([a, b, c], c), /Only 2 probes can be Movable/);
  assert.match(movableProblem([], probe({ probeVessel: 'HLT' })), /HLT probe is never Movable/);
  assert.match(movableProblem([], probe({ place1: '', place2: '', place3: '' })), /write at least Place 1/);
  assert.equal(movableProblem([a, b, c], { ...c, movable: false }), '', 'not ticked: nothing to check');
}

// --- Brew Day asks a move only at its step, and only when the probe is not there yet
{
  const p = probe();
  assert.deepEqual(movesDue([p], 'rs:Mash:start'), [], 'already in the Mash Tun');
  assert.deepEqual(movesDue([p], 'sec:Transfer_Sparge_Water').map(m => m.place), ['Sparge Arm']);
  assert.deepEqual(movesDue([p], 'sec:transfer sparge water').map(m => m.place), ['Sparge Arm'], 'any capitals, _ or space');
  assert.deepEqual(movesDue([{ ...p, placeNow: 'Sparge Arm' }], 'rs:Whirlpool and Chill:start').map(m => m.place), ['Plate Chiller']);
  assert.ok(MOVE_WHEN.some(([k]) => k === 'sec:Transfer_Sparge_Water'));
}

// --- the Setup Interview's Movable tick: kept on the vessel's box, never on an HLT's, the probe built Movable with its Home Place
{
  const { VESSEL_BOX_KEYS, vesselBoxClean } = await import('../public/setupinterview.js');
  const { canTickMovable, movableFromInterview } = await import('../public/movableprobe.js');
  assert.ok(VESSEL_BOX_KEYS.includes('probeMove') && VESSEL_BOX_KEYS.includes('spargeProbeMove'));
  assert.deepEqual(vesselBoxClean({ probeMove: true, spargeProbeMove: false }), { probeMove: true, spargeProbeMove: false });
  assert.equal(canTickMovable('HLT'), false); assert.equal(canTickMovable('Mash Tun'), true);
  assert.deepEqual(movableFromInterview('Mash Tun', false), { movable: true, place1: 'Mash Tun', placeNow: 'Mash Tun' });
  assert.equal(movableFromInterview('Mash Tun', true).place1, 'Mash Tun Sparge Return');
  const app = fs.readFileSync('public/app.js', 'utf8');
  assert.match(app, /canTickMovable\(w\.vtype\) \? \['probeMove', 'Movable', 'bool'/, 'the tick beside 4. Probe Type');
  assert.match(app, /canTickMovable\(w\.vtype\) \? \['spargeProbeMove', 'Movable', 'bool'/, 'the tick beside 11C. Sparge Probe');
  assert.match(app, /\(probeMove\|spargeProbeMove\)\$\/\.test\(t\.dataset\?\.k/, 'ticked: the one caution');
}

// --- the command is known everywhere a command is listed
assert.ok(KEYWORDS.has('move_probe') && PROCESS_WORDS.has('move_probe') && COMMANDS.includes('move_probe') && SKYNET_SPECIAL.includes('move_probe'));
for (const f of ['docs/Process_Skynet_Commands.md', 'docs/Skynet_Process_Notepad++.xml', 'help/22-process-language.md', 'help/fr/22-process-language.md', 'help/265-movable-temperature-probes.md', 'help/fr/265-movable-temperature-probes.md'])
  assert.match(fs.readFileSync(f, 'utf8'), /move_probe/, f);
assert.ok(compile('move_probe MT_Probe, "Sparge Arm"').stmts.some(s => s.op === 'moveprobe' && s.name === 'MT_Probe'));
assert.match(compile('move_probe MT_Probe').errors[0]?.msg ?? '', /needs the probe and the place/);
assert.match(fs.readFileSync('docs/Skynet_Rules.md', 'utf8'), /^6\.58 \*\*Movable Temperature Probes\*\*/m);

// --- the Brain: a Hysteresis heater on a probe that was moved away stays Off, whoever turns it On; back home it heats again
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skmp-'));
fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [
  { name: 'BD', type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Brew Day', processAlarms: true },
  probe({ label: 'Mash Probe' }),
  { name: 'MT_Heat', type: 'hysteresis', input: 'MT_Probe', target: 150, onOffset: -1, enabled: true },
  { name: 'FV_Heat', type: 'hysteresis', input: 'MT_Probe', target: 150, onOffset: -1, enabled: true }] }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const ctl = new Control(store);
store.setProp('MT_Probe', 'value', 140, 'test');
store.setProp('MT_Heat', 'enabled', true, 'test');
ctl.tick(Date.now());
assert.equal(store.getProp('MT_Heat', 'state'), true, 'in its place: it heats');
store.get('MT_Probe').placeNow = 'Plate Chiller';
store.setProp('MT_Heat', 'enabled', true, 'test');
ctl.tick(Date.now() + 1000);
assert.equal(store.getProp('MT_Heat', 'state'), false, 'the probe is in the Plate Chiller outlet: Off, even though Enabled');
store.get('MT_Probe').placeNow = 'Mash Tun';
ctl.tick(Date.now() + 2000);
assert.equal(store.getProp('MT_Heat', 'state'), true, 'back in the Mash Tun: it heats again');

// --- the Process: move_probe asks, waits, names what stays Off; Moved saves the place; already there: nothing asked
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
const out = []; let asks = [];
eng.on('print', p => out.push(String(p.text))); eng.on('valves', l => { asks = l; });
const wait = ms => new Promise(res => setTimeout(res, ms));
fs.writeFileSync(path.join(d, 'scripts', 'mv.txt'), 'move_probe MT_Probe, "sparge arm"\nprint "after"\nmove_probe MT_Probe, "Sparge Arm"\nprint "again"\n');
eng.start('mv'); await wait(300);
const a = asks.find(x => x.ask && /Move the probe Mash Probe from Mash Tun to Sparge Arm/.test(x.label));
assert.ok(a, 'the move is asked');
assert.match(a.label, /MT_Heat, FV_Heat read it in Mash Tun: Off until the probe is back/);
assert.match(a.label, /You are responsible for making sure it can be moved, and that it is safe to move it/);
assert.ok(!out.includes('after'), 'it waits');
Object.assign(eng.valveAsks.get('ask:mv'), { answer: 'moved', done: true }); await wait(400);
assert.ok(out.includes('after') && out.includes('again'), 'Moved: on; the second line asks nothing');
assert.equal(store.get('MT_Probe').placeNow, 'Sparge Arm');
assert.equal(JSON.parse(fs.readFileSync(path.join(d, 'c.json'), 'utf8')).elements.find(e => e.name === 'MT_Probe').placeNow, 'Sparge Arm', 'saved in the Schema');
// Not moved leaves it where it is
fs.writeFileSync(path.join(d, 'scripts', 'mv2.txt'), 'move_probe MT_Probe, "Plate Chiller"\nprint "done2"\n');
eng.start('mv2'); await wait(300);
Object.assign(eng.valveAsks.get('ask:mv2'), { answer: 'stay', done: true }); await wait(400);
assert.equal(store.get('MT_Probe').placeNow, 'Sparge Arm');
assert.ok(out.some(t => /was not moved: it is still in Sparge Arm/.test(t)));
// Brew Day: recipe_steps "Whirlpool and Chill", "start" asks the move picked for it
fs.writeFileSync(path.join(d, 'scripts', 'bd.txt'), 'recipe_steps "Whirlpool and Chill", "start"\nprint "chill"\n');
eng.start('bd'); await wait(300);
assert.ok(asks.some(x => x.ask && /from Sparge Arm to Plate Chiller/.test(x.label)), 'Brew Day asks the move at its step');
Object.assign(eng.valveAsks.get('ask:bd'), { answer: 'moved', done: true }); await wait(400);
assert.equal(store.get('MT_Probe').placeNow, 'Plate Chiller');
// --- only the pop-up answers a move: tapping the Alarm Off, or Done by voice or MQTT, does not end it (both directions)
const bdAlarmOff = async (name) => {      // the brewer taps the Brew Day Alarm Off while the move is showing
  await wait(50); store.setProp('BD', 'active', false, 'ui'); await wait(400);
  return eng.valveAsks.get('ask:' + name);
};
// back home: MT_Heat would heat by it again in the Mash Tun
fs.writeFileSync(path.join(d, 'scripts', 'home.txt'), 'move_probe MT_Probe, "Mash Tun"\nprint "home"\n');
eng.start('home'); await wait(300);
const h = eng.valveAsks.get('ask:home');
assert.ok(h && h.both && h.alarms?.includes('BD'), 'the move shows on the Brew Day Alarm and has its pop-up');
assert.match(h.label, /MT_Heat, FV_Heat will heat or cool by it again in Mash Tun: press Moved only when it is in\. Tapping the Alarm Off leaves it in Plate Chiller/);
assert.equal(await bdAlarmOff('home'), h, 'Alarm tapped Off: the move is still asked');
assert.match(eng.pressDone(), /no pop-up with a Done button/, 'Done by voice or MQTT does not answer a move');
assert.ok(!out.includes('home') && store.get('MT_Probe').placeNow === 'Plate Chiller', 'not moved yet: MT_Heat stays Off');
// the ask ends with no answer (as if a tap ever ended it): a move that lets a heater run again leaves the probe where it was
h.done = true; await wait(400);
assert.equal(store.get('MT_Probe').placeNow, 'Plate Chiller', 'no answer: still in the Plate Chiller, nothing heats by it');
assert.ok(out.some(t => /was not moved: it is still in Plate Chiller \(only Moved lets MT_Heat, FV_Heat run by it again/.test(t)));
store.setProp('MT_Heat', 'enabled', true, 'test'); ctl.tick(Date.now() + 3000);
assert.equal(store.getProp('MT_Heat', 'state'), false, 'MT_Heat still Off');
// Moved pressed: home, and it heats again
fs.writeFileSync(path.join(d, 'scripts', 'home2.txt'), 'move_probe MT_Probe, "Mash Tun"\n');
eng.start('home2'); await wait(300);
Object.assign(eng.valveAsks.get('ask:home2'), { answer: 'moved', done: true }); await wait(400);
assert.equal(store.get('MT_Probe').placeNow, 'Mash Tun');
ctl.tick(Date.now() + 4000);
assert.equal(store.getProp('MT_Heat', 'state'), true, 'Moved: back home, it heats again');
// away from home: turns MT_Heat Off; the Alarm tap does not end it either; no answer counts as Moved (the safe side)
fs.writeFileSync(path.join(d, 'scripts', 'away.txt'), 'move_probe MT_Probe, "Sparge Arm"\n');
eng.start('away'); await wait(300);
const w = eng.valveAsks.get('ask:away');
assert.doesNotMatch(w.label, /will heat or cool by it again/);
assert.equal(await bdAlarmOff('away'), w, 'Alarm tapped Off: the move is still asked');
w.done = true; await wait(400);
assert.equal(store.get('MT_Probe').placeNow, 'Sparge Arm', 'no answer on a move that only turns things Off: Moved');
ctl.tick(Date.now() + 5000);
assert.equal(store.getProp('MT_Heat', 'state'), false, 'away: Off');
eng.stopAll?.();
fs.rmSync(d, { recursive: true, force: true });
console.log('movableprobe ok');
process.exit(0);
