// Clear the import items held for later (Rule 15.5 point 8, lib/heldclear.js; OakBarn Brewery, 2026-12-31: "A METHOD TO CLEAR ALL THE
// HELD ONES IF THEY ARE NEVER GOING BACK TO BruControl"): the bru part goes from every Importer's file, nothing else is touched.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { heldCounts, clearHeldFile, findHeld, heldTotals, clearHeld } from '../lib/heldclear.js';
import { ownImportSummary } from '../lib/ownimport.js';
import { bruHeld, fromBruControl, BRU_IMPORTED } from '../public/bruimported.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = () => ({
  kind: 'Skynet Schema file', source: 'oak.brucfg', importCopy: 'oak_2026-12-14T180014.brucfg',
  schema: { name: 'oak', workspaces: [{ name: 'Brew Day', id: 'BD' }, { name: 'Fermentors', id: 'FE' }],
    interfaces: [{ name: 'Mega' }], elements: [{ name: 'DO@Pump', device: 'Mega', channel: 22 },
      { name: 'wgt_PSW_insp', type: 'processWidget', bru: { variable: 'BrewStatus' } }, { name: 'gr', type: 'graph' }] },
  bru: { version: 1, translated: false,
    elements: [{ id: 'g1', name: 'Strike Temp', as: 'global' }, { id: 'g2', name: 'Spare', as: 'global' },
      { id: 'e9', name: 'Emergency', display: 'Emergency Off', as: 'later', iface: 'Mega', port: 43 }, { id: 'e1', name: 'Pump', as: 'device' }],
    scripts: [{ id: 's1', name: 'Main', autoStart: true, lines: 3 }, { id: 's2', name: 'Sub', lines: 2 }] },
});

// counts for the warning
const c = heldCounts(file());
assert.deepEqual(c, { tabs: 2, scripts: 2, autoStart: 1, globals: 2, inspectors: 1, later: ['Emergency Off'], elements: 4 });
assert.equal(heldCounts({ schema: {} }), null, 'a file with no bru holds nothing');
assert.equal(heldCounts(null), null);

// clearing one file: bru goes, everything else stays, marked with when
const out = clearHeldFile(file(), '2026-12-31T17:00:00.000Z');
assert.equal(out.bru, undefined);
assert.equal(out.bruCleared, '2026-12-31T17:00:00.000Z');
assert.deepEqual(out.schema, file().schema, 'Interfaces, Ports, Graphs and the rest of the file stay');
assert.equal(out.importCopy, file().importCopy);
assert.throws(() => ownImportSummary(out), /was cleared on 2026-12-31/, 'Import my Workspaces and Scripts says it was cleared');

// the Import folder: both copies the Importer writes are cleared; other files are not touched
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'held-'));
const w = (n, o) => { fs.mkdirSync(path.dirname(path.join(dir, n)), { recursive: true }); fs.writeFileSync(path.join(dir, n), typeof o === 'string' ? o : JSON.stringify(o)); };
w('import.json', file()); w('oak_2026-12-31T100000.json', file());
w('progress.json', { answers: 1 }); w('import_media.json', { files: [] }); w('BruControl/oak_2026-12-14T180014.brucfg', '<Configuration/>');
w('other.json', { schema: { name: 'mine' } });
const away = fs.mkdtempSync(path.join(os.tmpdir(), 'held-away-')), awayFile = path.join(away, 'picked.json');
fs.writeFileSync(awayFile, JSON.stringify(file()));
const before = n => fs.readFileSync(path.join(dir, n), 'utf8');
const keep = ['progress.json', 'import_media.json', 'BruControl/oak_2026-12-14T180014.brucfg', 'other.json'].map(n => [n, before(n)]);
const found = findHeld(dir, [awayFile, path.join(dir, 'import.json')]);
assert.deepEqual(found.map(x => x.name).sort(), ['import.json', 'oak_2026-12-31T100000.json', 'picked.json'], 'each Importer\'s file once, the opened one too');
const t = heldTotals(found);
assert.equal(t.scripts, 2, 'the same export written twice is not counted twice');
assert.deepEqual(t.later, ['Emergency Off']);
const r = clearHeld(found);
assert.equal(r.cleared.length, 3); assert.deepEqual(r.failed, []);
for (const n of ['import.json', 'oak_2026-12-31T100000.json']) { const f = JSON.parse(before(n)); assert.equal(f.bru, undefined); assert.ok(f.bruCleared); assert.equal(f.schema.interfaces[0].name, 'Mega'); }
assert.equal(JSON.parse(fs.readFileSync(awayFile, 'utf8')).bru, undefined);
for (const [n, was] of keep) assert.equal(before(n), was, `${n} is not touched`);
assert.deepEqual(findHeld(dir, [awayFile]), [], 'nothing held after');
fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(away, { recursive: true, force: true });

// the Menu: shown to BruControl importers until cleared; still an importer after (firmware words, Put the old firmware back)
assert.equal(bruHeld({}), false);
assert.equal(bruHeld({ brewDefaults: { bruImported: true } }), true);
const cleared = { brewDefaults: { bruImported: true, bruHeldCleared: '2026-12-31T17:00:00.000Z' } };
assert.equal(bruHeld(cleared), false);
assert.equal(fromBruControl(cleared), true, 'still a BruControl importer after clearing');
assert.equal(BRU_IMPORTED.bruHeldCleared, false, 'reading an Importer\'s file again offers the items again');

// the code: the Menu items, the red warning with Go back first, the server keeps the mark through later saves
const app = fs.readFileSync(path.join(root, 'public/app.js'), 'utf8'), srv = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
assert.ok(app.includes("bruHeld(S.config)) list.append(item('📥 Import my Workspaces and Scripts'"));
assert.ok(app.includes("bruHeld(S.config)) list.append(item('🗑 Clear the import items held for later'"));
assert.match(app, /function heldWarnAsk[\s\S]{0,2400}can\\'t be undone[\s\S]{0,600}d\.classList\.add\('vdRed'\)[\s\S]{0,120}back\.focus\(\)/);
assert.ok(srv.includes("if (p === '/ui/import/held' && (m === 'GET' || m === 'POST'))"));
assert.ok(srv.includes("if (store.config.brewDefaults?.bruHeldCleared && !('bruHeldCleared' in bd)) bd.bruHeldCleared = store.config.brewDefaults.bruHeldCleared;"));
// the Help page never names the old program (Rule 11.3); the Hover Help neither
const help = fs.readFileSync(path.join(root, 'help/258-import-my-tabs-and-processes.md'), 'utf8');
assert.ok(help.includes('## Clear what the import holds for later')); assert.ok(!/brucontrol/i.test(help));
assert.ok(!/brucontrol/i.test(/const HELD_TIP = '([^']*)'/.exec(app)[1]));
console.log('heldclear ok');
