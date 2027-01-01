// No sample has two Devices on one Port by mistake (OakBarn Brewery, 2027-01-01: the 3 Vessel 2 Pump sample had its Sparge float on
// D40, the 1-Wire data pin of its three probes; the float moved to D41). Every sample Schema's wired Devices pass the Wiring Table's own
// Port check (Rule 6.1 one Port one Device, the 1-Wire data pin, the SPI bus ...), and the Interfaces and Ports list (Rule 6.65)
// shows no Port twice on one Interface, apart from an Integrated Instance, which shares its Device's Port by design.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wiringRows, rowProblem, wiringKind } from '../public/wiring.js';
import { portKeys } from '../public/naming.js';
import { portReportRows } from '../public/portreport.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  ...fs.readdirSync(path.join(root, 'sample_schemas'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => path.join(root, 'sample_schemas', d.name, 'config.json')),
  ...fs.readdirSync(path.join(root, 'samples/configs'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => path.join(root, 'samples/configs', d.name, 'config.json')),
].filter(f => fs.existsSync(f));
assert.ok(files.length >= 7, 'every sample Schema is checked');
let checked = 0;
for (const f of files) {
  const cfg = JSON.parse(fs.readFileSync(f, 'utf8')), where = path.relative(root, f);
  // a Device on an Interface Port: no Port problem (a hand-run item with no Interface has no Port to check)
  for (const e of wiringRows(cfg)) {
    if (!e.device || !portKeys(e).length || wiringKind(e) === 'fixed') continue;
    const p = rowProblem(e, cfg.elements, cfg.devices);
    assert.ok(!p?.error, `${where}: ${e.name}: ${p?.error}`);
    checked++;
  }
  // the list: each Port of an Interface once (a 1-Wire circuit's probes are on its pin by design, and say so)
  const seen = new Map();
  for (const r of portReportRows(cfg)) {
    if (!r.port || / \(1-Wire /.test(r.port)) continue;
    const el = cfg.elements.find(e => e.name === r.name);
    if (el?.instanceOf) continue;
    const k = `${r.iface}|${r.port}`;
    assert.ok(!seen.has(k), `${where}: Port ${r.port} on ${r.iface || '(no Interface)'} is used by ${seen.get(k)} and ${r.name}`);
    seen.set(k, r.name);
  }
}
assert.ok(checked > 40, 'Devices were checked');
console.log(`sampleports ok (${files.length} samples, ${checked} Devices)`);
