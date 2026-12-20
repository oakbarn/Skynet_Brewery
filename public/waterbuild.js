// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Where a Target water is built (Rule 17.28; OakBarn Brewery, 2026-12-20: "First choice is always the HLT, then Other available vessels if
// need exceeds the HLT capacity. In a Three Vessel that would be the BK. If there are additional HLTs, then user choice. If all required
// water will fit in the HLT, use only the HLT"). Pure functions (public/app.js, test/watertarget.test.js).

// the vessels on the Schema with a role: [{ id, label, role, liters }]
export const brewVessels = graphics => (graphics ?? []).filter(g => g?.kind === 'vessel' && g.vtype)
  .map(g => ({ id: g.id, name: g.name, label: g.label || g.name, role: g.vtype, liters: +g.capacity || 0 }));
// the HLTs: when there are two or more, the brewer picks one (r.waterVessel)
export const hltsOf = graphics => brewVessels(graphics).filter(v => v.role === 'HLT');

export const SPARGE_POT = 'pot where you heat the sparge water';
// The plan: { need (liters, strike + sparge; null when not worked out yet), parts: [{ id, label, liters }], short (liters that fit nowhere),
// pick: true when the brewer must pick the HLT, none: true when the Schema has no HLT }
export function waterBuild(graphics, r = {}) {
  const all = brewVessels(graphics), hlts = all.filter(v => v.role === 'HLT');
  const strike = +r.strikeLiters || 0, sparge = r.spargeType === 'none' ? 0 : +r.spargeLiters || 0;
  const need = strike + sparge > 0 ? Math.round((strike + sparge) * 100) / 100 : null;
  // an All In One (OakBarn Brewery, 2026-12-20: "Mix in the all in one and move to store all but Strike to where the Sparge Water will be
  // heated. All In Ones require Sparge Water to be heated elsewhere"; "And that will be done manually in the all in one"): all the water is
  // built in it, by hand, then all but the strike moves (by hand) to the sparge pot. Too much for it: the strike in it, the sparge in the pot
  const aio = !hlts.length && all.find(v => /^all in one$/i.test(v.role));
  if (aio) {
    if (need === null) return { need, parts: [{ ...aio, liters: null }], short: 0, pick: false, none: false, aio: true };
    const fits = !(aio.liters > 0) || need <= aio.liters, r2 = v => Math.round(v * 100) / 100;
    const parts = [{ id: aio.id, name: aio.name, label: aio.label, liters: r2(fits ? need : Math.min(strike, aio.liters)) }];
    if (!fits && sparge > 0) parts.push({ id: '', name: '', label: SPARGE_POT, liters: r2(sparge) });
    return { need, parts, short: fits ? 0 : Math.max(0, r2(strike - aio.liters)), pick: false, none: false, aio: true, store: fits && sparge > 0 ? r2(sparge) : 0 };
  }
  if (!hlts.length) return { need, parts: [], short: 0, pick: false, none: true };
  const hlt = hlts.length === 1 ? hlts[0] : hlts.find(v => v.id === r.waterVessel) ?? null;
  if (!hlt) return { need, parts: [], short: 0, pick: true, none: false };
  if (need === null) return { need, parts: [{ ...hlt, liters: null }], short: 0, pick: hlts.length > 1, none: false };
  // the HLT first; then the Brew Kettle (then any other vessel that is not an HLT or Mash Tun) for what does not fit
  const parts = [], room = v => v.liters > 0 ? v.liters : Infinity;
  let left = need;
  for (const v of [hlt, ...all.filter(v => v.role === 'Brew Kettle'), ...all.filter(v => !['HLT', 'Brew Kettle', 'Mash Tun'].includes(v.role))]) {
    if (left <= 0) break;
    const put = Math.min(left, room(v)); parts.push({ id: v.id, name: v.name, label: v.label, liters: Math.round(put * 100) / 100 }); left -= put;
  }
  return { need, parts, short: Math.max(0, Math.round(left * 100) / 100), pick: hlts.length > 1, none: false };
}

