// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Brew House placement with more vessels than the Pre-Made Manifold has places (2027-01-01, a 5 vessel 5 pump Save and Build all on the
// 3 vessel 3 pump Pre-Made, with 15 imported items that have no vessel):
// 1. The Widget Reservation Area took them one under the other, about 1000 px down, taller than the Tab, so Finish Build made the whole
//    build 45% smaller to fit it: vessels, valves and pipes small, with their readouts (kept at their size) over them. Now they go in rows
//    across the area, so the build fits and keeps its size.
// 2. The readouts over the vessels lay on each other (the Radiator's Heating Element and its second probe, the Mash Tun's second probe over
//    the Radiator's). Now one that lies on another moves the least way that is free (not onto another vessel, its Label or a burner).
// 3. Nothing that is right now changes: on every sample Schema's Tabs no readout moves.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fnText = name => { const i = app.indexOf(`function ${name}(`); assert.ok(i >= 0, name); let d = 0, j = app.indexOf(') {', i) + 2;
  for (let k = j; k < app.length; k++) { if (app[k] === '{') d++; else if (app[k] === '}' && !--d) return app.slice(i, k + 1); } };
const line = start => { const l = app.split('\n').find(x => x.startsWith(start)); assert.ok(l, start); return l; };
const BUILD_AREAS = { widget: { x: 20, w: 520 }, vessel: { x: 552, y: 0 }, manifold: { x: 552, y: 310 }, control: { x: 552, y: 795 } };
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// 1. rows in the Widget Reservation Area
assert.ok(app.includes('      else widgetAreaPut(e, draft.elements, hws); }'), 'an imported item with no vessel');
assert.ok(app.includes("    else if (t[0] !== 'f') widgetAreaPut(w, draft.elements, (buildWs() || toBuild())?.name || w.workspace); else u.n++;"), 'a Hot Side Manual control');
{ const mk = new Function('BUILD_AREAS', `${line('const widgetAreaY = ')}\n${fnText('widgetAreaPut')}\nreturn widgetAreaPut;`);
  const put = mk(BUILD_AREAS), tab = 'Build Tab';
  const els = [{ label: 'Spare Pump A', workspace: tab, x: 20, y: 20, w: 150, h: 150 }, { label: 'Spare Pump B', workspace: tab, x: 190, y: 20, w: 150, h: 150 }];
  const sizes = [[172, 72], [172, 72], [45, 45], [63, 61], [63, 61], [127, 63], [181, 145], [190, 145], [81, 81], [172, 100], [145, 63]];
  const fresh = sizes.map(([w, h], i) => ({ label: `Item ${i + 1}`, workspace: tab, w, h }));
  for (const e of fresh) { put(e, els, tab); els.push(e); }
  for (const e of fresh) { assert.ok(e.x >= 20 && e.x + e.w <= 540, `${e.label} inside the area across`); }
  for (const [i, a] of els.entries()) for (const b of els.slice(i + 1)) assert.ok(!overlap(a, b), `${a.label} and ${b.label} apart`);
  const bottom = Math.max(...els.map(e => e.y + e.h)), oneUnder = 190 + sizes.reduce((t, [, h]) => t + h + 20, 0);
  assert.ok(bottom < 700, `in rows: ${bottom} px down (one under the other was ${oneUnder})`);
  assert.deepEqual([fresh[0].x, fresh[0].y], [360, 20], 'beside the two pumps while it fits across');
  assert.deepEqual([fresh[1].x, fresh[1].y], [20, 190], 'a new row under the tallest one of the row before');
  assert.deepEqual([fresh[2].x, fresh[2].y], [212, 190], 'then beside it');
}

