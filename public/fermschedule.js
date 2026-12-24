// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Fermentation Schedule and the Fermentor Status (OakBarn Brewery, 2026-12-21: "A Fermentation Schedule per fermentor that begins
// when Hot Side is transferred to that Fermentor and ends when it is empty and clean"; "And we need a status attribute for a fermenter.
// OG Sample, Oxygenating, Yeast, Fermenting, FG Sample, Lagering, Conditioning, Dirty, Clean, Sanitize, Ready", typos fixed).
// - The Recipe's Ferment tab holds the schedule: one row per stage, each with a Name, the Status it sets, a Temperature (kept in °C,
//   Rule 2.59) and Days (empty = it holds until the brewer ends it). It is filled from the Recipe Interview answers (Primary, Secondary,
//   Cold crash) or from the recipe file (BeerXML PRIMARY_AGE ..., BeerSmith's age profile).
// - Every fermentor (a vessel whose Type is Fermenter) has a Status, read and set in a Process as Fermentor_1.status (Rule 16.20).
//   The brewer can set it by hand at any time (the Status button on the fermentor, 2026-12-23: "WE need the User to set the Status").
//   Only a Ready fermentor is offered when the Hot Side asks which fermentor the wort goes into.
// Used by the Brain (lib/recipe.js, lib/engine.js), the Panel and the Recipe Interview, so all of them mean the same thing.

// [key, the word shown and read back, what sets it]. The list and its order (OakBarn Brewery, 2026-12-23, typing fixed: "A Fermentor can
// have these status: 1: Owned (A Fermenter that is owned but in a standby mode, maybe Brand New but listed in the Equipment List of
// fermenters) 2. Dirty 3. Clean, 4 Sanitized, 5 Ready, 6 Oxygenated, 7 Yeasted, 8. Fermenting, 8a. Secondary 9a Lagering, 9b
// Conditioning, 10. Serving (if a UniTank), then back to 2. All start dirty"; and "Add those steps": Filled (the wort going in, so a
// second brew is never offered it), OG Sample and FG Sample). A stage the beer does not use is skipped.
export const FERM_STATUSES = [
  ['owned', 'Owned', 'the brewer: owned but standing by (never offered for wort)'],
  ['dirty', 'Dirty', 'the fermentor\'s Process: emptied (every fermentor starts here)'],
  ['clean', 'Clean', 'the fermentor\'s Process: cleaned'],
  ['sanitized', 'Sanitized', 'the brewer: sanitized'],
  ['ready', 'Ready', 'the brewer: ready for wort (only these are offered)'],
  ['filled', 'Filled', 'pick_fermentor: the wort is going in'],
  ['ogsample', 'OG Sample', 'Transfer to Fermentor: take the OG'],
  ['oxygenated', 'Oxygenated', 'Transfer to Fermentor: the wort is aerated'],
  ['yeasted', 'Yeasted', 'Transfer to Fermentor: the yeast is pitched'],
  ['fermenting', 'Fermenting', 'a schedule row'],
  ['secondary', 'Secondary', 'a schedule row'],
  ['fgsample', 'FG Sample', 'the schedule: take the FG before Lagering or Conditioning (or at its end)'],
  ['lagering', 'Lagering', 'a schedule row'],
  ['conditioning', 'Conditioning', 'a schedule row'],
  ['serving', 'Serving', 'the fermentor\'s Process: served from it (a Unitank only)'],
];
export const FERM_STATUS_DEFAULT = 'dirty';
const squash = s => String(s ?? '').toLowerCase().replace(/[^a-z]/g, '');
// the Status key from its key or its word ("FG Sample", "fg_sample", "fgsample"), or null
export function fermStatusKey(v) {
  const s = squash(v);
  if (!s) return null;
  for (const [k, w] of FERM_STATUSES) if (k === s || squash(w) === s) return k;
  // the words of the first list (2026-12-21) still read: a Process written then keeps working
  return { sanitize: 'sanitized', sanitizing: 'sanitized', oxygenate: 'oxygenated', oxygenating: 'oxygenated', aerated: 'oxygenated', aerating: 'oxygenated', yeast: 'yeasted', pitch: 'yeasted', pitched: 'yeasted', lager: 'lagering', condition: 'conditioning', serve: 'serving', fill: 'filled', filling: 'filled' }[s] ?? null;
}
export const fermStatusWord = k => FERM_STATUSES.find(x => x[0] === (fermStatusKey(k) ?? FERM_STATUS_DEFAULT))?.[1] ?? 'Dirty';
export const fermStatusWords = () => FERM_STATUSES.map(x => x[1]).join(', ');
// a fermentor: a vessel whose Type is Fermenter (the Setup Interview and the Equipment Profile Interview make them)
export const isFermenterVessel = g => g?.kind === 'vessel' && g.vtype === 'Fermenter' && !!g.name;
export const fermentorStatus = g => fermStatusKey(g?.fermStatus) ?? FERM_STATUS_DEFAULT;

