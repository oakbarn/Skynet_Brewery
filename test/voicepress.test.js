// Free Siri voice control (OakBarn Brewery, 2027-01-01: "create a totally free siri voice control as a simple no cost solution to voice
// commands and use the no boil as the test because it would only need a few commands"; Rule 6.64, Help 275):
// 1. a No Boil Brew Day run to the end in the Simulator with only the voice buttons (Advance, Done, Alarm Off), as a brewer saying them;
// 2. the web address /api/voice/<button>: the Voice key presses only the voice buttons, a wrong key is refused, the answer is plain text.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { HopAlerts } from '../lib/recipe.js';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js'; import { Control } from '../lib/control.js';
import { loadSample } from '../lib/samples.js';
import { voicePress, voiceStatus, spoken, VOICE_BUTTON_IDS } from '../lib/voicepress.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// ---- words Siri says
assert.equal(spoken('🍺 Add the malt\nthen stir'), 'Add the malt then stir.');
assert.ok(spoken('x'.repeat(400)).length <= 205);
assert.deepEqual(VOICE_BUTTON_IDS, ['advance', 'done', 'alarmoff', 'status', 'override', 'acknowledge', 'valveset']);
for (const f of ['help/275-siri-shortcuts.md', 'help/fr/275-siri-shortcuts.md']) { const t = read(f); for (const b of VOICE_BUTTON_IDS) assert.ok(t.includes(`/api/voice/${b}`), `${f}: ${b}`); }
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
  engine.start('BrewDay_Flow', 'user');
  const said = { advance: 0, done: 0, alarmoff: 0, status: 0 }, heard = [];
  const t0 = Date.now(); let busy = false;
  // the brewer: every 150 ms asks Status, then says the button it names. A pop-up that needs typing or a choice is answered on the screen.
  const brewer = setInterval(async () => {
    if (busy) return; busy = true;
    try {
      for (const v of engine.valveAsks.values()) if (!v.ask && !v.done && v.open !== undefined && !!store.getProp(v.name, 'state') !== v.open) store.setProp(v.name, 'state', v.open, 'ui');
      for (const v of engine.valveAsks.values()) if (!v.done && (v.input || v.choices)) { if (v.input?.keep) v.answer = Number(v.input.value); if (v.choices) v.answer = v.choices[0][1]; v.done = true; }
      const st = (await voicePress('status', { store, engine })).text; said.status++;
      const b = /^Alarm On/.test(st) ? 'alarmoff' : /Waiting for Done/.test(st) ? 'done' : /Waiting for Advance/.test(st) ? 'advance' : '';
      if (!b) return;
      const r = await voicePress(b, { store, engine, pause: 0 });
      if (r.ok) { said[b]++; heard.push(r.text); }
    } finally { busy = false; }
  }, 150);
  while (store.getProp('gV_Brew_Status', 'value') !== 999) {
    const s = engine.list().find(x => x.name === 'BrewDay_Flow');
    if (s.state === 'error') throw new Error(s.error);
    if (Date.now() - t0 > 150000) throw new Error(`stuck at status ${store.getProp('gV_Brew_Status', 'value')}: ${voiceStatus({ store, engine })}`);
    await new Promise(r => setTimeout(r, 100));
  }
  for (const t of [brewer, tick, sim]) clearInterval(t);
  assert.ok(said.advance >= 3, `Advance said (${JSON.stringify(said)})`);
  assert.ok(said.done >= 2, `Done said (${JSON.stringify(said)})`);
  assert.ok(heard.every(t => /^(Done|Advance pressed|Alarm Off)[\s\S]* Now: /.test(t)), 'every press says what comes next');
  assert.ok(heard.some(t => /Top off the fermentor/i.test(t)), `a No Boil step is read out (${heard.slice(0, 6).join(' | ')})`);
  if (process.env.VOICE_SHOW) console.log(heard.join('\n'));
  console.log(`No Boil Brew Day by voice: Advance ${said.advance}, Done ${said.done}, Alarm Off ${said.alarmoff}, Status ${said.status}`);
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
    // the Voice key can press only the voice buttons: it can never switch a Device
    r = await fetch(`${base}/api/items/Red_Pump`, { method: 'PUT', headers: { 'X-API-Key': 'vTESTKEY1234567890' }, body: 'true' });
    assert.equal(r.status, 401, 'the Voice key is not the API key');
  } finally { child.kill(); }
}
console.log('voice buttons ok');
process.exit(0);
