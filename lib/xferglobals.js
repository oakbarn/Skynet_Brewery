// Each Transfer Profile rate is also a gGlobal (OakBarn Brewery, 2026-12-04, decision card: "Also copy each rate to a gGlobal"; Rule 16.15).
// Row "Tap Water to HLT" -> gblV_SPL_Tap_Water_to_HLT_Low and gblV_SPL_Tap_Water_to_HLT_Regular. The value is seconds per liter (Rule 2.59:
// data is always metric; SPL x 3.785 = SPG); 0 = no rate yet. The Transfer Profile keeps the history and the valves; the gGlobal follows it,
// and a Process that sets the gGlobal changes the row's rate before the next transfer.
import { rateGlobalName, COLS } from '../public/transfers.js';

const r4 = v => Math.round(v * 10000) / 10000;

// the Transfer Profile -> its gGlobals (made the first time, like new gblV in a Process, Rule 1.24)
export function pushRateGlobals(store) {
  for (const row of store.config.transfers ?? []) for (const [col] of COLS) {
    const n = rateGlobalName(row.name, col), rate = Number(row[col]?.rate) > 0 ? r4(Number(row[col].rate)) : 0;
    if (!n) continue;
    const el = store.get(n);
    if (!el) { store.addGlobal(n, 'value', rate); store.setProp(n, 'value', rate, 'script'); }
    else if (el.type === 'gGlobal' && el.kind === 'value' && Number(store.getProp(n, 'value')) !== rate) store.setProp(n, 'value', rate, 'script');
  }
}

// a gGlobal a Process set -> the row's rate (true when it changed)
export function pullRateGlobals(store, row) {
  let changed = false;
  for (const [col] of COLS) {
    const n = rateGlobalName(row.name, col), el = n && store.get(n);
    if (!el || el.type !== 'gGlobal') continue;
    const v = Number(store.getProp(n, 'value'));
    if (v > 0 && Math.abs(v - (Number(row[col]?.rate) || 0)) > 1e-4) { row[col] = { ...(row[col] ?? { hist: [] }), rate: r4(v) }; changed = true; }
  }
  return changed;
}
