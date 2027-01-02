// Board settings and Board Talk (Rule 6.27): plain words for every line, sending a typed line, Pause, Answer wait, logging, Importer.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { explainLine, cleanTalkLine, BOARD_COMMANDS, answerSec } from '../public/boardtalk.js';
import { Store } from '../lib/store.js';
import { Hardware } from '../lib/hardware.js';
import { importBruControl } from '../lib/bruimport.js';

assert.equal(explainLine('DO 22 1', 'out'), 'Pin 22 ON.');
assert.equal(explainLine('DO 22 0', 'in'), 'Pin 22 OFF (the board says it is done).');
assert.equal(explainLine('PWM 9 128'), 'Pin 9 power 50 % (128 of 255).');
assert.equal(explainLine('A 3 512'), 'Analog input A3 reads 512 of 1023 (about 2.50 V).');
assert.equal(explainLine('T 28FF0A1B2C3D4E5F 152.4'), 'OneWire probe 28FF0A1B2C3D4E5F: 152.4 °F.');
assert.equal(explainLine('CFG WD 10 S', 'out'), 'Lost link delay: all outputs OFF after 10 seconds without the Brain.');
assert.match(explainLine('RTD 49 NAN'), /FAULT/);
assert.match(explainLine('HELLO MegaBrew v12'), /MegaBrew v12/);
assert.match(explainLine('XYZ 1'), /do not use this line/);
for (const [w, , , words] of BOARD_COMMANDS) { assert.ok(w && words.length > 10, `${w} has plain words`); assert.ok(!/Fritz/.test(words)); }
assert.equal(cleanTalkLine('  HELLO \n'), 'HELLO');
assert.throws(() => cleanTalkLine(''), /Type a line/);
assert.throws(() => cleanTalkLine('x'.repeat(121)), /120/);
assert.equal(answerSec({}), 10); assert.equal(answerSec({ answerSec: 3 }), 3); assert.equal(answerSec({ answerSec: 1 }), 10, 'out of range = the default');

// the Brain keeps every line both ways; Pause holds what the panel sends (but not PING, nor a typed line)
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'btalk'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'MB', connection: 'simulator', logging: true }], elements: [{ name: 'Pump', type: 'digitalOut', device: 'MB', channel: 22 }] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const hw = new Hardware(store); hw.logDir = path.join(d, 'logs');
hw.add(store.config.devices[0]);
const dev = hw.devices.get('MB');
assert.deepEqual(hw.talkSince('MB').lines.map(l => l.line.replace(/^CFG TIME \d+$/, 'CFG TIME')), ['CFG WD 10 S', 'CFG BOARD mega', 'CFG TIME', 'LOG?', 'WIFIFW?', 'CFG INV 22 0', 'DO 22 0'], 'on connect: the Lost link delay, the board, clock and log ask, the WiFi chip ask (the Mega\'s Skynet board firmware, Rule 6.54), each output\'s Active High or Low (Rule 6.53), then every output');
const start = hw.talkSince('MB').seq;
dev.send('DO 22 1'); dev.emit('line', 'DO 22 1');
let t = hw.talkSince('MB', start);
assert.deepEqual(t.lines.map(l => [l.dir, l.line]), [['out', 'DO 22 1'], ['in', 'DO 22 1']]);
assert.equal(store.getProp('Pump', 'state'), true, 'not paused: the board\'s line is used');
hw.pause('MB', true);
dev.send('DO 22 0'); dev.send('PING'); dev.emit('line', 'DO 22 0');
t = hw.talkSince('MB', t.seq);
assert.deepEqual(t.lines.map(l => l.dir), ['note', 'held', 'out', 'in']);
assert.equal(t.paused, true);
assert.equal(store.getProp('Pump', 'state'), true, 'paused: what the board says is shown, not used');
hw.talkSend('MB', 'HELLO');
assert.equal(hw.talkSince('MB').lines.at(-1).line, 'HELLO', 'a typed line is sent even while paused');
hw.pause('MB', false);
assert.ok(hw.talkSince('MB').lines.some(l => l.dir === 'out' && l.line === 'DO 22 1'), 'talking again sends every output so the board matches');
assert.throws(() => hw.talkSince('Nope'), /no Interface called Nope/);
await new Promise(r => setTimeout(r, 50));
const logs = fs.readdirSync(hw.logDir);
assert.equal(logs.length, 1); assert.match(fs.readFileSync(path.join(hw.logDir, logs[0]), 'utf8'), /-> DO 22 1 {4}Pin 22 ON\./);

