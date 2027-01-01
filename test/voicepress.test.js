// Free Siri voice control (OakBarn Brewery, 2027-01-01: "create a totally free siri voice control as a simple no cost solution to voice
// commands and use the no boil as the test because it would only need a few commands"; Rule 6.64, Help 275):
// 1. a No Boil Brew Day run to the end in the Simulator with only two voice buttons, Step Complete and Alarm Off, as a brewer saying them;
// 2. the web address /api/voice/<button>: the Voice key presses only the voice buttons, a wrong key is refused, the answer is plain text.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { HopAlerts } from '../lib/recipe.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { loadSample } from '../lib/samples.js';
import { voicePress, voiceStatus, spoken, wordsToButton, VOICE_BUTTON_IDS } from '../lib/voicepress.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- words Siri says
assert.equal(spoken('🍺 Add the malt\nthen stir'), 'Add the malt then stir.');
assert.ok(spoken('x'.repeat(400)).length <= 205);
assert.deepEqual(VOICE_BUTTON_IDS, ['step', 'advance', 'done', 'alarmoff', 'status', 'override', 'acknowledge', 'valveset', 'setup']);
for (const f of ['help/275-siri-shortcuts.md', 'help/fr/275-siri-shortcuts.md']) { const t = read(f); for (const b of [...VOICE_BUTTON_IDS, 'say']) assert.ok(t.includes(`\`/${b}`), `${f}: ${b}`); }
// the one Shortcut for all: the spoken words pick the button
assert.deepEqual(['Step complete.', 'alarm off', 'What is waiting?', 'Siri setup complete', 'look at that', 'roger'].map(wordsToButton), ['step', 'alarmoff', 'status', 'setup', '', 'acknowledge']);
assert.ok(read('docs/Skynet_Rules.md').includes('6.64 **Siri and other voice buttons over the web'), 'Rule 6.64');

