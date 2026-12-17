// Retiring the old Global class (Fritz, 2026-10-04). Every Global moves to a newer class by its name:
// Every Global that is kept becomes a gGlobal of the same kind (Fritz, 2026-10-30: one class, so the import is simple) and keeps
// its database setting as .database. Its name gets the start of its Kind (Fritz, 2026-12-17: the short starts gS_ gV_ gT_ gD_ gB_,
// capitals matter; gbl was only his own way of naming, so the Global's data type decides, whatever it is called):
//   gbl... / glb...  -> the old start (gblV_, glbS_, gblVBoilTime ...) swapped for the Kind's start (gblV_Mash -> gV_Mash), .API Off
//   RP_...           -> RP_ swapped for the Kind's start, .API Get and Put
//   DX_gblV_...      -> DX_gblV_ swapped for the Kind's start, .API Get and Put
//   x... / insp_...  -> deleted (scripts and items still using one are listed with line numbers)
//   anything else    -> the Kind's start put in front (Mash_Temp -> gV_Mash_Temp), .API Get and Put (as a Global was), listed
// A name that already has its Kind's start keeps it. Every new name is changed in the configuration and in every script.
// Used by the BruControl importer.
// a BruControl log setting { mode, script ... } -> a database setting { frequency, process ... }
function toDatabase(lg) {
  if (!lg || typeof lg !== 'object') return undefined;
  const { mode, script, ...rest } = lg;
  if (!mode || mode === 'none') return undefined;
  return { frequency: mode === 'script' ? 'process' : mode, ...(script ? { process: script } : {}), ...rest };
}

const KINDS = ['value', 'string', 'time', 'datetime', 'bool'];       // a Global's data type = the gGlobal kind
const NAME_CHAR = 'A-Za-z0-9_';
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = name => new RegExp(`(?<![${NAME_CHAR}])${escRe(name)}(?![${NAME_CHAR}])`);

const RULES = [['gbl', 'gbl'], ['RP_', 'RP_'], ['x', 'x'], ['glb', 'glb'], ['DX_gblV_', 'DX'], ['insp_', 'insp']];
export const ruleFor = name => RULES.find(([p]) => name.startsWith(p))?.[1] ?? 'other';
// the start of each Kind (Rule 1.24) and the old start each rule takes off
const KIND_START = { value: 'gV_', string: 'gS_', time: 'gT_', datetime: 'gD_', bool: 'gB_' };
// gbl: the Kind letter goes only when a _ follows it (gblV_Mash -> Mash); gblTimerOn keeps its T (-> TimerOn), gblVCal -> VCal
const GBL = /^(gbl|glb)((DT|S|V|T|B)_|_)?/i;
const OLD_START = { gbl: GBL, glb: GBL, RP_: /^RP_/, DX: /^DX_gblV_/ };
export function kindName(name, kind) {
  const start = KIND_START[kind] ?? 'gV_';
  if (name.startsWith(start)) return name;
  const rule = ruleFor(name);
  const rest = OLD_START[rule] ? name.replace(OLD_START[rule], '') : name;
  return start + (rest || name);
}

// Replaces every string in obj (deep) that is exactly an old name
export function renameRefs(obj, map) {
  if (Array.isArray(obj)) return obj.map(v => renameRefs(v, map));
  if (obj && typeof obj === 'object') { for (const k of Object.keys(obj)) obj[k] = renameRefs(obj[k], map); return obj; }
  return typeof obj === 'string' && map.has(obj) ? map.get(obj) : obj;
}
// Paths ("elements > Pump_1 > follow") of every string that is exactly one of the names
function findRefs(obj, names, where, out) {
  if (Array.isArray(obj)) obj.forEach((v, i) => findRefs(v, names, `${where} > ${obj[i]?.name ?? i + 1}`, out));
  else if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) findRefs(v, names, `${where} > ${k}`, out);
  else if (typeof obj === 'string' && names.has(obj)) out.push({ name: obj, where });
  return out;
}

