// The Grain Holder words (Rule 5.52; OakBarn Brewery, 2026-12-24: "BIAB is like an ALL in ONE, just the Steps might be slightly different
// ie Lift and Drain the BIAB Bag versus Drain the Malt Pipe"): skn_Mash~Tun_1.grain gives "BIAB bag", "malt pipe" or "grain basket", the
// 1 Vessel Templates and the Brewzilla Brew Day follow it, and a Brew Day already on the Brain gets the same words once.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execSync } from 'node:child_process';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { grainOf, roleVessel } from '../public/vesselroles.js';
import { grainFlowText, grainBrewText, handBrewText, catchUpGrainWords, catchUpFlow } from '../lib/flowcatchup.js';
import { PREV_1_VESSEL } from '../lib/prevtemplates.js';
import { expand } from '../lib/brewprocess.js';

assert.equal(grainOf({ aioGrain: 'bag' }), 'BIAB bag');
assert.equal(grainOf({ aioGrain: 'maltPipe' }), 'malt pipe');
assert.equal(grainOf({ aioGrain: 'basket' }), 'grain basket');
assert.equal(grainOf({ aioGrain: 'none' }), 'none', 'None: no lift or drain step');
for (const g of ['', undefined]) assert.equal(grainOf({ aioGrain: g }), 'grain basket', 'not set: the words the Brew Day always had');
assert.equal(grainOf(null), 'grain basket');

// the Brewzilla 3 sample's own vessel has its Malt Pipe
assert.equal(grainOf(JSON.parse(fs.readFileSync('sample_schemas/brewzilla-3/config.json', 'utf8')).graphics.find(g => g.vtype === 'All In One')), 'malt pipe');
// the Brain reads it
const cfgOf = grain => ({ brewDefaults: { units: 'US' }, graphics: [{ kind: 'vessel', id: 'g', name: 'Pot', label: 'DigiBoil', vtype: 'All In One', aioGrain: grain }], elements: [] });
function engineOf(cfg, procs) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skg-'));
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify(cfg));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load(); fs.mkdirSync(path.join(d, 's'));
  if (procs) for (const f of fs.readdirSync(procs)) fs.copyFileSync(path.join(procs, f), path.join(d, 's', f));
  return { eng: new Engine(store, path.join(d, 's'), { logNow() {} }), store, dir: path.join(d, 's') };
}
for (const [g, w] of [['bag', 'BIAB bag'], ['maltPipe', 'malt pipe'], ['none', 'none'], [undefined, 'grain basket']]) {
  const { eng, store } = engineOf(cfgOf(g));
  assert.equal(eng._roleGet('skn_Mash~Tun_1', 'grain', 1), w);
  assert.equal(roleVessel(store.config, 'skn_Mash~Tun_1')?.aioGrain, g);
  assert.match(eng.check('skn_Mash~Tun_1.grain = "x"').errors[0]?.msg || '', /read only/, 'Skynet reads it from the vessel');
  clearTimeout(store._persistTimer);
}
const { eng, store } = engineOf(JSON.parse(fs.readFileSync('sample_schemas/brewzilla-3/config.json', 'utf8')), 'sample_schemas/brewzilla-3/processes'); clearTimeout(store._persistTimer);

