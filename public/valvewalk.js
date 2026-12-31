// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Place my valves, one at a time (OakBarn Brewery, 2026-12-31, his 5.20 picture: "These almost need to be individual. One valve at a Time
// with where it is in the manifold above and the Manifold section ... like a mini build tab, but for the one valve to be repositioned";
// "since I will be working with a 3 vessel 3 Pump manifold as a start, can it be integrated as best as possible in it?"; "and a build tab
// where I can see the Pipes and hoses, but only manipulate the one valve and Hoses and pipes and fittings").
// On the 🔨 Build Tab (or any Tab in Edit layout) with a Manifold whose valve places carry their place (pmSpot: Skynet's Pre-Made
// Manifold, the 3 Vessel samples): each of the brewer's own valves (a Motorized Valve Device on an Interface Port, on no pipe yet) is shown
// one at a time with the place Skynet guesses for it from its Label; Good here puts it on that place (its spot and pipes), a click on
// another place puts it there, Not in this Manifold leaves it beside the Manifold. Pure: no page, no Schema.

// a place's key: the same for the picture's places (premadeLayout spots) and the built ones (pmSpot)
export const placeKey = s => s ? `${s.side || ''}|${s.vessel ?? ''}|${s.pump ?? ''}|${s.row || ''}` : '';

// the words of a valve's Label, plain: "VG_8_DO@Valve_E_Blue~Pump~Valve_BB" never reaches here (the Label is "Blue Pump Valve")
const words = t => ` ${String(t ?? '').replace(/[_~@.-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/\s+/g, ' ').trim()} `;
const has = (t, re) => re.test(t);
// a vessel by its job, when its Label says no more (HLT, Mash Tun, Boil Kettle)
const ROLE = [/ (hlt|hot liquor|liquor) /, / (mash|mlt|tun|lauter) /, / (kettle|bk|boil) /];
const roleOf = label => { const t = words(label); const i = ROLE.findIndex(re => re.test(t)); return i; };
// the vessel a valve's Label names: one of the Manifold's vessels by its own Label (every word of it), else by its job; -1 when none
export function vesselNamed(label, vessels) {
  const t = words(label);
  const byLabel = vessels.map((v, i) => ({ i, w: words(v).trim() })).filter(v => v.w && v.w.split(' ').every(x => t.includes(` ${x} `))).sort((a, b) => b.w.length - a.w.length)[0];
  if (byLabel) return byLabel.i;
  for (let r = 0; r < ROLE.length; r++) if (ROLE[r].test(t)) { const i = vessels.findIndex(v => roleOf(v) === r); if (i >= 0) return i; }
  return -1;
}
const OUT_RE = / (isolation|out|outlet|drain valve|bottom) /, IN_RE = / (tangental|tangential|return|in|inlet|sparge|whirlpool|recirc) /;
// the place Skynet guesses for one valve: its key, or '' (not in this Manifold). places: [{ key, side, vessel, pump, row }]; vessels: the
// Manifold's vessel Labels by place index; pumps: each pump's Label by its place index; taken: keys already given to other valves
export function guessPlace(label, places, { vessels = [], pumps = [], taken = new Set() } = {}) {
  const t = words(label), free = places.filter(p => !taken.has(p.key)), one = f => free.find(f)?.key || '';
  if (!t.trim()) return '';
  // a pump's own valve: "Blue Pump Valve" on the outlet of the pump whose Label is Blue Pump
  if (has(t, / pump /)) {
    const pi = pumps.map((p, i) => ({ i, w: words(p).trim().replace(/ pump$/, '') })).filter(p => p.w && !/^(pump|pump \d+)$/.test(p.w) && t.includes(` ${p.w} `)).sort((a, b) => b.w.length - a.w.length)[0];
    if (pi) return one(p => p.side === 'pump' && +p.pump === pi.i);
    const n = t.match(/ pump (\d) /); if (n) return one(p => p.side === 'pump' && +p.pump === +n[1] - 1);
    return '';
  }
  if (has(t, / ferment(er|or)? /)) return one(p => p.side === 'fermenter');
  if (has(t, / (back )?drain /) && !has(t, / isolation /)) return one(p => p.side === 'drain');
  if (has(t, / (tap|city water|water supply|manifold fill|supply fill) /)) return one(p => p.side === 'tap');
  if (has(t, / (cross|split|fly sparge (upper|lower)) /)) return one(p => p.side === 'split');
  const v = vesselNamed(label, vessels); if (v < 0) return '';
  if (has(t, IN_RE)) return one(p => p.side === 'in' && +p.vessel === v);
  if (has(t, OUT_RE) || has(t, / (left|right) /)) return one(p => p.side === 'out' && +p.vessel === v);
  return '';
}
// every valve's guess, in the walk's order, no place given twice
export function guessAll(valves, places, ctx = {}) {
  const taken = new Set(), out = {};
  for (const v of valves) { const k = guessPlace(v.label, places, { ...ctx, taken }); out[v.name] = k; if (k) taken.add(k); }
  return out;
}
// the walk's order: the ones Skynet has a place for first (in the Manifold's order: Outlets, Returns, pumps, the rest), then the others
const SIDE_RANK = { out: 0, in: 1, pump: 2, pumpIn: 3, split: 4, tap: 5, fermenter: 6, drain: 7 };
export function walkOrder(valves, guess, places) {
  const at = k => places.findIndex(p => p.key === k), rank = v => { const k = guess[v.name]; if (!k) return 1e6; const p = places[at(k)]; return (SIDE_RANK[p.side] ?? 9) * 100 + (+p.vessel >= 0 ? +p.vessel : 9) * 10 + (+p.pump >= 0 ? +p.pump : 9); };
  return valves.map((v, i) => ({ v, i })).sort((a, b) => rank(a.v) - rank(b.v) || a.i - b.i).map(x => x.v);
}
// what a place is, in words: "the Mash Tun's Outlet line", "Pump 2's outlet (Blue Pump)", "the Tap Water line"
export function placeWords(p, { vessels = [], pumps = [] } = {}) {
  if (!p) return 'not in this Manifold';
  const vl = i => vessels[i] || `Vessel ${+i + 1}`, pl = i => `Pump ${+i + 1}${pumps[i] && !/^pump \d+$/i.test(String(pumps[i]).trim()) ? ` (${pumps[i]})` : ''}`;
  switch (p.side) {
    case 'out': return `the ${vl(p.vessel)} Outlet line`;
    case 'in': return `the ${vl(p.vessel)} Return line`;
    case 'pump': return `the outlet of ${pl(p.pump)}`;
    case 'pumpIn': return `the inlet of ${pl(p.pump)}`;
    case 'split': return `the upper pipe, between two vessels${p.row ? ` (valve ${String(p.row).toUpperCase()})` : ''}`;
    case 'tap': return 'the Tap Water line';
    case 'fermenter': return 'the line to the Fermentors';
    case 'drain': return 'the Drain';
    default: return 'a valve place of the Manifold';
  }
}
// the places with no valve of the brewer's at the end of the walk
export const emptyPlaces = (places, done) => { const used = new Set(Object.values(done || {}).filter(Boolean)); return places.filter(p => !used.has(p.key)); };