// Brewing salts (OakBarn Brewery, 2026-12-20: "Yes, Skynet works out the grams"): what 1 gram in 1 liter adds, in ppm (mg/L), from each
// salt's formula weight. [key, name, { ion: ppm }]
export const SALTS = [
  ['gypsum', 'Gypsum (CaSO4·2H2O)', { ca: 232.8, so4: 557.9 }],
  ['cacl2', 'Calcium Chloride (CaCl2·2H2O)', { ca: 272.6, cl: 482.3 }],
  ['epsom', 'Epsom Salt (MgSO4·7H2O)', { mg: 98.6, so4: 389.7 }],
  ['soda', 'Baking Soda (NaHCO3)', { na: 273.7, hco3: 726.3 }],
];
const IONS = ['ca', 'mg', 'na', 'so4', 'cl', 'hco3'];
export const saltName = k => (SALTS.find(s => s[0] === k)?.[1] ?? k).replace(/ \(.*$/, '');
// grams of each salt per liter that bring the water (ppm) closest to the Target (ppm): weighted least squares with no salt below 0 (salts only
// add; a mineral above the Target needs more distilled or RO water instead). { gypsum: g/L, ... }
export function saltsPerLiter(water = {}, target = {}) {
  // each mineral counts by its share of the Target (10 ppm off a 20 ppm Magnesium matters more than 10 ppm off 250 ppm Sulfate)
  const w = IONS.map(k => 1 / Math.max(+target[k] || 0, 10));
  const d = IONS.map((k, i) => ((+target[k] || 0) - (+water[k] || 0)) * w[i]);
  const A = SALTS.map(([, , adds]) => IONS.map((k, i) => (adds[k] || 0) * w[i]));      // A[s][ion], weighted
  const x = SALTS.map(() => 0);
  for (let it = 0; it < 500; it++) {      // coordinate descent: each salt in turn, the best amount for it with the others held
    let moved = 0;
    for (let s = 0; s < SALTS.length; s++) {
      let num = 0, den = 0;
      for (let i = 0; i < IONS.length; i++) {
        const rest = d[i] - SALTS.reduce((a, _, t) => t === s ? a : a + A[t][i] * x[t], 0);
        num += A[s][i] * rest; den += A[s][i] * A[s][i];
      }
      const nx = Math.max(0, num / den); moved = Math.max(moved, Math.abs(nx - x[s])); x[s] = nx;
    }
    if (moved < 1e-7) break;
  }
  return Object.fromEntries(SALTS.map(([k], s) => [k, x[s]]));
}
// the water after the salts (ppm)
export function withSalts(water = {}, perL = {}) {
  const out = {};
  for (const k of IONS) out[k] = Math.round(((+water[k] || 0) + SALTS.reduce((a, [s, , adds]) => a + (perL[s] || 0) * (adds[k] || 0), 0)) * 10) / 10;
  out.so4cl = out.cl ? Math.round(out.so4 / out.cl * 100) / 100 : null;
  return out;
}
// grams of each salt for an amount of water (liters), to 0.1 g
export const saltGrams = (perL, liters) => Object.fromEntries(SALTS.map(([k]) => [k, Math.round((perL[k] || 0) * (+liters || 0) * 10) / 10]));
// Skynet_Fields: each salt's grams for the strike + sparge water (0 with a Tap Water Target or no volumes yet)
export const SALT_FIELDS = [['skn_rcp_Salt_Gypsum', 'gypsum'], ['skn_rcp_Salt_CaCl2', 'cacl2'], ['skn_rcp_Salt_Epsom', 'epsom'], ['skn_rcp_Salt_Baking_Soda', 'soda']]
  .map(([f, k]) => [f, `Waters: grams of ${SALTS.find(s => s[0] === k)[1]} for the strike and sparge water`, k]);
export function saltFieldValues(water, target, liters) {
  const g = water && target && liters ? saltGrams(saltsPerLiter(water, target), liters) : {};
  return Object.fromEntries(SALT_FIELDS.map(([f, , k]) => [f, g[k] ?? 0]));
}

// ---- the Brew Day water steps (Rule 17.28 pt 6; OakBarn Brewery, 2026-12-20: "At Set Waters the Brew Day shows each step (fill the HLT with
// X gal RO, add these grams, stir, BK gets the rest) and waits for Done"; "New RO Source like a Tap Source. If none then Fill by Hand"; "I do
// the same with RO/Distilled water added as part of a User Water Profile")
export const RO = 'RO Water';            // a Transfer Profile From like Tap Water: the manifold's RO or distilled water line
const TAP_SRC = 'Tap Water';
const k = s => String(s ?? '').trim().toLowerCase().replace(/[\s_~]+/g, ' ');
// the Transfer Profile row that moves water from src (Tap Water, RO Water or a vessel's name) into the vessel named to; null = by hand
export const rowFor = (transfers, src, to) => (transfers ?? []).find(r => r && k(r.from || TAP_SRC) === k(src) && k(r.to) === k(to))?.name ?? null;
// Your water as it comes in: a Water Profile with every mineral 0 (and not Tap Water) is RO or distilled water; else its distilledPct is the RO share
const isPureRO = w => !!w && !w.tap && IONS.some(i => i in w) && IONS.every(i => !(+w[i] > 0));
// The plan, or null when the Target is Tap Water (the Brew Day fills from the tap as before) or nothing can be built.
// your = the Water Profile picked as Your water (with distilledPct), target = the Target ppm. { parts: [{ id, name, label, liters, fills:
// [{ src, liters, row }], salts: { gypsum: g, ... } }], move: [{ from: part, liters, row }] (after the strike, to the HLT for the sparge), hlt }
export function waterPlan(graphics, r = {}, { your = null, target = null, transfers = [] } = {}) {
  if (!r?.waterTarget || !target) return null;
  const b = waterBuild(graphics, r);
  if (!b.need || !b.parts.length || b.parts.some(p => !(p.liters > 0) && p.liters !== 0)) return null;
  const roShare = isPureRO(your) ? 1 : Math.min(Math.max(+your?.distilledPct || 0, 0), 100) / 100;
  const base = Object.fromEntries(IONS.map(i => [i, (+your?.[i] || 0) * (1 - roShare)]));
  const perL = saltsPerLiter(base, target), r2 = v => Math.round(v * 100) / 100;
  const parts = b.parts.filter(p => p.liters > 0).map(p => {
    const ro = r2(p.liters * roShare), tap = r2(p.liters - ro);
    const fills = [[RO, ro], [TAP_SRC, tap]].filter(([, l]) => l > 0).map(([src, l]) => ({ src, liters: l, row: rowFor(transfers, src, p.name) }));
    return { ...p, fills, salts: saltGrams(perL, p.liters) };
  });
  const hlt = parts[0];
  if (b.aio) {      // all by hand; the sparge water moves out at Set Waters, right after the salts
    for (const p of parts) for (const f of p.fills) f.row = null;
    return { parts, move: [], store: b.store > 0 ? { from: hlt, liters: b.store, to: SPARGE_POT } : null, hlt, short: b.short, aio: true };
  }
  const move = parts.slice(1).map(p => ({ from: p, liters: p.liters, row: rowFor(transfers, p.name, hlt.name) }));
  return { parts, move, hlt, short: b.short };
}
// the words of each step, in the Units ('US' gal, 'Metric' L)
const vol = (l, units) => units === 'Metric' ? `${Math.round(l * 10) / 10} L` : `${Math.round(l / 3.785411784 * 10) / 10} gal`;
const srcWord = src => src === RO ? 'RO or distilled water' : 'tap water';
export const fillWords = (part, fill, units) => `Set Waters: fill the ${part.label} with ${vol(fill.liters, units)} of ${srcWord(fill.src)} by hand.\nPress Done when it is in.`;
export function saltWords(part, units) {
  const g = Object.entries(part.salts).filter(([, v]) => v > 0).map(([s, v]) => `- ${v} g ${saltName(s)}`);
  return g.length ? `Set Waters: add to the ${part.label} (${vol(part.liters, units)}):\n${g.join('\n')}\nStir until they dissolve. Press Done when it is done.` : null;
}
export const storeWords = (st, units) => `Set Waters: move ${vol(st.liters, units)} of the built water (all but the strike water) from the ${st.from.label} to the ${st.to} by hand. The strike water stays in the ${st.from.label}.\nPress Done when it is moved.`;
export const moveWords = (m, hlt, units) => `Sparge water: move the ${vol(m.liters, units)} of built water in the ${m.from.label} to the ${hlt.label} by hand.\nPress Done when it is in.`;
