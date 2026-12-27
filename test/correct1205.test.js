// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Fritz's corrections of 2026-12-05 (Hot Side Vessel Defaults picture): Rules 2.79 and 2.80, Drain Valve, Open IP, Heating Element Defaults
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('public/app.js'), css = read('public/style.css'), si = await import('../public/setupinterview.js'), vp = await import('../public/vesselpot.js');

// Rule 2.79: every dropdown one line, grows on focus, back on blur; loaded on every page with dropdowns
const grow = read('public/ddlbgrow.js');
assert.match(grow, /addEventListener\('focusin'/); assert.match(grow, /addEventListener\('focusout'/);
assert.match(read('public/index.html'), /src="ddlbgrow\.js"/); assert.match(read('public/help.html'), /src="ddlbgrow\.js"/);
assert.match(css, /select:not\(\[multiple\]\):not\(\[size\]\) \{ white-space: nowrap;/);
// Rule 2.80: the Drain's places carry their side, as on the Vessel Layout
assert.equal(si.SKIRT_SPOTS[0][1], 'Front Low Center');
for (const [s, w] of si.VESSEL_SPOTS) assert.match(w, /^(Front|Back) /, s);
// Outlet Valve is Drain Valve; None on a vessel valve is Open IP
assert.ok(!/Outlet Valve/.test(app.replace(/\/\/.*$/gm, '')), 'no Outlet Valve on screen');
assert.equal(si.VALVE_PLACES[0][1], 'Drain');
for (const l of [vp.POT_VALVES, si.MANUAL_VALVES, si.SPARGE_VALVES]) assert.deepEqual(l.find(([k]) => k === 'none'), ['none', 'Open IP']);
// Default settings: square slate section headings (not a button); Hot Side Vessel Defaults only the parts and the two valves
assert.match(css, /\.defTab \.dlgHead, \.defTab > h3:not\(:first-child\), \.defTab \.defVHead \{ background: var\(--secHead\); color: var\(--on-secHead\); border-radius: 0;/);
// one Hot Side Vessel Default for any new vessel (Rule 2.81): the parts, then the Drain Valve, the Tangential Valve and the Sight Gauge
assert.match(app, /const dRow = line\('Drain Valve', drain\), tRow = line\('Tangential Valve', tang\), gRow = line\('Sight Gauge', gauge\);/);
assert.match(app, /gauge\.addEventListener\('change', \(\) => \{ if \(!pv\.sight\) return; pv\.sight = gauge\.value; sync\(\); \}\);/);
assert.match(app, /gRow\.classList\.toggle\('hidden', !pv\.sight\)/);
assert.match(app, /d\.hsvParts = partsClean\(/);
assert.equal(si.SETUP_QUESTIONS.find(q => q.id === 'v2Parts').start({ defaults: { hsvParts: { skirt: 'flc', sight: 'right' } } }, {}).sight, 'right', 'a new vessel starts on the default');
assert.deepEqual(si.SETUP_QUESTIONS.find(q => q.id === 'v2Parts').start({ defaults: { hsvParts: { skirt: 'flc' }, v2Parts: { sight: 'left' } } }, {}), { sight: 'left' }, 'its own answers stay its own');
assert.equal(si.valveRowsOf({ v2Parts: { skirt: 'flc' } }, 'v2', { hsvOutletValve: 'mball' })[0].start, 'mball', 'the Drain Valve starts on the default');
assert.match(app, /nd\[`hsv\$\{k\}Valve`\] = x;/);
assert.match(app, /\['hsvOutletValve', 'Drain Valve', 'sel', \[\['', 'Choose'\], \.\.\.MANUAL_VALVES\]/);
assert.match(app, /sel\?\.classList\.toggle\('valveNoneSel', !!on && \(!sel\.value \|\| sel\.value === 'none'\)\)/, 'red on Choose or Open IP');
// Heating Element Defaults: the Method a new Heating Element starts on
assert.match(app, /\['_hed', 'Heating Element Defaults', 'head'\]/);
assert.match(app, /heatMethodKey\(S\.config\.brewDefaults\?\.defHeatMethod\) \|\| 'hysteresis'/);
// Rule 2.80 "Add Bottom": the Vessel Layout has the Bottom, with the Drain's two bottom places
{ const svg = si.vesselLayoutSvg({ skirt: 'drain' }); assert.match(svg, /Bottom: Drain only/); assert.match(svg, />Bottom Drain</); assert.match(svg, />Bottom on Skirt</);
  assert.deepEqual(si.SKIRT_SPOTS.slice(1, 3).map(([, w]) => w), ['Bottom Drain', 'Bottom on Skirt']); }
// Temperature Defaults: 2 choices (None gone), Probe Type only for Electronic; 4. Temperature only with the Temperature Probe ticked
assert.deepEqual(vp.POT_TEMP_PICK.map(([k]) => k), ['electronic', 'analog', 'external'], 'no None; External added 2026-12-06');
assert.match(app, /\['_tp', 'Temperature Defaults', 'head'\],\n[^\n]*\n    \['_defProbe4', 'Probe Type', 'sel', \[\.\.\.probeChoices\(\), \.\.\.PROBE4_MORE\]/);      // one list since 2026-12-07 (no hand thermometers, 2026-12-08)
assert.match(app, /\['_hasTemp', '4\. Temperature Probe', 'tick', null, true\],\n    \.\.\.\(w\.tempKind !== 'none' \? \(probe4Read\(w\), \[\['_probe4', '4\. Probe Type'/);      // one list since 2026-12-07
{ const w = si.interviewPot({ vesselParts: { probe: 'fmlc' }, defTempKind: 'analog', defTempMount: 'direct' }, 'vessel'); assert.equal(w.tempKind, 'analog'); assert.equal(w.tempMount, 'direct'); }
// Skynet Control Defaults: Heating Elements and each Fermentation Cooling control; the interview's tick starts on them
assert.deepEqual(si.SKY_DEFAULTS.map(([k]) => k), ['skyElement', 'skyChamber', 'skyPeltier', 'skyGlycolCoil', 'skyGlycolJacket']);
assert.equal(si.skyDefaultOf('peltier', false), false);
si.setSkyDefaults({ skyPeltier: true, skyElement: false }); assert.equal(si.skyDefaultOf('peltier', false), true); assert.equal(si.heatSkyOn({}, 'v1', 'element'), false); assert.equal(si.coolSkyOn({}, 'f1', 'peltier'), true);
assert.equal(si.heatSkyOn({}, 'v1', 'gasburner'), true, 'gas is not in the section'); si.setSkyDefaults({});
assert.match(app, /\['_skd', 'Skynet Control Defaults', 'head'\]/);
// Size Defaults (2026-12-05): IP Openings, Hoses, Pipes, Fittings, Internal Electric Element, each with its IP Type, always shown
{ const i = ['defOpenSize', 'defHoseSize', 'defPipeSize', 'defFitSize', 'defElemSize'].map(k => app.indexOf(`['${k}', `)); assert.ok(i.every((x, n) => x > 0 && (!n || x > i[n - 1])), 'Size Defaults rows in order');
  assert.match(app, /\['_ps', 'Size Defaults', 'head'\]/); assert.doesNotMatch(app, /'Pipes, Hoses and Sizes'/);
  for (const k of ['defOpenIp', 'defFitIp', 'defElemIp']) assert.match(app, new RegExp(`with: \\['${k}', 'IP Type'`)); }
// Rule 2.80 everywhere (2026-12-05, his vessel box picture): every place list in Vessel Layout words with its side; the box valves start on Choose
for (const l of [vp.POT_OUTLET, vp.POT_PROBE, vp.POT_TANGENTIAL, vp.POT_VOLSENSOR, vp.POT_HEATER, vp.POT_SPARGE, vp.POT_STEAM])
  for (const [k, w] of l) if (!['none', 'drain', 'bottom'].includes(k)) assert.match(w, /^(Front|Back) (High|Middle|Mid Low|Low) (Left|Center|Right)\b/, w);
{ const w = si.interviewPot({ v1Heat: 'gasburner', v1Parts: { skirt: 'flc', tangential: 'fll' } }, 'v1'); assert.equal(w.outletValve, ''); assert.equal(w.tangentialValve, '');
  assert.deepEqual(si.boxValvesNone(w), ['Drain', 'Tangential Inlet'], 'Choose is red like Open IP'); }
assert.match(app, /const POT_VALVES_CHOOSE = \[\['', 'Choose'\], \.\.\.POT_VALVES\]/);
assert.ok(!/defProbeAsked/.test(app), 'an unticked Default Temperature Probe is offered again (2026-12-27: "because it is not set")');
// a changed valve asks to make the pick the default (Vessel 1 only); No keeps the Default at the interview's Finish
assert.ok(!/askDefaultValve/.test(app), 'no question on each change');   // Vessel 1 asks on every change (2026-12-05)
assert.match(si.setupSave.toString(), /a\[r\.id \+ 'NoDef'\]/);
console.log('correct1205 tests passed');
