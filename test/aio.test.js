// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The All in One's attributes and heater switches (OakBarn Brewery, 2026-12-24, Rule 5.52, Help 268): the switch picks, the words a Process
// asks with, a Brewzilla's own switches, no pump = its pump steps skipped, the generic drawing and the Panel's rows.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js';
import { switchPicks, suggestedPick, switchesFor, switchAsk, jobOfRole, aioToCheck, aioDefaultsOf, aioDefaultsFor, aioGuessLines, AIO_SWITCH_NOTE } from '../public/aio.js';

assert.deepEqual(switchPicks(2), ['1', '2', '1+2']);
assert.equal(switchPicks(3).length, 7);
const v = { aioSwitchN: '3', aioW1: 1900, aioW2: 1000, aioW3: 500 };
assert.equal(suggestedPick(v, 'aioStrike'), '1+2+3', 'every switch to heat the water');
assert.equal(suggestedPick(v, 'aioMash'), '2+3', 'all but the biggest in the Mash (KegLand: 1000 W and 500 W)');
assert.equal(suggestedPick(v, 'aioBoil'), '1', 'the biggest alone holds the boil');
assert.equal(suggestedPick({ aioSwitchN: '2' }, 'aioMash'), '2', 'no watts: Switch 1 taken as the biggest');
assert.equal(suggestedPick({ aioSwitchN: '2' }, 'aioBoil'), '1+2', 'no watts: every switch to boil');
{ const d = aioDefaultsOf('digiboil', true);
  assert.deepEqual([d.aioW1, d.aioW2], [1000, 500], 'his DigiBoil 110 V, left to right');
  assert.equal(suggestedPick(d, 'aioMash'), '2', 'Mash: 500 W'); assert.equal(suggestedPick(d, 'aioBoil'), '1+2', 'Boil: both, 1500 W (1000 W alone is under 1900 W)');
  assert.equal(aioDefaultsOf('digiboil').aioW1, undefined, 'Metric (230 V): blank, the order is not known'); }
assert.equal(suggestedPick({ aioSwitchN: '2', aioW1: 500, aioW2: 1900 }, 'aioBoil'), '2');
assert.deepEqual(switchesFor({ ...v, aioMash: '2' }, 'aioMash'), [1], 'the brewer\'s own pick wins');
assert.equal(switchesFor({}, 'aioMash'), null, 'no switches: nothing to pick');
assert.equal(switchAsk(v, 'aioMash', 'BrewZilla'), 'Turn ON only Switch 2 (1000 W) and Switch 3 (500 W) on your BrewZilla; the others OFF.');
assert.equal(switchAsk(v, 'aioStrike', 'BrewZilla'), 'Turn ON all its heater switches on your BrewZilla.');
assert.deepEqual(['HLT', 'Mash~Tun'].map(r => jobOfRole(r, false)), ['aioStrike', 'aioMash']);
assert.equal(jobOfRole('Brew~Kettle', false), 'aioToBoil'); assert.equal(jobOfRole('Brew~Kettle', true), 'aioBoil');
assert.equal(aioToCheck({ aioMake: 'brewzilla' }), true, 'a make filled it in: to check once');
assert.equal(aioToCheck({ aioMake: 'brewzilla', aioChecked: true }), false);
assert.equal(aioToCheck({ aioMake: 'generic' }), true, 'any All in One, the generic one too');
assert.deepEqual(aioDefaultsFor('grainfather'), { aioMake: 'grainfather', aioChecked: false, ...aioDefaultsOf('grainfather') });
assert.equal(aioDefaultsFor('robobrew').aioMake, 'generic', 'a make with no defaults is generic');
assert.equal(aioDefaultsOf('grainfather').aioSwitchN, '0', 'the Grainfather sets its power on its control box');
assert.equal(aioDefaultsOf('foundry').aioPump, undefined, 'the Foundry pump kit comes with some versions only: Choose');
assert.match(aioGuessLines(['Big Zilla']).join(' '), /Big Zilla is a guess.*Checked/);
assert.equal(aioDefaultsOf('digiboil').aioSwitchN, '2'); assert.equal(aioDefaultsOf('brewzilla').aioSwitchN, '3');
assert.match(AIO_SWITCH_NOTE, /Brew size and ambient temperature/);

