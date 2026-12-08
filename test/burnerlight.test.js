// Lighting a gas burner (2026-12-07, Rule 2.75): the Igniter on with the gas, off 10 s later, then the Burner Lit Alarm active
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import { BurnerLight, LIGHT_MS } from '../lib/burnerlight.js';

const els = {
  Burner: { name: 'Burner', type: 'digitalOut', subtype: 'element', gasBurner: true, flameIgniter: 'Ign', litAlarm: 'Lit' },
  Ign: { name: 'Ign', type: 'digitalOut' }, Lit: { name: 'Lit', type: 'alarm', alarmClass: 'basic' }
};
const vals = {};
const store = Object.assign(new EventEmitter(), {
  get: n => els[n], setProp(n, p, v, src) { vals[`${n}.${p}`] = v; this.emit('change', n, p, v, src); }
});
let timers = [];
const bl = new BurnerLight({ store, setTimer: (f, ms) => { const t = { f, ms }; timers.push(t); return t; }, clearTimer: t => { timers = timers.filter(x => x !== t); } });
assert.equal(LIGHT_MS, 10000);
store.setProp('Burner', 'state', true, 'user');
assert.equal(vals['Ign.state'], true, 'the Igniter turns on with the gas');
assert.equal(timers.length, 1); assert.equal(timers[0].ms, 10000);
timers.shift().f();
assert.equal(vals['Ign.state'], false, 'the Igniter turns off at 10 s');
assert.equal(vals['Lit.active'], true, 'the Burner Lit Alarm goes active');
// turned off before 10 s: no alarm
vals['Lit.active'] = false;
store.setProp('Burner', 'state', false, 'user'); store.setProp('Burner', 'state', true, 'process');
assert.equal(timers.length, 1);
store.setProp('Burner', 'state', false, 'user');
assert.equal(timers.length, 0, 'turned off: the wait is cancelled'); assert.equal(vals['Ign.state'], false); assert.equal(vals['Lit.active'], false);
// every time it turns on, by a Process too
store.setProp('Burner', 'state', true, 'process'); timers.shift().f(); assert.equal(vals['Lit.active'], true);
// a Pilot Light: never turned on or off here, the alarm still comes
els.Ign.imageOff = 'Images/Skynet/Other_Equipment/Skynet_Burner_Pilot_Light_Off.svg'; vals['Ign.state'] = 'lit';
store.setProp('Burner', 'state', false, 'user'); store.setProp('Burner', 'state', true, 'user'); vals['Lit.active'] = false;
assert.equal(vals['Ign.state'], 'lit', 'a Pilot Light is left as it is'); timers.shift().f(); assert.equal(vals['Ign.state'], 'lit'); assert.equal(vals['Lit.active'], true);
void bl;

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
assert.match(srv, /new BurnerLight\(\{ store/, 'the Brain runs it');
assert.match(app, /if \(x\.k === 'burner'\) e\.litAlarm = burnerLitAlarm\(/, 'Save and Build all gives each burner its Burner Lit Alarm');
assert.match(app, /IGNITE_MS = 10000, FLAME_AT_MS = 8000/, 'the bolt 10 s, the flames from 8 s');
assert.match(app, /\n  else if \(item\.kind === 'pipe'\) deletePipe\(item\); else draft\.graphics = draft\.graphics\.filter\(g => g !== item\);/, 'Delete takes pipes, hoses, fittings and vessels off the Tab (not hidden in a comment)');
assert.match(app, /ovl = lit && !isGasBurner\(e\) &&/, 'a gas burner never draws its On Overlay: the flames show it is on');
assert.match(app, /const base = 'skn_ALM_' \+/, 'a Skynet alarm (skn_)');
assert.match(app, /if \(litOf\) return toast\(/, 'it can not be deleted alone');
assert.match(app, /!\(item\.litAlarm && e\.name === item\.litAlarm && e\.litFor === item\.name\)/, 'it goes with its Burner');
assert.match(app, /\['litAlarm', 'Burner Lit Alarm', 'sel', alarms/, 'picked in the burner\'s Properties');
console.log('burnerlight tests passed');
// 📋 Interview questions on a vessel and ☰ Menu > 🔨 Add Vessel (2026-12-07, Rule 19.13 item 12)
assert.match(app, /propsQuestions\(item\);/, 'every vessel Properties gets the 📋 Interview questions button');
assert.match(app, /function vesselRebuild\(g, w, t\)/, 'the vessel is built again from the answers');
assert.match(app, /unlockJoins\(\[\.\.\.goes, \.\.\.goneEls\]/, 'every pipe joined to it lets go (Fritz: "release all pipe joins")');
assert.match(app, /\[k \+ '_pin'\]: dv\.channel \?\? ''/, 'its Devices go back on the same Port');
assert.match(app, /item\('🔨 Add Vessel', guard\(menuAddVessel\)/, '☰ Menu > 🔨 Add Vessel');

// Beer money pop-up: "Already donated" became Become a Patron (Rule 12.3)
const idx = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
assert.match(idx, /<button id="donateDone">Become a Patron<\/button>/, 'Beer money pop-up has Become a Patron');
assert.doesNotMatch(idx, /Already donated|donateSettings|fritz\.range/, 'no Already donated, no Beer money settings on Settings');
assert.match(app, /\$\('#donateGo'\)\.onclick = \(\) => \{ openLink\(d\.link\); close\(d\.donatedDays\)/, 'Buy Fritz a beer: gone for 180 days');
assert.match(app, /if \(S\.patron\?\.active\) return;/, 'a Patron never sees it');
assert.match(app, /\$\('#donateDone'\)\.onclick = \(\) => \{ openLink\(PATRON_PAGE\)/, 'Become a Patron opens the Patron page');
// Buy Fritz a beer goes to OakBarn Brewery's PayPal Donate button (hosted_button_id, no email in the link)
const { DONATE_LINK } = await import('../lib/donation.js');
assert.match(app, /const list = \$\('#menuList'\); list\.innerHTML = '';\n  \/\/[^\n]*\n  list\.append\(h\('button'[^\n]*openLink\(S\.donateLink\)/, '🍺 Buy Fritz a beer heads the ☰ Menu');
assert.equal(DONATE_LINK, 'https://www.paypal.com/donate/?hosted_button_id=P89REAV28LFF6');
// Rebuild of the 3 Vessel Mash tun (2026-12-07): Units turn the lengths, start on the Default Units; chains sized by the Tab's fittings; readouts sample size
assert.match(app, /function potUnitsTurn\(w\)/, 'a Units change turns Height and Diameter');
assert.match(app, /w\._u = w\.units; w\.units = showUnits\(\);/, 'the questions start in the Default settings Units');
assert.match(app, /const W = chainBase\(g\), EL = /, 'the Sparge Return chain is sized from the fittings on its Tab');
assert.match(app, /const lk = VB_LOOK\[x\.vpKind === 'element' \? 'element' : 'probe'\]; x\.w = lk\.w; x\.h = lk\.h; continue;/, 'a fitted Build keeps the readouts at the sample size');
// a Gas Burner Valve has no Overlay row (2026-12-07): its Toggle and Database and .API stay
assert.match(app, /const MBV_TOGGLE_OVERLAY = \(it, x = \{\}\) => it\?\.gasValve \? noOverlayRows\(/, 'no Overlay in its Add box');
assert.match(app, /if \(isGasBurner\(it\) \|\| it\?\.gasValve\) list = list\.flatMap\(f => Array\.isArray\(f\) && f\[0\] === 'imageOverlay' \? noOverlayRows\(f\) : \[f\]\);/, 'no Overlay in its Properties');
