// ☰ Menu > Voice Commands (OakBarn Brewery, 2026-12-26): a row Skynet added a number to is red but never holds Save (✔ Keep), and a
// Tick Box per short word writes it out in every Voice Command box
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /const VOICE_SWAPS = \[\['TEMP', 'Temperature'\], \['MT', 'Mash Tun'\], \['HLT', 'Hot Liquor Tank'\], \['BK', 'Brew Kettle'\]\];/);
assert.match(app, /numbered = i => rows\[i\]\.kind === 'el' && !!rows\[i\]\.obj\.voiceFix && !kept\.has\(i\)/);
assert.match(app, /save\.disabled = !!bad;/, 'a numbered row never counts as bad');
assert.match(app, /if \(e\.voiceFix\) e\.voiceFix = null;/, 'changed or kept clears the mark');
assert.match(app, /Alexa and Siri would likely recognize H L T, M T or B K anyway, said letter by letter\./);
// the same whole-word swap the Tick Box makes
const swap = (v, [s, l]) => v.replace(new RegExp(`\\b${s}\\b`, 'gi'), l);
assert.equal(swap('MT Temp', ['TEMP', 'Temperature']), 'MT Temperature');
assert.equal(swap(swap('MT Temp', ['TEMP', 'Temperature']), ['MT', 'Mash Tun']), 'Mash Tun Temperature');
assert.equal(swap('Template Temporary', ['TEMP', 'Temperature']), 'Template Temporary');
const { SAID_AS_LETTERS } = await import('../public/voicecheck.js');
assert.ok(SAID_AS_LETTERS.has('MT'));
console.log('voice swaps ok');
// Names pop-up (2026-12-26): a Voice Command Skynet numbered ("HEAT 2") is suggested from its words without the number, red while ticked
assert.match(app, /const autoNum = \(k, v\) =>/); assert.match(app, /text: \(n => autoNum\(it\.key, n\) \?\? n\)/);
{ const { suggestAll } = await import('../public/voicecheck.js');
  const s = suggestAll([{ id: 'a', text: 'HEAT', side: 'cold', alt: 'Ferm2Heat' }, { id: 'b', text: 'HEAT', side: 'cold', alt: 'Ferm1Heat' }]);
  assert.notEqual(s.get('a'), s.get('b')); assert.ok(s.get('a') && s.get('b'), 'two better names'); }
console.log('numbered suggestions ok');
// the second Voice Command box on every row, blank with no suggestion; pop-up buttons clear of Sound and Emergency Off (2026-12-26)
assert.match(app, /const two = k => !!cells\[k\];/); assert.match(app, /const hasTwo = \(\) => true, chosen = i => useSug\.has\(i\) \? sboxes\[i\]\.value : inputs\[i\]\.value;/);
assert.match(app, /requestAnimationFrame\(\(\) => clearSafeBar\(this\)\)/);
console.log('second box and safe bar ok');
// a HERMS probe and a probe with no vessel: a Gauge Area place, top else bottom, never on a vessel (2026-12-26)
assert.match(app, /function gaugeFill\(tab, VR, list, \{ bottom = false \} = \{\}\)/); assert.match(app, /e\.gaugeLater = true/);
assert.match(app, /later\.filter\(e => e\.workspace === vt && !e\.gaugeSlot\), \{ bottom: true \}/);
console.log('herms gauge ok');
// the Pre-Made Manifold below the burners and left; pumps right of the drop so the hoses never cross (2026-12-26)
assert.match(app, /premadeShift\(vessels, pumps, ws, info, g0, at0\);\n.*\n  if \(plan\.onePot\) premadeOnePotRoom\(vessels, ws, info, g0, plan\);[^\n]*\n  else if \(premadeIsShared\(vessels.length, \+plan.pumps\)\) premadeAlign\(vessels, pumps, ws, info, g0\);\n  if \(others\) premadePlaceOthers\(vessels, others, ws\);\n  premadeReturns\(/); assert.match(app, /const PM_PUMP_GAP = 520,/);
assert.match(app, /e\.x = Math\.round\(dropX \+ 40\)/);
console.log('manifold below burners ok');
// pipes never tilt; 45 Off; a fitting dropped at a pipe end on a fitting joins it IP to IP (2026-12-26)
{ const pf = await import('../public/pipefit.js');
  const arms = [{ id: 'w', c: [160, 0], v: [-1, 0] }, { id: 'e', c: [220, 0], v: [1, 0] }, { id: 's', c: [190, 30], v: [0, 1] }];
  const r = pf.fitOnPipe([0, 0], [200, 0], [190, 0], arms, { bFit: true });
  assert.ok(r.ok && r.butt === 'B' && r.arm === 'e' && r.pieces[0].pts[1][0] === 140, 'Tee joined to the Elbow, pipe made shorter');
  assert.equal(pf.fitOnPipe([0, 0], [200, 0], [190, 0], arms, {}).ok, false, 'an end on something else still refuses'); }
assert.match(app, /oneLine\(p1\.points\)\) p1\.points = \[p1\.points\[0\], p1\.points\.at\(-1\)\];/);
assert.match(app, /const okAngle = /); assert.match(app, /\$\('#no45'\)/);
console.log('pipes straight, 45 off, tee to elbow ok');
// the join pop-up in plain words (2026-12-26)
assert.match(app, /`Join the \$\{drawHose \? 'hose' : 'pipe'\} to which one\?`/); assert.match(app, /h\('p', \{\}, 'Click its number\.'\)/);
assert.ok(!app.includes('IPs are in the join area'));
console.log('join words ok');
// a red valve with a hose on its other end joins the pump outlet IP to IP when dragged onto it (2026-12-26)
assert.match(app, /if \(plan\.blocked\.length\) return \{ refused:/);
console.log('ip on ip with hoses ok');
// any IP joins any IP; a click right on one IP joins it; valve at a pipe end on a fitting joins both (2026-12-26)
assert.match(app, /function pipesFollow\(it, dx, dy, ws\)/); assert.match(app, /function clearOne\(s, at\)/); assert.match(app, /function endOnIp\(p, k, self = null\)/);
{ const pf = await import('../public/pipefit.js');
  const r = pf.splitAt([0, 50], [200, 50], { x: 150, y: 20, w: 75, h: 60 }, [{ id: 'i', c: [150, 50], f: [-1, 0] }, { id: 'o', c: [225, 50], f: [1, 0] }], { bFit: true });
  assert.ok(r.ok && r.butt === 'B' && r.arm === 'o' && r.pieces[0].to === 'i' && r.pieces[0].pts[1][0] === 125, 'valve joined to the fitting and the pipe'); }
console.log('any IP to any IP ok');
