// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Starts the Brain in the Background (Rule 6.32, OakBarn Brewery 2026-11-14: "Maybe Change that the Brain is in the Back ground and
// somewhat separate on a Computer"). Skynet_Brewer.bat (and Skynet_Importer.bat) run this last:
//
//   node lib\startbrain.js <panel folder>            the Brain (server.js)
//   node lib\startbrain.js <panel folder> importer   the BruControl Importer (importer.js)
//
// The Brain runs with no window on the screen (Windows gives it its own hidden window, so Windows still tells it when the computer
// shuts down, restarts or signs out, Rule 6.31). What it writes goes to data\brain.log (the Importer's to data\importer.log). Once it
// answers, this opens the panel window (Rule 2.36) and ends, and the .bat's black window closes. It did not start: the last lines of
// the log are shown and the window stays. Already running: only the panel window opens.
//
//   node lib\startbrain.js <panel folder> panel     Open Skynet Panel (Start menu): the panel window only; the Brain is started first if needed
//
// The panel window is opened HERE, by the program the person double-clicked, never by the Brain in the Background (OakBarn Brewery,
// 2026-11-14: "Full installer only starts the Brain"): a program with no window of its own can't bring a window to the front, so the
// panel window did not show.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { panelPort } from './stoppanel.js';
import { openAppWindow, importerProfileDir } from './appwindow.js';
import { spawnInBackground } from './brainstate.js';

export const IMPORTER_PORT = 8095;
export const START_WAIT_MS = 90000;     // a first start (samples copied, pictures made) can take a while

const listening = port => new Promise(done => {
  const s = net.connect({ host: '127.0.0.1', port });
  s.setTimeout(1000, () => { s.destroy(); done(false); });
  s.once('connect', () => { s.destroy(); done(true); });
  s.once('error', () => done(false));
});
export const lastLines = (text, n = 25) => String(text ?? '').split(/\r?\n/).filter(l => l.trim()).slice(-n).join('\n');

export function brainJob(root, kind = 'brain') {
  const importer = kind === 'importer';
  return {
    script: path.join(root, importer ? 'importer.js' : 'server.js'),
    port: importer ? IMPORTER_PORT : panelPort(root),
    log: path.join(root, 'data', importer ? 'importer.log' : 'brain.log'),
    name: importer ? 'The BruControl Importer' : 'The Skynet Brain',
  };
}

// The panel (or Importer) window, opened by this program (see above). Returns what openAppWindow did.
export function openWindow(job, kind, open = openAppWindow) {
  return open(`http://localhost:${job.port}`, { port: job.port, ...(kind === 'importer' ? { profile: importerProfileDir() } : {}) });
}

// Returns 0 (running in the Background, its window opened) or 1 (did not start; the .bat keeps its window open so the reason can be read)
export async function startBrain(root, { kind = 'brain', wait = START_WAIT_MS, log = console.log, spawnFn = spawn, isListening = listening, open = openAppWindow, env = process.env, platform = process.platform } = {}) {
  const job = brainJob(root, kind);
  const show = () => { const how = openWindow(job, kind, open); if (how === 'none') log(` Open http://localhost:${job.port} in a browser.`); };
  if (await isListening(job.port)) { log(` ${job.name} is already running in the Background. Opening its window.`); show(); return 0; }
  fs.mkdirSync(path.dirname(job.log), { recursive: true });
  // a new log each start (the old one is kept once as .old), so it never grows without end
  try { if (fs.existsSync(job.log)) fs.renameSync(job.log, job.log + '.old'); } catch { /* still in use: written after it */ }
  // Windows: the log is written by cmd (its own hidden window, PR 965 test run item 1), so no handle of this window is passed on
  const out = fs.openSync(job.log, 'a');
  if (platform === 'win32') fs.closeSync(out);
  // SKYNET_WINDOW=none: the Brain in the Background never opens the window itself; this program does, once it answers
  // (spawnInBackground: it must outlive this program, which ends a moment after the window opens)
  const child = spawnInBackground({ args: ['--no-warnings', path.basename(job.script)], cwd: root, env: { ...env, SKYNET_WINDOW: 'none' }, out: platform === 'win32' ? 'ignore' : out, log: job.log, platform, spawnFn });
  let ended = null;
  // Windows: what ends at once is cmd, which started the Brain (only a failed cmd counts); elsewhere it is the Brain itself
  child.on?.('exit', code => { if (platform !== 'win32' || code) ended = code ?? 1; });
  child.on?.('error', () => { ended = 1; });
  child.unref?.();
  if (platform !== 'win32') fs.closeSync(out);
  const end = Date.now() + wait;
  while (Date.now() < end) {
    if (await isListening(job.port)) {
      log(` ${job.name} is running in the Background. Opening its window; this window closes now.`);
      show();
      return 0;
    }
    if (ended !== null) break;
    await new Promise(r => setTimeout(r, 500));
  }
  let text = ''; try { text = fs.readFileSync(job.log, 'utf8'); } catch { }
  log(`\n ${job.name} did not start. The last lines of ${job.log}:\n`);
  log(lastLines(text) || ' (nothing was written)');
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // the window is opened (a moment for the browser to start) before this ends
  startBrain(path.resolve(process.argv[2] ?? '.'), { kind: process.argv[3] === 'importer' ? 'importer' : 'brain' }).then(code => setTimeout(() => process.exit(code), code ? 0 : 1500));
}
