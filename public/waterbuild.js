// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Where a Target water is built (Rule 17.28; OakBarn Brewery, 2026-12-20: "First choice is always the HLT, then Other available vessels if
// need exceeds the HLT capacity. In a Three Vessel that would be the BK. If there are additional HLTs, then user choice. If all required
// water will fit in the HLT, use only the HLT"). Pure functions (public/app.js, test/watertarget.test.js).

// the vessels on the Schema with a role: [{ id, label, role, liters }]
export const brewVessels = graphics => (graphics ?? []).filter(g => g?.kind === 'vessel' && g.vtype)
  .map(g => ({ id: g.id, label: g.label || g.name, role: g.vtype, liters: +g.capacity || 0 }));
// the HLTs: when there are two or more, the brewer picks one (r.waterVessel)
export const hltsOf = graphics => brewVessels(graphics).filter(v => v.role === 'HLT');

// The plan: { need (liters, strike + sparge; null when not worked out yet), parts: [{ id, label, liters }], short (liters that fit nowhere),
// pick: true when the brewer must pick the HLT, none: true when the Schema has no HLT }
export function waterBuild(graphics, r = {}) {
  const all = brewVessels(graphics), hlts = all.filter(v => v.role === 'HLT');
  const strike = +r.strikeLiters || 0, sparge = r.spargeType === 'none' ? 0 : +r.spargeLiters || 0;
  const need = strike + sparge > 0 ? Math.round((strike + sparge) * 100) / 100 : null;
  if (!hlts.length) return { need, parts: [], short: 0, pick: false, none: true };
  const hlt = hlts.length === 1 ? hlts[0] : hlts.find(v => v.id === r.waterVessel) ?? null;
  if (!hlt) return { need, parts: [], short: 0, pick: true, none: false };
  if (need === null) return { need, parts: [{ ...hlt, liters: null }], short: 0, pick: hlts.length > 1, none: false };
  // the HLT first; then the Brew Kettle (then any other vessel that is not an HLT or Mash Tun) for what does not fit
  const parts = [], room = v => v.liters > 0 ? v.liters : Infinity;
  let left = need;
  for (const v of [hlt, ...all.filter(v => v.role === 'Brew Kettle'), ...all.filter(v => !['HLT', 'Brew Kettle', 'Mash Tun'].includes(v.role))]) {
    if (left <= 0) break;
    const put = Math.min(left, room(v)); parts.push({ id: v.id, label: v.label, liters: Math.round(put * 100) / 100 }); left -= put;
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
