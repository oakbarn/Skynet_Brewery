// Each Transfer Profile rate is also a gGlobal (OakBarn Brewery, 2026-12-04, decision card: "Also copy each rate to a gGlobal"; "the name
// will be unique but meaningful. gblV_SPG_FromVessel_to_ToVessel"; Rule 16.15). Row Mash tun to Boil kettle ->
// gblV_SPG_Mash~tun_Boil~kettle_Low and ..._Regular (Tap Water: gblV_SPG_Tap_HLT_...), in seconds per gallon with 5 decimals (the exception to Rule 2.59), 0 = no rate yet.
// The Transfer Profile keeps the history and the valves; the gGlobal follows it, and a Process that sets the gGlobal changes the row's
// rate before the next transfer.
import { rateGlobalNames, spgOf, fromSpg, COLS, isTank } from '../public/transfers.js';

const namesOf = store => {
  const gs = store.config.graphics ?? [];
  const labelOf = n => { const g = gs.find(x => isTank(x) && x.name === n); return g ? (g.label || g.name) : n; };
  return rateGlobalNames(store.config.transfers ?? [], labelOf);
};

// the Transfer Profile -> its gGlobals (made the first time, like new gblV in a Process, Rule 1.24)
export function pushRateGlobals(store) {
  for (const [row, names] of namesOf(store)) for (const [col] of COLS) {
    const n = names[col], spg = spgOf(row[col]?.rate);
    if (!n) continue;
    const el = store.get(n);
    if (!el) { store.addGlobal(n, 'value', spg); store.setProp(n, 'value', spg, 'script'); }
    else if (el.type === 'gGlobal' && el.kind === 'value' && Number(store.getProp(n, 'value')) !== spg) store.setProp(n, 'value', spg, 'script');
  }
}

// a gGlobal a Process set -> the row's rate (true when it changed). raw: the row as kept in the Schema
export function pullRateGlobals(store, raw, row) {
  const names = namesOf(store).get(raw);
  let changed = false;
  if (!names) return false;
  for (const [col] of COLS) {
    const n = names[col], el = n && store.get(n);
    if (!el || el.type !== 'gGlobal') continue;
    const v = Number(store.getProp(n, 'value'));
    if (v > 0 && Math.abs(v - spgOf(row[col]?.rate)) > 1e-5) { row[col] = { ...(row[col] ?? { hist: [] }), rate: fromSpg(v) }; changed = true; }
  }
  return changed;
}
