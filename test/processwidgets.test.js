// Alarms and the Override in a Process are Widgets, not pop-ups (OakBarn Brewery, 2026-12-05, Rules 17.4, 17.20, 2.26, 6.14): the hop
// alerts turn On the Alarm Widgets that show them; building the Brew Day adds a Hop Alerts Alarm and an Override that shows while a
// Process waits; "Alarm Off" by voice turns Off the Alarm that went On first.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store, PREHOP_MARKS, HOPDROP_PIC } from '../lib/store.js';
import { Engine } from '../lib/engine.js';
import { MqttBridge } from '../lib/mqtt.js';
import { hopAlertToAlarms, hopAlarmOff, brewWidgets, brewTab, showsHopAlerts, canShowHopAlerts, HOP_ALERT_LOOK, showsProcessAlarms, ASK_ALARM_TAIL, ASK_BOTH_TAIL, PREHOP_WARN_SOUND, PREHOP_WARN_MS } from '../lib/processwidgets.js';

const ROOT = new URL('..', import.meta.url).pathname;
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'procwgt'));
const cfg = path.join(d, 'c.json');
const hop = { name: 'wgt_ALM~HD_Hop~Alerts_BH', type: 'alarm', alarmClass: 'prehop', kind: 'hop', label: 'Hop Alerts', recipeAlerts: true, workspace: 'Brew House', string: '', background: '1', sound: 'sounds/alarm_beep.wav' };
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

