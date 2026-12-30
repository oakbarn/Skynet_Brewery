// Probe Calibration (OakBarn Brewery, 2026-12-30: "add the calibration steps in Skynet Panel Hamburger Menu and a Process to do it with
// ICE Bath and Boiling water or a Certified Thermometer"; "That calibration add a corrections to a probe"; "setting your true elevation
// and getting the current pressure from the nearest airport in Skynet gives a much more accurate test for boiling water"; Rule 6.61).
// The ☰ Menu > Probe Calibration tab starts the Process Probe_Calibrate; its calibrate_probe line (lib/engine.js) waits for a steady
// reading in ice water, boiling water or beside a certified thermometer, and saves the result as the probe's Two-point calibration
// (calLowRead/calLowTrue, calHighRead/calHighTrue, lib/sensors.js twoPoint), the Calibration offset folded in (0). The old correction
// is kept in .calPrev, so ↩ Put back brings it back. No imports: shared by the Brain and the Panel.

export const CAL_PROCESS = 'Probe_Calibrate';
export const CAL_KEYS = ['offset', 'calLowRead', 'calLowTrue', 'calHighRead', 'calHighTrue'];
export const CAL_WAYS = ['ice', 'boil', 'both', 'thermometer'];
// how long the reading must hold still, how still, and how long Skynet waits for that (seconds, °F; °C is 5/9 of it)
export const STEADY = { secs: 60, bandF: 0.2, maxSecs: 600 };
// a probe this far from the truth (by its own reading, no correction) is not corrected without asking: probably faulty or wired wrong
export const FAR_F = 4;
// a two-point slope outside this (degrees shown for each degree read) means the same
export const SLOPE_OK = [0.9, 1.1];
// a certified thermometer's point below this (°C) is the low point, at or above it the high point
export const THERMO_SPLIT_C = 50;

// The probes being calibrated now (the Brain): whatever heats or cools by one gets no reading, so it stays Off (public/movableprobe.js
// probeAway, lib/control.js), even if someone turns it On while the probe is in ice or boiling water
export const CALIBRATING = new Set();

export const isC = units => /c/i.test(String(units ?? '')) && !/f/i.test(String(units ?? ''));
export const fToU = (f, units) => isC(units) ? (f - 32) * 5 / 9 : f;
export const cToU = (c, units) => isC(units) ? c : c * 9 / 5 + 32;
export const uName = units => isC(units) ? '°C' : '°F';
export const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const given = v => v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v));
const n = v => Number(v);

// The probe's Two-point calibration and offset as one straight line: shown = a * read + b (read = the reading with no correction)
export function lineOf(p) {
  const lo = given(p?.calLowRead) && given(p?.calLowTrue), hi = given(p?.calHighRead) && given(p?.calHighTrue), off = Number(p?.offset) || 0;
  if (lo && hi && n(p.calHighRead) !== n(p.calLowRead)) {
    const a = (n(p.calHighTrue) - n(p.calLowTrue)) / (n(p.calHighRead) - n(p.calLowRead));
    return { a, b: n(p.calLowTrue) - a * n(p.calLowRead) + off };
  }
  if (lo) return { a: 1, b: n(p.calLowTrue) - n(p.calLowRead) + off };
  if (hi) return { a: 1, b: n(p.calHighTrue) - n(p.calHighRead) + off };
  return { a: 1, b: off };
}
// More calibrations after it (Rule 6.24) that are straight lines too (offset, multiplier, divider, °C/°F/K): one line, or null when one is
// not (a Lookup Table, Floor, Ceiling, Steinhart-Hart): then Skynet can't work back to the plain reading, and asks to take it off first
const LINES = { offset: c => [1, num(c.offset, 0)], multiplier: c => [num(c.multiplier, 1), 0], divider: c => [1 / (num(c.divider, 1) || 1), 0],
  celsiusToFahrenheit: () => [9 / 5, 32], fahrenheitToCelsius: () => [5 / 9, -160 / 9], kelvinToCelsius: () => [1, -273.15], celsiusToKelvin: () => [1, 273.15],
  kelvinToFahrenheit: () => [9 / 5, -459.67], fahrenheitToKelvin: () => [5 / 9, 459.67 * 5 / 9] };
function num(v, d) { return v !== '' && v !== null && v !== undefined && Number.isFinite(+v) ? +v : d; }
export function layersLine(cals) {
  let a = 1, b = 0;
  for (const c of cals ?? []) {
    if (!c || c.enabled === false) continue;
    const f = LINES[c.type]; if (!f) return null;
    const [m, k] = f(c); a *= m; b = b * m + k;
  }
  return { a, b };
}
// the More calibrations that stop a calibration (their words), [] = none
export const blockingLayers = cals => (cals ?? []).filter(c => c && c.enabled !== false && !LINES[c.type]).map(c => c.type);

