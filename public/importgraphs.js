// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The brewer's BruControl Graphs (Charts) in the first setup the Skynet way (PR 965 test run, new item 10; OakBarn Brewery, 2026-12-22:
// "if a user has Graphs, we need to create them in Skynet with a Graph Tab"; "OK, but with a method to choose a graph to fill the
// available area"). After Save and Build all, ONE Graphs Tab gets every Graph whose items were imported, each with its own lines, time
// span, size and name (a name that does not fit its lines is kept: it is the brewer's to fix). A line whose item is not in the Schema is
// left empty. A Graph already brought in (by its BruControl ID) is not made twice, also by ☰ Menu > Import my Workspaces and Scripts later.
// Pure functions: used by server.js (the Importer's file), public/app.js (the Tab) and test/importgraphs.test.js.

const lc = s => String(s ?? '').toLowerCase();
export const GRAPHS_TAB = 'Graphs';
// the Importer's file: each Graph and, for each of its two lines, the Interface and Port of the item it draws
export function importedGraphs(file) {
  const els = file?.schema?.elements ?? [], byName = new Map(els.map(e => [e.name, e]));
  const devs = file?.schema?.devices ?? [];
  return els.filter(e => e.type === 'graph').map(g => ({
    graph: g,
    lines: [1, 2].map(i => {
      const it = byName.get(g[`ch${i}Element`]);
      if (!it?.device || it.channel === undefined || it.channel === null) return null;
      const d = devs.find(x => x.name === it.device);
      return { i, device: it.device, deviceId: d?.id ?? '', channel: it.channel, probeIndex: it.probeIndex ?? null };
    }),
  }));
}
// the Schema's item on that Interface and Port (the Interface by its name, else its ID)
function itemOn(config, l) {
  if (!l) return null;
  const devs = config.devices ?? [], d = devs.find(x => lc(x.name) === lc(l.device)) ?? (l.deviceId ? devs.find(x => x.id === l.deviceId) : null);
  if (!d) return null;
  return (config.elements ?? []).find(e => e.device === d.name && String(e.channel) === String(l.channel) && (e.probeIndex ?? null) === (l.probeIndex ?? null) && e.type !== 'graph') ?? null;
}
export const graphBruId = e => e?.bru?.id ?? '';
// what to make: { add: [{ graph, items: [name|null, name|null] }], left: [Graph labels not made: none of their items were imported], same: [already there] }
export function planImportGraphs(config, list) {
  const have = new Set((config.elements ?? []).filter(e => e.type === 'graph').map(graphBruId).filter(Boolean));
  const out = { add: [], left: [], same: [] };
  for (const { graph, lines } of list ?? []) {
    const who = graph.label || graph.name;
    if (graphBruId(graph) && have.has(graphBruId(graph))) { out.same.push(who); continue; }
    const items = lines.map(l => itemOn(config, l)?.name ?? null);
    if (!items.some(Boolean)) { out.left.push(who); continue; }
    out.add.push({ graph, items });
  }
  return out;
}
// each Graph as a new Graph Widget on the Tab: its own size, side by side, a new row when the Tab's width is full
export function graphWidgets(plan, tab, width = 1900) {
  const gap = 20; let x = gap, y = gap, rowH = 0;
  return plan.add.map(({ graph, items }) => {
    const w = Math.max(200, Math.round(+graph.w || 600)), h = Math.max(150, Math.round(+graph.h || 300));
    if (x > gap && x + w > width - gap) { x = gap; y += rowH + gap; rowH = 0; }
    const e = structuredClone(graph);
    delete e.name; delete e.layer; delete e.visibility;
    Object.assign(e, { workspace: tab, x, y, w, h });
    for (const i of [1, 2]) { if (items[i - 1]) e[`ch${i}Element`] = items[i - 1]; else delete e[`ch${i}Element`]; }
    x += w + gap; rowH = Math.max(rowH, h);
    return e;
  });
}
// a free name for the Tab ("Graphs", else "Graphs 2" ...)
export function freeGraphsTab(config) {
  const used = new Set((config.workspaces ?? []).map(w => lc(w.name)));
  let n = GRAPHS_TAB; for (let i = 2; used.has(lc(n)); i++) n = `${GRAPHS_TAB} ${i}`;
  return n;
}
