// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// New Brew Day for a Schema that has a Brew Day but no New Brew Day yet (Rule 16.16; OakBarn Brewery, 2026-12-12: the update
// brought the New Brew Day, but the Three Vessel Brewery he had loaded did not show it). When the Brain starts and when a Schema
// or a sample is loaded, each Tab with a Start Brew Day button (a Process Widget for BrewDay_Flow) gets, once:
//   - a New Brew Day Process Widget beside its Stop (all off) button (or beside Start Brew Day), in the first free place, and
//   - the Process BrewDay_New, when there is none yet: pick_recipe, then the lines of this Schema's own BrewDay_Stop (so it
//     only names what this Schema has; a line that does not check clean is left out), the Alarms of that Tab Off, the Value Widgets of the Reporting Tab cleared, and
//     BrewDay_Flow again from step 1. A BrewDay_New the brewer wrote is never written over; a Skynet-made one that names what
//     this Schema does not have (Processes are shared by every Schema) is made again for it.
// The Tab is marked (newBrewDay), so a New Brew Day button the brewer deleted is not put back.
import { isProcessWidget } from '../public/processwidget.js';

export const NEW_BREW_DAY_PROCESS = 'BrewDay_New';
const FLOW = 'BrewDay_Flow', STOP = 'BrewDay_Stop', GAP = 10;

const box = e => [e?.x, e?.y, e?.w, e?.h].every(v => Number.isFinite(Number(v))) ? { x: +e.x, y: +e.y, w: +e.w, h: +e.h } : null;
const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// The text of BrewDay_New made from this Schema's own BrewDay_Stop
export function newBrewDayText(config, tab, stopText = '', lineOk = () => true) {
  const body = String(stopText).split(/\r?\n/).map(l => l.trim())
    .filter(l => l && !l.startsWith('//') && !/^stop\s+"BrewDay_(Flow|New)"$/i.test(l) && lineOk(l));
  const has = new Set(body);
  const alarms = (config.elements ?? []).filter(e => e.workspace === tab && e.type === 'alarm').map(e => `${e.name} = false`).filter(l => !has.has(l));
  const report = (config.elements ?? []).filter(e => /^reporting$/i.test(String(e.workspace ?? '')) && e.type === 'valueWidget').map(e => `${e.name} = null`);
  return ['//BrewDay_New',
    '// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.',
    '//MIT License Granted for all Scripts and Configurations',
    '//Copyright © OakBarn Brewery 2026',
    '//A fresh Brew Day (Rule 16.16): the New Brew Day pop-up keeps this Recipe or picks another (✕ or a click on the button again stops it, nothing changes).',
    '//Then the brew day running now stops, everything goes off (the lines of BrewDay_Stop), the alarms and Reporting values are cleared,',
    '//and the Brew Day starts again at step 1. The Recipe, the Schema and the settings are not touched.',
    'pick_recipe',
    `stop "${FLOW}"`,
    ...body,
    ...alarms,
    ...(report.length ? ['//the last brew day\'s numbers on the Reporting Tab (they went to the database at their step)', ...report] : []),
    `restart "${FLOW}"`, ''].join('\n');
}

// Where the New Brew Day button goes on its Tab: beside ref, else below it, else further along; the first place nothing is in
export function newBrewDayPlace(config, tab, ref, width = 1920) {
  const size = { w: +ref.w || 180, h: +ref.h || 80 };
  const taken = [...(config.elements ?? []), ...(config.graphics ?? [])].filter(e => e.workspace === tab).map(box).filter(Boolean);
  const free = b => b.x >= 0 && b.y >= 0 && b.x + b.w <= width && !taken.some(t => hits(b, t));
  const tries = [{ x: ref.x + ref.w + GAP, y: ref.y }];      // beside it first, then just under or over it, then further along
  for (let i = 0; i < 3; i++) tries.push({ x: ref.x + (ref.w + GAP) * i, y: ref.y + ref.h + GAP }, { x: ref.x + (ref.w + GAP) * i, y: ref.y - ref.h - GAP });
  for (let i = 2; i < 10; i++) tries.push({ x: ref.x + (ref.w + GAP) * i, y: ref.y });
  for (const t of tries) { const b = { ...t, ...size }; if (free(b)) return b; }
  return { x: ref.x + ref.w + GAP, y: ref.y, ...size };      // nowhere free: beside it anyway, to be moved on the Build Tab
}

