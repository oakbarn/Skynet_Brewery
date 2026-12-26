// Estimated and Measured Volumes, the Brew Day readings and the losses Skynet learns from them (Rule 16.24; plan: Skynet_Private
// Sandbox/Volumes_Plan, OakBarn Brewery 2026-12-23/24: "We need estimated and Measure separate Volumes"; "This all needs to be back
// house behind the curtain ... user input to the minimum (start Volume, measured Volume and so on)"; "Skynet becomes smarter as it
// brews"). Shared by the Brain (lib/engine.js) and the browser (the Learned Numbers and Brew Report pages). All volumes in litres,
// temperatures in °C (Rule 2.59).

export const L_PER_GAL = 3.785411784;
const r3 = v => Math.round(v * 1000) / 1000;
const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? null : +v);

// ---- hot and cold: every volume is turned to 20 °C before a sum (water is about 4 % bigger at 100 °C) ----
// the density of water (kg/L) at t °C (Kell's formula, 0 to 100 °C; good to well under 0.1 % for the 20 °C sums here)
export function waterDensity(t) {
  const c = Math.min(Math.max(Number(t), 0), 100);
  return (999.83952 + 16.945176 * c - 7.9870401e-3 * c ** 2 - 46.170461e-6 * c ** 3 + 105.56302e-9 * c ** 4 - 280.54253e-12 * c ** 5) / (1 + 16.879850e-3 * c) / 1000;
}
// a volume read at t °C as the same liquid would measure at 20 °C (no temperature: as read)
export const to20 = (litres, t) => (num(litres) === null ? null : num(t) === null ? +litres : r3(+litres * waterDensity(t) / waterDensity(20)));

// ---- the Brew Day readings (OakBarn Brewery, 2026-12-24, his list, typos fixed) ----
// key: [words on the pop-up, the vessel role it is read in (Rule 1.18), the Reporting Tab Value Widget it also fills]
export const READINGS = {
  strike: ['Strike water in the Mash Tun, before the grain', 'Mash Tun', null],
  strikeAdd: ['Water added to the strike after the grain went in (0 if none)', null, null],
  firstRun: ['1st Running in the Boil Kettle', 'Brew Kettle', null],
  secondRun: ['2nd Running in the Boil Kettle', 'Brew Kettle', null],
  flushPre: ['HLT before the flush', 'HLT', null],
  flushPost: ['HLT after the flush', 'HLT', null],
  preBoil: ['Pre Boil Volume in the Boil Kettle', 'Brew Kettle', 'wgt_VAL_Pre~boil~volume_RE'],
  postBoil: ['Post Boil Volume in the Boil Kettle, still hot', 'Brew Kettle', null],
  postChill: ['Post Chill Volume in the Boil Kettle, right before the transfer to the fermentor', 'Brew Kettle', 'wgt_VAL_Post~boil~volume_RE'],
  intoFerm: ['Volume in the fermentor', null, 'wgt_VAL_Into~fermenter_RE'],
  packaged: ['Volume kegged or bottled', null, null],
};
export const readingKey = k => Object.keys(READINGS).find(x => x.toLowerCase() === String(k ?? '').trim().toLowerCase()) ?? null;
// the readings that belong to the Cold Side (asked days later, by the Kegging or Bottling Process)
export const COLD_READINGS = ['packaged'];

// ---- the numbers Skynet learns (OakBarn Brewery, 2026-12-24: "for the first 5 a Popup telling the User the Number and save
// automatically. After 5 are saved, then just if a Delta of significance"; "what is significant, I would say we start with standard
// Deviation or twice standard"; Efficiency is not one of them: "efficiency is by brew as it may vary by ingredients", Rule 17.13) ----
// key: [name, unit kind ('perKg' L/kg, 'perHr' L/hr, 'vol' L, 'pct' %), the Equipment field it is put in (the Tab's own numbers), or null]
export const LEARNED = {
  grainAbsorption: ['Grain absorption', 'perKg', 'grainAbsorption'],
  boilOff: ['Boil Off', 'perHr', null],                 // one per Boil Profile on each kettle (OakBarn Brewery, 2026-12-24: "B is good")
  coolShrink: ['Cooling shrinkage', 'pct', 'coolingShrinkage'],
  systemLoss: ['System Loss (Trub, Chiller Manifold and Hoses)', 'vol', 'trubChillerLoss'],
  fermLoss: ['Fermentor loss', 'vol', null],
};
export const LEARN_KEEP = 5;                 // the last 5 brews
export const SIG_SD = 2;                     // 2 standard deviations (Claude's pick of his "standard Deviation or twice standard")
export const SIG_FLOOR = 0.02;               // a change under 2 % of the number is never significant
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const sd = a => (a.length < 2 ? 0 : Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / (a.length - 1)));
// is value a significant change from the history? (only once 5 are kept)
export function significant(hist, value) {
  const h = (hist ?? []).filter(Number.isFinite);
  if (h.length < LEARN_KEEP) return false;
  const m = mean(h), d = Math.abs(value - m);
  return d > Math.max(SIG_SD * sd(h), SIG_FLOOR * Math.abs(m));
}
// what to do with a newly worked out number: 'tell' (brews 1 to 5: saved, the blue pop-up tells it), 'ask' (a significant change:
// the user decides, Rule 10.14), 'quiet' (saved, no pop-up)
export const learnMode = (entry, value) => ((entry?.hist ?? []).length < LEARN_KEEP ? 'tell' : significant(entry.hist, value) ? 'ask' : 'quiet');
// keep it: the newest 5, and the number in use = their average. A number typed by hand (an Admin) stays in use until the next brew.
export function learnInto(entry, value) {
  const hist = [...(entry?.hist ?? []), r3(value)].slice(-LEARN_KEEP);
  return { ...(entry ?? {}), hist, value: r3(mean(hist)), hand: false, at: new Date().toISOString() };
}

