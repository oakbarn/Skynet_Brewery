// Ready-made sample setups (samples/configs/<id>/, and sample_schemas/<id>/ from the Skynet Setups, Rules 9.13 and 9.22). Each has sample.json (name, description) and either
//  - config.json (tabs, elements, graphics, devices ...) and a processes/ folder, or
//  - "brucontrol": a BruControl .brucfg file that is imported with every board on the simulator.
// Loading one replaces the tabs, elements, pipes and devices. The old config is copied to config/backups/ first.
// Every Interface of a sample comes in with Connection Simulator, so a sample never switches anything real (Fritz, 2026-10-28).
import fs from 'node:fs';
import path from 'node:path';
import { fileStamp } from './filedate.js';
import { convertBruControl, applyBruControl } from './brucontrol.js';

const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// dirs: one folder, or several (Rule 9.13): samples/configs (the 3 Vessel sample, in the panel itself) first, then sample_schemas/
// (added by the Skynet Setups, Rule 9.22). A sample id found in an earlier folder wins, so a later folder can never replace it.
export function listSamples(dirs) {
  const seen = new Set(), out = [];
  for (const dir of [dirs].flat()) {
    if (!dir || !fs.existsSync(dir)) continue;
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!d.isDirectory() || seen.has(d.name) || !fs.existsSync(path.join(dir, d.name, 'sample.json'))) continue;
      try { out.push({ id: d.name, ...readJson(path.join(dir, d.name, 'sample.json')) }); seen.add(d.name); } catch { /* a broken sample.json is skipped */ }
    }
  }
  return out.sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
}

// the folder a sample is in (the first of dirs that has it)
function sampleFolder(dirs, id) {
  for (const dir of [dirs].flat()) if (dir && fs.existsSync(path.join(dir, id, 'sample.json'))) return path.join(dir, id);
  return null;
}

export function loadSample(dirs, id, { store, engine, hw }) {
  const meta = listSamples(dirs).find(s => s.id === id);
  if (!meta) throw new Error(`No sample "${id}"`);
  const folder = sampleFolder(dirs, id);
  const backup = backupConfig(store);
  engine.stopAll();
  store.rt.clear();                      // a fresh start: no values carried over from the old setup
  let result;
  if (meta.brucontrol) {
    const conv = convertBruControl(fs.readFileSync(path.join(folder, meta.brucontrol), 'utf8'), { mediaFolder: meta.mediaFolder ?? 'Images', simulate: true });
    // extras the BruControl file does not have, like a Start Brew Day button (BruControl starts Processes from its own list)
    for (const el of meta.addElements ?? []) if (!conv.elements.some(e => e.name === el.name)) conv.elements.push({ ...el });
    result = { ...applyBruControl(conv, { store, engine, mode: 'replace', overwriteScripts: true }), warnings: conv.warnings };
  } else {
    const cfg = readJson(path.join(folder, 'config.json'));
    const sdir = path.join(folder, 'processes');
    const files = (fs.existsSync(sdir) ? fs.readdirSync(sdir).filter(f => f.endsWith('.txt')) : [])
      .map(f => ({ name: f.slice(0, -4), text: fs.readFileSync(path.join(sdir, f), 'utf8') }));
    engine.stopAll();
    store.saveLayout({ workspaces: cfg.workspaces, elements: cfg.elements, graphics: cfg.graphics ?? [], probes: cfg.probes ?? [] });
    const c = store.config;
    c.devices = simulated(cfg.devices ?? []);
    c.autostart = cfg.autostart ?? [];
    if (cfg.beerxml) c.beerxml = cfg.beerxml; else delete c.beerxml;
    if (cfg.transfers) c.transfers = structuredClone(cfg.transfers); else delete c.transfers;
    if (cfg.transferFirst) c.transferFirst = structuredClone(cfg.transferFirst); else delete c.transferFirst;
    if (cfg.transferLowFactor) c.transferLowFactor = cfg.transferLowFactor; else delete c.transferLowFactor;      // the sample's Transfer Profile (Rule 16.15)      // the Recipe goes to the skn_rcp_ values, not to Globals
    const scripts = { written: [], backedUp: [] };
    for (const { name, text } of files) {
      if (engine.exists(name) && engine.read(name) !== text) { engine.backup(name); scripts.backedUp.push(name); }
      engine.write(name, text); scripts.written.push(name);
    }
    const problems = scripts.written.map(n => ({ script: n, errors: engine.check(engine.read(n)).errors })).filter(p => p.errors.length);
    result = { scripts, problems, warnings: [] };
  }
  const c = store.config;
  c.title = meta.title ?? meta.name;
  // the sample's own Schema version (sample.json "version"), set by OakBarn Brewery; changed again for the first Public Production
  if (meta.version && c.schema) c.schema.version = meta.version;
  c.sample = id;
  c.chooseSample = false;
  store.writeConfig();
  store.emit('config');
  hw.restart();
  for (const n of c.autostart ?? []) { try { engine.start(n, 'autostart'); } catch { /* reported by the Scripts page */ } }
  return { ok: true, sample: meta.name, backup, ...result };
}

