// The fermentor hold (Rule 6.3, its Fermentation exception; OakBarn Brewery, 2026-12-24: ESP32 and ESP8266 "continue with last until
// reconnected", also after a power cut): the Brain's CFG HOLD lines (lib/fermhold.js) and both firmwares.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { holdLines, holdOf, rawF, holdsFermentor } from '../lib/fermhold.js';

const els = {
  FV1: { name: 'FV1', type: 'fermentor', input: 'FV1_Temp', heat: 'FV1_Heat', cool: 'FV1_Cool' },
  FV1_Temp: { name: 'FV1_Temp', type: 'temperature', sensor: 'ds18b20', device: 'ESP_A', probe: '28ff1a2b3c4d5e6f', offset: -1 },
  FV1_Heat: { name: 'FV1_Heat', type: 'digitalOut', device: 'ESP_A', channel: 'GPIO 25' },
  FV1_Cool: { name: 'FV1_Cool', type: 'digitalOut', device: 'ESP_A', channel: '26' },
};
const props = { FV1: { state: true, target: 68, heatoffset: 1, cooloffset: 1.5, heatdelay: 60, cooldelay: 300, changeover: 600, heatminrun: 30, coolminrun: 120, mode: 'Auto' } };
const store = { get: n => els[n], list: () => Object.values(els), getProp: (n, k) => props[n]?.[k], config: { probes: [] } };
const dev = { name: 'ESP_A', cfg: { name: 'ESP_A', board: 'esp32' } };

assert.ok(holdsFermentor('esp32') && holdsFermentor('esp32c6') && holdsFermentor('esp8266'));
assert.ok(!holdsFermentor('mega') && !holdsFermentor('featherM0') && !holdsFermentor('pi'), 'ESP32 and ESP8266 only (Rule 6.3)');
assert.ok(Math.abs(rawF(els.FV1_Temp, 68) - 69) < 0.01, 'the probe Offset is taken out: shown 68 = raw 69 °F');

let l = holdLines(store, dev);
assert.equal(l.length, 4);
assert.equal(l[0], 'CFG HOLD 0 4 28FF1A2B3C4D5E6F 25 26 690 680 705 60 300 600 30 120 0');
assert.deepEqual(l.slice(1), ['CFG HOLD 1 OFF', 'CFG HOLD 2 OFF', 'CFG HOLD 3 OFF']);
assert.deepEqual(holdLines(store, { name: 'ESP_A', cfg: { name: 'ESP_A', board: 'mega' } }), [], 'a Mega is never sent a hold');

props.FV1.mode = 'Cool'; assert.match(holdLines(store, dev)[0], /^CFG HOLD 0 4 \S+ -1 26 /, 'Mode Cool: no heat side');
props.FV1.mode = 'Auto';
els.FV1_Heat.device = 'MEGA_1'; assert.match(holdOf(store, els.FV1, dev).why, /another Interface/, 'everything must be on the one board');
els.FV1_Heat.device = 'ESP_A';
props.FV1.state = false; assert.equal(holdLines(store, dev)[0], 'CFG HOLD 0 OFF', 'a Fermentor turned Off ends its hold (a plain Off wins)');
props.FV1.state = true;
els.FV1_Heat.futureUse = true; assert.match(holdLines(store, dev)[0], / -1 26 /, 'Future Use side never switched'); delete els.FV1_Heat.futureUse;