// the whole correction: shown = a * read + b, or null (a layer that is not a straight line)
export function wholeLine(p) {
  const t = lineOf(p), l = layersLine(p?.calibrations);
  return l ? { a: l.a * t.a, b: l.a * t.b + l.b } : null;
}
// the reading with no correction, from what the probe shows now
export function plainRead(p, shown) { const w = wholeLine(p); return w && w.a ? (shown - w.b) / w.a : NaN; }
// what the probe would show for a plain reading
export function shownFor(p, read) { const w = wholeLine(p); return w ? w.a * read + w.b : NaN; }

// The new correction from the points measured: [{ read, truth }] (read = plain reading, truth = what it should show, both in the
// probe's units). One point keeps the probe's other point if it has one (an ice bath today, boiling water another day = two points).
// Returns { fields, low, high } where fields are the probe's new CAL_KEYS (offset 0: folded in).
export function newCorrection(p, points) {
  const l = layersLine(p?.calibrations) ?? { a: 1, b: 0 }, back = t => (t - l.b) / l.a;     // the truth before More calibrations
  const splitU = cToU(THERMO_SPLIT_C, p?.units);
  let low = given(p?.calLowRead) && given(p?.calLowTrue) ? { read: n(p.calLowRead), truth: n(p.calLowTrue) } : null;
  let high = given(p?.calHighRead) && given(p?.calHighTrue) ? { read: n(p.calHighRead), truth: n(p.calHighTrue) } : null;
  for (const pt of points) {
    const one = { read: round(pt.read, 2), truth: round(back(pt.truth), 2) };
    if (pt.truth < splitU) low = one; else high = one;
  }
  if (low && high && Math.abs(high.read - low.read) < (isC(p?.units) ? 5 : 9)) {      // two points too close together: the new one alone
    const last = points[points.length - 1];
    if (last.truth < splitU) high = null; else low = null;
  }
  const fields = { offset: 0, calLowRead: low?.read ?? '', calLowTrue: low?.truth ?? '', calHighRead: high?.read ?? '', calHighTrue: high?.truth ?? '' };
  return { fields, low, high };
}
// the slope of a two-point correction, or 1
export const slopeOf = f => given(f.calLowRead) && given(f.calHighRead) && n(f.calHighRead) !== n(f.calLowRead) ? (n(f.calHighTrue) - n(f.calLowTrue)) / (n(f.calHighRead) - n(f.calLowRead)) : 1;

// "far off": the plain reading is more than FAR_F from the truth, or the slope is outside SLOPE_OK. Plain words, or ''
export function farOff(p, points, fields) {
  const far = fToU(32 + FAR_F, p?.units) - fToU(32, p?.units), u = uName(p?.units);
  for (const pt of points) {
    const d = pt.truth - shownFor({ calibrations: p?.calibrations, units: p?.units }, pt.read);
    if (Math.abs(d) > far) return `It reads ${round(Math.abs(d), 1)} ${u} ${d > 0 ? 'low' : 'high'} before any correction. More than ${round(far, 1)} ${u} off means the probe is probably faulty, in the wrong place or wired wrong (check its Probe Type and its wiring too).`;
  }
  const s = slopeOf(fields);
  if (s < SLOPE_OK[0] || s > SLOPE_OK[1]) return `Between its two points it is off by ${Math.round(Math.abs(s - 1) * 100)} %. A good probe is within ${Math.round((SLOPE_OK[1] - 1) * 100)} %: it is probably faulty or the wrong Probe Type.`;
  return '';
}

// one line for a probe's correction, e.g. "Two points: ice 32.6 → 32, boil 210.4 → 209.2" or "none"
export function corrText(p) {
  const u = uName(p?.units), parts = [];
  if (given(p?.calLowRead) && given(p?.calLowTrue)) parts.push(`low ${round(n(p.calLowRead), 2)} → ${round(n(p.calLowTrue), 2)} ${u}`);
  if (given(p?.calHighRead) && given(p?.calHighTrue)) parts.push(`high ${round(n(p.calHighRead), 2)} → ${round(n(p.calHighTrue), 2)} ${u}`);
  if (Number(p?.offset)) parts.push(`offset ${Number(p.offset) > 0 ? '+' : ''}${round(Number(p.offset), 2)} ${u}`);
  return parts.length ? parts.join(', ') : 'none';
}
// the probe's correction fields now (to keep in .calPrev)
export const corrOf = p => Object.fromEntries(CAL_KEYS.map(k => [k, p?.[k] ?? '']));

