// An All in One's vessel box focus order: Graphic (🖼 Choose), Volume, Next ▶ (OakBarn Brewery, 2026-12-12: "BrewZilla has known
// dimensions, just need size"; "if you choose size it is correct so focus there"; "So focus Graphic, Volume, Next")
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const at = app.indexOf("if (work.aio && !work.aioOwn) { const picked = ivAioPicked === v,");
assert.ok(at > 0, 'the All in One focus');
const lbl = app.lastIndexOf("!String(a[v + 'Label'] ?? '').trim()) return;", at);
assert.ok(lbl > 0 && at - lbl < 200, 'a blank Label still comes first');
const blk = app.slice(at, app.indexOf('for (const [x] of BOX_FOCUS)', at));
assert.match(blk, /if \(!work\.aioVol && picked && focusSel\('aioVol'\)\) return;/, 'a Graphic just picked: Volume');
assert.match(blk, /if \(!work\.aioVol && btn\) \{ btn\.focus\(\); return; \}/, 'Volume on (choose): the Graphic 🖼 Choose first');
assert.match(blk, /if \(work\.aioVol\) \{ const m = boxMustMissing\(work\)\.find\(\(\[x\]\) => fieldOf\(x\)\); if \(m && focusSel\(m\[0\]\)\) return; if \(next\) \{ next\.focus\(\); return; \} \}/, 'a Volume already picked: the first must still on Choose, else Next');
assert.ok(blk.indexOf("focusSel('aioVol')") < blk.indexOf('btn.focus()'), 'Volume after a pick, before the Choose button');
assert.match(app, /ivAioPicked = v; persist\(\); draw\(\); \}/, 'a Graphic picked marks the vessel');
assert.doesNotMatch(app, /e\.target\?\.dataset\?\.k !== 'aioVol' \|\| !e\.target\.value\) return;/, 'a size picked goes on in the focus order (3A, then the Process names), not straight to Next');
// 804 test DigiBoil 4.41 picture (2026-12-14): Volume, 3A. Drain Valve and the Process names are musts, in that order; a DigiBoil is HLT only
const si = await import('../public/setupinterview.js');
const aio = { aio: true, outlet: 'low', skynet: true, graphic: 'brewzilla', aioVol: '', outletValve: '', process: 'skn_Boil_Temp_1', processMash: 'skn_Mash_Temp_1', processHlt: '' };
assert.deepEqual(si.boxMustMissing(aio).map(([k]) => k), ['aioVol', 'outletValve', 'processHlt']);
assert.deepEqual(si.boxMustMissing({ ...aio, graphic: 'digiboil', process: '' }).map(([k]) => k), ['aioVol', 'outletValve', 'processHlt'], 'DigiBoil: no Boil or Mash box');
assert.deepEqual(si.boxMustMissing({ ...aio, skynet: false }).map(([k]) => k), ['aioVol', 'outletValve'], 'Skynet Control? unticked: no Process names');
assert.deepEqual(si.aioRolesOf({ graphic: 'digiboil' }).map(([f]) => f), ['processHlt']);
assert.equal(si.boxShows({ outlet: 'low' }, 'process'), false, 'other vessels keep their own 4C. Process out of the order');
const { aioSizeOf, AIO_MODELS } = await import('../public/setupinterview.js');
assert.deepEqual(aioSizeOf(AIO_MODELS.find(m => m.id === 'bz3'), 'bz65', 'Metric'), { vheight: 52.2, diameter: 40 }, 'the size still fills Height and Diameter (his measured inside, 2026-12-28)');
console.log('All in One focus Graphic, Volume, Next ok');
// 804 test Pump 1 of 6 picture (2026-12-14, "Not set to default in the interview"): a new pump's Overlay is Default settings' (Lightning
// Bolt while never saved), not the Default Pump Profile's; the pump box keeps it only when picked off that Default
assert.match(app, /const newOverlay = kind => \(v => [^\n]*\)\(kind === 'pump' \? S\.config\.brewDefaults\?\.newPumpOverlay\n/, 'Default settings Overlay first');
assert.match(app, /if \(\(w\.imageOverlay \|\| ''\) === newOverlay\('pump'\)\) delete w\.imageOverlay; a\[q\.id\] = pumpBoxClean\(w\);/);
console.log('pump Overlay from Default settings ok');
