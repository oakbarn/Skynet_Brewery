// the Edit layout bar's picture row and its row 3 tools (OakBarn Brewery, 2026-12-19, his Build Tab menu markup; Rule 4.5, Help 82)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const at = id => { const i = html.indexOf(`id="${id}"`); assert.ok(i > 0, id); return i; };
// the order of his markup: the pictures, then Delete, Undo (2026-12-21), Horizontal, Vertical, Move, Move, ▬ Pipe ...; Tab settings starts the next row
const order = ['buildPics', 'barDel', 'undoMove', 'barH', 'barV', 'barLeft', 'barRight', 'drawPipe', 'drawHose', 'drawQdHose', 'addIpType', 'addVesselType', 'rejoinEnds', 'lockItem', 'sugAllNames', 'wsProps', 'addWs', 'addHiddenWs', 'hiddenWsList', 'buildTab', 'itemToBuild', 'tplOpen', 'procTab', 'editInfo'];
for (let i = 1; i < order.length; i++) assert.ok(at(order[i - 1]) < at(order[i]), `${order[i - 1]} before ${order[i]}`);
const between = html.slice(at('sugAllNames'), at('wsProps'));
assert.match(between, /<\/div>\s*<div class="editRow">/, 'Tab settings starts its own row');
// the 10 Manifold Grid pictures, then the 8 Default items, each with a picture
const rows = [...app.slice(app.indexOf('const BUILD_PICS'), app.indexOf('function fillBuildPics')).matchAll(/^\s*\['([^']+)', [^,]+, (?:0|90), /gm)].map(m => m[1]);
assert.deepEqual(rows, ['Vertical Motorized Valve', 'Horizontal Motorized Valve', 'Vertical Manual Valve', 'Horizontal Manual Valve', 'Manual Hose Bib', 'Brew Pump', 'RIMS Tube', 'Flow Meter', 'Tee', 'Elbow',
  'Temperature Probe', 'Thermowell', 'Heating Element', 'Gas Burner', 'Check Valve', 'Counterflow Chiller', 'Plate Chiller', 'Sparge Arm', 'Float Switch']);
// every Template the row names is shipped
for (const [kind, n] of [['fitting', 'Flow_Meter'], ['fitting', 'Tee'], ['fitting', 'Elbow_90'], ['fitting', 'Check_Valve'], ['fitting', 'Sparge_Arm'], ['vessel', 'Counterflow_Chiller'], ['vessel', 'Plate_Chiller'], ['device', 'Skynet_Motorized_Ball_Valve_VL'], ['device', 'Skynet_Motorized_Ball_Valve_H']])
  assert.ok(fs.existsSync(new URL(`../templates/${kind}/${n}.json`, import.meta.url)), `${kind} ${n}`);
// the Delete key and 🗑 Delete do the same
assert.match(app, /\$\('#barDel'\)\.onclick = \(\) => deletePicked\(\);/);
console.log('build pictures ok');
