// The pumps an import found (OakBarn Brewery, 2026-12-16: "Pumps did not import"): the Number of Pumps starts on them, and each pump's
// blank Label (and Cover, by the color in its name) on the imported pump of the same number
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importPumpItems, importPumpWords, importPumpOf } from '../public/setupinterview.js';
const items = [
  { key: 'MB|36', name: 'MB_36_do_RedPump_B1', display: 'Red Pump', type: 'digitalOut', subtype: 'pump', iface: 'Brewery (2560)', port: '36' },
  { key: 'VG|3', name: 'VGC_3_do_RedPumpValve_On_B1', display: '', type: 'digitalOut', subtype: 'valve', iface: 'Valve Grand Central', port: '3' },
  { key: 'MB|33', name: 'MB_33_do_BluePump_B1', display: '', type: 'digitalOut', subtype: 'pump', iface: 'Brewery (2560)', port: '33' },
  { key: 'BC|25', name: 'PUMP 1', display: '', type: 'digitalOut', subtype: 'pump', iface: 'BruControl', port: '25' },
  { key: 'MB|57', name: 'Big Mac', display: '', type: 'temperature', iface: 'Brewery (2560)', port: '57' }];
assert.deepEqual(importPumpItems(items).map(it => it.key), ['MB|36', 'MB|33', 'BC|25']);      // never a Pump Valve or a probe
assert.equal(importPumpItems(null).length, 0);
assert.match(importPumpWords(items), /^Your \.brucfg import found 3 pumps: Red Pump, MB_33_do_BluePump_B1 and PUMP 1\./);
assert.equal(importPumpWords([]), '');
assert.deepEqual((({ label, cover }) => ({ label, cover }))(importPumpOf(items, 1)), { label: 'Red Pump', cover: 'Red' });
assert.equal(importPumpOf(items, 2).cover, 'Blue');      // BluePump in its name
assert.deepEqual((({ label, cover }) => ({ label, cover }))(importPumpOf(items, 3)), { label: 'PUMP 1', cover: '' });
assert.equal(importPumpOf(items, 4), null);
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /ctx\.importPumps = importPumpItems\(r\.items\)/);
assert.match(app, /q\.id === 'pumpTotal' && a\.potKind === 'import'/);
assert.match(app, /importPumpOf\(ctx\.importPumps, n\)/);
console.log('importpumps ok');
// the Interfaces (and their Ports) of an import pop up by themselves on How many Interfaces (2026-12-16: "No import")
assert.match(app, /async function ivPortsFile\(direct = ''\)/);
assert.match(app, /q\.id === 'interfaceCount' && a\.potKind === 'import' && ctx\.importFound && ctx\.importPath && !impIfaceAsked/);
console.log('import interfaces ok');
// Match each Device to a Port: Pump 1 (Label PUMP 1) picks PUMP 1, Pump 2 picks PUMP 2 (2026-12-16: "Pump 1 = ? How about Pump 1!")
{ const { namePicks } = await import('../public/importports.js');
  const ip = { items: [{ key: 'BR|25', name: 'PUMP 1', display: '', type: 'digitalOut', subtype: 'pump', iface: 'BruControl', port: '25' },
    { key: 'BR|26', name: 'PUMP 2', display: '', type: 'digitalOut', subtype: 'pump', iface: 'BruControl', port: '26' },
    { key: 'BR|27', name: 'MB_36_do_RedPump_B1', display: 'Red Pump', type: 'digitalOut', subtype: 'pump', iface: 'BruControl', port: '27' }], picks: {} };
  const list = [{ id: 'p1:pump', t: 'p1', k: 'pump', kind: 'pump' }, { id: 'p2:pump', t: 'p2', k: 'pump', kind: 'pump' }, { id: 'p3:pump', t: 'p3', k: 'pump', kind: 'pump' }];
  const labels = { p1: 'PUMP 1', p2: 'Pump 2', p3: 'Red Pump' };
  assert.deepEqual(namePicks(list, ip, new Set(['BruControl']), t => labels[t]), { 'p1:pump': 'BR|25', 'p2:pump': 'BR|26', 'p3:pump': 'BR|27' });
  console.log('pump numbers matched ok'); }

// 2026-12-29 (his 5.1 picture): the file name the Importer read follows "Your"; no file name keeps the plain .brucfg words
assert.match(importPumpWords(items, 'OakBarn_2026.brucfg'), /^Your OakBarn_2026\.brucfg import found 3 pumps:/);
assert.match(importPumpWords(items, 'C:\\Brewing\\Import\\OakBarn_2026.brucfg'), /^Your OakBarn_2026\.brucfg import found/);
assert.match(importPumpWords(items, ''), /^Your \.brucfg import found/);
console.log('import pumps: file name after Your ok');
