// The boil videos (Rule 7.28): node --no-warnings test/boilvideo.test.js
// OakBarn Brewery, 2026-12-18: "I want the ein zwei g'suffa mp4 to play at the start of boil taking most of the screen"; "And again
// at the end of the Boil".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js'; import { Engine } from '../lib/engine.js'; import { Hardware } from '../lib/hardware.js';
import { loadSample } from '../lib/samples.js';
import { BoilVideo, addBoilVideo, boilVideosOf } from '../lib/boilvideo.js';
import { playsAtBoil, SKYNET_BOIL_VIDEO } from '../public/videowidget.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
assert.ok(fs.existsSync(path.join(ROOT, 'media', SKYNET_BOIL_VIDEO)), 'Skynet\'s boil video ships');

// ---- when it plays: the boil timer starts, and the boil timer runs out ----
let now = 0, timerVal = 0, countdown = true, running = true;
const store = { config: { elements: [
  { name: 'wgt_VID_Start_BH', type: 'videoWidget', boilStart: true },
  { name: 'wgt_VID_End_BH', type: 'videoWidget', boilEnd: true },
  { name: 'wgt_VID_Both_BH', type: 'videoWidget', boilStart: true, boilEnd: true },
  { name: 'wgt_VID_Never_BH', type: 'videoWidget' }] },
  has: n => n === 'wgt_TMR_Step_BH', getProp: (n, p) => p === 'countdown' ? countdown : p === 'running' ? running : timerVal };
const played = [];
const bv = new BoilVideo({ store, clock: () => now, play: (names, when) => { played.push([when, names]); return names; } });
assert.deepEqual(boilVideosOf(store.config, 'start').map(e => e.name), ['wgt_VID_Start_BH', 'wgt_VID_Both_BH']);
assert.deepEqual(boilVideosOf(store.config, 'end').map(e => e.name), ['wgt_VID_End_BH', 'wgt_VID_Both_BH']);
assert.ok(!playsAtBoil({ type: 'alarm', boilStart: true }, 'start'), 'only a Video Widget');

timerVal = 3600;
bv.start({ timer: 'wgt_TMR_Step_BH', by: 'BrewDay_Flow' });
assert.deepEqual(played, [['start', ['wgt_VID_Start_BH', 'wgt_VID_Both_BH']]], 'the start of the boil plays the start videos');
bv.start({ timer: 'wgt_TMR_Step_BH' });
assert.equal(played.length, 1, 'the same boil does not play it twice (start_hop_alerts and the timer start)');
bv.check(); timerVal = 1; bv.check();
assert.equal(played.length, 1, 'not yet: time is left');
timerVal = 0; bv.check();
assert.deepEqual(played[1], ['end', ['wgt_VID_End_BH', 'wgt_VID_Both_BH']], 'the timer ran out: the end videos');
assert.equal(bv.run, null);
bv.stopped(); assert.equal(played.length, 2, 'stop_hop_alerts after the end plays nothing more');

// Stop (all off) in the middle of the boil: nothing plays, and the next boil starts fresh
timerVal = 3600; bv.start({ timer: 'wgt_TMR_Step_BH' }); bv.check(); timerVal = 1800; bv.check();
bv.stopped();
assert.equal(played.length, 3, 'stopped with time left: no end video');
assert.equal(bv.run, null);
timerVal = 3600; bv.start({ timer: 'wgt_TMR_Step_BH' }); assert.equal(played.length, 4, 'the next Brew Day plays it again');
bv.check(); timerVal = 0; bv.stopped(); assert.equal(played.at(-1)[0], 'end', 'the Boil Done step (stop_hop_alerts at 0) plays the end');

// a Brew Day stopped in the boil without stop_hop_alerts: the next boil is a new one and plays again
timerVal = 3600; bv.start({ timer: 'wgt_TMR_Step_BH' }); bv.check(); const n0 = played.length;
running = false; now += 10 * 60000; timerVal = 2000; bv.start({ timer: 'wgt_TMR_Step_BH' });
assert.equal(played.length, n0 + 1, 'a new boil after a stopped one plays the start again');
bv.cancel(); running = true; now = 0;

