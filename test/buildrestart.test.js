// A Build comes back whole, where it was, after Skynet is closed and opened again (OakBarn Brewery, 2026-12-28: "I closed Skynet while on
// the Build tab, and when it opened and said Build tab, I clicked and then no manifold?" and "it should come back where it was, this is a
// Big Bug"). Three things: the kept Build is the whole Build Tab, it opens ON the 🔨 Build Tab, and Save and Build all saves its Tabs.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
const fnText = name => { const i = app.indexOf(`function ${name}(`); assert.ok(i >= 0, name); let d = 0, j = app.indexOf('{', i);
  for (let k = j; k < app.length; k++) { if (app[k] === '{') d++; else if (app[k] === '}' && --d === 0) return app.slice(i, k + 1); } };
const constText = name => { const m = new RegExp(`const ${name} = [^\\n]+`).exec(app); assert.ok(m, name); return m[0]; };

// the whole Build, kept and brought back: every part on the Build Tab, at the same spot (buildSnap, then restoreBuild in a new Edit layout)
const make = new Function(`let draft = null, S = { config: {} }; const clone = x => JSON.parse(JSON.stringify(x));
  ${constText('buildWs')} ${constText('buildItems')} ${fnText('buildSnap')} ${fnText('restoreBuild')}
  return { set draft(d) { draft = d; }, get draft() { return draft; }, S, buildSnap, restoreBuild, buildWs, buildItems };`);
const T = make();
const parts = [];
for (let i = 0; i < 40; i++) parts.push({ id: `p${i}`, kind: i % 3 ? 'pipe' : 'vessel', workspace: 'Build Tab', x: 10 * i, y: 5 * i, buildTo: 'Brew House' });
const els = [{ name: 'wgt_MV_1', workspace: 'Build Tab', x: 1, y: 2 }, { name: 'Pump_1', workspace: 'Build Tab', x: 3, y: 4 }, { name: 'HLT_Temp', workspace: 'Brew House', x: 5, y: 6 }];
T.draft = { workspaces: [{ name: 'Brew House' }, { name: 'Fermentor' }, { name: 'Build Tab', build: true }], elements: els, graphics: parts };
const snap = JSON.parse(JSON.stringify(T.buildSnap()));
assert.equal(snap.elements.length + snap.graphics.length, 42, 'the kept Build holds every part on the Build Tab');
const digest = d => [...d.elements, ...d.graphics].filter(x => x.workspace === 'Build Tab').map(x => `${x.name || x.id}|${x.x}|${x.y}|${x.buildTo || ''}`).sort().join(';');
const before = digest(T.draft);
// Skynet closed and opened again: the saved Tabs, no Build Tab, then Edit layout brings the kept Build back
T.S.config.buildDraft = snap;
T.draft = { workspaces: [{ name: 'Brew House' }, { name: 'Fermentor' }], elements: [els[2]].map(x => ({ ...x })), graphics: [] };
assert.ok(T.restoreBuild(), 'the kept Build comes back');
assert.equal(digest(T.draft), before, 'the whole Build comes back, each part where it was');
assert.ok(!T.restoreBuild(), 'it comes back once, never twice');

// it opens ON the 🔨 Build Tab, not on the first Tab (the Build looked lost on an empty Main Tab)
assert.ok(app.includes('if (draft && restoreBuild()) { const sv = buildJustSaved, b = buildWs(); if (b) wsName = b.name;'), 'a Build that comes back opens on its Build Tab');
// Save and Build all saves the Tabs it made (Brew House, Fermentor, Hold ...) and keeps the Build open: only the Build Tab was kept before
const bb = fnText('buildBrewery');
assert.ok(/await firmwareAfterBuild\(\)[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*if \(editing && draft\) await saveLayout\(\);\n(?:\s*if \(editing && draft\) for \(const e of draft\.elements\) brewBuilt\.add\(e\);[^\n]*\n)?(?:\s*\/\/[^\n]*\n)*\s*\{ const b = editing && buildWs\(\);[^\n]*\}\s*\}$/.test(bb), 'Save and Build all ends with Save layout, then the Build Tab shown (test/buildtabstay)');
console.log('buildrestart: ok');
