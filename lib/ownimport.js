// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Your own Tabs and Processes from an Importer's file (OakBarn Brewery, 2026-12-18, spelling fixed: "start on the sandbox import things
// ... convert [his] Workspaces to Tabs and his Scripts to Processes. The vessels and all that were in the original import and Schema will
// be the basis for his Skynet .brucfg Schema, and use the name of the .brucfg as the default, but allow the user to change it before
// merging the vessels, Interfaces, manifolds with the other import items.").
//
// A NEW Schema is made (never written over one, Rule 9.17): a copy of the base Schema (the one the Setup Interview built from the import:
// its vessels, Interfaces, manifolds, pipes, Processes), with the BruControl Workspaces added as Tabs and the Scripts added as Processes.
// Every guess here is a fixed code rule (OakBarn Brewery, 2026-12-17: "It all needs to be independent of AI"):
//   - an imported Device is the base Schema's Device when both are on the same Interface (same name, else same Interface ID, else the same
//     network address) and the same Port (and the same 1-Wire Index): the base one is kept (the Interview's answers are newer) and a Clone of
//     it stands where BruControl had it on the imported Tab. Any other imported item comes in as it was.
//   - each Global becomes what the brewer picked (gGlobal, Both, Widget or Leave out, the suggestion from lib/bruscripts.js to start).
//   - each Script is turned into a Process by plain text passes (below). A line that still can't be read, or names something the new
//     Schema does not have, is kept as a comment marked ⚠ (an if keeps its place as "if false", so what it guarded never runs), and listed.
import { compile, tokenize } from './engine.js';
import { modernize } from './modernize.js';
import { flipOffsetSigns } from './brucontrol.js';
import { degreeLiterals } from './proctemp.js';
import { noSpaces } from './store.js';
import { cloneName } from '../public/naming.js';
import { plainName } from '../public/names.js';
import { inspectorPlan, addWidgetSets, INSPECTOR_KINDS, INSPECTOR_PICTURE } from './inspectors.js';

export const MARK = '⚠';
const lc = s => String(s ?? '').toLowerCase();
const GLOBAL_KIND = { value: 'value', string: 'string', timespan: 'time', time: 'time', datetime: 'datetime', boolean: 'bool', bool: 'bool' };

// The new Schema's starting name: the .brucfg file's own name (mybrewery.brucfg -> mybrewery)
export function defaultSchemaName(file) {
  const src = String(file?.source || file?.importCopy || file?.schema?.name || '').split(/[\\/]/).pop();
  const base = src.replace(/\.(brucfg|json)$/i, '').replace(/_\d{4}-\d{2}-\d{2}T\d{4,6}$/, '').trim();
  return base || 'Imported Schema';
}

// What the Importer's file holds for this step: its Workspaces (Tabs), Scripts and Globals
export function ownImportSummary(file) {
  // cleared on purpose (Rule 15.5 point 8, lib/heldclear.js): say so, not that the file is old
  if (file?.bruCleared && !file.bru) throw new Error(`What this import held for later (its Workspaces, Scripts and Globals) was cleared on ${String(file.bruCleared).slice(0, 10)}. Export it again from the Importer to bring them back.`);
  if (!file?.bru || !Array.isArray(file.bru.scripts) || !Array.isArray(file.schema?.workspaces)) throw new Error('That file has no Tabs and Scripts to import (it was not made by the Importer, or it is older: export it again from the Importer).');
  const s = file.schema;
  const tabs = s.workspaces.map(w => ({ name: w.name, id: w.id ?? '', items: (s.elements ?? []).filter(e => e.workspace === w.name).length + (s.graphics ?? []).filter(g => g.workspace === w.name).length }));
  const scripts = file.bru.scripts.map(x => ({ id: x.id, name: x.name, lines: x.lines, autoStart: !!x.autoStart }));
  const globals = file.bru.elements.filter(x => x.as === 'global').map(x => ({ id: x.id, name: x.name, display: x.display ?? '', tab: x.tab ?? '',
    kind: GLOBAL_KIND[lc(x.variableType)] ?? 'value', value: x.value ?? '', shown: x.shown !== false, typable: !!x.typable, scriptUses: x.scriptUses ?? 0,
    suggest: x.suggest ?? 'gGlobal', suggestName: x.suggestName || x.name, ...(x.place ? { place: x.place } : {}) }));
  return { name: defaultSchemaName(file), tabs, scripts, globals };
}

