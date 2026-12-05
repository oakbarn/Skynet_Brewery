// Alarms and the Override in a Process are Widgets, not pop-ups (OakBarn Brewery, 2026-12-05, Rules 17.4, 17.20, 2.26, 6.14): the hop
// alerts turn On the Alarm Widgets that show them; building the Brew Day adds a Hop Alerts Alarm and an Override that shows while a
// Process waits; "Alarm Off" by voice turns Off the Alarm that went On first.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store, PREHOP_MARKS } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { MqttBridge } from '../lib/mqtt.js';
import { hopAlertToAlarms, hopAlarmOff, brewWidgets, brewTab, showsHopAlerts, canShowHopAlerts, HOP_ALERT_LOOK } from '../lib/processwidgets.js';

const ROOT = new URL('..', import.meta.url).pathname;
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'procwgt'));
const cfg = path.join(d, 'c.json');
const hop = { name: 'wgt_ALM_Hop~Alerts_BH', type: 'alarm', alarmClass: 'prehop', kind: 'hop', label: 'Hop Alerts', recipeAlerts: true, workspace: 'Brew House', string: '', background: '1', sound: 'sounds/alarm_beep.wav' };
fs.writeFileSync(cfg, JSON.stringify({ workspaces: [{ name: 'Brew House', id: 'BH' }], elements: [hop,
  { name: 'Other_Pre', type: 'alarm', alarmClass: 'prehop', kind: 'prehop', label: 'Other', workspace: 'Brew House' },
  { name: 'Step_Alarm', type: 'alarm', alarmClass: 'basic', kind: 'brewflow', label: 'Step', workspace: 'Brew House' },
  { name: 'Music', type: 'alarm', kind: 'sound', label: 'Music', workspace: 'Brew House' }] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const get = (n, p) => store.getProp(n, p);

// which Alarms can show them: a Pre-Hop or User Alarm (a text box), switched on
assert.ok(showsHopAlerts(hop) && !showsHopAlerts(store.get('Other_Pre')) && canShowHopAlerts(store.get('Other_Pre')));
assert.ok(!canShowHopAlerts(store.get('Step_Alarm')), 'a Basic Skynet Alarm has no text');

// a warning: On, its words as the Text, green
assert.deepEqual(hopAlertToAlarms(store, { kind: 'warn', text: '10 minute warning: get Hop Group 2 ready' }), [hop.name]);
assert.equal(get(hop.name, 'active'), true);
assert.equal(get(hop.name, 'string'), '10 minute warning: get Hop Group 2 ready');
assert.equal(get(hop.name, 'backcolor'), HOP_ALERT_LOOK.warn.back);
assert.equal(get('Other_Pre', 'active'), false, 'an Alarm not switched on is left alone');
// a drop while it is still On: one text, the newest last, and red
hopAlertToAlarms(store, { kind: 'drop', text: 'Add Hop Group 2 now' });
assert.equal(get(hop.name, 'string'), '10 minute warning: get Hop Group 2 ready\nAdd Hop Group 2 now');
assert.equal(get(hop.name, 'backcolor'), HOP_ALERT_LOOK.drop.back);
// a warning after a drop keeps the red
hopAlertToAlarms(store, { kind: 'warn', text: 'next' });
assert.equal(get(hop.name, 'backcolor'), HOP_ALERT_LOOK.drop.back);
// tapped Off: the next alert starts a new text
store.setProp(hop.name, 'active', false, 'user'); hopAlarmOff(store, hop.name);
hopAlertToAlarms(store, { kind: 'warn', text: 'Fresh' });
assert.equal(get(hop.name, 'string'), 'Fresh');
assert.equal(get(hop.name, 'backcolor'), HOP_ALERT_LOOK.warn.back);

// Alarm Off: the Alarm that went On first; music is left alone
store.setProp('Music', 'active', true, 'user');
store.setProp('Step_Alarm', 'active', true, 'user');
assert.equal(store.alarmOff(), hop.name, 'the hop alarm went On first');
assert.equal(store.alarmOff(), 'Step_Alarm');
assert.equal(store.alarmOff(), '', 'no Alarm On');
assert.equal(get('Music', 'active'), true, 'a Sound only Alarm keeps playing');

// voice and MQTT: an Alarm Off button for Home Assistant, and the command
{
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() { } });
  const said = []; eng.print = (p, m) => said.push(m);
  const b = new MqttBridge(store, eng);
  b._say = m => said.push(m);
  const btn = b.discoveryConfigs().find(([, x]) => x.unique_id === 'brewpanel_alarm_off');
  assert.ok(btn && btn[0] === 'button' && btn[1].name === 'Alarm Off' && btn[1].command_topic === 'brewpanel/cmd/alarmoff');
  store.setProp('Step_Alarm', 'active', true, 'user');
  await b._message('brewpanel/cmd/alarmoff', 'PRESS');
  assert.equal(get('Step_Alarm', 'active'), false);
  assert.match(said.at(-1), /Alarm Off: Step_Alarm/);
  await b._message('brewpanel/cmd/alarmoff', 'PRESS');
  assert.match(said.at(-1), /no Alarm was On/);
}

// building the Brew Day: a Hop Alerts Alarm and an Override on the Brew Day's Tab when the Schema has none
{
  const c = { workspaces: [{ name: 'Brew House', id: 'BH' }, { name: 'Cellar', id: 'CE' }], elements: [{ name: 'Kettle', type: 'vessel', workspace: 'Cellar' }], graphics: [] };
  assert.equal(brewTab(c, { kettle: 'Kettle' }), 'Cellar', 'the Tab of a Device picked for a job');
  assert.equal(brewTab(c, {}), 'Brew House', 'else the first Tab');
  const w = brewWidgets(c, { kettle: 'Kettle' }, { hopAlertSound: 'sounds/bell.wav' });
  assert.deepEqual(w.added, ['wgt_ALM_Hop~Alerts_CE', 'wgt_OVR_Override_CE']);
  const a = w.elements.find(e => e.name === 'wgt_ALM_Hop~Alerts_CE');
  assert.ok(showsHopAlerts(a) && a.workspace === 'Cellar' && a.sound === 'sounds/bell.wav' && a.backpath === PREHOP_MARKS[0]);
  const o = w.graphics.find(g => g.name === 'wgt_OVR_Override_CE');
  assert.deepEqual([o.kind, o.process, o.showWhen, o.workspace], ['override', '', 'wait', 'Cellar']);
  assert.deepEqual(brewWidgets({ ...c, elements: w.elements, graphics: w.graphics }).added, [], 'built again: nothing added twice');
  assert.equal(c.elements.length, 1, 'the Schema itself is not changed');
}

// the 3 Vessel 1 Pump sample has both on its Brew House (Rule 16.8)
{
  const s = JSON.parse(fs.readFileSync(path.join(ROOT, 'samples/configs/three-vessel-one-pump/config.json'), 'utf8'));
  assert.ok(s.elements.some(e => showsHopAlerts(e) && e.workspace === 'Brew House'), 'a Hop Alerts Alarm');
  assert.ok(s.graphics.some(g => g.kind === 'override' && g.showWhen === 'wait' && !g.process && g.workspace === 'Brew House'), 'an Override that shows while a Process waits');
  assert.deepEqual(brewWidgets(s, {}).added, []);
}

// the panel: no hop bar, no Override pop-up; the Alarm's switch and the Override's Shows choice are there
{
  const app = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8'), css = fs.readFileSync(path.join(ROOT, 'public/style.css'), 'utf8');
  assert.ok(!app.includes('hopAlertBar') && !css.includes('hopAlertBar'), 'no hop alert bar');
  assert.ok(!css.includes('.ovrPop'), 'no Override pop-up');
  assert.ok(app.includes("['recipeAlerts', 'Shows the hop alerts', 'bool'"));
  const srv = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert.ok(srv.includes('send: sendHopAlert') && srv.includes('brewWidgets(store.config'));
}

clearTimeout(store._persistTimer);
console.log('process widgets tests passed');
process.exit(0);
