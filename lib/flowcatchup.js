// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Brew Day fixes for a BrewDay_Flow already on the Brain (an Update keeps the processes folder as it is). Each fix replaces only
// the exact lines Skynet shipped; a BrewDay_Flow the brewer changed there is left alone.
// 2026-12-18 (OakBarn Brewery's test: "Looks like Vorluft is 60 minutes"; "I reset the timer and it ran out and nothing happened"):
// Mash Step 1 started its 60 minute timer, then hop_alert "Mash" held the Process for the Mash hops Alarm before the screen said
// Mash step 1, so the timer ran under the Vorlauf words and running out moved nothing. Now the words come first, then the Mash
// hops, and the timer starts after they are clicked in.
import { PREV_1_VESSEL } from './prevtemplates.js'; import { noBoilFlowText } from './noboilflow.js'; import { lowOxygenFlowText } from './lowoxygenflow.js'; import { expand, SKIP_JOB } from './brewprocess.js';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';

// The Fermentation Schedule (Rule 16.20; OakBarn Brewery, 2026-12-21: "A Fermentation Schedule per fermentor that begins when Hot
// Side is transferred to that Fermentor"; "we need a status attribute for a fermenter"): the Brew Day asks which fermentor the wort goes
// into before the transfer starts, and that fermentor's Status follows the wort in, the OG sample, the aerating and the yeast.
const FERM_PICK = '//which fermentor the wort goes into: it gets its own copy of the Recipe\'s Fermentation Schedule (Rule 16.20)\npick_fermentor\n';
// the airlock is on: the fermentor's own Process starts and its schedule begins; the Hot Side goes on to Clean (Rule 16.20)
const FERM_START = '//the fermentor runs its own Fermentation Schedule from now on, on its own (Rule 16.20)\nstart_fermentor\n';
export const FERM_FIXES = [{
  name: 'Pick the fermentor',
  old: `wait gV_Brew_Status == 601
wgt_SW_Advance_BH.visible = false
wgt_ALM~SB_Step~alarm_BH = false
send_db "wgt_VAL_Post~boil~volume_RE"
`,
  now: `wait gV_Brew_Status == 601
wgt_SW_Advance_BH.visible = false
wgt_ALM~SB_Step~alarm_BH = false
${FERM_PICK}send_db "wgt_VAL_Post~boil~volume_RE"
`,
}, {
  name: 'Pick the fermentor (Brewzilla)',
  old: `wait gV_Brew_Status == 601
wgt_SW_Advance_BH.visible = false
remove_Chiller = Brewzilla
open_valve Brewzilla_Spigot
`,
  now: `wait gV_Brew_Status == 601
wgt_SW_Advance_BH.visible = false
remove_Chiller = Brewzilla
${FERM_PICK}open_valve Brewzilla_Spigot
`,
}, {
  name: 'Fermentor Status: OG Sample',
  old: `hop_alert "Fermenter"
wgt_SW_Advance_BH.visible = false
BM_22_DO@Pump_Pump_BH = false
`,
  now: `hop_alert "Fermenter"
fermentor_status "OG Sample"
wgt_SW_Advance_BH.visible = false
BM_22_DO@Pump_Pump_BH = false
`,
}, {
  name: 'Fermentor Status: OG Sample (Brewzilla)',
  old: `close_valve Brewzilla_Spigot
hop_alert "Fermenter"
recipe_steps "Transfer to Fermentor", "end"
`,
  now: `close_valve Brewzilla_Spigot
hop_alert "Fermenter"
fermentor_status "OG Sample"
recipe_steps "Transfer to Fermentor", "end"
`,
}, {
  name: 'Fermentor Status: Oxygenating',
  old: `gV_Brew_Status = 608
vSMsg = "Aerate the wort in the fermenter."
`,
  now: `gV_Brew_Status = 608
fermentor_status "Oxygenated"
vSMsg = "Aerate the wort in the fermentor."
`,
}, {
  name: 'Fermentor Status: Yeast',
  old: `gV_Brew_Status = 610
vSYeast = skn_rcp_Yeast_Name
`,
  now: `gV_Brew_Status = 610
fermentor_status "Yeasted"
vSYeast = skn_rcp_Yeast_Name
`,
}, {
  name: 'Fermentor Status: Yeast (Brewzilla)',
  old: `send_db "wgt_VAL_Original~gravity_RE"
send_db "wgt_VAL_Into~fermenter_RE"
recipe_steps "Clean", "start"
`,
  now: `send_db "wgt_VAL_Original~gravity_RE"
send_db "wgt_VAL_Into~fermenter_RE"
fermentor_status "Yeasted"
recipe_steps "Clean", "start"
`,
}, {
  name: 'Fermentor Status: Yeast (Brewzilla Airlock)',
  old: `send_db "wgt_VAL_Into~fermenter_RE"
[Airlock]
`,
  now: `send_db "wgt_VAL_Into~fermenter_RE"
fermentor_status "Yeasted"
[Airlock]
`,
}, {
  name: 'Start the fermentor',
  old: `wait gV_Brew_Status == 613
wgt_SW_Advance_BH.visible = false
recipe_steps "Transfer to Fermentor", "end"
`,
  now: `wait gV_Brew_Status == 613
wgt_SW_Advance_BH.visible = false
recipe_steps "Transfer to Fermentor", "end"
${FERM_START}`,
}, {
  name: 'Start the fermentor (Brewzilla Airlock)',
  old: `wait gV_Brew_Status == 613
wgt_SW_Advance_BH.visible = false
recipe_steps "Clean", "start"
`,
  now: `wait gV_Brew_Status == 613
wgt_SW_Advance_BH.visible = false
${FERM_START}recipe_steps "Clean", "start"
`,
}, {
  name: 'Start the fermentor (Brewzilla)',
  old: `fermentor_status "Yeasted"
recipe_steps "Clean", "start"
`,
  now: `fermentor_status "Yeasted"
${FERM_START}recipe_steps "Clean", "start"
`,
}];

