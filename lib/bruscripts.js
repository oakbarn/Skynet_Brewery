// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The BruControl Elements and Scripts carried in the Importer's file (OakBarn Brewery, 2026-12-14: "Work on getting the Importer file
// to bring over the Elements and the Scripts into a JSON file to import into Skynet. We might work on translating the new imported
// Scripts to processes later, but have them ready to import in that JSON file.").
//
// Nothing here is translated. Each Script is kept word for word (only its line ends made plain), with its ID, name, Auto Start and
// User Control, the Process Widgets that start it, and the names it uses in quotes with the Skynet name each one now has. Every
// BruControl Element is listed with what it became: a Device, a Widget, a Placeholder or a Global (only listed for now), so a later
// step can turn the Scripts into Processes. They ride in the file under "bru", never under "processes": the Panel adds "processes"
// as Processes, and a BruControl Script is not a Skynet Process yet (it would not run).
import { kindName } from './globals.js';
import { plainName } from '../public/names.js';
export const BRU_CARRY_VERSION = 3;      // 2 (2026-12-17): each Global also carries shown, typable, scriptUses, suggest and suggestName; 3 (2026-12-18): and its place on its Workspace

const kid = (n, t) => n?.children.find(c => c.tag === t);
const kids = (n, t) => n?.children.filter(c => c.tag === t) ?? [];
const txt = (n, t) => { const k = kid(n, t); return k && !k.nil ? k.text.trim() : ''; };
const raw = (n, t) => { const k = kid(n, t); return k && !k.nil ? k.text : ''; };
const yes = (n, t) => txt(n, t).toLowerCase() === 'true';
// a BruControl Global's data type -> the gGlobal Kind (Rule 1.24)
const GLOBAL_KIND = { value: 'value', string: 'string', timespan: 'time', time: 'time', datetime: 'datetime', boolean: 'bool', bool: 'bool' };
// The Globals sort (OakBarn Brewery, 2026-12-17: "first we need to sort which globals become Widgets instead of Globals (and some might
// become a widget and a gGlobal if they were used in that way)"; "leave the user a choice as well as he may have created one for future
// use"): only a suggestion, from how BruControl used it; the later Globals step lets the brewer pick another for any row.
export function globalSuggest({ shown, scriptUses }) {
  if (scriptUses > 0) return shown ? 'both' : 'gGlobal';
  return shown ? 'widget' : 'leave out';
}
// every BruControl ID one Skynet item stands for: its own, its port's, the controls merged into it (Rule 6.19) and a valve's Off
// (Close) output joined to it (Rule 6.22)
const bruIds = el => [el.bru?.id, el.bru?.portId, ...(el.bru?.merged ?? []).map(m => m.id), el.bru?.closePort?.id].filter(Boolean);
const ZERO_ID = /^0{8}-0{4}-0{4}-0{4}-0{12}$/;

// the names a Script uses: every "quoted" word (BruControl names an Element, Global or Script in double quotes)
export function quotedNames(text) {
  const out = new Set();
  for (const line of String(text ?? '').split('\n')) {
    const code = line.replace(/\/\/.*$/, '');      // a // comment is not code
    for (const m of code.matchAll(/"([^"\n]+)"/g)) out.add(m[1]);
  }
  return [...out];
}

