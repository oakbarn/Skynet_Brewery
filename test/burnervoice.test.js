// A Gas Burner Valve's Burner Voice Command (OakBarn Brewery, 2026-12-06: "Turn on Brew Kettle Burner would open the gas valve and
// ignitor if required"):  node test/burnervoice.test.js
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Store } from '../lib/store.js'; import { MqttBridge } from '../lib/mqtt.js';
import { elemProbesResolve } from '../public/setupinterview.js';
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'burner'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [
  { name: 'GV', type: 'digitalOut', device: 'SIM', api: 'getput', label: 'Brew Kettle Gas Valve', gasValve: 'solenoid', burnerVoice: 'Brew Kettle Burner', flameIgniter: 'IG' },
  { name: 'IG', type: 'digitalOut', device: 'SIM', api: 'getput', label: 'Brew Kettle Igniter' },
  { name: 'GV3', type: 'digitalOut', device: 'SIM', api: 'getput', gasValve: 'solenoid', burnerVoice: 'Fryer Burner', flameIgniter: 'IG3' },
  { name: 'IG3', type: 'digitalOut', device: 'SIM' },
  { name: 'GV2', type: 'digitalOut', device: 'SIM', api: 'getput', gasValve: 'standingPilot', burnerVoice: 'HLT Burner' },
  { name: 'GV4', type: 'digitalOut', device: 'SIM', api: 'getput', gasValve: 'solenoid', burnerVoice: 'Mash Burner', flameIgniter: 'IG4' },
  { name: 'IG4', type: 'digitalOut', device: 'SIM', igniter: 'flat', igniterLook: 'integrated', burnerOf: 'GV4' },
  { name: 'GV5', type: 'digitalOut', device: 'SIM', api: 'get', gasValve: 'solenoid', burnerVoice: 'Wok Burner', flameIgniter: 'IG5' },
  { name: 'IG5', type: 'digitalOut', device: 'SIM', igniter: 'flat', igniterLook: 'integrated', burnerOf: 'GV5' }] }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const engine = Object.assign(new EventEmitter(), { running: new Map(), print() { }, exists: () => true, stopAll() { }, start() { } });
const b = new MqttBridge(store, engine); const said = []; b._say = m => said.push(m);
const cfgs = b.discoveryConfigs(), burner = cfgs.find(([, x]) => x.default_entity_id === 'switch.brewpanel_gv_burner');      // its unique_id is from the hidden key (Rule 3.2)
assert.ok(burner && burner[0] === 'switch' && burner[1].name === 'Brew Kettle Burner' && burner[1].command_topic === 'brewpanel/cmd/burner/GV', 'a Burner switch for Home Assistant');
await b._message('brewpanel/cmd/burner/GV', 'ON');
assert.equal(store.getProp('IG', 'state'), true, 'the Igniter on'); assert.equal(store.getProp('GV', 'state'), true, 'the gas open');
await b._message('brewpanel/cmd/burner/GV', 'OFF');
assert.equal(store.getProp('GV', 'state'), false); assert.equal(store.getProp('IG', 'state'), false, 'both off');
await b._message('brewpanel/cmd/burner/GV2', 'ON');
assert.equal(store.getProp('GV2', 'state'), true, 'no Igniter: the gas valve alone');
// an Igniter outside programs may not change (its .API): nothing is turned on, the gas stays closed (Rule 6.14)
await b._message('brewpanel/cmd/burner/GV3', 'ON');
assert.equal(store.getProp('GV3', 'state'), false); assert.match(said.at(-1), /Fryer Burner: Igniter/);
// a built-in Igniter (on its Burner, Rule 2.75) follows its Gas Valve's .API (OakBarn Brewery, 2026-12-12: "Brew Kettle burner does not work on voice")
await b._message('brewpanel/cmd/burner/GV4', 'ON');
assert.equal(store.getProp('IG4', 'state'), true, 'the built-in Igniter on'); assert.equal(store.getProp('GV4', 'state'), true, 'the gas open');
await b._message('brewpanel/cmd/burner/GV4', 'OFF');
assert.equal(store.getProp('GV4', 'state'), false); assert.equal(store.getProp('IG4', 'state'), false, 'both off');
// a Gas Valve that is Read only: nothing is turned on, not even its built-in Igniter
await b._message('brewpanel/cmd/burner/GV5', 'ON');
assert.equal(store.getProp('GV5', 'state'), false); assert.equal(store.getProp('IG5', 'state'), false); assert.match(said.at(-1), /GV5/);
// the interview: a Gas Burner Valve goes with its vessel's Igniter
const list = [{ id: 'v3_burner', t: 'v3', k: 'burner', kind: 'valve' }, { id: 'v3_igniter', t: 'v3', k: 'igniter', kind: 'out' }];
const devs = elemProbesResolve({ v3_burner: { name: 'GV' }, v3_igniter: { name: 'IG' } }, list);
assert.equal(devs.v3_burner.flameIgniter, 'IG');
// the Panel: Label "<vessel> Gas Valve", Burner Voice Command "<vessel> Burner", on its Add box and its Properties
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /x\.k === 'burner' \? 'Gas Valve' : x\.k === 'igniter' \? 'Igniter'/);
assert.match(app, /if \(own && x\.k === 'burner'\) e\.burnerVoice = `\$\{own\} Burner`;/);
assert.match(app, /\.\.\.\(e\.gasValve \? \[\['burnerVoice', 'Burner Voice Command'/);
assert.match(app, /isGasBurner\(it\) \|\| it\.gasValve \? flameFields\(it\)/);
console.log('burner voice tests passed');
