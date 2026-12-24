// The Transfer Profile (OakBarn Brewery, 2026-11-20, Process Sandbox entry 11; 2026-12-03: "The time of the flow is in a Default
// Settings where the different combinations of vessel is there with their SPG Rate (seconds per gallon)"). Rule 16.15.
// One row per transfer path: tap water through the manifold into a Vessel, or Vessel to Vessel with a pump. Each row has the valves
// and pumps to turn on, in order (the daisy chain), the valves to close first, and two rates in seconds per litre: Low (under 12 L)
// and Regular (12 L and over), each with its history of measured rates. Kept in litres and s/L; shown as s/gal with US Units (Rule 2.59).
export const LOW_L = 12;                    // under 12 L is a Low fill (OakBarn Brewery, 2026-11-20: "less than 12 liters and greater than 12 liters")
export const CAL_SEC = 60;                  // no rate yet: the first calibration fill runs 1 minute (OakBarn Brewery, 2026-12-04; was 2 minutes)
export const CAL_SMALL_SEC = 30;            // into a vessel of 5 gal or less, 30 s, so a small pot is not overfilled
export const SMALL_GAL = 5;
// the vessel's size in gallons (its volume is kept in its own Units, 10 gal when not set)
export const vesselGal = g => { const v = +(g?.volume ?? g?.maxVolume); if (!(v > 0)) return null; return g.units === 'Metric' ? v / L_PER_GAL : v; };
// first: the Schema's First fill seconds (Transfer Profile, Rule 16.15) { sec, smallSec }; empty = 60 and 30
// handSec: a Manual valve in the path (tap water or a pump flow) and no Isolation Valve: the seconds the user has to open it by hand before
// the flow time starts (OakBarn Brewery, 2026-12-13: "Flow started (a fix amount of seconds for the user) unless there is a isolation
// valve"); 20 s like the Water delay (Rule 16.11), 0 = no wait
export const HAND_SEC = 20;
export const cleanFirst = f => { const n = (v, d) => (Number(v) > 0 ? Math.round(Number(v)) : d), h = Number(f?.handSec); return { sec: n(f?.sec, CAL_SEC), smallSec: n(f?.smallSec, CAL_SMALL_SEC), handSec: f?.handSec !== '' && f?.handSec !== null && Number.isFinite(h) && h >= 0 ? Math.round(h) : HAND_SEC }; };
export const calSec = (g, first) => { const f = cleanFirst(first), gal = vesselGal(g); return gal !== null && gal <= SMALL_GAL ? f.smallSec : f.sec; };
export const L_PER_GAL = 3.785411784;
export const HIST_MAX = 20;                 // the newest 20 measured rates are kept per column
export const TAP = 'Tap Water';
// RO or distilled water from its own line on the manifold, a From like Tap Water (Rule 17.28 pt 6; OakBarn Brewery, 2026-12-20: "New RO
// Source like a Tap Source. If none then Fill by Hand"): it has no volume, as Tap Water
export const RO = 'RO Water';
export const isSupply = n => [TAP, RO].some(x => String(n ?? '').trim().toLowerCase() === x.toLowerCase());

// a Vessel liquid is filled into or moved from: a Vessel, a Stove Top Vessel or an Ice Water Can, not a chiller, coil or fitting
export const TANK_TYPES = ['vessel', 'stoveTop', 'stoveTopOut', 'iceCan', 'grant'];      // a Wort Grant is a Vessel (OakBarn Brewery, 2026-12-20, Rule 1.12a): a From or To in Transfers
export const isTank = g => g?.kind === 'vessel' && TANK_TYPES.includes(g.vesselType ?? 'vessel') && !!g.name;
export const column = litres => (Number(litres) < LOW_L ? 'low' : 'regular');
const num = v => (v === '' || v === null || v === undefined ? NaN : Number(v));
const pos = v => { const n = num(v); return Number.isFinite(n) && n > 0 ? n : null; };
export const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
export function sd(a) { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); }
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;

