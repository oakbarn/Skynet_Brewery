// Brew Day fixes for a BrewDay_Flow already on the Brain (lib/flowcatchup.js, 2026-12-18): Mash Step 1 says its words, asks for the
// Mash hops, then starts the mash timer
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fixFlowText, catchUpFlow } from '../lib/flowcatchup.js';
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
  assert.deepEqual(f.done, ['Mash Step 1 order']); assert.equal(f.text, now, 'it becomes the new one');
  let wrote = null; const eng = { exists: () => true, read: () => old, write: (n, t) => { wrote = [n, t]; } };
  assert.deepEqual(catchUpFlow(eng), ['Mash Step 1 order']); assert.equal(wrote[0], 'BrewDay_Flow');
}
const changed = now.replace('hop_alert "Mash"', 'hop_alert "Mash"\nprint "mine"');
let w = 0; catchUpFlow({ exists: () => true, read: () => changed, write: () => { w++; } }); assert.equal(w, 0, 'a changed one is left alone');
// the Mash templates: the hops before the timer
for (const t of ['Skynet_Mash', 'Skynet_Mash_1_Vessel', 'Skynet_Mash_2_Vessel']) {
  const s = fs.readFileSync(`templates/process/Mash/${t}.txt`, 'utf8'), a = s.indexOf('hop_alert "Mash"'), b = s.indexOf('start {{Mash_Timer}}', s.indexOf('{{n}}'));
  assert.ok(a > 0 && a < b, `${t}: hop_alert "Mash" before the mash timer starts`);
}
console.log('flow catch-up tests passed');
