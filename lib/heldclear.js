// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Clear what the import holds for later (OakBarn Brewery, 2026-12-31, spelling fixed: "ok BUT A METHOD TO CLEAR ALL THE HELD ONES IF THEY
// ARE NEVER GOING BACK TO BruControl"; Rule 15.5 point 8).
//
// The Importer's file carries the old program's Workspaces, Scripts, Globals, Inspectors and the items marked to bring in later (an
// Emergency Off button, PR 1096) in its `bru` part, for ☰ Menu > Import my Workspaces and Scripts. A brewer who is never going back can
// delete them: the `bru` part is taken out of each Importer's file in the Import folder (and of the file the Setup Interview opened, where
// that is somewhere else), and the file is marked `bruCleared` with the time. Nothing else changes:
//   - the rest of each file stays, so the Setup Interview can still read its Interfaces and Ports (Clear the import, Start Over) and its
//     Graphs;
//   - the Schemas, their Devices, Tabs and Processes are not touched (they are the Brain's own, not the file's);
//   - the old program's own files (its .brucfg, and the Import Copy of it in Import\BruControl) are never touched;
//   - the firmware backups (<data>/firmware-backups, for ↩ Put the old firmware back) are never touched;
//   - the Importer's answers (progress.json) and the pictures and sounds file (_media.json) are not Importer's Schema files and are left.
// It can't be undone: a new export from the Importer brings them back.
import fs from 'node:fs';
import path from 'node:path';
import { listJsonFiles } from './importer.js';

// what one Importer's file still holds for later (null: it holds nothing, or it is not an Importer's file)
export function heldCounts(file) {
  const b = file?.bru;
  if (!b || typeof b !== 'object') return null;
  const els = Array.isArray(b.elements) ? b.elements : [], scripts = Array.isArray(b.scripts) ? b.scripts : [];
  const s = file.schema ?? {};
  const later = els.filter(x => x.as === 'later');
  return {
    tabs: Array.isArray(s.workspaces) ? s.workspaces.length : 0,
    scripts: scripts.length,
    autoStart: scripts.filter(x => x.autoStart).length,
    globals: els.filter(x => x.as === 'global').length,
    inspectors: (s.elements ?? []).filter(e => e.type === 'processWidget' && String(e.bru?.variable ?? '').trim()).length,
    later: later.map(x => x.display || x.name).filter(Boolean),
    elements: els.length,
  };
}

// the file with nothing held: `bru` taken out, marked with when (an ISO time)
export function clearHeldFile(file, when = new Date().toISOString()) {
  const out = { ...file };
  delete out.bru;
  out.bruCleared = when;
  return out;
}

const readJson = (f, fsys) => JSON.parse(fsys.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));

// every Importer's file that still holds something: the Import folder's .json files (two levels down, as the Setup Interview lists them)
// and extra paths (the file the Setup Interview opened). [{ path, name, counts }]
export function findHeld(folder, extra = [], fsys = fs) {
  const seen = new Set(), out = [];
  const look = (full, name) => {
    const key = path.resolve(full).toLowerCase();
    if (seen.has(key)) return; seen.add(key);
    let f; try { f = readJson(full, fsys); } catch { return; }
    const counts = heldCounts(f);
    if (counts) out.push({ path: full, name, counts });
  };
  for (const x of listJsonFiles(folder, fsys).files) look(x.path, x.name);
  for (const p of extra) if (p && /\.json$/i.test(p) && fsys.existsSync(p)) look(p, path.basename(p));
  return out;
}

// all files added up, for the one warning
export function heldTotals(found) {
  const t = { files: found.length, tabs: 0, scripts: 0, autoStart: 0, globals: 0, inspectors: 0, elements: 0, later: [] };
  // the Importer writes the same export twice (its dated name and import.json): the biggest of each count, not the sum, is what the
  // brewer has; the held later items are listed once each
  for (const { counts: c } of found) {
    for (const k of ['tabs', 'scripts', 'autoStart', 'globals', 'inspectors', 'elements']) t[k] = Math.max(t[k], c[k]);
    for (const n of c.later) if (!t.later.includes(n)) t.later.push(n);
  }
  return t;
}

// take the held part out of each file; a file that can't be written is listed, the others are still cleared
export function clearHeld(found, { fsys = fs, when = new Date().toISOString() } = {}) {
  const cleared = [], failed = [];
  for (const x of found) {
    try {
      const f = readJson(x.path, fsys);
      if (!heldCounts(f)) continue;
      fsys.writeFileSync(x.path, JSON.stringify(clearHeldFile(f, when), null, 2));
      cleared.push(x.name);
    } catch (e) { failed.push(`${x.name} (${e.message})`); }
  }
  return { cleared, failed, when };
}
