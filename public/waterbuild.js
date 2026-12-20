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
