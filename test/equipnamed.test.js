// Chillers, filters, strainers and the Wort Grant on Add equipment ➕ and Select Widget Type > Equipment (Rule 5.50; OakBarn Brewery,
// 2026-12-13: "No way to add a chiller on the build tab", "so also a Trub Filter, wort Grant", "a stand alone Copper Coil and
// Counterflow. Y stainer, Hop Rocket, Bazooka Screen", "Water filter", "With IPs if they need them")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanVessel, VESSEL_KINDS } from '../public/templates.js';
import { EQUIP_KINDS } from '../lib/equipment.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
const tpl = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'vessel', n + '.json'), 'utf8'));
const ids = fs.readFileSync(path.join(ROOT, 'lib', 'skynetpicids.json'), 'utf8');

// every named row is a shipped Equipment Template with its picture
const named = [...app.match(/const EQUIP_NAMED = \[([\s\S]*?)\]\];/)[1].matchAll(/\['([^']+)', '(\w+)'/g)].map(m => [m[1], m[2]]);
for (const n of ['Counterflow chiller', 'Plate chiller', 'Immersion chiller', 'Trub filter',
  'Hop Rocket (inline hop filter)', 'Y Strainer', 'Bazooka Screen', 'Water filter']) assert.ok(named.some(r => r[0] === n), n);
// the Wort Grant is a Vessel now (OakBarn Brewery, 2026-12-20, Rule 1.12a): in Vessels and Templates ➕, a From or To in Transfers
assert.ok(!named.some(r => r[1] === 'Wort_Grant'), 'not in Add equipment');
assert.match(app, /const GRANT_ROW = \['Wort Grant \(a Vessel, its Wort In and Wort Out built in\)', \(\) => \{ const t = tplOf\('vessel', 'Wort_Grant'\);/);
for (const [, t] of named) { const j = tpl(t); assert.ok(fs.existsSync(path.join(ROOT, 'media', j.image)), `${t} picture`); assert.ok(j.tip, `${t} Hover Help`); }
// no Copper Coil row and no blank kinds (OakBarn Brewery, 2026-12-20: "Get rid of Copper Coil"; "I think we need to get rid of those"; Rule 19.10)
assert.ok(!named.some(r => /Copper Coil/.test(r[0])), 'no Copper Coil row');
assert.match(app, /const EQUIP_BLANK = \['pchiller', 'ccoil', 'trub', 'grant'\];/);
assert.match(app, /filter\(\(\[k\]\) => k !== 'vessel' && !EQUIP_BLANK\.includes\(k\)/);
assert.doesNotMatch(app, /blank \(you set it\)'/);
assert.match(app, /const g = extra && sel && draft\.graphics\.find\(x => x\.id === sel\.id\); if \(g\) \{ Object\.assign\(g, extra\); renderWs\(\); \}/);
assert.match(app, /const EQUIP_ROWS = \(\) => \[\.\.\.EQUIP_NAMED\.filter/, 'named rows first');

// the new ones, with IPs where they need them
const gr = cleanVessel(tpl('Wort_Grant'));
assert.equal(gr.vesselType, 'grant'); assert.ok(VESSEL_KINDS.grant && EQUIP_KINDS.includes('grant'));
assert.deepEqual(Object.keys(gr.ports).filter(k => gr.ports[k].installed), ['inlet', 'outlet'], 'Wort In and Wort Out');
assert.match(app, /grant: \{ title: 'Wort Grant'[\s\S]*?circuit: 'a' \}\)[\s\S]*?circuit: 'a' \}\) \} \},/, 'flow passes In to Out, like a pipe');
for (const [n, on] of [['Y_Strainer', ['inlet', 'outlet']], ['Water_Filter', ['inlet', 'outlet']], ['Bazooka_Screen', ['outlet']]]) {
  const t = cleanVessel(tpl(n)); assert.equal(t.vesselType, 'trub', n);
  assert.deepEqual(Object.keys(t.ports).filter(k => t.ports[k].installed), on, `${n} IPs`);
}
assert.match(app, /types: \['Inline filter', 'Hop rocket', 'Hop spider', 'Y strainer', 'Bazooka screen', 'Water filter'\]/);
for (const [id, f] of [[303, 'Skynet_Wort_Grant'], [304, 'Skynet_TC15_Y_Strainer'], [305, 'Skynet_TC15_Bazooka_Screen'], [306, 'Skynet_Water_Filter']])
  assert.match(ids, new RegExp(`"id": ${id}, "file": "Other_Equipment/${f}\\.svg"`));

// picking a Type opens its Add list ("it does nothing")
assert.match(app, /\$\('#devKind'\)\.onchange = openAddList\('#devKind', '#devAdd', 'Add Device'\); \$\('#wgtKind'\)\.onchange = openAddList\('#wgtKind', '#wgtAdd', 'Add Widget'\);/);
assert.match(app, /try \{ s\.showPicker\(\); \} catch \{ s\.focus\(\); toast\(`Now pick one in \$\{what\}`\); \}/);
console.log('equipnamed ok');
// no Copper counterflow chiller row (OakBarn Brewery, 2026-12-20: "Counter flow has the materials so no copper one")
assert.ok(!/\['Copper counterflow chiller'/.test(app), 'no Copper counterflow chiller row on Add equipment');
// the Add Widget list in the groups of the Widget list (Rule 3.14), each row with its Type code
{ const groups = [...app.slice(app.indexOf('const WGT_TYPES = () => ['), app.indexOf('const VESSEL_ROWS')).matchAll(/^  \['(\w+)', '/gm)].map(m => m[1]);
  assert.deepEqual(groups, ['boolean', 'process', 'plain', 'alarms', 'override', 'manual', 'fittings', 'equipment', 'vessel', 'gGlobal']); }
assert.match(app, /const withCode = /, 'each row shows its Type code');
console.log('Add Widget groups tests passed');