// ---- the sums (each loss = what is left over between two readings, at 20 °C) ----
// r: the brew's readings { key: { l, t, l20, measured } }; ctx: { grainKg, mashDeadL, boilHours, topUpL }
// only a measured reading teaches anything, and a 0 never does (nothing measured is not a loss)
const R = (r, k) => (r?.[k] && r[k].measured && num(r[k].l20 ?? r[k].l) > 0 ? num(r[k].l20 ?? r[k].l) : null);
export function lossesFrom(r, ctx = {}) {
  const out = {};
  const strike = R(r, 'strike'), add = r?.strikeAdd?.measured ? num(r.strikeAdd.l) ?? 0 : 0, first = R(r, 'firstRun');
  if (strike !== null && first !== null && num(ctx.grainKg) > 0) {
    const v = (strike + add - first - (num(ctx.mashDeadL) ?? 0)) / ctx.grainKg;
    if (v > 0 && v < 3) out.grainAbsorption = r3(v);       // outside 0 to 3 L/kg is a wrong reading, not absorption
  }
  const pre = R(r, 'preBoil'), post = R(r, 'postBoil');
  if (pre !== null && post !== null && num(ctx.boilHours) > 0) {
    const v = (pre + (num(ctx.topUpL) ?? 0) - post) / ctx.boilHours;
    if (v > 0) out.boilOff = r3(v);
  }
  // cooling shrinkage, measured: the hot Post Boil reading (as read) against the cold Post Chill one (as read)
  const hot = R(r, 'postBoil') !== null ? num(r.postBoil.l) : null, cold = R(r, 'postChill') !== null ? num(r.postChill.l) : null;
  if (hot > 0 && cold > 0 && cold < hot) out.coolShrink = Math.round((1 - cold / hot) * 1000) / 10;
  const chill = R(r, 'postChill'), into = R(r, 'intoFerm');
  if (chill !== null && into !== null && chill >= into) out.systemLoss = r3(chill - into);
  const pk = R(r, 'packaged');
  if (into !== null && pk !== null && into >= pk) out.fermLoss = r3(into - pk);
  return out;
}

// ---- Skynet's estimate of a reading from the Recipe and the Tab's numbers, for a vessel no transfer has filled yet (the runnings, the
// boil, the fermentor). r: the brew's readings so far (the newest one used first); rc: the Recipe (litres, kg); eq: { absorb L/kg,
// deadL, boilOffLh, shrinkPct, systemL }. Litres, or null.
export function recipeEstimate(key, r = {}, rc = {}, eq = {}) {
  const got = k => num(r?.[k]?.l), grain = num(rc?.grainKg) ?? 0, h = (num(rc?.boilTime) ?? 60) / 60;
  const strike = got('strike') ?? num(rc?.strikeLiters), add = got('strikeAdd') ?? 0;
  const first = strike === null ? null : Math.max(0, strike + add - grain * (eq.absorb ?? 1) - (eq.deadL ?? 0));
  const E = {
    strike: () => num(rc?.strikeLiters),
    firstRun: () => first,
    secondRun: () => { const f = got('firstRun') ?? first, sp = num(rc?.spargeLiters); return f === null || sp === null ? null : f + sp; },
    // the first flush is part of the Pre Boil (OakBarn Brewery, 2026-12-24): the 2nd Running plus what left the HLT in the flush
    preBoil: () => { const sr = got('secondRun'), fl = (got('flushPre') ?? 0) - (got('flushPost') ?? got('flushPre') ?? 0); return sr !== null ? sr + Math.max(0, fl) : num(rc?.volumes?.boilLiters) ?? E.secondRun(); },
    postBoil: () => { const p = got('preBoil') ?? E.preBoil(); return p === null ? null : Math.max(0, p - (eq.boilOffLh ?? 4) * h); },
    postChill: () => { const p = got('postBoil') ?? E.postBoil(); return p === null ? null : p * (1 - (eq.shrinkPct ?? 4) / 100); },
    intoFerm: () => { const p = got('postChill') ?? E.postChill(); return p === null ? num(rc?.volumes?.batchLiters) : Math.max(0, p - (eq.systemL ?? 1.9)); },
    packaged: () => { const p = got('intoFerm'); return p === null ? null : Math.max(0, p - (eq.fermL ?? 1)); },
  };
  const v = E[key] ? E[key]() : null;
  return v === null || !Number.isFinite(v) ? null : r3(v);
}

