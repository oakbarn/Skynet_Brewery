// Rule 9.27: an Update after a Full Setup does not download the USB board support again (install/usbready.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { satisfies, usbMissing } from '../install/usbready.js';

// Version ranges as package.json writes them
assert.equal(satisfies('12.0.0', '^12.0.0'), true);
assert.equal(satisfies('12.4.1', '^12.0.0'), true);
assert.equal(satisfies('13.0.0', '^12.0.0'), false, 'a new major version is not met by ^');
assert.equal(satisfies('11.9.9', '^12.0.0'), false);
assert.equal(satisfies('0.7.4', '^0.7.1'), true);
assert.equal(satisfies('0.8.0', '^0.7.1'), false, '^0.7 stays on 0.7');
assert.equal(satisfies('0.7.0', '^0.7.1'), false);
assert.equal(satisfies('1.2.9', '~1.2.3'), true);
assert.equal(satisfies('1.3.0', '~1.2.3'), false);
assert.equal(satisfies('2.0.0', '>=1.0.0'), true);
assert.equal(satisfies('1.0.0', '1.0.0'), true);
assert.equal(satisfies('1.0.1', '1.0.0'), false);
assert.equal(satisfies('12.0.0', 'github:x/y'), false, 'a range it does not know means install');

// A panel folder: nothing there, then both parts there, then one too old
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'usbready-'));
const want = { serialport: '^12.0.0', 'esptool-js': '^0.7.1' };
fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 't', optionalDependencies: want }));
const put = (name, version) => {
  fs.mkdirSync(path.join(dir, 'node_modules', name), { recursive: true });
  fs.writeFileSync(path.join(dir, 'node_modules', name, 'package.json'), JSON.stringify({ name, version }));
};
assert.deepEqual(usbMissing(dir), ['serialport (not there)', 'esptool-js (not there)']);
put('serialport', '12.0.0');
assert.deepEqual(usbMissing(dir), ['esptool-js (not there)'], 'one part missing still downloads (a Full Setup with no internet)');
put('esptool-js', '0.7.3');
assert.deepEqual(usbMissing(dir), [], 'both there: the Update skips the download');
fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 't', optionalDependencies: { ...want, serialport: '^13.0.0' } }));
assert.deepEqual(usbMissing(dir), ['serialport 12.0.0 (needs ^13.0.0)'], 'a newer Skynet that needs a newer part downloads it');

// The command line answer the Setups use: 0 = skip, 1 = run npm install
const script = path.resolve('install/usbready.js');
const run = () => { try { execFileSync(process.execPath, [script, dir], { stdio: 'pipe' }); return 0; } catch (e) { return e.status; } };
assert.equal(run(), 1);
fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 't', optionalDependencies: want }));
assert.equal(run(), 0);
fs.rmSync(path.join(dir, 'node_modules'), { recursive: true, force: true });
assert.equal(run(), 1, 'Start Fresh or a deleted node_modules gets them again');
fs.rmSync(dir, { recursive: true, force: true });

// The real package.json still lists the USB parts the check looks at
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert.ok(pkg.optionalDependencies.serialport && pkg.optionalDependencies['esptool-js']);

// Every Setup asks usbready.js before npm install (so the fix does not come undone)
for (const f of ['install/windows/SkynetBrewer.nsi', 'install/mac/Install Skynet Panel.command', 'install/linux/install-skynet-panel.sh']) {
  const s = fs.readFileSync(f, 'utf8');
  const check = s.indexOf('usbready.js');
  const npm = s.indexOf('npm install --no-audit');
  assert.ok(check > 0 && npm > check, `${f}: the usbready.js check comes before npm install`);
  assert.equal(s.split('npm install --no-audit').length - 1, 1, `${f}: only one npm install`);
}
const nsi = fs.readFileSync('install/windows/SkynetBrewer.nsi', 'utf8');
const block = nsi.slice(nsi.indexOf('install\\usbready.js"'), nsi.indexOf('npm install --no-audit'));
assert.match(block, /\$\{If\} \$0 != 0/, 'Windows runs npm install only when usbready.js says something is missing');

assert.match(block + nsi.slice(nsi.indexOf('npm install --no-audit') - 200, nsi.indexOf('npm install --no-audit')), /\/TIMEOUT=600000/, 'Windows gives up on a stuck download after 10 minutes');

// The start file uses the same check, so a part the Setup could not get is tried again at the next start
const bat = fs.readFileSync('install/windows/Skynet_Brewer.bat', 'utf8');
assert.ok(bat.indexOf('install\\usbready.js') > 0 && bat.indexOf('install\\usbready.js') < bat.indexOf('npm install --no-audit'), 'Skynet_Brewer.bat asks usbready.js first');

console.log('usbready tests passed');
