// A valve on a vessel is drawn in proportion to its vessel on a normal Tab (Rule 5.29; OakBarn Brewery, 2026-12-27: "The Valves on the
// vessels on a normal tab should be proportional to the vessel"): a Manual Valve joined right onto a vessel's opening carries the
// vessel's scale (vk, about 30%) and is no wider than a quarter of the vessel. Only a Build Tab shows them full size.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['config/brewery.json'];
for (const d of ['samples/configs', 'sample_schemas']) for (const s of fs.readdirSync(path.join(ROOT, d))) {
  const f = path.join(d, s, 'config.json'); if (fs.existsSync(path.join(ROOT, f))) files.push(f);
}
let seen = 0;
for (const f of files) {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), G = c.graphics || [];
  const build = new Set((c.workspaces || []).filter(w => w.build).map(w => w.name));
  const byId = new Map(G.filter(g => g.id).map(g => [g.id, g]));
  const vesselOf = id => { const ip = byId.get(id); const v = ip && byId.get(ip.attachTo); return v?.kind === 'vessel' && v.vesselType !== 'bfit' ? v : null; };
  for (const p of G.filter(p => p.kind === 'pipe' && p.direct && !build.has(p.workspace))) for (const [a, b] of [[p.from, p.to], [p.to, p.from]]) {
    const v = vesselOf(a), m = /^eq:(.+):(in|out)$/.exec(b || ''), mv = m && byId.get(m[1]);
    if (!v || !mv || mv.fitting !== 'manualValve') continue;
    seen++;
    assert.ok(+mv.vk > 0 && +mv.vk < 1, `${f}: ${mv.name} on ${v.name} carries the vessel's scale (vk)`);
    assert.ok(+mv.w <= 0.25 * +v.w, `${f}: ${mv.name} (${mv.w} wide) is in proportion to ${v.name} (${v.w} wide)`);
  }
}
assert.ok(seen >= 5, 'the 3 Vessel sample\'s vessel valves are checked');
// a new build: Save and Build all draws everything bundled on a vessel at the vessel's scale, and only a Build Tab shows it full size
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
assert.ok(app.includes('if (o !== g && !isEl(o) && !o.hose) o.vk = +K.toFixed(3);'), 'Save and Build all marks the vessel\'s parts with its scale');
assert.ok(app.includes("const vkOf = o => +o?.vk > 0 && +o.vk < 1 && (isSightGlass(o) || !L().workspaces.find(w => w.name === o.workspace)?.build) ? +o.vk : 1;"), 'a normal Tab draws them at that scale');
assert.match(app, /let S = \(5 \* majorityWidth\(on\) \|\| 5 \* defaultWidth\(g\.workspace, g\)\) \* vkOf\(g\);/, 'a Manual Valve is sized by it');
console.log('vessel valve size ok');
