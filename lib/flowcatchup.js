// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Brew Day fixes for a BrewDay_Flow already on the Brain (an Update keeps the processes folder as it is). Each fix replaces only
// the exact lines Skynet shipped; a BrewDay_Flow the brewer changed there is left alone.
// 2026-12-18 (OakBarn Brewery's test: "Looks like Vorluft is 60 minutes"; "I reset the timer and it ran out and nothing happened"):
// Mash Step 1 started its 60 minute timer, then hop_alert "Mash" held the Process for the Mash hops Alarm before the screen said
// Mash step 1, so the timer ran under the Vorlauf words and running out moved nothing. Now the words come first, then the Mash
// hops, and the timer starts after they are clicked in.
export const FLOW_FIXES = [{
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
}];
// the fixed text, and the names of the fixes made (none: the same text)
export function fixFlowText(text) {
  let t = String(text ?? '').replace(/\r\n/g, '\n'); const done = [];
  for (const f of FLOW_FIXES) if (t.includes(f.old)) { t = t.replace(f.old, f.now); done.push(f.name); }
  return { text: t, done };
}
// engine: lib/engine.js (exists, read, write). Returns the fixes made.
export function catchUpFlow(engine, name = 'BrewDay_Flow') {
  if (!engine.exists(name)) return [];
  const { text, done } = fixFlowText(engine.read(name));
  if (done.length) engine.write(name, text);
  return done;
}
