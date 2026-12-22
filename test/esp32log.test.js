// The Skynet ESP32's fermentation log (OakBarn Brewery, 2026-12-22: "an ESP-32 will log Fermentation every 15 minutes for a minimum of
// one month if the connection is lost to the Brain as long as the ESP-32 is Powered"; "store date time in 2 sequence, and reset when re
// connected"): the Brain sets the board's clock and asks for the log when it connects, puts every reading under its Device in the brew
// database (never twice), and only then tells the board to clear it.
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Store } from '../lib/store.js';
import { Hardware } from '../lib/hardware.js';
import { Logger } from '../lib/logger.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'esplog-'));
fs.writeFileSync(path.join(d, 'c.json'), JSON.stringify({
  devices: [{ name: 'F1', board: 'esp32', connection: 'esp32', host: '192.168.1.70' }],
  elements: [
    { name: 'Ferm_Temp', type: 'temperature', device: 'F1', probe: '28AA00000000001F' },
    { name: 'Glycol_RTD', type: 'temperature', sensor: 'pt100', device: 'F1', channel: 5, units: '°F', wires: 3 },
  ],
}));
const store = new Store(path.join(d, 'c.json'), path.join(d, 'data')); store.load();
const logger = new Logger(store, path.join(d, 'data', 'brewlog.db'));
const hw = new Hardware(store);
const sent = [], dev = { name: 'F1', cfg: store.config.devices[0], send: l => sent.push(l), status: 'connected' };
hw.devices.set('F1', dev); hw.probesSeen.set('F1', {});
hw.logSink = rows => logger.addLog(rows);

// on connect: the clock, then the log is asked for
hw._resendOutputs(dev);
const time = sent.find(l => l.startsWith('CFG TIME ')); assert.ok(time, 'the clock is sent');
assert.ok(Math.abs(+time.split(' ')[2] - Date.now() / 1000) < 5, 'in Unix seconds');
assert.ok(sent.indexOf('LOG?') > sent.indexOf(time), 'then the log is asked for');
sent.length = 0;

const t0 = 1766400000, raw = Math.round(100 * (1 + 0.0039083 * 20) / 430 * 32768);
const lines = [`LOG ${t0} 0 T 28AA00000000001F 66.2`, `LOG ${t0 + 900} 0 T 28AA00000000001F 66.4`, `LOG ${t0 + 900} 1 RTD 5 ${raw}`, `LOG ${t0 + 1800} 0 T 28FFFFFFFFFFFFFF 70.0`];
// a dropped link: fewer lines than the board counted, nothing kept and nothing cleared (asked again next time)
for (const l of lines.slice(0, 2)) hw._onLine(dev, l);
hw._onLine(dev, 'LOG END 4');
assert.equal(logger.query({ name: 'Ferm_Temp' }).length, 0); assert.ok(!sent.includes('LOG CLEAR'));
// every line: kept under its Device, then cleared
for (const l of lines) hw._onLine(dev, l);
hw._onLine(dev, 'LOG END 4');
assert.deepEqual(sent, ['LOG CLEAR'], 'cleared once the Brain has every reading');
const ft = logger.query({ name: 'Ferm_Temp' }).map(r => [r.ts, r.num, r.reason]).sort((a, b) => a[0] - b[0]);
assert.deepEqual(ft, [[t0 * 1000, 66.2, 'esp32 log'], [(t0 + 900) * 1000, 66.4, 'esp32 log']]);
const rt = logger.query({ name: 'Glycol_RTD' });
assert.equal(rt.length, 1); assert.equal(rt[0].reason, 'esp32 log (estimated time)'); assert.ok(Math.abs(rt[0].num - 68) < 0.3, `RTD in °F: ${rt[0].num}`);
// sent again (the clear was lost): nothing written twice
for (const l of lines) hw._onLine(dev, l);
hw._onLine(dev, 'LOG END 4');
assert.equal(logger.query({ name: 'Ferm_Temp' }).length, 2, 'no doubles');
// an empty log: nothing to clear
sent.length = 0; hw._onLine(dev, 'LOG END 0'); assert.deepEqual(sent, []);
hw._onLine(dev, 'LOG CLEARED');
// a board with no Skynet firmware (an Uno) gets no clock and no LOG? (the Skynet board firmware on a Mega takes them and answers LOG END 0)
{ const s2 = [], m = { name: 'M', cfg: { name: 'M', board: 'uno', connection: 'serial' }, send: l => s2.push(l) }; hw._resendOutputs(m); assert.ok(!s2.some(l => /TIME|LOG/.test(l))); }
// the firmware: logs every 15 minutes while the Brain is away, two files of 256 KB, two clock copies
const fw = fs.readFileSync(new URL('../firmware/ESP32_Skynet/ESP32_Skynet.cpp', import.meta.url), 'utf8');
assert.match(fw, /LOG_EVERY_MS = 15UL \* 60UL \* 1000UL/); assert.match(fw, /LOG_HALF = 256UL \* 1024UL/);
assert.match(fw, /"tA" : "tB"/); assert.match(fw, /if \(watchdogTripped && \(!logging \|\| now - lastLog >= LOG_EVERY_MS\)\)/);
assert.equal(256 * 1024 / 16 >= 5 * 4 * 24 * 31, true, 'one file holds a month of 5 probes');
logger.close();
console.log('esp32log ok');