// a rate in the Units and back: s/L inside, s/gal shown with US (s/gal = s/L x 3.785)
export const rateShown = (sPerL, units) => (pos(sPerL) === null ? '' : round(units === 'Metric' ? sPerL : sPerL * L_PER_GAL, 5));      // 5 decimals (OakBarn Brewery, 2026-12-04)
export const rateStored = (shown, units) => { const n = pos(shown); return n === null ? null : units === 'Metric' ? n : n / L_PER_GAL; };
export const rateUnit = units => (units === 'Metric' ? 's/L' : 's/gal');
export const volShown = (litres, units) => round(units === 'Metric' ? litres : litres / L_PER_GAL);
export const volStored = (shown, units) => { const n = num(shown); return Number.isFinite(n) ? (units === 'Metric' ? n : n * L_PER_GAL) : null; };
export const volUnit = units => (units === 'Metric' ? 'L' : 'gal');

const nameList = v => (Array.isArray(v) ? v : String(v ?? '').split(',')).map(x => String(x ?? '').trim()).filter(Boolean);
function cleanCol(c) {
  const hist = (Array.isArray(c?.hist) ? c.hist : []).map(pos).filter(x => x !== null).slice(-HIST_MAX);
  const rate = pos(c?.rate);
  return { ...(rate !== null ? { rate } : {}), hist };
}
// a row as saved: nothing is dropped that a user typed (Rule: never drop fields); bad numbers are left empty
export function cleanRow(r, i = 0) {
  const from = String(r?.from ?? '').trim() || TAP, to = String(r?.to ?? '').trim();
  return { ...r, id: String(r?.id || `tr${i + 1}`), name: String(r?.name ?? '').trim() || `${from} to ${to || '?'}`, from, to,
    open: nameList(r?.open), close: nameList(r?.close), low: cleanCol(r?.low), regular: cleanCol(r?.regular) };
}
export const cleanTransfers = list => (Array.isArray(list) ? list.filter(r => r && typeof r === 'object').map(cleanRow) : []);

// transfer "Tap Water to HLT", ... finds its row by its name, any capitals and spaces or ~ or _
const key = s => String(s ?? '').trim().toLowerCase().replace(/[\s_~]+/g, ' ');
export const findRow = (list, name) => (Array.isArray(list) ? list.find(r => key(r?.name) === key(name)) : undefined) ?? null;

// the rate for this many litres: the column's saved rate, or null (no rate yet: a 2 minute calibration)
// Low fills (OakBarn Brewery, 2026-12-04: "We might try a percentage first. So that low = .85 of Regular"; "Start with 1 per schema and set at
// .85"; "Regular * .85"): a Low fill runs at the Regular rate x the Schema's Low factor (0.85: 15% fewer seconds per gallon). A factor
// over 1 gives a small fill more time.
// The Low column keeps only what was measured, for testing; its rate is not used.
export const LOW_FACTOR = 0.85;
export const cleanLowFactor = v => { const n = Number(v); return n > 0 && n <= 2 ? Math.round(n * 1000) / 1000 : LOW_FACTOR; };
export const rateFor = (row, litres, factor = LOW_FACTOR) => { const r = pos(row?.regular?.rate); return r === null ? null : column(litres) === 'low' ? r * cleanLowFactor(factor) : r; };

