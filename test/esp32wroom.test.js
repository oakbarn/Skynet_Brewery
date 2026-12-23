// ESP32 GPIO16 / GPIO17: WROOM or WROVER (OakBarn Brewery, 2026-12-17): the plain warning; an ESP32 that already ran a Device on GPIO16
// or GPIO17 in BruControl is a WROOM (no warning); the Skynet Interface Name on the Importer's ID page (BruControl -> ID_Skynet)
import assert from 'node:assert/strict';
import { busCheck } from '../public/naming.js';
import { WROVER, wroomOf } from '../public/boards.js';
import { importBruControl } from '../lib/bruimport.js';
import { ifaceFromFile } from '../public/importports.js';
import { ifaceClean } from '../public/setupinterview.js';
import { skynetIfaceName, ifaceNameProblem, renameInterfaces } from '../lib/importer.js';

// the warning says what each module means and how to tell
assert.match(WROVER, /metal cover/); assert.match(WROVER, /WROOM: these two Ports are normal/); assert.match(WROVER, /WROVER: .*PSRAM/);
const D = [{ name: 'E', board: 'esp32', connection: 'esp32' }, { name: 'W', board: 'esp32', connection: 'esp32', module: 'WROOM' }];
assert.equal(busCheck({ type: 'digitalOut', device: 'E', channel: '16', name: 'a' }, [], D)?.warn, WROVER);
assert.equal(busCheck({ type: 'digitalOut', device: 'W', channel: '16', name: 'a' }, [], D)?.warn, undefined, 'a known WROOM board: no warning');
assert.equal(busCheck({ type: 'digitalOut', device: 'W', channel: '17', name: 'a' }, [], D)?.warn, undefined);
assert.ok(!wroomOf({ board: 'mega', module: 'WROOM' }), 'only an ESP32');

