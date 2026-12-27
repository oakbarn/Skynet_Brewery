// Starting fresh in the Importer (OakBarn Brewery, 2026-12-27: "In the importer I said start afresh and this still came up"; "If I start
// afresh, I want to start afresh"). Restart Fresh on Welcome or page 2, before a file was picked, cleared nothing: it only cleared the
// file being worked on, and none was picked yet, so "You were part way through" stayed and came back on page 5. Now it clears the file
// the Welcome page offers, the next file picked starts fresh, a run never offers back its own answers, and every fresh start forgets
// the red "You already exported a file" box (the exported file stays).
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const page = fs.readFileSync(path.join(ROOT, 'public', 'importer', 'importer.js'), 'utf8');
const fn = name => { const i = page.indexOf(name); assert.ok(i >= 0, name); return page.slice(i, page.indexOf('\n}\n', i)); };

// Restart Fresh: the file picked, else the one the Welcome page offers; both boxes hidden; the next pick starts fresh; a new run
const rf = fn('async function restartFresh()');
assert.match(rf, /const file = state\.sel \|\| state\.leftOff\?\.file/);
assert.match(rf, /if \(file\) await api\('POST', '\/api\/progress', \{ file, clear: true \}\)/);
assert.match(rf, /leftOff: null, freshNext: true/);
assert.match(rf, /'#resume', '#leftOff'/);
assert.match(rf, /RUN = newRun\(\)/);
assert.match(rf, /forgetExport\(\)/);
// the next file picked after it starts fresh; a run's own answers are never offered back
assert.match(page, /if \(state\.freshNext\) \{ state\.freshNext = false; await api\('POST', '\/api\/progress', \{ file: state\.sel, clear: true \}\); \}/);
assert.match(page, /pr\.data\.run === RUN\) state\.resume = \{ \.\.\.pr\.data, ownRun: true \}/);
assert.match(page, /buildPage: state\.buildPage, run: RUN \}/);
assert.match(page, /if \(state\.resume\?\.ownRun\) return convert/);
// Start over (Welcome) and Start again (page 5, box and Next) forget the red box too
assert.equal((page.match(/forgetExport\(\);/g) ?? []).length, 4, 'Restart Fresh, Start over, Start again (box), Start again (Next)');

// the server: /api/fresh forgets the export shown on Welcome; a later export shows again; the file is not deleted
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'impfresh-'));
const imp = path.join(tmp, 'Import'); fs.mkdirSync(imp);
const latest = path.join(imp, 'import.json'); fs.writeFileSync(latest, '{}');
const port = 20000 + Math.floor(Math.random() * 20000);
const child = spawn(process.execPath, ['importer.js'], { cwd: ROOT, env: { ...process.env, HOME: tmp, SKYNET_IMPORT_DIR: imp, IMPORTER_PORT: String(port), IMPORTER_BUILD_PORT: String(port + 1), SKYNET_WINDOW: 'none' }, stdio: 'ignore' });
const url = p => `http://127.0.0.1:${port}${p}`;
const H = { 'content-type': 'application/json', 'x-skynet-importer': '1' };
try {
  let up = false;
  for (let i = 0; i < 50 && !up; i++) { try { up = (await fetch(url('/api/ping'), { headers: H })).ok; } catch { await new Promise(r => setTimeout(r, 200)); } }
  assert.ok(up, 'Importer started');
  assert.ok((await (await fetch(url('/api/start'), { headers: H })).json()).exported, 'red box before');
  assert.ok((await fetch(url('/api/fresh'), { method: 'POST', headers: H, body: '{}' })).ok);
  assert.equal((await (await fetch(url('/api/start'), { headers: H })).json()).exported, null, 'red box gone after a fresh start');
  assert.ok(fs.existsSync(latest), 'the exported file stays');
  const t = new Date(Date.now() + 5000); fs.utimesSync(latest, t, t);
  assert.ok((await (await fetch(url('/api/start'), { headers: H })).json()).exported, 'a new export shows again');
} finally { child.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
console.log('importerfresh: Restart Fresh, Start over and Start again start fresh; red box forgotten');
