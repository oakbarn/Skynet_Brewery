// Active Low on an output (a relay board that switches ON with LOW; High = On is the standard, Rule 6.53) and the board's own
// "all Off" (OakBarn Brewery's other thread, 2026-12-22: the boards' all Off drove every output to the plain Off level, so an
// Active Low Device turned ON when the Brain was lost or the board started). The Brain now tells each output pin's Invert (CFG INV <pin> <0|1>); every board program keeps it and its all
// Off writes each pin's real Off level. A Mega pin the Brain never set up stays an input (high impedance) at start-up.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Store } from '../lib/store.js';
import { Hardware } from '../lib/hardware.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'inv-'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({ devices: [{ name: 'E', board: 'esp32', connection: 'esp32', host: '1.2.3.4' }], elements: [
  { name: 'SSR_1', type: 'digitalOut', device: 'E', channel: 25, activeLow: true },
  { name: 'Relay_1', type: 'digitalOut', device: 'E', channel: 26 },
  { name: 'Valve_1', type: 'digitalOut', subtype: 'valve', device: 'E', channel: 27, dualThrow: true, dualThrowChannel: 32, activeLow: true },
  { name: 'Probe', type: 'temperature', device: 'E', probe: '28AA' },
] }));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const hw = new Hardware(store), sent = [], dev = { name: 'E', cfg: store.config.devices[0], send: l => sent.push(l), status: 'connected' };
hw.devices.set('E', dev); hw.probesSeen.set('E', {});
hw._resendOutputs(dev);
const inv = sent.filter(l => l.startsWith('CFG INV'));
assert.ok(inv.includes('CFG INV 25 1') && inv.includes('CFG INV 26 0') && inv.includes('CFG INV 27 1'), inv.join(' | '));
assert.ok(sent.indexOf('CFG INV 25 1') < sent.findIndex(l => l.startsWith('DO 25')), 'told before its first DO');
// the programs: High = On on every board (Rule 6.53)
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'firmware');
const esp = fs.readFileSync(path.join(root, 'ESP32_Skynet', 'ESP32_Skynet.cpp'), 'utf8');
assert.match(esp, /if \(outs & BIT\(p\)\) writeOut\(p, inv & BIT\(p\)\);/, 'ESP32 all Off: each pin\'s real Off level');
assert.match(esp, /prefs\.putULong64\("inv", inv\)/); assert.match(esp, /inv = prefs\.getULong64\("inv", 0\)/);
assert.match(esp, /void writeOut\(int p, bool on\) \{ digitalWrite\(p, on \? HIGH : LOW\); \}/, 'ESP32: On = HIGH');
const mega = fs.readFileSync(path.join(root, 'Mega_BrewPanel', 'Mega_BrewPanel.ino'), 'utf8');
assert.match(mega, /digitalWrite\(pin, on \? HIGH : LOW\)/, 'Mega: On = HIGH');
assert.match(mega, /if \(isOutput\(OUTPUT_PINS\[i\]\) && told\(OUTPUT_PINS\[i\]\)\) outOff\(OUTPUT_PINS\[i\]\);/, 'Mega all Off');
assert.match(mega, /EEPROM\.read\(32\) != 0x5A/, 'a new Mega starts with no pin told');
// the Pi program, run for real with its fake pins
const py = spawnSync('python3', ['--version']);
if (py.status === 0) {
  const code = `
import importlib.util, sys, tempfile
spec = importlib.util.spec_from_file_location('pi', sys.argv[1]); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
m.HERE = tempfile.mkdtemp()
s = dict(m.DEFAULTS); s['pins'] = None
p = m.FakePins(); b = m.Board(s, p, fake=True)
b.inv.add(17); b.do(17, False); b.do(22, False)
b.do(17, True); b.do(22, True)
b.all_off()
print(p.levels[17], p.levels[22])
b._save(); b2 = m.Board(s, m.FakePins(), fake=True); print(sorted(b2.inv), b2.pins.levels[17])
`;
  const r = spawnSync('python3', ['-I', '-c', code, path.join(root, 'Pi_GPIO', 'skynet_pi_gpio.py')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const [l1, l2] = r.stdout.trim().split('\n');
  assert.equal(l1, '1 0', 'Pi all Off: the Active Low pin goes HIGH (its Off), the plain one LOW');
  assert.equal(l2, '[17] 1', 'kept in pins.json: at start-up the inverted pin is set to its Off level');
}
console.log('invert ok');
