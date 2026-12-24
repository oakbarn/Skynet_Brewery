// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Brew Day fixes for a BrewDay_Flow already on the Brain (an Update keeps the processes folder as it is). Each fix replaces only
// the exact lines Skynet shipped; a BrewDay_Flow the brewer changed there is left alone.
// 2026-12-18 (OakBarn Brewery's test: "Looks like Vorluft is 60 minutes"; "I reset the timer and it ran out and nothing happened"):
// Mash Step 1 started its 60 minute timer, then hop_alert "Mash" held the Process for the Mash hops Alarm before the screen said
// Mash step 1, so the timer ran under the Vorlauf words and running out moved nothing. Now the words come first, then the Mash
// hops, and the timer starts after they are clicked in.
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
vSMsg = "Aerate the wort in the fermenter."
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
// fixes made after a shipped flow is known by its stamp (so the stamps below still match): words only
export const LATE_FIXES = [{
  // the Sanitize Brew Day Reminder (Rule 17.30) comes at 45 minutes left, so the 15 minute line no longer asks to sanitize the fermenter again
  name: 'Sanitize at 45 minutes',
  old: 'vSMsg = "Boiling. Put the chiller in to sanitize it, and get the fermenter clean, sanitized and ready for the wort."',
  now: 'vSMsg = "Boiling. Put the chiller in to sanitize it, and have the sanitized fermenter ready for the wort."',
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
  name: 'Post-boil words', skip: preStepPanel(/$^/), old: '. Enter the post-boil volume. Hoses and fermenter ready?"', now: '. Hoses and fermenter ready? Skynet asks the volume in the kettle next."',
}, {
  name: 'Post-boil words (with the kettle temperature)', skip: preStepPanel(/$^/), old: '. Enter the post-boil volume. Hoses and fermenter ready?"', now: '. Hoses and fermenter ready? Skynet asks the volume in the kettle next."',
}, {
  name: 'OG words', skip: preStepPanel(/$^/), old: 'then enter the Original Gravity and the volume in the fermenter on the Reporting Tab."', now: 'then enter the Original Gravity on the Reporting Tab. Skynet asks the volume in the fermenter next."',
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
  'Transferring to the Fermenter': 'Transfer_To_Fermenter', 'OG Readings': 'OG_Readings', 'Aerating': 'Aerate',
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
  if (done.length) engine.write(name, text);
  return done;
}
