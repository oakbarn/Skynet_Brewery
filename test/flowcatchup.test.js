// Brew Day fixes for a BrewDay_Flow already on the Brain (lib/flowcatchup.js, 2026-12-18): Mash Step 1 says its words, asks for the
// Mash hops, then starts the mash timer
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fixFlowText, catchUpFlow, nameSections } from '../lib/flowcatchup.js';
import { STEP_RENAMES, addBrewNameLine, SHIPPED_BEFORE, textStamp } from '../lib/steppanel.js';
import { renameInProcess } from '../lib/renames.js';
const now = fs.readFileSync('processes/BrewDay_Flow.txt', 'utf8');
assert.equal(fs.readFileSync('samples/configs/three-vessel-one-pump/processes/BrewDay_Flow.txt', 'utf8'), now, 'the sample has the same Brew Day');
const i = s => now.indexOf(s), step = now.indexOf('[Mash_Step_1]');
assert.ok(i('wgt_TMR_Step~timer_BH.label = "Mashing Step 1"') > step && i('wgt_TMR_Step~timer_BH.label = "Mashing Step 1"') < i('hop_alert "Mash"'), 'the words first');
assert.ok(i('hop_alert "Mash"') < now.indexOf('wgt_TMR_Step~timer_BH = vT_Step', step), 'the Mash hops before the timer starts');
assert.deepEqual(fixFlowText(now).done, [], 'the new one needs nothing');
// the one shipped before, as on a Brain that was updated (CRLF on Windows too)
let old = null; try { old = execSync('git show baa1cc62:processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
if (old) {
  const f = fixFlowText(old.replace(/\n/g, '\r\n'));
  assert.deepEqual(f.done, ['Mash Step 1 order', 'Named Sections (24)']);
  // then the step panel catch-up (Rule 16.19, lib/steppanel.js) renames the step Text Widgets and adds the Recipe name line
  const stepped = addBrewNameLine(renameInProcess(f.text, new Map(Object.entries(STEP_RENAMES).map(([a, b]) => [`${a}_BH`, `${b}_BH`]))), 'BH');
  // that is the Brew Day as shipped before the step panel, which lib/steppanel.js then replaces with the sample's (now)
  assert.equal(textStamp(stepped), SHIPPED_BEFORE.BrewDay_Flow, 'it becomes the one the step panel catch-up replaces');
  let wrote = null; const eng = { exists: () => true, read: () => old, write: (n, t) => { wrote = [n, t]; } };
  assert.deepEqual(catchUpFlow(eng), ['Mash Step 1 order', 'Named Sections (24)']); assert.equal(wrote[0], 'BrewDay_Flow');
}
const changed = now.replace('hop_alert "Mash"', 'hop_alert "Mash"\nprint "mine"');
let w = 0; catchUpFlow({ exists: () => true, read: () => changed, write: () => { w++; } }); assert.equal(w, 0, 'a changed one is left alone');
// the Mash templates: the hops before the timer
for (const t of ['Skynet_Mash', 'Skynet_Mash_1_Vessel', 'Skynet_Mash_2_Vessel']) {
  const s = fs.readFileSync(`templates/process/Mash/${t}.txt`, 'utf8'), a = s.indexOf('hop_alert "Mash"'), b = s.indexOf('start {{Mash_Timer}}', s.indexOf('{{n}}'));
  assert.ok(a > 0 && a < b, `${t}: hop_alert "Mash" before the mash timer starts`);
}
// Named Sections (Rule 16.18, 2026-12-19): no numbered Section is left in the samples; each [Section] and its step share one name
for (const f of ['processes/BrewDay_Flow.txt', 'sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt']) {
  const t = fs.readFileSync(f, 'utf8');
  assert.ok(!t.includes('SectionBrew'), `${f}: no SectionBrew name left`);
  const ls = t.split('\n');
  ls.forEach((l, i) => { const m = /^step [\d.]+ "(.*)"$/.exec(l); if (m && i > 20) assert.equal(ls[i - 1], `[${m[1].replace(/ /g, "_")}]`, `${f} line ${i + 1}: its Section has the step's name`); });
}
assert.ok(now.includes('[Fill_HLT]\nstep 1.00002 "Fill_HLT"'), 'Fill_HLT');
assert.ok(fs.readFileSync('sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt', 'utf8').includes('[Fill_Brewzilla]'), 'the Brewzilla names its own');
{ // a Brain's old Brew Day: renamed with its goto; a renamed one and a taken name are left alone
  const t = '[SectionBrew102]\nstep 1.00002 "SectionBrew102"\nwgt_TMR_Step~timer_BH.label = "Filling the HLT"\ngoto "SectionBrew102"\n'
    + '[My_Own]\nstep 1.00003 "SectionBrew104"\nwgt_TMR_Step~timer_BH.label = "Strike Water Ready"\n'
    + '[SectionBrew400]\nstep 1.00019 "SectionBrew400"\nwgt_TMR_Step~timer_BH.label = "Hot Break"\n[Hot_Break]\n';
  const r = nameSections(t);
  assert.deepEqual(r.named, [['SectionBrew102', 'Fill_HLT']]);
  assert.ok(r.text.startsWith('[Fill_HLT]\nstep 1.00002 "Fill_HLT"\n') && r.text.includes('goto "Fill_HLT"') && r.text.includes('[SectionBrew400]'));
  assert.deepEqual(nameSections(r.text).named.length, 0, 'once only');
}
console.log('flow catch-up tests passed');