// a Brew Day from before the step panel (Rule 16.19) is replaced whole by the sample's by lib/steppanel.js, which has these already
const preStepPanel = re => ({ test: t => re.test(t) || !t.includes('wgt_TXT_Step~Next_BH') });
const READY_CHECK = '//the fermentor\'s Ready check while the wort whirlpools and chills (Rule 16.22): Done = the brewer sets it Ready\nready_fermentor\n';
export const SPELL_FIXES = [{
  // Skynet writes Fermentor (OakBarn Brewery, 2026-12-26): the 4 on-screen lines the 3 Vessel Brew Day shipped with "fermenter", each only
  // while it is still exactly as shipped (a whole line, so a line the brewer changed is left alone). Only in catchUpFlow, after every other
  // fix, so the shipped stamps the other catch-ups know are not changed by it
  name: 'Fermentor spelling: Filling the fermenter',
  old: '\nvSMsg = "Filling the fermenter. Click when the kettle is empty."\n',
  now: '\nvSMsg = "Filling the fermentor. Click when the kettle is empty."\n',
}, {
  name: 'Fermentor spelling: Transferring to the Fermenter',
  old: '\nwgt_TMR_Step~timer_BH.label = "Transferring to the Fermenter"\n',
  now: '\nwgt_TMR_Step~timer_BH.label = "Transferring to the Fermentor"\n',
}, {
  name: 'Fermentor spelling: Fermenter Full?',
  old: '\nwgt_TXT_Step~Next_BH = "Fermenter Full?"\n',
  now: '\nwgt_TXT_Step~Next_BH = "Fermentor Full?"\n',
}, {
  name: 'Fermentor spelling: airlock on the fermenter',
  old: '\nvSMsg = "Put the airlock (or a blow off tube) on the fermenter and set it where it ferments at " + skn_rcp_Ferment_Temp + " " + skn_rcp_Temp_Units + "."\n',
  now: '\nvSMsg = "Put the airlock (or a blow off tube) on the fermentor and set it where it ferments at " + skn_rcp_Ferment_Temp + " " + skn_rcp_Temp_Units + "."\n',
}];
// fixes made after a shipped flow is known by its stamp (so the stamps below still match): words only
export const LATE_FIXES = [{
  // the Sanitize Brew Day Reminder (Rule 17.30) comes at 45 minutes left, so the 15 minute line no longer asks to sanitize the fermenter again
  name: 'Sanitize at 45 minutes',
  old: 'vSMsg = "Boiling. Put the chiller in to sanitize it, and get the fermenter clean, sanitized and ready for the wort."',
  now: 'vSMsg = "Boiling. Put the chiller in to sanitize it, and have the sanitized fermentor ready for the wort."',
}, {
  // the fermentor's Ready check at the end of the boil (Rule 16.22), once: the 3 Vessel sample while it whirlpools, the Brewzilla while it chills
  name: 'Fermentor Ready check', skip: /^ready_fermentor$/m,
  old: 'wgt_TXT_Step~Text~Top_BH = "Waiting on Whirlpooling. Click Override to advance early."\nwgt_SW_Advance_BH.visible = false\n',
  now: 'wgt_TXT_Step~Text~Top_BH = "Waiting on Whirlpooling. Click Override to advance early."\nwgt_SW_Advance_BH.visible = false\n' + READY_CHECK,
}, {
  name: 'Fermentor Ready check (Brewzilla)', skip: /^ready_fermentor$/m,
  old: 'wgt_TXT_Advance~label_BH = "Chilled?"\nwgt_SW_Advance_BH.visible = true\n',
  now: 'wgt_TXT_Advance~label_BH = "Chilled?"\nwgt_SW_Advance_BH.visible = true\n' + READY_CHECK,
}, ...[
  // the Brew Day readings (Rule 16.24; OakBarn Brewery, 2026-12-24, his list: "Pre Grain Strike Volume, Any addition to the Strike after
  // Grain added, Measure 1st Run Volume ... Second Running ... Pre Boil Volume, Post Boil Volume, Post Chill Volume right before Transfer to
  // Fermentor 1"): each one asked once, an empty box with Skynet's estimate beside it; Skynet works out the losses from them
  ['strike', 'transfer "HLT to Mash tun", skn_rcp_Strike_Volume\n', 'after'],
  ['strikeAdd', '//the HLT stays at the strike temperature until the grain is in, then heats the sparge water while the mash runs\n', 'before'],
  ['firstRun', 'BM_29_DO@Valve_E_To~fermenter_BH = false\n[Transfer_Sparge_Water]', 'mid', 'BM_29_DO@Valve_E_To~fermenter_BH = false\n'],
  ['secondRun', 'sleep 1000\nrecipe_steps "Mash", "end"', 'mid', 'sleep 1000\n'],
  ['preBoil', 'wait gV_Brew_Status == 311\nwgt_SW_Advance_BH.visible = false\n', 'after'],
  ['postBoil', 'wait gV_Brew_Status == 481\nwgt_SW_Advance_BH.visible = false\nwgt_ALM~SB_Step~alarm_BH = false\n', 'after'],
  ['postChill', 'pick_fermentor\nsend_db "wgt_VAL_Post~boil~volume_RE"\n', 'mid', 'pick_fermentor\n'],
  ['intoFerm', 'wait gV_Brew_Status == 605\nwgt_SW_Advance_BH.visible = false\n', 'after'],
].map(([k, old, where, head]) => {
  const line = `read_volume "${k}"\n`;
  const re = new RegExp(`^read_volume "${k}"$`, 'm');
  return { name: `Brew Day reading ${k}`, skip: preStepPanel(re), old,
    now: where === 'after' ? old + line : where === 'before' ? line + old : head + line + old.slice(head.length) };
}), {
  name: 'Hot Side comment', skip: preStepPanel(/^brew_comment "hot"$/m),
  old: 'send_db "wgt_VAL_Original~gravity_RE"\nsend_db "wgt_VAL_Into~fermenter_RE"\n',
  now: 'send_db "wgt_VAL_Original~gravity_RE"\nsend_db "wgt_VAL_Into~fermenter_RE"\n//all the wort has left the Hot Side: a comment for the Brew Report, may be left empty (Rule 16.24)\nbrew_comment "hot"\n',
}, {
  name: 'Pre-boil words', skip: preStepPanel(/$^/), old: 'Enter the pre-boil volume and gravity on the Reporting Tab."', now: 'Enter the pre-boil gravity on the Reporting Tab. Skynet asks the volume next."',
}, {
  name: 'Post-boil words', skip: preStepPanel(/$^/), old: '. Enter the post-boil volume. Hoses and fermenter ready?"', now: '. Hoses and fermentor ready? Skynet asks the volume in the kettle next."',
}, {
  name: 'Post-boil words (with the kettle temperature)', skip: preStepPanel(/$^/), old: '. Enter the post-boil volume. Hoses and fermenter ready?"', now: '. Hoses and fermentor ready? Skynet asks the volume in the kettle next."',
}, {
  name: 'OG words', skip: preStepPanel(/$^/), old: 'then enter the Original Gravity and the volume in the fermenter on the Reporting Tab."', now: 'then enter the Original Gravity on the Reporting Tab. Skynet asks the volume in the fermentor next."',
}];
const lateFix = (t, done) => { for (const f of LATE_FIXES) if (!f.skip?.test(t) && t.includes(f.old)) { t = t.replace(f.old, f.now); done.push(f.name); } return t; };
export const FLOW_FIXES = [{
  // the Equipment check once after the Recipe (PR 965 test run, new item 3; Rule 16.21)
  name: 'Equipment check',
  old: 'recipe_steps "PreBrew", "end"\n//Can Kit',
  now: 'recipe_steps "PreBrew", "end"\n//Equipment check (Rule 16.21): once, after the Recipe and before the Manifold is first used, one blue list with one Done: the Manual\n//valves and how they start, the pumps, the chillers and the hoses. The Manifold Set check (Rule 16.17) still comes every time\ncheck_equipment\n//Can Kit',
}, {
  name: 'Mash Step 1 order',
  old: `vVStep = skn_rcp_Mash_Step_1_Time
vVStep = vVStep / 60 * vVScale
vT_Step = vVStep
wgt_TMR_Step~timer_BH.countdown = true
wgt_TMR_Step~timer_BH = vT_Step
start "wgt_TMR_Step~timer_BH"
hop_alert "Mash"
vSMsg = "Mash step 1: holding " + skn_rcp_Mash_Step_1_Temp + " " + skn_rcp_Temp_Units + ". Recirculating."
wgt_TMR_Step~timer_BH.label = "Mashing Step 1"
wgt_TXT_Step~text_BH = vSMsg
wgt_TXT_Advance~label_BH = "Mashing: step 1"
wgt_SW_Advance_BH.visible = false
`,
  now: `// the screen says Mash step 1 first, then the Mash hops are asked for (their Alarm holds the Process until clicked), and only then
// the mash timer starts, so it never runs out under the old Vorlauf words while the hops wait (2026-12-18)
stop "wgt_TMR_Step~timer_BH"
vSMsg = "Mash step 1: holding " + skn_rcp_Mash_Step_1_Temp + " " + skn_rcp_Temp_Units + ". Recirculating."
wgt_TMR_Step~timer_BH.label = "Mashing Step 1"
wgt_TXT_Step~text_BH = vSMsg
wgt_TXT_Advance~label_BH = "Mashing: step 1"
wgt_SW_Advance_BH.visible = false
hop_alert "Mash"
vVStep = skn_rcp_Mash_Step_1_Time
vVStep = vVStep / 60 * vVScale
vT_Step = vVStep
wgt_TMR_Step~timer_BH.countdown = true
wgt_TMR_Step~timer_BH = vT_Step
start "wgt_TMR_Step~timer_BH"
`,
}, {
  // Rule 17.28 pt 6 (OakBarn Brewery, 2026-12-20): with a Target water that is not Tap Water the water is built at Set Waters, so the
  // Fill_HLT tap water fill is skipped
  name: 'Built water skips the tap fill',
  old: `wgt_TXT_Step~Text~Top_BH = "Waiting on Filling the HLT. Click Override to advance early."
transfer "Tap Water to HLT", skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume
`,
  now: `wgt_TXT_Step~Text~Top_BH = "Waiting on Filling the HLT. Click Override to advance early."
//Rule 17.28: a Target water that is not Tap Water was built at Set Waters (the end of PreBrew), so the HLT is not filled with tap water
if skn_rcp_Water_Built == false
\ttransfer "Tap Water to HLT", skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume
endif
`,
}, {
  name: 'Built water in the Brewzilla',
  old: `	vSMsg = "Put the grain basket in. Fill the Brewzilla with " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + " of strike water: use a Fire Hose or Manifold button on the Water Tab, or fill it by hand. Enter the strike volume on the Reporting Tab."
endif
[Fill_Brewzilla]
`,
  now: `	vSMsg = "Put the grain basket in. Fill the Brewzilla with " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + " of strike water: use a Fire Hose or Manifold button on the Water Tab, or fill it by hand. Enter the strike volume on the Reporting Tab."
endif
//Rule 17.28: a Target water that is not Tap Water was built at Set Waters, so the strike water is in the Brewzilla already
if skn_rcp_Water_Built == true
	vSMsg = "Put the grain basket in. The strike water, " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + ", was built at Set Waters and is in the Brewzilla. Enter the strike volume on the Reporting Tab."
endif
[Fill_Brewzilla]
`,
}];
// Named Sections (Rule 16.18, OakBarn Brewery, 2026-12-19: "We could add Sections to the Process [Fill_HLT] Start at Line 502"):
// the Brew Day steps were numbered ([SectionBrew102] with step "SectionBrew102"), so the Testing bar said "SectionBrew102". Each one
// gets a plain name from the words its Step timer shows, the same name on its [Section] line and its step line. Only the two lines
// Skynet shipped are renamed (and any goto to that Section); a Section the brewer renamed, or a name the Process already uses, is left.
export const SECTION_NAMES = {
  'Checking the Recipe': 'Check_Recipe', 'Filling the HLT': 'Fill_HLT', 'Strike Water Ready': 'Strike_Water_Ready',
  'Transferring Strike Water': 'Transfer_Strike_Water', 'Adding the Grain': 'Add_Grain', 'Vorlauf': 'Vorlauf',
  'Raising to Mash Step 2': 'Raise_To_Mash_Step_2', 'Raising to Mash Step 3': 'Raise_To_Mash_Step_3',
  'Adding 1st Wort Hops': 'First_Wort_Hops', 'Transferring 1st Run': 'Transfer_1st_Run', 'Transferring Sparge Water': 'Transfer_Sparge_Water',
  'Settling the Mash': 'Settle_Mash', 'Transferring 2nd Run': 'Transfer_2nd_Run', 'Pre Boil Readings': 'Pre_Boil_Readings',
  'Hot Break': 'Hot_Break', 'Boil Done': 'End_Of_Boil', 'Adding Whirlpool Hops': 'Whirlpool_Hops', 'Ready to Transfer': 'Ready_To_Transfer',
  'Transferring to the Fermenter': 'Transfer_To_Fermenter', 'Transferring to the Fermentor': 'Transfer_To_Fermenter', 'OG Readings': 'OG_Readings', 'Aerating': 'Aerate',
  'Pitching the Yeast': 'Pitch_Yeast', 'Cleaning (PBW)': 'Clean_PBW', 'Rinsing': 'Rinse',
  // the Brewzilla 3 sample's own steps
  'Filling the Brewzilla': 'Fill_Brewzilla', 'Heating Strike Water': 'Heat_Strike_Water', 'Doughing In': 'Dough_In',
  'Heating to Mash Step 2': 'Heat_To_Mash_Step_2', 'Heating to Mash Step 3': 'Heat_To_Mash_Step_3', 'Mash Out': 'Mash_Out',
  'Lifting and Sparging': 'Lift_And_Sparge', 'Heating for the Extract': 'Heat_For_Extract', 'Adding the Extract': 'Add_Extract',
  'Heating to a Boil': 'Heat_To_Boil', 'Chilling': 'Chill',
};
const TIMER_WORDS = /^wgt_TMR_Step~timer_BH\.label = "([^"]+)"$/;
// the text with its numbered Sections named, and the old -> new names
export function nameSections(text) {
  const lines = String(text ?? '').split('\n'), named = [];
  const used = new Set(lines.map(l => /^\[(.*)\]$/.exec(l.trim())?.[1]).filter(Boolean));
  for (let i = 0; i < lines.length - 1; i++) {
    const old = /^\[(SectionBrew\d+)\]$/.exec(lines[i])?.[1];
    if (!old) continue;
    const st = /^step ([\d.]+) "(.*)"$/.exec(lines[i + 1]);
    if (!st || st[2] !== old) continue;
    let words = null;
    for (let j = i + 2; j < lines.length && !/^\[/.test(lines[j]); j++) { const m = TIMER_WORDS.exec(lines[j].trim()); if (m) { words = m[1]; break; } }
    const name = SECTION_NAMES[words];
    if (!name || used.has(name)) continue;
    lines[i] = `[${name}]`; lines[i + 1] = `step ${st[1]} "${name}"`; used.add(name); named.push([old, name]);
  }
  let t = lines.join('\n');
  for (const [o, n] of named) t = t.replaceAll(`goto "${o}"`, `goto "${n}"`);
  return { text: t, named };
}
// the fixed text, and the names of the fixes made (none: the same text)
export function fixFlowText(text, { ferm = true } = {}) {
  let t = String(text ?? '').replace(/\r\n/g, '\n'); const done = [];
  for (const f of FLOW_FIXES) if (t.includes(f.old)) { t = t.replace(f.old, f.now); done.push(f.name); }
  const s = nameSections(t);
  if (s.named.length) { t = s.text; done.push(`Named Sections (${s.named.length})`); }
  for (const f of FLOW_FIXES) if (!done.includes(f.name) && t.includes(f.old)) { t = t.replace(f.old, f.now); done.push(f.name); }      // a fix that needs the Section names
  // the Fermentor Status lines only where the Brew Day asks which fermentor (a BrewDay_Flow with no such place gets none of them)
  if (ferm) { const x = fermFlowText(t); t = x.text; done.push(...x.done); t = lateFix(t, done); }
  return { text: t, done };
}
// the Fermentation Schedule lines (Rule 16.20) on their own: a shipped flow is known by its stamp BEFORE them (the stamps below)
export function fermFlowText(text) {
  let t = String(text ?? ''); const done = [];
  for (const f of FERM_FIXES) if (t.includes(f.old) && (f.name.startsWith('Pick') || /^pick_fermentor$/m.test(t)) && !(f.name.startsWith('Start') && /^start_fermentor$/m.test(t))) { t = t.replace(f.old, f.now); done.push(f.name); }
  return { text: t, done };
}
// The standard Brew Day steps (OakBarn Brewery, 2026-12-19 Brew Steps list, plan in the private repo; Rule 16.1): a BrewDay_Flow
// still exactly as Skynet shipped it before them is replaced by the 3 Vessel sample's own: Heat_Strike_Start (heat now or at a
// time of day), Start_Brew_Day (the Brew day timer starts there), Heat_Strike_Water, the sparge water heated once the grain is in,
// the fermenter got ready during the boil, and Airlock before Clean. One the brewer changed is left alone.
const SAMPLE_FLOW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples', 'configs', 'three-vessel-one-pump', 'processes', 'BrewDay_Flow.txt');
// 2026-12-21: the two shipped after them (PR 907 and the Widget Type codes) get the vessel roles and the Extract path the same way
export const SHIPPED_BEFORE_STEPS = ['65d48c8120d018b5', '992750adbe520966', 'e79cbb3cbad9422b', '3fb777c0af88d616', '9c8e20e29d9413f6'];
// The Brewzilla 3 sample's own (an All in One, 2026-12-21): a BrewDay_Flow still exactly as Skynet shipped it there gets Start of Brew Day,
// the sparge water heated elsewhere, the Steep for a Partial Grain only, and the Airlock
const BREWZILLA_FLOW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'sample_schemas', 'brewzilla-3', 'processes', 'BrewDay_Flow.txt');
export const BREWZILLA_SHIPPED = ['23d8814fe909b545', 'd30b685ad9b9d744', '8cad00276f465dbb', 'a017a4020a0f154d', '3b956ab58b83ed03', '24070574de7ecf3c'];
// 2026-12-24 (OakBarn Brewery: "get the All in One and BIAB processes corrected as they will be very similar"): a Brewzilla BrewDay_Flow that is,
// after the fixes above, still as Skynet shipped it before the one All in One Brew Day (PR 998, with the Grain Holder words of PR 1002, or PR 1008's before the Manifold rows)
// becomes it: the words, switches, pump and outlets from the vessel (Rule 5.52). Last, so every older one gets there too.
export const AIO_FLOW_BEFORE = ['7aaf3496f09a2abc', '56488f17447948b7', 'be347d5703035c78'];
export const flowStamp = t => crypto.createHash('sha256').update(String(t ?? '').replace(/\r\n?/g, '\n')).digest('hex').slice(0, 16);
// engine: lib/engine.js (exists, read, write; check and backup when it has them). Returns the fixes made.
export function catchUpFlow(engine, name = 'BrewDay_Flow') {
  if (!engine.exists(name)) return [];
  let { text, done } = fixFlowText(engine.read(name), { ferm: false });
  const stamp = flowStamp(text), from = SHIPPED_BEFORE_STEPS.includes(stamp) ? SAMPLE_FLOW : BREWZILLA_SHIPPED.includes(stamp) ? BREWZILLA_FLOW : null;
  if (name === 'BrewDay_Flow' && from) {
    let now = null; try { now = fs.readFileSync(from, 'utf8'); } catch { }
    if (now && !(engine.check?.(now).errors.length)) { engine.backup?.(name); text = now; done = [...done, 'Standard Brew Day steps']; }
  }
  { const x = fermFlowText(text); text = x.text; done = [...done, ...x.done]; }      // the sample has them already: nothing more there
  text = lateFix(text, done);
  { const g = grainFlowText(text); text = g.text; done = [...done, ...g.done]; }      // the Grain Holder words (Rule 5.52), last
  if (name === 'BrewDay_Flow' && AIO_FLOW_BEFORE.includes(flowStamp(text))) {
    let now = null; try { now = fs.readFileSync(BREWZILLA_FLOW, 'utf8'); } catch { }
    if (now && !(engine.check?.(now).errors.length)) { engine.backup?.(name); text = now; done = [...done, 'One All in One Brew Day']; }
  }
  for (const f of SPELL_FIXES) if (text.includes(f.old)) { text = text.replace(f.old, f.now); done = [...done, f.name]; }      // Fermentor (2026-12-26)
  { const x = noSpargeFlowText(text); text = x.text; done = [...done, ...x.done]; }      // No Sparge (Rule 17.32)
  { const x = noBoilFlowText(text); text = x.text; done = [...done, ...x.done]; }      // No Boil (Rule 17.33)
  { const x = lowOxygenFlowText(text); text = x.text; done = [...done, ...x.done]; }      // Low Oxygen (Rule 17.34)
  { const m = modeFlowText(text); text = m.text; done = [...done, ...m.done]; }      // ask_mode (Rule 10.15), very last
  if (done.length) engine.write(name, text);
  return done;
}
// No Sparge (Rule 17.32; OakBarn Brewery, 2026-12-29: "No Sparge would skip the Sparge and Second Run is all"): all the water goes in
// at the strike, so a No Sparge Recipe skips the sparge water (heating it and moving it) and the second runnings; everything else runs as
// before. A Brew Day on the Brain gets these lines once, only where the lines Skynet shipped are still there as shipped.
const NS = 'if skn_rcp_Sparge_Type == "none"\n';
// the wort left in the Manifold, pushed into the Boil Kettle with a little HLT water after the last runnings (every Sparge Type)
// (first shipped as an if around the transfer; push_manifold since 2026-12-29: with 2 vessels it picks the Manifold's way, asked when it has more than one)
const PUSH_OLD = (tab = '') => `${tab}//the wort left in the Manifold is pushed into the Boil Kettle with a little water from the HLT (Rule 17.32; OakBarn Brewery,
${tab}//2026-12-29: "there could be a good amount of wort in the manifold"; "Yes the HLT to Push it"). 0 = no push (Default settings)
${tab}if skn_rcp_Push_Volume > 0 and skn_Brew~Kettle_1.pushRow != ""
${tab}\ttransfer skn_Brew~Kettle_1.pushRow, skn_rcp_Push_Volume
${tab}endif
`;
const PUSH = (tab = '') => `${tab}//the wort left in the Manifold is pushed into the Boil Kettle with a little water from the HLT (Rule 17.32; OakBarn Brewery,
${tab}//2026-12-29: "there could be a good amount of wort in the manifold"; "Yes the HLT to Push it"); a 2 vessel Manifold pushes its own way,
${tab}//asked when it has more than one ("If a 2 Vessel brewer has more than 1, ask on brew day"). 0 = no push (Default settings)
${tab}push_manifold
`;
export const NO_SPARGE_FIXES = [{
  name: 'Push the Manifold: one command', mark: 'push_manifold\n', all: true,
  old: PUSH_OLD(), now: PUSH(),
}, {
  name: 'Push the Manifold: one command (No Sparge)', mark: '\tpush_manifold\n',
  old: PUSH_OLD('\t'), now: PUSH('\t'),
}, {
  name: 'No Sparge: HLT off after the strike', mark: '//No Sparge (Rule 17.32): the HLT is empty',
  old: 'transfer "HLT to Mash tun", skn_rcp_Strike_Volume\nread_volume "strike"\n',
  now: 'transfer "HLT to Mash tun", skn_rcp_Strike_Volume\nread_volume "strike"\n//No Sparge (Rule 17.32): the HLT is empty, all the water went in at the strike, so its heat goes off now\n' + NS + '\tskn_HLT_1.heater = off\nendif\n',
}, {
  name: 'No Sparge: no sparge water to heat', mark: '//No Sparge (Rule 17.32): no sparge water to heat in the HLT',
  old: '//the HLT stays at the strike temperature until the grain is in, then heats the sparge water while the mash runs\nskn_HLT_1.setpoint = skn_rcp_Sparge_Temp\n',
  now: '//the HLT stays at the strike temperature until the grain is in, then heats the sparge water while the mash runs\n//No Sparge (Rule 17.32): no sparge water to heat in the HLT\nif skn_rcp_Sparge_Type != "none"\n\tskn_HLT_1.setpoint = skn_rcp_Sparge_Temp\nendif\n',
}, {
  name: 'No Sparge: Vorlauf words', mark: '//No Sparge (Rule 17.32): no sparge water in the words',
  old: 'vSMsg = "Recirculating the mash (vorlauf). The HLT heats the sparge water. Click when the wort runs clear."\n',
  now: 'vSMsg = "Recirculating the mash (vorlauf). The HLT heats the sparge water. Click when the wort runs clear."\n//No Sparge (Rule 17.32): no sparge water in the words\n' + NS + '\tvSMsg = "Recirculating the mash (vorlauf). Click when the wort runs clear."\nendif\n',
}, {
  name: 'No Sparge: skip the sparge and second runnings', mark: '//No Sparge (Rule 17.32): the first runnings are all the wort',
  old: 'read_volume "firstRun"\n[Transfer_Sparge_Water]\n',
  now: 'read_volume "firstRun"\n//No Sparge (Rule 17.32): the first runnings are all the wort, so the sparge and the second runnings are skipped. Short of the\n//PreBoil Volume: top off the Boil Kettle with water (the Recipe tab says how much)\n' + NS + '\trecipe_steps "Mash", "end"\n\trecipe_steps "Boil", "start"\n' + PUSH('\t') + '\tgoto "Pre_Boil_Readings"\nendif\n[Transfer_Sparge_Water]\n',
}, {
  // every place the runnings end and the boil starts (batch, and the fly sparge of the 3 Vessel 2 Pump sample), only where the HLT has a row
  name: 'Push the Manifold wort to the kettle', mark: '\npush_manifold\n', all: true, needs: 'transfer "HLT to Mash tun"',
  old: 'recipe_steps "Boil", "start"\ngoto "Pre_Boil_Readings"\n',
  now: 'recipe_steps "Boil", "start"\n' + PUSH() + 'goto "Pre_Boil_Readings"\n',
}, {
  name: 'The HLT holds the push water too', mark: 'skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume + skn_rcp_Push_Volume', needs: '\npush_manifold\n',
  old: 'transfer "Tap Water to HLT", skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume\n',
  now: 'transfer "Tap Water to HLT", skn_rcp_Strike_Volume + skn_rcp_Sparge_Volume + skn_rcp_Push_Volume\n',
}, {
  name: 'No Sparge: All in One sparge water not heated', mark: '//No Sparge (Rule 17.32): no sparge water to heat in its own pot',
  old: 'step 1.00028 "Heat_Sparge_Water"\n',
  now: 'step 1.00028 "Heat_Sparge_Water"\n//No Sparge (Rule 17.32): no sparge water to heat in its own pot\n' + NS + '\tgoto "Mash_Step_1"\nendif\n',
}, {
  name: 'No Sparge: All in One lift and drain only', mark: '//No Sparge (Rule 17.32): lift and drain only',
  old: 'stop "wgt_TMR_Step~timer_BH"\nwgt_TMR_Step~timer_BH.countdown = false\nwgt_TMR_Step~timer_BH = 00:00:00\nstart "wgt_TMR_Step~timer_BH"\nwgt_TMR_Step~timer_BH.label = "Lifting and Sparging"\n',
  now: '//No Sparge (Rule 17.32): lift and drain only, no sparge water; short of the PreBoil Volume, top off with water\n' + NS
    + '\tvSMsg = "Lift the " + skn_Mash~Tun_1.grain + " and rest it on top to drain (no sparge) until the " + vSName + " has " + skn_rcp_Boil_Volume + " " + skn_rcp_Volume_Units + ". Short of it: top off with water. Put any first wort hops in."\n'
    + '\tif skn_Mash~Tun_1.grain == "BIAB bag"\n\t\tvSMsg = "Lift and drain the BIAB bag (no sparge) until the " + vSName + " has " + skn_rcp_Boil_Volume + " " + skn_rcp_Volume_Units + ". Short of it: top off with water. Put any first wort hops in."\n\tendif\nendif\n'
    + 'stop "wgt_TMR_Step~timer_BH"\nwgt_TMR_Step~timer_BH.countdown = false\nwgt_TMR_Step~timer_BH = 00:00:00\nstart "wgt_TMR_Step~timer_BH"\nwgt_TMR_Step~timer_BH.label = "Lifting and Sparging"\n',
}, {
  name: 'No Sparge: All in One no sparge water sent', mark: 'if skn_Mash~Tun_1.fillRow != "" and skn_rcp_Sparge_Type != "none"',
  old: 'if skn_Mash~Tun_1.fillRow != ""\n\ttransfer skn_Mash~Tun_1.fillRow, skn_rcp_Sparge_Volume\n',
  now: 'if skn_Mash~Tun_1.fillRow != "" and skn_rcp_Sparge_Type != "none"\n\ttransfer skn_Mash~Tun_1.fillRow, skn_rcp_Sparge_Volume\n',
}];
export function noSpargeFlowText(text) {
  let t = String(text ?? ''); const done = [];
  for (const f of NO_SPARGE_FIXES) if (!t.includes(f.mark) && t.includes(f.old) && (!f.needs || t.includes(f.needs))) { t = f.all ? t.replaceAll(f.old, f.now) : t.replace(f.old, f.now); done.push(f.name); }
  return { text: t, done };
}
// Simulation or Real (Rule 10.15; OakBarn Brewery, 2026-12-25: "with a Blue Pop up to start in Real Mode As the very first step on a Brew Day"):
// a BrewDay_Flow on the Brain with Skynet's first step line and no ask_mode gets it right under that line, once
const START_STEP = 'step 1.00000 "Start"\n';
export const MODE_LINES = '//Simulation or Real (Rule 10.15): in Simulation, one blue pop-up to Start in Real mode or Stay in Simulation; on the Real boards it goes straight on\nask_mode\n';
export function modeFlowText(text) {
  const t = String(text ?? '');
  if (/^\s*ask_mode\s*$/mi.test(t) || !t.includes(START_STEP)) return { text: t, done: [] };
  return { text: t.replace(START_STEP, START_STEP + MODE_LINES), done: ['Start in Real mode? (ask_mode)'] };
}

