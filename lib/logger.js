// The brew database: a SQLite file on the Brain (built into Node.js, nothing to install, free, SQL).
// Any Device or Widget can send readings to it (Fritz, 2026-10-30). Its .database setting (config "database":
// { frequency, every, interval, at, process, attribute }) says when:
//   none      never
//   ondemand  only by a Process "send_db" line, the API or the Log now button
//   change    every time the value changes (at most 10 times a second, the last change is never lost)
//   clicked   When Clicked: each time someone sets it on its Tab (a tap, then Set), even to the same value (Fritz, 2026-11-05)
//   process   when the Process named in "process" starts, and never at any other time
//   datetime  one time, at the date and time in "at" (2026-11-01T06:00)
//   clock     every day at the clock time in "at" (like "12 AM", "6:30 PM" or "18:30") (Fritz, 2026-11-04)
//   second | minute | hour   shortcuts: every 1 second / minute / hour (Fritz, 2026-11-06)
//   midnight  shortcut: every day at midnight (12 AM)
//   ms | seconds | minutes | hours | days   every N (whole number "every") of that unit
//   hms       every "interval" given as 00:00:00
// Only "clock" and "datetime" use "at"; the Every modes have no clock time (Fritz, 2026-11-04: the clock time
// box shows only for At clock time).
// "attribute" picks what is sent (its main value when empty: .value, .state, .active ...).
// "groups" (Database Groups, Rule 6.14, Fritz 2026-11-06): a list of Group keys. An item in one or more Groups is sent by its
// setting above ONLY while one of its Groups is started (start_db_group Mash ... stop_db_group Mash). Without Groups it is
// sent all the time. On demand (send_db Name, Log now, the API) always works; send_db_group Name sends the whole Group once.
// Every Group is stopped when the Brain starts.
//
// Each reading is kept with its time and the item's hidden key (Fritz, 2026-10-30), so a query with today's name finds the
// readings it had under an older name too. The name at the time is kept beside it. The key never leaves the Brain: lists and
// CSV files show the item's name now (Rule 3.10).
import { clock } from './simclock.js';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { toNum, toStr, plain, parseTime, parseClock } from './values.js';
import { cleanName, mainProp } from './store.js';
import { KEY } from './keys.js';
import { groupByName, groupById, itemGroups } from './dbgroups.js';

export const LOG_MODES = ['none', 'ondemand', 'change', 'clicked', 'process', 'datetime', 'clock', 'second', 'minute', 'hour', 'midnight', 'ms', 'seconds', 'minutes', 'hours', 'days', 'hms'];
const UNIT_MS = { ms: 1, seconds: 1000, minutes: 60_000, hours: 3600_000, days: 86_400_000 };
const SHORTCUT_MS = { second: 1000, minute: 60_000, hour: 3600_000 };     // Every second / minute / hour (no N)
const MIN_MS = 100;                    // fastest interval, and the fastest "On value change"
const DAY = 86_400_000;
const PASSIVE = ['none', 'ondemand', 'process', 'change', 'clicked'];

export const dbOf = el => (el?.database?.frequency && el.database.frequency !== 'none') ? el.database : null;
const attrOf = el => String(el?.database?.attribute || mainProp(el) || 'value').toLowerCase();

// Interval in ms for a database setting, or 0 when it is not a time mode / not valid
export function intervalMs(lg) {
  if (!lg) return 0;
  const f = lg.frequency;
  if (f in SHORTCUT_MS) return SHORTCUT_MS[f];
  if (f === 'hms') { const s = parseTime(lg.interval ?? ''); return s > 0 ? Math.max(MIN_MS, s * 1000) : 0; }
  if (!(f in UNIT_MS)) return 0;
  const n = Math.max(1, Math.round(toNum(lg.every ?? 1)));
  return Math.max(MIN_MS, n * UNIT_MS[f]);
}

