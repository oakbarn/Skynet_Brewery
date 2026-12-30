// Brew Day fixes for a BrewDay_Flow already on the Brain (lib/flowcatchup.js, 2026-12-18): Mash Step 1 says its words, asks for the
// Mash hops, then starts the mash timer
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fixFlowText, catchUpFlow, nameSections, SHIPPED_BEFORE_STEPS, flowStamp, SPELL_FIXES } from '../lib/flowcatchup.js';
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
  assert.deepEqual(catchUpFlow(eng), ['Mash Step 1 order', 'Named Sections (24)', 'Fermentor spelling: Filling the fermenter', 'Fermentor spelling: Transferring to the Fermenter', 'No Sparge: Vorlauf words', 'Start in Real mode? (ask_mode)']);      // Fermentor (2026-12-26), then ask_mode (Rule 10.15, 2026-12-25) last assert.equal(wrote[0], 'BrewDay_Flow');
}
// Skynet writes Fermentor (OakBarn Brewery, 2026-12-26): the 4 lines shipped with "fermenter" change only while each is exactly as shipped
{ const shipped = SPELL_FIXES.map(f => f.old.slice(1)).join('');
  let out = null; catchUpFlow({ exists: () => true, read: () => 'print "x"\n' + shipped, write: (_, t) => { out = t; } });
  assert.equal(out, 'print "x"\n' + SPELL_FIXES.map(f => f.now.slice(1)).join(''), 'all 4 become Fermentor');
  assert.ok(!/fermenter/i.test(out));
  const mine = shipped.replace('"Fermenter Full?"', '"Fermenter Full? Check it"');
  catchUpFlow({ exists: () => true, read: () => 'print "x"\n' + mine, write: (_, t) => { out = t; } });
  assert.ok(out.includes('wgt_TXT_Step~Next_BH = "Fermenter Full? Check it"\n'), 'a line the brewer changed is left alone');
  assert.equal((out.match(/[Ff]ermentor/g) ?? []).length, 3, 'the other 3 still change');
  assert.equal(SPELL_FIXES.length, 4);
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
assert.ok(fs.readFileSync('sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt', 'utf8').includes('[Fill_Vessel]'), 'the All in One names its own (no make: one Brew Day for every All in One)');
{ // a Brain's old Brew Day: renamed with its goto; a renamed one and a taken name are left alone
  const t = '[SectionBrew102]\nstep 1.00002 "SectionBrew102"\nwgt_TMR_Step~timer_BH.label = "Filling the HLT"\ngoto "SectionBrew102"\n'
    + '[My_Own]\nstep 1.00003 "SectionBrew104"\nwgt_TMR_Step~timer_BH.label = "Strike Water Ready"\n'
    + '[SectionBrew400]\nstep 1.00019 "SectionBrew400"\nwgt_TMR_Step~timer_BH.label = "Hot Break"\n[Hot_Break]\n';
  const r = nameSections(t);
  assert.deepEqual(r.named, [['SectionBrew102', 'Fill_HLT']]);
  assert.ok(r.text.startsWith('[Fill_HLT]\nstep 1.00002 "Fill_HLT"\n') && r.text.includes('goto "Fill_HLT"') && r.text.includes('[SectionBrew400]'));
  assert.deepEqual(nameSections(r.text).named.length, 0, 'once only');
}
// The standard Brew Day steps (OakBarn Brewery, 2026-12-19/20; Rule 16.1): the order of the new steps in the 3 Vessel sample
{
  const at = s => { const k = now.indexOf(s); assert.ok(k >= 0, `missing: ${s}`); return k; };
  assert.ok(at('[Fill_HLT]') < at('[Heat_Strike_Start]') && at('[Heat_Strike_Start]') < at('[Start_Brew_Day]') && at('[Start_Brew_Day]') < at('[Heat_Strike_Water]') && at('[Heat_Strike_Water]') < at('[Strike_Water_Ready]'), 'steps 3, 4, 5-6, 7 in order');
  assert.ok(at('wait_until gT_Heat_Strike_At') > at('[Heat_Strike_Start]') && at('wait_until gT_Heat_Strike_At') < at('[Start_Brew_Day]'), 'the delayed heat start');
  assert.ok(at('skn_HLT_1.setpoint = skn_rcp_Strike_Temp') < at('[Start_Brew_Day]'), 'heating starts before the brewer starts the brew');
  const ag = now.slice(0, now.indexOf('[No_Boil]'));      // the All Grain way (the No Boil and Extract ways start it at their own Start Brew Day)
  assert.equal(ag.indexOf('start "wgt_TMR_Brew~day_BH"'), ag.lastIndexOf('start "wgt_TMR_Brew~day_BH"'), 'the Brew day timer starts once');
  assert.equal(now.split('start "wgt_TMR_Brew~day_BH"').length, 4, 'and once each on the No Boil (Rule 17.33) and Extract ways');
  assert.ok(at('start "wgt_TMR_Brew~day_BH"') > at('[Start_Brew_Day]') && at('start "wgt_TMR_Brew~day_BH"') < at('[Heat_Strike_Water]'), 'the Brew day timer starts at Start_Brew_Day');
  const sp = at('.setpoint = skn_rcp_Sparge_Temp');
  assert.equal(sp, now.lastIndexOf('.setpoint = skn_rcp_Sparge_Temp'), 'the sparge set point once');
  assert.ok(sp > at('wait gV_Brew_Status == 151') && sp < at('[Vorlauf]'), 'the sparge water heats once the grain is in');
  assert.ok(at('have the sanitized fermentor ready') > at('[Boil_Loop]') && at('have the sanitized fermentor ready') < at('[Boil_Done]'), 'fermenter ready during the boil');
  assert.ok(at('[Pitch_Yeast]') < at('[Airlock]') && at('[Airlock]') < at('[Clean_PBW]'), 'Airlock after the yeast, then Clean');
  // a Brain's BrewDay_Flow as shipped before them is replaced by the sample's; a changed one is left alone
  // the shipped one from git when it is there (a shallow clone has no history), else built back from the sample's own
  let before = null; try { before = execSync('git show bc00bec:processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  if (before) assert.ok(SHIPPED_BEFORE_STEPS.includes(flowStamp(before)), 'its stamp is listed');
  if (before) {
  let wrote = null;
  const eng = { exists: () => true, read: () => before.replace(/\n/g, '\r\n'), write: (n, t) => { wrote = t; }, check: () => ({ errors: [] }) };
  assert.equal(catchUpFlow(eng).at(-1), 'Standard Brew Day steps'); assert.equal(wrote, now);
  wrote = null; const mine = catchUpFlow({ ...eng, read: () => before + '\nprint "mine"' });
  assert.ok(!mine.includes('Standard Brew Day steps') && (wrote === null || wrote.includes('print "mine"')), 'a changed one is not replaced (only its exact-line fixes)');
  }
  assert.deepEqual(catchUpFlow({ exists: () => true, read: () => now, write: () => assert.fail('wrote'), check: () => ({ errors: [] }) }), [], 'the new one needs nothing');
  // the Brewzilla 3 sample's own, as shipped before the All in One steps (2026-12-21), gets the Brewzilla sample's new one
  let bz = null; try { bz = execSync('git show 766176a9:sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  if (bz) {
    let wrote = null; const bzNow = fs.readFileSync('sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt', 'utf8');
    assert.equal(catchUpFlow({ exists: () => true, read: () => bz, write: (n, t) => { wrote = t; }, check: () => ({ errors: [] }) }).at(-1), 'Standard Brew Day steps');
    assert.equal(wrote, bzNow, 'the Brewzilla gets its own sample, not the 3 Vessel one');
  }
}
console.log('flow catch-up tests passed');