// the Pre-Hop warning (2026-12-11): the Westminster Chime Short, On 14 s (the chime's length), then Off by itself; a drop keeps
// the Alarm's own sound and stays On until clicked
{
  assert.equal(PREHOP_WARN_MS, 14000);
  assert.ok(fs.existsSync(path.join(ROOT, 'media', PREHOP_WARN_SOUND)), 'the chime is in the media');
  store.setProp(hop.name, 'active', false, 'user'); hopAlarmOff(store, hop.name);
  hopAlertToAlarms(store, { kind: 'warn', text: 'Get Hop Group 3 ready' }, {}, 200);
  assert.equal(get(hop.name, 'sound'), PREHOP_WARN_SOUND);
  await new Promise(r => setTimeout(r, 350));
  assert.equal(get(hop.name, 'active'), false, 'Off by itself after its time');
  hopAlertToAlarms(store, { kind: 'warn', text: 'Get Hop Group 4 ready' }, { preHopSound: 'sounds/mine.mp3' }, 200);
  assert.equal(get(hop.name, 'sound'), 'sounds/mine.mp3', 'a Default setting picks another');
  hopAlertToAlarms(store, { kind: 'drop', text: 'Add Hop Group 4 now' }, {}, 200);
  assert.equal(get(hop.name, 'sound'), hop.sound, 'a drop: the Alarm\'s own sound');
  await new Promise(r => setTimeout(r, 350));
  assert.equal(get(hop.name, 'active'), true, 'a drop stays On until clicked');
  store.setProp(hop.name, 'active', false, 'user'); hopAlarmOff(store, hop.name);
  hopAlertToAlarms(store, { kind: 'drop', text: 'Fresh' });      // On again for Alarm Off below
}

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
  const bd = { name: 'wgt_ALM~USR_Brew~Day_BH', type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Brew Day', processAlarms: true, workspace: 'Brew House', string: '' };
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
  // the Transfer Profile's asks have both too ("an Ask could have Both"): its choice of buttons and its blue "SPG is good"
  {
    const src = fs.readFileSync(path.join(ROOT, 'lib/engine.js'), 'utf8');
    // _learnRate and _transfer: every ask in them (the confirms, the minutes, the measured volume, the rate pop-ups) is a Process alarm
    const tx = src.slice(src.indexOf('  async _learnRate('), src.indexOf('  // The Brew Day water steps'));
    const nAsk = (tx.match(/this\._ask\(/g) || []).length;
    assert.ok(nAsk >= 7, `the Transfer Profile asks are found (${nAsk})`);
    assert.equal((tx.match(/alarm: true/g) || []).length, nAsk, 'every Transfer Profile ask is a Process alarm');
    const inst = { name: 'tx', stopFlag: false };
    const q = eng._ask(inst, 'Save the new rate?', null, false, [['✔ Save the new rate', 'yes'], ['✖ Keep the saved rate', 'no']], { alarm: true });
    await wait(200);
    const qa = asks.find(a => a.process === 'tx');
    assert.ok(qa?.both && qa.choices, 'choices: the pop-up shows with the Alarm');
    assert.equal(on(), true); assert.equal(text(), `Save the new rate?\n${ASK_BOTH_TAIL}`);
    eng.confirmValve('ask:tx', 'no'); assert.equal((await q).answer, 'no');
    assert.equal(on(), false, 'answered: the Alarm goes Off');
    const g = eng._ask(inst, 'The SPG is good.', null, false, null, { good: true, alarm: true }); await wait(200);
    assert.ok(asks.find(a => a.process === 'tx')?.both, 'the blue note keeps its pop-up too');
    assert.equal(text(), `The SPG is good.\n${ASK_ALARM_TAIL}`, 'tapping the Alarm Off is Done for it');
    st.setProp(bd.name, 'active', false, 'user'); await g; assert.equal(on(), false);
  }
  // a stopped Process takes its alarm away
  eng.start('pa'); await wait(300); assert.equal(on(), true);
  eng.stop('pa'); await wait(300); assert.equal(on(), false, 'stopped: Off');
  // no Alarm shows them ("have the process not wait for now"): a plain ask is skipped, no pop-up, and the log keeps its words
  st.config.elements[0].processAlarms = false; out.length = 0;
  eng.start('pa'); await wait(300);
  assert.ok(!asks.find(a => a.process === 'pa'), 'no pop-up');
  assert.ok(out.includes('after one'), 'no wait');
  assert.ok(out.some(t => /^Skipped, no Alarm on a Tab shows the Process alarms .*: Add the Whirlfloc/.test(t)));
  // one that needs typing still has its pop-up for the answer
  eng.start('pi'); await wait(300);
  assert.ok(asks.find(a => a.process === 'pi')?.input, 'the pop-up takes the answer');
  eng.confirmValve('ask:pi', '7'); await wait(300);
  st.config.elements[0].processAlarms = true;

  // a hop drop holds its Process until clicked; a warning never does (2026-12-11)
  const hopEl = { name: 'Hop_Alm', type: 'alarm', alarmClass: 'prehop', kind: 'hop', label: 'Hop', recipeAlerts: true, workspace: 'Brew House' };
  fs.writeFileSync(path.join(d2, 'scripts', 'boil.txt'), 'sleep 300\nprint "boil line 2"\nsleep 300\nprint "boil done"\n');
  out.length = 0; eng.start('boil'); await wait(100);
  eng.hopHold('boil', { kind: 'drop', text: 'Add Hop Group 1 now' }, []);      // no Alarm: a pop-up with Done
  await wait(500);
  const hp = asks.find(a => a.process === 'boil' && a.hop);
  assert.ok(hp && !hp.alarms && /Press Done when they are in/.test(hp.label), 'no hop Alarm: the pop-up takes the click');
  assert.ok(!out.includes('boil line 2'), 'the Process waits after the line it was on');
  eng.confirmValve(hp.name); await wait(300);
  assert.ok(out.includes('boil line 2'), 'clicked: it goes on');
  await wait(400); assert.ok(out.includes('boil done'));
  // with a hop Alarm: clicking the Alarm Off lets it go on; Done by voice turns the Alarm Off too
  st.config.elements.push(hopEl); st.load?.call && 0;
  out.length = 0; eng.start('boil'); await wait(100);
  st.rt.set('Hop_Alm', { active: true });
  eng.hopHold('boil', { kind: 'drop', text: 'Add Hop Group 2 now' }, ['Hop_Alm']); await wait(500);
  assert.ok(asks.find(a => a.process === 'boil' && a.hop)?.alarms, 'on the Alarm: no pop-up');
  assert.ok(!out.includes('boil line 2'));
  st.rt.get('Hop_Alm').active = false; eng.hopSweep(); await wait(300);
  assert.ok(out.includes('boil line 2'), 'the Alarm clicked Off: it goes on');
  await wait(400);
  // it stops the moment it fires, inside a long sleep or wait (OakBarn Brewery, 2026-12-11: "Yes")
  fs.writeFileSync(path.join(d2, 'scripts', 'longs.txt'), 'sleep 1500\nprint "slept"\n');
  out.length = 0; eng.start('longs'); await wait(300);
  eng.hopHold('longs', { kind: 'drop', text: 'Add Hop Group 4 now' }, []); await wait(1800);
  assert.ok(!out.includes('slept'), 'the sleep stands still while the hops wait');
  assert.ok(out.some(t => /Waiting for the hops/.test(t)), 'the log says so at once');
  eng.confirmValve(asks.find(a => a.hop && a.process === 'longs').name);
  await wait(600); assert.ok(!out.includes('slept'), 'its time left runs after the click');
  await wait(1000); assert.ok(out.includes('slept'));
  fs.writeFileSync(path.join(d2, 'scripts', 'longw.txt'), 'wait g_Ans >= 100\nprint "waited"\n');
  st.setProp('g_Ans', 'value', 0, 'user'); out.length = 0; eng.start('longw'); await wait(200);
  eng.hopHold('longw', { kind: 'drop', text: 'Add Hop Group 5 now' }, []); await wait(300);
  st.setProp('g_Ans', 'value', 150, 'user'); await wait(400);
  assert.ok(!out.includes('waited'), 'the wait came true while held: it still waits for the hops');
  eng.confirmValve(asks.find(a => a.hop && a.process === 'longw').name); await wait(400);
  assert.ok(out.includes('waited'), 'clicked: it goes on');
  // starting the boil timer tells the Brain (it starts the hop alerts: back house)
  { const got = []; eng.on('timerStart', x => got.push(x));
    fs.writeFileSync(path.join(d2, 'scripts', 'tb.txt'), 'start skn_Boil_Timer\nstop skn_Boil_Timer\n');
    eng.start('tb'); await wait(300);
    assert.deepEqual(got, [{ name: 'skn_Boil_Timer', process: 'tb' }]); }
  // stopped while held: the hold goes
  out.length = 0; eng.start('boil'); await wait(100);
  eng.hopHold('boil', { kind: 'drop', text: 'Add Hop Group 3 now' }, []); await wait(400);
  eng.stop('boil'); await wait(300);
  assert.ok(!asks.some(a => a.hop), 'stopped: no hop pop-up left');
  clearTimeout(st._persistTimer);
}

// building the Brew Day: a Hop Alerts Alarm and an Override on the Brew Day's Tab when the Schema has none
{
  const c = { workspaces: [{ name: 'Brew House', id: 'BH' }, { name: 'Cellar', id: 'CE' }], elements: [{ name: 'Kettle', type: 'vessel', workspace: 'Cellar' }], graphics: [] };
  assert.equal(brewTab(c, { kettle: 'Kettle' }), 'Cellar', 'the Tab of a Device picked for a job');
  assert.equal(brewTab(c, {}), 'Brew House', 'else the first Tab');
  const w = brewWidgets(c, { kettle: 'Kettle' }, { hopAlertSound: 'sounds/bell.wav' });
  assert.deepEqual(w.added, ['wgt_ALM~HD_Hop~Alerts_CE', 'wgt_ALM~USR_Brew~Day_CE', 'wgt_OVR_Override_CE']);
  assert.ok(showsProcessAlarms(w.elements.find(e => e.name === 'wgt_ALM~USR_Brew~Day_CE')), 'a Brew Day Alarm shows the Process alarms');
  const a = w.elements.find(e => e.name === 'wgt_ALM~HD_Hop~Alerts_CE');
  assert.ok(showsHopAlerts(a) && a.workspace === 'Cellar' && a.sound === 'sounds/bell.wav' && a.alarmClass === 'hopdrop' && a.kind === 'hop' && a.backpath === HOPDROP_PIC, 'a Hop Drop Alarm (Rule 7.12)');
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
  assert.ok(srv.includes("a.kind === 'drop' && /^Process /.test(a.by ?? '')) engine.hopHold(") && srv.includes('engine.hopSweep()'), 'a drop holds the Process that runs the hop alerts');
  const rcp = fs.readFileSync(path.join(ROOT, 'lib/recipe.js'), 'utf8');
  assert.ok(srv.includes("engine.on('timerStart'") && srv.includes("hopAlerts.start(name, `Process ${process}`)"), 'the Brain starts the hop alerts with the boil timer');
  assert.ok(rcp.includes('by: R.by }') && rcp.includes("...(by ? { by } : {})"), 'each alert says which Process sent it');
}

clearTimeout(store._persistTimer);
console.log('process widgets tests passed');
process.exit(0);
