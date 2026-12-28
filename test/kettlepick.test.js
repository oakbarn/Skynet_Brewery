// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Which kettle is it? / Which BIAB is it? (OakBarn Brewery, 2026-12-28): back to My own pot puts back what was set on it; only kettles
// close to the Purported Volume are offered; Check the dimensions when the worked out Volume is far from the Purported Volume
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ownBackOf, biabChoicesOf, ownLiters, ownKeepOf, ownKeepClean, KETTLE_CLOSE, BIAB_OWN, volCheckOf, VOL_CHECK_L, sizeClean, volKeyOf, SETUP_QUESTIONS, setupSave, startAnswers } from '../public/setupinterview.js';

// close to the Purported Volume (his "try 10%")
assert.equal(KETTLE_CLOSE, 0.10);
const keys = (use, a, v = 'v1') => biabChoicesOf(undefined, use, ownLiters(a, v), a[v + 'Biab']).map(([k]) => k);
assert.deepEqual(keys('hlt', { units: 'US', v1Size: { units: 'US', volume: 10 } }), [BIAB_OWN, 'db.db35', 'gfswh.gfswh40'], '10 gal: DigiBoil 8 gal (also sold as 35 L) and the 40 L heater');
assert.deepEqual(keys('hlt', { units: 'US', v1Size: { units: 'US', volume: 17 } }), [BIAB_OWN, 'db.db65'], '17 gal: the DigiBoil 65 L');
assert.deepEqual(keys('hlt', { units: 'US', v1Size: { units: 'US', volume: 20 } }), [BIAB_OWN], '20 gal: none close, only My own pot');
assert.equal(keys('hlt', { units: 'US' }).length, 4, 'no volume: all of them');
assert.ok(keys('hlt', { units: 'US', v1Biab: 'db.db65', v1Size: { units: 'US', volume: 17.2 }, v1OwnKeep: { Size: { units: 'US', volume: 10 } } }).includes('db.db65'), 'the one picked is never hidden');
assert.deepEqual(keys('hlt', { units: 'US', v1Biab: 'db.db65', v1Size: { units: 'US', volume: 17.2 }, v1OwnKeep: { Size: { units: 'US', volume: 10 } } }), [BIAB_OWN, 'db.db35', 'db.db65', 'gfswh.gfswh40'], "compared with the brewer's own volume, not the kettle's");
assert.deepEqual(keys('hlt', { units: 'Metric', v1Size: { units: 'Metric', volume: 38 } }), [BIAB_OWN, 'db.db35', 'gfswh.gfswh40'], 'liters too');
assert.deepEqual(keys('hlt', { units: 'Metric', v1Size: { units: 'Metric', volume: 40 } }), [BIAB_OWN, 'gfswh.gfswh40'], '40 L: 35 L is more than 10% off');
// nothing close: the question is not asked
const bq = SETUP_QUESTIONS.find(q => q.id === 'v1Biab');
assert.equal(bq.show({ v1Use: 'hlt', units: 'US', v1Size: { units: 'US', volume: 20 } }), false);
assert.equal(bq.show({ v1Use: 'hlt', units: 'US', v1Size: { units: 'US', volume: 10 } }), true);