// ---- units: a learned number in the Units, and back ----
const LB_PER_KG = 2.20462262;
export function learnedShown(kind, v, units) {
  if (num(v) === null) return '';
  const us = units !== 'Metric';
  if (kind === 'perKg') return us ? r3(v / L_PER_GAL / LB_PER_KG) : r3(v);      // L/kg -> gal/lb
  if (kind === 'perHr' || kind === 'vol') return us ? r3(v / L_PER_GAL) : r3(v);
  return Math.round(v * 10) / 10;
}
export function learnedStored(kind, shown, units) {
  const v = num(shown); if (v === null) return null;
  const us = units !== 'Metric';
  if (kind === 'perKg') return us ? r3(v * L_PER_GAL * LB_PER_KG) : r3(v);
  if (kind === 'perHr' || kind === 'vol') return us ? r3(v * L_PER_GAL) : r3(v);
  return v;
}
export const learnedUnit = (kind, units) => ({ perKg: units === 'Metric' ? 'L/kg' : 'gal/lb', perHr: units === 'Metric' ? 'L/hr' : 'gal/hr', vol: units === 'Metric' ? 'L' : 'gal', pct: '%' }[kind]);

// ---- the learned numbers of a Schema, by Tab and, for Boil Off, by Boil Profile ----
// config.learned = [{ tab: { _key }, key, bp, hist, value, hand, at }]: the Tab by its hidden key on the Brain (the browser gets its
// stand-in _ref), so idOf is t => t?._key on the Brain and t => t?._ref in the browser
const BRAIN_ID = t => t?._key;
const bpOf = (key, bp) => (key === 'boilOff' ? String(bp || 'Boil') : '');
export const entryOf = (config, tabId, key, bp = '', idOf = BRAIN_ID) =>
  (config?.learned ?? []).find(e => e && idOf(e.tab) === tabId && e.key === key && (e.bp ?? '') === bpOf(key, bp)) ?? null;
export function setEntry(config, tabId, key, entry, bp = '') {
  if (!Array.isArray(config.learned)) config.learned = [];
  const i = config.learned.findIndex(e => e && BRAIN_ID(e.tab) === tabId && e.key === key && (e.bp ?? '') === bpOf(key, bp));
  const ne = { ...entry, tab: { _key: tabId }, key, bp: bpOf(key, bp) };
  if (i >= 0) config.learned[i] = ne; else config.learned.push(ne);
}
export const entriesOf = (config, tabId, idOf = BRAIN_ID) => (config?.learned ?? []).filter(e => e && idOf(e.tab) === tabId);
// a Boil Profile with no brews yet borrows the kettle's other Boil Profile's number (marked borrowed)
export function boilOffFor(config, tabId, bp, idOf = BRAIN_ID) {
  const all = entriesOf(config, tabId, idOf).filter(e => e.key === 'boilOff' && num(e.value) !== null);
  const own = all.find(e => e.bp === bpOf('boilOff', bp));
  if (own) return { value: own.value, borrowed: false };
  return all.length ? { value: all[0].value, borrowed: all[0].bp } : null;
}

// ---- the Brew Report: a brew's readings and numbers as rows (CSV and print) ----
export function reportRows(b, units = 'US') {
  const vu = units === 'Metric' ? 'L' : 'gal', v = l => (num(l) === null ? '' : units === 'Metric' ? r3(l) : r3(l / L_PER_GAL));
  const rows = [['Recipe', b.recipe ?? ''], ['Date', b.date ?? ''], ['Tab', b.tabName ?? ''], ['Boil Profile', b.boilProfile ?? '']];
  for (const [k, [w]] of Object.entries(READINGS)) {
    const x = b.readings?.[k]; if (!x) continue;
    rows.push([w, `${v(x.l)} ${vu}`, x.measured ? 'measured' : 'estimated', num(x.t) === null ? '' : `${Math.round((units === 'Metric' ? x.t : x.t * 9 / 5 + 32) * 10) / 10} ${units === 'Metric' ? '°C' : '°F'}`]);
  }
  for (const [k, val] of Object.entries(b.learned ?? {})) { const [w, kind] = LEARNED[k] ?? [k, 'vol']; rows.push([`Worked out: ${w}`, `${learnedShown(kind, val, units)} ${learnedUnit(kind, units)}`]); }
  if (b.og) rows.push(['Original Gravity', b.og]);
  if (b.eff !== undefined) rows.push(['Brewhouse efficiency of this brew', `${b.eff} %`]);
  if (b.comments?.hot) rows.push(['Comment, Hot Side', b.comments.hot]);
  if (b.comments?.cold) rows.push(['Comment, Cold Side', b.comments.cold]);
  return rows;
}
export const csvOf = rows => rows.map(r => r.map(c => { const s = String(c ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