// ---- 1. a No Boil Brew Day with the voice buttons only
function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vbp'));
  fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
  const store = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); store.load();
  return { store, engine: new Engine(store, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }), hw: new Hardware(store) };
}
{
  const { store, engine, hw } = scratch();
  loadSample([path.join(ROOT, 'samples', 'configs'), path.join(ROOT, 'sample_schemas')], 'three-vessel-one-pump', { store, engine, hw });
  const control = new Control(store); control.start();
  const hops = new HopAlerts({ store, send: () => { }, recipe: () => store.config.recipe ?? null });
  engine.onRecipe = (cmd, args) => cmd === 'start' ? hops.start(args[0], 'test', args[1]) : cmd === 'stop' ? (hops.stop(), 'stopped') : '';
  const tick = setInterval(() => store.tickTimers(0.05), 50), sim = setInterval(() => hw._simulate(), 50);
  store.config.brewDefaults = { ...(store.config.brewDefaults || {}), units: 'Metric' };
  store.config.recipe = { name: 'Can Kit Lager', level: 1, boilTime: 0, noBoil: true, noBoilWater: 'ro', noBoilSanitizer: 'norinse', waterCoolTempC: 20, pitchTempC: 20, interview: { extractAddTempC: 60 },
    volumes: { batchLiters: 20, boilLiters: 20 }, ingredients: { fermentables: [{ name: 'Kit', kg: 1.7, type: 'extract' }], yeasts: [], miscs: [], hops: [] } };
  for (const r of store.config.transfers ?? []) { r.low = { rate: 0.01, hist: [] }; r.regular = { rate: 0.01, hist: [] }; }
  store.setProp('wgt_SW_Testing_BH', 'state', true);
  assert.equal(voiceStatus({ store, engine }), 'Nothing is waiting, and no Process is running.');
  assert.equal((await voicePress('done', { store, engine, pause: 0 })).ok, false, 'nothing to press yet');
  assert.match((await voicePress('advance', { store, engine, pause: 0 })).text, /no Advance button is showing/);
  assert.match((await voicePress('step', { store, engine, pause: 0 })).text, /^Nothing was pressed: no step is waiting for you/);
  engine.start('BrewDay_Flow', 'user');
  const said = { step: 0, alarmoff: 0, status: 0 }, pressed = { done: 0, advance: 0 }, heard = [];
  const t0 = Date.now(); let busy = false;
  // the brewer: every 150 ms asks Status, then says the button it names. A pop-up that needs typing or a choice is answered on the screen.
  const brewer = setInterval(async () => {
    if (busy) return; busy = true;
    try {
      for (const v of engine.valveAsks.values()) if (!v.ask && !v.done && v.open !== undefined && !!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui');
      for (const v of engine.valveAsks.values()) if (!v.done && (v.input || v.choices)) { if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; }
      const st = (await voicePress('status', { store, engine })).text; said.status++;
      const b = /^Alarm On/.test(st) ? 'alarmoff' : /Waiting for (Done|Advance)/.test(st) ? 'step' : '';
      if (!b) return;
      const r = await voicePress(b, { store, engine, pause: 0 });
      if (r.ok) { said[b]++; heard.push(r.text); if (r.pressed in pressed) pressed[r.pressed]++; }
    } finally { busy = false; }
  }, 150);
  while (store.getProp('gV_Brew_Status', 'value') !== 999) {
    const s = engine.list().find(x => x.name === 'BrewDay_Flow');
    if (s.state === 'error') throw new Error(s.error);
    if (Date.now() - t0 > 150000) throw new Error(`stuck at status ${store.getProp('gV_Brew_Status', 'value')}: ${voiceStatus({ store, engine })}`);
    await new Promise(r => setTimeout(r, 100));
  }
  for (const t of [brewer, tick, sim]) clearInterval(t);
  assert.ok(pressed.advance >= 3, `Step Complete pressed Advance (${JSON.stringify(pressed)})`);
  assert.ok(pressed.done >= 2, `Step Complete pressed Done (${JSON.stringify(pressed)})`);
  assert.ok(heard.every(t => /^(Done|Advance pressed|Alarm Off)[\s\S]* Now: /.test(t)), 'every press says what comes next');
  assert.ok(heard.some(t => /Top off the fermentor/i.test(t)), `a No Boil step is read out (${heard.slice(0, 6).join(' | ')})`);
  if (process.env.VOICE_SHOW) console.log(heard.join('\n'));
  console.log(`No Boil Brew Day by voice: Step Complete ${said.step} (Done ${pressed.done}, Advance ${pressed.advance}), Alarm Off ${said.alarmoff}, Status ${said.status}`);
  hops.stop(); control.stop(); engine.stopAll(); hw.stop(); clearTimeout(store._persistTimer);
}

// ---- 2. the web address, on a real Brain
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vbw')), port = await freePort();
  fs.mkdirSync(path.join(d, 'config'));
  fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], elements: [
    { name: 'Red_Pump', type: 'switch', api: 'control', label: 'Red Pump' }], voiceKey: 'vTESTKEY1234567890', apiKey: 'fullkey' }));
  const child = spawn(process.execPath, ['--no-warnings', 'server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port), BREWPANEL_CONFIG: path.join(d, 'config', 'brewery.json'), BREWPANEL_DATA: path.join(d, 'data'), BREWPANEL_PROCESSES: path.join(d, 'processes'), SKYNET_WINDOW: 'none', HOME: d }, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 100; i++) { try { await fetch(base + '/auth/status'); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
    let r = await fetch(`${base}/api/voice/status?key=vTESTKEY1234567890`);
    assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /^text\/plain/); assert.match(await r.text(), /^Nothing is waiting/);
    r = await fetch(`${base}/api/voice/done`, { method: 'POST', headers: { 'X-API-Key': 'vTESTKEY1234567890' } });
    assert.equal(r.status, 200); assert.match(await r.text(), /^Nothing was pressed/);
    r = await fetch(`${base}/api/voice/alarmoff?key=fullkey`); assert.equal(r.status, 200, 'the API key works too'); assert.equal(await r.text(), 'No Alarm was On.');
    r = await fetch(`${base}/api/voice/done?key=wrong`); assert.equal(r.status, 401); assert.match(await r.text(), /did not take the Voice key/);
    r = await fetch(`${base}/api/voice/done`); assert.equal(r.status, 401, 'no key: refused, even from the home network');
    r = await fetch(`${base}/api/voice/pumpon?key=vTESTKEY1234567890`); assert.equal(r.status, 404);
    r = await fetch(`${base}/api/voice/step?key=vTESTKEY1234567890`); assert.match(await r.text(), /^Nothing was pressed: no step is waiting/);
    // the Siri setup address: the key in the address; the API key never goes there
    const key = 'v' + 'a'.repeat(24);
    r = await fetch(`${base}/api/voice/${key}/step`); assert.equal(r.status, 401, 'a wrong key in the address');
    // the Voice key can press only the voice buttons: it can never switch a Device
    r = await fetch(`${base}/api/items/Red_Pump`, { method: 'PUT', headers: { 'X-API-Key': 'vTESTKEY1234567890' }, body: 'true' });
    assert.equal(r.status, 401, 'the Voice key is not the API key');
  } finally { child.kill(); }
}
// Siri always on: a Brain with no Voice key makes its own when it starts
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vbo')), port = await freePort(), cfg = path.join(d, 'config', 'brewery.json');
  fs.mkdirSync(path.join(d, 'config'));
  fs.writeFileSync(cfg, JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], elements: [] }));
  const child = spawn(process.execPath, ['--no-warnings', 'server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(port), BREWPANEL_CONFIG: cfg, BREWPANEL_DATA: path.join(d, 'data'), BREWPANEL_PROCESSES: path.join(d, 'processes'), SKYNET_WINDOW: 'none', HOME: d }, stdio: 'ignore' });
  try {
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 100; i++) { try { await fetch(base + '/auth/status'); break; } catch { await new Promise(r => setTimeout(r, 200)); } }
    await new Promise(r => setTimeout(r, 500));
    const key = JSON.parse(fs.readFileSync(cfg, 'utf8')).voiceKey;
    assert.match(String(key), /^v[0-9a-f]{24}$/, 'the Brain made its Voice key');
    let r = await fetch(`${base}/api/voice/step?key=${key}`); assert.equal(r.status, 200); assert.match(await r.text(), /^Nothing was pressed/);
    r = await fetch(`${base}/api/voice/${key}/status`); assert.equal(r.status, 200, 'the Siri setup address + a button'); assert.match(await r.text(), /^Nothing is waiting/);
    r = await fetch(`${base}/api/voice/${key}/say?words=${encodeURIComponent('Step complete')}`); assert.match(await r.text(), /^Nothing was pressed: no step is waiting/);
    r = await fetch(`${base}/api/voice/${key}/say?words=hello`); assert.match(await r.text(), /^Skynet did not understand "hello"/);
    r = await fetch(`${base}/api/voice/${key}/setup?phone=${encodeURIComponent("Fritz's iPhone")}`); assert.equal(await r.text(), "Siri setup complete. Skynet knows Fritz's iPhone is set. On a Brew Day, say Step Complete.");
    await new Promise(res => setTimeout(res, 300));
    const ph = JSON.parse(fs.readFileSync(cfg, 'utf8')).voicePhones; assert.equal(ph.length, 1); assert.equal(ph[0].name, "Fritz's iPhone"); assert.ok(ph[0].at);
  } finally { child.kill(); }
}
console.log('voice buttons ok');
process.exit(0);
