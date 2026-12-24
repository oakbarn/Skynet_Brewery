// The Fermentation Schedule running (Rule 16.20), OakBarn Brewery 2026-12-21: "A Fermentation Schedule per fermentor that begins when Hot
// Side is transferred to that Fermentor and ends when it is empty and clean"; the Fermentation Rule: "the Backup is maybe every 5 minutes
// and there are two copies that rotate ... If a Shutdown occurred, the Fermentation starts at the point + any elapsed time"
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import * as F from '../public/fermschedule.js';
import * as B from '../lib/fermbackup.js';
import { fermProcText, isMadeFermProc, addFermentProcesses, fermDisplayName } from '../lib/fermrun.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { clock } from '../lib/simclock.js';

const DAY = F.DAY_MS, T0 = Date.UTC(2026, 11, 21, 12);
// ---- where the schedule is: each row starts when the one before it ends; the time off counts
const rows = [{ name: 'Primary', status: 'fermenting', tempC: 19, days: 10 }, { name: 'Diacetyl Rest', status: 'fermenting', tempC: 21, days: 2 }, { name: 'Cold Crash', status: 'lagering', tempC: 1, days: 3 }];
const b = { rows, startedAt: T0 };
assert.deepEqual(F.schedulePoint(b, T0 + DAY), { i: 0, start: T0, end: T0 + 10 * DAY, done: false });
assert.equal(F.schedulePoint(b, T0 + 11 * DAY).i, 1, 'a Brain off for days comes back in the row it is in now');
assert.deepEqual(F.schedulePoint(b, T0 + 15 * DAY), { i: 3, start: T0 + 15 * DAY, end: null, done: true });
assert.equal(F.schedulePoint({ rows, startedAt: T0, ends: { 0: T0 + 2 * DAY } }, T0 + 3 * DAY).i, 1, 'Override ended row 1 early: row 2 started then');
assert.equal(F.schedulePoint({ rows, startedAt: T0, ends: { 0: T0 + 2 * DAY } }, T0 + 4 * DAY + 1).i, 2);
const hold = { rows: [{ name: 'Primary', tempC: 19, days: null }, { name: 'Crash', tempC: 1, days: 2 }], startedAt: T0 };
assert.equal(F.schedulePoint(hold, T0 + 99 * DAY).end, null, 'a row with no Days holds until it is ended');
// the display words
const g = { name: 'Fermentor_1', label: 'Fermentor 1', fermStatus: 'fermenting', fermBatch: { recipe: 'Pale', yeast: 'US-05', rows, startedAt: T0, filledAt: T0 } };
const txt = F.scheduleText(g, T0 + 2.5 * DAY, false);
assert.match(txt, /^Fermentor 1: Pale \(US-05\)\nStatus: Fermenting\nRow 1 of 3: Primary at 66.2 °F\nDay 3 of 10, 7.5 days left, ends /);
assert.match(txt, /Next: Diacetyl Rest at 69.8 °F for 2 days$/);
assert.match(F.scheduleText(g, T0, true), /Primary at 19 °C/);
assert.equal(F.scheduleText({ name: 'F', label: 'F 2', fermStatus: 'clean' }, T0), 'F 2: Clean. No beer in it.');
assert.match(F.scheduleText({ ...g, fermBatch: { ...g.fermBatch, startedAt: null } }, T0), /starts when the airlock is on/);
assert.match(F.scheduleText(g, T0 + 20 * DAY), /Schedule done/);

