// Home Assistant on its own Pi, powered by a relay only on brew days (Rule 6.42, Help 252): wait_ha and shutdown_ha, the
// optional Brew Process job, quiet broker while it is off on purpose, Emergency Off leaves the relay alone.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { EventEmitter } from 'node:events';
import { Store } from '../lib/store.js'; import { Engine, compile, KEYWORDS } from '../lib/engine.js';
import { MqttBridge } from '../lib/mqtt.js';
import { PROCESS_WORDS } from '../public/names.js';
import { COMMANDS } from '../public/colorize.js';
import { SKYNET_SPECIAL } from '../public/procinsert.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
for (const w of ['wait_ha', 'shutdown_ha']) assert.ok(KEYWORDS.has(w) && PROCESS_WORDS.has(w) && COMMANDS.includes(w) && SKYNET_SPECIAL.includes(w), w + ' is a command everywhere');
assert.equal(compile('wait_ha').stmts[0].op, 'waitha');
assert.equal(compile('wait_ha 3').stmts[0].op, 'waitha');
assert.equal(compile('shutdown_ha 60').stmts[0].op, 'shutdownha');

for (const w of ['ha_power_on', 'ha_power_off']) assert.ok(KEYWORDS.has(w) && PROCESS_WORDS.has(w) && COMMANDS.includes(w) && SKYNET_SPECIAL.includes(w), w);
assert.equal(compile('ha_power_on').stmts[0].op, 'hapower');
// PreBrew: power on first, wait before the Equipment check; Clean: shut down, then power off (before the valves open to dry)
const pre = fs.readFileSync(path.join(root, 'templates/process/PreBrew/Skynet_PreBrew.txt'), 'utf8');
const cln = fs.readFileSync(path.join(root, 'templates/process/Clean/Skynet_Clean.txt'), 'utf8');
assert.ok(pre.indexOf('ha_power_on') < pre.indexOf('step "Recipe"') && pre.indexOf('wait_ha 5') < pre.indexOf('step "Equipment check"'));
assert.match(cln, /shutdown_ha 60\nha_power_off\n/);

// a broker stand-in
class FakeMq extends EventEmitter {
  constructor() { super(); this.cfg = { enabled: true, host: '192.168.1.108' }; this.up = false; this.asked = 0; this.quiet = false; this.answer = 'shutting down'; }
  haEnabled() { return this.cfg.enabled; } haConnected() { return this.up; } haWake() { this.quiet = false; } haSleep() { this.quiet = true; }
  haAsk() { this.asked++; if (this.answer) setTimeout(() => { this.emit('haReply', this.answer); setTimeout(() => { this.up = false; }, 100); }, 50); return true; }
}
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skha-'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [{ name: 'MB_D40_DO_HA~Pi_BH', type: 'digitalOut', device: 'SIM' }, { name: 'Pump', type: 'digitalOut', subtype: 'pump', device: 'SIM' }],
  mqtt: { haPi: true, haAutoShutdown: true, haRelay: 'MB_D40_DO_HA~Pi_BH' } }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
const mq = eng.mqtt = new FakeMq(); eng.haSafeMs = 200; eng.haAnswerMs = 400;
const out = []; eng.on('print', p => out.push(String(p.text)));
const run = (name, src) => { fs.writeFileSync(path.join(d, 'scripts', name + '.txt'), src); eng.start(name); return eng.running.get(name)?.done ?? Promise.resolve(); };
const stopOf = n => eng.errorStopList().find(e => e.process === n);

// 1. power on: the relay On, wait_ha holds until the broker answers
setTimeout(() => { mq.up = true; }, 400);
const t0 = Date.now();
await run('on', 'ha_power_on\nwait_ha 5\nprint "after"\n');
assert.equal(store.getProp('MB_D40_DO_HA~Pi_BH', 'state'), true);
assert.ok(Date.now() - t0 >= 350 && out.includes('after'), 'wait_ha held until the broker answered');
assert.ok(!stopOf('on'));

// 2. power off: asked, answered, the broker went away, quiet, then the relay Off
await run("off", 'shutdown_ha 60\nha_power_off\nprint "relay off"\n');
assert.equal(mq.asked, 1); assert.ok(mq.quiet, 'the broker is quiet now (off on purpose)');
assert.equal(store.getProp('MB_D40_DO_HA~Pi_BH', 'state'), false); assert.ok(out.includes('relay off'));

// 3. no answer: an error stop, the relay is NEVER cut by Skynet (Rule 10.14: the brewer decides)
store.setProp('MB_D40_DO_HA~Pi_BH', 'state', true, 'ui'); mq.up = true; mq.answer = ''; mq.quiet = false;
await run('noans', 'shutdown_ha 60\nha_power_off\n');
assert.match(stopOf('noans')?.msg ?? '', /did not answer "shut down\?"/);
assert.equal(stopOf('noans').line, 1);
assert.equal(store.getProp('MB_D40_DO_HA~Pi_BH', 'state'), true, 'no answer: the power stays On'); assert.ok(!mq.quiet);

// 4. not connected at all: the same, at once
mq.up = false;
await run('nocon', 'shutdown_ha\nha_power_off\n');
assert.match(stopOf('nocon')?.msg ?? '', /not connected to Home Assistant/);
assert.equal(store.getProp('MB_D40_DO_HA~Pi_BH', 'state'), true);

// 5. MQTT off in Settings: a plain error
mq.cfg.enabled = false;
await run('mqoff', 'wait_ha\n');
assert.match(stopOf('mqoff')?.msg ?? '', /MQTT is off/);
mq.cfg.enabled = true;

