// Devices > Interfaces: the Simulator / Real button (Rule 2.69, one exception, OakBarn Brewery 2026-12-31 option "a"), the ⚡ Load firmware
// words naming every board it loads, and 🔌 Use it for <Interface> on its end page (no second Interface for a spare board).
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const rules = fs.readFileSync(new URL('../docs/Skynet_Rules.md', import.meta.url), 'utf8');
assert.match(html, /<h3 id="sec-interfaces">Interfaces \(boards\) <button id="ifaceSim" class="barSim ifaceSim admin-only"/);
assert.ok(app.includes("$('#ifaceSim').onclick = guard(() => setSimulator(!S.sim?.on));"), 'the same question as the Menu Bar balloon');
assert.match(app, /const ib = \$\('#ifaceSim'\); if \(ib\) \{ ib\.textContent = btn\.textContent; ib\.classList\.toggle\('sim', on\)/, 'it shows the mode, both modes');
assert.ok(!/ifaceSim[^\n]*keepSpace/.test(app), 'not hidden on Real boards');
assert.equal((html.match(/class="barSim/g) || []).length, 2, 'only one copy');
assert.ok(rules.includes('*One exception 2026-12-31*') && rules.includes('**Devices > Interfaces** has the same Simulator / Real'));
// Load firmware words: every board kind
const fw = /<button id="loadFwBtn"[^]*?<\/div>/.exec(html)[0];
for (const b of ['ESP32', 'Mega', 'Grand Central', 'ESP8266', 'Feather M0']) assert.ok(fw.split(b).length >= 3, `${b} in the button's balloon and words`);
assert.ok(!fw.includes('onto an ESP32 board'));
// Use it for an Interface I already have… (2027-01-01, was one button per Interface): same board kind, a pop-up says which one, then
// ⚙ Change opens with the new USB Port or address
assert.match(app, /const same = S\.config\.devices\.filter\(d => canSwap\(boardOf\(d\), w\.board\)\);/);      // its own board, or a Mega for a Grand Central and back; a sample's pretend board counts as a Mega
assert.match(app, /addInterfaceDialog\(\{ name: pick \}, \{ edit: true, fill: \{ board: w\.board, connection: via/);
assert.ok(app.includes("...clone(old || start), ...(old && fill ? clone(fill) : {}) };"));
console.log('ifacesimbtn ok');