// Next write time after "now" for "At clock time" (every day at "at"), or an interval lined up with a clock time
export function nextAt(lg, now = Date.now()) {
  const daily = lg?.frequency === 'clock' || lg?.frequency === 'midnight';
  const iv = daily ? DAY : intervalMs(lg), at = lg?.frequency === 'midnight' ? 0 : parseClock(lg?.at);
  if (!iv || at === null) return null;
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  const anchor = new Date(d.getTime() + at * 1000);
  if (iv % DAY === 0) {                                  // whole days: step by calendar days so daylight saving does not shift it
    const days = iv / DAY, t = new Date(anchor);
    while (t.getTime() <= now) t.setDate(t.getDate() + days);
    return t.getTime();
  }
  const k = Math.floor((now - anchor.getTime()) / iv) + 1;
  return anchor.getTime() + k * iv;
}

// "At a date and time": 2026-11-01T06:00 (local time) -> epoch ms, or null
export function dateTimeMs(at) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(at ?? '').trim());
  if (!m) return null;
  const t = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0)).getTime();
  return Number.isFinite(t) ? t : null;
}

export class Logger {
  constructor(store, dbFile) {
    this.store = store;
    fs.mkdirSync(path.dirname(dbFile), { recursive: true });
    this.db = new DatabaseSync(dbFile);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS samples (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts INTEGER NOT NULL,          -- epoch milliseconds
        name TEXT NOT NULL,           -- the item's name at the time
        value TEXT,                   -- value as text (always filled)
        num REAL,                     -- value as number when it is numeric (for graphs)
        reason TEXT                   -- interval | group:<Group> | ondemand | change | datetime | api | start:<process>
      );
      CREATE INDEX IF NOT EXISTS ix_samples_name_ts ON samples(name, ts);`);
    // the hidden key (Fritz, 2026-10-30) and the attribute sent: older databases get the columns once
    const cols = new Set(this.db.prepare('PRAGMA table_info(samples)').all().map(c => c.name));
    if (!cols.has('key')) this.db.exec('ALTER TABLE samples ADD COLUMN key TEXT');
    if (!cols.has('attr')) this.db.exec('ALTER TABLE samples ADD COLUMN attr TEXT');
    this.db.exec('CREATE INDEX IF NOT EXISTS ix_samples_key_ts ON samples(key, ts)');
    this.ins = this.db.prepare('INSERT INTO samples (ts, name, value, num, reason, key, attr) VALUES (?, ?, ?, ?, ?, ?, ?)');
    this.last = new Map();     // name -> last interval write time
    this.next = new Map();     // name -> next write time (clock-time "at" schedules)
    this.done = new Set();     // "datetime" writes already made (name + time)
    this.started = Date.now();
    this.live = new Set();     // the keys of the Database Groups started now (start_db_group); none when the Brain starts
    this.changeAt = new Map(); // name -> last "On value change" write time
    this.pending = new Map();  // name -> timer for a change that came too soon after the last one
    this.giveKeys();
    store.on('config', () => { this.next.clear(); this.giveKeys(); this.alsoSent = null; });
    store.on('change', (name, prop) => this.changed(name, prop));
    this.timer = setInterval(() => this.tick(), 50);
  }

  // readings written before keys were kept get their item's key (by the name they were written under)
  giveKeys() {
    try {
      const up = this.db.prepare('UPDATE samples SET key = ? WHERE key IS NULL AND name = ?');
      for (const el of this.store.list()) if (el[KEY]) up.run(el[KEY], el.name);
    } catch { /* closed */ }
  }

  // the readings a Skynet ESP32 logged while the Brain was away (its fermentation log): [{ ts, name, value, est }]. A reading already
  // here (the same Device and time) is not written twice, so a log sent again after a dropped link does no harm.
  addLog(rows) {
    const seen = this.db.prepare("SELECT 1 FROM samples WHERE name = ? AND ts = ? AND reason LIKE 'esp32 log%' LIMIT 1");
    let n = 0;
    this.db.exec('BEGIN');
    try {
      for (const r of rows) {
        const el = this.store.get(r.name); if (!el || seen.get(el.name, r.ts)) continue;
        this.ins.run(r.ts, el.name, toStr(r.value), r.value, r.est ? 'esp32 log (estimated time)' : 'esp32 log', el[KEY] ?? null, 'value'); n++;
      }
      this.db.exec('COMMIT');
    } catch (x) { this.db.exec('ROLLBACK'); throw x; }
    return n;
  }

  logged() { return [...this.store.list(), ...(this.store.manualValves?.() ?? [])].filter(dbOf); }      // a Hose Bib too (Rule 18.49)

  write(name, reason, only) {
    const el = this.store.get(name), attr = only || attrOf(el);
    this._row(el, attr, reason);
    // a Graph draws this hydrometer's temperature (Rule 1.26, a Channel's Value): it is sent beside the gravity, at the same times
    if (!only) for (const a of this.alsoOf(el.name)) if (a !== attr) { try { this._row(el, a, reason); } catch { /* no such reading */ } }
  }
  _row(el, attr, reason) {
    const v = plain(this.store.getProp(el.name, attr));
    const n = typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : (Number.isFinite(+v) && String(v).trim() !== '' ? +v : null);
    this.ins.run(Date.now(), el.name, toStr(v), n, clock.active ? 'sim ' + reason : reason, el[KEY] ?? null, attr);   // simulated brews are marked in the log
  }
  // the readings a Graph draws from an item besides its own (a hydrometer's temperature): [attr ...]
  alsoOf(name) {
    if (!this.alsoSent) {
      this.alsoSent = new Map();
      for (const g of this.store.list('graph')) for (const i of [1, 2]) {
        const n = g[`ch${i}Element`], a = g[`ch${i}Value`];
        if (n && a === 'temperature' && this.store.get(n)?.type === 'hydrometer') { const k = this.store.get(n).name; if (!this.alsoSent.has(k)) this.alsoSent.set(k, new Set()); this.alsoSent.get(k).add(a); }
      }
    }
    return this.alsoSent.get(name) ?? [];
  }

  // Send it now (a Process send_db line, the API, Log now): any Device or Widget with a value
  // attr (Name.Attribute DBSend): send that one attribute instead of its What to send
  logNow(name, reason = 'ondemand', attr) {
    name = cleanName(name);
    const el = this.store.get(name);
    if (!el) throw new Error(`send_db: there is no "${name}"`);
    if (!attr && !mainProp(el) && !el.database?.attribute) throw new Error(`send_db: "${name}" has no value to send`);
    if (attr) { try { this.store.getProp(el.name, attr); } catch (x) { throw new Error(`DBSend: "${name}" has no .${attr}`); } }
    this.write(el.name, reason, attr);
  }

  // Database Groups (Rule 6.14). An item may be sent by its own setting now: it is in no Group, or one of its Groups is started.
  // A Group key that is gone does not hold an item back.
  mayWrite(el) {
    const gs = itemGroups(el?.database).filter(id => groupById(this.store.config, id));
    return !gs.length || gs.some(id => this.live.has(id));
  }
  _group(cmd, name) {
    const g = groupByName(this.store.config, cleanName(name));
    if (!g) throw new Error(`${cmd}: there is no Group named "${cleanName(name)}" (a Group is made in an item's Database and .API box)`);
    return g;
  }
  inGroup(g) { return this.logged().filter(el => itemGroups(el.database).includes(g.id)); }
  // start_db_group Mash: every item in Mash is sent by its own setting from now on, until stop_db_group Mash. Returns how many.
  startGroup(name) {
    const g = this._group('start_db_group', name);
    if (!this.live.has(g.id)) { this.live.add(g.id); for (const el of this.inGroup(g)) { this.last.delete(el.name); this.next.delete(el.name); } }
    return this.inGroup(g).length;
  }
  // stop_db_group Mash: its items stop being sent (an item also in another started Group keeps going)
  stopGroup(name) {
    const g = this._group('stop_db_group', name);
    this.live.delete(g.id);
    return this.inGroup(g).length;
  }
  liveGroups() { return [...this.live].map(id => groupById(this.store.config, id)?.name).filter(Boolean); }
  // send_db_group Group_Name: every item in that Group is sent now, once, started or not (it is On demand). Returns how many.
  sendGroup(name) {
    const g = this._group('send_db_group', name);
    let n = 0;
    for (const el of this.inGroup(g)) { try { this.write(el.name, 'group:' + g.name); n++; } catch { /* removed */ } }
    return n;
  }

  // "When a Process starts": a Process just started -> write every item that names it
  scriptStarted(script) {
    script = cleanName(script);
    for (const el of this.logged()) {
      if (el.database.frequency === 'process' && cleanName(el.database.process) === script && this.mayWrite(el)) {
        try { this.write(el.name, 'start:' + script); } catch { /* removed */ }
      }
    }
  }

  // "When Clicked": someone set it on its Tab (POST /ui/set). Sent each time, even when the value did not change.
  clicked(name, prop) {
    const el = this.store.get(cleanName(name));
    if (dbOf(el)?.frequency !== 'clicked' || String(prop).toLowerCase() !== attrOf(el) || !this.mayWrite(el)) return false;
    this.write(el.name, 'clicked'); return true;
  }

  // "On value change": at most one write per 100 ms; a change that comes sooner is written when the 100 ms are up
  changed(name, prop) {
    const el = this.store.get(name);
    if (dbOf(el)?.frequency !== 'change' || String(prop).toLowerCase() !== attrOf(el) || !this.mayWrite(el)) return;
    const now = Date.now(), wait = MIN_MS - (now - (this.changeAt.get(name) ?? 0));
    // the 100 ms count from the end of the write: a slow first write (the database file opening) never lets the next change straight in
    if (wait <= 0) { this.changeAt.set(name, now); try { this.write(name, 'change'); } catch { /* removed */ } this.changeAt.set(name, Date.now()); return; }
    if (this.pending.has(name)) return;
    this.pending.set(name, setTimeout(() => {
      this.pending.delete(name); this.changeAt.set(name, Date.now());
      try { if (this.mayWrite(this.store.get(name))) this.write(name, 'change'); } catch { /* removed */ }
    }, wait));
  }

  tick() {
    const now = Date.now();
    for (const el of this.logged()) {
      const lg = el.database; if (PASSIVE.includes(lg.frequency)) continue;
      const may = this.mayWrite(el);         // in a Group that is not started: its times pass and nothing is sent
      try {
        if (lg.frequency === 'datetime') {       // once, at that date and time (one that was already past when the Brain started is skipped)
          const t = dateTimeMs(lg.at), id = el.name + '@' + lg.at;
          if (t !== null && now >= t && t >= this.started && !this.done.has(id)) { this.done.add(id); if (may) this.write(el.name, 'datetime'); }
          continue;
        }
        if (lg.frequency === 'clock' || lg.frequency === 'midnight') {          // every day at that clock time (midnight: 12 AM)
          let due = this.next.get(el.name);
          if (due === undefined) { due = nextAt(lg, now); this.next.set(el.name, due); }
          if (due !== null && now >= due) { if (may) this.write(el.name, 'interval'); this.last.set(el.name, now); this.next.set(el.name, nextAt(lg, now)); }
          continue;
        }
        const every = intervalMs(lg); if (!every || !may) continue;
        const last = this.last.get(el.name) ?? 0;
        if (now - last >= every) { this.write(el.name, 'interval'); this.last.set(el.name, last && now - last < every * 2 ? last + every : now); }
      } catch (e) { /* item removed mid-tick */ }
    }
  }

  // The item a name stands for now: its key (readings under any older name) and, for readings from before keys, the name
  _who(name) {
    const el = this.store.get(cleanName(name));
    return el?.[KEY] ? { sql: '(key = ? OR (key IS NULL AND name = ?))', args: [el[KEY], el.name] } : { sql: 'name = ?', args: [cleanName(name)] };
  }
  // rows out: the name is the item's name now, and the key stays on the Brain
  // A hydrometer's temperature sent beside its gravity (a Graph draws it) is listed as Name.temperature, so a CSV file keeps them apart
  _out(rows) {
    return rows.map(({ key, attr, ...r }) => {
      const name = (key && this.store.byKey.get(key)) || r.name;
      return { ...r, name: attr === 'temperature' && this.store.get(name)?.type === 'hydrometer' ? name + '.temperature' : name };
    });
  }

  query({ name, from, to, limit = 1000 } = {}) {
    const where = [], args = [];
    if (name) { const w = this._who(name); where.push(w.sql); args.push(...w.args); }
    if (from) { where.push('ts >= ?'); args.push(Number(from)); }
    if (to) { where.push('ts <= ?'); args.push(Number(to)); }
    const sql = `SELECT ts, name, value, num, reason, key, attr FROM samples ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ts DESC LIMIT ?`;
    args.push(Math.min(Number(limit) || 1000, 100000));
    return this._out(this.db.prepare(sql).all(...args));
  }

  // Everything for a CSV file: oldest first, any number of names (none = all), up to 500,000 readings
  exportRows({ names = [], from, to } = {}) {
    const where = [], args = [];
    if (names.length) { const ws = names.map(n => this._who(n)); where.push('(' + ws.map(w => w.sql).join(' OR ') + ')'); for (const w of ws) args.push(...w.args); }
    if (from) { where.push('ts >= ?'); args.push(Number(from)); }
    if (to) { where.push('ts <= ?'); args.push(Number(to)); }
    return this._out(this.db.prepare(`SELECT ts, name, value, num, reason, key, attr FROM samples ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ts, id LIMIT 500000`).all(...args));
  }

  // A Graph Widget's lines (Rule 1.26): for each name, its number readings from..to averaged into at most `points` steps,
  // oldest first, as [[ms, value], ...]. A name with no readings gives an empty list.
  graphSeries({ names = [], from, to, points = 400 } = {}) {
    const out = {}, f = Number(from) || 0, t = Number(to) || Date.now();
    const step = Math.max(1, Math.ceil((t - f) / Math.max(10, Math.min(2000, Number(points) || 400))));
    for (const n of names) {
      // "Name|temperature": a hydrometer's temperature; "Name": its own readings (never the temperature sent beside them)
      const [nm, attr] = String(n).split('|'), w = this._who(nm);
      const which = attr ? ' AND attr = ?' : this.store.get(cleanName(nm))?.type === 'hydrometer' ? " AND (attr IS NULL OR attr <> 'temperature')" : '';
      out[n] = this.db.prepare(`SELECT MIN(ts) + (MAX(ts) - MIN(ts)) / 2 AS ts, AVG(num) AS num FROM samples WHERE ${w.sql}${which} AND ts >= ? AND ts <= ? AND num IS NOT NULL GROUP BY (ts - ?) / ? ORDER BY ts`)
        .all(...w.args, ...(attr ? [attr.toLowerCase()] : []), f, t, f, step).map(r => [Math.round(r.ts), r.num]);
    }
    return out;
  }

  // One line per item (by key; readings from before keys by name), under its name now
  names() {
    const rows = this.db.prepare(`SELECT key, name, COUNT(*) AS count, MAX(ts) AS lastTs FROM samples GROUP BY COALESCE(key, 'name:' || name)`).all();
    const by = new Map();
    for (const r of rows) {
      const name = (r.key && this.store.byKey.get(r.key)) || r.name, o = by.get(name);
      if (o) { o.count += r.count; o.lastTs = Math.max(o.lastTs, r.lastTs); } else by.set(name, { name, count: r.count, lastTs: r.lastTs });
    }
    return [...by.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  // a clean, whole copy of the brew log database (Move Brain, lib/brainmove.js): safe while readings keep coming in
  copyTo(file) { try { fs.rmSync(file, { force: true }); } catch { } this.db.exec(`VACUUM INTO '${String(file).replace(/'/g, "''")}'`); return file; }
  close() { clearInterval(this.timer); for (const t of this.pending.values()) clearTimeout(t); this.db.close(); }
}