// ---------------------------------------------------------------- matching the imported items to the base Schema
function ifaceMap(base, imp) {
  const map = new Map(), used = new Set();
  for (const d of imp) {
    const b = base.find(x => !used.has(x.name) && lc(x.name) === lc(d.name))
      ?? base.find(x => !used.has(x.name) && d.id && x.id === d.id)
      ?? base.find(x => !used.has(x.name) && d.host && x.host === d.host && (x.port ?? null) === (d.port ?? null));
    if (b) { map.set(d.name, b); used.add(b.name); }
  }
  return map;
}
const portKey = (iface, e) => `${lc(iface)}|${e.channel}|${e.probeIndex ?? ''}`;
const onPort = e => e && e.device && e.channel !== undefined && e.channel !== null;

// a free Tab ID (Rule 3.2: 1-4 letters, never changed once given)
function freeTabId(want, taken) {
  const up = String(want || 'T').toUpperCase().replace(/[^A-Z]/g, '') || 'T';
  if (!taken.has(up)) return up;
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const c of A) if (!taken.has(up[0] + c)) return up[0] + c;
  for (const c of A) for (const d of A) if (!taken.has(up[0] + c + d)) return up[0] + c + d;
  return up + taken.size;
}
const freeName = (want, taken) => { let n = want, i = 2; while (taken.has(lc(n))) n = `${want}_${i++}`; taken.add(lc(n)); return n; };
const freeTabName = (want, taken) => { let n = want, i = 2; while (taken.has(lc(n))) n = `${want} ${i++}`; taken.add(lc(n)); return n; };
const deepRename = (o, map) => {
  if (Array.isArray(o)) return o.map(v => deepRename(v, map));
  if (o && typeof o === 'object') { for (const k of Object.keys(o)) if (k !== 'bru' && k !== 'placeholder') o[k] = deepRename(o[k], map); return o; }
  return typeof o === 'string' && map.has(o) ? map.get(o) : o;
};