// The way back: the correction kept before the last calibration goes back, and the one now is kept in its place (so it can be put back
// again). Changes p; false when there is nothing to put back.
export function putBack(p) {
  if (!p?.calPrev) return false;
  const now = corrOf(p), was = p.calPrev;
  for (const k of CAL_KEYS) { if (was[k] === '' || was[k] === undefined || was[k] === null) delete p[k]; else p[k] = was[k]; }
  p.calPrev = { ...now, at: p.calAt ?? '' };
  p.calAt = was.at ?? '';
  return true;
}

// What uses the probe now (plain names): heaters or coolers that are On by it, and other running Processes that name it.
// elements: the Schema's; on(name): is that item On; running: [{ name, text }]. A calibration is not started while any does.
export function probeBusy(p, elements, on, running) {
  const me = String(p?.name ?? '').toLowerCase(); if (!me) return [];
  const users = (elements ?? []).filter(e => e !== p && (String(e.input ?? '').toLowerCase() === me || String(e.follow ?? '').toLowerCase() === me) && on(e.name)).map(e => e.label || e.name);
  const word = new RegExp(`(^|[^A-Za-z0-9_])${me.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z0-9_]|$)`, 'i');
  const procs = (running ?? []).filter(r => r.name !== CAL_PROCESS && word.test(String(r.text ?? '').split(/\r?\n/).filter(l => !/^\s*\/\//.test(l)).join('\n'))).map(r => `the Process ${r.name}`);
  return [...users, ...procs];
}

// The boil point for the test, in plain words: { truth (probe units), words }. b = the Brain's Boil temperature status (lib/boiltemp.js)
export function boilWords(b, units) {
  const c = Number(b?.boilC), u = uName(units), s = b?.settings ?? {};
  const t = Number.isFinite(c) ? round(cToU(c, units), 1) : round(cToU(100, units), 1);
  const ft = m => Math.round(m / 0.3048);
  const el = Number.isFinite(Number(s.elevationM)) && s.elevationM !== null ? (isC(units) ? `${Math.round(s.elevationM)} m` : `${ft(s.elevationM).toLocaleString('en-US')} ft`) : '';
  const at = el ? `your Elevation (${el})` : 'sea level (no Elevation set yet)';
  let how;
  if (b?.source === 'airport') how = `from ${b.station?.id || s.airport}'s air pressure now, taken to ${at}`;
  else if (b?.source === 'typed') how = 'from the air pressure typed in Default settings > Boil temperature';
  else how = `from standard air at ${at}: no airport report now, so it can be off by about 1 ${u}`;
  const notes = [];
  if (!el && b?.source !== 'typed') notes.push('Type your brewery\'s Elevation and your airport in ☰ Menu > Default settings > Boil temperature.');
  if (b?.source === 'airport' && (s.elevationAuto || s.elevationM === null || s.elevationM === undefined)) notes.push('Your Elevation is the airport\'s. Type your brewery\'s own Elevation in ☰ Menu > Default settings > Boil temperature for a truer boil point (100 ft is about 0.2 °F).');
  if (b?.source !== 'airport' && b?.source !== 'typed') notes.push('An ice bath or a certified thermometer gives a truer test until the airport report comes back.');
  return { truth: t, words: `Water boils at ${t} ${u} here now, ${how}.`, notes };
}

// The Process Probe_Calibrate (made on the Brain the first time it is started from the ☰ Menu; a brewer may change it)
export const CAL_PROCESS_TEXT = `//${CAL_PROCESS}
// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.
//MIT License Granted for all Scripts and Configurations
//Copyright © OakBarn Brewery 2026
//Calibrates one Temperature Probe (☰ Menu > Probe Calibration starts it with the probe picked there):
//  1. Pick the probe (when none was picked) and the way: Ice bath, Boiling water, Both (best: it fixes the slope too) or a
//     Certified Thermometer.
//  2. Each point: put the probe in, Skynet waits until the reading holds steady, then takes it. Boiling water is checked against
//     the boil point Skynet works out from your airport's air pressure and your Elevation (skn_Boil_Temp), not 212 °F.
//  3. A probe far off is probably faulty or wired wrong: you are told, and nothing is saved unless you say so.
//  4. The old and new correction are shown: Save or Keep old. ☰ Menu > Probe Calibration > ↩ Put back brings the old one back.
//While it runs, whatever heats or cools by that probe stays Off.
calibrate_probe
`;
