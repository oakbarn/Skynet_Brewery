// OakBarn Brewery, 2026-12-29: "I want a text file of the connection information so a BruControl Brewer can print or download it during the interview"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connInfoText } from '../public/importports.js';

test('the connection information text has each Interface and its USB Port or IP Address and Port', () => {
  const t = connInfoText('My.brucfg', [
    { name: 'Brewery (2560)', id: 'BR', board: 'mega', connection: 'serial', port: 'COM3', bru: { typeName: 'Arduino MEGA', interface: 'Serial' } },
    { name: 'Tilt ESP', id: 'TE', board: 'esp32', connection: 'esp32', host: '192.168.1.60', port: 5000, enabled: false },
  ], [{ iface: 'Brewery (2560)' }, { iface: 'Brewery (2560)' }]);
  assert.match(t, /From the BruControl file: My\.brucfg/);
  assert.match(t, /Interface 1: Brewery \(2560\)\r\n  Interface ID: +BR/);
  assert.match(t, /USB \(COM\) Port: +COM3/);
  assert.match(t, /Items on its Ports: +2/);
  assert.match(t, /Interface 2: Tilt ESP[\s\S]*IP Address: +192\.168\.1\.60\r\n  Network Port: +5000[\s\S]*Enabled: +No/);
  assert.ok(!/[^\r]\n/.test(t), 'Windows line ends, for Notepad');
});
test('the Download and Print buttons are ready for the dialog to be named', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function connInfoBtns\(file, ifaces, items\)/);
  assert.match(app, /📄 Download Connection Information/);
  assert.match(app, /🖨 Print Connection Information/);
});
