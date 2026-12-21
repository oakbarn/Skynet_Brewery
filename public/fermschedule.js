// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Fermentation Schedule and the Fermentor Status (OakBarn Brewery, 2026-12-21: "A Fermentation Schedule per fermentor that begins
// when Hot Side is transferred to that Fermentor and ends when it is empty and clean"; "And we need a status attribute for a fermenter.
// OG Sample, Oxygenating, Yeast, Fermenting, FG Sample, Lagering, Conditioning, Dirty, Clean, Sanitize, Ready", typos fixed).
// - The Recipe's Ferment tab holds the schedule: one row per stage, each with a Name, the Status it sets, a Temperature (kept in °C,
//   Rule 2.59) and Days (empty = it holds until the brewer ends it). It is filled from the Recipe Interview answers (Primary, Secondary,
//   Cold crash) or from the recipe file (BeerXML PRIMARY_AGE ..., BeerSmith's age profile).
// - Every fermentor (a vessel whose Type is Fermenter) has a Status, read and set in a Process as Fermentor_1.status (Rule 16.20).
//   Only a Ready fermentor is offered when the Hot Side asks which fermentor the wort goes into.
// Used by the Brain (lib/recipe.js, lib/engine.js), the Panel and the Recipe Interview, so all of them mean the same thing.

// [key, the word shown and read back, what sets it]
export const FERM_STATUSES = [
  ['ready', 'Ready', 'the brewer: sanitized and ready for wort'],
  ['ogsample', 'OG Sample', 'Transfer to Fermentor: the wort is in, take the OG'],
  ['oxygenating', 'Oxygenating', 'Transfer to Fermentor: aerating the wort'],
  ['yeast', 'Yeast', 'Transfer to Fermentor: pitching the yeast'],
  ['fermenting', 'Fermenting', 'a schedule row'],
  ['fgsample', 'FG Sample', 'the Ferment step: take the FG'],
  ['lagering', 'Lagering', 'a schedule row'],
  ['conditioning', 'Conditioning', 'a schedule row'],
  ['dirty', 'Dirty', 'the Ferment step: bottled or kegged, the fermentor is empty'],
  ['clean', 'Clean', 'the brewer: cleaned'],
  ['sanitize', 'Sanitize', 'the brewer: sanitizing'],
];
export const FERM_STATUS_DEFAULT = 'ready';
const squash = s => String(s ?? '').toLowerCase().replace(/[^a-z]/g, '');
// the Status key from its key or its word ("FG Sample", "fg_sample", "fgsample"), or null
export function fermStatusKey(v) {
  const s = squash(v);
  if (!s) return null;
  for (const [k, w] of FERM_STATUSES) if (k === s || squash(w) === s) return k;
  return { sanitized: 'sanitize', sanitizing: 'sanitize', oxygenate: 'oxygenating', aerating: 'oxygenating', pitch: 'yeast', lager: 'lagering', condition: 'conditioning' }[s] ?? null;
}
export const fermStatusWord = k => FERM_STATUSES.find(x => x[0] === (fermStatusKey(k) ?? FERM_STATUS_DEFAULT))?.[1] ?? 'Ready';
export const fermStatusWords = () => FERM_STATUSES.map(x => x[1]).join(', ');
// a fermentor: a vessel whose Type is Fermenter (the Setup Interview and the Equipment Profile Interview make them)
export const isFermenterVessel = g => g?.kind === 'vessel' && g.vtype === 'Fermenter' && !!g.name;
export const fermentorStatus = g => fermStatusKey(g?.fermStatus) ?? FERM_STATUS_DEFAULT;

// ---- the schedule rows ----
// the Statuses a row may set: the ones a stage of the schedule is
export const FERM_ROW_STATUSES = ['fermenting', 'lagering', 'conditioning'];
export const FERM_ROWS_MAX = 20;
// a row's Status from its name when it has none: a lager or a cold crash is Lagering, a condition or an age is Conditioning
export const rowStatusOf = name => /lager|crash|cold/i.test(name ?? '') ? 'lagering' : /condition|age|aging|ageing/i.test(name ?? '') ? 'conditioning' : 'fermenting';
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
  if (iv.secondary === true && has(iv.secondaryTempC, iv.secondaryDays)) out.push(row('Secondary', iv.secondaryTempC, iv.secondaryDays, 'fermenting'));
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
    if (has(t) && nn(d) !== null && nn(d) > 0) out.push(row(name, t, d, 'fermenting'));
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