// ---- the schedule rows ----
// the Statuses a row may set: the ones a stage of the schedule is
export const FERM_ROW_STATUSES = ['fermenting', 'secondary', 'lagering', 'conditioning'];
// the rows after the FG (OakBarn Brewery, 2026-12-21 order: FG Sample, then Lagering or Conditioning)
export const AFTER_FG = ['lagering', 'conditioning'];
// a Unitank serves from itself (Serving); the Setup Interview's Type of the fermentor
export const isUnitank = g => g?.fermPic === 'unitank';
// the Status Process Widget's face (its Label): the fermentor and its Status now (Rule 16.20)
export const fermStatusLabel = g => `${g?.label || g?.name}: ${fermStatusWord(fermentorStatus(g))}`;
export const FERM_STATUS_PROC_PREFIX = 'Status_';
export const fermStatusProcName = g => FERM_STATUS_PROC_PREFIX + String(g?.name ?? g ?? '');
export const FERM_ROWS_MAX = 20;
// a row's Status from its name when it has none: a lager or a cold crash is Lagering, a condition or an age is Conditioning
export const rowStatusOf = name => /lager|crash|cold/i.test(name ?? '') ? 'lagering' : /condition|age|aging|ageing|tertiary/i.test(name ?? '') ? 'conditioning' : /second/i.test(name ?? '') ? 'secondary' : 'fermenting';
const nn = v => (v === '' || v === null || v === undefined || !Number.isFinite(+v)) ? null : +v;
const txt = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
export function cleanFermRows(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.filter(x => x && typeof x === 'object' && !Array.isArray(x)).slice(0, FERM_ROWS_MAX).map(x => {
    const name = txt(x.name, 60), st = fermStatusKey(x.status), days = nn(x.days);
    return { name, status: FERM_ROW_STATUSES.includes(st) ? st : rowStatusOf(name), tempC: nn(x.tempC), days: days !== null && days >= 0 ? days : null };
  });
}
const row = (name, tempC, days, status) => ({ name, status: status ?? rowStatusOf(name), tempC: nn(tempC), days: nn(days) !== null && nn(days) >= 0 ? nn(days) : null });
const has = (...v) => v.some(x => nn(x) !== null);
// from the Recipe Interview answers (kept in the Recipe's interview, °C): Primary, Secondary (when Yes), Cold crash
export function fermRowsFromInterview(iv = {}) {
  const out = [];
  if (has(iv.primaryTempC, iv.primaryDays)) out.push(row('Primary', iv.primaryTempC, iv.primaryDays, 'fermenting'));
  if (iv.secondary === true && has(iv.secondaryTempC, iv.secondaryDays)) out.push(row('Secondary', iv.secondaryTempC, iv.secondaryDays, 'secondary'));
  if (has(iv.coldCrashTempC, iv.coldCrashDays)) out.push(row('Cold Crash', iv.coldCrashTempC, iv.coldCrashDays, 'lagering'));
  return out;
}
// from a recipe file's ages (°C, days): { stages, primary: [tempC, days], secondary, tertiary }. BeerXML FERMENTATION_STAGES says how
// many of them are used; a stage with no days and no temperature is left out. AGE (bottle aging) is not in the fermentor, so it is not here.
export function fermRowsFromAges({ stages, primary, secondary, tertiary } = {}) {
  const n = nn(stages), out = [];
  [['Primary', primary], ['Secondary', secondary], ['Tertiary', tertiary]].forEach(([name, a], i) => {
    if (!a || (n !== null && n >= 1 && i >= n)) return;
    const [t, d] = a;
    if (has(t) && nn(d) !== null && nn(d) > 0) out.push(row(name, t, d));
  });
  return out;
}
// the schedule a Recipe brews with: its own rows; with none, the Interview's answers; with none, one Primary row at the Ferment
// (pitch) temperature that holds until the brewer ends it
export function recipeFermRows(r) {
  const own = cleanFermRows(r?.ferment);
  if (own.length) return own;
  const iv = fermRowsFromInterview(r?.interview ?? {});
  if (iv.length) return iv;
  return nn(r?.pitchTempC) !== null ? [row('Primary', r.pitchTempC, null, 'fermenting')] : [];
}
export const fermRowsDays = rows => (rows ?? []).reduce((a, x) => a + (nn(x.days) ?? 0), 0);

