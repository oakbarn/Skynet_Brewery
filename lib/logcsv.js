// CSV files from the brew database (Log page > Download CSV), ready for Excel or Google Sheets.
//   wide  one row per moment, one column per value (Time, Minutes, HLT_Temp, MLT_Temp ...): good for graphs
//   list  one row per reading (Time, Name, Value, Trigger): every reading exactly as written
// Times are the brewer's local time (tz = the browser's getTimezoneOffset, in minutes) as 2026-10-21 14:05:03,
// which Excel and Sheets read as a date and time.
import { fileMinuteUTC } from './filedate.js';
import { tShow, showLetter, isTempUnit } from '../public/tempshow.js';
import { qtyOwn, qShow, qUnitShown } from '../public/qtyshow.js';

// Every reading in the brewer's Units, with its unit in the heading (PR 965 test run, new item 11; OakBarn Brewery, 2026-12-22: "Yes,
// convert the reading to the user's metric"; Rule 2.59): a reading is kept in its sensor's own units (a °C probe beside a °F one), so
// the file turns each one to ☰ Menu > Settings > Units: temperatures to °F or °C, pressure, volume, flow and weight to psi, gal,
// gal/min, lb (US) or bar, L, L/min, kg (Metric). Anything else (%, pH, SG, a switch) is as it was, with its own unit word if it has one.
// el: the item; attr: the reading ('temperature' for a hydrometer's temperature); to: 'US' or 'Metric'. Returns { unit, conv }
export function readingUnits(el, attr, to = 'US') {
  const none = { unit: '', conv: v => v };
  if (!el) return none;
  const tempOwn = attr === 'temperature' && el.type === 'hydrometer' ? (el.tempUnits || '°F')
    : el.type === 'temperature' ? (el.units || '°F') : el.type === 'analogIn' && isTempUnit(el.units) ? el.units : null;
  if (tempOwn) return { unit: showLetter(to), conv: v => tShow(v, tempOwn, to) };
  const own = qtyOwn(el, attr || 'value');
  if (own) return { unit: qUnitShown(own, to, el.as), conv: v => qShow(v, own, to, el.as) };
  if (el.type === 'hydrometer') return { unit: el.gravityUnits || 'SG', conv: v => v };
  return { unit: String(el.units ?? '').trim(), conv: v => v };
}
const turned = (u, v) => { if (!u?.conv || v === null || v === undefined || v === '' || !Number.isFinite(+v)) return v; const x = u.conv(+v); return Number.isFinite(+x) ? Math.round(+x * 1000) / 1000 : x; };
const pad = n => String(n).padStart(2, '0');
const heading = n => String(n).replace(/\.temperature$/, ' Temperature');      // Red_Tilt.temperature -> Red_Tilt Temperature
// the reading a CSV name stands for: 'Name|attr' (a Graph), or Name.temperature (a hydrometer's temperature in the Log) -> [name, attr]
export const csvReading = (n, isHydrometer = () => false) => { const t = /^(.+)\.temperature$/.exec(String(n)); return t && isHydrometer(t[1]) ? [t[1], 'temperature'] : String(n).split('|'); };
const q = s => { s = String(s ?? ''); return /[",\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };

export function localTime(ts, tz = 0) {
  const d = new Date(ts - tz * 60_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

// rows: { ts, name, value, num, reason } oldest first
// units: name -> { unit, conv } (readingUnits): each reading turned to the brewer's Units, the unit in the heading (none given: as kept)
export function buildCsv(rows, { names = [], layout = 'wide', tz = 0, units = null } = {}) {
  const BOM = '﻿';        // so Excel opens the file as UTF-8 (°, µ and the like)
  const uOf = n => units?.(n) ?? null;
  if (layout === 'list') {
    return BOM + `Time,Name,Value,${units ? 'Unit,' : ''}Trigger\r\n` + rows.map(r => { const u = uOf(r.name); return [localTime(r.ts, tz), q(r.name), q(r.num !== null && r.num !== undefined && u ? turned(u, r.num) : r.value), ...(units ? [q(u?.unit ?? '')] : []), q(r.reason)].join(','); }).join('\r\n') + (rows.length ? '\r\n' : '');
  }
  // a hydrometer's temperature (Name.temperature, lib/logger.js) is its own column beside its gravity, also when only the hydrometer was picked
  const had = new Set(rows.map(r => r.name));
  const cols = names.length ? [...new Set(names.flatMap(n => had.has(`${n}.temperature`) ? [n, `${n}.temperature`] : [n]))] : [...had].sort();
  const at = new Map(cols.map((n, i) => [n, i]));
  const lines = [];
  let cur = null, sec = null;
  const t0 = rows.length ? rows[0].ts : 0;
  const flush = () => { if (cur) lines.push([localTime(cur.ts, tz), ((cur.ts - t0) / 60_000).toFixed(2), ...cur.vals.map(q)].join(',')); };
  for (const r of rows) {
    if (!at.has(r.name)) continue;
    const s = Math.floor(r.ts / 1000);            // readings written in the same second share one row
    if (s !== sec) { flush(); cur = { ts: r.ts, vals: cols.map(() => '') }; sec = s; }
    cur.vals[at.get(r.name)] = r.num !== null && r.num !== undefined ? turned(uOf(r.name), r.num) : r.value;
  }
  flush();
  return BOM + ['Time', 'Minutes', ...cols.map(n => (u => u?.unit ? `${heading(n)} (${u.unit})` : heading(n))(uOf(n)))].map(q).join(',') + '\r\n' + lines.join('\r\n') + (lines.length ? '\r\n' : '');
}

// Skynet_Log_Mash_Profile_20261021T1405.csv (ISO 8601): the label, then the local time of the first reading (or now)
export function csvFileName(label, rows, tz = 0, now = Date.now()) {
  const clean = String(label || 'All').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'All';
  const d = new Date((rows.length ? rows[0].ts : now) - tz * 60_000);
  return `Skynet_Log_${clean}_${fileMinuteUTC(d)}.csv`;
}

// Saved CSV sets (e.g. "Mash Profile" = HLT_Temp, MLT_Temp, RIMS_Temp), kept in the Schema as logSets
export function cleanLogSets(list) {
  if (!Array.isArray(list)) throw new Error('CSV sets must be a list');
  const seen = new Set();
  return list.map(s => ({ name: String(s?.name ?? '').trim().slice(0, 60), names: [...new Set((Array.isArray(s?.names) ? s.names : []).map(n => String(n).trim()).filter(Boolean))] }))
    .filter(s => {
      if (!s.name || !s.names.length) throw new Error('Every CSV set needs a name and at least one value');
      const k = s.name.toLowerCase(); if (seen.has(k)) throw new Error(`Two CSV sets are called "${s.name}"`);
      seen.add(k); return true;
    });
}
