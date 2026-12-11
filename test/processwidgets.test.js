// Alarms and the Override in a Process are Widgets, not pop-ups (OakBarn Brewery, 2026-12-05, Rules 17.4, 17.20, 2.26, 6.14): the hop
// alerts turn On the Alarm Widgets that show them; building the Brew Day adds a Hop Alerts Alarm and an Override that shows while a
// Process waits; "Alarm Off" by voice turns Off the Alarm that went On first.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store, PREHOP_MARKS } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { MqttBridge } from '../lib/mqtt.js';
import { hopAlertToAlarms, hopAlarmOff, brewWidgets, brewTab, showsHopAlerts, canShowHopAlerts, HOP_ALERT_LOOK, showsProcessAlarms, ASK_ALARM_TAIL, ASK_BOTH_TAIL } from '../lib/processwidgets.js';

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

// Process alarms (2026-12-11): a plain ask and a Recipe Step turn On the Alarms that show them; tapping Off is Done
{
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'procalm'));
  const bd = { name: 'wgt_ALM_Brew~Day_BH', type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Brew Day', processAlarms: true, workspace: 'Brew House', string: '' };
  fs.writeFileSync(path.join(d2, 'c.json'), JSON.stringify({ workspaces: [{ name: 'Brew House', id: 'BH' }], elements: [bd,
    { name: 'g_Ans', type: 'gGlobal', kind: 'value', label: 'Answer' }] }));
  const st = new Store(path.join(d2, 'c.json'), path.join(d2, 'data')); st.load();
  const eng = new Engine(st, path.join(d2, 'scripts'), { logNow() { } });
  fs.mkdirSync(path.join(d2, 'scripts'), { recursive: true });
  const out = []; let asks = [];
  eng.on('print', p => out.push(String(p.text))); eng.on('valves', l => { asks = l; });
  const wait = ms => new Promise(res => setTimeout(res, ms));
  const on = () => st.getProp(bd.name, 'active'), text = () => st.getProp(bd.name, 'string');
  assert.ok(showsProcessAlarms(bd) && !showsProcessAlarms({ ...bd, alarmClass: 'basic' }), 'a Basic Alarm has no text');
  fs.writeFileSync(path.join(d2, 'scripts', 'pa.txt'), 'ask "Add the Whirlfloc"\nprint "after one"\n');
  fs.writeFileSync(path.join(d2, 'scripts', 'pb.txt'), 'ask "Check the chiller"\nprint "after two"\n');
  fs.writeFileSync(path.join(d2, 'scripts', 'pi.txt'), 'ask "How much?" g_Ans\nprint "after input"\n');
  eng.start('pa'); await wait(300);
  assert.equal(on(), true, 'the Alarm is On');
  assert.equal(text(), `Add the Whirlfloc\n${ASK_ALARM_TAIL}`);
  assert.deepEqual(asks.find(a => a.process === 'pa')?.alarms, [bd.name], 'on the Alarm: the panel shows no pop-up for it');
  eng.start('pb'); await wait(300);
  assert.equal(text(), `Add the Whirlfloc\n${ASK_ALARM_TAIL}`, 'the second waits its turn');
  st.setProp(bd.name, 'active', false, 'user'); await wait(400);
  assert.ok(out.includes('after one') && !out.includes('after two'), 'tapped Off: the first goes on');
  assert.equal(on(), true, 'the next one comes On'); assert.match(text(), /^Check the chiller/);
  assert.equal(eng.pressDone(), '', 'Done by voice works too'); await wait(400);
  assert.ok(out.includes('after two')); assert.equal(on(), false, 'Done: the Alarm goes Off'); assert.equal(text(), '');
  // an ask with an answer box has both ("an Ask could have Both. An Alarm and the Ask"): the Alarm On and the pop-up for the answer
  eng.start('pi'); await wait(300);
  const pi = asks.find(a => a.process === 'pi');
  assert.equal(on(), true); assert.ok(pi?.both && pi.alarms?.length, 'both: the pop-up shows too');
  assert.equal(text(), `How much?\n${ASK_BOTH_TAIL}`);
  st.setProp(bd.name, 'active', false, 'user'); await wait(300);
  assert.ok(!out.includes('after input'), 'tapping the Alarm Off only quiets it: the answer is in the pop-up');
  assert.equal(eng.pressDone(), 'no pop-up with a Done button is showing', 'Done by voice does not answer it');
  eng.start('pa'); await wait(300);
  assert.equal(on(), false, 'a plain ask waits its turn behind it');
  eng.confirmValve('ask:pi', '5'); await wait(400); assert.ok(out.includes('after input'));
  assert.equal(st.getProp('g_Ans', 'value'), 5);
  assert.equal(on(), true, 'answered: the next one comes On'); assert.match(text(), /^Add the Whirlfloc/);
  st.setProp(bd.name, 'active', false, 'user'); await wait(400); assert.equal(on(), false);
  // a stopped Process takes its alarm away
  eng.start('pa'); await wait(300); assert.equal(on(), true);
  eng.stop('pa'); await wait(300); assert.equal(on(), false, 'stopped: Off');
  // no Alarm shows them: the pop-up, and the log says why, once
  st.config.elements[0].processAlarms = false; out.length = 0;
  eng.start('pa'); await wait(300);
  assert.ok(!asks.find(a => a.process === 'pa')?.alarms, 'the pop-up shows it');
  assert.ok(out.some(t => /no Alarm on a Tab shows the Process alarms/.test(t)));
  eng.stop('pa'); await wait(200);
  clearTimeout(st._persistTimer);
}

