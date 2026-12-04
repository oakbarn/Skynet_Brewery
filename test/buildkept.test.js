// An unfinished Build is never lost (OakBarn Brewery, 2026-12-04: "A temporary Build if not saved must not be trashed even with a computer
// shut down"; Rule 4.1): the Setup Interview's Save and Build all keeps it on the Brain at once, Edit layout keeps it a few seconds after
// each change, it is part of its Schema's file (so a restart or a Schema switch keeps it with its own Schema), and Skynet says so on start.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Schemas, SCHEMA_KEYS } from '../lib/schemas.js';
import { EquipmentProfiles } from '../lib/equipment.js';

assert.ok(SCHEMA_KEYS.includes('buildDraft'), 'the Build is part of its Schema');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'buildkept-'));
const cfgPath = path.join(dir, 'config', 'brewery.json');
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
fs.writeFileSync(cfgPath, JSON.stringify({ title: 'Big Mac', workspaces: [{ name: 'Main' }], elements: [], graphics: [], devices: [{ name: 'Sim', connection: 'simulator' }] }));
const mk = () => { const s = new Store(cfgPath, path.join(dir, 'data')); s.load(); return [s, new Schemas(s, { engine: { stopAll() { }, start() { } }, hw: { restart() { } }, profiles: new EquipmentProfiles(path.join(dir, 'config', 'equipment')) })]; };
let [store, schemas] = mk();
schemas.ensure();
const first = store.config.schema.id;
const build = { workspace: { name: 'Build Tab', build: true }, elements: [{ name: 'MB_16_DO@H_Element_Big~Mac~Element_BH', type: 'digitalOut', workspace: 'Build Tab' }], graphics: [] };
store.config.buildDraft = build; store.writeConfig();
assert.deepEqual(JSON.parse(fs.readFileSync(schemas.file(first))).buildDraft, build, 'kept in the Schema file');
// a new Schema starts with no Build; going back brings the first one's Build back
schemas.create('Other', { empty: true });
assert.equal(store.config.buildDraft, undefined, 'no Build leaks into another Schema');
schemas.load(first);
assert.deepEqual(store.config.buildDraft, build, 'the Build comes back with its Schema');
// Skynet and the Brain shut down: a new start reads it again
[store, schemas] = mk();
assert.deepEqual(store.config.buildDraft, build, 'the Build is there after a restart');

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const bb = app.slice(app.indexOf('async function buildBrewery('), app.indexOf('async function ivDeviceDialog('));
assert.match(bb, /await keepBuildNow\(\);\n[^\n]*\n\s*toast\(`Built on the 🔨 Build Tab/, 'Save and Build all keeps the Build on the Brain at once');
assert.match(app, /setInterval\(\(\) => \{ if \(editing && draft && !document\.querySelector\('dialog\[open\]'\)\) keepBuildNow\(\)/, 'Edit layout keeps it after each change');
assert.match(app, /if \(S\.config\.buildDraft\?\.workspace && !editing && !touchRun\(\)\) buildKeptNote\(\);/, 'Skynet says so on start, one click to open it');
console.log('buildkept tests passed');