// ---- running the schedule (Rule 16.20) ----
// Each fermentor runs its own Process, Ferment_<fermentor name>, made by Skynet for it (lib/fermrun.js). It runs the fermentor's own
// copy of the schedule (its fermBatch) by the clock: a row starts when the one before it ends, so after a shutdown it goes on at the
// row it is in now, the time it was off counted (OakBarn Brewery, 2026-12-21: "the Fermentation starts at the point + any elapsed time").
// The batch: { recipe, yeast, filledAt, rows, startedAt (when the schedule began), ends: { row: when it was ended early } }
export const DAY_MS = 86400000;
export const FERM_PROC_PREFIX = 'Ferment_';
export const fermProcName = g => FERM_PROC_PREFIX + String(g?.name ?? g ?? '');
// where the schedule is at time now: { i (the row, rows.length when all are done), start, end (null = it holds until ended), done }
export function schedulePoint(batch, now) {
  const rows = batch?.rows ?? [];
  let t = +batch?.startedAt || 0;
  for (let i = 0; i < rows.length; i++) {
    const own = nn(batch.ends?.[i]), d = nn(rows[i].days);
    const end = own !== null ? Math.max(own, t) : d === null ? null : t + d * DAY_MS;
    if (end === null || now < end) return { i, start: t, end, done: false };
    t = end;
  }
  return { i: rows.length, start: t, end: null, done: true };
}
// a temperature kept in °C, in the panel's units
export const fermTempWords = (c, metric) => nn(c) === null ? '(no temperature)' : `${Math.round((metric ? +c : +c * 9 / 5 + 32) * 10) / 10} ${metric ? '°C' : '°F'}`;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = n => String(n).padStart(2, '0');
export const fermWhen = ms => { const d = new Date(ms); return `${DAYS[d.getDay()]} ${MONTHS[d.getMonth()]} ${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const daysWords = n => { const r = Math.round(n * 10) / 10; return `${r} day${r === 1 ? '' : 's'}`; };
// The words on the fermentor's schedule display (a Text Widget on its Fermentation Tab), one line each
export function scheduleText(g, now, metric, note = '') {
  const b = g?.fermBatch, who = g?.label || g?.name || 'Fermentor', st = fermStatusWord(fermentorStatus(g));
  if (!b) return `${who}: ${st}. No beer in it.`;
  const out = [`${who}: ${b.recipe || 'a brew'}${b.yeast ? ` (${b.yeast})` : ''}`, `Status: ${st}`];
  if (!b.startedAt) { out.push(`Filled ${fermWhen(b.filledAt)}. The schedule starts when the airlock is on.`); return out.join('\n'); }
  const rows = b.rows ?? [], p = schedulePoint(b, now);
  if (!rows.length) out.push('No schedule rows: the Recipe\'s Ferment tab has none.');
  else if (p.done) out.push(`Schedule done ${fermWhen(p.start)}: take the FG, then bottle or keg.`);
  else {
    const r = rows[p.i], day = Math.floor((now - p.start) / DAY_MS) + 1;
    out.push(`Row ${p.i + 1} of ${rows.length}: ${r.name || 'Stage'} at ${fermTempWords(r.tempC, metric)}`);
    out.push(p.end === null ? `Day ${day}. It holds until you end it (Override).` : `Day ${day} of ${Math.max(1, Math.ceil((p.end - p.start) / DAY_MS))}, ${daysWords((p.end - now) / DAY_MS)} left, ends ${fermWhen(p.end)}`);
    const nx = rows[p.i + 1];
    if (nx) out.push(`Next: ${nx.name || 'Stage'} at ${fermTempWords(nx.tempC, metric)}${nn(nx.days) === null ? ', until you end it' : ` for ${daysWords(+nx.days)}`}`);
  }
  if (note) out.push(note);
  return out.join('\n');
}