for (const [f, ver] of [['../firmware/ESP32_Skynet/ESP32_Skynet.cpp', 'esp32-1.4'], ['../firmware/Skynet_Board/Skynet_Board.cpp', 'esp8266-1.1']]) {
  const fw = fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  const [pre, min] = ver.split('-1.'), have = new RegExp(`"${pre}-1\\.(\\d+)"`).exec(fw);
  assert.ok(have && +have[1] >= +min, `${ver} or later`);      // the hold came in this version; later ones keep it
  assert.match(fw, /kind == "HOLD"/);
  assert.match(fw, /watchdog: no messages, all outputs OFF"\); holdStart\(\);/, 'the hold starts when the Brain goes quiet');
  assert.match(fw, /watchdogTripped = false; holdStop\(\);/, 'and ends at the first word from the Brain');
  assert.match(fw, /holdLoad\(\);/, 'kept in flash: picked up after a power cut');
  assert.match(fw, /hrun\[i\] = \{false, false, false, false, 0, now, 0, now\}/, 'each side waits its On delay first');
}
const sb = fs.readFileSync(new URL('../firmware/Skynet_Board/Skynet_Board.cpp', import.meta.url), 'utf8');
assert.match(sb, /only an ESP8266 or an ESP32 holds a fermentor/, 'the Mega, Grand Central and Feather M0 refuse it');
console.log('fermhold ok');
// the log after the board's own power cut, and the ESP8266's log (OakBarn Brewery, 2026-12-24: "The real issue in my mind is the log")
for (const f of ['../firmware/ESP32_Skynet/ESP32_Skynet.cpp', '../firmware/Skynet_Board/Skynet_Board.cpp']) {
  const fw = fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.match(fw, /owRestore\(\)\) \{ logging = true;/, 'the saved 1-Wire pins are read again when the Brain is away');
  assert.match(fw, /owDropRest\(\); nOwNew = 0; owListSave\(\);/, 'a set-up from the Brain replaces them');
}
assert.match(sb, /if \(cmd == "LOG\?"\) \{ sendLog\(\); return; \}/, 'the ESP8266 sends its log');
assert.match(sb, /#include <LittleFS\.h>/);
console.log('fermhold log ok');
// safety (coordinator check, 2026-12-24): an Off reaches the board's flash and is confirmed; a bad reading turns both sides Off;
// never both sides On
{
  const { Hardware } = await import('../lib/hardware.js');
  const sentL = [], d = { name: 'ESP_A', cfg: dev.cfg, status: 'connected', send: l => sentL.push(l) };
  const hw = { store, _holdSend: Hardware.prototype._holdSend };
  hw._holdSend(d, true);
  assert.equal(sentL.length, 4);
  hw._holdSend(d); assert.equal(sentL.length, 4, 'not answered yet, but not sent again within 15 s');
  d.holdAt = d.holdAt.map(t => t - 16000); hw._holdSend(d); assert.equal(sentL.length, 8, 'an unanswered line is sent again');
  d.holdAck = [...d.holdSent]; d.holdAt = d.holdAt.map(t => t - 16000); hw._holdSend(d); assert.equal(sentL.length, 8, 'answered: not sent again');
  props.FV1.state = false; hw._holdSend(d); assert.equal(sentL.at(-1), 'CFG HOLD 0 OFF', 'Emergency Off / Fermentor Off: OFF at once');
  props.FV1.state = true;
}
const hwSrc = fs.readFileSync(new URL('../lib/hardware.js', import.meta.url), 'utf8');
assert.match(hwSrc, /type === FERM_TYPE\) \{\n\s+for \(const d of this\.devices\.values\(\)\) this\._holdSend\(d\)/, 'a Fermentor change is sent at once');
assert.match(hwSrc, /case 'HOLD':[\s\S]{0,300}dev\.holdAck\[i\] = l/, 'the board\'s HOLD <slot> SET | OFF answer is kept');
for (const f of ['../firmware/ESP32_Skynet/ESP32_Skynet.cpp', '../firmware/Skynet_Board/Skynet_Board.cpp']) {
  const fw = fs.readFileSync(new URL(f, import.meta.url), 'utf8');
  assert.match(fw, /if \(f < -40 \|\| f > 150\) \{ holdOutputs\(i, false, false\); continue; \}/, 'unplugged or nonsense: both Off');
  assert.match(fw, /if \(!hh && !cc && !r\.h && !r\.c\) \{/, 'a side starts only when both are Off');
  assert.match(fw, /\}\s*\n\s*else if \(h\.cool >= 0 && pv >= h\.cAt\)/, 'and only one of them');
  assert.match(fw, /" SET"\);/); assert.match(fw, /" OFF"\);/);
}
console.log('fermhold safety ok');
// an Off that can't reach a holding board says so on the screen (coordinator check, 2026-12-24)
{
  const { Hardware } = await import('../lib/hardware.js');
  const { unreachedWords } = await import('../lib/fermhold.js');
  const d = { name: 'ESP_A', status: 'disconnected', holdAck: ['CFG HOLD 0 4 X 25 26 690 680 705 60 300 600 30 120 0', 'CFG HOLD 1 OFF'], holdName: ['FV1', null] };
  const hw = { devices: new Map([['ESP_A', d]]), unreachedHolds: Hardware.prototype.unreachedHolds };
  assert.deepEqual(hw.unreachedHolds(['FV1']), [{ fermentor: 'FV1', device: 'ESP_A' }]);
  d.status = 'connected'; assert.deepEqual(hw.unreachedHolds(['FV1']), [], 'a reachable board gets the Off');
  assert.match(unreachedWords([{ fermentor: 'FV1', device: 'ESP_A' }]), /^FV1 \(on ESP_A\): its board can't be reached, so it may still be heating or cooling by itself\. Turn its heating and cooling power Off by hand\.$/);
  const srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(srv, /store\.on\('holdwarn', m => \{ engine\.print\('system', m\); broadcast\('alert'/, 'the usual alert bar, no new pop-up');
}
console.log('fermhold unreached ok');
// the last confirmed holds are kept over a Brain restart (data/fermholds.json), so the alert is not lost there
{
  const os = await import('node:os'), path = await import('node:path');
  const { Hardware } = await import('../lib/hardware.js');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fh-')), 'fermholds.json');
  const hw = { holdFile: f, _holdKept: Hardware.prototype._holdKept, _holdKeep: Hardware.prototype._holdKeep };
  hw._holdKeep({ name: 'ESP_A', holdAck: ['CFG HOLD 0 4 X 25 26 690 680 705 60 300 600 30 120 0', 'CFG HOLD 1 OFF'], holdName: ['FV1', null] });
  assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8')), { ESP_A: ['FV1', null] });
  const hw2 = { holdFile: f, _holdKept: Hardware.prototype._holdKept };
  assert.deepEqual(hw2._holdKept().ESP_A, ['FV1', null], 'read back at start');
  hw._holdKeep({ name: 'ESP_A', holdAck: ['CFG HOLD 0 OFF'], holdName: [null] });
  assert.deepEqual(JSON.parse(fs.readFileSync(f, 'utf8')), {}, 'an answered OFF clears it');
}
console.log('fermhold restart ok');
