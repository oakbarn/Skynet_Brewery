// Lighting a gas burner (2026-12-07, Rule 2.75): the Igniter on with the gas, off 10 s later, then the Burner Lit Alarm active
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import { BurnerLight, LIGHT_MS } from '../lib/burnerlight.js';

const els = {
  Burner: { name: 'Burner', type: 'digitalOut', subtype: 'valve', gasValve: 'solenoid', typeCode: 'Valve_Sgas', burnerKind: 'separate', ignition: 'elec', flameIgniter: 'Ign', litAlarm: 'Lit' },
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
assert.match(app, /if \(x\.k === 'burner'\) \{ const al = burnerLitAlarm\(e, wsT, [^\n]*, u\.g\); e\.litAlarm = al\.name;/, 'Save and Build all gives each burner its Burner Lit Alarm, on its own vessel');
// on its own vessel, under the vessel's readouts (OakBarn Brewery, 2026-12-21, his Build Tab markup)
assert.match(app, /for \(const \[al, g\] of onVessel\) Object\.assign\(al, litAlarmSpot\(g, al\.workspace/, 'each Burner Lit Alarm is put on its vessel once the readouts are in place');
// a gas burner lit and turned by hand is drawn as a Burner under its vessel, its flames on when ON
assert.match(app, /if \(t\[0\] !== 'f' && gas && !u\.burner\) \{[^\n]*\n\s*Object\.assign\(w, \{ imageOff: BURNER_OFF, imageOn: BURNER_ON/, 'a hand gas burner is a Burner picture with flames when ON');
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
assert.match(app, /\$\('#donateGo'\)\.onclick = \(\) => \{ openLink\(d\.link\); close\(d\.donatedDays\)/, 'Buy Fritz a beer: gone for 60 days');
assert.match(app, /if \(S\.patron\?\.active\) return;/, 'a Patron never sees it');
assert.match(app, /\$\('#donateDone'\)\.onclick = \(\) => \{ openLink\(PATRON_PAGE\)/, 'Become a Patron opens the Patron page');
// Buy Fritz a beer goes to OakBarn Brewery's PayPal Donate button (hosted_button_id, no email in the link)
const { DONATE_LINK } = await import('../lib/donation.js');
assert.match(app, /const list = \$\('#menuList'\); list\.innerHTML = '';\n  \/\/[^\n]*\n  list\.append\(h\('button'[^\n]*openLink\(S\.donateLink\)/, '🍺 Buy Fritz a beer heads the ☰ Menu');
assert.equal(DONATE_LINK, 'https://www.paypal.com/donate/?hosted_button_id=RHJHUA657P7X4');
// Rebuild of the 3 Vessel Mash tun (2026-12-07): Units turn the lengths, start on the Default Units; chains sized by the Tab's fittings; readouts sample size
assert.match(app, /function potUnitsTurn\(w\)/, 'a Units change turns Height and Diameter');
assert.match(app, /w\._u = w\.units; w\.units = showUnits\(\);/, 'the questions start in the Default settings Units');
assert.match(app, /const W = chainBase\(g\), EL = /, 'the Sparge Return chain is sized from the fittings on its Tab');
assert.match(app, /const lk = VB_LOOK\[x\.vpKind === 'element' \? 'element' : 'probe'\]; keepRd\.push\(/, 'a fitted Build keeps the readouts at the sample size');
assert.match(app, /const w = Math\.round\(Math\.min\(lk\.w, Math\.max\(vw, room\)\)\), h = w === lk\.w \? lk\.h :/, 'the sample size when there is room, never over the next vessel (2026-12-31)');
// a Gas Burner Valve has no Overlay row (2026-12-07): its Toggle and Database and .API stay
assert.match(app, /const MBV_TOGGLE_OVERLAY = \(it, x = \{\}\) => it\?\.gasValve \? noOverlayRows\(/, 'no Overlay in its Add box');
assert.match(app, /if \(isGasBurner\(it\) \|\| it\?\.gasValve \|\| it\?\.igniter\) list = list\.flatMap\(f => Array\.isArray\(f\) && f\[0\] === 'imageOverlay' \? noOverlayRows\(f\) : \[f\]\);/, 'no Overlay in its Properties');
// the Igniter's box (2026-12-08, his Gas Burner Valve PDF): Overlay Type and Overlay; Stand Alone pictures; Width and Height only Stand Alone
assert.match(app, /const IGNITER_LOOKS = \[\['integrated', 'Integrated'\], \['standalone', 'Stand Alone'\]\];/);
assert.match(app, /const IGNITER_GLOWS = \[\['orange', 'Orange Glow'\], \['bolt', 'Small Flashing Lightning Bolt'\], \['red', 'Red Glow'\], \['yellow', 'Yellow Glow'\]\];/);
assert.match(app, /c\?\.classList\.toggle\('igHide', !alone\)/, 'Width and Height only when Stand Alone');
assert.match(app, /if \(k === 'igniter'\) setTimeout\(\(\) => oks\[0\]\?\.focus\(\), 0\);/, 'Igniter Type, then Save');
assert.match(app, /const burnerOfIg = \(e, els = L\(\)\.elements\) => e\?\.burnerOf && !igniterAlone\(e\)/, 'a Stand Alone igniter is not drawn on its Burner');
for (const f of ['Flat_Plate_Off', 'Flat_Plate_On', 'Pilot_Off', 'Pilot_On']) assert.ok(fs.existsSync(new URL(`../media/Images/Skynet/Other_Equipment/Skynet_Igniter_${f}.svg`, import.meta.url)), f);

// the Igniter's On Time (2026-12-10: "on for 10 seconds (settable)"): its own, else the Default settings', else 10 s
{
  const e2 = { B: { name: 'B', type: 'digitalOut', gasValve: 'solenoid', typeCode: 'Valve_E', flameIgniter: 'I' }, I: { name: 'I', type: 'digitalOut', igniter: 'flat' } };
  const st = Object.assign(new EventEmitter(), { get: n => e2[n], setProp(n, p, v) { this.emit('change', n, p, v); } });
  let tt = [], defs = {};
  new BurnerLight({ store: st, defaults: () => defs, setTimer: (f, ms) => { const t = { f, ms }; tt.push(t); return t; }, clearTimer: t => { tt = tt.filter(x => x !== t); } });
  st.setProp('B', 'state', true); assert.equal(tt.length, 1, 'any Gas Valve is a burner, even DO@Valve_E'); assert.equal(tt[0].ms, 10000);
  st.setProp('B', 'state', false); defs = { igniterSec: 6 }; st.setProp('B', 'state', true); assert.equal(tt[0].ms, 6000, 'the Default settings On Time');
  st.setProp('B', 'state', false); e2.I.igniterSec = 15; st.setProp('B', 'state', true); assert.equal(tt[0].ms, 15000, 'its own On Time');
  assert.match(srv, /new BurnerLight\(\{ store, defaults: \(\) => store\.config\.brewDefaults/);
}

// how each burner shows it is being lit (OakBarn Brewery, 2026-12-29): standing Pilot = Gas flowing note and flames at 1 s; Electronic =
// orange glow at the burner's center; auto Pilot = big pilot flame with Pilot valve open, then small
assert.match(app, /const PILOT_FLAME_MS = 1000, GAS_NOTE_MS = 4000, PILOT_BIG_MS = 5000;/);
assert.match(app, /burnerNote\(n, pilot && left > 0 \? 'Gas flowing' : ''\);/);
assert.match(app, /flameAt = pilot \? PILOT_FLAME_MS : FLAME_AT_MS/);
assert.match(app, /h\('div', \{ class: 'igniteBolt igniteGlow', 'aria-hidden': 'true' \}\)/);
assert.match(app, /igniter: 'flat', igniterLook: 'integrated', igniterGlow: 'orange'/, 'a new Igniter starts on the Orange Glow');
const css2 = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
assert.match(css2, /\.el > \.igniteGlow \{ left: 50%; top: 50%; width: 26%;/, 'a good size glow at the center');
assert.match(css2, /\.el > \.burnerIg\.pilot\.big \{ width: max\(26px, 16%\); \}/);
console.log('burner lighting looks ok');
// the auto Pilot's "Pilot valve open" note is not wiped by the burner's own lighting (found in Simulation 2026-12-29: the note never showed)
assert.match(app, /s\.classList\.toggle\('big', big\); n\._pilotNote = big; burnerNote\(n, big \? 'Pilot valve open' : ''\);/);
assert.match(app, /if \(!n\._pilotNote\) burnerNote\(n, pilot && left > 0 \? 'Gas flowing' : ''\);/);
assert.match(app, /if \(gas && !n\._pilotNote\) burnerNote\(n, ''\); return img; \}/);
console.log('auto pilot note ok');
