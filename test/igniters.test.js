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
assert.equal(itemKind(ig('MB_17_do_BigMac2Contactor_Wo1')), 'other', 'the contactor stays on Other items');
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