// After a fill: is the new rate worth asking about? Under 3 rates in the history: always ask. Then only when it is outside
// 2 standard deviations of the history (Fritz OK, 2026-11-20). Returns { ask, mean, sd, n }.
// a measured rate against the saved one (OakBarn Brewery, 2026-12-04: "SPG should have a precision of 5. If > .049 then offer to update but
// leave to user if so"; was 2 standard deviations): off by more than 0.049 in the shown unit (s/gal with US, s/L with Metric), or no
// rate saved yet, asks (Save the new rate / Keep the saved rate); closer is good (the blue "SPG is good" pop-up) and the saved rate stays.
export const RATE_TOL = 0.049;
export const RATE_DEC = 5;
export function judge(hist, rate, saved, units = 'US') {
  const n = (hist ?? []).filter(x => Number.isFinite(x)).length, k = units === 'Metric' ? 1 : L_PER_GAL;
  if (!(Number(saved) > 0)) return { ask: true, first: true, n, diff: null };
  const diff = round(Math.abs(rate - Number(saved)) * k, RATE_DEC);
  return { ask: diff > RATE_TOL, first: false, n, diff };
}
// keep a measured rate in the history. use: true = the saved rate becomes the new one (asked and Save, or the first one); 'keep' = it
// was good: the saved rate stays; false = asked and Keep the saved rate: nothing kept (the fill went wrong).
// The saved rate is the average of the last 5 kept (OakBarn Brewery, 2026-12-24: "Compare to Previous SPG: Keep 5 and do the average";
// Rule 16.15; the 0.049 line stays: "the .049"). Save after an offer: the new one counts and the average of the last 5 is saved; good
// (within 0.049): it counts too.
export const AVG_OF = 5;
export function learn(row, col, rate, use) {
  if (!use || !(rate > 0)) return row;
  const c = row[col] ?? (row[col] = { hist: [] });
  c.hist = [...(c.hist ?? []), rate].slice(-HIST_MAX);
  const last = c.hist.filter(x => x > 0).slice(-AVG_OF);
  c.rate = use === true && last.length === 1 ? rate : round(mean(last), 9);
  return row;
}

// Fill in rows (OakBarn Brewery, 2026-11-20: "The rows could be populated with the possible combinations of Transfer"): Tap Water to
// each Vessel, then each Vessel to each other Vessel. A row that is already there (same From and To) is kept as it is.
export function suggestRows(vessels, have = []) {
  const out = cleanTransfers(have), has = (f, t) => out.some(r => key(r.from) === key(f) && key(r.to) === key(t));
  const vs = vessels.filter(v => v?.name);
  const add = (f, t, fl, tl) => { if (!has(f, t)) out.push(cleanRow({ id: `tr${out.length + 1}_${Date.now().toString(36)}`, name: `${fl} to ${tl}`, from: f, to: t, open: [], close: [] }, out.length)); };
  for (const v of vs) add(TAP, v.name, TAP, v.label || v.name);
  for (const a of vs) for (const b of vs) if (a !== b) add(a.name, b.name, a.label || a.name, b.label || b.name);
  return out;
}
// the gGlobals that hold a row's rates (lib/xferglobals.js; OakBarn Brewery, 2026-12-04: "gV_SPG_FromVessel_to_ToVessel", "example
// gV_Mash~Tun_to_Brew~Kettle"; then his list: "gblv_SPG_Tap_Vessel~1", "gblv_SPG_Vessel~1_Vessel~2"): gV_SPG_<From>_<To>,
// the labels with ~ for a space, Tap for Tap Water, seconds per gallon, 5 decimals.
const word = t => String(t ?? '').trim().replace(/\s+/g, '~').replace(/[^A-Za-z0-9~]/g, '');
// one per path (OakBarn Brewery, 2026-12-04: Low = Regular / the Low factor), so no _Low / _Regular
export const rateGlobalName = (fromLabel, toLabel, nth = 1) => { const f = fromLabel === TAP ? 'Tap' : fromLabel === RO ? 'RO' : word(fromLabel), t = word(toLabel); return f && t ? `gV_SPG_${f}_${t}${nth > 1 ? '_' + nth : ''}` : ''; };
// each row's name; two rows with the same From and To get _2, _3 ...
export function rateGlobalNames(rows, labelOf) {
  const seen = new Map(), out = new Map();
  for (const r of rows ?? []) {
    const f = isSupply(r.from) ? r.from : labelOf(r.from), t = labelOf(r.to), k = `${word(f)}>${word(t)}`.toLowerCase(), nth = (seen.get(k) ?? 0) + 1;
    seen.set(k, nth);
    out.set(r, rateGlobalName(f, t, nth));
  }
  return out;
}
export const spgOf = sPerL => (Number(sPerL) > 0 ? round(Number(sPerL) * L_PER_GAL, RATE_DEC) : 0);
export const fromSpg = spg => (Number(spg) > 0 ? Number(spg) / L_PER_GAL : null);