// a timer that counts up ends at the boil time; Skynet's own clock (no timer) ends after the boil minutes
countdown = false; timerVal = 0; bv.start({ timer: 'wgt_TMR_Step_BH', perMinute: 1, boilTime: 60 }); bv.check();
timerVal = 59; bv.check(); assert.equal(played.at(-1)[0], 'start');
timerVal = 60; bv.check(); assert.equal(played.at(-1)[0], 'end', 'up timer: 60 boil minutes at 1 second each');
now = 0; bv.start({ boilTime: 60 }); bv.check(); now = 59 * 60000; bv.check(); assert.equal(played.at(-1)[0], 'start');
now = 60 * 60000; bv.check(); assert.equal(played.at(-1)[0], 'end', 'no timer: Skynet\'s clock');
bv.cancel();

// ---- the 3 Vessel 1 Pump sample has it, and a Schema without it gets it once ----
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bvid'));
fs.mkdirSync(path.join(d, 'config')); fs.mkdirSync(path.join(d, 'scripts'));
fs.writeFileSync(path.join(d, 'config', 'brewery.json'), JSON.stringify({ title: 'x', mediaRoots: [path.join(ROOT, 'media')], chooseSample: true, elements: [] }));
const st = new Store(path.join(d, 'config', 'brewery.json'), path.join(d, 'data')); st.load();
const engine = new Engine(st, path.join(d, 'scripts'), { logNow() { }, scriptStarted() { } }); const hw = new Hardware(st);
engine.onRecipe = () => '';
loadSample(path.join(ROOT, 'samples', 'configs'), 'three-vessel-one-pump', { store: st, engine, hw }); hw.stop();
const NAME = 'wgt_VID_Ein~Zwei~Gsuffa_BH';
let v = st.config.elements.find(e => e.name === NAME);
assert.ok(v && v.path === SKYNET_BOIL_VIDEO && v.boilStart && v.boilEnd && v.bigScreen && v.workspace === 'Brew House', 'the sample has the boil video');
assert.deepEqual(addBoilVideo(st), [], 'the sample needs nothing added');

// a Schema saved before it: its Brew House gets the video once, not on top of anything
st.saveLayout({ workspaces: st.config.workspaces.map(w => { const { boilVideo, ...r } = w; return r; }), elements: st.config.elements.filter(e => e.name !== NAME) });
assert.deepEqual(addBoilVideo(st), [NAME], 'added to a loaded Schema');
v = st.config.elements.find(e => e.name === NAME);
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
assert.ok(!st.config.elements.some(e => e !== v && e.workspace === v.workspace && [e.x, e.y, e.w, e.h].every(Number.isFinite) && hit(v, e)), 'in a free place');
assert.ok(st.config.workspaces.find(w => w.name === 'Brew House').boilVideo, 'the Tab is marked');
assert.equal(st.getProp(NAME, 'active'), false, 'it waits for the boil');
// deleted by the brewer: not put back
st.saveLayout({ workspaces: st.config.workspaces, elements: st.config.elements.filter(e => e.name !== NAME) });
assert.deepEqual(addBoilVideo(st), [], 'a boil video the brewer deleted is not put back');

// the song first (OakBarn Brewery picked "Song first, hop sound waits"): while the boil video plays, the hop Alarm is On but silent
st.saveLayout({ workspaces: st.config.workspaces, elements: [...st.config.elements, { workspace: 'Brew House', name: NAME, type: 'videoWidget', x: 0, y: 0, w: 142, h: 80, path: SKYNET_BOIL_VIDEO, boilStart: true, boilEnd: true, bigScreen: true }] });
const ALM = 'wgt_ALM~HD_Hop~Alerts_BH';
assert.ok(st.get(ALM), 'the sample shows the hop alerts on an Alarm');
st.setProp(NAME, 'active', true, 'script'); st.holdSounds([NAME]);
st.setProp(ALM, 'active', true, 'script');
assert.equal(st.getProp(ALM, 'active'), true, 'the hop Alarm is On');
assert.equal(!!st.getProp(ALM, 'playing'), false, 'its sound waits for the song');
st.setProp(NAME, 'active', false, 'ui');      // the video ended (or a click)
assert.equal(st.getProp(ALM, 'playing'), true, 'then the hop Alarm sounds');
st.setProp(ALM, 'active', false, 'ui');
// held 60 seconds at the most (no screen open to end the video)
st.setProp(NAME, 'active', true, 'script'); st.holdSounds([NAME], 0.05); st.setProp(ALM, 'active', true, 'script');
assert.equal(!!st.getProp(ALM, 'playing'), false);
await new Promise(r => setTimeout(r, 150));
assert.equal(st.getProp(ALM, 'playing'), true, 'the hold runs out by itself');
st.setProp(ALM, 'active', false, 'ui'); st.setProp(NAME, 'active', false, 'ui');

console.log('boil video tests passed');
process.exit(0);
