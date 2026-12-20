// The standard Brew Day steps (OakBarn Brewery, 2026-12-19 Brew Steps list; Rule 16.1): step 4 "Start Heating Strike or Delay
// (Electric)" in the 3 Vessel sample's BrewDay_Flow. Done with 00:00:00 heats now; a time of day waits until then.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';

const flow = fs.readFileSync('processes/BrewDay_Flow.txt', 'utf8');
const a = flow.indexOf('[Heat_Strike_Start]'), b = flow.indexOf('[Start_Brew_Day]');
assert.ok(a > 0 && b > a, 'Heat_Strike_Start comes before Start_Brew_Day');
// the step alone: the panel words and the HLT element become prints
const part = flow.slice(a, b).split('\n').filter(l => !/^\s*wgt_/.test(l)).map(l => l.replace(/^HLT_Vessel\.BM_8_DO@H_Element_HLT~element_BH = on$/, 'print "heat on"')
  .replace(/^HLT_Vessel\.BM_8_DO@H_Element_HLT~element_BH\.setpoint = .*$/, '')).join('\n');
const run = async answer => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skb-'));
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [] }));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
  fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
  const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
  const out = []; eng.on('print', p => out.push([Date.now(), String(p.text)]));
  fs.writeFileSync(path.join(d, 'scripts', 'hs.txt'), part + '\nprint "end"\n');
  assert.deepEqual(eng.check(part).errors, [], 'no errors');
  eng.start('hs');
  const t0 = Date.now();
  while (![...eng.valveAsks.values()].some(v => v.ask)) { if (Date.now() - t0 > 3000) throw new Error('never asked'); await new Promise(r => setTimeout(r, 20)); }
  const ask = [...eng.valveAsks.values()].find(v => v.ask);
  assert.match(ask.label, /^Heat the strike water now\?/);
  assert.equal(ask.input?.name, 'gT_Heat_Strike_At');
  assert.equal(String(store.getProp('gT_Heat_Strike_At', 'value')), '00:00:00', 'the box starts on 00:00:00 (now)');
  if (answer) store.setProp('gT_Heat_Strike_At', 'value', answer, 'ui');
  const asked = Date.now(); ask.done = true;
  while (!out.some(o => o[1] === 'end')) { if (Date.now() - t0 > 8000) throw new Error('never ended'); await new Promise(r => setTimeout(r, 20)); }
  eng.stopAll(); clearTimeout(store._persistTimer);
  return (out.find(o => o[1] === 'heat on')[0] - asked) / 1000;
};
assert.ok(await run(null) < 1, 'Done with 00:00:00: heat at once');
const at = new Date(Date.now() + 3000), p2 = n => String(n).padStart(2, '0');
const secs = await run(`${p2(at.getHours())}:${p2(at.getMinutes())}:${p2(at.getSeconds())}`);
assert.ok(secs > 1.2 && secs < 4.5, `a time of day: waits until then (${secs} s)`);
console.log('brew steps tests passed');
process.exit(0);
