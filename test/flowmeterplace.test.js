// Save and Build all puts the Flow Meter fittings in their pipes (OakBarn Brewery, 2026-12-28: "the flow meters should be placed for the Fly
// Sparge or in the best spots to get the most reading"): the Sparge meter in the drop that feeds the Mash Tun's Sparge Arm, the Lauter (Wort)
// meter in the drop from the Mash Tun's Outlet; a Float Switch on the Build Tab's picture row; Immersion chiller Left and Right.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
assert.ok(app.includes("meterFitsIntoPipes(draft.graphics.filter(x => !was0.has(x.id) && isMeterFit(x)));"), 'Save and Build all places its new flow meter fittings');
const fn = app.slice(app.indexOf('function meterFitsIntoPipes('), app.indexOf('// the other half of a Flow Meter fitting and its Device:'));
assert.ok(/\/sparge\/i\.test\(word\) \? 'sparge' : \/lauter\|wort\/i\.test\(word\) \? 'outlet'/.test(fn), 'Sparge to the Sparge Arm, Lauter or Wort to the Outlet');
assert.ok(fn.includes('isMash(x.hit.v) && x.hit.port === want && !x.p.direct'), 'only a drop that reaches the Mash Tun opening');
assert.ok(fn.includes('const r = tcFitOnPipe(u);') && fn.includes('if (!r?.ok)'), 'it cuts the drop and joins both pieces, else stays where it was');
assert.ok(!app.includes('__mfdbg'), 'no debugging left');
// the Float Switch icon and the Immersion chiller Left and Right
assert.ok(app.includes("['Float Switch', BPIC + 'Other_Equipment/Skynet_TC15_Float_Switch_Side.svg', 0, () => addThing(VB_FLOAT[0], VB_FLOAT[1], { ...VB_FLOAT[2] })]"));
assert.ok(app.includes("['Immersion chiller, In and Out on the Left', 'Immersion_Chiller_Same_Side'], ['Immersion chiller, In and Out on the Right', 'Immersion_Chiller_Right']"));
const r = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'vessel', 'Immersion_Chiller_Right.json'), 'utf8'));
assert.deepEqual([r.ports.in.position, r.ports.out.position], ['Top Right', 'Bottom Right']);
console.log('flowmeterplace: ok');
