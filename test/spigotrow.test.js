// The Spigot is on the Build Tab lists (Rule 5.56; OakBarn Brewery, 2027-01-01: "add spigot (with IP) to list"; "Yes" to Add equipment ➕
// too). Fails if the Spigot leaves a list, loses its front elbow picture (two IPs) or shows twice in Add Widget.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const PIC = 'Images/Skynet/Valves/Manual_Ball_Valve_Front_Elbow_Closed.svg';
assert.ok(fs.existsSync(new URL('../media/' + PIC, import.meta.url)), 'its picture');
assert.ok(app.includes(`const SPIGOT_PIC = '${PIC}';`));
assert.match(app, /if \(kind === 'spigot'\) \{ g\.image = SPIGOT_PIC; g\.label = spigotLabel\(draft\.graphics\); g\.spigot = true; \}/, 'a Manual Valve Widget with the front elbow picture, Label spigot_n');
assert.match(app, /Front_Elbow: \[\[0\.5, 0\.5\], \[0\.5, 0\.99\]\]/, 'two IPs: the middle of the valve and its spout');
assert.match(app, /const SPIGOT_ROW = \['Spigot \(.*?', \(\) => addIpFit\('manualValve', 'spigot'\)\];/);
assert.match(app, /\[withCode\(SPIGOT_ROW\[0\], 'MV'\), SPIGOT_ROW\[1\]\]\]\],/, 'Add Widget > Manual');
assert.match(app, /  SPIGOT_ROW, \.\.\.EQUIP_PIECES\.filter/, 'Add equipment ➕, before the Sparge Arm');
assert.match(app, /'tap'\)\],\n    SPIGOT_ROW,\n/, 'Add Device > Valves, after the Tap Water Valve');
assert.match(app, /EQUIP_ROWS\(\)\.filter\(r => r !== SPIGOT_ROW\)\]/, 'once in Add Widget');
assert.match(fs.readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8'), /^5\.56 \*\*The Spigot is on the Build Tab lists\*\*/m);
for (const f of ['../help/02-tabs.md', '../help/fr/02-tabs.md']) assert.match(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), /\*\*Spigot\*\*/, f);
console.log('spigotrow ok');
