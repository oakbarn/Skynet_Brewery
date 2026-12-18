// Skynet opens in its own clean window on Windows; the normal browser is never changed (Rule 2.36, lib/appwindow.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { defaultBrowser, regValue, commandExe, canAppWindow, findBrowser, profileDir, appArgs, waitingOpeners, openAppWindow, closeScript, closeAppWindow, openInDefaultBrowser, isWebLink } from '../lib/appwindow.js';

const env = { 'ProgramFiles(x86)': 'C:\\Program Files (x86)', ProgramFiles: 'C:\\Program Files', LOCALAPPDATA: 'C:\\Users\\Fritz\\AppData\\Local' };
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
// The DEFAULT browser opens Skynet; Edge only when it is the default (OakBarn Brewery, 2026-12-14)
const ddg = 'C:\\Program Files\\WindowsApps\\DuckDuckGo\\DuckDuckGo.exe', firefox = 'C:\\Program Files\\Mozilla Firefox\\firefox.exe';
const reg = (prog, cmd, latest = false) => args => {
  const k = args[0];
  if (/UserChoice(Latest)?$/.test(k)) return (/Latest$/.test(k) === latest) && prog ? `\r\n${k}\r\n    ProgId    REG_SZ    ${prog}\r\n` : null;
  if (k.endsWith(`${prog}\\shell\\open\\command`) && k.startsWith('HKCR')) return `\r\n${k}\r\n    (Default)    REG_SZ    ${cmd}\r\n`;
  return null;
};
assert.equal(defaultBrowser({ query: reg('ChromeHTML', `"${chrome}" --single-argument %1`) }), chrome);
assert.equal(defaultBrowser({ query: reg('ChromeHTML', `"${chrome}" --single-argument %1`, true) }), chrome, 'newer Windows 11 key');
assert.equal(defaultBrowser({ query: reg('FirefoxURL-308046B0AF4A39CB', `"${firefox}" -osint -url "%1"`) }), firefox);
assert.equal(defaultBrowser({ query: () => null }), null);
assert.equal(defaultBrowser({ query: () => { throw new Error('no reg'); } }), null);
assert.equal(regValue('    (Standard)    REG_SZ    "C:\\x\\brave.exe" %1', null), '"C:\\x\\brave.exe" %1', 'any Windows language');
assert.equal(commandExe('C:\\x\\vivaldi.exe --single-argument %1'), 'C:\\x\\vivaldi.exe');
assert.equal(commandExe('rundll32 url.dll'), null);
// only browsers that can make a clean app window get one; DuckDuckGo and Firefox open a normal tab
for (const b of [chrome, edge, 'C:\\B\\brave.exe', 'C:\\V\\vivaldi.exe']) assert.ok(canAppWindow(b), b);
for (const b of [ddg, firefox, 'C:\\O\\opera.exe', null, '']) assert.ok(!canAppWindow(b), String(b));
assert.equal(findBrowser({ find: () => chrome }), chrome);
assert.equal(findBrowser({ find: () => edge }), edge, 'Edge only when it is the default');
assert.equal(findBrowser({ find: () => ddg }), null);
assert.equal(findBrowser({ find: () => null }), null);
// Skynet never looks for Edge by itself any more
assert.doesNotMatch(defaultBrowser.toString() + findBrowser.toString(), /Microsoft.*Edge.*Application/);
// Skynet's own profile, never the person's normal one
assert.equal(profileDir(env), 'C:\\Users\\Fritz\\AppData\\Local\\SkynetBrewer\\AppWindow');
assert.equal(profileDir({ USERPROFILE: 'C:\\Users\\Fritz' }), 'C:\\Users\\Fritz\\AppData\\Local\\SkynetBrewer\\AppWindow');
const args = appArgs('http://localhost:8080', profileDir(env));
assert.ok(args.includes('--app=http://localhost:8080'));
assert.ok(args.some(a => a.startsWith('--user-data-dir=') && a.endsWith('SkynetBrewer\\AppWindow')));
// never syncs saved passwords in from the Microsoft account
assert.ok(args.includes('--disable-sync'));
// an old .bat's waiting "start http://localhost:8080" is found; other Command Prompts are not
const procs = [
  { pid: 10, name: 'cmd.exe', cmd: 'C:\\WINDOWS\\system32\\cmd.exe /c ""C:\\Brewing\\Skynet_Brewer.bat" "' },
  { pid: 30, name: 'cmd.exe', cmd: 'cmd  /c "timeout /t 4 /nobreak >nul & start "" http://localhost:8080"' },
  { pid: 31, name: 'cmd.exe', cmd: 'cmd  /c "timeout /t 4 /nobreak >nul & start "" http://localhost:9090"' },
];
assert.deepEqual(waitingOpeners(procs, 8080), [30]);