// Answer wait: a connected board that says nothing is "no answer", and the next line brings it back
const fake = { name: 'X', cfg: { answerSec: 3 }, status: 'connected', connectedAt: 1000, lastRx: 1000, info: '' };
hw._answerCheck(fake, 3500); assert.equal(fake.status, 'connected');
hw._answerCheck(fake, 4500); assert.equal(fake.status, 'no answer'); assert.match(fake.info, /3 s/);
clearTimeout(store._persistTimer);

// the Importer: Response Timeout becomes the Answer wait; Logging is listed, not turned on
const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance">
<Devices><Device><Name>Brewery</Name><Interface>Serial</Interface><SerialPort>3</SerialPort><BaudRate>57600</BaudRate><TypeName>Arduino MEGA</TypeName><Enabled>true</Enabled>
 <LoggingEnabled>true</LoggingEnabled><ReceiveTimeout>3000</ReceiveTimeout><RefreshInterval>1000</RefreshInterval><Ports/></Device></Devices>
<Workspaces/><Processes/></Configuration>`;
const r = importBruControl(xml), b = r.conv.devices[0];
assert.equal(b.answerSec, 3); assert.equal(b.baud, undefined, 'no Baud: Skynet\'s own board programs always talk at 115200'); assert.equal(b.logging, undefined);
assert.ok(JSON.stringify(r).includes('BruControl logging was on for Brewery'));
console.log('board talk tests passed');
await import('./alarmoutputs.test.js');

// Every line Skynet's own firmware takes or sends has plain words (Fritz's ESP32, 2027-01-02: NET said "The Skynet programs do not use this line").
// The words are read from the firmware source, so a new command with no words fails here.
{
  const fs = await import('node:fs');
  const NOT_OURS = /do not use this line/, GENERIC_CFG = /^A setting for the board/;
  const NOT_SERIAL = new Set(['SKYNET', 'NAN']);        // SKYNET: the network find answer (UDP), not a Board Talk line; NAN: the end of a TC line
  for (const f of ['ESP32_Skynet/ESP32_Skynet.cpp', 'Skynet_Board/Skynet_Board.cpp']) {
    const s = fs.readFileSync(new URL('../firmware/' + f, import.meta.url), 'utf8');
    const to = new Set(), from = new Set(), cfg = new Set();
    for (const m of s.matchAll(/\b(?:cmd|op)\s*==\s*"([A-Z][A-Z0-9?]*)/g)) to.add(m[1]);
    for (const m of s.matchAll(/cmd\.startsWith\("([A-Z][A-Z0-9?]*)/g)) to.add(m[1]);
    for (const m of s.matchAll(/\bkind\s*==\s*"([A-Z][A-Z0-9]*)"/g)) cfg.add(m[1]);
    for (const m of s.matchAll(/\b(?:out|say|print|println)\(\s*(?:String\()?"([A-Z][A-Z0-9?]*)(?=[ "])/g)) from.add(m[1]);
    for (const m of s.matchAll(/return "([A-Z]+) "/g)) from.add(m[1]);
    assert.ok(to.size > 10 && from.size > 10 && cfg.size > 10, f + ': the firmware words were found');
    for (const w of to) if (w !== 'CFG') assert.doesNotMatch(explainLine(`${w} 1 1`, 'out'), NOT_OURS, `${f}: the Brain's ${w} line has plain words`);
    for (const w of from) if (!NOT_SERIAL.has(w)) assert.doesNotMatch(explainLine(`${w} 1 1`, 'in'), NOT_OURS, `${f}: the board's ${w} line has plain words`);
    for (const k of cfg) assert.doesNotMatch(explainLine(`CFG ${k} 4 1`, 'out'), GENERIC_CFG, `${f}: CFG ${k} has its own words`);
  }
  assert.equal(explainLine('NET 192.168.1.180 WIFI', 'in'), 'The board\'s network address is 192.168.1.180, on WiFi.');
  assert.equal(explainLine('NET', 'out'), 'What is your network address?');
  assert.match(explainLine('WIFI 4f616b204261726e 70617373', 'out'), /Join the WiFi "Oak Barn" with its password/);
  assert.doesNotMatch(explainLine('WIFI 4f616b204261726e 70617373', 'out'), /pass(?!word)/, 'the password is never spelled out');
  const { hideWifiPass } = await import('../public/boardtalk.js');
  assert.equal(hideWifiPass('WIFI 4f61 70617373 192.168.1.6'), 'WIFI 4f61 •••• 192.168.1.6');
  assert.equal(hideWifiPass('WIFI OK 192.168.1.6'), 'WIFI OK 192.168.1.6', 'the answer is untouched');
  const hw = fs.readFileSync(new URL('../lib/hardware.js', import.meta.url), 'utf8');
  assert.match(hw, /if \(dir !== 'in'\) line = hideWifiPass\(line\);/, 'Board Talk and the Log keep the password hidden');
  { const { BOARD_INFO } = await import('../public/boards.js'); const o = { volts: 3.3, label: BOARD_INFO.esp32.label };
    assert.match(explainLine('CFG OW 4 12', 'out', o), /OneWire probes on GPIO\u00a04/); assert.match(explainLine('CFG INV 13 1', 'out', o), /^GPIO\u00a013: ON drives it LOW/);
    assert.match(explainLine('CFG INV 13 1', 'out'), /^Pin 13:/); }
  console.log('Board Talk words for every firmware line ok');
}

