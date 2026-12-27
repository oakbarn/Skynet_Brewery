// A vessel and everything on it keep one size together (OakBarn Brewery, 2026-12-26: "When a vessel is Built it should be bundled with its
// outlets and valves"; "no size widget so a major stoppage"; "looks like the sparge arm came apart"), and Delete a Tab asks "Are you sure?".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fr = JSON.parse(readFileSync(new URL('../public/hoverhelp-fr.json', import.meta.url), 'utf8'));
for (const f of ['vFullW', 'vSized', 'vDrawPct', 'vesselGroup', 'scaleVesselGroup', 'vesselLikeOthers', 'reGap', 'reseatChains', 'applyVesselSize', 'vesselOwnValve', 'vesselRunEnd'])
  assert.match(app, new RegExp(`(function ${f}\\(|const ${f} = )`), `${f} is there`);
assert.match(app, /if \(!quiet\)[^\n]*vesselLikeOthers\(g,|vesselLikeOthers\(g, \[/, 'a vessel built by hand matches the others on its Tab');
assert.match(app, /const VESSEL_WH = \[\['w', 'Width', 'num'\], \['h', 'Height', 'num'\], \['keepProp', 'Keep Proportional', 'bool'/, 'Width, Height and Keep Proportional on a vessel (2026-12-26)');
assert.doesNotMatch(app, /'drawPct'/, 'Drawn Size (%) is gone: Width and Height replace it');
assert.doesNotMatch(app, /\['vSizer', 'Vessel Sizer'/, 'the Master Vessel Sizer is gone from Tab settings');
assert.match(app, /if \(!g\.freeSize\) n = scaleVesselGroup\(g,/, 'Keep Proportional scales everything on it');
assert.match(app, /reseatJoins\(items\); reseatJoins\(items\);/, 'its valves and chains go back on their IPs after a resize');
assert.match(app, /chainGone/, 'deleting a vessel takes its chains');
assert.match(app, /sizeToPipes\(w\.name\); if \(!drag\) reseatChains\(w\.name\);/, 'chains stay joined after every render while editing');
assert.match(app, /if \(\+x\.fitW > 0\) x\.fitW = sz\(\+x\.fitW\)/, 'a chain piece\'s fitted size is scaled with the Build');
const tip = app.match(/const KEEP_PROP_TIP = '((?:[^'\\]|\\.)*)'/)[1].replace(/\\'/g, "'");
assert.ok(fr[tip], 'Keep Proportional Hover Help has French');
assert.match(app, /skyConfirm\(`Are you sure\?\\n\\nDelete the "\$\{w\.name\}" Tab and the \$\{nOn\} item/, 'Delete a Tab: Are you sure? with name and count');
assert.match(app, /pushUndo\(`delete the \$\{w\.name\} Tab`\)/, '↩ Undo puts a deleted Tab back');
console.log('vesselsize ok');