// 5b. Pi Auto Shutdown not ticked (the start): all four do nothing, the relay is left alone, no error
store.config.mqtt.haAutoShutdown = false; mq.asked = 0;
await run('manual', 'ha_power_off\nwait_ha\nshutdown_ha\nha_power_on\nprint "done"\n');
assert.ok(!stopOf('manual') && out.includes('done') && mq.asked === 0);
assert.equal(store.getProp('MB_D40_DO_HA~Pi_BH', 'state'), true);
assert.ok(out.some(t => /nothing to do \(Pi Auto Shutdown is not ticked/.test(t)));
// no relay picked: a plain error
store.config.mqtt.haAutoShutdown = true; delete store.config.mqtt.haRelay;
await run('norelay', 'ha_power_on\n');
assert.match(stopOf('norelay')?.msg ?? '', /no Home Assistant power relay is picked/);
store.config.mqtt.haRelay = 'MB_D40_DO_HA~Pi_BH';

// 6. the real bridge: off on purpose is quiet (not red), a reply reaches 'haReply', the ask goes to <base>/ha/shutdown
const fs2 = { mqtt: { enabled: true, host: '192.168.1.108' } };
const st2 = Object.assign(new EventEmitter(), { config: fs2, list: () => [], manualValves: () => [] });
const b = new MqttBridge(st2, Object.assign(new EventEmitter(), { running: new Map(), print() {} }));
assert.equal(b.status().state, 'error');
b.haSleep(); assert.equal(b.status().state, 'off'); assert.match(b.status().text, /Home Assistant is off/);
b.haWake(); assert.equal(b.status().state, 'error');
let heard = ''; b.on('haReply', t => { heard = t; }); await b._message('brewpanel/ha/reply', ' shutting down ');
assert.equal(heard, 'shutting down');
const sent = []; b.client = { connected: true, publish: (t, p) => { sent.push([t, p]); return true; }, retryNow() {} };
assert.ok(b.haAsk()); assert.deepEqual(sent[0], ['brewpanel/ha/shutdown', 'shut down?']);

// 7. Emergency Off leaves the Home Assistant relay alone (a running Pi is never pulled off its power)
const { Hardware } = await import('../lib/hardware.js');
store.setProp('Pump', 'state', true, 'ui');
const hw = Object.create(Hardware.prototype); hw.store = store;
hw.emergencyOff();
assert.equal(store.getProp('Pump', 'state'), false);
assert.equal(store.getProp('MB_D40_DO_HA~Pi_BH', 'state'), true);

// 8. Voice Commands ticked: a new item's .API starts at Read & Control (Rule 6.14, OakBarn Brewery picked "Read & Control"), a board reading Read Only
{ const app = fs.readFileSync(path.join(root, 'public/app.js'), 'utf8');
  assert.match(app, /work\.api = work\.api \|\| apiStartOf\(work\);/);
  assert.match(app, /if \(!voiceOn\(\) \|\| \(!fresh && known\(w\.name\)\) \|\| API_NO_VALUE\.includes\(w\.type\) \|\| !hasDbValue\(w\)\) return 'off';/);
  assert.match(app, /\['temperature', 'digitalIn', 'analogIn'\]\.includes\(w\.type\) \? 'get' : 'getput'/);
  // the Setup Interview too (2026-12-11, "Did not automatically set .api"): its pump box starts it and keeps it, and its build gives every new one it
  assert.match(app, /dbToWork\(work\); work\.apiName = an; \}/);
  assert.match(app, /Object\.assign\(w, dbOfBox\(w, pumpBoxOf\(a, n\)\)\); (?:if [^;]*; )?a\[q\.id\] = pumpBoxClean\(w\);/);
  assert.match(app, /readFields\(obj, body\); unfill\(\); obj\._afterAttr\?\.\(\);/);
  assert.match(app, /apiStartNew\(draft\.elements\.filter\(e => !wasEl0\.has\(e\)\)\);/);
  const { PUMP_BOX_KEYS } = await import('../public/setupinterview.js');
  assert.ok(PUMP_BOX_KEYS.includes('api') && PUMP_BOX_KEYS.includes('database'));
  // apiStartOf + apiStartNew as they run: new items Read & Control (a probe Read Only), an Off picked kept, nothing with Voice Commands off
  const grab = n => { const i = app.indexOf(`function ${n}(`); let d = 0, j = app.indexOf('{', i); for (; j < app.length; j++) { if (app[j] === '{') d++; else if (app[j] === '}' && !--d) break; } return app.slice(i, j + 1); };
  const run = voice => new Function('S', 'draft', 'voiceOn', 'hasDbValue', `const API_NO_VALUE = ['gGlobal', 'global', 'picture', 'label', 'manual']; ${grab('apiStartOf')} ${grab('apiStartNew')} return apiStartNew;`)(
    { config: { elements: [] } }, null, () => voice, e => !['picture', 'label', 'manual', 'gGlobal'].includes(e?.type));
  const els = () => [{ name: 'P', type: 'digitalOut' }, { name: 'T', type: 'temperature' }, { name: 'O', type: 'digitalOut', api: 'off' }, { name: 'L', type: 'label' }];
  const on = els(); run(true)(on); assert.deepEqual(on.map(e => e.api), ['getput', 'get', 'off', undefined]);
  const off = els(); run(false)(off); assert.deepEqual(off.map(e => e.api), [undefined, undefined, 'off', undefined]); }

console.log('Home Assistant Pi relay tests passed');
process.exit(0);
