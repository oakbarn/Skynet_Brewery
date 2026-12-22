// The 3.3 V relay warning (Rule 6.35) is not given in the build's Port check for a Port the Importer's file had used on that same board
// (OakBarn Brewery, 2026-12-20: "yes skip"); other Ports, and other warnings, stay as they were.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lowVoltWarning, isLinkLaterWarning } from '../public/naming.js';
import { rowProblem } from '../public/wiring.js';
import { importPortsClean } from '../public/importports.js';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const src = app.slice(app.indexOf('function importedItem('), app.indexOf('async function buildPortCheck('));
const S = { config: { brewDefaults: { importPorts: { file: 'import.json', items: [{ key: 'BR_Skynet|17', name: 'HLT GAS Cntl', type: 'digitalOut', iface: 'BR_Skynet', port: '17' }] } } } };
const { quietOnImported } = new Function('S', 'importPortsClean', 'lowVoltWarning', 'isLinkLaterWarning', src + '; return { importedPort, quietOnImported };')(S, importPortsClean, lowVoltWarning, isLinkLaterWarning);

const ifs = [{ name: 'BR_Skynet', id: 'BR', board: 'esp32', connection: 'esp32', module: 'WROOM' }];
const dv = ch => ({ name: 'BR_' + ch + '_DO@Valve_Sgas_HLT', type: 'digitalOut', device: 'BR_Skynet', channel: ch });
assert.match(rowProblem(dv(17), [], ifs)?.warn || '', /3\.3 V board/, 'the warning is there to start');
assert.equal(quietOnImported(dv(17), rowProblem(dv(17), [], ifs), ifs), null, 'Port 17 ran this Device in BruControl: no 3.3 V warning');
assert.match(quietOnImported(dv(25), rowProblem(dv(25), [], ifs), ifs)?.warn || '', /3\.3 V board/, 'a Port the file did not use keeps the warning');
assert.match(quietOnImported({ ...dv(17), device: 'Other' }, rowProblem({ ...dv(17), device: 'Other' }, [], [...ifs, { ...ifs[0], name: 'Other', id: 'OT' }]), ifs)?.warn || '', /3\.3 V board/, 'same Port on another board keeps it');
// the Device dialog: a Port from the Importer's file (wired) gets no 3.3 V warning either
assert.match(app, /if \(lv && !saved && !wired && !portOk\(lv/);
assert.match(app, /let pr = quietOnImported\(dv, rowProblem\(dv, others\(\), ifs\), ifs\);/);
console.log('lowvoltimport tests passed');