// cfg: { elements, graphics, beerxml }   scripts: [{ name, text }]
// Returns a new cfg and scripts (the inputs are not changed) and a report.
export function retireGlobals(cfg, scripts = []) {
  const report = { gGlobal: [], api: [], renamed: [], deleted: [], other: [], notRenamed: [], scriptsChanged: [], brokenScripts: [], brokenItems: [] };
  const out = JSON.parse(JSON.stringify({ elements: cfg.elements ?? [], graphics: cfg.graphics ?? [], beerxml: cfg.beerxml ?? null }));
  const taken = new Set(out.elements.map(e => e.name));
  const rename = new Map(), deleted = new Set();
  const elements = [];
  for (const el of out.elements) {
    if (el.type !== 'global') { elements.push(el); continue; }
    const rule = ruleFor(el.name);
    if (rule === 'x' || rule === 'insp') { deleted.add(el.name); report.deleted.push(el.name); continue; }
    const kind = KINDS.includes(el.dataType) ? el.dataType : 'value';
    const to = kindName(el.name, kind);
    if (to !== el.name) {
      if (taken.has(to)) report.notRenamed.push({ name: el.name, to });
      else { rename.set(el.name, to); taken.add(to); report.renamed.push({ from: el.name, to, rule }); el.name = to; }
    }
    delete el.dataType;
    el.kind = kind;
    el.type = 'gGlobal';
    if ('log' in el) { const d = toDatabase(el.log); delete el.log; if (d) el.database = d; }
    if (rule !== 'gbl' && rule !== 'glb') {          // reached from outside programs, as a Global was
      el.api = 'getput';
      if (rule === 'other') report.other.push(el.name);
      report.api.push(el.name);
    }
    report.gGlobal.push(el.name);
    elements.push(el);
  }
  out.elements = elements;
  // renamed names in every setting that points to them (follow, input, tap target, pipes, BeerXML mapping, logging ...)
  if (rename.size) {
    renameRefs(out.elements, rename); renameRefs(out.graphics, rename);
    // the BeerXML mapping also has name patterns like "RP_v_Hop{n}_Oz"
    if (out.beerxml) out.beerxml = renameRefs(out.beerxml, rename);
  }
  if (deleted.size) {
    findRefs(out.elements, deleted, 'elements', report.brokenItems);
    findRefs(out.graphics, deleted, 'pictures and pipes', report.brokenItems);
    if (out.beerxml) findRefs(out.beerxml, deleted, 'BeerXML mapping', report.brokenItems);
  }
  // scripts: every renamed Global renamed, and a list of every line that still uses a deleted Global
  const delRes = [...deleted].map(n => [n, wordRe(n)]);
  const nameRes = report.renamed.map(r => [new RegExp(wordRe(r.from).source, 'g'), r.to]);
  const newScripts = scripts.map(s => {
    let text = s.text;
    for (const [re, to] of nameRes) text = text.replace(re, to);
    if (text !== s.text) report.scriptsChanged.push(s.name);
    if (delRes.length) text.split(/\r?\n/).forEach((line, i) => {
      for (const [n, re] of delRes) if (re.test(line)) report.brokenScripts.push({ script: s.name, line: i + 1, name: n, text: line.trim() });
    });
    return text === s.text ? s : { ...s, text };
  });
  return { cfg: out, scripts: newScripts, report };
}

// Plain-English lines for the importer warnings and the start-up note
export function reportLines(r) {
  const lines = [];
  const n = r.gGlobal.length + r.deleted.length;
  if (!n) return lines;
  lines.push(`Globals retired: ${r.gGlobal.length} → gGlobal (${r.renamed.length} renamed to start with their Kind, ${r.api.length} with .API Get and Put), ${r.deleted.length} deleted (x and insp_)`);
  for (const x of r.renamed) lines.push(`"${x.from}" → "${x.to}" (gGlobal)`);
  if (r.scriptsChanged.length) lines.push(`Names changed in ${r.scriptsChanged.length} process(es): ${r.scriptsChanged.join(', ')}`);
  if (r.other.length) lines.push(`These Globals fit none of the rules, so they are gGlobals with their Kind's start and .API Get and Put until you decide: ${r.other.join(', ')}`);
  for (const x of r.notRenamed) lines.push(`"${x.name}" was not renamed: "${x.to}" already exists`);
  for (const b of r.brokenScripts) lines.push(`Process "${b.script}" line ${b.line} uses deleted "${b.name}": ${b.text}`);
  for (const b of r.brokenItems) lines.push(`${b.where} uses deleted "${b.name}"`);
  return lines;
}
