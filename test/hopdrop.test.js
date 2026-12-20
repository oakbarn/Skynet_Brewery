// The Hop Drop Alarm (OakBarn Brewery, 2026-12-20, Rule 7.12): its own Alarm subclass that Skynet makes for the Recipe's hop alerts.
// Kind always Hop, always shows the hop alerts, the Skynet picture to start, each alert's own picture from the Drops tab (Rule 17.5),
// a drop plays the Sound before each hop alert; a Hop Alarm made before it becomes one once per Schema.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store, HOPDROP_PIC } from '../lib/store.js';
import { hopAlertToAlarms, hopAlarmOff, showsHopAlerts, showsProcessAlarms, isHopDrop, catchUpHopDrop, brewWidgets } from '../lib/processwidgets.js';
import { cleanRecipe } from '../lib/recipe.js';
import { hopSchedule } from '../public/recipecalc.js';

const ROOT = new URL('..', import.meta.url).pathname;
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hopdrop'));
const mk = (elements, extra = {}) => { const f = path.join(d, `c${Math.random().toString(36).slice(2)}.json`); fs.writeFileSync(f, JSON.stringify({ workspaces: [{ name: 'Brew House', id: 'BH' }], elements, ...extra })); const s = new Store(f, path.join(d, 'data' + Math.random())); s.load(); return s; };

// a Hop Drop Alarm: one picture, the Skynet one; it shows the hop alerts even with the switch off; never the Process alarms
{
  const hd = { name: 'HD', type: 'alarm', alarmClass: 'hopdrop', kind: 'hop', label: 'Hop Alerts', workspace: 'Brew House', sound: 'sounds/own.wav' };
  const st = mk([hd]);
  assert.equal(st.getProp('HD', 'backpath'), HOPDROP_PIC); assert.equal(String(st.getProp('HD', 'background')), '1');
  assert.ok(isHopDrop(hd) && showsHopAlerts(hd) && !showsProcessAlarms({ ...hd, processAlarms: true }));
  // a warning: the Skynet picture
  assert.deepEqual(hopAlertToAlarms(st, { kind: 'warn', text: 'Get Hop Group 1 ready' }, {}, 50), ['HD']);
  assert.equal(st.getProp('HD', 'backpath'), HOPDROP_PIC);
  // a drop with its own picture: that picture; its sound is the Sound before each hop alert
  hopAlertToAlarms(st, { kind: 'drop', text: 'Add Hop Group 1', picture: 'Images/User/Cascade.png' }, { hopAlertSound: 'sounds/bell.wav' });
  assert.equal(st.getProp('HD', 'backpath'), 'Images/User/Cascade.png');
  assert.equal(st.getProp('HD', 'sound'), 'sounds/bell.wav');
  st.setProp('HD', 'active', false, 'ui'); hopAlarmOff(st, 'HD');
  // the next alert with no picture of its own: back to the Skynet picture; no Sound before each hop alert: its own sound
  hopAlertToAlarms(st, { kind: 'drop', text: 'Add Hop Group 2' }, {});
  assert.equal(st.getProp('HD', 'backpath'), HOPDROP_PIC);
  assert.equal(st.getProp('HD', 'sound'), 'sounds/own.wav');
  clearTimeout(st._persistTimer);
}

// Building the Brew Day makes a Hop Drop Alarm
{
  const w = brewWidgets({ workspaces: [{ name: 'Brew House', id: 'BH' }], elements: [], graphics: [] }, {}, {});
  const a = w.elements.find(e => showsHopAlerts(e));
  assert.deepEqual([a.alarmClass, a.kind, a.backpath], ['hopdrop', 'hop', HOPDROP_PIC]);
  assert.ok(!('backpath_2' in a), 'one picture');
}

