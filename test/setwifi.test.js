// 📶 Set its WiFi (2027-01-02: Fritz's ESP32 was loaded with no WiFi, and nothing on screen said how to add it): the WIFI line over USB,
// the board's answer, the password never shown; the ⚙ Change button and the Load firmware Done page words
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../lib/store.js';
import { Hardware } from '../lib/hardware.js';

const d = fs.mkdtempSync(path.join(os.tmpdir(), 'swifi'));
const cfg = path.join(d, 'c.json');
fs.writeFileSync(cfg, JSON.stringify({ devices: [{ name: 'xyz', board: 'esp32', connection: 'simulator', logging: true }], elements: [] }));
const store = new Store(cfg, path.join(d, 'data')); store.load();
const hw = new Hardware(store); hw.logDir = path.join(d, 'logs');
hw.add(store.config.devices[0]);
const dev = hw.devices.get('xyz');
const sent = [], realSend = dev.rawSend;
dev.rawSend = l => { sent.push(l); realSend?.(l); if (/^WIFI /.test(l)) setTimeout(() => dev.emit('line', /70617373/.test(l) ? 'WIFI OK 192.168.1.180' : 'WIFI FAIL wrong password'), 300); };

let r = await hw.setWifi('xyz', 'Oak Barn', 'pass', '');
assert.deepEqual(r, { ok: true, ip: '192.168.1.180' });
assert.equal(sent.at(-1), 'WIFI 4f616b204261726e 70617373', 'name and password go as hex');
const lines = hw.talkSince('xyz').lines.map(l => l.line);
assert.ok(lines.includes('WIFI 4f616b204261726e ••••'), 'Board Talk shows the password as ••••');
assert.ok(!lines.some(l => /70617373/.test(l)), 'the password hex is never kept');
const logs = fs.readdirSync(path.join(d, 'logs')).map(f => fs.readFileSync(path.join(d, 'logs', f), 'utf8')).join('');
assert.ok(!/70617373/.test(logs), 'nor written to the Log');

r = await hw.setWifi('xyz', 'Oak Barn', 'nope', '192.168.1.60');
assert.deepEqual(r, { ok: false, why: 'wrong password' });
assert.equal(sent.at(-1), 'WIFI 4f616b204261726e 6e6f7065 192.168.1.60', 'a fixed address goes last');
await assert.rejects(hw.setWifi('xyz', '  ', 'x'), /Type the WiFi name/);
await assert.rejects(hw.setWifi('xyz', 'A', 'x', '192.168.1'), /not an address/);
dev.rawSend = l => sent.push(l);
r = await hw.setWifi('xyz', 'A', 'x', '', 600);
assert.equal(r.ok, false); assert.match(r.why, /did not answer/);
await assert.rejects(hw.setWifi('none', 'A', 'x'), /Off/);

// the Panel: the button on a saved USB Interface of a WiFi-capable Skynet board, the pop-up, the Done page words
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /\['_wifi', '📶 Set its WiFi', 'go', ev => setWifiPopup\(o\._saved, ev\)[^\n]*showIf: x => !!o\._saved && x\.connection === 'serial' && canSetWifi\(x\.board\)/);
assert.match(app, /api\('POST', '\/ui\/boardwifi', \{ name, ssid: ssid\.value, password: pass\.value, fixed: fixed\.value \}\)/);
assert.match(app, /Switch \$\{name\} to WiFi at \$\{r\.ip\}/);
assert.match(app, /!r\.noAnswer && !r\.net && canSetWifi\(w\.board\) && !w\.shield \? \[h\('p', \{ class: 'fwWifiLater' \}, wifiLaterWords\(w\.board, r\.hello\)\)\]/);
const { BOARD_INFO } = await import('../public/boards.js');
const { connChoices } = await import('../public/links.js');
const wifiLinkOf = b => connChoices(b).some(([c]) => c === 'wifishield') ? 'wifishield' : 'esp32';
const canSetWifi = b => !!BOARD_INFO[b]?.skynetFw && (BOARD_INFO[b].family === 'wifi' || wifiLinkOf(b) === 'wifishield');
assert.equal(wifiLinkOf('mega'), 'wifishield', 'a Mega goes to its WiFi shield'); assert.equal(wifiLinkOf('esp32'), 'esp32');
assert.ok(app.includes("const wifiLinkOf = b => connChoices(b).some(([c]) => c === 'wifishield') ? 'wifishield' : 'esp32';"), 'the same rule as the Panel');
for (const b of ['esp32', 'esp8266', 'featherM0', 'grandCentral', 'mega']) assert.ok(canSetWifi(b), b + ' can take a WIFI line');
assert.ok(!canSetWifi('uno'), 'a board with no Skynet firmware gets no button');
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
assert.match(server, /if \(p === '\/ui\/boardwifi'\) return 'admin';/, 'only an admin');
console.log('Set its WiFi ok');
process.exit(0);