// cfg: the parsed <Configuration>. made: what the Importer made of it ({ elements, graphics }), each item keeping its BruControl IDs
// in .bru (id, portId, merged ids) or .placeholder (bruId).
// skip: the BruControl element IDs the brewer unticked (Import) on the Importer's pages: totally left out of the file (OakBarn Brewery, 2026-12-15)
// later: BruControl element ID -> why it waits for the later import, not made now, but carried (OakBarn Brewery, 2026-12-31, his Emergency
// Off button: "just add it to be imported later like a script"): listed with as 'later', its why, its Interface and Port
export function carryBru(cfg, { elements = [], graphics = [], skip = new Set(), later = new Map() } = {}) {
  // what each BruControl element ID became
  const became = new Map();
  for (const el of elements) {
    const as = el.device ? 'device' : 'widget';
    for (const id of bruIds(el)) if (id && !became.has(id)) became.set(id, { as, skynet: el.name });
  }
  for (const g of graphics) if (g.placeholder?.bruId && !became.has(g.placeholder.bruId)) became.set(g.placeholder.bruId, { as: 'placeholder', skynet: '' });

  // the Scripts' Process Widgets (a BruControl Script element names its Script by ProcessID)
  const launchers = new Map();
  for (const el of elements) if (el.bru?.script) launchers.set(el.bru.script, [...(launchers.get(el.bru.script) ?? []), el.name]);

  const list = [];
  kids(kid(cfg, 'Workspaces'), 'Workspace').forEach(w => {
    const tab = txt(w, 'Name') || 'Tab';
    for (const e of kids(kid(w, 'Elements'), 'Element')) {
      const id = txt(e, 'ID'), portId = e.type === 'DeviceElement' ? txt(e, 'PortID') : '';
      if (skip.has(id) && !later.has(id)) continue;
      const b = became.get(id) ?? (portId ? became.get(portId) : undefined);
      const item = { id, name: txt(e, 'Name') || '(no name)', display: txt(e, 'DisplayName'), type: e.type || '', tab };
      if (portId && !ZERO_ID.test(portId)) item.portId = portId;
      if (e.type === 'GlobalVariableElement') {
        item.as = 'global'; item.skynet = '';
        const vt = txt(e, 'VariableType'); if (vt) item.variableType = vt;
        const v = txt(e, 'Value'); if (v) item.value = v;
        item.shown = !/hidden/i.test(txt(kid(e, 'Appearance'), 'Visibility'));      // on its Workspace or Hidden
        item.typable = yes(e, 'UserControl');      // the brewer could type a value into it
        // where it stood, so a Global the brewer keeps on its Tab (Both or Widget) stands there again (lib/ownimport.js)
        const n = t => { const v = parseFloat(txt(e, t)); return Number.isFinite(v) ? v : undefined; };
        if (n('X') !== undefined && n('Y') !== undefined) item.place = { x: n('X'), y: n('Y'), w: n('Width') ?? 250, h: n('Height') ?? 45 };
      } else { item.as = b?.as ?? 'not imported'; item.skynet = b?.skynet ?? ''; }
      if (later.has(id)) { const l = later.get(id); Object.assign(item, { as: 'later', skynet: '', later: l.why, device: l.device, port: l.port }); }
      list.push(item);
    }
  });

  // name -> Skynet name, for the names a Script uses (an Element by its BruControl name; a Script by its own name)
  const byName = new Map();
  for (const it of list) if (!byName.has(it.name.toLowerCase())) byName.set(it.name.toLowerCase(), it);
  const scriptNodes = kids(kid(cfg, 'Processes'), 'Process');
  const scriptNames = new Set(scriptNodes.map(p => txt(p, 'Name').toLowerCase()).filter(Boolean));

  const scripts = scriptNodes.map((p, i) => {
    const id = txt(p, 'ID'), text = raw(p, 'Script').replace(/\r\n?/g, '\n');
    const uses = [];
    for (const n of quotedNames(text)) {
      const it = byName.get(n.toLowerCase());
      if (it) uses.push({ name: n, as: it.as, skynet: it.skynet });
      else if (scriptNames.has(n.toLowerCase())) uses.push({ name: n, as: 'script', skynet: '' });
    }
    return { id, name: txt(p, 'Name') || `(no name ${i + 1})`, order: i + 1, autoStart: yes(p, 'AutoStart'), userControl: !/^false$/i.test(txt(p, 'UserControl')),
      startedBy: launchers.get(id) ?? [], lines: text ? text.split('\n').length : 0, uses, text };
  });
  // each Global: how many times the Scripts use it, the suggested sort and the suggested gGlobal name (its Kind's start, any old start
  // such as gblV_ dropped: OakBarn Brewery picked "gV_HLT_Temp", not "gV_gblV_HLT_Temp"; the brewer can change the rest later)
  const usesOf = new Map();
  for (const sc of scripts) for (const u of sc.uses) if (u.as === 'global') { const k = u.name.toLowerCase(); usesOf.set(k, (usesOf.get(k) ?? 0) + 1); }
  for (const it of list) if (it.as === 'global') {
    it.scriptUses = usesOf.get(it.name.toLowerCase()) ?? 0;
    it.suggest = globalSuggest(it);
    it.suggestName = plainName(kindName(it.name, GLOBAL_KIND[String(it.variableType ?? '').toLowerCase()] ?? 'value'));
  }
  return { version: BRU_CARRY_VERSION, translated: false, elements: list, scripts };
}

// After the brewer leaves Interfaces or Tabs out (or changes things on the Build page): each item's Skynet name is found again by its
// BruControl ID in the saved Schema; one that is no longer there is "left out", with no Skynet name, so a Script that uses it shows
// it is missing.
export function settleBru(bru, schema) {
  if (!bru) return bru;
  const now = new Map();
  for (const el of schema?.elements ?? []) {
    for (const id of bruIds(el)) if (id && !now.has(id)) now.set(id, el.name);
  }
  const elements = bru.elements.map(x => {
    if (x.as !== 'device' && x.as !== 'widget') return x;
    const n = now.get(x.id) ?? (x.portId ? now.get(x.portId) : undefined);
    return n ? { ...x, skynet: n } : { ...x, as: 'left out', skynet: '' };
  });
  const byName = new Map();
  for (const x of elements) if (!byName.has(x.name.toLowerCase())) byName.set(x.name.toLowerCase(), x);
  const starts = new Map();
  for (const el of schema?.elements ?? []) if (el.bru?.script) starts.set(el.bru.script, [...(starts.get(el.bru.script) ?? []), el.name]);
  return { ...bru, elements,
    scripts: bru.scripts.map(s => ({ ...s, startedBy: starts.get(s.id) ?? [],
      uses: s.uses.map(u => { const x = u.as !== 'script' && byName.get(u.name.toLowerCase()); return x ? { ...u, as: x.as, skynet: x.skynet } : u; }) })) };
}