// the Importer marks an ESP32 that used GPIO16 or GPIO17 in BruControl
const dev = (name, id, n) => `<Device><Name>${name}</Name><TypeName>ESP32</TypeName><Interface>TCP</Interface><Address>1.2.3.4</Address><Port>5000</Port><Ports>
<DevicePort i:type="DigitalOutPort"><ID>${id}</ID><Number>${n}</Number></DevicePort></Ports></Device>`;
const el = (id, port) => `<Element i:type="DeviceElement"><DisplayName>Pump ${id}</DisplayName><ID>${id}</ID><Name>Pump ${id}</Name><UserControl>true</UserControl><Width>100</Width><Height>60</Height><X>0</X><Y>0</Y><PortID>${port}</PortID></Element>`;
const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Devices>${dev('BruControl', 'a', 16)}${dev('Other', 'b', 25)}</Devices>
<Workspaces><Workspace><Name>Main</Name><Elements>${el('e1', 'a')}${el('e2', 'b')}</Elements></Workspace></Workspaces></Configuration>`;
const r = importBruControl(xml);
assert.equal(r.conv.elements.length, 2);
const byName = Object.fromEntries(r.conv.devices.map(d => [d.name, d]));
assert.equal(byName.BruControl.module, 'WROOM', 'GPIO16 used in BruControl: a WROOM');
assert.equal(r.report.interfaces.find(d => d.name === 'BruControl').module, 'WROOM');
assert.equal(byName.Other.module, undefined);
// ... and the Setup Interview keeps it on the Interface (only on an ESP32)
assert.equal(ifaceClean(ifaceFromFile({ name: 'X', board: 'esp32', connection: 'esp32', host: '1.2.3.4', module: 'WROOM' })).module, 'WROOM');
assert.equal(ifaceClean({ name: 'X', board: 'mega', module: 'WROOM' }).module, undefined);

// the Skynet Interface Name
assert.equal(skynetIfaceName('BruControl', 'br'), 'BR_Skynet');
assert.equal(skynetIfaceName('My BruControl Mega', 'MB'), 'MB_Skynet');
assert.equal(skynetIfaceName('Lilygo_Relay8', 'LR'), 'Lilygo_Relay8');
assert.equal(ifaceNameProblem('Lilygo 8ch Backup'), '');
assert.match(ifaceNameProblem('a/b'), /can't have/);
assert.match(ifaceNameProblem('LR', ['lr']), /both be called/);
assert.match(ifaceNameProblem(''), /Give every Interface/);
const out = { schema: { devices: [{ name: 'BruControl' }, { name: 'LR8' }], elements: [{ name: 'x', device: 'BruControl' }, { name: 'y', device: 'LR8' }], graphics: [] },
  vessels: [{ heaters: [{ key: 'BruControl|16' }], probes: [{ key: 'LR8|4' }] }] };
const before = out.schema.devices[0];
renameInterfaces(out, { BruControl: 'BR_Skynet', LR8: 'LR8' });
assert.equal(before.name, 'BruControl', 'the objects passed in are not changed (the converted config is kept for the next Export)');
assert.deepEqual(out.schema.devices.map(d => d.name), ['BR_Skynet', 'LR8']);
assert.equal(out.schema.elements[0].device, 'BR_Skynet'); assert.equal(out.schema.elements[1].device, 'LR8');
assert.equal(out.vessels[0].heaters[0].key, 'BR_Skynet|16'); assert.equal(out.vessels[0].probes[0].key, 'LR8|4');
// a doubled name is left as it was
const o2 = { schema: { devices: [{ name: 'A' }, { name: 'B' }], elements: [] } };
renameInterfaces(o2, { A: 'B' }); assert.deepEqual(o2.schema.devices.map(d => d.name), ['A', 'B']);
console.log('esp32wroom tests passed');

// the ESP32 Module pick on the Interface (OakBarn Brewery, 2026-12-17: "for WROVER Board Ports 16 & 17 not even shown")
{
  const { freePins } = await import('../public/naming.js');
  const { moduleSave, ESP32_MODULES } = await import('../public/boards.js');
  assert.deepEqual(ESP32_MODULES.map(([k]) => k), ['', 'WROOM', 'WROVER']);
  const V = [{ name: 'V', board: 'esp32', connection: 'esp32', module: 'WROVER' }, { name: 'E', board: 'esp32', connection: 'esp32' }];
  const fv = freePins({ type: 'digitalOut', device: 'V', name: '\0n' }, [], V), fe = freePins({ type: 'digitalOut', device: 'E', name: '\0n' }, [], V);
  assert.ok(!fv.includes('16') && !fv.includes('17'), 'WROVER: GPIO16 and GPIO17 not offered');
  assert.ok(fe.includes('16') && fe.includes('17'), 'Not sure: still offered (last)');
  assert.match(busCheck({ type: 'digitalOut', device: 'V', channel: '17', name: 'a' }, [], V)?.error ?? '', /WROVER module/);
  const d = { board: 'esp32' }; moduleSave(d, { module: 'WROVER' }); assert.equal(d.module, 'WROVER');
  moduleSave(d, { module: '' }); assert.equal(d.module, undefined);
  const m = { board: 'mega' }; moduleSave(m, { module: 'WROOM' }); assert.equal(m.module, undefined, 'only on an ESP32');
  assert.equal(ifaceClean({ name: 'X', board: 'esp32', connection: 'esp32', module: 'WROVER' }).module, 'WROVER');
}
console.log('esp32 module tests passed');

// the Setup Interview's ⚙ Set pop-up (Match each Device to a Port) puts the Interview's Interfaces in as stand-in Devices: they keep the
// ESP32 module, so a WROOM board from the Importer gets no GPIO16 / GPIO17 warning there either (OakBarn Brewery, 2026-12-20: "If 16 or 17
// is used on an imported esp 32 it is WROOM otherwise unknown")
{
  const { readFileSync } = await import('node:fs');
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const once = app.slice(app.indexOf('async function ivDeviceDialogOnce('));
  assert.match(once, /S\.config\.devices = ifaces\.map\([^\n]*\n[^\n]*\n[^\n]*\n  ifaces\.forEach\(\(i, n\) => \{ for \(const k of \['module', 'shield'\]\) if \(i\[k\]\) S\.config\.devices\[n\]\[k\] = i\[k\]; \}\);/, 'the Interview stand-in Devices keep the ESP32 module');
  const stand = [ifaceClean({ name: 'BR_Skynet', id: 'BR', board: 'esp32', connection: 'esp32', host: '1.2.3.4', module: 'WROOM' }), ifaceClean({ name: 'LR', id: 'LR', board: 'esp32', connection: 'esp32' })]
    .map(i => ({ name: i.name, id: i.id, board: i.board, connection: i.connection, ...(i.module ? { module: i.module } : {}) }));
  assert.equal(busCheck({ type: 'digitalOut', device: 'BR_Skynet', channel: '17', name: 'g' }, [], stand)?.warn, undefined, 'imported WROOM: no warning');
  assert.equal(busCheck({ type: 'digitalOut', device: 'LR', channel: '17', name: 'g' }, [], stand)?.warn, WROVER, 'unknown module: one warning');
}

// The Importer's ID page: an ESP32 Module drop-down per ESP32 row, the same three words as the Panel (OakBarn Brewery, 2026-12-20: "add a
// ddlb for WROOM or WROVER and set WROOM For any know one (used port 16 or 17 in BruControl. If Not used Unkown"; "so 1 of 3 choices and
// we need to set that also in Skynet Panel")
{
  const { ESP32_MODULES } = await import('../public/boards.js');
  const { applyModules } = await import('../lib/importer.js');
  assert.deepEqual(ESP32_MODULES.map(([, t]) => t), ['Unsure (Not Known)', 'WROOM', 'WROVER']);
  const devs = [{ name: 'BruControl', board: 'esp32', module: 'WROOM' }, { name: 'Tilt', board: 'esp32' }, { name: 'LR', board: 'esp32' }, { name: 'M', board: 'mega' }];
  applyModules(devs, { BruControl: '', Tilt: 'WROVER', M: 'WROOM', LR: 'junk' });
  assert.equal(devs[0].module, undefined, 'Unknown picked: no module');
  assert.equal(devs[1].module, 'WROVER');
  assert.equal(devs[2].module, undefined, 'a word that is not a pick is left alone');
  assert.equal(devs[3].module, undefined, 'only an ESP32');
  applyModules(devs, { LR: 'WROOM' }); assert.equal(devs[2].module, 'WROOM');
  // the Setup Interview keeps WROVER from the file too (not only WROOM)
  assert.equal(ifaceFromFile({ name: 'Tilt', id: 'TI', board: 'esp32', connection: 'esp32', module: 'WROVER' }).module, 'WROVER');
  assert.equal(ifaceFromFile({ name: 'Tilt', id: 'TI', board: 'esp32', connection: 'esp32', module: 'WROOM' }).module, 'WROOM');
  assert.equal(ifaceFromFile({ name: 'Tilt', id: 'TI', board: 'esp32', connection: 'esp32' }).module, undefined);
  // the page: the drop-down, its start (WROOM when the Importer marked it, else Unknown), kept, sent with the Export, and applied by the server
  const { readFileSync } = await import('node:fs');
  const page = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8'), srv = readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  assert.match(page, /import \{ ESP32_MODULES, MODULE_TIP \} from '\.\.\/boards\.js';/);
  assert.match(page, /const moduleOfIf = d => d\.board !== 'esp32' \? '' : \(state\.ifModules \?\? \{\}\)\[d\.name\] \?\? \(d\.module === 'WROOM' \? 'WROOM' : ''\);/);
  assert.match(page, /<select class="ifModule"/);
  assert.match(page, /ifModules: state\.ifModules \?\? null/);
  assert.match(page, /ifModules: Object\.fromEntries\(state\.r\.interfaces\.filter\(d => d\.board === 'esp32'\)\.map\(d => \[d\.name, moduleOfIfSafe\(d\)\]\)\)/);
  assert.ok(srv.indexOf('applyModules(out.schema.devices, ifModules);') > 0 && srv.indexOf('applyModules(out.schema.devices, ifModules);') < srv.indexOf('renameInterfaces(out, ifNames);'), 'picks applied by the config name, before the renames');
}