// The Grain Holder words (Rule 5.52; OakBarn Brewery, 2026-12-24: "BIAB is like an ALL in ONE, just the Steps might be slightly
// different ie Lift and Drain the BIAB Bag versus Drain the Malt Pipe"): the All in One Brew Day said "grain basket" for every
// All in One. Now its words follow skn_Mash~Tun_1.grain ("BIAB bag", "malt pipe" or "grain basket"), a BIAB bag goes in once the
// water is hot, and each time the mash is heated with the bag in, the words ask to lift it off the bottom or stir, so it does not
// scorch. A Brew Day already on the Brain gets the same words once: the Brewzilla sample's BrewDay_Flow (GRAIN_FLOW_FIXES, in catchUpFlow), and the
// Brew_n_ Processes ☰ Menu > Brew Process built from the 1 Vessel Templates (grainBrewText). Only the exact lines Skynet shipped change.
const BAG = 'skn_Mash~Tun_1.grain == "BIAB bag"', NONE = 'skn_Mash~Tun_1.grain == "none"';
const HOLDER = '" + skn_Mash~Tun_1.grain + "';
const BAG_HEAT = '\nif ' + BAG + '\n\tvSMsg = vSMsg + " The BIAB bag is in: lift it off the bottom, or stir, while it heats so it does not scorch."\nendif';
export const GRAIN_FLOW_FIXES = [{
  name: 'Grain Holder words: names',
  old: 'new string vSHops\n',
  now: 'new string vSHops\nnew string vSGrainIn\nnew string vSGrainOut\n',
}, {
  name: 'Grain Holder words: fill',
  old: 'of sparge water to the pot where you heat it, and put the grain basket in. Enter the strike volume on the Reporting Tab."\n',
  now: 'of sparge water to the pot where you heat it" + vSGrainIn + " Enter the strike volume on the Reporting Tab."\n',
}, {
  name: 'Grain Holder words: fill words',
  old: '//Recipe Level 4 is All Grain: the grain basket and a mash. Levels 1 to 3 (Can Kit, Extract, Partial Grain) are extract brews\n',
  now: '//Recipe Level 4 is All Grain: the grain holder and a mash. Levels 1 to 3 (Can Kit, Extract, Partial Grain) are extract brews\n'
    + '//the words follow the Grain Holder (Rule 5.52): a BIAB bag goes in at dough in, once the water is hot, so it never sits on a hot bottom\n'
    + 'vSGrainIn = ", and put the ' + HOLDER + ' in."\nif ' + BAG + '\n\tvSGrainIn = ". The BIAB bag goes in at dough in, once the water is hot."\nelseif ' + NONE + '\n\tvSGrainIn = "."\nendif\n',
}, {
  name: 'Grain Holder words: built water',
  old: '\tvSMsg = "Put the grain basket in. The strike water, " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + ", was built at Set Waters and is in the Brewzilla. Enter the strike volume on the Reporting Tab."\n',
  now: '\tvSMsg = "The strike water, " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + ", was built at Set Waters and is in the Brewzilla" + vSGrainIn + " Enter the strike volume on the Reporting Tab."\n',
}, {
  name: 'Grain Holder words: dough in',
  old: 'vSMsg = "Dough in: stir the grain into the basket a little at a time, no dry clumps. Then put the top screen on. Mash at " + skn_rcp_Mash_Step_1_Temp + " " + skn_rcp_Temp_Units + "."\n',
  now: 'vSMsg = "Dough in: stir the grain into the ' + HOLDER + ' a little at a time, no dry clumps. Then put the top screen on. Mash at " + skn_rcp_Mash_Step_1_Temp + " " + skn_rcp_Temp_Units + "."\n'
    + 'if ' + BAG + '\n\tvSMsg = "Dough in: put the BIAB bag in the hot water, then stir the grain into it a little at a time, no dry clumps. Mash at " + skn_rcp_Mash_Step_1_Temp + " " + skn_rcp_Temp_Units + "."\nelseif ' + NONE + '\n\tvSMsg = "Dough in: stir the grain into the water a little at a time, no dry clumps. Mash at " + skn_rcp_Mash_Step_1_Temp + " " + skn_rcp_Temp_Units + "."\nendif\n',
}, ...[2, 3].map(n => ({
  name: `Grain Holder words: mash step ${n}`,
  old: `vSMsg = "Mash step ${n}: heating to " + skn_rcp_Mash_Step_${n}_Temp + " " + skn_rcp_Temp_Units + ". Click when the Brewzilla screen shows it."\n`,
  now: `vSMsg = "Mash step ${n}: heating to " + skn_rcp_Mash_Step_${n}_Temp + " " + skn_rcp_Temp_Units + ". Click when the Brewzilla screen shows it."` + BAG_HEAT + '\n',
})), {
  name: 'Grain Holder words: mash out',
  old: 'vSMsg = "Mash out (if the Recipe has one: " + skn_rcp_Mash_Out_Temp + " " + skn_rcp_Temp_Units + "). Click when it is there, or now if there is none."\n',
  now: 'vSMsg = "Mash out (if the Recipe has one: " + skn_rcp_Mash_Out_Temp + " " + skn_rcp_Temp_Units + "). Click when it is there, or now if there is none."' + BAG_HEAT + '\n',
}, {
  name: 'Grain Holder words: lift',
  old: 'gV_Brew_Status = 300\nvSMsg = "Lift the grain basket and rest it on top to drain. Sparge (rinse) the grain with water at " + skn_rcp_Sparge_Temp + " " + skn_rcp_Temp_Units + " until the Brewzilla has " + skn_rcp_Boil_Volume + " " + skn_rcp_Volume_Units + ". Put any first wort hops in."\n',
  now: 'gV_Brew_Status = 300\n//no Grain Holder (Rule 5.52): nothing to lift or drain, so the step is skipped\nif ' + NONE + '\n\tprint "No grain holder: the lift and sparge step is skipped"\n\tgoto "Lift_Done"\nendif\n'
    + 'vSMsg = "Lift the ' + HOLDER + ' and rest it on top to drain. Sparge (rinse) the grain with water at " + skn_rcp_Sparge_Temp + " " + skn_rcp_Temp_Units + " until the Brewzilla has " + skn_rcp_Boil_Volume + " " + skn_rcp_Volume_Units + ". Put any first wort hops in."\n'
    + 'vSGrainOut = "Basket Out?"\nif skn_Mash~Tun_1.grain == "malt pipe"\n\tvSGrainOut = "Malt Pipe Out?"\nendif\n'
    + 'if ' + BAG + '\n\tvSMsg = "Lift and drain the BIAB bag. Sparge (rinse) the grain with water at " + skn_rcp_Sparge_Temp + " " + skn_rcp_Temp_Units + " until the Brewzilla has " + skn_rcp_Boil_Volume + " " + skn_rcp_Volume_Units + ". Put any first wort hops in."\n\tvSGrainOut = "Bag Out?"\nendif\n',
}, {
  name: 'Grain Holder words: lift button',
  old: 'wgt_TXT_Advance~label_BH = "Basket Out?"\nwgt_SW_Advance_BH.visible = true\nwait gV_Brew_Status == 301\nwgt_SW_Advance_BH.visible = false\n',
  now: 'wgt_TXT_Advance~label_BH = vSGrainOut\nwgt_SW_Advance_BH.visible = true\nwait gV_Brew_Status == 301\nwgt_SW_Advance_BH.visible = false\n[Lift_Done]\n',
}, {
  name: 'Grain Holder words: about',
  old: '//All Grain (Recipe Level 4): mash in the grain basket, lift it and sparge.',
  now: '//All Grain (Recipe Level 4): mash in the grain holder (basket, malt pipe or BIAB bag), lift it and sparge.',
}];
// the whole set or nothing: a BrewDay_Flow that has every old line (the Brewzilla sample as shipped), and none of them changed yet
export function grainFlowText(text) {
  let t = String(text ?? '').replace(/\r\n?/g, '\n');
  if (t.includes('skn_Mash~Tun_1.grain') || !GRAIN_FLOW_FIXES.every(f => t.includes(f.old))) return { text, done: [] };
  for (const f of GRAIN_FLOW_FIXES) t = t.replace(f.old, f.now);
  return { text: t, done: ['Grain Holder words'] };
}
// the Brew_n_ Processes built from the 1 Vessel Templates: the lines the build made from the old Template, made again as the new one
// makes them (the mash steps' numbers and the picked probe stay as built)
const BAG_ASK = (temp, words) => `  if ${'{{c}}'}${BAG}\n    ask "Heating to " + ${temp} + skn_rcp_Temp_Units + "${words} with the BIAB bag in: lift the bag off the bottom, or stir, while it heats so it does not scorch. Press Done when it is off the bottom."\n  endif\n`;
export const GRAIN_BREW_FIXES = {
  Skynet_Heat_Strike_1_Vessel: [[
    'ask "Put the grain basket in, and fill the vessel with " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + " of water (all of it for a full volume mash). Press Done when it is in."\n',
    '//the words follow the vessel\'s Grain Holder (Rule 5.52): a BIAB bag goes in at strike, so it never sits on a hot bottom while the water heats\nif ' + BAG + '\n  ask "Fill the vessel with " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + " of water (all of it for a full volume mash). The BIAB bag goes in once the water is hot. Press Done when the water is in."\nelseif ' + NONE + '\n  ask "Fill the vessel with " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + " of water (all of it for a full volume mash). Press Done when the water is in."\nelse\n  ask "Put the ' + HOLDER + ' in, and fill the vessel with " + skn_rcp_Strike_Volume + " " + skn_rcp_Volume_Units + " of water (all of it for a full volume mash). Press Done when it is in."\nendif\n',
  ]],
  Skynet_Strike_1_Vessel: [[
    'ask "Add the grain (" + skn_rcp_Total_Grain_Weight + " " + skn_rcp_Weight_Units + ") to the basket slowly: add, stir, add, stir, and stir out every dough ball. Press Done when it is all in."\n',
    'if ' + BAG + '\n  ask "Put the BIAB bag in the hot water, then add the grain (" + skn_rcp_Total_Grain_Weight + " " + skn_rcp_Weight_Units + ") slowly: add, stir, add, stir, and stir out every dough ball. Press Done when it is all in."\nelseif ' + NONE + '\n  ask "Add the grain (" + skn_rcp_Total_Grain_Weight + " " + skn_rcp_Weight_Units + ") to the water slowly: add, stir, add, stir, and stir out every dough ball. Press Done when it is all in."\nelse\n  ask "Add the grain (" + skn_rcp_Total_Grain_Weight + " " + skn_rcp_Weight_Units + ") to the ' + HOLDER + ' slowly: add, stir, add, stir, and stir out every dough ball. Press Done when it is all in."\nendif\n',
  ]],
  Skynet_Mash_1_Vessel: [[
    'step "Lift the grain basket"\nhop_alert "1st Wort"\nask "Lift the grain basket and let it drain. Rinse (sparge) the grain with water at " + skn_rcp_Sparge_Temp + skn_rcp_Temp_Units + " until the vessel has " + skn_rcp_Boil_Volume + " " + skn_rcp_Volume_Units + ". Put any first wort hops in. Press Done when the basket is out."\n',
    'step "Lift the grain"\nhop_alert "1st Wort"\nif ' + BAG + '\n  ask "Lift and drain the BIAB bag. Rinse (sparge) the grain with water at " + skn_rcp_Sparge_Temp + skn_rcp_Temp_Units + " until the vessel has " + skn_rcp_Boil_Volume + " " + skn_rcp_Volume_Units + ". Put any first wort hops in. Press Done when the bag is out."\nelseif ' + NONE + '\n  //no Grain Holder: nothing to lift or drain (Rule 5.52)\n  print "No grain holder: the lift and drain step is skipped"\nelse\n  ask "Lift the ' + HOLDER + ' and let it drain. Rinse (sparge) the grain with water at " + skn_rcp_Sparge_Temp + skn_rcp_Temp_Units + " until the vessel has " + skn_rcp_Boil_Volume + " " + skn_rcp_Volume_Units + ". Put any first wort hops in. Press Done when it is out."\nendif\n',
  ]],
};
const GRAIN_ABOUT = [
  ['with the grain basket in. No Boil:', 'with the grain holder in (a BIAB bag goes in once the water is hot). No Boil:'],
  ['the grain into the basket a little at a time (dough in)', 'the grain into the basket, malt pipe or BIAB bag a little at a time (dough in)'],
  ['then lift the grain basket and sparge over it.', 'then lift the grain holder (basket, malt pipe or BIAB bag) and sparge over it.'],
];
// each mash step's heat-up and the mash out: the bag line goes just before the built wait (or ask) for its temperature
const MASH_WAIT = /^  (?:wait .+ >= (skn_rcp_Mash_Step_(\d+)_Temp|skn_rcp_Mash_Out_Temp) - 1|ask "Bring the mash to " \+ (skn_rcp_Mash_Step_(\d+)_Temp|skn_rcp_Mash_Out_Temp) \+ .*)$/gm;
export function grainBrewText(text) {
  let t = String(text ?? '').replace(/\r\n?/g, '\n');
  const m = /^\/\/Made by ☰ Menu > Brew Process from the Skynet Process Template (Skynet_\w+_1_Vessel)\./m.exec(t), fixes = m && GRAIN_BREW_FIXES[m[1]];
  if (!fixes || t.includes('skn_Mash~Tun_1.grain') || !fixes.every(([o]) => t.includes(o))) return { text, done: [] };
  for (const [o, n] of fixes) t = t.replace(o, n);
  for (const [o, n] of GRAIN_ABOUT) t = t.replace(o, n);      // the About line too, where the build kept it
  if (m[1] === 'Skynet_Mash_1_Vessel') t = t.replace(MASH_WAIT, (line, a, an, b, bn) => {
    const temp = a || b, n = an || bn;
    const ask = temp === 'skn_rcp_Mash_Out_Temp' ? BAG_ASK(temp, ' for the mash out').replace('{{c}}', '') : BAG_ASK(temp, '').replace('{{c}}', `${n} >= 2 and `);
    return '  //heating with a BIAB bag in (Rule 5.52): the bag off the bottom, or a stir, so it does not scorch\n'.repeat(temp === 'skn_rcp_Mash_Out_Temp' ? 0 : 1) + ask + line;
  });
  return { text: t, done: ['Grain Holder words'] };
}
// The 1 Vessel Templates' own words (Rule 5.52, 2026-12-24): where nothing on a Port heats it, the vessel's role lines ("Set the temperature
// on your Grainfather to 152 °F", its switches and watts, "Click when the Grainfather Control Panel shows ..."), not "the kettle heat".
// A Brew_n_ Process built from the old Template and not changed since is built again from the new one with the same picks: each pick
// is tried as picked, not picked or skipped, the old build must match it line for line (the picked names read back from it), else
// it is left alone.
const TEMPLATE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates', 'process');
const STEP_OF = { Skynet_Heat_Strike_1_Vessel: 'Heat_Strike', Skynet_Strike_1_Vessel: 'Strike', Skynet_Mash_1_Vessel: 'Mash' };
const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function handBrewText(text, known = null, nowOf = t => fs.readFileSync(path.join(TEMPLATE_DIR, STEP_OF[t], `${t}.txt`), 'utf8')) {
  const t0 = String(text ?? '').replace(/\r\n?/g, '\n');
  const m = /^(\/\/[^\n]*\n\/\/Made by ☰ Menu > Brew Process from the Skynet Process Template (Skynet_\w+_1_Vessel)\.[^\n]*\n)([\s\S]*)$/.exec(t0);
  const old = m && PREV_1_VESSEL[m[2]];
  if (!old) return { text, done: [] };
  const body = m[3].replace(/\n$/, ''), keys = [...new Set([...old.matchAll(/^\s*@if (\w+)\s*$/gm)].map(x => x[1]))];
  let now; try { now = nowOf(m[2]); } catch { return { text, done: [] }; }
  const hits = [];
  for (let c = 0; c < 3 ** keys.length; c++) {
    const fields = {}; let n = c;
    for (const k of keys) { const s3 = n % 3; n = Math.floor(n / 3); if (s3 === 1) fields[k] = `\u0001${k}\u0001`; else if (s3 === 2) fields[k] = SKIP_JOB; }
    let built; try { built = expand(old, fields).replace(/\n$/, ''); } catch { continue; }
    const order = [], hit = new RegExp('^' + esc(built).replace(/\u0001(\w+)\u0001/g, (x, k) => { order.push(k); return '(\\S+)'; }) + '$').exec(body);
    if (!hit) continue;
    const picks = { ...fields }, got = {};
    if (order.some((k, x) => (got[k] ??= hit[x + 1]) !== hit[x + 1])) continue;      // one pick, one name
    Object.assign(picks, got);
    if (Object.values(picks).some(v => String(v).includes('\u0001'))) continue;      // picked, but no line of the old build names it
    hits.push(picks);
  }
  // a pick that left no line in the old build (picked, not picked or skipped all built the same) builds differently now: the saved picks
  // (☰ Brew Process) tell which; with none that fit, the Process is left alone
  const same = (a, b) => keys.every(k => (a[k] ?? '') === (b[k] ?? ''));
  let fit = hits;
  if (new Set(fit.map(f => expand(now, f))).size > 1 && known) fit = fit.filter(f => same(f, Object.fromEntries(keys.map(k => [k, known[k] || undefined]))));
  const outs = [...new Set(fit.map(f => expand(now, f).replace(/\n$/, '')))];
  if (outs.length !== 1 || outs[0] === body) return { text, done: [] };
  return { text: m[1] + outs[0] + (m[3].endsWith('\n') ? '\n' : ''), done: ['1 Vessel words'] };
}
// engine: lib/engine.js (names, exists, read, write; check and backup when it has them). Returns the Processes changed.
export function catchUpGrainWords(engine) {
  const out = [];
  for (const name of engine.names?.() || []) {
    if (!/^Brew_\d+_(Heat_Strike|Strike|Mash)$/.test(name)) continue;      // BrewDay_Flow: catchUpFlow does it
    const was = engine.read(name), g = grainBrewText(was), hw = handBrewText(g.text, engine.store?.config?.brewProcess?.fields || engine.fields || null), text = hw.text, done = [...g.done, ...hw.done];
    if (!done.length || engine.check?.(text).errors.length) continue;
    engine.backup?.(name); engine.write(name, text); out.push(name);
  }
  return out;
}
