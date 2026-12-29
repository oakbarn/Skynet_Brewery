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
test('the Connection Information button is off the Welcome page', () => {
  const html = readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const srv = readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  assert.ok(!/id="connInfoBtn"/.test(html), 'no button on Welcome');
  assert.match(js, /api\('POST', '\/api\/conninfo', \{ file \}/, 'it reads the file being imported');
  assert.match(srv, /p === '\/api\/conninfo' && m === 'POST'/);
});
test('page 3 Next opens the Connection Information; its Next waits for Print or Download; Back stays on page 3', () => {
  const html = readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  assert.match(js, /await api\('POST', '\/api\/choose', \{ file: state\.sel \}\);[\s\S]{0,800}else if \(!await connInfoGate\(state\.sel\)\) return;/);
  assert.match(html, /id="connInfoBack"[^>]*>◀ Back</);
  assert.match(html, /id="connInfoNext">Next ▶</);
  assert.ok(!/id="connInfoClose"/.test(html), 'Close became Next');
  assert.match(js, /for \(const id of \['#connInfoPrint', '#connInfoSave'\]\) \$\(id\)\.classList\.toggle\('mustRed', stop\)/);
  assert.match(js, /b\.disabled = stop; b\.dataset\.blocked = stop \? CONN_WHY/);
  assert.equal((js.match(/connInfoDone\(\);\n\};/g) || []).length, 2, 'Print and Download each count');
});
test('Importer walk-through finds: same-name picks kept, page buttons hidden, floats line, Units ticks, vessel Discard', () => {
  const js = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../public/importer/importer.css', import.meta.url), 'utf8');
  assert.match(js, /const sameKeep = !d && state\.samePick && state\.sameFile === state\.sel/, 'the picks made with OK stay for the same file');
  assert.match(js, /state\.samePick = pick; state\.sameFile = state\.sel;/);
  assert.match(js, /document\.body\.classList\.add\('sameOpen'\)/);
  assert.match(css, /body\.sameOpen #back5, body\.sameOpen #back5a, body\.sameOpen #pageTools \{ visibility: hidden; \}/);
  assert.match(js, /<b>Hint:<\/b> Fly Sparge floats are usually <b>Normally Closed<\/b>, but <b>Normally Open<\/b> can work with a Delay\. Both are built into Skynet Panel\./);
  assert.match(js, /\$\{found\.length && page\.kind === 'float' \? FLOAT_NC_NOTE : ''\}/);
  assert.equal((js.match(/<input type="checkbox" name="vesUnits" class="vUnits"/g) || []).length, 2, 'Units are Tick Boxes');
  assert.match(js, /<th rowspan="2" title="[^"]*">Discard<\/th><\/tr>/, 'Discard is the last column');
  assert.match(js, /ask\('Discard this vessel\?'/, 'it asks first');
  assert.match(js, /state\.vUndoApply\?\.\(\)/, 'Ctrl+Z brings it back');
});
test('Importer Welcome: top button goes to where I left off; a file already past page 3 skips the connection pop-up', () => {
  const js = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  assert.match(js, /b\.textContent = lo \? '▶ Go to where I left off' : 'Next ▶';/);
  assert.match(js, /b\.onclick = lo \? \(\) => \$\('#leftOffYes'\)\.click\(\) : \(\) => show\(2\);/);
  assert.match(js, /\$\('#leftOff'\)\.classList\.add\('hidden'\); leftOffTop\(\);/, 'Start over puts Next ▶ back');
  assert.match(js, /if \(kept\?\.data\) state\.connDone\[state\.sel\] = true;\n\s*else if \(!await connInfoGate\(state\.sel\)\) return;/);
});
test('Importer Interfaces page: every Interface starts ticked to import, one with no items too', () => {
  const js = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  assert.match(js, /state\.keepIfs \?\?= new Set\(r\.interfaces\.map\(d => d\.name\)\);/);
  assert.match(js, /keepIfs: \[\.\.\.\(state\.keepIfs \?\? new Set\(state\.r\.interfaces\.map\(d => d\.name\)\)\)\]/);
  assert.doesNotMatch(js, /interfaces\.filter\(d => d\.items\)/, 'an empty Interface no longer starts unticked');
});
test('Importer Interface/Ports tables: a column of dropdowns keeps its width, so no sideways scroll bar', () => {
  const js = readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../public/importer/importer.css', import.meta.url), 'utf8');
  assert.match(js, /const ctl = \[\.\.\.td\.querySelectorAll\('select, input, button'\)\]/, 'dropdown columns are measured');
  assert.match(js, /const px = w\.map|let px = w\.map\(\(x, i\) => fixed\[i\] \? fixed\[i\]/, 'they keep their width; words share the rest');
  assert.doesNotMatch(js, /t\.style\.width = sum <= room \? `\$\{Math\.ceil\(sum\)\}px` : '100%';/, 'no more 100% share that pushed dropdowns out');
  assert.match(css, /\.itemTable\.fitBreak td, \.itemTable\.fitBreak th \{ overflow-wrap: anywhere; \}/);
});
