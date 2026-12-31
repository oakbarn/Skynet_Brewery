// Renamed Devices and Widgets (Fritz, 2026-10-22): when a name changes, every Process that uses the old name is changed to the new
// one when the layout is saved. Whole names only: HLT_Temp changes, HLT_Temp.visible changes, HLT_Temp_2 and Old_HLT_Temp do not.
// Since 2026-10-27 the Brain finds the renames itself by each item's hidden key (lib/keys.js): old name -> new name, a chain
// A -> B -> C is one rename A -> C, and a swap (A -> B and B -> A in one save) works too: every name is changed in one pass.
const NAME_CHAR = 'A-Za-z0-9_~@°';      // @ is in a Device name's Type part (DO@Pump, 2026-11-11)
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// [{from, to}] or {from: to} -> Map, dropping empty, unchanged and doubled entries
export function renameMap(list) {
  const map = new Map();
  const pairs = Array.isArray(list) ? list.map(r => [r?.from, r?.to]) : Object.entries(list || {});
  for (let [from, to] of pairs) {
    from = String(from ?? '').trim(); to = String(to ?? '').trim();
    if (from && to && from !== to && !map.has(from)) map.set(from, to);
  }
  return map;
}

// The text of one Process with the names changed. A name after a dot is an attribute (Pump.visible), never a Device, except the
// second word of VesselName.DeviceName: a Device built into a Vessel Device (Rule 5.31, HLT_Vessel.BM_8_DO@H_Element_HLT~element_BH)
// vessels: the Vessel Devices' names (old and new).
export function renameInProcess(text, map, vessels = []) {
  if (!map.size) return text;
  const alt = [...map.keys()].sort((a, b) => b.length - a.length).map(escRe).join('|');
  const vs = [...new Set(vessels.filter(Boolean))].map(escRe).join('|');
  const after = vs ? `|(?<=(?:^|[^${NAME_CHAR}.])(?:${vs})\\.)` : '';
  const re = new RegExp(`(?:(?<![${NAME_CHAR}.])${after})(${alt})(?![${NAME_CHAR}])`, 'g');
  return text.replace(re, n => map.get(n));
}

// Every name an element setting points to (follow, input, sound, ...), never the element's own name or display text
const OWN_TEXT = new Set(['name', 'displayName', 'label', 'text', 'description', 'units', 'unit']);
export function renameElementRefs(obj, map, top = true) {
  if (Array.isArray(obj)) return obj.map(v => renameElementRefs(v, map, false));
  if (obj && typeof obj === 'object') {
    for (const k of Object.keys(obj)) if (!(top && OWN_TEXT.has(k))) obj[k] = renameElementRefs(obj[k], map, false);
    return obj;
  }
  return typeof obj === 'string' && map.has(obj) ? map.get(obj) : obj;
}

// Changes every Process in the processes/ folder (shared by every Schema). engine: lib/engine.js. Returns the Processes changed,
// with how many lines changed and whether it was running (a running Process keeps the old text until it is restarted).
export function renameInProcesses(engine, map) {
  const changed = [];
  if (!map.size) return changed;
  const vn = (engine.store?.config?.graphics || []).filter(g => g.vdevice || (engine.store.config.elements || []).some(e => e.integratedIn === g.id && e.vpKind)).map(g => g.name);
  const vessels = [...vn, ...vn.map(n => map.get(n)), ...[...map].filter(([, t]) => vn.includes(t)).map(([f]) => f)];
  for (const name of engine.names()) {
    const text = engine.read(name), out = renameInProcess(text, map, vessels);
    if (out === text) continue;
    const a = text.split(/\r?\n/), b = out.split(/\r?\n/);
    engine.backup(name);
    engine.write(name, out);
    changed.push({ name, lines: a.filter((l, i) => l !== b[i]).length, running: engine.running.has(name) });
  }
  return changed;
}

// What a pipe, IP or vessel says about a Device by name: heater and pipe ends on a Device's own IPs (dev:<name>:<port>)
export function renameGraphicRefs(g, map) {
  if (!g || !map.size) return g;
  if (typeof g.heater === 'string' && map.has(g.heater)) g.heater = map.get(g.heater);
  for (const k of ['from', 'to']) {
    const m = typeof g[k] === 'string' && /^dev:(.*):([^:]*)$/.exec(g[k]);
    if (m && map.has(m[1])) g[k] = `dev:${map.get(m[1])}:${m[2]}`;
  }
  return g;
}

// A layout save renamed or swapped items (old name -> new name): everything that names them follows. The Processes (the processes/ folder,
// shared by every Schema), the Log Sets, the Transfer Profile rows (open / close lists, Rule 6.43), the Manifold Sets (Rule 16.17: a renamed
// or swapped valve stays in its Set), the Brew Process jobs (Rule 6.44) and the Setup Interview's jobs still to build. A Manual Valve
// switched to a Motorized one (Rule 5.29, Rule 6.62) is a swap, so the Brew Day then drives the Motorized valve by its new name.
// Returns the Processes changed (renameInProcesses).
export function followRenames(store, engine, renames) {
  if (!renames?.size) return [];
  const out = renameInProcesses(engine, renames);
  const c = store.config;
  if (c.logSets) c.logSets = c.logSets.map(s => renameElementRefs(s, renames));
  if (Array.isArray(c.transfers)) c.transfers = c.transfers.map(t => renameElementRefs(t, renames));
  if (Array.isArray(c.manifoldSets)) c.manifoldSets = c.manifoldSets.map(t => renameElementRefs(t, renames, false));
  if (c.brewProcess?.fields) renameElementRefs(c.brewProcess.fields, renames, false);
  const pend = c.brewDefaults?.brewPending?.jobs;
  if (pend) for (const x of Object.values(pend)) if (x && renames.has(x.name)) x.name = renames.get(x.name);
  if (c.logSets || c.transfers || c.manifoldSets || c.brewProcess?.fields || pend) store.writeConfig();
  return out;
}