// building the Brew Day: a Hop Alerts Alarm and an Override on the Brew Day's Tab when the Schema has none
{
  const c = { workspaces: [{ name: 'Brew House', id: 'BH' }, { name: 'Cellar', id: 'CE' }], elements: [{ name: 'Kettle', type: 'vessel', workspace: 'Cellar' }], graphics: [] };
  assert.equal(brewTab(c, { kettle: 'Kettle' }), 'Cellar', 'the Tab of a Device picked for a job');
  assert.equal(brewTab(c, {}), 'Brew House', 'else the first Tab');
  const w = brewWidgets(c, { kettle: 'Kettle' }, { hopAlertSound: 'sounds/bell.wav' });
  assert.deepEqual(w.added, ['wgt_ALM_Hop~Alerts_CE', 'wgt_ALM_Brew~Day_CE', 'wgt_OVR_Override_CE']);
  assert.ok(showsProcessAlarms(w.elements.find(e => e.name === 'wgt_ALM_Brew~Day_CE')), 'a Brew Day Alarm shows the Process alarms');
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
  assert.ok(s.elements.some(e => showsProcessAlarms(e) && e.workspace === 'Brew House'), 'a Brew Day Alarm for the Process alarms');
  assert.deepEqual(brewWidgets(s, {}).added, []);
}

// the panel: no hop bar, no Override pop-up; the Alarm's switch and the Override's Shows choice are there
{
  const app = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8'), css = fs.readFileSync(path.join(ROOT, 'public/style.css'), 'utf8');
  assert.ok(!app.includes('hopAlertBar') && !css.includes('hopAlertBar'), 'no hop alert bar');
  assert.ok(!css.includes('.ovrPop'), 'no Override pop-up');
  assert.ok(app.includes("['recipeAlerts', 'Shows the hop alerts', 'bool'") && app.includes("['processAlarms', 'Shows the Process alarms', 'bool'"));
  assert.ok(app.includes('!(a.alarms?.length && !a.both)'), 'a Process alarm on its Alarm shows no pop-up, unless it needs an answer');
  const srv = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  assert.ok(srv.includes('send: sendHopAlert') && srv.includes('brewWidgets(store.config'));
}

clearTimeout(store._persistTimer);
console.log('process widgets tests passed');
process.exit(0);
