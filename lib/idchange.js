// A changed Interface ID or Tab ID, and a renamed Interface (Rule 3.2 changed, OakBarn Brewery, 2026-12-28: "A   Admin can change";
// "the interface should be by hidden key as well").
//   - An Interface and a Tab are found by their hidden key (lib/keys.js), so a new ID or a new Interface Name is the same item.
//   - Only an Admin may change a saved ID. Every Device name that holds the ID changes with it, in one Save: an Interface ID is the
//     first part of the name (MB_25_DO@Pump_Red~Pump_BH), a Tab ID the last part (..._BH). The renamed items keep their hidden keys, so
//     the usual rename follows them everywhere (Processes, Transfer rows, Manifold Sets, brew history, Home Assistant).
//   - A renamed Interface: every Device, probe and saved Build that says which Interface it is on follows the new Name.
// Skynet names (skn_) are never changed (Rule 3.11).
import { KEY } from './keys.js';

const keyOf = x => x?.[KEY] || '';
const up = v => String(v ?? '').trim().toUpperCase();
const clone = v => JSON.parse(JSON.stringify(v ?? null));
const SKYNET = /^skn_/i;

// The saved items whose ID or Name a save changes: [{ what, key, name, newName, id, newId }]
export function changedItems(config, body) {
  const out = [];
  for (const [list, what] of [['devices', 'Interface'], ['workspaces', 'Tab']]) {
    if (!Array.isArray(body?.[list])) continue;
    const saved = new Map((config?.[list] ?? []).filter(keyOf).map(x => [keyOf(x), x]));
    for (const it of body[list]) {
      const old = keyOf(it) && saved.get(keyOf(it));
      if (!old || old.build || it.build) continue;
      const idChanged = !!(old.id && up(it.id) && up(it.id) !== up(old.id)), nameChanged = !!(it.name && it.name !== old.name);
      if (idChanged || nameChanged) out.push({ what, key: keyOf(it), name: old.name, newName: it.name || old.name, id: up(old.id), newId: idChanged ? up(it.id) : up(old.id), idChanged, nameChanged });
    }
  }
  return out;
}

// The name of one item once every ID change of the save is made ('' when it holds none of them). An Interface ID is the first part of
// the name of a Device on that Interface, a Tab ID the last part of the name of an item on that Tab.
function newNameOf(x, ids) {
  let n = String(x?.name ?? '');
  const was = n;
  if (!n || SKYNET.test(n)) return '';
  for (const ch of ids) {
    if (ch.what === 'Interface' && [ch.name, ch.newName].includes(x.device) && n.startsWith(ch.id + '_')) n = ch.newId + n.slice(ch.id.length);
    if (ch.what === 'Tab' && [ch.name, ch.newName].includes(x.workspace) && n.endsWith('_' + ch.id)) n = n.slice(0, n.length - ch.id.length) + ch.newId;
  }
  return n === was ? '' : n;
}

// Every name an ID change gives: { names: [{ from, to, api, apiName, kind }], clash: [names already taken], items }
export function idRenames(config, changes, lists = {}) {
  const els = lists.elements ?? config?.elements ?? [], gfx = lists.graphics ?? config?.graphics ?? [];
  const ids = changes.filter(c => c.idChanged), items = [];
  if (ids.length) for (const [kind, list] of [['element', els], ['graphic', gfx]]) for (const x of list) {
    if (kind === 'graphic' && !ids.some(c => c.what === 'Tab')) break;
    const to = newNameOf(x, ids);
    if (to) items.push({ item: x, from: x.name, to, kind, api: !!(x.api && x.api !== 'off'), apiName: x.apiName || '' });
  }
  // a Cloned Device (a clone on another Tab, named <its Device>_Clone_1) follows its Device's new name, and so do the pipes on it
  const moved = new Map(items.filter(r => r.kind === 'element').map(r => [r.from, r.to]));
  for (const g of gfx) if (g?.kind === 'clone' && moved.has(g.of) && String(g.name ?? '').startsWith(g.of) && !items.some(r => r.item === g))
    items.push({ item: g, from: g.name, to: moved.get(g.of) + g.name.slice(g.of.length), kind: 'graphic', api: false, apiName: '' });
  const leaving = new Set(items.map(r => r.from)), staying = new Set([...els, ...gfx].map(x => x?.name).filter(n => n && !leaving.has(n)));
  const clash = [], seen = new Set();
  for (const r of items) { if (staying.has(r.to) || seen.has(r.to)) clash.push(r.to); seen.add(r.to); }
  return { names: items.map(({ item, ...r }) => r), clash: [...new Set(clash)], items };
}