// 2. readouts never on each other
assert.ok(app.includes("  { const vt = vMade[0]?.workspace; if (vt) readoutsApart(vt); }      // no readout on another"), 'at the end of Save and Build all');
assert.ok(app.includes('    readoutsApart(to.name, new Set(list));'), 'after Finish Build, only what it brought moves');
assert.ok(app.includes('e.x = Math.round((+g.x || 0) + ((+g.w || 200) - (+e.w || 150)) / 2);      // centred on it'), 'a second probe centred on its vessel');
const mkApart = draft => new Function('draft', 'BUILD_AREAS', 'GAUGE_SLOT_H', 'VESSEL_LABEL_H', `${line('const isGaugeEl = ')}\n${fnText('readoutsApart')}\nreturn readoutsApart;`)(draft, BUILD_AREAS, 86, 28);
{ const T = 'Brew House', V = (id, label, x, y, w, h) => ({ id, label, kind: 'vessel', vesselType: 'vessel', workspace: T, x, y, w, h });
  const ves = [V('v1', 'Pot One', 559, 140, 83, 86), V('v2', 'Pot Two', 813, 130, 93, 96), V('v3', 'Pot Three', 1084, 130, 93, 96), V('v4', 'Pot Four', 1254, 160, 62, 66), V('v5', 'Pot Five', 1447, 130, 93, 96)];
  const R = (label, x, y, w, h, more = {}) => ({ label, workspace: T, type: 'temperature', look: 'lcd', x, y, w, h, ...more });
  const top = [R('Pot One °F', 524, 32, 154, 67, { gaugeSlot: [160, 86], integratedIn: 'v1' }), R('Pot Two °F', 866, 32, 154, 67, { gaugeSlot: [160, 86], integratedIn: 'v2' })];
  const el2 = { label: 'Pot Two Element', workspace: T, type: 'digitalOut', vpKind: 'element', integratedIn: 'v2', x: 774, y: 142, w: 170, h: 60 };
  const el4 = { label: 'Pot Four Element', workspace: T, type: 'digitalOut', vpKind: 'element', integratedIn: 'v4', x: 1200, y: 166, w: 170, h: 60 };
  const second3 = R('Pot Three Return °F', 1053, 139, 154, 67), second4 = R('Pot Four Body °F', 1208, 169, 154, 67);
  const burner = { label: 'Pot Five Burner', workspace: T, type: 'digitalOut', x: 1443, y: 236, w: 100, h: 100 };
  const draft = { workspaces: [{ name: T, width: 1920 }], graphics: ves, elements: [...top, el2, el4, second3, second4, burner] };
  const was = JSON.stringify([top, el2, el4]);
  const n = mkApart(draft)(T);
  assert.ok(n >= 2, 'the two second probes moved');
  assert.equal(JSON.stringify([top, el2, el4]), was, 'the top row and each vessel\'s own readouts stay');
  const rd = [...top, el2, el4, second3, second4];
  for (const [i, a] of rd.entries()) for (const b of rd.slice(i + 1)) assert.ok(!overlap(a, b), `${a.label} and ${b.label} apart`);
  for (const e of [second3, second4]) for (const g of ves) if (!overlap({ ...e, w: 1, x: e.x + e.w / 2 }, g)) assert.ok(!overlap(e, { ...g, y: g.y - 28, h: g.h + 28 }) || Math.abs(e.x + e.w / 2 - (g.x + g.w / 2)) < 100, `${e.label} not on ${g.label}`);
  assert.ok(!overlap(second4, burner), 'not on a burner');
  assert.ok(second4.y + second4.h <= 330, 'still above the Manifold');
  // Finish Build: only the items it brought move
  const mine = R('Brought °F', 780, 150, 154, 67), old = R('Old °F', 790, 150, 154, 67);
  const d2 = { workspaces: [{ name: T, width: 1920 }], graphics: [], elements: [old, mine] };
  mkApart(d2)(T, new Set([mine]));
  assert.deepEqual([old.x, old.y], [790, 150], 'what was there stays'); assert.ok(!overlap(mine, old), 'the new one moved off it');
}

// a hidden reading (hidden in BruControl) gets the last grey place, so no empty place between the ones that show
assert.ok(app.includes("const rest = all.filter(e => !anchored.includes(e)).sort((p, q) => hid(p) - hid(q) ||"));

// 3. the samples: nothing moves
for (const dir of fs.readdirSync(new URL('../sample_schemas/', import.meta.url))) {
  const f = new URL(`../sample_schemas/${dir}/config.json`, import.meta.url); if (!fs.existsSync(f)) continue;
  const c = JSON.parse(fs.readFileSync(f, 'utf8')), before = JSON.stringify(c.elements);
  for (const w of c.workspaces || []) assert.equal(mkApart(c)(w.name), 0, `${dir}: ${w.name} as it is`);
  assert.equal(JSON.stringify(c.elements), before, `${dir}: nothing moved`);
}
console.log('brewhouseplace tests passed');