// ---------------------------------------------------------------- Scripts -> Processes (text passes, fixed rules)
// ctx: { names: Map(lower BruControl name -> Skynet name), procs: Map(lower Script name -> Process name), typeOf(name), known(name, ref) }
// Flow meter lines (Rule 15.5): FM.enabled = true started the count again -> FM.total = 0; enabled = false is not needed (a Flow meter
// always counts); a number compared with .total was pulses -> the same amount in the meter's units; any other use of .total gets a ⚠ check above it
const FM_NAME = '(?:"([^"\\n]+)"|([A-Za-z_][\\w@~-]*))';
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function flowLines(text, flowOf, marked) {
  const round = v => Math.round(v * 100) / 100;
  return text.split('\n').flatMap(l => {
    if (/^\s*\/\//.test(l)) return [l];
    const ind = /^\s*/.exec(l)[0];
    const m = new RegExp(`^\\s*${FM_NAME}\\.enabled\\s*=\\s*(true|on|false|off)\\s*(\\/\\/.*)?$`, 'i').exec(l);
    const en = m && (m[1] ?? m[2]);
    if (en && flowOf(en)) return /^(true|on)$/i.test(m[3])
      ? [`${ind}// was: ${l.trim()} (it started the count again)`, `${ind}${en}.total = 0`]
      : [`${ind}// not used in Skynet (a Flow meter always counts): ${l.trim()}`];
    const used = new Set([...l.matchAll(new RegExp(`${FM_NAME}\\.total\\b`, 'gi'))].map(x => x[1] ?? x[2]).filter(n => flowOf(n)));
    if (!used.size) return [l];
    const was = [], check = [];
    let out = l;
    for (const n of used) {
      const f = flowOf(n); if (!f.countPulses || !(f.pulsesPerUnit > 0)) continue;
      const ref = `"?${reEsc(n)}"?\\.total`;
      const cmp = new RegExp(`(${ref}\\s*(?:>=|<=|==|!=|>|<)\\s*)(\\d+(?:\\.\\d+)?)(?![\\w.])`, 'gi');
      out = out.replace(cmp, (all, a, v) => { was.push(`${v} pulses`); return a + round(+v / f.pulsesPerUnit); });
      if (new RegExp(`${ref}\\b(?!\\s*(?:>=|<=|==|!=|>|<)\\s*\\d)(?!\\s*=)`, 'i').test(out))
        check.push(`${n}.total is now in ${f.units || 'its units'}, not pulses (${f.pulsesPerUnit} pulses = 1 ${f.units || 'unit'}): check the numbers it is used with`);
    }
    const pre = [];
    if (was.length) pre.push(`${ind}// was: ${l.trim()} (${was.join(', ')})`);
    for (const why of check) { marked.push({ why, was: l.trim() }); pre.push(`${ind}// ${MARK} ${why}`); }
    return [...pre, out];
  }).join('\n');
}

export function translateScript(src, ctx) {
  const marked = [];
  const helpers = [];                                   // new value lines put at the top (call/return and timed waits)
  let lines = String(src ?? '').replace(/\r\n?/g, '\n').split('\n');
  // 0. an Inspector's Widget is set after each line that sets its variable (lib/inspectors.js)
  lines = addWidgetSets(lines, ctx.widgetSets);
  // a BruControl on / off variable (new onoff x) is a Skynet bool variable (new bool x)
  lines = lines.map(l => l.replace(/^(\s*(?:new|declare)\s+)onoff\b/i, '$1bool'));
  const mark = (l, why) => { const t = l.trim(); marked.push({ why, was: t }); return /^(else\s*if|elseif|if)\b/i.test(t) ? `${/^if/i.test(t) ? 'if' : 'elseif'} false // ${MARK} ${why}: ${t}` : `// ${MARK} ${why}: ${t}`; };

  // 1. a [label] with a comment after it: the comment goes on the line above
  lines = lines.flatMap(l => { const m = /^(\s*)(\[[^\]]+\])\s*(\/\/.*)$/.exec(l); return m ? [m[1] + m[3], m[1] + m[2]] : [l]; });

  // 2. start / stop a Script whose name is not in quotes (stop Fermentor 1 Script)
  lines = lines.map(l => {
    const m = /^(\s*)(start|stop)\s+(?!")([^\/]+?)\s*(\/\/.*)?$/i.exec(l);
    if (!m || !ctx.procs.has(lc(m[3]))) return l;
    return `${m[1]}${m[2].toLowerCase()} "${ctx.procs.get(lc(m[3]))}"${m[4] ? ' ' + m[4] : ''}`;
  });

  // 3. call <label> / return: Skynet has goto, so each call keeps where it came from in a variable (vBack_<label>), and return goes back there
  const labelAt = []; lines.forEach((l, i) => { const m = /^\s*\[([^\]]+)\]\s*$/.exec(l); if (m) labelAt.push([i, m[1].trim()]); });
  const callRe = /^(\s*)call\s+"?([^"\/]+?)"?\s*(\/\/.*)?$/i;
  const targets = new Set(lines.map(l => callRe.exec(l)?.[2]?.trim()).filter(Boolean));
  const labels = new Set(labelAt.map(([, n]) => n));
  const sites = new Map();                              // label -> number of call sites
  const vb = n => `vBack_${n.replace(/\W+/g, '_')}`;
  const owner = i => { let o = null; for (const [at, n] of labelAt) if (at <= i && targets.has(n)) o = n; return o; };
  const isReturn = l => /^\s*return\s*(\/\/.*)?$/i.test(l);
  lines = lines.flatMap((l, i) => {
    if (isReturn(l)) return [{ ret: owner(i) }];      // a return is written once every call is counted
    const c = callRe.exec(l);
    if (!c) return [l];
    const lab = c[2].trim();
    if (!labels.has(lab)) return [mark(l, `call: no label [${lab}] in this Script`)];
    const k = (sites.get(lab) ?? 0) + 1; sites.set(lab, k);
    return [`${c[1]}${vb(lab)} = ${k}${c[3] ? ' ' + c[3] : ''}`, `${c[1]}goto ${lab}`, `${c[1]}[back_${lab.replace(/\W+/g, '_')}_${k}]`];
  });
  lines = lines.flatMap(l => {
    if (typeof l === 'string') return [l];
    const n = l.ret ? sites.get(l.ret) ?? 0 : 0;
    if (!n) return [mark('return', 'return: no call comes to this part of the Script')];
    const out = [];
    for (let k = 1; k <= n; k++) out.push(`if ${vb(l.ret)} == ${k}`, `goto back_${l.ret.replace(/\W+/g, '_')}_${k}`, 'endif');
    return out;
  });
  for (const lab of sites.keys()) helpers.push(`new value ${vb(lab)}`);

  // 4. wait <condition> <ms>: waits until it is true, or the time is up
  let wk = 0;
  lines = lines.flatMap(l => {
    const m = /^(\s*)wait\s+(.+?)\s+(\d+)\s*(\/\/.*)?$/i.exec(l);
    if (!m || /^\d+$/.test(m[2].trim())) return [l];
    const k = ++wk, v = `vWait_${k}`; helpers.push(`new value ${v}`);
    return [`${m[1]}// was: ${l.trim()}`, `${m[1]}${v} = 0`, `${m[1]}[wait_${k}]`, `${m[1]}if ${m[2]}`, `${m[1]}goto waited_${k}`, `${m[1]}endif`,
      `${m[1]}if ${v} < ${m[3]}`, `${m[1]}sleep 250`, `${m[1]}${v} = ${v} + 250`, `${m[1]}goto wait_${k}`, `${m[1]}endif`, `${m[1]}[waited_${k}]`];
  });

  // 5. "quoted" names -> the Skynet names (an Element, a Global's gGlobal, a Script's Process)
  lines = lines.map(l => {
    if (/^\s*\/\//.test(l)) return l;
    return l.replace(/"([^"\n]+)"/g, (m, n) => { const k = lc(n); return ctx.names.has(k) ? `"${ctx.names.get(k)}"` : ctx.procs.has(k) ? `"${ctx.procs.get(k)}"` : m; });
  });
  // a Script's own variable in quotes with value after it ("z" value) is the variable itself (z)
  const locals = new Set(lines.map(l => /^\s*new\s+\w+\s+([A-Za-z_]\w*)/i.exec(l)?.[1]).filter(Boolean).map(lc));
  if (locals.size) lines = lines.map(l => /^\s*\/\//.test(l) ? l : l.replace(/"([A-Za-z_]\w*)"\s+value\b/gi, (m, n) => locals.has(lc(n)) ? n : m));
  let text = [...helpers, ...lines].join('\n');

  // 6. the Skynet style (lib/modernize.js), Offset signs (Rule 6.19), degree signs on °F probes (Rule 2.59), lines Skynet has no use for
  text = modernize(text, n => ctx.typeOf(n)).text;
  text = flipOffsetSigns(text, { n: 0, left: [] }, '');
  text = degreeLiterals(text, n => ctx.typeOf(n), tokenize).text;
  text = text.split('\n').map(l => /^\s*(?!\/\/)\S.*\bsound\s*=\s*"?(custom|default|none)"?\s*;?\s*$/i.test(l) || /^\s*clear\s*;?\s*$/i.test(l) ? `// not used in Skynet: ${l.trim()}` : l).join('\n');

  // 6b. Flow meters: Skynet's Flow meter always counts, and its total is in its units (qt, gal, L), where the .brucfg counted pulses
  if (ctx.flowOf) text = flowLines(text, ctx.flowOf, marked);

  // 7. what still can't be read, or names an item this Schema does not have: marked ⚠, again until the Process reads clean
  for (let pass = 0; pass < 60; pass++) {
    let c; try { c = compile(text); } catch (e) { break; }
    const bad = new Map();
    for (const e of c.errors) if (!bad.has(e.line)) bad.set(e.line, e.msg);
    if (!bad.size) for (const r of c.refs ?? []) if (!bad.has(r.line) && !ctx.known(r.name, r)) bad.set(r.line, `"${r.name}" is not in this Schema`);
    if (!bad.size) break;
    const ls = text.split('\n');
    for (const [line, msg] of bad) if (ls[line - 1] !== undefined && !ls[line - 1].includes(`// ${MARK}`)) ls[line - 1] = mark(ls[line - 1], msg);
      else if (ls[line - 1] !== undefined) ls[line - 1] = `// ${ls[line - 1].trim()}`;
    text = ls.join('\n');
  }
  return { text, marked };
}