// ---- the backups: two files, taking turns, each with its date and time and a check number
{ const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fbk'));
  const cfg = { graphics: [{ kind: 'vessel', vtype: 'Fermenter', name: 'Fermentor_1', fermStatus: 'fermenting', fermBatch: { rows, startedAt: T0, filledAt: T0 } }, { kind: 'vessel', vtype: 'HLT', name: 'HLT' }] };
  assert.equal(B.readBackup(d), null);
  assert.equal(B.writeBackup(d, cfg, T0), 0); assert.equal(B.writeBackup(d, cfg, T0 + 300000), 1); assert.equal(B.writeBackup(d, cfg, T0 + 600000), 0, 'only two, taking turns');
  assert.equal(B.readBackup(d).stamp, T0 + 600000);
  assert.deepEqual(Object.keys(B.readBackup(d).batches), ['Fermentor_1'], 'small: only the fermentors');
  assert.ok(fs.statSync(path.join(d, B.BACKUP_FILES[0])).size < 2000);
  // a power cut in the middle of writing one: the other is used
  fs.writeFileSync(path.join(d, B.BACKUP_FILES[0]), fs.readFileSync(path.join(d, B.BACKUP_FILES[0]), 'utf8').slice(0, 60));
  assert.equal(B.readBackup(d).stamp, T0 + 300000);
  assert.equal(B.nextSlot(d), 0, 'the bad one is written next');
  const bad = JSON.parse(fs.readFileSync(path.join(d, B.BACKUP_FILES[1]), 'utf8')); bad.stamp += 5; fs.writeFileSync(path.join(d, B.BACKUP_FILES[1]), JSON.stringify(bad));
  assert.equal(B.readBackup(d), null, 'a check number that does not fit: not used');
  // the clock against the last backup
  assert.equal(B.clockSuspect(T0 + DAY, T0), '');
  assert.match(B.clockSuspect(T0 - 3600000, T0), /earlier than the last backup/);
  assert.match(B.clockSuspect(T0 + 400 * DAY, T0), /more than a year/);
  assert.equal(B.clockSuspect(T0, undefined), '');
  // a batch the Schema lost comes back; one it has is kept
  const lost = { graphics: [{ kind: 'vessel', vtype: 'Fermenter', name: 'Fermentor_1' }] };
  assert.deepEqual(B.restoreBatches(lost, { batches: { Fermentor_1: { status: 'lagering', batch: { rows, startedAt: T0, filledAt: T0 } } } }), ['Fermentor_1']);
  assert.equal(lost.graphics[0].fermStatus, 'lagering');
  assert.deepEqual(B.restoreBatches(lost, { batches: { Fermentor_1: { status: 'x', batch: { rows: [] } } } }), []);
  const cleaned = { graphics: [{ kind: 'vessel', vtype: 'Fermenter', name: 'Fermentor_1', fermLast: { cleanedAt: T0 + 5 } }] };
  assert.deepEqual(B.restoreBatches(cleaned, { batches: { Fermentor_1: { batch: { rows, filledAt: T0 } } } }), [], 'cleaned since: not put back');
  assert.deepEqual(B.runningFermentors(cfg).map(x => x.process), ['Ferment_Fermentor_1']);
  B.writeOffset(d, -120000); assert.equal(B.readOffset(d), -120000);
  assert.equal(B.clockApart(T0 + 3 * 60000, T0), true); assert.equal(B.clockApart(T0 + 60000, T0), false);
}

