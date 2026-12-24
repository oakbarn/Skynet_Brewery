// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The BruControl Graphs on one Graphs Tab in the first setup (PR 965 test run, new item 10), on the real conversion of a test config
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importedGraphs, planImportGraphs, graphWidgets, freeGraphsTab } from '../public/importgraphs.js';
import { mergeOwnImport } from '../lib/ownimport.js';

const devices = [{ name: 'Main', id: 'MP' }, { name: 'Tilt', id: 'TI' }];
const file = { schema: { devices, workspaces: [{ name: 'Brew Day', id: 'BD' }], elements: [
  { name: 'MP_1_TEMP_Mash_BD', type: 'temperature', device: 'Main', channel: 1, label: 'Mash Tun Temp', workspace: 'Brew Day' },
  { name: 'MP_2_TEMP_HLT_BD', type: 'temperature', device: 'Main', channel: 2, label: 'HLT Temp', workspace: 'Brew Day' },
  { name: 'TI_9_Hydro_BD', type: 'hydrometer', device: 'Tilt', channel: 9, label: 'Hydrometer 1', workspace: 'Brew Day' },
  { name: 'wgt_GPH_A_BD', type: 'graph', label: 'Mash Tun to HLT', ch1Element: 'MP_1_TEMP_Mash_BD', ch2Element: 'MP_2_TEMP_HLT_BD', spanSeconds: 300, w: 899, h: 273, x: 5, y: 600, workspace: 'Brew Day', bru: { id: 'G1' } },
  { name: 'wgt_GPH_B_BD', type: 'graph', label: 'MT Temp vs HLT Temp', ch1Element: 'MP_2_TEMP_HLT_BD', ch2Element: 'Global_X', spanSeconds: 1200, w: 1030, h: 650, workspace: 'Brew Day', bru: { id: 'G2' } },
  { name: 'wgt_GPH_C_BD', type: 'graph', label: 'Red Tilt', ch1Element: 'TI_9_Hydro_BD', ch2Element: 'TI_9_Hydro_BD', spanSeconds: 604800, w: 296, h: 348, workspace: 'Brew Day', bru: { id: 'G3' } },
] } };
const list = importedGraphs(file);
assert.equal(list.length, 3);
assert.deepEqual(list[1].lines[1], null, 'a line on a Global: no Port');
// the Schema the Setup Interview built: Main's items are there (new names), the Tilt was left out
const cfg = { devices: [{ name: 'Main', id: 'MP' }], workspaces: [{ name: 'Brew House', id: 'BH' }, { name: 'Graphs' }], elements: [
  { name: 'MP_1_TEMP_Mash~Tun_BH', type: 'temperature', device: 'Main', channel: 1 }, { name: 'MP_2_TEMP_HLT_BH', type: 'temperature', device: 'Main', channel: 2 }] };
const plan = planImportGraphs(cfg, list);
assert.deepEqual(plan.add.map(x => x.graph.label), ['Mash Tun to HLT', 'MT Temp vs HLT Temp'], 'only Graphs whose items were imported; a misnamed one keeps its name');
assert.deepEqual(plan.add[0].items, ['MP_1_TEMP_Mash~Tun_BH', 'MP_2_TEMP_HLT_BH'], 'its own lines, on the Schema\'s items');
assert.deepEqual(plan.left, ['Red Tilt']);
assert.equal(freeGraphsTab(cfg), 'Graphs 2', 'a Tab name already used: the next one');
const made = graphWidgets(plan, 'Graphs 2', 1900);
assert.deepEqual(made.map(e => [e.x, e.y, e.w, e.h]), [[20, 20, 899, 273], [20, 313, 1030, 650]], 'its own size, a new row when the width is full');
assert.equal(made[0].spanSeconds, 300); assert.equal(made[0].workspace, 'Graphs 2'); assert.equal(made[0].name, undefined, 'named by the Panel for its new Tab');
assert.equal(made[1].ch2Element, undefined, 'a line whose item is not in the Schema is left empty');
// made once: the same Graphs again are not made twice, nor by Import my Workspaces and Scripts later
cfg.elements.push(...made.map((e, i) => ({ ...e, name: `wgt_GPH_${i}_GR` })));
assert.equal(planImportGraphs(cfg, list).add.length, 0);
assert.deepEqual(planImportGraphs(cfg, list).same, ['Mash Tun to HLT', 'MT Temp vs HLT Temp']);
const own = mergeOwnImport({ devices: cfg.devices, workspaces: cfg.workspaces, elements: cfg.elements, graphics: [] }, { schema: file.schema, bru: { elements: [], scripts: [], globals: [] } });
assert.equal(own.schema.elements.filter(e => e.type === 'graph').length, 3, 'only the Graph not on the Graphs Tab comes in');
// the BruControl look (OakBarn Brewery, 2026-12-23): in the new Schema each Graph from the Graphs Tab moves to its own Workspace's Tab, where
// BruControl had it, its name ending in that Tab's ID; the Schema it came from keeps them on the Graphs Tab
{ const g = own.schema.elements.filter(e => e.type === 'graph' && /^wgt_GPH_\d/.test(e.name));
  assert.deepEqual(g.map(e => [e.workspace, e.name]), [['Brew Day', 'wgt_GPH_0_BD'], ['Brew Day', 'wgt_GPH_1_BD']]);
  assert.deepEqual([g[0].x, g[0].y], [5, 600], 'where BruControl had it');
  assert.ok(own.report.notes.some(n => /moved from your Graphs Tab to Brew Day/.test(n)));
  assert.ok(cfg.elements.filter(e => e.type === 'graph').every(e => e.workspace === 'Graphs 2' && /_GR$/.test(e.name)), 'the base Schema is not changed'); }
console.log('import graphs tests passed');
// a Graph's Download CSV (PR 965 test run, new item 11): even time steps, every cell filled, in the Units with the unit in the heading
{ const { graphCsv } = await import('../public/graph.js');
  const csv = graphCsv([{ key: 'A', label: 'HLT Temp', unit: '°F', conv: c => c * 9 / 5 + 32 }, { key: 'B', label: 'Gravity', unit: 'SG' }],
    { A: [[0, 20], [60000, 30]], B: [[30000, 1.05]] }, { from: 0, to: 120000, steps: 5, local: false });
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], 'Time,HLT Temp (°F),Gravity (SG)');
  assert.equal(lines.length, 6, '5 even steps');
  assert.deepEqual(lines.slice(1).map(l => l.split(',').slice(1).join(',')), ['68,1.05', '68,1.05', '86,1.05', '86,1.05', '86,1.05'], 'every cell filled');
}
console.log('graph csv tests passed');