async function run(cfg, code) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'aio-'));
  fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify(cfg));
  const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
  fs.mkdirSync(path.join(d, 's'));
  const eng = new Engine(store, path.join(d, 's'), { logNow() {} });
  const out = [], asked = []; eng.on('print', p => out.push(String(p.text)));
  fs.writeFileSync(path.join(d, 's', 't.txt'), code + '\nprint "end"\n'); eng.start('t');
  const t0 = Date.now();
  while (!out.includes('end')) {
    for (const x of eng.valveAsks.values()) if (x.ask && !x.done) { asked.push(x.label); x.done = true; }
    for (const x of eng.valveList?.() ?? []) if (!x.ask && x.say) { asked.push(`${x.label || x.name}: ${x.say}`); eng.confirmValve(x.name); }
    const s = eng.list().find(x => x.name === 't'); if (s?.state === 'error') { out.push('ERROR ' + s.error); break; }
    if (Date.now() - t0 > 6000) throw new Error('never ended: ' + out.join(' | ') + ' / ' + asked.join(' | '));
    await new Promise(r => setTimeout(r, 20));
  }
  eng.stopAll(); clearTimeout(store._persistTimer);
  return { out, asked, store };
}
// a generic All in One: the switches picked for each part of the brew, in its words
const gen = { brewDefaults: { units: 'US' }, graphics: [{ kind: 'vessel', id: 'g', name: 'AIO', label: 'Big Pot', vtype: 'All In One', aioMake: 'generic', aioSwitchN: '2', aioW1: 1000, aioW2: 1500, aioPump: 'none' }], elements: [] };
{ const r = await run(gen, 'skn_HLT_1.heater = on\nskn_Mash~Tun_1.heater = on\nskn_Brew~Kettle_1.pump = on');
  assert.deepEqual(r.asked, ['Turn ON all its heater switches on your Big Pot.', 'Turn ON only Switch 1 (1000 W) on your Big Pot; the others OFF.'], 'no pump ask');
  assert.ok(r.out.some(x => /Big Pot has no pump: line 3 skipped/.test(x)), r.out.join(' | ')); }
// no switches set: the old words
{ const g = JSON.parse(JSON.stringify(gen)); delete g.graphics[0].aioSwitchN;
  const r = await run(g, 'skn_HLT_1.heater = on');
  assert.deepEqual(r.asked, ['Turn the heat on your Big Pot ON.']); }
// a Brewzilla Gen 3: its own Heater switches, only the one picked for the Mash
{ const bz = JSON.parse(fs.readFileSync('sample_schemas/brewzilla-3/config.json', 'utf8'));
  Object.assign(bz.graphics.find(x => x.name === 'Brewzilla'), { aioSwitchN: '3', aioMash: '2', aioW2: 1000 });
  const r = await run(bz, 'skn_Mash~Tun_1.heater = on');
  const heat = r.asked.filter(a => /Heater \d switch/.test(a));
  assert.ok(heat.length === 1 && /Heater 2 switch \(1000 W\) ON/.test(heat[0]), `only Heater 2, with its watts (${r.asked})`); }
// his BrewZilla 65 L (230 V): 500, 1000, 2000 W; the picks by watts, not number
{ const d = aioDefaultsOf('brewzilla');
  assert.deepEqual([1, 2, 3].map(i => d['aioW' + i]), [500, 1000, 2000]);
  assert.equal(suggestedPick(d, 'aioMash'), '1+2', 'Mash: 500 W + 1000 W'); assert.equal(suggestedPick(d, 'aioBoil'), '3', 'Boil: 2000 W');
  assert.equal(switchAsk(d, 'aioBoil', 'BrewZilla'), 'Turn ON only Switch 3 (2000 W) on your BrewZilla; the others OFF.'); }

// the generic drawing and its Template; the Panel's rows
{ const t = JSON.parse(fs.readFileSync('templates/vessel/Kettle_All_In_One.json', 'utf8'));
  assert.equal(t.vtype, 'All In One'); assert.ok(fs.existsSync(path.join('media', t.image)));
  assert.match(fs.readFileSync('lib/skynetpicids.json', 'utf8'), /"id": 315, "file": "Vessels\/Vessel_All_In_One\.svg"/);
  const app = fs.readFileSync('public/app.js', 'utf8');
  assert.match(app, /\['generic', 'All in One \(any other make\)'\]/);
  assert.match(app, /\.\.\.aioFields\(it\)/, 'its Properties show its attributes');
  assert.match(app, /vtype: kettle \? got\.job : 'All In One', aioMake: got\.r\[0\], aioChecked: false/);
  assert.match(app, /aioGuessPopup\(kettle \? \[\] : \[got\.label\]/, 'the Blue pop-up on the Add pop-up');
  assert.match(app, /aioGuessPopup\(aioMadeNow, kettleMadeNow\)/, 'and after a Setup Interview build');
  assert.doesNotMatch(app, /AIO_CHECK_NOTE/, 'one warning: the red line is gone');
  assert.doesNotMatch(app, /const AIO_HAND = \[.*'digiboil'/, 'the DigiBoil is not an All in One');
  assert.match(app, /const DIGIBOIL_ROW = \['DigiBoil \(electric Kettle/, 'it has its own Vessel row');
  assert.match(app, /\['All In One', 'BIAB vessel/, 'or a BIAB vessel'); }
assert.doesNotMatch(aioGuessLines(['DB'], true).join(' '), /Pump|Grain Holder|Temperature Controller/, 'a Kettle\'s words');
console.log('aio ok');