// Adds what is missing. Returns { widgets: [names], process: true when BrewDay_New was written }
export function addNewBrewDay(store, engine) {
  const c = store.config, out = { widgets: [], process: false };
  const starts = (c.elements ?? []).filter(e => isProcessWidget(e) && String(e.process ?? '').trim() === FLOW);
  if (!starts.length || !engine.exists(FLOW)) return out;
  let elements = null;
  for (const start of starts) {
    const tab = start.workspace, ws = (c.workspaces ?? []).find(w => w.name === tab);
    if (!ws || ws.newBrewDay) continue;
    const els = elements ?? (elements = [...c.elements]);
    if (!els.some(e => isProcessWidget(e) && e.workspace === tab && String(e.process ?? '').trim() === NEW_BREW_DAY_PROCESS)) {
      const ref = els.find(e => isProcessWidget(e) && e.workspace === tab && String(e.process ?? '').trim() === STOP) ?? start;
      const taken = new Set(els.map(e => e.name)), base = `wgt_PSW_New~Brew~Day${ws.id ? '_' + ws.id : ''}`;
      let name = base, i = 2; while (taken.has(name)) name = `${base}~${i++}`;
      const layers = new Set(els.map(e => e.layer).filter(Number.isFinite));
      let layer = Number.isFinite(ref.layer) ? ref.layer - 1 : undefined; while (layer !== undefined && layer > 1 && layers.has(layer)) layer--;
      els.push({ workspace: tab, name, type: 'processWidget', ...newBrewDayPlace({ ...c, elements: els }, tab, box(ref) ?? { x: 0, y: 0, w: 180, h: 80 }, ws.width || 1920),
        label: 'New Brew Day', process: NEW_BREW_DAY_PROCESS, ...(ref.backColor ? { backColor: ref.backColor } : {}), ...(ref.foreColor ? { foreColor: ref.foreColor } : {}),
        ...(layer !== undefined ? { layer } : {}) });
      out.widgets.push(name);
    }
    ws.newBrewDay = true;
    // Processes are shared by every Schema: a Skynet-made BrewDay_New (its line "//A fresh Brew Day") that names what this Schema
    // does not have is made again for it; one the brewer wrote, or changed so it no longer has that line, is left as it is
    const mine = engine.exists(NEW_BREW_DAY_PROCESS) && /^\/\/A fresh Brew Day \(Rule 16\.16\)/m.test(engine.read(NEW_BREW_DAY_PROCESS));
    if (!engine.exists(NEW_BREW_DAY_PROCESS) || (mine && engine.check(engine.read(NEW_BREW_DAY_PROCESS)).errors.length)) {
      // only the BrewDay_Stop lines that check clean here (a line naming something this Schema does not have is left out)
      const lineOk = l => !/^(if|elseif|else|endif|goto|\[)/i.test(l) && !engine.check(l).errors.length;
      let text = newBrewDayText(c, tab, engine.exists(STOP) ? engine.read(STOP) : '', lineOk);
      if (engine.check(text).errors.length) text = newBrewDayText(c, tab, '');
      if (!engine.check(text).errors.length) { engine.write(NEW_BREW_DAY_PROCESS, text); out.process = true; }
    }
  }
  if (out.widgets.length) store.saveLayout({ workspaces: c.workspaces, elements });
  else if (elements) store.writeConfig();
  return out;
}
