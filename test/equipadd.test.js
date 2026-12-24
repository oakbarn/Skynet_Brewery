// Add equipment ➕ has the Sparge Arm, the Steam Slayer and an Open IP (Rule 5.47; OakBarn Brewery, 2026-12-12: "In equipment add sparge
// arm and steam slayer and open IP")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FITTING_KINDS, fittingEnds, cleanFitting } from '../public/templates.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');

// the Sparge Arm: a TC Pipe Fittings Widget with one IP (its far end is closed: the water sprays out of its holes)
const sa = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'fitting', 'Sparge_Arm.json'), 'utf8'));
assert.equal(FITTING_KINDS.spargeArm, 'Sparge Arm');
assert.equal(sa.fittings[0].kind, 'spargeArm');
assert.deepEqual(fittingEnds(sa), [], 'no IP at its closed far end');
assert.deepEqual(Object.keys(sa.ipPos), ['start'], 'its one IP, on the vessel\'s Sparge IP');
assert.equal(cleanFitting(sa).body, sa.body, 'its body is kept (Autosize to pipe)');
assert.ok(fs.existsSync(path.join(ROOT, 'media', sa.image)), 'its picture');
assert.match(fs.readFileSync(path.join(ROOT, 'lib', 'skynetpicids.json'), 'utf8'), /"id": 302, "file": "Other_Equipment\/Skynet_TC15_Sparge_Arm\.svg"/);
assert.match(app, /const PLAIN_FIT_KINDS = \[[^\]]*'spargeArm'[^\]]*\]/, 'a plain TC Pipe Fitting');
assert.match(app, /spargeArm: 'SpargeArm'/, 'named SpargeArm_1 ...');

// the Add equipment list: the equipment, then the three pieces and the Open IP
assert.match(app, /const EQUIP_PIECES = \[\['Sparge Arm', 'Sparge_Arm'\], \['Steam Slayer', 'Steam_Slayer'\], \['Steam Slayer with Reducer \(2\.0 TC\)', 'Steam_Slayer_Reducer'\]\];/);
assert.match(app, /\.\.\.EQUIP_PIECES\.filter\(\(\[, n\]\) => tplOf\('fitting', n\)\)\.map\(\(\[t, n\]\) => \[t, \(\) => addTcFit\(n\)\]\), \['Open IP', \(\) => addIpFit\('point'\)\], TABLINK_ROW\];/);      // the Manifold Grid is a Chimera now (Rule 1.12a); then the Tab Link (Rule 5.53)
// Vessel (OakBarn Brewery, 2026-12-20): Vessels (with the Wort Grant), Skynet Template, User Template (the Manifold from a grid)
assert.match(app, /const TPL_GROUPS = \(\) => \[\['Vessels', \[\.\.\.VESSEL_ROWS, GRANT_ROW\]\],/);
assert.match(app, /\['User Template', \[\['▦ Manifold from a grid/);
assert.match(app, /fillPick\(\$\('#vesselPick'\), 'Vessel', TPL_GROUPS\(\)\);/);
assert.ok(!/\['vessels', 'Vessels', VESSEL_ROWS\]/.test(app), 'no Vessels in Add Widget');
for (const n of ['Sparge_Arm', 'Steam_Slayer', 'Steam_Slayer_Reducer']) assert.ok(fs.existsSync(path.join(ROOT, 'templates', 'fitting', n + '.json')), n);
console.log('equipadd ok');
