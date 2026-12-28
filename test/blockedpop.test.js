// A greyed out Next or Accept (OakBarn Brewery, 2026-12-28): a click brings up one big pop-up in the middle, in the Panel and the Importer;
// Interview 1.4 trying is a must like 1.3; a ready-made kettle starts with Skynet Control? unticked and fills in its inside size.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const bp = rd('public/blockedpop.js'), app = rd('public/app.js'), imp = rd('public/importer/importer.js'), css = rd('public/style.css'), srv = rd('importer.js');
assert.ok(bp.includes("doc.addEventListener('pointerdown'") && bp.includes("b.getAttribute('aria-disabled') === 'true'") && /\(\?:Next\|Accept\)/.test(bp), 'a greyed out Next or Accept, disabled or aria-disabled');
assert.ok(app.includes("import { watchBlocked, askBig } from './blockedpop.js';") && app.includes('\nwatchBlocked();') && imp.includes('watchBlocked();'), 'on in the Panel and the Importer');
assert.ok(srv.includes("'/blockedpop.js'"), 'the Importer serves it');
assert.ok(/dialog\.blockedPop \{[^}]*background: #f3e6b4;[^}]*border: 4px solid #c00000/.test(css) && /\.blockedHead \{ font-size: 2rem/.test(css), 'big, tan, red, in the middle');
assert.ok(imp.includes("showBlocked('Pick the Units first'"), 'the Units keep their own words');
// 1.4
const si = await import('../public/setupinterview.js');
assert.ok(si.SETUP_DROP.mustWhy.startsWith('Choosing one is Mandatory. Next will have Do Not Enter until you choose a different flavor.') && si.SETUP_DROP.mustTry && si.SETUP_DROP_TIP);
assert.ok(app.includes("(page === 'drop' && dropTry < 1)") && app.includes("dropTry = i > 0 && i !== D.picked + 1 ? i : 0;"), 'Chocolate does not count');
// kettles: inside sizes, Skynet Control? unticked
const db = si.AIO_MODELS.find(m => m.id === 'db');
const s35 = db.sizes.find(z => z.id === 'db35'), s65 = db.sizes.find(z => z.id === 'db65'), gf = si.HEATED_POTS[0].sizes[0];
const L = z => Math.PI * (z.dia / 2) ** 2 * z.height / 1000;
assert.ok(Math.abs(L(s35) / 3.785 - 9.1) < 0.2, `DigiBoil 8 gal inside ${L(s35) / 3.785} gal`);
assert.ok(Math.abs(L(s65) - 64.6) < 1, `DigiBoil 65 L inside ${L(s65)}`);
assert.ok(Math.abs(L(gf) - 40) < 1, `Grainfather Heater ${L(gf)}`);
assert.ok(app.includes("if (sz) a[sk] = false; else if (k === BIAB_OWN && !back) delete a[sk];"), 'a ready-made kettle: Skynet Control? unticked');
console.log('blockedpop tests passed');