// My own pot's answers kept and put back
const a = { v1Size: { units: 'US', volume: 10, diameter: 14, vheight: 16, deadDepth: 13 }, v1Heat: 'gasburner', v1Skynet: true, v1Parts: { probe: 'f2' } };
const k = ownKeepOf(a, 'v1');
assert.deepEqual(k, { Size: a.v1Size, Heat: 'gasburner', Skynet: true, Parts: { probe: 'f2' } });
assert.notEqual(k.Size, a.v1Size, 'a copy, not the same object');
assert.deepEqual(ownKeepOf({}, 'v1'), { Size: null, Heat: null, Skynet: null, Parts: null }, 'not set: put back as not set');
assert.equal(ownKeepClean('x'), null);
assert.equal(bq.ownKeep, 'v1OwnKeep');
// kept after Next and Back, and after closing: saved with the answers while a ready-made one is picked, read back at the start
const out = setupSave({ ...a, vesselCount: '2', v1Use: 'hlt', v1Biab: 'db.db35', v1OwnKeep: k, units: 'US' }, { defaults: {} }, [bq]);
assert.deepEqual(out.brewDefaults.v1OwnKeep?.Size?.diameter, 14);
assert.deepEqual(startAnswers({ defaults: { v1OwnKeep: k } }, [bq]).v1OwnKeep?.Heat, 'gasburner');
assert.equal(setupSave({ vesselCount: '2', v1Use: 'hlt', v1Biab: BIAB_OWN, v1OwnKeep: k, units: 'US' }, { defaults: { v1OwnKeep: k } }, [bq]).brewDefaults.v1OwnKeep, undefined, 'on My own pot: nothing kept');
// the page: kept when leaving My own pot (not again between ready-made ones), put back on My own pot
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok(app.includes("if (q.ownKeep && k !== BIAB_OWN && (!was || was === BIAB_OWN)) a[q.ownKeep] = ownKeepOf(a, vk);"), 'kept only when leaving My own pot');
assert.ok(app.includes("else if (q.ownKeep && k === BIAB_OWN && was && was !== BIAB_OWN) { back = true;") && app.includes('Object.entries(ownBackOf(a, vk, ctx.importVessels))'), 'put back on My own pot');
// put back: what was set by hand, then the import, then the usual start; no element place left on a gas vessel
const imp = [{ label: 'HLT', role: 'hlt', heat: 'gasburner', skynet: true, probes: [] }];
const tried = { potKind: 'import', vesselCount: '3', v1Label: 'HLT', v1Use: 'hlt', v1Biab: 'db.db35', v1Heat: 'element', v1Skynet: false, v1Parts: { element: 'b4', probe: 'f2' }, units: 'US' };
const back = ownBackOf(tried, 'v1', imp);
assert.equal(back.v1Heat, 'gasburner', 'no kept answers: the heat from the import (his Abenaki HLT, Gas)');
assert.equal(back.v1Skynet, true, 'and its Skynet Control?');
assert.equal(ownBackOf({ ...tried, v1OwnKeep: { Heat: 'bottom', Size: null, Skynet: null, Parts: { element: 'b4' } } }, 'v1', imp).v1Heat, 'bottom', 'set by hand first');
assert.equal(ownBackOf({ ...tried, v1OwnKeep: { Heat: null, Size: null, Skynet: null, Parts: { element: 'b4', probe: 'f2' } } }, 'v1', imp).v1Parts.element, undefined, 'no element place on a gas vessel');
assert.equal(ownBackOf({ ...tried, potKind: 'new' }, 'v1', imp).v1Heat, null, 'no import: the usual start');
assert.ok(app.includes("else if (k === BIAB_OWN && !back) delete a[sk];"), 'Skynet Control? put back, not cleared');
assert.ok(app.includes("...(k === 'volume' ? { onchange: () => { if (offerOf() !== offer0) draw(); } } : {}),"), 'the kettles follow the Purported Volume box');

// Check the dimensions
assert.equal(VOL_CHECK_L, 2.5);
assert.equal(volCheckOf({ diameter: 14, vheight: 15.9, volume: 10 }, 'US'), null, '10.6 gal against 10: within 2.5 L');
assert.ok(volCheckOf({ diameter: 14, vheight: 16, volume: 10 }, 'US'), '10.66 gal: 2.51 L over');
assert.equal(volCheckOf({ diameter: 14, vheight: 20, volume: 10 }, 'US').text, 'The calculated Volume is 3.3 gallons more than the Purported Volume.');
assert.equal(volCheckOf({ diameter: 30, vheight: 40, volume: 35 }, 'Metric').text, 'The calculated Volume is 6.7 liters less than the Purported Volume.');
assert.equal(volCheckOf({ diameter: 14, vheight: 20 }, 'US'), null, 'no Purported Volume: not asked');
assert.equal(volCheckOf({ diameter: 50, vheight: 53.3, volume: 100 }, 'Metric'), null, '104.7 L against 100 L: within 5%, the larger slack');
assert.ok(volCheckOf({ diameter: 50, vheight: 54, volume: 100 }, 'Metric'), '106 L: over 5%');
const kept = sizeClean({ diameter: 14, vheight: 20, volume: 10, volOk: volKeyOf({ diameter: 14, vheight: 20, volume: 10 }) }, 'US');
assert.equal(kept.volOk, '14|20|10', 'Keep these dimensions is kept');
assert.equal(sizeClean({ diameter: 14, vheight: 21, volume: 10, volOk: '14|20|10' }, 'US').volOk, undefined, 'a number changed: asked again');
assert.ok(app.includes("askBig('Check the dimensions', chk.text, [['Go back and fix them', false, true], ['Keep these dimensions', true]])"), 'the large pop-up in the middle, never a block');
console.log('kettlepick tests passed');
