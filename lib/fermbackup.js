// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Fermentation Rule (Rule 16.20; OakBarn Brewery, 2026-12-21, typing fixed: "Data is kept on a recurring basis as to the timing and
// updated and the Backup is maybe every 5 minutes and there are two copies that rotate so if a shut down happens you will have a backup
// if the shutdown occurs in the middle of a Backup. But only two copies of a Backup and not a big data file. If a Shutdown occurred, the
// Fermentation starts at the point + any elapsed time as the backup has a datetime stamp and the restart can know the current datetime").
//   - Every 5 minutes the Brain writes ONE small file, taking turns: data/ferment_backup_1.json, then _2, then _1 ... Each has the
//     date and time it was written (Skynet's clock), every fermentor's batch and Status, and a check number, so a file cut off by a
//     power cut in the middle of being written is known to be bad and the other one is used.
//   - When the Brain starts, the newest good backup gives back a batch the Schema lost, and its date and time tells whether the clock
//     can be right: a clock that reads earlier than the last backup is wrong (a Raspberry Pi has no battery clock: with no internet it
//     starts at about the time it was shut down), and so is one more than a year later. Then every schedule holds where it is and an
//     Alarm asks a brewer to check the clock (lib/engine.js _fermClockWait).
//   - The running schedules start again by themselves: the one exception to Rule 6.31.3 (nothing comes back On after a restart).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { isFermenterVessel, fermProcName } from '../public/fermschedule.js';

export const BACKUP_MS = 5 * 60000;
export const BACKUP_FILES = ['ferment_backup_1.json', 'ferment_backup_2.json'];
export const CLOCK_FILE = 'ferment_clock.json';
export const LATE_MS = 366 * 86400000;      // a clock more than a year after the last backup is not believed
const check = body => crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 16);
const fermentors = config => (config?.graphics ?? []).filter(isFermenterVessel);

// what a backup keeps: each fermentor's batch and Status (small: a few rows each)
export function backupBody(config, stamp) {
  const batches = {};
  for (const g of fermentors(config)) if (g.fermBatch || g.fermStatus) batches[g.name] = { status: g.fermStatus ?? '', batch: g.fermBatch ?? null };
  return { stamp, batches };
}
// the slot to write next: the one with the older date and time inside it, or the one that is missing or bad (the file's own time is
// not used: it comes from the same clock that may be wrong)
export function nextSlot(dir) {
  const t = BACKUP_FILES.map(f => { try { const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); return o.check === check({ stamp: o.stamp, batches: o.batches }) && Number.isFinite(o.stamp) ? o.stamp : -1; } catch { return -1; } });
  return t[0] <= t[1] ? 0 : 1;
}
export function writeBackup(dir, config, stamp, slot = nextSlot(dir)) {
  const body = backupBody(config, stamp);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, BACKUP_FILES[slot]), JSON.stringify({ ...body, check: check(body) }));
  return slot;
}
// the newest backup that is whole (its check number fits), or null
export function readBackup(dir) {
  let best = null;
  for (const f of BACKUP_FILES) {
    let o; try { o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
    if (!o || typeof o !== 'object' || !Number.isFinite(o.stamp) || o.check !== check({ stamp: o.stamp, batches: o.batches })) continue;
    if (!best || o.stamp > best.stamp) best = { ...o, file: f };
  }
  return best;
}
// '' when the clock can be right, else why not (the words go into the Alarm's ask)
export function clockSuspect(now, stamp) {
  if (!Number.isFinite(stamp)) return '';
  if (now < stamp - 60000) return `earlier than the last backup (${new Date(stamp).toLocaleString()})`;
  if (now > stamp + LATE_MS) return `more than a year after the last backup (${new Date(stamp).toLocaleString()})`;
  return '';
}
// a batch the Schema does not have any more (its file older than the backup, or lost) comes back from the backup. Returns the names.
export function restoreBatches(config, backup) {
  const out = [];
  if (!backup?.batches) return out;
  for (const g of fermentors(config)) {
    const b = backup.batches[g.name];
    if (!b?.batch || g.fermBatch || g.fermLast?.cleanedAt > (b.batch.filledAt ?? 0)) continue;
    g.fermBatch = b.batch; if (b.status) g.fermStatus = b.status;
    out.push(g.name);
  }
  return out;
}
// the fermentors whose schedule was running (started, not ended): their Processes start again
export const runningFermentors = config => fermentors(config).filter(g => g.fermBatch?.startedAt).map(g => ({ g, process: fermProcName(g) }));

// Skynet's clock offset (Use this computer's time): kept so a restart keeps it until the clock is checked again
export function readOffset(dir) { try { const o = JSON.parse(fs.readFileSync(path.join(dir, CLOCK_FILE), 'utf8')); return Number.isFinite(o?.offset) ? o.offset : 0; } catch { return 0; } }
export function writeOffset(dir, offset) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, CLOCK_FILE), JSON.stringify({ offset, at: Date.now() })); }
// a screen's time against Skynet's: more than 2 minutes apart is worth asking about
export const CLOCK_ASK_MS = 2 * 60000;
export const clockApart = (screenMs, skyMs) => Number.isFinite(+screenMs) && Math.abs(+screenMs - skyMs) > CLOCK_ASK_MS;
