// Manifold Sets (OakBarn Brewery, 2026-12-13: "a Backhouse manifold process where a user can set the valves in a daisy chain by number
// of order to open or close with a "name" for the backhouse Process to set the manifold"). Rule 16.17.
// One Set = a Name and its valves in order, each Open or Close. Each valve's own type says who turns it ("The manual or auto is set by
// the valve type itself. There could be a manual and auto valve mix"): a motorized valve moves by itself, a Manual one is set by hand.
// A Manual valve's row may Wait for Done ("a Done for each manual valve if it needs an individual Acknowledgement before the rest of the
// daisy chain valves operate"); the others are on ONE blue list at the end with one Done, which then lists every Manual valve of the
// Set ("if there are 3 manual valves and two of them stop the process before proceeding, all three would show on the Blue Pop up");
// no blue list when every Manual valve already had its own Done. Kept with the Schema (config.manifoldSets), in order: the row's number
// is its place in the list.
const text = v => String(v ?? '').trim();
// a row as saved: valve, open (true = Open, false = Close), wait (Wait for Done; only used for a Manual valve), iso (the Isolation
// Valve: set last, after the check and after the flow starts; OakBarn Brewery, 2026-12-13: "only one allowed, last one checked")
export const cleanStep = s => ({ ...(s && typeof s === 'object' ? s : {}), valve: text(s?.valve), open: s?.open !== false && s?.open !== 'close', wait: s?.wait === true, iso: s?.iso === true });
// one Isolation Valve per Set: the one at i (the box just ticked); the others are unticked
export const pickIso = (steps, i) => steps.map((s, k) => ({ ...s, iso: k === i ? !s.iso : false }));
// Two branches (OakBarn Brewery, 2026-12-13: "One Skynet for it canned processes and a User One where he could create his own and call it
// from a User Process (or a modified canned one)"): skynet: true = a canned Set a Skynet Process calls by its name (its name is fixed,
// the user fills in its valves, or not); the others are User Sets.
export function cleanSet(m, i = 0) {
  const steps = (Array.isArray(m?.steps) ? m.steps : []).map(cleanStep);
  const last = steps.map(s => s.iso).lastIndexOf(true);
  steps.forEach((s, k) => { s.iso = k === last; });      // only one: a file with more keeps the last one
  return { ...m, id: text(m?.id) || `ms${i + 1}`, name: text(m?.name) || `Manifold Set ${i + 1}`, skynet: m?.skynet === true, steps };
}
// a User copy of a Set (a modified canned one): its own name, never skynet
export function copySet(m, list) {
  const base = `${text(m?.name) || 'Manifold Set'} (mine)`, names = new Set((list ?? []).map(x => key(x?.name)));
  let name = base, n = 2;
  while (names.has(key(name))) name = `${base} ${n++}`;
  return cleanSet({ id: 'ms' + Date.now().toString(36), name, steps: structuredClone(m?.steps ?? []) });
}
export const cleanSets = list => (Array.isArray(list) ? list.filter(m => m && typeof m === 'object').map(cleanSet) : []);
// set_manifold "HLT to Mash tun" finds its Set by its name, any capitals and spaces or ~ or _
const key = s => text(s).toLowerCase().replace(/[\s_~]+/g, ' ');
// Skynet Sets a Skynet Process calls that every Schema has, empty until the brewer fills them in: the HERMS Bath (an External HERMS, 2026-12-31:
// the HLT Pump sends the HLT water through the exchanger's outer tube and back to the HLT during the mash)
export const CANNED_SETS = ['HERMS Bath'];
export const cannedSet = name => ({ id: 'ms' + String(name).replace(/\W+/g, ''), name, skynet: true, steps: [] });
export const findSet = (list, name) => (Array.isArray(list) ? list.find(m => key(m?.name) === key(name)) : undefined) ?? null;
// the order number works like Layer Order (Rule 1.29; OakBarn Brewery, 2026-12-13: "have the order number user accessible ... so it
// could be changed and act like a layer in that it renumber the order of all other valves"): the row moves to that number (1 up to the
// last) and the others close up around it. Returns the new list; a number out of range goes to the first or the last place.
export function moveStep(steps, from, to) {
  const list = [...steps], n = list.length;
  if (from < 0 || from >= n) return list;
  let t = Math.round(Number(to)) - 1;
  if (!Number.isFinite(t)) return list;
  t = Math.max(0, Math.min(n - 1, t));
  const [s] = list.splice(from, 1);
  list.splice(t, 0, s);
  return list;
}
// two Sets may not have the same name: returns the first name used twice, or null
export function twiceNamed(list) {
  const seen = new Set();
  for (const m of list ?? []) { const k = key(m?.name); if (seen.has(k)) return m.name; seen.add(k); }
  return null;
}
// the words of the blue list: "3. Mash tun out: Open"
export const stepWords = (i, label, open) => `${i + 1}. ${label}: ${open ? 'Open' : 'Closed'}`;
