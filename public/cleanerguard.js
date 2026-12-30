// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Cleaner in the Mash Tun (OakBarn Brewery, 2026-12-30: "the mash tun can be cleaned while the wort is boiling ... build in a safety if a
// valve is commanded open while cleaner is in the Mash Tun and not after the Fermentor transfer. Don't Open, but a Red Nanny saying the
// opening of that valve will contaminate the beer. Open any way or Do Not Open as the default. Open Anyway gets another Nanny of the same
// that says second Chance (Exception to nanny rule)"). Rule 16.25.
//
// Skynet can't sense cleaner, so the guard is on by itself from the end of the last runnings (recipe_steps "Boil", "start") until the wort
// is in the Fermentor (recipe_steps "Transfer to Fermentor", "end"). Only a valve whose opening would JOIN a Mash Tun to the wort by open
// pipes warns: the drawing is walked from each Mash Tun along its pipes and hoses, through fittings, pumps and Tab Links, and through the
// valves that are open now. A valve that only lets the cleaner go to a drain, back round the Mash Tun's own loop or into the HLT never warns,
// and nor does one when the two are already joined (that was answered, or set by Skynet's own Brew Day steps).
import { isTank } from './transfers.js';
import { tabPartner } from './tablink.js';

// the vessels the guard keeps the cleaner out of: every tank but the Mash Tuns themselves and the Hot Liquor Tank (only ever water)
export const MASH_TUN_TYPES = ['mash tun', 'mlt'];
const HLT_TYPES = ['hlt', 'hot liquor tank'];
const vt = g => String(g?.vtype ?? '').trim().toLowerCase();
export const isMashTun = g => g?.kind === 'vessel' && isTank(g) && MASH_TUN_TYPES.includes(vt(g));
export const isWortSide = g => g?.kind === 'vessel' && isTank(g) && !MASH_TUN_TYPES.includes(vt(g)) && !HLT_TYPES.includes(vt(g));

const isValveEl = e => e?.type === 'digitalOut' && e.subtype === 'valve';
const isMvG = g => g?.kind === 'ip' && g.fitting === 'manualValve';
const isPumpEl = e => e?.type === 'digitalOut' && e.subtype === 'pump';

// the drawing as joined nodes: 'g:<id>' for a graphic (an IP on a vessel or fitting is its owner), 'e:<name>' for a Device
export function joinMap(cfg) {
  const gs = cfg?.graphics ?? [], els = cfg?.elements ?? [];
  const gById = new Map(gs.map(g => [g.id, g])), eByName = new Map(els.map(e => [e.name, e]));
  const clone = new Map(gs.filter(g => g.kind === 'clone' && g.name).map(g => [g.name, g.of]));
  const ofG = (g, depth = 0) => (g?.kind === 'ip' && g.attachTo && gById.has(g.attachTo) && depth < 8 ? ofG(gById.get(g.attachTo), depth + 1) : g ? 'g:' + g.id : null);
  const nodeOf = id => {
    const s = String(id ?? ''); if (!s) return null;
    let m = /^dev:(.+):[^:]+$/.exec(s);
    if (m) return eByName.has(m[1]) ? 'e:' + m[1] : clone.has(m[1]) && eByName.has(clone.get(m[1])) ? 'e:' + clone.get(m[1]) : null;
    m = /^eq:(.+):[^:]+$/.exec(s);
    if (m) return gById.has(m[1]) ? ofG(gById.get(m[1])) : null;
    return gById.has(s) ? ofG(gById.get(s)) : null;
  };
  const adj = new Map(), join = (a, b) => { if (!a || !b || a === b) return; for (const [x, y] of [[a, b], [b, a]]) { if (!adj.has(x)) adj.set(x, new Set()); adj.get(x).add(y); } };
  for (const p of gs) if (p.kind === 'pipe') join(nodeOf(p.from), nodeOf(p.to));
  for (const g of gs) { const o = tabPartner(gs, g); if (o) join(ofG(g), ofG(o)); }
  const item = k => (k.startsWith('e:') ? eByName.get(k.slice(2)) : gById.get(k.slice(2)));
  return { adj, item };
}

// can liquid pass this node now? a valve only when open (or the one asked about); everything else (pipes' fittings, pumps, chillers) passes
function passes(it, key, asked, stateOf) {
  if (!it) return true;
  const name = it.name;
  if (isValveEl(it) || isMvG(it)) {
    if (name && asked && name === asked) return true;
    if (it.redValve) return true;      // a Pre-Made Manifold's valve place not set up yet: like a pipe, open flow
    return !!stateOf(name);
  }
  return true;
}

// what one Mash Tun's open pipes reach: the wort vessels and the running pumps on the way
function reach(map, start, asked, stateOf) {
  const seen = new Set([start]), front = [start], wort = [], pumps = [];
  while (front.length) {
    const k = front.pop();
    for (const n of map.adj.get(k) ?? []) {
      if (seen.has(n)) continue; seen.add(n);
      const it = map.item(n);
      if (it?.kind === 'vessel' && isTank(it)) { if (isWortSide(it)) wort.push(it); continue; }      // a tank: the cleaner ends there
      if (!passes(it, n, asked, stateOf)) continue;
      if (isPumpEl(it) && stateOf(it.name)) pumps.push(it);
      front.push(n);
    }
  }
  return { wort, pumps };
}

// opening `valve` now: which Mash Tun it would join to which wort vessel (null when it doesn't, or they are joined already)
export function cleanerHit(cfg, valve, stateOf) {
  const gs = cfg?.graphics ?? [], tuns = gs.filter(isMashTun);
  if (!tuns.length || !valve) return null;
  const map = joinMap(cfg);
  for (const t of tuns) {
    const before = reach(map, 'g:' + t.id, '', stateOf);
    if (before.wort.length) continue;
    const after = reach(map, 'g:' + t.id, valve, stateOf);
    if (after.wort.length) return { mashTun: t, wort: after.wort, pumps: after.pumps };
  }
  return null;
}

const nm = x => x?.label || x?.name || '';
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
// the red Nanny's words, true whether or not cleaner went in (the guard is on by itself); second: the second chance
export function cleanerWords(valveLabel, hit, second = false) {
  const tun = nm(hit?.mashTun) || 'the Mash Tun', wort = list([...new Set((hit?.wort ?? []).map(nm).filter(Boolean))]) || 'the wort';
  const pumps = [...new Set((hit?.pumps ?? []).map(nm).filter(Boolean))];
  return (second ? 'SECOND CHANCE. ' : '') + `If there is cleaner in ${tun}, opening ${valveLabel} will contaminate the beer: it joins ${tun} to ${wort}.` +
    (pumps.length ? `\n${list(pumps)} ${pumps.length === 1 ? 'is' : 'are'} running, so it would move at once.` : '') +
    (second ? '\nOpen it only if you are sure.' : '\nDo Not Open keeps it closed.');
}
export const CLEANER_CHOICES = [['Do Not Open', 'shut'], ['Open Anyway', 'open']];
