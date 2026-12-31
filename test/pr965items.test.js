// The PR 965 Full Setup test run (OakBarn Brewery, 2026-12-22, built 2026-12-23: "fix items in the sand Box and Merge"): the Importer
// and Panel items of that run, one check each.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importBruControl } from '../lib/bruimport.js';
import { cleanPartDetails } from '../public/importer/connect.js';
import { ESP32_MODULES, MODULE_TIP } from '../public/boards.js';
import { SAFETY_TEXT } from '../public/safetyfirst.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const imp = read('public/importer/importer.js'), css = read('public/importer/importer.css'), html = read('public/importer/index.html'), app = read('public/app.js');

// 2. page 3's Next: greyed with the ⛔ until a file is picked
assert.match(css, /\.buttons button:disabled::after[^{]*\{ content: '⛔'/);
assert.match(imp, /b\.title = state\.sel \? '' : 'Pick a config file first\.'/);
// 3. the Voice question, now its own page (2026-12-25): "Set Skynet for Voice Commands" on the right with the focus; "unique" said once
const html3 = fs.readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8');
assert.match(html3, /<button id="voiceNo">Not now ▶<\/button><button class="primary" id="voiceYes">Set Skynet for Voice Commands ▶<\/button>/);
assert.match(imp, /\$\('#voiceYes'\)\.onclick = \(\) => voiceAnswer\(true\)/);
assert.match(imp, /\$\('#voiceYes'\)\.focus\(\)/);
assert.equal((imp.match(/Each Voice Command must be unique/g) ?? []).length, 1);
// 4. the same-name pop-up: no Covered by column, a Where Used in BruControl pop-up with Close, far left
assert.ok(!/>Covered by</.test(imp));
assert.match(imp, /📜 Where Used in BruControl/);
assert.match(html, /<dialog id="whereDlg">[\s\S]*?id="whereClose">Close</);
assert.match(css, /#whereDlg \{ margin: auto auto auto 8px;/);
// 5. ESP32 Module: Unsure (Not Known), on the Interfaces page too, a drawing, no WROVER for a board that ran GPIO16/17
assert.deepEqual(ESP32_MODULES.map(([, t]) => t), ['Unsure (Not Known)', 'WROOM', 'WROVER']);
assert.match(MODULE_TIP, /Unsure \(Not Known\): they are offered last/);
assert.match(imp, /<th>Enabled<\/th><th>Import<\/th>\$\{r\.interfaces\.some\(d => d\.board === 'esp32'\)/);
assert.match(imp, /const ESP32_CHIP_PICTURE = `<div class="esp32Pics"/); assert.match(imp, /ESP32_WROOM_Board\.svg/); assert.match(imp, /ESP32_WROVER_Board\.svg/);
assert.match(imp, /v === 'WROVER' && ranOn1617\(d\) \? ' disabled/);
// 7. a glycol chiller's probe follows it to Cold Side
assert.match(imp, /FERMW\.test\(`\$\{e\.bru\} \$\{e\.display \?\? ''\}`\) \|\| glycolProbe\(e\) \? 'cold' : 'hot'/);
// 9. Belongs To to a page already accepted: back to the first item page on Accept, with one pop-up
assert.match(imp, /if \(to >= 0 && to < stepAt\(\)\)/);
assert.match(imp, /goStep\(steps\(\)\.findIndex\(\(\[x\]\) => x === 'parts'\)\);/);
// 10. Floats: the drawings large, right of the table, one above the other (2026-12-25; were small with Double Click to Enlarge)
assert.match(imp, /const FLOAT_PICTURE = `<div class="floatPic floatLarge">\$\{floatOne\(true\)\}\$\{floatOne\(false\)\}<\/div>`;/);
// 11. duplicate Labels: a blue note for 7 seconds the first time a page opens, Accept not held
// 2026-12-28 (Fritz): just says they are duplicated and that a suggested Voice Command will be made; only with Voice Commands Yes
assert.match(imp, /is duplicated\.` :/);
assert.match(imp, /A suggested Voice Command will be created for each one\./);
assert.match(imp, /if \(state\.voiceUse !== true \|\| \(state\.dupShown \?\?= \{\}\)\[page\.kind\]\) return;/);
assert.match(imp, /setTimeout\(\(\) => n\.classList\.remove\('show'\), 7000\)/);
// 12. On/Off (Not Controlled), the Glycol probe, the Duty Cycle safe start, the mouse wheel
assert.deepEqual(cleanPartDetails('gchiller', { as: 'hysteresis', probe: 'ChillerTemp' }), { as: 'hysteresis', probe: 'ChillerTemp' });
assert.match(imp, /HTMLSelectElement && document\.activeElement === t\) t\.blur\(\)/);
// 13. Do Not Import: its own section on Interface/Ports, Side DNI
assert.match(imp, /<h3>Do Not Import /);
assert.match(imp, /<span class="dniSide" title="Do Not Import">DNI<\/span>/);
// 14. the Ferment pages' words about coolers
assert.match(imp, /a cooler paired with a heater comes in as an\s+On\/Off output that its Fermentor Control switches/);
// 15. Safety First: and its Equipment, in both programs
assert.match(SAFETY_TEXT, /YOUR Brewery and its Equipment\.$/);
assert.match(html, /YOUR Brewery and its Equipment\. <span class="safetyBig">/);
// 6 and 8. Future Use on the Review page, the Wiring Table, Properties and the Tab
assert.match(imp, /class="futureTick"/);
assert.match(app, /\['futureUse', FUTURE_USE_WORDS, 'bool'/);
assert.match(app, /h\('th', \{ 'data-help': FUTURE_USE_TIP \}, FUTURE_USE_WORDS\)/);
assert.match(app, /n\.classList\.add\('futureUse'\)/);

// the file: On/Off (Not Controlled), the picked Glycol probe, Duty Cycle 30 minutes, Future Use on an output only
const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Devices><Device><Name>BR</Name><Interface>Serial</Interface><Ports>
<DevicePort i:type="AnalogInPort"><ID>t1</ID><Number>54</Number></DevicePort>
<DevicePort i:type="AnalogInPort"><ID>t2</ID><Number>55</Number></DevicePort>
<DevicePort i:type="DigitalOutPort"><ID>d1</ID><Number>18</Number></DevicePort>
<DevicePort i:type="DigitalOutPort"><ID>d2</ID><Number>19</Number></DevicePort></Ports></Device></Devices>
<Workspaces><Workspace><Name>Ferment</Name><Elements>
<Element i:type="DeviceElement"><DisplayName>ChillerTemp</DisplayName><ID>e0</ID><Name>ChillerTemp</Name><Width>100</Width><Height>60</Height><X>0</X><Y>0</Y><PortID>t1</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>Tank Temp</DisplayName><ID>e3</ID><Name>TankTemp</Name><Width>100</Width><Height>60</Height><X>0</X><Y>300</Y><PortID>t2</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>CHILLER</DisplayName><ID>e1</ID><Name>Chiller</Name><Width>100</Width><Height>60</Height><X>0</X><Y>100</Y><PortID>d1</PortID></Element>
<Element i:type="DeviceElement"><DisplayName>Ferm1Heat</DisplayName><ID>e2</ID><Name>Ferm1Heat</Name><Width>100</Width><Height>60</Height><X>0</X><Y>200</Y><PortID>d2</PortID></Element>
</Elements></Workspace></Workspaces></Configuration>`;
const els = o => importBruControl(xml, { names: 'skynet', ids: { BR: 'BR' }, ...o }).conv.elements;
const byBru = (l, n) => l.find(e => e.bru?.name === n);
{
  const nc = byBru(els({ chillerAs: { e1: 'onoffNC' } }), 'Chiller');
  assert.equal(nc.heatMethod, 'onoff'); assert.equal(nc.chillerNoControl, true, 'switched like On/Off, marked Not Controlled');
  const l = els({ chillerAs: { e1: 'hysteresis' }, chillerProbe: { e1: 'TankTemp' } });
  assert.equal(byBru(l, 'Chiller').input, byBru(l, 'TankTemp').name, 'the Glycol probe picked on the page');
  const l2 = els({ chillerAs: { e1: 'hysteresis' } });
  assert.equal(byBru(l2, 'Chiller').input, byBru(l2, 'ChillerTemp').name, 'none picked: the one named for the chiller');
  assert.equal(byBru(els({ chillerAs: { e1: 'dutyCycle' } }), 'Chiller').interval, 1800000, 'Duty Cycle starts at 30 minutes');
  const f = els({ future: ['e2', 'e0'] });
  assert.equal(byBru(f, 'Ferm1Heat').futureUse, true, 'an output keeps Future Use');
  assert.equal(byBru(f, 'ChillerTemp').futureUse, true, 'a probe keeps it too (2026-12-23: on every row)');
  assert.ok(!f.some(e => 'futureMark' in e));
}
// 2026-12-23 test run, find 2 (his Hydrometers page picture): the Label words on the page above the table, not in the column name; the
// two pumps as the example ("Wort Pump and Brewery Pump are good examples"); column names at the bottom of the heading row
assert.match(imp, /const LABEL_NOTE = `<p class="labelNote"><b>Label:<\/b> \$\{LABELS_TEXT\}<\/p>/);
assert.match(imp, /<th class="labelHead">Label<\/th>/, 'no Label words in the column name');
assert.match(imp, /Pump 1 could be\s+called Wort Pump, and Pump 2 could be called Brewery Pump\./);
assert.doesNotMatch(imp, /HLT gas valve\s+could be called HLT Burner/);
assert.equal((imp.match(/\$\{LABEL_NOTE\}|\? LABEL_NOTE :/g) ?? []).length, 4, 'on every page with a Label column');
assert.match(css, /\.itemTable th \{ vertical-align: bottom; \}/);
// find 3, Rule 2.89: data on one line, headings may wrap; a narrower Label box first, then wrap between words, never a sideways scroll bar
assert.match(css, /\.itemTable td, \.ifTable td, \.vesTable td, \.tabTable td \{ white-space: nowrap; \}/);
assert.match(css, /\.itemTable\.fitWrap td, \.ifTable\.fitWrap td, \.vesTable\.fitWrap td, \.tabTable\.fitWrap td \{ white-space: normal; overflow-wrap: normal; \}/);
assert.match(imp, /if \(fitOne\(t\)\) t\.classList\.add\('fitNarrow'\);[^\n]*\n\s*if \(fitOne\(t\)\) t\.classList\.add\('fitWrap'\);/);
// his Ferment Cooling and Glycol Chillers pictures ("single line"; "give more column to the suggested name"; "same")
assert.match(css, /\.fermCtl \{ display: inline-block; white-space: nowrap; \}/);
assert.match(css, /\.itemTable th\.nameHead \{ min-width: 22em; \}/);
assert.match(imp, /const nameHeads = `<th class="nameHead"/);
console.log('pr965items tests passed');

// PR 975 finds 5-7: Note column, BruControl Display Name / Workspace headings, Graphs on the Graphs Tab (_GR)
{
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const assert = (await import('node:assert/strict')).default;
  assert.ok(!/unusedNote\(e\)\}`/.test(src), 'the Not used note is no longer inside the Import cell');
  assert.ok((src.match(/\.\.\.noteCells\(/g) || []).length >= 6, 'every item table gives the note its own cell');
  assert.ok(!src.includes('<th>Display Name</th>'), 'every table says BruControl Display Name');
  assert.ok(src.includes('<th>BruControl Workspace</th>'), 'BruControl Workspace heading');
  assert.ok(src.includes('Skynet Tab</th>'), 'Graphs page Skynet Tab column');
  assert.ok(/const tabIdOf = e => e.type === 'graph' \? GRAPHS_TAB_ID :/.test(src), 'a Graph name ends in _GR');
  assert.ok(!src.includes("colNote('Click to Import'") && !src.includes('Label on the Tab (screen)`)}'), 'Show and Import are as wide as their words: no note under them');
  assert.ok(/class="tickHead"[^>]*>Show</.test(src) && /class="tickHead"[^>]*>Import</.test(src), 'Show and Import headings are tick headings');
  assert.ok(src.includes('Skynet Tab</th></tr>') && src.includes('const skyTabOf = e =>'), 'Interface/Ports has a Skynet Tab column');
  assert.ok(src.includes('table class="itemTable sameCols"') && src.includes('function sameCols(tabs)'), 'the Interface tables line up');
  const css = fs.readFileSync(new URL('../public/importer/importer.css', import.meta.url), 'utf8');
  assert.ok(/th\.tickHead[^{]*\{ width: 1%; white-space: nowrap/.test(css), 'a tick column is as narrow as its word');
  assert.ok(src.includes("const SKY_TAB_IDS = { 'Brew House': 'BH', Fermentor: 'FE', Hold: 'HO' };") && /e\.device && e\.tabId \? SKY_TAB_IDS\[skyTabOf\(e\)\]/.test(src), 'a Port item name ends in its Skynet Tab ID');
  console.log('pr965items: PR 975 finds 5-9 ok');
}

// Voice Commands move to Skynet; ☰ Import my Workspaces and Scripts (OakBarn Brewery, 2026-12-23, Rule 15.5)
{
  const fs = await import('node:fs'); const assert = (await import('node:assert/strict')).default;
  const imp = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const srv = fs.readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  assert.ok(!/\['voices'\]\]/.test(imp) && /\['items'\], \['skynet'\]\];/.test(imp), 'the Importer walks no Voice Commands page');
  assert.ok(/!answered \? \(applyHiddenVoices\(out\.schema\.elements\), \[\]\) : \(applyPageVoices\(out\.schema\.elements, voices\), \[\]\)/.test(srv), 'answers kept from the old page still count, else made behind the curtain');
  assert.ok(!app.includes('Import my Tabs and Processes'), 'the menu item has its new name everywhere');
  // bruHeld = fromBruControl and not cleared (Rule 15.5 point 8, test/heldclear.test.js)
  assert.ok(app.includes("if (can('admin') && !S.importBuild && bruHeld(S.config)) list.append(item('📥 Import my Workspaces and Scripts', guard(ownImportDialog)"), 'only for brewers who imported from BruControl');
  assert.ok(fs.readFileSync(new URL('../public/bruimported.js', import.meta.url), 'utf8').includes('export const bruHeld = cfg => fromBruControl(cfg) && !cfg?.brewDefaults?.bruHeldCleared;'));
  assert.ok(!app.includes('OWN_NO_FILE') && app.includes("Your import file can\\'t be found."), 'no blue pop-up; a missing file gets a short word');
  const { fromBruControl } = await import('../public/bruimported.js');
  assert.equal(fromBruControl({}), false); assert.equal(fromBruControl({ brewDefaults: { bruImported: true } }), true);
  assert.equal(fromBruControl({ brewDefaults: { importPorts: { file: 'a.json' } } }), true, 'the one test (Rule 11.3)');
  const srv2 = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.ok(srv2.includes('if (store.config.brewDefaults?.bruImported && bd.bruImported !== false) bd.bruImported = true;'), 'the mark stays after any later save');
  assert.ok(app.includes("if (voiceOn()) openMenuTab('voices');"), 'Load it now opens the Voice Commands table');
  console.log('pr965items: Voice Commands in Skynet ok');
}
{ const fs = await import('node:fs'); const assert = (await import('node:assert/strict')).default;
  const html = fs.readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('for a Standard Skynet Brew Day without any coding on your part.') && html.includes('Later, if you choose to do so,') && html.includes('on their Graphs Tab in Skynet'), 'his Export page words (2026-12-23)');
  console.log('pr965items: Export page words ok'); }
// Names page markup (OakBarn Brewery, 2026-12-26): "Imported File:" heading with the picked file, the lead line, the three file-type lines
{ const ih = fs.readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8');
  assert.ok(ih.includes('<h1>Imported File: <span class="importedFile" id="chosen"></span></h1>'));
  // 2026-12-28 markup: the lead line gave way to the tan box with red words, right under the heading, and the Names box sits last, above Back and Next
  const s4 = ih.slice(ih.indexOf('id="step4"'), ih.indexOf('</section>', ih.indexOf('id="step4"')));
  assert.ok(s4.includes('<p class="readOnlyNote">BruControl data is only read. BruControl will continue to work as before until you load the Skynet firmware.'), 'tan box words');
  assert.ok(s4.indexOf('Imported File:') < s4.indexOf('readOnlyNote') && s4.indexOf('readOnlyNote') < s4.indexOf('<h2>BruControl and Skynet</h2>'), 'tan box under the heading');
  assert.ok(s4.indexOf('<h2>BruControl and Skynet</h2>') < s4.indexOf('namesCard') && s4.indexOf('namesCard') < s4.indexOf('id="back4"'), 'Names box last, above Back and Next');
  assert.ok(fs.readFileSync(new URL('../public/importer/importer.css', import.meta.url), 'utf8').includes('.readOnlyNote {'), 'tan box style');
  // the IDs page in OakBarn Brewery's own words (2026-12-28 picture)
  const ij = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  for (const t of ['<code>MP_25_DO@Pump_Pump~1_BD</code>', 'simply typing <code>MP_25</code> pops up', 'Skynet actually tracks Devices and Widgets by a hidden key',
    'You could not switch from USB to WiFi or', 'An Admin can change an ID later.', 'Tab IDs work the same way as Interface IDs.', 'Node-RED should be made with the Voice Command'])
    assert.ok(ij.includes(t), `IDs page: ${t}`);
  assert.ok(!ij.includes('not even by an Admin'), 'the never-changed sentence is gone');
  assert.ok(!ij.includes("withPics' : ''}") && !/idCards[\s\S]{0,4000}esp32PicCol/.test(ij.slice(ij.indexOf("which === 'id'"))), 'no WROOM / WROVER pictures on the IDs page');
  // Accept stopped: the big tan box beside each Accept, only while stopped (2026-12-28 Floats markup)
  assert.ok(ij.includes('tag.textContent = BLOCKED_WORDS;') && fs.readFileSync(new URL('../public/blockedpop.js', import.meta.url), 'utf8').includes("BLOCKED_WORDS = 'Fill in the Boxes Marked in Red First'") && ij.includes('if (tag) tag.hidden = !stop;') && ij.includes("queueMicrotask(() => { if (state.sub5 === 'vessels') stopAccept(!p, false"), 'Fill in the Boxes box');
  assert.ok(/\.fillRedFirst \{[^}]*background: #f3e6b4;[^}]*color: #c00000;[^}]*font-size: 1\.6rem/.test(fs.readFileSync(new URL('../public/importer/importer.css', import.meta.url), 'utf8')), 'big, tan, red');
  assert.ok(ih.includes("BruControl's file types are limited, so Skynet gives you a lot more options.</p>") && !ih.includes('Videos</b> are not brought over')); }
// the Show line under every Label paragraph (OakBarn Brewery markup, 2026-12-26, Pumps page)
assert.ok(imp.includes('<p class="labelNote showNote"><b>Show</b> <span class="showBox"></span>: If ticked, displays the Label on the Tab.</p>'));
// the Units question on the Vessels page, the first page with units (OakBarn Brewery, 2026-12-26)
assert.ok(imp.includes('${unitsAsk()}') && imp.includes("if (t.classList.contains('vUnits')) { setUnits(t.value);") && imp.includes("api('POST', '/api/units', { file: state.sel, units: u })"));
{ const srv = fs.readFileSync(new URL('../importer.js', import.meta.url), 'utf8'); assert.ok(srv.includes("if (p === '/api/units' && m === 'POST') {") && srv.includes("if (units === 'Metric' || units === 'US') converted.conv.units = converted.report.units = units;")); }
// Units a must on the Vessels page (unticked, red pop-up) and the Setup Interview's Units page ticked from the import (2026-12-26)
assert.ok(imp.includes("state.accept = () => { if (!state.unitsPicked) { UNITS_FIRST(); return; }") && imp.includes("showBlocked('Pick the Units first',"));
assert.ok(app.includes("if (!done && q?.id === 'units' && (ctx.importUnits === 'US' || ctx.importUnits === 'Metric') && tickedOf(q) == null) {") && app.includes("ctx.importUnits = r.units || '';"));
