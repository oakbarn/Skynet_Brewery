// The Pump Standard (Fritz, 2026-11-05, Rule 5.27): every Skynet pump picture (the brew pump drawings, their Covers and the older
// Riptide-style pictures) is drawn in the same 300 x 300 box with the inlet IP at (285, 150) and the outlet IP at (243, 56), so one
// pump can replace another in the same place and stay joined to its pipes. The sump pump keeps its own box.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';

const dir = path.join(import.meta.dirname, '..', 'media', 'Images', 'Skynet', 'Pumps');
const pumps = fs.readdirSync(dir).filter(f => /^Pump_.*\.svg$/.test(f) && !/Sump/.test(f)).map(f => path.join(dir, f));
const covers = fs.readdirSync(path.join(dir, 'Covers')).filter(f => f.endsWith('.svg')).map(f => path.join(dir, 'Covers', f));
assert.ok(pumps.length >= 18 && covers.length >= 24, 'found the pump pictures and covers');      // the Riptide-style Rip pictures left 2026-11-17 (copyright)
for (const f of [...pumps, ...covers]) {
  const t = fs.readFileSync(f, 'utf8'), root = t.match(/<svg[^>]*>/)[0];
  assert.ok(root.includes('viewBox="0 0 300 300"') && root.includes('data-pump-standard="1"'), `${path.basename(f)} is in the 300 x 300 Pump Standard box`);
  assert.ok(!root.includes('data-brewpanel-traced'), `${path.basename(f)} is hand made, so it is never traced over again`);
}
for (const f of fs.readdirSync(dir).filter(f => /Sump/.test(f))) assert.ok(!fs.readFileSync(path.join(dir, f), 'utf8').includes('data-pump-standard'), 'the sump pump keeps its own box');
const app = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'app.js'), 'utf8');
assert.ok(app.includes('const PUMP_STD = { w: 300, h: 300, ends: [[285 / 300, 150 / 300], [243 / 300, 56 / 300]], std: true };'), 'the panel knows where every Skynet pump drawing has its ports');
// Every pump has 8 IPs (OakBarn Brewery, 2026-11-11, Rule 5.27): the corners and the middle of each side of its box
assert.ok(app.includes("const PUMP_SPOTS = { TL: [0, 0], TM: [0.5, 0], TR: [1, 0], RM: [1, 0.5], BR: [1, 1], BM: [0.5, 1], BL: [0, 1], LM: [0, 0.5] };"), 'the 8 IP spots');
assert.ok(app.includes("isStdPump(e) ? [flipSpot('RM', e.flipH, e.flipV), flipSpot('TR', e.flipH, e.flipV)]"), 'a Skynet pump starts with its Inlet on the Right Middle and its Outlet on the Top Right');
// Hose or Pipe sets the Inlet and Outlet IPs (OakBarn Brewery, 2026-11-16: "Pipe and hose changes are always auto"; "nearest where
// the user places it"): no Inlet IP / Outlet IP boxes anywhere; an end put on or near a pump joins its nearest spot
assert.ok(!app.includes("'Inlet IP', 'sel'") && !app.includes("'Outlet IP', 'sel'") && app.includes("['pumpLink', 'Hose or Pipe', 'sel'"), 'no Inlet IP / Outlet IP boxes; Hose or Pipe stays');
assert.ok(app.includes('function pumpSpotHit(ws, p, r, inside = false)') && app.includes('function takePumpSpots(lay = draft)'), 'a pipe or hose end sets the spot');
assert.ok(app.includes('const sp = pumpSpotHit(wsName, p, r, true);') && app.includes('|| pumpSpotHit(pipe.workspace, pts[i], REJOIN_PX);') && app.includes('if (!best) best = pumpSpotHit(ws, c, r, true);'), 'drawing, dropping a pipe and a Quick Disconnect hose all find the nearest spot');
assert.ok(app.includes("const free = ['in', 'out'].filter(end => !pipesOn(`dev:${e.name}:${end}`, ws).length); if (!free.length) continue;") && app.includes('.filter(c => !cur.includes(c))'), 'only a free end moves, never onto the other end');
assert.ok(/pump: \{ type: 'digitalOut', subtype: 'pump',[^}]*w: 150, h: 150/.test(app), 'a new Pump starts 150 x 150');
console.log('pump standard ok');

