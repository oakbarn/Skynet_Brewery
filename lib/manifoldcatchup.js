// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Manifold Sets for a Schema saved before them (Rule 16.17; the lesson of Rule 16.16: a change to the sample never reaches a Schema
// that was already saved, such as the Three Vessel Brewery a brewer loaded). When the Brain starts and when a Schema or a sample is
// loaded, once per Schema: each Transfer Profile row that picks no Manifold Set and has valves gets a Skynet Manifold Set of its own
// name, made from its lists in the order the transfer set them (Close first: Close; then the valves of Turn on, in order: Open), and
// picks it; the row keeps its pumps (turned on last, after the Set). A Set of that name already there is used as it is.
// The Schema is marked (manifoldSetsMade), so a Set the brewer deleted or a row he set back to None is left as he made it.
import { cleanSets, findSet, CANNED_SETS, cannedSet } from '../public/manifoldsets.js';
import { isManualValve } from './store.js';

export function addManifoldSets(store) {
  const c = store.config, out = { sets: [], rows: [] };
  if (c.manifoldSetsMade || !Array.isArray(c.transfers) || !c.transfers.length) return out;
  const isPump = n => { const e = store.get(n); return e?.type === 'digitalOut' && e.subtype === 'pump'; };
  const sets = cleanSets(c.manifoldSets ?? []);
  for (const r of c.transfers) {
    if (!r || typeof r !== 'object' || String(r.set ?? '').trim()) continue;
    const name = String(r.name ?? '').trim(), open = Array.isArray(r.open) ? r.open : [], close = Array.isArray(r.close) ? r.close : [];
    const valvesOpen = open.filter(n => !isPump(n));
    if (!name || (!valvesOpen.length && !close.length)) continue;
    if (!findSet(sets, name)) {
      sets.push({ id: 'ms' + (sets.length + 1) + Date.now().toString(36), name, skynet: true,
        steps: [...close.map(v => ({ valve: v, open: false, wait: false })), ...valvesOpen.map(v => ({ valve: v, open: true, wait: false }))] });
      out.sets.push(name);
    }
    r.set = name; r.open = open.filter(isPump); r.close = [];
    out.rows.push(name);
  }
  c.manifoldSets = sets;
  c.manifoldSetsMade = true;
  store.writeConfig();
  return out;
}

// The Isolation Valve (Rule 16.17, OakBarn Brewery, 2026-12-13: "the last valve is an isolation Valve ... That will Open after the flow
// is started so there is no backflow or drain"): once per Schema (manifoldIsoMade), each Skynet Set that a Transfer Profile row picks
// and that has no Isolation Valve gets one: its last Open step, when that is a motorized valve (a hand valve is left for the brewer to
// tick). A User Set is never changed.
export function addManifoldIso(store) {
  const c = store.config, out = [];
  if (c.manifoldIsoMade || !Array.isArray(c.manifoldSets)) return out;
  const used = new Set((c.transfers ?? []).map(r => String(r?.set ?? '').trim()).filter(Boolean));
  for (const m of c.manifoldSets) {
    if (!m?.skynet || !used.has(m.name) || !Array.isArray(m.steps) || m.steps.some(s => s?.iso)) continue;
    const last = [...m.steps].reverse().find(s => s?.valve && s.open);
    const e = last && store.get(last.valve);
    if (!(e?.type === 'digitalOut' && e.subtype === 'valve' && !isManualValve(e))) continue;
    last.iso = true; out.push(m.name);
  }
  c.manifoldIsoMade = true;
  store.writeConfig();
  return out;
}

// the canned Skynet Sets (CANNED_SETS, the HERMS Bath 2026-12-31): a Schema saved before them gets each one, empty, once (cannedSetsMade
// lists the ones given), so a Set the brewer deleted is not put back
export function addCannedSets(store) {
  const c = store.config, made = Array.isArray(c.cannedSetsMade) ? [...c.cannedSetsMade] : [], out = [];
  const todo = CANNED_SETS.filter(n => !made.includes(n)); if (!todo.length) return out;
  const sets = cleanSets(c.manifoldSets ?? []);
  for (const n of todo) { if (!findSet(sets, n)) { sets.push(cannedSet(n)); out.push(n); } made.push(n); }
  c.manifoldSets = sets; c.cannedSetsMade = made; store.writeConfig();
  return out;
}
