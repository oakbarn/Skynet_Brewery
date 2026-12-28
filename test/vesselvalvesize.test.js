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
assert.ok(app.includes("const vkOf = o => +o?.vk > 0 && +o.vk < 1 ? (isSightGlass(o) || previewing || !L().workspaces.find(w => w.name === o.workspace)?.build ? +o.vk : isFrontValvePic(o) ? Math.max(+o.vk, FRONT_VALVE_BUILD_K) : 1) : 1;"), 'a normal Tab draws them at that scale');
// On a Build Tab a vessel's valves are the SAME SIZE as the valves on the manifold (OakBarn Brewery, 2026-12-28: "On the Build tab, same
// size as the valves on the manifold. On a normal tab, proportional"). A side-view valve is drawn in the middle half of its box (75 IP
// to IP in a 150 box); a front-view valve fills its box, so on a Build Tab it is drawn at half its box: the same 75.
{ const m = app.match(/const FRONT_VALVE_BUILD_K = ([\d.]+);/); assert.ok(m && +m[1] === 0.5, 'a front-view valve on a Build Tab: half its box');
  const re = new RegExp(app.match(/const isFrontValvePic = o => \/(.+)\/\.test/)[1]);
  for (const f of ['Images/Skynet/Valves/Manual_Ball_Valve_Front_Elbow_Closed.svg', 'Images/Skynet/Valves/Manual_Butterfly_Valve_Front_Open.svg', 'Images/Skynet/Valves/Valve_Motor_Ball_ClosedFront_Elbow.svg']) assert.ok(re.test(f), f + ' is a front view');
  for (const f of ['Images/Skynet/Valves/Valve_Manual_ClosedH.svg', 'Images/Skynet/Valves/Manual_Ball_Valve_Side_Closed.svg']) assert.ok(!re.test(f), f + ' is a side view');
  // the box sizes a Save and Build all gives: a vessel valve and a manifold valve both about 150 (5 x the pipe), so half of the front one
  // is the manifold valve's 75
  const vkOfSrc = app.match(/const vkOf = o => [^\n]+/)[0];
  const mk = pv => new Function('L', 'isSightGlass', 'isFrontValvePic', 'FRONT_VALVE_BUILD_K', 'previewing', 'return ' + vkOfSrc.replace('const vkOf = ', ''));
  const vkOfFn = (a, b, c, d) => mk()(a, b, c, d, false), vkPrev = (a, b, c, d) => mk()(a, b, c, d, true);
  const tabs = { workspaces: [{ name: 'Build Tab', build: true }, { name: 'Brew House' }] };
  const f = vkOfFn(() => tabs, () => false, o => re.test(String(o?.image ?? '')), 0.5);
  const front = { image: 'Images/Skynet/Valves/Manual_Ball_Valve_Front_Elbow_Closed.svg', vk: 0.323, w: 152 }, side = { image: 'Images/Skynet/Valves/Valve_Manual_ClosedH.svg', vk: 0.323, w: 152 };
  assert.equal(f({ ...front, workspace: 'Build Tab' }) * front.w, 76, 'Build Tab: the front valve 76, the manifold valve\'s 75 (its 150 box drawn half)');
  assert.equal(f({ ...side, workspace: 'Build Tab' }), 1, 'Build Tab: a side-view valve full size, like the manifold\'s');
  assert.equal(f({ ...front, workspace: 'Brew House' }), 0.323, 'normal Tab: in proportion to the vessel');
  assert.equal(f({ ...side, workspace: 'Brew House' }), 0.323);
  assert.equal(f({ image: front.image, workspace: 'Build Tab', w: 150 }), 1, 'a manifold valve (no vk) is not changed');
  // 👁 Preview shows the Build Tab as its real Tab: in proportion (OakBarn Brewery, 2026-12-28: "in the preview the valve size is wrong")
  const fp = vkPrev(() => tabs, () => false, o => re.test(String(o?.image ?? '')), 0.5);
  assert.equal(fp({ ...front, workspace: 'Build Tab' }), 0.323, 'Preview: in proportion'); assert.equal(fp({ ...side, workspace: 'Build Tab' }), 0.323); }
assert.match(app, /let S = \(5 \* majorityWidth\(on\) \|\| 5 \* defaultWidth\(g\.workspace, g\)\) \* vkOf\(g\);/, 'a Manual Valve is sized by it');
console.log('vessel valve size ok');
