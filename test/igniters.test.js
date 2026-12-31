// Igniters (OakBarn Brewery, 2026-12-31, his Other items page: Brew Kettle Ignitor and Little Mac Ignitor left on Other items: "The ignitors
// need their own category as they are DO@Igniter"), and a row left out saying so plainly ("are these not going to be imported").
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importBruControl } from '../lib/bruimport.js';
import { itemKind, PART_PAGES, igniterBurnerGuess, cleanPartDetails } from '../public/importer/connect.js';
import { defaultCode, upgradeCode, nameType } from '../public/naming.js';
const page = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../importer.js', import.meta.url), 'utf8');

// ---- the Type ID: DO@Igniter (was Ignit), the same in the Panel
assert.equal(defaultCode({ type: 'digitalOut', igniter: 'flat' }), 'Igniter');
assert.equal(nameType('digitalOut', 'Igniter'), 'DO@Igniter');
assert.equal(upgradeCode({ type: 'digitalOut', typeCode: 'Ignit', igniter: 'flat' }), 'Igniter', 'an old Ignit becomes Igniter');
assert.equal(defaultCode({ type: 'digitalOut' }), 'DO', 'a plain output is still DO');

// ---- with the Gas Burners
const kinds = PART_PAGES.map(p => p.kind);
assert.equal(kinds.indexOf('igniter'), kinds.indexOf('burner') + 1, 'Igniters come right after Gas Burners');
const igPage = PART_PAGES.find(p => p.kind === 'igniter');
assert.equal(igPage.title, 'Igniters');
// not a page of their own: their own section on the Gas Burners page (OakBarn Brewery: "Maybe add the ignitors here in their own section as
// they go with the valves"), so that page shows when it has burners or igniters
assert.match(page, /filter\(k => k !== 'other' && k !== 'igniter'\);\n\s*if \(!empty\.has\('igniter'\)\) empty\.delete\('burner'\);/);
assert.match(page, /\$\{page\.kind === 'float' \? FLOAT_PICTURE : ''\}<\/div>\$\{igSection\(\)\}`;/);
assert.match(page, /if \(page\.kind !== 'burner'\) return '';/);
assert.match(page, /const target = t => p\.items\[t\.dataset\.i\] \?\? ip\?\.items\[t\.dataset\.i\];/, 'the Gas Burner pick of an igniter row is kept');
// an Igniter goes on its Gas Burner's Tab (his Little Mac Ignitor was _HO, its burner _BH)
{ const { leftoverTabOf } = await import('../public/importports.js');
  assert.equal(leftoverTabOf({ type: 'digitalOut', igniter: 'flat', typeCode: 'Igniter', bru: { name: 'MB_22_do_LittleMacIgnitor_Wo1' }, label: 'Little Mac Ignitor', workspace: 'Control' }), 'hot');
  assert.match(page, /\['pump', 'valve', 'flow', 'float', 'burner', 'igniter', 'heater', 'volume'\]\.includes\(kindOfItem\(e\)\)/); }
assert.deepEqual(igPage.fields.map(f => f.k), ['burner']);
assert.deepEqual(cleanPartDetails('igniter', { burner: 'MB_31_hys_BrewKettleGas_Wo1', bGuessed: true }), { burner: 'MB_31_hys_BrewKettleGas_Wo1' }, 'the Gas Burner pick reaches the import');
const ig = n => ({ type: 'digitalOut', bru: { name: n }, label: '' });
assert.equal(itemKind(ig('MB_23_do_BrewKettleIgnitor_Wo1')), 'igniter', 'his spelling Ignitor too');
assert.equal(itemKind(ig('MB_22_do_LittleMacIgnitor_Wo1')), 'igniter');
assert.equal(itemKind(ig('MB_5_do_HLT_Spark_B1')), 'igniter');
assert.equal(itemKind(ig('MB_6_do_Sparge_Pump_B1')), 'pump', 'Sparge is not a spark');
assert.equal(itemKind(ig('MB_17_do_BigMac2Contactor_Wo1')), 'contactor', 'the contactor is not an igniter: it is on its own Contactors page (Rule 6.63)');
assert.equal(itemKind({ type: 'hysteresis', bru: { name: 'MB_31_hys_BrewKettle_Gas_Wo1' }, label: '' }), 'burner', 'the burner is still a Gas Burner');

// ---- the Gas Burner it lights starts on the burner named for the same vessel
// his own burners (Gas Burners page picture): MB_25_do_LittleMacBurner_B1, MB_24_do_BrewKettleBurner_B1, no Display Name
const burners = [{ bru: 'MB_25_do_LittleMacBurner_B1', display: 'MB_25_do_LittleMacBurner_B1' }, { bru: 'MB_24_do_BrewKettleBurner_B1', display: 'MB_24_do_BrewKettleBurner_B1' }];
assert.equal(igniterBurnerGuess('MB_23_do_BrewKettleIgnitor_Wo1', burners), 'MB_24_do_BrewKettleBurner_B1');
assert.equal(igniterBurnerGuess('MB_22_do_LittleMacIgnitor_Wo1', burners), 'MB_25_do_LittleMacBurner_B1');
assert.equal(igniterBurnerGuess('MB_23_do_BrewKettleIgnitor_Wo1', [{ bru: 'MB_31_hys_BrewKettleGas_Wo1', display: 'Brew Kettle Gas' }]), 'MB_31_hys_BrewKettleGas_Wo1');
assert.equal(igniterBurnerGuess('MB_24_do_HLTIgnitor_Wo1', burners), null, 'no burner for that vessel: Pick one…');
assert.match(page, /if \(page\.kind === 'igniter'\) for \(const e of found\) \{/);
assert.match(page, /if \(f\.burnerPick\) \{/);

// ---- through the import: DO@Igniter by its name; the Igniters page (Belongs To) wins over the name both ways
const port = (kind, id, n) => `<DevicePort i:type="${kind}"><ID>${id}</ID><Number>${n}</Number></DevicePort>`;
const el = (id, name, p) => `<Element i:type="DeviceElement"><ID>${id}</ID><Name>${name}</Name><PortID>${p}</PortID></Element>`;
const xml = `<Configuration><Devices>
  <Device><Name>Big Mac</Name><Interface>Serial</Interface><SerialPort>COM3</SerialPort><TypeName>Mega</TypeName><ID>d1</ID><Ports>
    ${port('DigitalOutPort', 'p23', 23)}${port('DigitalOutPort', 'p22', 22)}${port('DigitalOutPort', 'p17', 17)}</Ports></Device>
  </Devices><Workspaces><Workspace><Name>Brew</Name><Elements>
    ${el('e1', 'MB_23_do_BrewKettleIgnitor_Wo1', 'p23')}${el('e2', 'MB_22_do_LittleMacIgnitor_Wo1', 'p22')}${el('e3', 'MB_17_do_BigMac2Contactor_Wo1', 'p17')}
  </Elements></Workspace></Workspaces></Configuration>`;
{ const els = importBruControl(xml).conv.elements, by = n => els.find(e => e.bru?.name === n);
  const bk = by('MB_23_do_BrewKettleIgnitor_Wo1');
  assert.equal(bk.typeCode, 'Igniter'); assert.equal(bk.igniter, 'flat', 'the Panel\'s Electronic igniter');
  assert.match(bk.name, /_DO@Igniter_/, 'its Skynet Name says DO@Igniter');
  assert.equal(by('MB_17_do_BigMac2Contactor_Wo1').typeCode, 'DO', 'the contactor is a plain output'); }
{ const els = importBruControl(xml, { kinds: { e2: 'other', e3: 'igniter' } }).conv.elements, by = n => els.find(e => e.bru?.name === n);
  assert.equal(by('MB_22_do_LittleMacIgnitor_Wo1').typeCode, 'DO', 'moved off the Igniters page: a plain output again');
  assert.ok(!by('MB_22_do_LittleMacIgnitor_Wo1').igniter);
  assert.equal(by('MB_17_do_BigMac2Contactor_Wo1').typeCode, 'Igniter', 'moved to the Igniters page: an igniter'); }
// the page sends every igniter (and one moved off its page) by BruControl ID; the server keeps any page name
assert.match(page, /k === 'pump' \|\| k === 'valve' \|\| k === 'igniter' \|\| \(e\.kind === 'igniter' && k\)/);
assert.match(server, /typeof v === 'string' && \/\^\[a-z\]\{1,12\}\$\/\.test\(v\)/);
// the name shown on the page follows a move at once
assert.match(page, /if \(k === 'igniter' && \/_DO\$\/\.test\(pre\)\) return pre\.replace\(\/DO\$\/, 'DO@Igniter'\);/);

// ---- the Gas Burner picked: the igniter becomes its built-in Igniter (Rule 6.49: own Port, .burnerOf)
{ const src = server.slice(server.indexOf('function applyIgniters'), server.indexOf('async function api('));
  const applyIgniters = new Function(`${src}; return applyIgniters;`)();
  const b = { name: 'BM_31_DO@Valve_Sgas_Brew~Kettle_BH', gasValve: 'solenoid', bru: { name: 'MB_31_hys_BrewKettleGas_Wo1' } };
  const i1 = { name: 'BM_23_DO@Igniter_Brew~Kettle~Ignitor_BH', igniter: 'flat', bru: { name: 'MB_23_do_BrewKettleIgnitor_Wo1' } };
  const i2 = { name: 'BM_24_DO@Igniter_Other_BH', igniter: 'flat', bru: { name: 'MB_24_do_OtherIgnitor_Wo1' } };
  applyIgniters([b, i1, i2], { igniter: { items: [{ name: i1.name, burner: 'MB_31_hys_BrewKettleGas_Wo1' }, { name: i2.name, burner: 'MB_31_hys_BrewKettleGas_Wo1' }] } });
  assert.equal(i1.burnerOf, b.name); assert.equal(b.flameIgniter, i1.name);
  assert.equal(i2.burnerOf, undefined, 'a Burner keeps the first igniter picked for it');
  assert.match(server, /applyBurners\(out\.schema\.elements, out\.itemDetails\);\n\s*applyIgniters\(out\.schema\.elements, out\.itemDetails\);/); }
console.log('igniters ok');

// ---- a row left out says so (his five Other items rows: Import unticked, Labels blank)
assert.match(page, /'Not imported: Do Not Import was ticked on the Assign page\. Tick Import to bring it in\.'/);
assert.match(page, /'Not imported: Import is unticked\. Tick Import to bring it in\.'/);
// the Assign page's Do Not Import keeps the Display Name as the Label (it was blank), and remembers where it was ticked
assert.match(page, /const p = state\.itemPicks\[t\.dataset\.item\] \?\?= \{ label: x \? shownName\(x\) : '' \};\n\s*p\.skip = t\.checked; if \(t\.checked\) p\.from = 'assign'; else delete p\.from;/);
assert.doesNotMatch(page, /itemPicks\[[^\]]+\] \?\?= \{ label: '' \}/, 'no left-out item starts with a blank Label');
// ticked back in with a blank Label: it starts again as the Display Name
assert.match(page, /else if \(e && !String\(p\.label \?\? ''\)\.trim\(\)\) \{ p\.label = shownName\(e\); if \(lab\) lab\.value = p\.label; \}/);
// the Assign and Review pages have the tick itself: only the board LED reason is noted there
assert.equal((page.match(/noteCells\(list, e, false\)/g) ?? []).length, 2);
console.log('left-out rows ok');

// ---- + Add Tab (OakBarn Brewery, 2026-12-31: "What if a user wanted to create a new tab (his Own Name) and put some things there?"): the
// last choice of every Skynet Tab list, in the Panel's own words; its Name and ID go to the export and the Panel's build makes the Tab
assert.match(page, /const ADD_TAB = '\+ Add Tab';/);
assert.match(page, /<option value="\$\{ADD_TAB\}">\$\{ADD_TAB\}<\/option><\/select>`; \};/, 'the last choice of the Skynet Tab list');
assert.match(page, /if \(t\.classList\.contains\('skyTabSel'\) && t\.value === ADD_TAB\) \{ if \(ev\.type === 'change'\) addOwnTab\(t, k\); return true; \}/);
assert.match(page, /names\(\)\.some\(x => x\.toLowerCase\(\) === name\.toLowerCase\(\)\) \? `There is already a Tab named \$\{name\}\.` : !ID_RE\.test\(id\)/, 'the Name and the ID are checked');
assert.match(page, /newTabs: state\.newTabs \?\? null, samePick:/, 'kept with the answers');
assert.match(page, /else if \(e\.bruId && ownTab\(t\)\) skyTabs\[e\.bruId\] = 'tab:' \+ ownTab\(t\)\.id;/);
assert.match(page, /SKY_TAB_IDS\[skyTabOf\(e\)\] \?\? ownTab\(skyTabOf\(e\)\)\?\.id \?\? e\.tabId/, 'the Skynet Name ends in its ID');
assert.match(server, /\/\^tab:\[A-Z\]\[A-Z0-9\]\{0,3\}\$\/\.test\(v\)/);
{ const els = importBruControl(xml, { skyTabs: { e3: 'tab:DP', e1: 'hold' }, newTabs: [{ name: 'Dins Panel', id: 'DP' }] }).conv.elements, by = n => els.find(e => e.bru?.name === n);
  const c = by('MB_17_do_BigMac2Contactor_Wo1');
  assert.deepEqual([c.skyTab, c.skyTabName, c.skyTabId], ['own', 'Dins Panel', 'DP'], 'its Tab goes with the Device');
  assert.equal(by('MB_23_do_BrewKettleIgnitor_Wo1').skyTab, 'hold');
  const { leftoverTabOf } = await import('../public/importports.js');
  assert.equal(leftoverTabOf(c), 'own:Dins Panel', 'the Panel\'s build puts it on that Tab'); }
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /k\.startsWith\('own:'\) \? buildTabFor\(k\.slice\(4\), ownId\(k\)\)\.name/, 'the build makes the Tab');
  assert.match(app, /id: id && !taken\.some\(t => String\(t\)\.toUpperCase\(\) === id\.toUpperCase\(\)\) \? id : defaultTabId\(name, taken\)/, 'with the ID picked, when it is free'); }