// The Three Vessel sample (Fritz, 2026-11-08: a Blichmann Riptide put in place of its pump joined its center inlet to the outlet
// pipe): its pump's pipes end on its IP spots (Rule 5.27, 8 IPs since 2026-11-11), so any pump can be swapped in and stay joined. Its
// pump was shown Left (Flip Horizontal) until 2026-12-27; since the Skynet Manifold for 3 vessels and 1 pump (built by the Setup
// Interview) it is shown Right, so it starts with its Inlet on the Right Middle and its Outlet on the Top Right, at pipe size 10.
{
  const cfg = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', 'samples', 'configs', 'three-vessel-one-pump', 'config.json'), 'utf8'));
  const e = cfg.elements.find(x => x.name === 'BM_22_DO@Pump_Pump_BH');
  assert.ok(e.w === 150 && e.h === 150 && !e.flipH, 'the sample pump is 150 x 150, shown Right');
  assert.ok(!e.pumpIn && !e.pumpOut, 'the sample pump keeps its start spots');
  const ips = { in: [e.x + 150, e.y + 75], out: [e.x + 150, e.y] };
  for (const k of ['in', 'out']) {
    const id = `dev:BM_22_DO@Pump_Pump_BH:${k}`, p = cfg.graphics.find(g => g.kind === 'pipe' && (g.from === id || g.to === id));
    assert.ok(p, `a pipe is on the pump ${k}`);
    const end = p.from === id ? p.points[0] : p.points[p.points.length - 1];
    assert.ok(Math.hypot(end[0] - ips[k][0], end[1] - ips[k][1]) <= 1.5, `the ${k} pipe ends on the pump's ${k} IP (${end} vs ${ips[k]})`);
  }
  console.log('three vessel sample pump pipes ok');
}
await import('./freeips.test.js');      // a Pump with no pipes always has free IPs (Rule 5.37)
// Save and Build all sizes (OakBarn Brewery, 2026-12-13, his 5 vessel picture: "Elbows and Valves on vessel way too large and Pumps way to
// small"; "Tangential valves are correct"; "vessels should be higher ... and to the Right"; "why are all the IPs on the vessel not connected?")
{
  const fs = await import('node:fs'), app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const rules = fs.readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8');
  assert.match(app, /function potElbowValve\(g, k, mv\) \{[\s\S]{0,700}const D = vbDirOf\(g, k\), size = defPipeIn\(\),/, 'an Outlet Elbow and its valve are built on Default size pipes (the Tangential valve size)');
  assert.match(app, /size = \+pipeIn > 0 \? \+pipeIn : g\.pot \? defPipeIn\(\) : g\.std\?\.size \|\| 1\.5;/, 'a plain Outlet valve too');
  assert.match(app, /if \(!x\.kind && x\.subtype === 'pump'\) continue;      \/\/ a pump keeps its size/, 'Move to Tab never makes a pump smaller');
  assert.match(app, /if \(list\.every\(\(e, i\) => !i \|\| e\.x >= list\[i - 1\]\.x \+ \+list\[i - 1\]\.w\)\) continue;/, 'a row of pumps that would overlap is spread out');
  assert.match(app, /reseatJoins\(items\);\n  for \(const p of items\.filter\(x => x\.kind === 'pipe'\)\) syncPipeEnds\(p\);/, 'a fitted Build keeps its joins IP to IP');
  assert.match(app, /if \(k0 < 0\.999 && fitInto\(all, \{ width: VR - BUILD_AREAS\.vessel\.x \+ 2 \* FIT_MARGIN, height: 1e6 \}\)\)/, 'Save and Build all fits its vessels in the Vessel Reservation Area itself');
  assert.match(app, /if \(!holdJoins\) \{ holdJoins = true; try \{ return await buildBrewery\(a, how\); \} finally \{ holdJoins = false; \} \}/, 'no join is let go while it builds');
  assert.match(app, /reseatJoins\(mine\); for \(const p of mine\) if \(p\.kind === 'pipe'\) syncPipeEnds\(p\); holdJoins = false;/, 'every piece back on its IP at the end');
  assert.match(app, /if \(editing && draft && !drag && !holdJoins && !previewing\) dropLooseDirect\(draft\);/);
  assert.match(app, /if \(a && b && Math\.hypot\(a\[0\] \+ gx - b\[0\], a\[1\] \+ gy - b\[1\]\) <= 1\.5/, 'a wall join keeps its distance');
  assert.match(app, /wallJoin\.gap = \[/, 'the Steam Slayer on the wall');
  assert.match(app, /e\.integratedIn === g\.attachTo && e\.integratedAs === 'ip:' \+ g\.port\)\) \|\| L\(\)\.graphics\.some\(f => f\.capOn === g\.id\)\);/, 'an IP with its probe, heater or End Cap shows joined');
  assert.match(rules, /\*\*pumps are never made smaller\*\* \(they keep 150 x 150, Rule 5\.27/);
  console.log('save and build all sizes ok');
}