// Board Talk on a 3.3 V board (Fritz's ESP32, 2027-01-02: "172 of 1023 (about 0.84 V)" used the 5 V scale) and GPIO names (Rule 2.91)
{
  const { BOARD_INFO } = await import('../public/boards.js');
  const o = b => ({ volts: BOARD_INFO[b].volts, label: BOARD_INFO[b].label });
  assert.match(explainLine('A 4 172', 'in', o('esp32')), /about 0\.55 V/, 'an ESP32 reads 0-1023 as 0-3.3 V');
  for (const b of ['grandCentral', 'featherM0', 'esp8266']) assert.match(explainLine('A 4 172', 'in', o(b)), /about 0\.55 V/, b + ' is a 3.3 V board');
  assert.match(explainLine('A 4 172', 'in', o('mega')), /about 0\.84 V/, 'a Mega stays 5 V');
  assert.match(explainLine('A 4 172'), /about 0\.84 V/, 'no board: 5 V as before');
  assert.equal(explainLine('DO 13 1', 'in', o('esp32')), 'GPIO\u00a013 ON (the board says it is done).');
  assert.equal(explainLine('DO 13 1', 'in', o('mega')), 'Pin 13 ON (the board says it is done).');
  assert.match(explainLine('DI 4 1', 'in', o('esp32')), /^Input GPIO\u00a04 reads ON/);
  const app = (await import('node:fs')).readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.equal(app.split("explainLine(l.line, l.dir === 'in' ? 'in' : 'out', talkOpts(name))").length, 3, 'both Board Talk lists pass the board');
  console.log('Board Talk 3.3 V and GPIO words ok');
}