console.log('add tab ok');

// ---- an Emergency Off type of button (his MB_43_di_EmergencyOff_DINS): the DIN page says plainly that pressing it will not run Skynet's
// Emergency Off (OakBarn Brewery, 2026-12-31: "explain the built in Skynet one"; no new button type, Rule 6.41 unchanged)
{ const m = page.match(/export const EOFF_WORDS = (\/[^\n]+\/i);/); assert.ok(m);
  const re = new Function(`return ${m[1]}`)();
  for (const n of ['MB_43_di_EmergencyOff_DINS', 'MB_5_di_E_Stop', 'EStop', 'E-stop button']) assert.ok(re.test(n), n);
  for (const n of ['MB_42_di_Red_DINS', 'MB_47_di_Green_DINS', 'Step Down']) assert.ok(!re.test(n), n);
  assert.match(page, /<b>Either way, pressing it does not run Skynet's Emergency Off\.<\/b>/);
  assert.match(page, /\$\{page\.kind === 'din' \? eoffNote\(found\) : ''\}/, 'above the DIN table'); }
console.log('emergency off note ok');

// ... and it starts on Do Not Import, carried in the file for the later import (OakBarn Brewery: "just add it to be imported later like a script")
{ const { unusedOf, isEoffButton } = await import('../lib/bruimport.js');
  const b = { type: 'digitalIn', bru: { name: 'MB_43_di_EmergencyOff_DINS', id: 'e6' }, device: 'Big Mac', channel: 43 };
  assert.ok(isEoffButton(b)); assert.ok(!isEoffButton({ type: 'digitalIn', bru: { name: 'MB_42_di_Red_DINS' } }));
  assert.deepEqual(unusedOf(b, [{ name: 'Stop', text: '"MB_43_di_EmergencyOff_DINS" state' }]), { unused: 'eoff' }, 'even when a Script uses it');
  assert.match(page, /eoff: 'Not imported now: an Emergency Off button, kept in the file for the later import of your Workspaces and Scripts'/);
  const x2 = xml.replace('</Ports></Device>', '<DevicePort i:type="DigitalInPort"><ID>p43</ID><Number>43</Number></DevicePort></Ports></Device>')
    .replace('</Elements>', '<Element i:type="DeviceElement"><ID>e6</ID><Name>MB_43_di_EmergencyOff_DINS</Name><PortID>p43</PortID></Element></Elements>');
  const r = importBruControl(x2, { skips: ['e6'] });
  assert.ok(!r.conv.elements.some(e => e.bru?.name === 'MB_43_di_EmergencyOff_DINS'), 'no Device made for it now');
  const carried = JSON.stringify(r.conv.bru);
  assert.match(carried, /"name":"MB_43_di_EmergencyOff_DINS"[^}]*"as":"later"/, 'carried for later, like a Script');
  assert.match(carried, /"later":"Emergency Off button: for the later import of the Workspaces and Scripts","device":"Big Mac","port":"43"/);
  assert.ok(!/MB_17_do_BigMac2Contactor_Wo1[^}]*"as":"later"/.test(JSON.stringify(importBruControl(xml, { skips: ['e3'] }).conv.bru)), 'an item merely left out is not');
  const page2 = importBruControl(x2).report.portItems.find(e => e.bru === 'MB_43_di_EmergencyOff_DINS');
  assert.equal(page2.unused, 'eoff', 'the Importer starts it unticked, with its Note'); }
console.log('emergency off later ok');
