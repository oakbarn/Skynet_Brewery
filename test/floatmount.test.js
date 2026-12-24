// Fixed or Movable floats (Rule 6.59, Help 266): node --no-warnings test/floatmount.test.js
// OakBarn Brewery, 2026-12-24: "A float can be on a vessel or movable. It could have an Attribute of Movable or Fixed, and if fixed, the vessel".
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js'; import { Engine, compile } from '../lib/engine.js';
import { expand } from '../lib/brewprocess.js';
import { isFloat, floatMount, isMovableFloat, floatVesselId, floatVesselChoices, FLOAT_MOUNTS } from '../public/floatmount.js';
import { PART_PAGES, guessPartDetails, cleanPartDetails } from '../public/importer/connect.js';
import { portsFromFile, importHints, importPortsClean } from '../public/importports.js';

// --- what a float is, and Fixed or Movable
{
  assert.deepEqual(FLOAT_MOUNTS.map(([k]) => k), ['fixed', 'movable']);
  assert.ok(isFloat({ type: 'digitalIn', typeCode: 'Float', name: 'DI_X' }), 'Type ID Float');
  assert.ok(isFloat({ type: 'digitalIn', name: 'SPARGE_FLOAT_SW' }), 'float in its name');
  assert.ok(!isFloat({ type: 'digitalIn', name: 'Door' }) && !isFloat({ type: 'digitalOut', name: 'Float' }));
  assert.equal(floatMount({ type: 'digitalIn', typeCode: 'Float' }), 'fixed', 'nothing set: Fixed');
  assert.equal(floatMount({ type: 'digitalIn', typeCode: 'Float', floatMount: 'movable' }), 'movable');
  assert.equal(floatMount({ type: 'digitalIn', typeCode: 'Float', floatMount: 'movable', integratedIn: 'v1' }), 'fixed', 'built in: always Fixed');
  assert.ok(isMovableFloat({ type: 'digitalIn', typeCode: 'Float', floatMount: 'movable' }));
  assert.equal(floatVesselId({ type: 'digitalIn', typeCode: 'Float', floatVessel: 'g7' }), 'g7');
  assert.equal(floatVesselId({ type: 'digitalIn', typeCode: 'Float', floatVessel: 'g7', floatMount: 'movable' }), '', 'Movable: on no vessel');
  assert.equal(floatVesselId({ type: 'digitalIn', typeCode: 'Float', integratedIn: 'v1' }), 'v1');
  assert.deepEqual(floatVesselChoices([{ kind: 'vessel', id: 'a', label: 'Mash Tun' }, { kind: 'vessel', id: 'b', vesselType: 'bfit' }, { kind: 'pipe', id: 'c' }]), [['a', 'Mash Tun']]);
}

// --- the Importer's Floats page: Fixed or Movable, starting Fixed
{
  const page = PART_PAGES.find(p => p.kind === 'float');
  assert.deepEqual(page.fields.map(f => f.k), ['contact', 'mount']);
  assert.equal(guessPartDetails({ type: 'digitalIn', bru: { name: 'SPARGE FLOAT SW' } }, 'float').mount, 'fixed');
  assert.equal(cleanPartDetails('float', { contact: 'no', mount: 'movable' }).mount, 'movable');
  assert.equal(cleanPartDetails('float', { mount: 'wobbly' }).mount, undefined);
}

// --- the Setup Interview: a Movable float gives no vessel hint
{
  const file = { schema: { devices: [{ name: 'Mega', type: 'mega' }], elements: [
    { name: 'DI_Float_1', type: 'digitalIn', device: 'Mega', channel: '30', bru: { name: 'SPARGE FLOAT SW' }, floatMount: 'movable' },
    { name: 'DI_Float_2', type: 'digitalIn', device: 'Mega', channel: '31', bru: { name: 'HLT FLOAT' } }] } };
  const ip = importPortsClean(portsFromFile(file));
  assert.ok(ip.items.find(it => it.port === '30').movable, 'the item says Movable');
  assert.deepEqual(importHints(ip).float, ['HLT FLOAT'], 'only the Fixed float is offered on a vessel');
}

// --- .movable in a Process (read only), and the fly sparge ask
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'skfm-'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ elements: [
  { name: 'SF', type: 'digitalIn', typeCode: 'Float', floatMount: 'movable' }, { name: 'GF', type: 'digitalIn', typeCode: 'Float' },
  { name: 'SP', type: 'digitalOut', subtype: 'valve' }, { name: 'WP', type: 'digitalOut', subtype: 'pump' }] }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
assert.equal(store.getProp('SF', 'movable'), true);
assert.equal(store.getProp('GF', 'movable'), false);
assert.throws(() => store.setProp('SF', 'movable', false, 'process'), /read only/);
const tpl = fs.readFileSync('templates/process/Mash/Skynet_Mash.txt', 'utf8');
const t = expand(tpl, { Sparge_Pump: 'SP', Sparge_Float: 'SF', Wort_Pump: 'WP', Grant_Float: 'GF' });
assert.deepEqual(compile(t).errors, []);
assert.match(t, /if SF\.movable == true\n\s+ask "Put the float SF in the Mash Tun/);
assert.match(t, /if GF\.movable == true\n\s+ask "Put the float GF in the Wort Grant/);
assert.ok(!/\.movable/.test(expand(tpl, { Sparge_Pump: 'SP', Wort_Pump: 'WP' })), 'no float picked: nothing asked');
fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
const eng = new Engine(store, path.join(d, 'scripts'), { logNow() {} });
assert.deepEqual(eng.check('if SF.movable == true\n  print "move it"\nendif\n').errors, []);
const out = []; eng.on('print', p => out.push(String(p.text)));
fs.writeFileSync(path.join(d, 'scripts', 'fm.txt'), 'if SF.movable == true\n  print "SF moves"\nendif\nif GF.movable == true\n  print "GF moves"\nendif\nprint "end"\n');
eng.start('fm'); await new Promise(r => setTimeout(r, 300));
assert.deepEqual(out, ['SF moves', 'end'], 'only the Movable float is asked about');
eng.stopAll?.();
console.log('floatmount: all passed');
process.exit(0);