// opening: the default browser's app window (Chrome here); the waiting old opener is ended first
{
  const ran = [], killed = [];
  assert.equal(openAppWindow('http://localhost:8080', { platform: 'win32', env, find: () => chrome, run: (e, a) => ran.push([e, a]), list: () => procs, kill: p => killed.push(p) }), 'app');
  assert.deepEqual(killed, [30]);
  assert.equal(ran[0][0], chrome); assert.ok(ran[0][1][0] === '--app=http://localhost:8080');
}
// a default browser with no app window (DuckDuckGo, Firefox): a normal tab, Explorer hands it over
{
  const ran = [];
  assert.equal(openAppWindow('http://localhost:8080', { platform: 'win32', env, find: () => null, run: (e, a) => ran.push([e, a]), list: () => [] }), 'browser');
  assert.deepEqual(ran, [['explorer.exe', ['http://localhost:8080']]]);
}
// SKYNET_WINDOW=browser / none; not on Linux, Mac or Pi; a failure never stops the panel
assert.equal(openAppWindow('u', { platform: 'win32', env: { ...env, SKYNET_WINDOW: 'browser' }, find: () => edge, run: () => {}, list: () => [] }), 'browser');
assert.equal(openAppWindow('u', { platform: 'win32', env: { ...env, SKYNET_WINDOW: 'none' }, run: () => assert.fail() }), 'none');
assert.equal(openAppWindow('u', { platform: 'linux', env, run: () => assert.fail() }), 'none');
assert.equal(openAppWindow('u', { platform: 'win32', env, find: () => edge, run: () => { throw new Error('x'); }, list: () => { throw new Error('y'); } }), 'none');

