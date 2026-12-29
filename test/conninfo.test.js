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
test('the Importer Welcome page has Print and Download BruControl Connection Information', () => {
  const html = readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const srv = readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  assert.match(html, /id="connInfoBtn"[^>]*>🖨 Print and Download BruControl Connection Information</);
  assert.ok(html.indexOf('id="connInfoBtn"') < html.indexOf('id="next1"'), 'bottom left of the Welcome page, before Next');
  assert.match(html, /id="connInfoDlg"/);
  assert.match(js, /api\('POST', '\/api\/conninfo', \{ file: file \|\| state\.sel \|\| state\.leftOff\?\.file/, 'it reads the file being imported');
  assert.match(srv, /p === '\/api\/conninfo' && m === 'POST'/);
  assert.match(srv, /connInfoText\(base, conv\.devices/);
});
test('Next on Welcome waits for the connection information; the button has a red border', () => {
  const js = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const srv = readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  assert.match(js, /connInfoStop\(!state\.start\.connInfoDone\)/);
  assert.match(js, /classList\.toggle\('mustRed', stop\)/);
  assert.match(js, /for \(const id of \['#next1', '#next1a'\]\)[^\n]*b\.disabled = stop; b\.dataset\.blocked = stop \? CONN_WHY/);
  assert.equal((js.match(/connInfoDone\(\);\n\};/g) || []).length, 2, 'Print and Download each count');
  assert.match(srv, /connInfoDone: !!settings\.connInfoDone/);
  assert.match(srv, /delete settings\.connInfoDone;/, 'Restart Fresh asks again');
  assert.match(readFileSync(new URL('../public/blockedpop.js', import.meta.url), 'utf8'), /\.mustRed, /, 'the pop-up says the red comes first');
});
test('the Welcome page has the welcome in OakBarn Brewery\'s own words, heading in the box', () => {
  const html = readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8');
  assert.match(html, /<div class="card welcome">\s*\n\s*<h1>Welcome, BruControl brewer<\/h1>/);
  assert.match(html, /This Importer leads you through an interview to bring all your Elements over to Skynet/);
  assert.match(html, /The Skynet Panel has its own firmware\. And like BruControl, it is loaded via a USB cable\./);
  assert.match(html, /it is a tall ladder rather than a mountain|It is a learning curve, but it is a tall ladder rather than a mountain/);
  assert.ok(html.indexOf('class="fwCaveat"') < html.indexOf('<h1>Welcome, BruControl brewer</h1>'), 'the firmware caveat above the box');
});
test('the text file starts with OakBarn Brewery\'s own firmware words, then the Interfaces', () => {
  const t = connInfoText('x.brucfg', [{ name: 'A', id: 'BR', board: 'mega', connection: 'serial', port: 'COM3' }]);
  assert.match(t, /This is also handy information if you restore the BruControl Firmware to your Interfaces\./);
  assert.match(t, /Menu > Interfaces > Switch every board\.\.\./);
  assert.match(t, /but this is not guaranteed\./);
  assert.ok(t.indexOf('FIRMWARE') < t.indexOf('YOUR INTERFACES') && t.indexOf('YOUR INTERFACES') < t.indexOf('Interface 1: A'), 'his words at the top');
});