// ---- the Brain: a fermentor with its Fermentor Control, its Process made once, the schedule run by the clock
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'frun'));
fs.mkdirSync(path.join(d, 'scripts'));
const cfgFile = path.join(d, 'c.json');
fs.writeFileSync(cfgFile, JSON.stringify({ title: 'x', devices: [{ name: 'MB', connection: 'simulator' }], workspaces: [{ name: 'Fermenting', id: 'FM' }], elements: [
  { name: 'T1', type: 'temperature', sensor: 'simulated', units: '°F', workspace: 'Fermenting' },
  { name: 'Mat', type: 'digitalOut', subtype: 'element', heatMethod: 'hysteresis', device: 'MB', channel: 5, input: 'T1', target: 150, onOffset: 1, workspace: 'Fermenting' },
  { name: 'Freezer', type: 'digitalOut', device: 'MB', channel: 6, workspace: 'Fermenting' },
  { name: 'FV1_Ctl', type: 'fermentor', fermentor: 'Fermentor_1', input: 'T1', heat: 'Mat', cool: 'Freezer', target: 66, heatOffset: -1, coolOffset: 1, workspace: 'Fermenting', x: 200, y: 80, w: 190, h: 60 }],
graphics: [
  { id: 'g1', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name: 'Fermentor_1', label: 'Fermentor 1', workspace: 'Fermenting', x: 40, y: 60, w: 130, h: 200 },
  { id: 'g2', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermenter', name: 'Fermentor_2', label: 'Fermentor 2', workspace: 'Fermenting', x: 40, y: 300, w: 130, h: 200 }] }));
const store = new Store(cfgFile, path.join(d, 'data')); store.load();
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } });
const lines = []; eng.on('print', p => lines.push(p.text ?? p));
const until = async (f, ms = 5000) => { for (let i = 0; i < ms / 25 && !f(); i++) await new Promise(r => setTimeout(r, 25)); return f(); };
const fv = n => store.config.graphics.find(x => x.name === n);
const state = n => eng.list().find(x => x.name === n)?.state;
// the Process and the display, once each
const made = addFermentProcesses(store, eng, false, T0);
assert.deepEqual(made.processes, ['Ferment_Fermentor_1', 'Status_Fermentor_1', 'Ferment_Fermentor_2', 'Status_Fermentor_2']);
assert.deepEqual(made.displays, ['wgt_TXT_Fermentor~1~Schedule_FM', 'wgt_OVR_Fermentor~1~Override_FM', 'wgt_TXT_Fermentor~2~Schedule_FM', 'wgt_OVR_Fermentor~2~Override_FM', 'wgt_PSW_Fermentor~1~Status_FM', 'wgt_PSW_Fermentor~2~Status_FM', 'wgt_ALM~USR_Fermentors_FM']);
assert.equal(store.get('wgt_ALM~USR_Fermentors_FM')?.processAlarms, true, 'the Fermentation Tab shows the Process alarms, so the FG and the clean are never skipped');
assert.equal(store.config.graphics.find(x => x.name === 'wgt_OVR_Fermentor~1~Override_FM')?.process, 'Ferment_Fermentor_1', 'its Override moves only its own Process');
assert.equal(eng.check(eng.read('Ferment_Fermentor_1')).errors.length, 0, JSON.stringify(eng.check(eng.read('Ferment_Fermentor_1')).errors));
assert.ok(isMadeFermProc(eng.read('Ferment_Fermentor_1')));
assert.ok(store.has('wgt_TXT_Fermentor~1~Schedule_FM'), 'the display is a Text Widget a Process can set');
const disp = store.config.graphics.find(x => x.name === 'wgt_TXT_Fermentor~1~Schedule_FM');
assert.ok(disp.x >= 200 + 190, 'beside the picture, right of its Fermentor Control');
assert.equal(fv('Fermentor_1').fermDisplay, disp.name);
const alarmEl = store.config.elements.find(e => e.name === 'wgt_ALM~USR_Fermentors_FM'), ovrG = store.config.graphics.find(x => x.name === 'wgt_OVR_Fermentor~1~Override_FM');
const hit = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
const psw = store.config.elements.find(e => e.name === 'wgt_PSW_Fermentor~1~Status_FM');
assert.ok(!hit(alarmEl, disp) && !hit(alarmEl, ovrG) && !hit(ovrG, disp) && !hit(psw, disp) && !hit(psw, ovrG) && !hit(psw, alarmEl), 'nothing Skynet put there covers another');
assert.equal(psw.label, 'Fermentor 1: Dirty', 'its face shows the Status; every fermentor starts Dirty'); assert.equal(psw.process, 'Status_Fermentor_1');
assert.equal(eng.check(eng.read('Status_Fermentor_1')).errors.length, 0);
// one click on it: one list of every Status (more than six: a dropdown on the screen), Keep first
eng.start('Status_Fermentor_1', 'user');
const sa = await until(() => eng.valveList().find(x => x.process === 'Status_Fermentor_1' && x.choices));
assert.equal(sa.choices[0][0], 'Keep Dirty'); assert.ok(sa.choices.some(c => c[1] === 'filled') && !sa.choices.some(c => c[1] === 'dirty'), 'the whole list but the one it is');
eng.confirmValve(sa.name, 'sanitized');
assert.ok(await until(() => fv('Fermentor_1').fermStatus === 'sanitized'));
assert.ok(await until(() => store.config.elements.find(e => e.name === 'wgt_PSW_Fermentor~1~Status_FM').label === 'Fermentor 1: Sanitized'));
fv('Fermentor_1').fermBatch = { recipe: 'X', rows: [] };
assert.throws(() => eng.setFermStatusByHand('Fermentor_1', 'Ready'), /has beer in it/);
// set Filled by mistake: Ready with one confirm, Is it empty?
eng.start('Status_Fermentor_1', 'user');
const sb = await until(() => eng.valveList().find(x => x.process === 'Status_Fermentor_1' && x.choices));
eng.confirmValve(sb.name, 'ready');
const sc = await until(() => eng.valveList().find(x => x.process === 'Status_Fermentor_1' && /Is Fermentor 1 empty\?/.test(x.label)));
eng.confirmValve(sc.name, 'yes');
assert.ok(await until(() => fv('Fermentor_1').fermStatus === 'ready')); assert.equal(fv('Fermentor_1').fermBatch, undefined);
eng.write('Ferment_Fermentor_2', '//mine\nprint "my own"\n');
store.config.graphics = store.config.graphics.filter(x => x.name !== 'wgt_TXT_Fermentor~2~Schedule_FM'); store.saveLayout({ graphics: store.config.graphics });
assert.deepEqual(addFermentProcesses(store, eng, false, T0), { processes: [], displays: [] }, 'once: a brewer\'s own Process and a deleted display stay as they are');
assert.equal(fermDisplayName({ label: 'Big FV' }, 'FM', new Set(['wgt_txt_big~fv~schedule_fm'])), 'wgt_TXT_Big~FV~Schedule_FM~2');
eng.write('Ferment_Fermentor_2', fermProcText(fv('Fermentor_2')));

// a Ferment Process with no beer in the fermentor: it says so and ends
lines.length = 0; eng.start('Ferment_Fermentor_1', 'user');
assert.ok(await until(() => state('Ferment_Fermentor_1') !== 'running'));
assert.ok(lines.some(t => /has no beer in it/.test(t)), lines.join(' | ')); assert.ok(!lines.some(t => /FG/.test(t)));

// the Hot Side: pick the fermentor, then start_fermentor at the airlock; the next step knows the fermentor (skn_Fermentor)
store.config.recipe = { name: 'Pale', ingredients: { yeasts: [{ name: 'US-05' }] }, ferment: rows };
eng.write('t_hot', '//t\npick_fermentor\nfermentor_status "Yeasted"\nstart "t_next"\n');
eng.write('t_next', '//t\nprint "next knows " + skn_Fermentor\nstart_fermentor\n');
fv('Fermentor_1').fermStatus = 'clean';      // not Ready yet: the whole Fermentor check
eng.start('t_hot', 'user');
const a = await until(() => eng.valveList().find(x => x.process === 't_hot' && x.choices));
eng.confirmValve(a.name, 'Fermentor_1');
// the Fermentor check (Rule 16.22): with a control, its lines and the temperature it starts at
const chk = await until(() => eng.valveList().find(x => x.process === 't_hot' && /^Fermentor check/.test(x.label ?? '')));
assert.match(chk.label, /heating and cooling lines are connected/); assert.match(chk.label, /it starts at .+\(Primary\)/);
eng.confirmValve(chk.name, true);
assert.ok(await until(() => state('Ferment_Fermentor_1') === 'running'), 'start_fermentor started its own Process');
assert.ok(lines.some(t => /next knows Fermentor_1/.test(t)));
const g1 = () => fv('Fermentor_1');
assert.ok(Math.abs(g1().fermBatch.startedAt - eng.skyNow()) < 5000, 'the schedule begins at start_fermentor');
assert.ok(await until(() => store.getProp('FV1_Ctl', 'state') === true), 'row 1: the control On');
assert.equal(store.getProp('FV1_Ctl', 'setpoint'), 66.2, 'at 19 °C (its probe is in °F)');
assert.equal(g1().fermStatus, 'fermenting');
assert.ok(await until(() => /Row 1 of 3: Primary/.test(store.getProp(disp.name, 'text'))), store.getProp(disp.name, 'text'));
// 10 days later: row 2
clock.jump(10 * DAY + 1000);
assert.ok(await until(() => store.getProp('FV1_Ctl', 'setpoint') === 69.8), String(store.getProp('FV1_Ctl', 'setpoint')));
assert.equal(g1().fermBatch.row, 1);
// Override ends the row it is on; row 3 is Lagering, so the FG comes first (FG Sample before Lagering, Rule 16.20)
eng.override('user', 'Ferment_Fermentor_1');
const fg = await until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_1'));
assert.match(fg?.label ?? '', /take a gravity reading \(the FG\)/, 'the FG before the Cold Crash');
assert.equal(g1().fermStatus, 'fgsample'); assert.equal(store.getProp('FV1_Ctl', 'setpoint'), 69.8, 'row 2 held while the FG is taken');
eng.confirmValve(fg.name, true);
assert.ok(await until(() => g1().fermStatus === 'lagering'), g1().fermStatus);
assert.equal(store.getProp('FV1_Ctl', 'setpoint'), 33.8);
assert.ok(Number.isFinite(g1().fermBatch.ends[1])); assert.equal(g1().fermBatch.fgDone, true);
// a power cut: the Process stops; the Brain comes back 4 days later and goes on where it is now (the schedule is done), the time off counted
eng.stop('Ferment_Fermentor_1'); assert.ok(await until(() => state('Ferment_Fermentor_1') !== 'running'));
store.setProp('FV1_Ctl', 'state', false);
clock.jump(4 * DAY);
lines.length = 0; eng.start('Ferment_Fermentor_1', 'restart');
const bottle = await until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_1' && /bottle or keg/i.test(x.label)));
assert.ok(bottle, 'all rows done, the FG already taken: straight on to bottle or keg');
assert.equal(g1().fermBatch.row, 3);
assert.equal(store.getProp('FV1_Ctl', 'state'), true, 'off at the restart: the beer is still in it, so the last row\'s temperature is held again');
assert.equal(store.getProp('FV1_Ctl', 'setpoint'), 33.8);
eng.confirmValve(bottle.name, true);
assert.ok(await until(() => g1().fermStatus === 'dirty'));
assert.equal(store.getProp('FV1_Ctl', 'state'), false, 'Dirty: empty, its control Off');
const clean = await until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_1' && /clean, rinse/.test(x.label)));
// a restart while Dirty goes straight to the clean
eng.stop('Ferment_Fermentor_1'); assert.ok(await until(() => state('Ferment_Fermentor_1') !== 'running'));
eng.start('Ferment_Fermentor_1', 'restart');
const clean2 = await until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_1'));
assert.match(clean2.label, /clean, rinse/, 'Dirty: no FG or bottling asked again');
assert.ok(clean);
eng.confirmValve(clean2.name, true);
assert.ok(await until(() => state('Ferment_Fermentor_1') !== 'running'));
assert.equal(g1().fermStatus, 'clean'); assert.equal(g1().fermBatch, undefined, 'empty and clean: the schedule has ended');
assert.equal(g1().fermLast.recipe, 'Pale');
assert.deepEqual(B.runningFermentors(store.config), [], 'nothing to start again after a restart');
assert.match(store.getProp(disp.name, 'text'), /Fermentor 1: Clean\. No beer in it\./);

// ---- a fermentor with no control: a reminder to set it by hand, once per row (not again after a restart)
{ const g2 = fv('Fermentor_2'); g2.fermStatus = 'filled'; g2.fermBatch = { recipe: 'Lager', rows: [{ name: 'Primary', status: 'fermenting', tempC: 10, days: 14 }], startedAt: eng.skyNow(), filledAt: eng.skyNow() };
  eng.start('Ferment_Fermentor_2', 'restart');
  const ask = await until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_2'));
  assert.equal(ask.label, 'Set Fermentor 2 to 50 °F for Primary. Press Done when it is done.');
  eng.confirmValve(ask.name, true);
  assert.ok(await until(() => g2.fermBatch.asked === 0));
  eng.stop('Ferment_Fermentor_2'); assert.ok(await until(() => state('Ferment_Fermentor_2') !== 'running'));
  eng.start('Ferment_Fermentor_2', 'restart');
  await new Promise(r => setTimeout(r, 300));
  assert.equal(eng.valveList().filter(x => x.process === 'Ferment_Fermentor_2').length, 0, 'set by hand already: not asked again');
  // the clock looks wrong: the schedule holds and an Alarm asks to check it; Done lets every schedule go on
  eng.fermClock.suspect = 'earlier than the last backup (x)';
  const ck = await until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_2'), 4000);
  assert.match(ck?.label ?? '', /Check the date and time: the Brain's clock reads .*earlier than the last backup/);
  eng.fermClockOk();      // Use this computer's time on a screen: its Alarm is answered too
  assert.ok(await until(() => eng.fermClock.suspect === '' && !eng.valveList().some(x => x.process === 'Ferment_Fermentor_2')));
  eng.stop('Ferment_Fermentor_2');
}
// ---- a power cut with a wrong clock (coordinator check, 2026-12-24): the timing waits for a brewer, the temperature is held at the
// stage it was in; no saved stage = Off, said in the log
{ const gg = g1();
  gg.fermStatus = 'fermenting'; gg.fermBatch = { recipe: 'Pale', rows: [{ name: 'Primary', status: 'fermenting', tempC: 19, days: 10 }, { name: 'Diacetyl Rest', status: 'fermenting', tempC: 21, days: 2 }], startedAt: eng.skyNow(), filledAt: eng.skyNow(), row: 1, fgDone: false };
  store.setProp('FV1_Ctl', 'state', false); store.setProp('FV1_Ctl', 'setpoint', 50);
  eng.fermClock.suspect = 'earlier than the last backup (x)';
  eng.start('Ferment_Fermentor_1', 'restart');
  const ck = await until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_1'), 4000);
  assert.match(ck?.label ?? '', /Check the date and time/, 'still asks to check the clock');
  assert.equal(store.getProp('FV1_Ctl', 'state'), true, 'the Fermentor is On while the clock is checked');
  assert.equal(store.getProp('FV1_Ctl', 'setpoint'), 69.8, 'at the saved stage (Diacetyl Rest, 21 °C), not the row the wrong clock points to');
  eng.stop('Ferment_Fermentor_1'); assert.ok(await until(() => state('Ferment_Fermentor_1') !== 'running'));
  delete gg.fermBatch.row; store.setProp('FV1_Ctl', 'state', false);
  eng.start('Ferment_Fermentor_1', 'restart');
  assert.ok(await until(() => eng.valveList().find(x => x.process === 'Ferment_Fermentor_1'), 4000));
  assert.equal(store.getProp('FV1_Ctl', 'state'), false, 'no saved stage: it stays Off');
  eng.fermClockOk();
  assert.ok(await until(() => store.getProp('FV1_Ctl', 'state') === true), 'the clock checked: the schedule goes on as before');
  eng.stop('Ferment_Fermentor_1'); assert.ok(await until(() => state('Ferment_Fermentor_1') !== 'running'));
  delete gg.fermBatch; gg.fermStatus = 'clean';
}
// ---- Skynet's clock: the offset a brewer picked (Use this computer's time); the computer's own clock is never set
eng.fermClock.offset = 3600000; assert.ok(Math.abs(eng.skyNow() - clock.now() - 3600000) < 5); eng.fermClock.offset = 0;
// ---- the words of the Process are checked clean, and start_fermentor / ferment_schedule are known commands
assert.match(eng.check('start_fermentor 3').errors[0]?.msg ?? '', /takes nothing after it/);
assert.match(eng.check('ferment_schedule').errors[0]?.msg ?? '', /needs the fermentor/);
assert.equal(eng.check('ferment_schedule "Fermentor_1"').errors.length, 0);
// ---- a Unitank serves from itself (Serving), then Dirty; any other fermentor is bottled or kegged; no FG step (ferment_schedule asks it)
{ const u = fermProcText({ ...fv('Fermentor_1'), fermPic: 'unitank' }), o = fermProcText(fv('Fermentor_1'));
  assert.match(u, /fermentor_status "Serving"/); assert.doesNotMatch(u, /Bottle or keg/i);
  assert.doesNotMatch(o, /Serving/); assert.match(o, /bottle or keg/i);
  assert.doesNotMatch(o, /gravity reading/); assert.equal(eng.check(u).errors.length, 0, JSON.stringify(eng.check(u).errors));
}
console.log('fermrun ok');
process.exit(0);