// closing: only the browser using Skynet's profile, asked nicely first, then made to close
{
  const s = closeScript("C:\\Users\\O'Neil\\AppData\\Local\\SkynetBrewer\\AppWindow");
  assert.ok(s.includes("O''Neil")); assert.ok(s.includes('CloseMainWindow')); assert.ok(s.indexOf('CloseMainWindow') < s.indexOf('Stop-Process'));
  let got = '';
  assert.equal(closeAppWindow({ platform: 'win32', env, run: x => { got = x; } }), true);
  assert.ok(got.includes('SkynetBrewer\\AppWindow'));
  assert.equal(closeAppWindow({ platform: 'darwin', env, run: () => assert.fail() }), false);
  assert.equal(closeAppWindow({ platform: 'win32', env, run: () => { throw new Error('no PowerShell'); } }), false);
}
console.log('appwindow tests passed');
// The beer mug icon (Fritz, 2026-11-05): the clean window shows it on the taskbar, also when minimized
{
  const fs = await import('node:fs');
  for (const f of ['favicon.svg', 'favicon.ico']) assert.ok(fs.existsSync(new URL(`../public/${f}`, import.meta.url)), `public/${f} missing`);
  for (const page of ['index.html', 'login.html', 'help.html']) {
    const html = fs.readFileSync(new URL(`../public/${page}`, import.meta.url), 'utf8');
    assert.match(html, /<link rel="icon" href="favicon\.svg"/, `${page} has no beer mug icon`);
  }
  assert.match(fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8'), /PUBLIC_FILES = new Set\([^)]*'\/favicon\.svg'/, 'the icon must show before sign-in');
  console.log('beer mug icon tests passed');
}
// The Importer's own icon, clinking beer mugs (OakBarn Brewery, 2026-11-08): its window and its Setup shortcuts
{
  const fs = await import('node:fs');
  for (const f of ['public/importer/importer-icon.svg', 'public/importer/importer-icon.ico', 'install/windows/importer.ico']) assert.ok(fs.existsSync(new URL(`../${f}`, import.meta.url)), `${f} missing`);
  assert.match(fs.readFileSync(new URL('../public/importer/index.html', import.meta.url), 'utf8'), /<link rel="icon" href="\/importer\/importer-icon\.svg"/);
  const nsi = fs.readFileSync(new URL('../install/windows/SkynetBrewer.nsi', import.meta.url), 'utf8');
  assert.ok(nsi.split('\n').filter(l => /Skynet BruControl Importer\.lnk/.test(l) && /CreateShortCut/.test(l)).every(l => l.includes('importer.ico')), 'every Importer shortcut has the mugs');
  console.log('importer icon tests passed');
}

// Outside links open in the default browser, not in Skynet's clean window (OakBarn Brewery, 2026-11-12)
{
  const fs = await import('node:fs');
  const ran = [], run = (exe, args) => ran.push([exe, ...args]);
  assert.equal(openInDefaultBrowser('https://www.youtube.com/watch?v=5FsJe4DScDs', { platform: 'win32', run }), true);
  assert.deepEqual(ran, [['explorer.exe', 'https://www.youtube.com/watch?v=5FsJe4DScDs']], 'Explorer hands it to the default browser');
  assert.equal(openInDefaultBrowser('https://en.wikipedia.org/', { platform: 'linux', run }), false, 'not Windows: the page opens it');
  for (const bad of ['file:///C:/Windows/system32/calc.exe', 'javascript:alert(1)', 'C:\\Windows\\notepad.exe', 'ms-settings:', 'https://a:b@x.com/', ''])
    assert.equal(openInDefaultBrowser(bad, { platform: 'win32', run }), false, `never opens ${bad}`);
  assert.equal(ran.length, 1);
  assert.ok(isWebLink('http://example.com') && !isWebLink('ftp://example.com'));
  const ext = fs.readFileSync(new URL('../public/extlinks.js', import.meta.url), 'utf8');
  assert.match(ext, /\/ui\/openlink/); assert.match(ext, /\/api\/openlink/);
  for (const page of ['../public/index.html', '../public/help.html', '../public/importer/index.html'])
    assert.match(fs.readFileSync(new URL(page, import.meta.url), 'utf8'), /src="\/?extlinks\.js"/, `${page} loads extlinks.js`);
  console.log('default browser link tests passed');
}

// Launch Skynet from the Importer (OakBarn Brewery, 2026-12-16: "skynet never loaded from the importer"): the Importer runs with
// SKYNET_WINDOW=none, so the Panel's window must open without it
{
  const { windowEnv: we, openAppWindow: oaw } = await import('../lib/appwindow.js');
  const env = we({ SKYNET_WINDOW: 'none', PATH: 'x' });
  assert.equal(env.SKYNET_WINDOW, undefined); assert.equal(env.PATH, 'x');
  assert.equal(we({ SKYNET_WINDOW: 'browser' }).SKYNET_WINDOW, 'browser', 'a person\'s own choice is kept');
  const ran = [];
  assert.equal(oaw('http://localhost:8080', { platform: 'win32', env: we({ SKYNET_WINDOW: 'none' }), find: () => null, run: (e, a) => ran.push([e, a]), list: () => [] }), 'browser');
  assert.deepEqual(ran, [['explorer.exe', ['http://localhost:8080']]]);
  const imp = (await import('node:fs')).readFileSync(new URL('../importer.js', import.meta.url), 'utf8');
  // 2026-12-18: the Importer's own page moves on to the Panel once it answers, so no second window is opened
  assert.match(imp, /startBrain\(ROOT, \{ log: t => lines\.push\(t\), open: \(\) => 'page' \}\)/);
  assert.match(imp, /launch = \{ state: 'failed', text: lines\.join/);      // a Brain that does not start: the page says why
  const page = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
  assert.match(page, /Still starting… \$\{s\} s/); assert.match(page, /s >= 30/); assert.match(page, /location\.href = `\$\{url\}\/\?from=importer`/);
  // 2026-12-17: Launch Skynet closes the Importer once the Panel is started, and the Panel says "Launched from Skynet Importer"
  assert.match(imp, /\/api\/launch-skynet[\s\S]{0,1200}code === 0[\s\S]{0,200}process\.exit\(0\)/);
  assert.match(fs.readFileSync(new URL('../public/themeboot.js', import.meta.url), 'utf8'), /from=importer[\s\S]*skynet\.fromImporter/);
  assert.match(fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), /toast\('Launched from Skynet Importer'\)/);
  console.log('Launch Skynet window tests passed');
}