// ---------------------------------------------------------------- the merge
// base: the base Schema ({ devices, workspaces, elements, graphics, autostart ... }); file: the Importer's file.
// opts: { tabs: [Tab names to bring], scripts: [Script ids to bring], globals: { id: choice }, globalNames: { id: name },
//         takenProcesses: [names already used], source }
export function mergeOwnImport(base, file, opts = {}) {
  const sum = ownImportSummary(file);
  const imp = file.schema;
  const out = structuredClone(base);
  out.devices ??= []; out.workspaces ??= []; out.elements ??= []; out.graphics ??= []; out.autostart ??= [];
  const report = { tabs: [], devicesShared: [], itemsAdded: 0, interfacesAdded: [], globals: [], processes: [], autoStartLeft: [], notes: [] };
  const keepTabs = new Set(opts.tabs ?? sum.tabs.map(t => t.name));
  const keepScripts = new Set(opts.scripts ?? sum.scripts.map(s => s.id));

  // Interfaces: the base Schema's when they are the same board, else the imported one is added
  const imap = ifaceMap(out.devices, imp.devices ?? []);
  const ifaceIds = new Set(out.devices.map(d => d.id).filter(Boolean));
  const ifaceNames = new Set(out.devices.map(d => lc(d.name)));
  const nameMap = new Map();                            // imported Skynet name -> name in the new Schema
  const prefix = new Map();                             // imported Interface ID -> the ID in the new Schema
  for (const d of imp.devices ?? []) {
    const b = imap.get(d.name);
    if (b) { if (d.id && b.id && d.id !== b.id) prefix.set(d.id, b.id); continue; }
    // only an Interface something kept stands on comes in
    if (!(imp.elements ?? []).some(e => e.device === d.name && keepTabs.has(e.workspace))) continue;
    const n = structuredClone(d); delete n.bru;
    if (n.id && ifaceIds.has(n.id)) { const id = freeTabId(n.id, ifaceIds); prefix.set(n.id, id); n.id = id; }
    if (n.id) ifaceIds.add(n.id);
    if (ifaceNames.has(lc(n.name))) n.name = freeTabName(n.name, ifaceNames); else ifaceNames.add(lc(n.name));
    imap.set(d.name, n); out.devices.push(n); report.interfacesAdded.push(n.name);
  }
  const ifaceOf = name => imap.get(name)?.name ?? name;

  // the base Schema's items on Ports
  const byPort = new Map();
  for (const e of out.elements) if (onPort(e)) byPort.set(portKey(e.device, e), e);

  // Tabs: each imported Workspace is a new Tab (a name or Tab ID already used gets the next free one)
  const tabNames = new Set(out.workspaces.map(w => lc(w.name)));
  const tabIds = new Set(out.workspaces.map(w => w.id).filter(Boolean));
  const tabMap = new Map(), idMap = new Map();
  for (const w of imp.workspaces) {
    if (!keepTabs.has(w.name)) continue;
    const t = structuredClone(w);
    t.name = freeTabName(w.name, tabNames);
    if (w.id) { t.id = freeTabId(w.id, tabIds); tabIds.add(t.id); if (t.id !== w.id) idMap.set(w.id, t.id); }
    tabMap.set(w.name, t.name); out.workspaces.push(t);
    report.tabs.push({ from: w.name, to: t.name, id: t.id });
  }
  // a name made with the old Interface ID (front) or Tab ID (end) follows the new one
  const renameFor = n => {
    let x = n;
    for (const [a, b] of prefix) if (x.startsWith(a) && /[_0-9]/.test(x[a.length] ?? '')) { x = b + x.slice(a.length); break; }
    for (const [a, b] of idMap) if (x.endsWith('_' + a)) { x = x.slice(0, -a.length) + b; break; }
    return x;
  };
  const taken = new Set([...out.elements.map(e => lc(e.name)), ...out.graphics.map(g => lc(g.name)).filter(Boolean)]);
  const adds = [];
  const graphsHere = new Set(out.elements.filter(e => e.type === 'graph' && e.bru?.id).map(e => e.bru.id));
  const movedFrom = new Set(), graphRenames = new Map();      // the Tabs Graphs moved off, and each moved Graph's old name -> new name
  for (const e of imp.elements ?? []) {
    if (!keepTabs.has(e.workspace)) continue;
    // a Graph the first setup already put on the Graphs Tab (PR 965 test run, new item 10): not a second copy. With the BruControl look
    // (OakBarn Brewery, 2026-12-23: "If the user elects the BruControl look, to Tabs named as in BruControl") it moves, in this NEW
    // Schema only, from the Graphs Tab to its own Workspace's Tab, where BruControl had it, and its name ends in that Tab's ID (Rule 3.14).
    // The Schema it was copied from keeps its Graphs Tab
    if (e.type === 'graph' && e.bru?.id && graphsHere.has(e.bru.id)) {
      const had = out.elements.find(x => x.type === 'graph' && x.bru?.id === e.bru.id), tab = tabMap.get(e.workspace);
      const tid = out.workspaces.find(w => w.name === tab)?.id, was = had.name;
      movedFrom.add(had.workspace); had.workspace = tab;
      for (const k of ['x', 'y', 'w', 'h']) if (Number.isFinite(+e[k])) had[k] = +e[k];
      if (tid && /_[A-Za-z0-9]+$/.test(was)) { taken.delete(lc(was)); had.name = freeName(was.replace(/_[A-Za-z0-9]+$/, '_' + tid), taken); }
      if (had.name !== was) graphRenames.set(was, had.name);
      nameMap.set(e.name, had.name);
      report.notes.push(`${e.label || e.name}: moved from your Graphs Tab to ${tab}, where BruControl had it${had.name !== was ? ` (now ${had.name})` : ''}.`);
      continue;
    }
    const tab = tabMap.get(e.workspace);
    const same = onPort(e) ? byPort.get(portKey(ifaceOf(e.device), e)) : null;
    if (same) {
      nameMap.set(e.name, same.name);
      const cl = { kind: 'clone', of: same.name, workspace: tab, x: e.x, y: e.y, w: e.w, h: e.h, ...(e.layer ? { layer: e.layer } : {}) };
      cl.name = cloneName(same.name, n => taken.has(lc(n))); taken.add(lc(cl.name));
      out.graphics.push(cl);
      report.devicesShared.push({ imported: e.bru?.name || e.name, skynet: same.name, tab, ...(same.type !== e.type ? { typeWas: e.type, typeNow: same.type } : {}) });
      continue;
    }
    const n = structuredClone(e);
    n.workspace = tab;
    if (n.device) n.device = ifaceOf(n.device);
    n.name = freeName(renameFor(e.name), taken);
    nameMap.set(e.name, n.name);
    adds.push(n);
  }
  // what pointed at a moved Graph by its old name follows it; a Tab the Graphs all left, with nothing else on it, goes
  if (graphRenames.size) { for (const x of out.elements) deepRename(x, graphRenames); for (const x of out.graphics) deepRename(x, graphRenames); }
  for (const t of movedFrom) if (t && !out.elements.some(x => x.workspace === t) && !out.graphics.some(x => x.workspace === t)) {
    out.workspaces = out.workspaces.filter(w => w.name !== t); report.notes.push(`The ${t} Tab is empty now, so it was left out of this Schema.`);
  }
  for (const g of imp.graphics ?? []) {
    if (!keepTabs.has(g.workspace)) continue;
    const n = structuredClone(g); n.workspace = tabMap.get(g.workspace);
    if (n.id && out.graphics.some(x => x.id === n.id)) n.id = `${n.id}_${tabMap.get(g.workspace).replace(/\W+/g, '')}`;
    if (n.name) { n.name = freeName(renameFor(g.name), taken); nameMap.set(g.name, n.name); }
    out.graphics.push(n); report.itemsAdded++;
  }

  // Globals: what the brewer picked for each (the suggestion to start)
  const gNames = new Map();                             // lower BruControl Global name -> gGlobal name
  const stack = new Map();                              // Tab -> next y for a Global put on it with no place
  for (const g of sum.globals) {
    const pick = opts.globals?.[g.id] ?? g.suggest;
    report.globals.push({ name: g.name, as: pick });
    if (pick === 'leave out') continue;
    const want = plainName(String(opts.globalNames?.[g.id] || g.suggestName || g.name));
    const name = freeName(want, taken);
    gNames.set(lc(g.name), name);
    const el = { name, type: 'gGlobal', kind: g.kind };
    if (g.display && g.display !== g.name) el.label = g.display;
    if (g.value !== '') {
      if (g.kind === 'value' && Number.isFinite(+g.value)) el.initial = +g.value;
      else if (g.kind === 'bool') el.initial = /^true$/i.test(g.value);
      else if (g.kind === 'string' || g.kind === 'time') el.initial = String(g.value);
    }
    const tab = tabMap.get(g.tab);
    if ((pick === 'both' || pick === 'widget') && tab) {
      // where BruControl had it; an older file has no place: a column from the Tab's right side, the next column when it is full
      if (g.place) Object.assign(el, { workspace: tab, ...g.place });
      else {
        const w = imp.workspaces.find(x => x.name === g.tab) ?? {}, H = w.height ?? 1000;
        const at = stack.get(tab) ?? { x: (w.width ?? 1900) - 260, y: 10 };
        Object.assign(el, { workspace: tab, x: Math.max(0, at.x), y: at.y, w: 250, h: 45 });
        stack.set(tab, at.y + 100 > H ? { x: at.x - 260, y: 10 } : { x: at.x, y: at.y + 50 });
      }
    }
    adds.push(el);
  }

  // Inspectors (a BruControl Script element with a Variable Name, OakBarn Brewery 2026-12-20): each becomes the Widget its variable's
  // kind calls for, or a Clone of the one Device it copies (lib/inspectors.js); the Process made from its Script sets the Widget
  const scriptById = new Map(file.bru.scripts.map(s => [s.id, s]));
  const bruByName = new Map(); for (const x of file.bru.elements) if (!bruByName.has(lc(x.name))) bruByName.set(lc(x.name), x);
  const widgetSets = new Map();                         // Script id -> [{ variable, widget }]
  report.inspectors = [];
  for (let i = adds.length - 1; i >= 0; i--) {
    const n = adds[i];
    if (n.type !== 'processWidget' || !String(n.bru?.variable ?? '').trim()) continue;
    const v = n.bru.variable.trim(), s = scriptById.get(n.bru.script), plan = inspectorPlan(v, s?.text);
    const line = { inspector: n.bru?.name || n.label || n.name, variable: v, script: s?.name ?? '', tab: n.workspace };
    const place = { workspace: n.workspace, x: n.x, y: n.y, w: n.w, h: n.h, ...(n.layer ? { layer: n.layer } : {}) };
    taken.delete(lc(n.name));
    adds.splice(i, 1);
    const follow = to => { for (const [a, b] of nameMap) if (b === n.name) nameMap.set(a, to); };      // a Script's "name" of it finds the new one
    // a Clone of the one Device its Script copies into it
    const dev = plan.source && bruByName.get(lc(plan.source));
    const devName = dev?.as === 'device' && dev.skynet ? (nameMap.get(dev.skynet) ?? (out.elements.some(e => e.name === dev.skynet) ? dev.skynet : '')) : '';
    if (devName) {
      const cl = { kind: 'clone', of: devName, ...place };
      cl.name = cloneName(devName, x => taken.has(lc(x))); taken.add(lc(cl.name));
      out.graphics.push(cl); follow(cl.name);
      report.inspectors.push({ ...line, as: `Clone of ${devName}`, name: cl.name });
      continue;
    }
    // shows only its Label (its variable never gets a value, or only a blank): with background pictures it was a picture on its Tab
    const labelOnly = !plan.decl || !plan.sets.length || (plan.constant !== null && !plan.constant.trim());
    const pics = n.bru?.pictures, picKeys = pics ? Object.fromEntries(['backpath', 'backpath_2', 'backpath_3'].map((x, j) => [x, pics.bg?.[j]]).filter(([, p]) => p)) : {};
    const withPics = Object.keys(picKeys).length ? { ...picKeys, background: pics.background ?? 1, backpathsImported: true } : null;
    const k = labelOnly && withPics ? INSPECTOR_PICTURE : INSPECTOR_KINDS[plan.kind] ?? INSPECTOR_KINDS.string;
    const name = freeName(String(n.name).replace(/^wgt_PSW_/, `wgt_${k.code}_`), taken);
    follow(name);
    const hidden = n.visibility === 'hidden';
    const keep = { label: n.label || v, ...(n.hideName ? { hideName: true } : {}), bru: { ...n.bru, inspector: true } };
    if (k.type === 'text') {
      out.graphics.push({ id: `insp_${name}`, kind: 'text', name, ...place, label: keep.label, labelVisible: !n.hideName, text: plan.constant ?? '',
        ...(hidden ? { visible: false } : {}), bru: keep.bru });
    } else {
      const el = { name, type: k.type, ...place, ...keep, ...(hidden ? { visibility: 'hidden' } : {}) };
      if (k.type === 'valueWidget') Object.assign(el, { dataType: 'value', numFormat: 'fixed', precision: plan.precision ?? 1 });
      if (k.type === 'timeWidget') el.dataType = 'time';
      if (k.type === 'dateTimeWidget') el.dataType = 'datetime';
      if (k.type === 'led') el.look = 'indicator';
      if (withPics) Object.assign(el, withPics);      // its background pictures (a Process may pick another: name.background = 2)
      adds.splice(i, 0, el);
    }
    const setBy = k !== INSPECTOR_PICTURE && plan.constant === null && s && keepScripts.has(s.id);
    if (setBy) widgetSets.set(s.id, [...(widgetSets.get(s.id) ?? []), { variable: v, widget: name }]);
    report.inspectors.push({ ...line, as: k.word, name,
      how: k === INSPECTOR_PICTURE ? 'it only showed its background picture'
        : (withPics && k.type === 'text' ? 'its background picture is not kept (a Text Widget has none); ' : '') + (!plan.decl ? 'its Script never makes this variable, so it shows its Label only'
        : !plan.sets.length ? 'its Script never gives this variable a value, so it shows its Label only'
        : plan.constant !== null ? (plan.constant.trim() ? `always shows "${plan.constant}"` : 'shows its Label only (its Script only ever fills it with a blank)')
        : setBy ? `set by the Process from ${s.name}` : `its Script ${s?.name ?? ''} was left out, so nothing sets it`) });
  }
  report.inspectors.reverse();

  // what each imported item points at (Graphs, Clones, Linked Devices) follows the new names
  const strMap = new Map([...nameMap].filter(([a, b]) => a !== b));
  for (const n of adds) deepRename(n, strMap);
  for (const g of out.graphics) if (g.workspace && [...tabMap.values()].includes(g.workspace)) deepRename(g, strMap);
  // a Fermentor Control on a heater or cooler that a Fermentor Control of the base Schema already runs: never two controls on the same
  // Ports (PR 965 test run, item 9). The one already there wins; the imported Tab shows a Clone of it, and the report says so.
  for (const n of [...adds]) {
    if (n.type !== 'fermentor') continue;
    const mine = [n.heat, n.cool].filter(Boolean);
    const had = out.elements.find(b => b.type === 'fermentor' && [b.heat, b.cool].filter(Boolean).some(x => mine.includes(x)));
    if (!had) continue;
    adds.splice(adds.indexOf(n), 1);
    for (const [a, b] of nameMap) if (b === n.name) nameMap.set(a, had.name);
    const cl = { kind: 'clone', of: had.name, workspace: n.workspace, x: n.x, y: n.y, w: n.w, h: n.h };
    cl.name = cloneName(had.name, x => taken.has(lc(x))); taken.add(lc(cl.name)); out.graphics.push(cl);
    report.notes.push(`${n.label || n.name}: ${had.label || had.name} already runs ${mine.filter(x => [had.heat, had.cool].includes(x)).join(' and ')}, so it is kept (shown on ${n.workspace}) and the imported Fermentor Control was not made.`);
  }
  report.itemsAdded += adds.length;

  // Processes: a Script's name with no spaces, never one already used (Rule 9.17)
  const procTaken = new Set((opts.takenProcesses ?? []).map(lc));
  const procs = new Map();
  for (const s of file.bru.scripts) {
    if (!keepScripts.has(s.id)) continue;
    let n = noSpaces(s.name).replace(/[^\w~@-]+/g, '_'), i = 1; const b = n;
    while (procTaken.has(lc(n))) n = `${b}_${i++}`;
    procTaken.add(lc(n)); procs.set(lc(s.name), n);
  }
  // Process Widgets start the new Process (or none, when its Script was left out)
  for (const n of adds) if (n.type === 'processWidget' && n.process) {
    const to = procs.get(lc(n.process)); if (to) n.process = to; else { report.notes.push(`${n.name} started the Script "${n.process}", which was left out`); delete n.process; }
  }
  out.elements.push(...adds);

  // each Script used names as BruControl had them: each one's name in the new Schema
  const names = new Map();
  for (const x of file.bru.elements) {
    if (x.as === 'global') { const g = gNames.get(lc(x.name)); if (g) names.set(lc(x.name), g); continue; }
    if (x.skynet && nameMap.has(x.skynet)) names.set(lc(x.name), nameMap.get(x.skynet));
    else if (x.skynet && out.elements.some(e => e.name === x.skynet)) names.set(lc(x.name), x.skynet);
  }
  const all = new Map(out.elements.map(e => [lc(e.name), e]));
  for (const g of out.graphics) if (g.name) all.set(lc(g.name), g);
  const procNames = new Set([...procs.values(), ...(opts.takenProcesses ?? [])].map(lc));
  const ctx = {
    names, procs,
    typeOf: n => all.get(lc(String(n).replace(/^"|"$/g, ''))),
    known: n => all.has(lc(n)) || procNames.has(lc(n)) || /^skn_/i.test(n),
    flowOf: n => { const e = all.get(lc(n)); return e?.type === 'flowMeter' ? { pulsesPerUnit: e.pulsesPerUnit, units: e.units, countPulses: !!e.bru?.countPulses } : null; },
  };
  const processes = [];
  const date = String(opts.date || new Date().toISOString().slice(0, 10));
  for (const s of file.bru.scripts) {
    if (!keepScripts.has(s.id)) continue;
    const name = procs.get(lc(s.name));
    const t = translateScript(s.text, { ...ctx, widgetSets: widgetSets.get(s.id) });
    const head = [`//${name}`, `// Made from the Script "${s.name}" in ${opts.source || 'your .brucfg file'} on ${date}, by fixed rules.`,
      t.marked.length ? `// ${t.marked.length} line(s) marked ${MARK} need you: search for ${MARK}. Check it, then test it with Testing on before a real brew.` : `// Check it, then test it with Testing on before a real brew.`];
    processes.push({ name, script: s.name, text: [...head, t.text].join('\n'), marked: t.marked });
    report.processes.push({ name, script: s.name, lines: s.lines, marked: t.marked.length });
    if (s.autoStart) report.autoStartLeft.push(name);
  }
  return { schema: out, processes, report };
}