// Every setting that points to a renamed item (follow, input, heater, a pipe end on a Device's IP dev:<name>:<port>), never its own name
const OWN = new Set(['name', 'label', 'displayName', 'text', 'description', 'units', 'unit']);
export function followNames(obj, map, top = true) {
  if (Array.isArray(obj)) { obj.forEach((v, i) => { obj[i] = followNames(v, map, false); }); return obj; }
  if (obj && typeof obj === 'object') { for (const k of Object.keys(obj)) if (!(top && OWN.has(k))) obj[k] = followNames(obj[k], map, false); return obj; }
  if (typeof obj !== 'string') return obj;
  if (map.has(obj)) return map.get(obj);
  const m = /^dev:(.*):([^:]*)$/.exec(obj);
  return m && map.has(m[1]) ? `dev:${map.get(m[1])}:${m[2]}` : obj;
}

const moved = r => new Map(r.items.filter(x => x.kind === 'element').map(x => [x.from, x.to]));

// Every .device that names a renamed Interface, in any list or object (Devices, probes, a saved Build, the Setup Interview's jobs)
export function followIfaceName(obj, from, to) {
  if (Array.isArray(obj)) { for (const v of obj) followIfaceName(v, from, to); return obj; }
  if (obj && typeof obj === 'object') for (const k of Object.keys(obj)) {
    if (k === 'device' && obj[k] === from) obj[k] = to;
    else if (obj[k] && typeof obj[k] === 'object') followIfaceName(obj[k], from, to);
  }
  return obj;
}

// Puts the changes into a layout save before its renames are found (the renamed items keep their keys, so the save's own rename
// finds them). body: the save; config: the Schema now. Returns { changes, names, error }. Lists the save did not send are sent as
// copies of the saved ones, so the renames reach them.
export function applyIdChanges(config, body, { admin = false } = {}) {
  const changes = changedItems(config, body);
  if (!changes.length) return { changes, names: [] };
  const ids = changes.filter(c => c.idChanged);
  if (ids.length && !admin) {
    const c = ids[0];
    return { changes, names: [], error: `Only an Admin can change the ${c.what} ID ${c.id} of ${c.name}.` };
  }
  const needs = ids.length || changes.some(c => c.what === 'Interface' && c.nameChanged);
  if (needs && !Array.isArray(body.elements)) body.elements = clone(config.elements ?? []);
  if (ids.length && !Array.isArray(body.graphics)) body.graphics = clone(config.graphics ?? []);      // Texts on a Tab, clones, pipe ends
  const r = idRenames(config, changes, { elements: body.elements, graphics: body.graphics ?? config.graphics });
  if (r.clash.length) return { changes, names: [], error: `The new ID can't be used: ${r.clash.slice(0, 3).join(', ')} ${r.clash.length === 1 ? 'is' : 'are'} already taken. Pick another ID.` };
  for (const x of r.items) x.item.name = x.to;
  for (const x of r.items) if (x.item.kind === 'clone' && moved(r).has(x.item.of)) x.item.of = moved(r).get(x.item.of);
  // a renamed Interface: what says it is on it follows (the saved Build, probes and the Setup Interview's jobs are changed on the Brain)
  for (const c of changes.filter(x => x.what === 'Interface' && x.nameChanged)) followIfaceName(body.elements, c.name, c.newName);
  return { changes, names: r.names };
}

// After the save: the parts of the Schema the layout save does not send (probes, the saved Build, the Default Interface and Tab, the
// Setup Interview's jobs) follow. map: old Device name -> new. Returns true when something changed.
export function afterIdChanges(config, changes, map) {
  let changed = false;
  for (const c of changes) {
    if (c.what === 'Interface' && c.nameChanged) {
      for (const k of ['probes', 'buildDraft']) if (config[k]) { const was = JSON.stringify(config[k]); followIfaceName(config[k], c.name, c.newName); changed ||= was !== JSON.stringify(config[k]); }
      if (config.brewDefaults?.brewPending) { followIfaceName(config.brewDefaults.brewPending, c.name, c.newName); changed = true; }
    }
    if (c.idChanged && config.brewDefaults) {
      const k = c.what === 'Interface' ? 'buildIface' : 'buildTab';
      if (up(config.brewDefaults[k]) === c.id) { config.brewDefaults[k] = c.newId; changed = true; }
    }
  }
  // the saved Build's own Devices hold the IDs too (not saved on a Tab yet, so they follow here), and what they point to
  const ids = changes.filter(c => c.idChanged), b = config.buildDraft;
  if (b && (ids.length || map?.size)) {
    const parts = [...(b.elements ?? []), ...(b.graphics ?? [])], own = new Map();
    for (const x of parts) { const to = x && (newNameOf(x, ids) || map?.get(x.name)); if (to) { own.set(x.name, to); x.name = to; changed = true; } }
    const all = new Map([...(map ?? []), ...own]);
    if (all.size) for (const x of parts) followNames(x, all);
  }
  return changed;
}
