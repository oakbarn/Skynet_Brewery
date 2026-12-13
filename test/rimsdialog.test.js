// The New Device: RIMS tube box and its Properties (OakBarn Brewery, 2026-12-13 markup, Rule 2.84, Help 64): the element's Port beside
// the Interface, the probe's Port or its 1-Wire Index (never both) beside the probe, only the picked Control's boxes, short boxes on one
// line in every dialog, Active Low / Enabled at Start / Reversed kept in More Settings ⬢ (never dropped).
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = app.indexOf(a); assert.ok(i >= 0, a); return app.slice(i, app.indexOf(b, i)); };
const rims = cut('function rimsFields(', '\n}\n');
assert.match(rims, /\['iface', add \? '2\. Interface' : 'Interface', 'dev'[^\n]*\n\s*with: \['heatPin', 'Available Ports', 'pinlist', 'rimsHeat'/, 'the element Port beside the Interface');
assert.match(rims, /with: ow \? \['tempProbe', '1-Wire Index', 'probe'[^\n]*\n\s*: \['tempPin', 'Available Ports', 'pinlist', 'rimsTemp'/, '1-Wire Index in place of the probe Port');
assert.match(rims, /\['heatCtl', 'Control', 'sel', HEAT_CTL, true/, 'Control redraws the boxes under it');
assert.match(rims, /elSettings\(w\.heatCtl\)/, 'only the picked Control\'s boxes');
assert.match(app, /const RIMS_MORE = \['activeLow', 'enabled', 'reversed'\];/);
assert.match(rims, /\['_more', 'More Settings', 'ro'[^\n]*attr: \{ title: 'More Settings', fields: more \}/, 'kept in More Settings ⬢, not dropped');
assert.ok(!/'3\. /.test(rims), 'no 3. on its Ports');
// the Add box keeps the Interface line's Port (f[6]) when it adds ➕ Add new Interface
assert.match(app, /rimsFields\(o, true\)\.map\(f => f\[0\] === 'iface' \? \[\.\.\.f\.slice\(0, 3\), 'addnew', \.\.\.f\.slice\(4\)\] : f\)/);
// its Properties read the settings by the Control it starts with (a saved PID's Kp shows again)
const work = cut('function rimsWork(', '\n}\n');
assert.match(work, /elSettings\(ctl\)/);
// Rule 2.84 in every dialog
assert.match(app, /const SHORT_LINES = \[\['kp', 'ki', 'kd'\], \['maxOutput', 'maxIntegral'\], \['calcTime', 'outTime'\]/);
const clean = cut('function cleanFields(', '\nfunction bindForm(');
assert.match(clean, /pairCls: 'shortLine', with: fs\.slice\(i \+ 1, i \+ n\)/, 'short boxes go on one line');
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
assert.match(css, /\.fldPair\.shortLine > input/);
const rules = fs.readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8');
assert.match(rules, /^2\.84 \*\*Short boxes share a line; no scroll bar\*\*/m);
for (const f of ['../help/64-skynet-integrated-devices.md', '../help/fr/64-skynet-integrated-devices.md'])
  assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /More Settings ⬢/, f);
// its Probe list is every Probe Type list (PR 700): Choose Probe first, or the Default Temperature Probe; the first pick asks
assert.match(rims, /\['tempKind', 'Temperature Probe', 'sel', \[\['', CHOOSE_PROBE\], \.\.\.tempKinds\(\)/);
assert.match(work, /tempKind: temp \? tempKey\(temp\) : rimsDefProbe\(\)/);
assert.match(app, /select\[data-k="tempKind"\]'\) && t\.value\) askDefaultProbe\(/);
assert.match(cut('function applyRims(', '\n}\n'), /Pick the Temperature Probe in its thermowell/);
// Rule 2.85: every Choose Port box is the same dropdown (no typed box with a datalist)
assert.ok(!/'pin', '(rims|vp_)/.test(app) && !/'pins-(rims|vp_)/.test(app), 'no typed Port box left for the RIMS tube or vessel parts');
assert.match(app, /\[k \+ '_pin', `\$\{d\.name\}: Available Ports`, 'pinlist', 'vp_' \+ k\]/);
assert.match(app, /else if \(kind === 'pinlist'\) \{[^\n]*\n\s*input = h\('select', \{ 'data-k': key, 'data-kind': 'pin', 'data-pinlist': opts, class: 'pinSel' \}\)/);
assert.match(rules, /^2\.85 \*\*Every Choose Port box is the same\*\*/m);
// a new 1-Wire circuit never offers a Port already picked in the open dialog
assert.match(cut('function owFreePins(', '\n}\n'), /dialog\[open\] \[data-kind="pin"\]/);
console.log('rimsdialog ok');
