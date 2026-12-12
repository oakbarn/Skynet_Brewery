// An All in One's vessel box focus order: Graphic (🖼 Choose), Volume, Next ▶ (OakBarn Brewery, 2026-12-12: "BrewZilla has known
// dimensions, just need size"; "if you choose size it is correct so focus there"; "So focus Graphic, Volume, Next")
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const at = app.indexOf("if (work.aio) { const picked = ivAioPicked === v,");
assert.ok(at > 0, 'the All in One focus');
const lbl = app.lastIndexOf("!String(a[v + 'Label'] ?? '').trim()) return;", at);
assert.ok(lbl > 0 && at - lbl < 200, 'a blank Label still comes first');
const blk = app.slice(at, app.indexOf('for (const [x] of BOX_FOCUS)', at));
assert.match(blk, /if \(!work\.aioVol && picked && focusSel\('aioVol'\)\) return;/, 'a Graphic just picked: Volume');
assert.match(blk, /if \(!work\.aioVol && btn\) \{ btn\.focus\(\); return; \}/, 'Volume on (choose): the Graphic 🖼 Choose first');
assert.match(blk, /if \(work\.aioVol && next\) \{ next\.focus\(\); return; \}/, 'a Volume already picked: Next');
assert.ok(blk.indexOf("focusSel('aioVol')") < blk.indexOf('btn.focus()'), 'Volume after a pick, before the Choose button');
assert.match(app, /ivAioPicked = v; persist\(\); draw\(\); \}/, 'a Graphic picked marks the vessel');
assert.match(app, /e\.target\?\.dataset\?\.k !== 'aioVol' \|\| !e\.target\.value\) return;\n\s*setTimeout\(\(\) => box\.closest\('dialog'\)\?\.querySelector\('\.setupProceed button\.primary'\)\?\.focus\(\), 0\)/, 'a size picked goes on to Next');
const { aioSizeOf, AIO_MODELS } = await import('../public/setupinterview.js');
assert.deepEqual(aioSizeOf(AIO_MODELS.find(m => m.id === 'bz3'), 'bz65', 'Metric'), { vheight: 80.5, diameter: 40.6 }, 'the size still fills Height and Diameter');
console.log('All in One focus Graphic, Volume, Next ok');