// the Brewzilla Brew Day: the words follow the Grain Holder, and it checks clean
const bzNow = fs.readFileSync('sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt', 'utf8');
assert.deepEqual(eng.check(bzNow).errors, []);
assert.ok(!bzNow.includes('grain basket in') && !bzNow.includes('label_BH = "Basket Out?"'), 'no hard "grain basket" left in its words');
assert.equal((bzNow.match(/lift it off the bottom, or stir, while it heats/g) || []).length, 3, 'mash step 2, mash step 3 and the mash out');
assert.deepEqual(grainFlowText(bzNow).done, [], 'the new one needs nothing');
let bzOld = null; try { bzOld = execSync('git show f6647a6d:sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
if (bzOld) {
  const r = grainFlowText(bzOld.replace(/\n/g, '\r\n'));
  let bz1002 = null; try { bz1002 = execSync('git show 88be69a7:sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  assert.deepEqual(r.done, ['Grain Holder words']); if (bz1002) assert.equal(r.text, bz1002, 'a saved one gets the words as PR 1002 shipped them');
  assert.deepEqual(grainFlowText(bzOld.replace('Basket Out?', 'Grain Out?')).done, [], 'one the brewer changed is left alone');
}

// the 1 Vessel Templates check clean, and a Brew_n_ Process built from the old one becomes the one the new Template builds
const head = t => `//Brew_3_X\n//Made by ☰ Menu > Brew Process from the Skynet Process Template ${t}. Build the Brew Day again after changing a pick.\n`;
for (const [step, t] of [['Heat_Strike', 'Skynet_Heat_Strike_1_Vessel'], ['Strike', 'Skynet_Strike_1_Vessel'], ['Mash', 'Skynet_Mash_1_Vessel']]) {
  const f = `templates/process/${step}/${t}.txt`, now = fs.readFileSync(f, 'utf8');
  let old = null; try { old = execSync(`git show f6647a6d:${f}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  for (const fields of [{}, { Mash_Heater: 'Heater', Mash_Probe: 'Probe', HLT_Heater: 'Heater', Mash_Pump: 'Pump', Mash_Timer: 'Timer' }]) {
    const built = head(t) + expand(now, fields);
    assert.ok(built.includes('skn_Mash~Tun_1.grain'), t);
    assert.deepEqual(grainBrewText(built).done, [], `${t}: the new one needs nothing`);
    if (!old) continue;
    const r = grainBrewText(head(t) + expand(old, fields));
    assert.deepEqual(r.done, ['Grain Holder words'], `${t} ${Object.keys(fields).length}`);
    assert.equal(handBrewText(r.text, fields).text, built, `${t} with ${Object.keys(fields).join(', ') || 'no picks'}: the same as a new build`);
  }
}
assert.deepEqual(grainBrewText(head('Skynet_Mash') + 'ask "Lift the grain basket"\n').done, [], 'only the 1 Vessel ones');

// the 1 Vessel words (2026-12-24): a Brew_n_ built from the Template as PR 1002 shipped it, with any picks, becomes the new build; one
// changed by the brewer is left alone
for (const [step, t] of [['Heat_Strike', 'Skynet_Heat_Strike_1_Vessel'], ['Strike', 'Skynet_Strike_1_Vessel'], ['Mash', 'Skynet_Mash_1_Vessel']]) {
  const now = fs.readFileSync(`templates/process/${step}/${t}.txt`, 'utf8');
  let g1002 = null; try { g1002 = execSync(`git show 88be69a7:templates/process/${step}/${t}.txt`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  if (g1002) assert.equal(PREV_1_VESSEL[t], g1002, `${t}: kept as PR 1002 shipped it`);
  for (const fields of [{}, { Mash_Heater: 'BZ_Controls', Mash_Probe: 'BZ_Temp', HLT_Heater: 'BZ_Controls', HLT_Probe: 'BZ_Temp', Mash_Pump: 'BZ_Pump', Mash_Timer: 'wgt_TMR_Mash', Boil_Heater: 'BZ_Controls' },
    { Mash_Probe: 'P1', Mash_Pump: '-', Boil_Probe: 'P1' }, { Mash_Timer: 'T', HLT_Probe: 'P2', Wort_Probe: 'P3' }]) {
    const r = handBrewText(head(t) + expand(PREV_1_VESSEL[t], fields), fields);
    assert.equal(r.text, head(t) + expand(now, fields), `${t} with ${JSON.stringify(fields)}`);
    assert.deepEqual(handBrewText(r.text).done, [], `${t}: once`);
  }
  if (t === 'Skynet_Mash_1_Vessel') assert.deepEqual(handBrewText(head(t) + expand(PREV_1_VESSEL[t], { Mash_Pump: '-' })).done, [], 'skipped or by hand built the same before: no saved picks, left alone');
  const mine = head(t) + expand(PREV_1_VESSEL[t], {}).replace('Press Done', 'Press Done now');
  assert.deepEqual(handBrewText(mine).done, [], `${t}: changed by the brewer, left alone`);
}
const noHeat = handBrewText(head('Skynet_Mash_1_Vessel') + expand(PREV_1_VESSEL.Skynet_Mash_1_Vessel, {}), {}).text;
assert.match(noHeat, /skn_Mash~Tun_1\.setpoint = skn_rcp_Mash_Step_1_Temp/, 'nothing on a Port heats it: the role lines');
assert.match(noHeat, /"Click when " \+ skn_Mash~Tun_1\.panel \+ " shows "/);

// the catch-up on the Brain: only the Brew Day Processes, once
if (bzOld) {
  const tpl = fs.readFileSync('templates/process/Mash/Skynet_Mash_1_Vessel.txt', 'utf8');
  let oldMash = null; try { oldMash = execSync('git show f6647a6d:templates/process/Mash/Skynet_Mash_1_Vessel.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  const files = { BrewDay_Flow: bzOld, Brew_4_Mash: head('Skynet_Mash_1_Vessel') + expand(oldMash, {}), Mine: 'ask "Lift the grain basket"\n' }, wrote = [];
  const e = { fields: {}, names: () => Object.keys(files), read: n => files[n], write: (n, t) => { files[n] = t; wrote.push(n); }, check: x => eng.check(x) };
  assert.deepEqual(catchUpGrainWords(e), ['Brew_4_Mash'], 'the BrewDay_Flow is catchUpFlow\'s');
  assert.deepEqual(catchUpFlow({ ...e, exists: () => true, read: () => files.BrewDay_Flow, write: (n, t) => { files[n] = t; } }), ['Grain Holder words', 'One All in One Brew Day']);
  assert.equal(files.BrewDay_Flow, bzNow, 'then the one All in One Brew Day');
  assert.equal(files.Brew_4_Mash, head('Skynet_Mash_1_Vessel') + expand(tpl, {}));
  assert.deepEqual(catchUpGrainWords(e), [], 'once');
  // the one All in One Brew Day as PR 1008 shipped it gets the Manifold rows (sparge water in, wort to the fermentor) once
  let bz1008 = null; try { bz1008 = execSync('git show de02a662:sample_schemas/brewzilla-3/processes/BrewDay_Flow.txt', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
  if (bz1008) { let t = bz1008; const done = catchUpFlow({ exists: () => true, read: () => t, write: (n, x) => { t = x; }, check: x => eng.check(x) }); assert.deepEqual(done, ['One All in One Brew Day']); assert.equal(t, bzNow); }
}
console.log('grainwords ok');