// a saved Schema: its Hop Alarms become Hop Drop Alarms once
{
  const st = mk([
    { name: 'Pre_Hop', type: 'alarm', alarmClass: 'prehop', kind: 'hop', recipeAlerts: true, label: 'Hop Alerts', workspace: 'Brew House', x: 5, y: 6, w: 240, h: 120, sound: 'sounds/a.wav', backpath: 'Images/Skynet/Alarms/Alarm_PreHop_Mark_1.svg', backpath_2: 'Images/Skynet/Alarms/Alarm_PreHop_Mark_2.svg', layer: 7 },
    { name: 'User_Hop', type: 'alarm', alarmClass: 'user', kind: 'hop', label: 'Mine', workspace: 'Brew House', backpath: 'Images/User/MyHop.png', foreColor: '#fff', timer: 'Boil', at: '00:10:00' },
    { name: 'Basic_Hop', type: 'alarm', alarmClass: 'basic', kind: 'hop', label: 'Bell', workspace: 'Brew House', bell: 'hop', setGraphic: 'x.svg' },
    { name: 'Both', type: 'alarm', alarmClass: 'user', kind: 'brewflow', recipeAlerts: true, processAlarms: true, label: 'Both', workspace: 'Brew House' },
    { name: 'Pre_Warn', type: 'alarm', alarmClass: 'prehop', kind: 'prehop', label: 'Pre', workspace: 'Brew House' },
    { name: 'Old_Hops', type: 'alarm', kind: 'hop', label: 'Old', workspace: 'Brew House' }]);
  assert.deepEqual(catchUpHopDrop(st), ['Pre_Hop', 'User_Hop', 'Basic_Hop']);
  const g = n => st.config.elements.find(e => e.name === n);
  assert.deepEqual([g('Pre_Hop').alarmClass, g('Pre_Hop').backpath, g('Pre_Hop').x, g('Pre_Hop').sound, g('Pre_Hop').layer, 'backpath_2' in g('Pre_Hop')], ['hopdrop', HOPDROP_PIC, 5, 'sounds/a.wav', 7, false]);
  assert.equal(g('User_Hop').backpath, 'Images/User/MyHop.png', 'a User Alarm keeps its own picture');
  assert.equal(g('User_Hop').timer, 'Boil', 'its timer stays');
  assert.ok(!('bell' in g('Basic_Hop')) && g('Basic_Hop').backpath === HOPDROP_PIC);
  assert.equal(g('Both').alarmClass, 'user', 'one that shows the Process alarms stays');
  assert.equal(g('Pre_Warn').alarmClass, 'prehop', 'a Pre-Hop warning Alarm stays');
  assert.equal(g('Old_Hops').alarmClass, undefined, 'an Alarm from before the subclasses waits for Rule 7.14');
  assert.equal(st.getProp('Pre_Hop', 'backpath'), HOPDROP_PIC, 'its runtime is rebuilt');
  // once: a Hop Alarm made afterwards is left alone
  st.config.elements.push({ name: 'Later', type: 'alarm', alarmClass: 'basic', kind: 'hop', label: 'Later', workspace: 'Brew House' });
  assert.deepEqual(catchUpHopDrop(st), []);
  clearTimeout(st._persistTimer);
}

// the mark survives a save and a load
{
  const st = mk([{ name: 'P', type: 'alarm', alarmClass: 'prehop', kind: 'hop', recipeAlerts: true, label: 'P', workspace: 'Brew House' }]);
  catchUpHopDrop(st);
  const file = st.config && Object.values(st).find(v => typeof v === 'string' && v.endsWith('.json'));
  const back = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(back.hopDropAlarms, true); assert.equal(back.elements[0].alarmClass, 'hopdrop');
  const st2 = new Store(file, path.join(d, 'reload')); st2.load(); assert.equal(st2.config.hopDropAlarms, true, 'kept on load'); assert.deepEqual(catchUpHopDrop(st2), []); clearTimeout(st2._persistTimer);
  clearTimeout(st._persistTimer);
}

// the 3 Vessel 1 Pump sample ships its Hop Alerts as a Hop Drop Alarm
{
  const s = JSON.parse(fs.readFileSync(path.join(ROOT, 'samples/configs/three-vessel-one-pump/config.json'), 'utf8'));
  const a = s.elements.find(e => e.name === 'wgt_ALM~HD_Hop~Alerts_BH');
  assert.deepEqual([a.alarmClass, a.kind, a.backpath], ['hopdrop', 'hop', HOPDROP_PIC]); assert.equal(s.hopDropAlarms, true);
  assert.ok(fs.existsSync(path.join(ROOT, 'media', HOPDROP_PIC)), 'its picture ships');
}

// the Recipe keeps each alert's picture (Drops tab), and the alerts carry it
{
  const rc = cleanRecipe({ name: 'T', alertSounds: { 'Hop_Alert_60_abc.mp3': { voice: true, picture: 'Images/User/Cascade.png' }, 'Hop_Alert_10_x.mp3': { voice: false, picture: '../bad.png' } } });
  assert.deepEqual(rc.alertSounds['Hop_Alert_60_abc.mp3'], { voice: true, file: false, picture: 'Images/User/Cascade.png' });
  assert.ok(!('picture' in rc.alertSounds['Hop_Alert_10_x.mp3']), 'a bad path is dropped');
  const r = { ...rc, boilTime: 60, ingredients: { hops: [{ name: 'Cascade', use: 'boil', time: 60, kg: 0.02, alpha: 5, alphaActual: 5 }], fermentables: [], yeasts: [], miscs: [] } };
  const sch = hopSchedule(r, {});
  const drop = sch.alerts.find(a => a.kind === 'drop');
  r.alertSounds = { [drop.audio.split('/').pop()]: { voice: true, file: false, picture: 'Images/User/Cascade.png' } };
  assert.equal(hopSchedule(r, {}).alerts.find(a => a.kind === 'drop').picture, 'Images/User/Cascade.png');
  assert.equal(hopSchedule(r, {}).alerts.find(a => a.kind === 'warn')?.picture ?? '', '', 'no picture: the Alarm\'s own');
}
console.log('hopdrop tests passed');