// a board a sample names (serial, network) is kept as its real connection, to switch to later, and runs on the simulator
export function simulated(devices) {
  return devices.map(d => { const c = { ...d }; return c.connection && c.connection !== 'simulator' ? { ...c, realConnection: c.realConnection ?? c.connection, connection: 'simulator' } : c; });
}

function backupConfig(store) {
  const dir = path.join(path.dirname(store.configPath), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = fileStamp();
  const file = path.join(dir, `brewery-${stamp}.json`);
  fs.writeFileSync(file, JSON.stringify(store.config, null, 2));
  return path.relative(path.dirname(path.dirname(store.configPath)), file);
}

// Save as User sample (OakBarn Brewery, 2026-12-12: "Maybe an option to save as a different User sample?"; Rule 9.27, Help 83): the
// loaded Schema and the Processes, as they are now, become a sample of the brewer's own in config/user_samples/user-<name>/ (kept by updates, moved by Move Brain), listed under
// Add a Sample Schema beside the Skynet ones. It is add-only like every sample (Rule 9.13): a new folder each time, a name already in
// the list gets #2, #3 ..., and nothing in samples/configs or another sample is ever written. Loading it later makes a new Schema of its
// own, as for any sample (Rule 10.6). keys: the Schema keys (lib/schemas.js SCHEMA_KEYS); left out: the sample mark, an unfinished
// Build, the Look undo list and the brew Efficiency log, which belong to the Schema, not to a starting point.
const NOT_IN_SAMPLE = new Set(['sample', 'buildDraft', 'lookUndo', 'effLog']);
export function saveUserSample(dirs, dir, { name, description = '', config, keys, processes = [] }) {
  const all = [dirs].flat();          // dir: config/user_samples, where it is written
  const base = String(name ?? '').trim().slice(0, 80);
  if (!base) throw new Error('Give the User sample a name');
  const taken = new Set(listSamples(all).map(s => String(s.name).toLowerCase()));
  let n = base; for (let i = 2; taken.has(n.toLowerCase()); i++) n = `${base} #${i}`;      // the Name #2 rule (Rule 9.13)
  const stem = 'user-' + (String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'sample');
  let id = stem; for (let i = 2; all.some(d => fs.existsSync(path.join(d, id))); i++) id = `${stem}-${i}`;
  const folder = path.join(dir, id), cfg = {};
  for (const k of keys) if (!NOT_IN_SAMPLE.has(k) && config[k] !== undefined) cfg[k] = structuredClone(config[k]);
  fs.mkdirSync(path.join(folder, 'processes'), { recursive: true });
  fs.writeFileSync(path.join(folder, 'sample.json'), JSON.stringify({ name: n, description: String(description ?? '').trim().slice(0, 300), title: config.title || n, user: true, order: 50, saved: new Date().toISOString() }, null, 2));
  fs.writeFileSync(path.join(folder, 'config.json'), JSON.stringify(cfg, null, 2));
  for (const p of processes) if (p.name && !/[\\/]/.test(p.name) && !p.name.startsWith('.')) fs.writeFileSync(path.join(folder, 'processes', p.name + '.txt'), p.text ?? '');
  return { id, name: n, folder: path.join(path.basename(path.dirname(dir)), path.basename(dir), id), processes: processes.length };
}
