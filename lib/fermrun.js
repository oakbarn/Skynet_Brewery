// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// One Process per fermentor (Rule 16.20; OakBarn Brewery, 2026-12-20: Fermenting is an independent Process PER FERMENTOR, running at the
// same time as the other fermentors and another Hot Side brew; 2026-12-21: "A Fermentation Schedule per fermentor that begins when Hot
// Side is transferred to that Fermentor and ends when it is empty and clean"). When the Brain starts and when a Schema or a sample is
// loaded, each fermentor (a vessel whose Type is Fermenter) gets, once:
//   - its Process Ferment_<fermentor name>, when there is none: the schedule by the clock, the FG, bottle or keg, Dirty, clean, Clean.
//     A Process the brewer changed is never written over; a Skynet-made one that no longer checks clean (the fermentor renamed) is
//     made again.
//   - its schedule display, a Text Widget beside its picture on its Fermentation Tab (wgt_TXT_<Label>~Schedule_<Tab ID>): the Recipe,
//     the Status, the row it is on, the days left and the next row. The fermentor is marked (fermDisplay), so a display the brewer
//     deleted is not put back.
//   - its Override button beside the display (ends the row it is on; a row with no Days holds until it is pressed), only for its own
//     Process, so it never moves the Brew Day on.
//   - and its Fermentation Tab gets a User Alarm that shows the Process alarms (the FG, bottle or keg, clean, a fermentor set by hand,
//     a clock to check), when that Tab has none: a plain ask with no Alarm switched on is skipped (Rule 7.12), and a fermentor must not
//     skip its FG and its clean. The Tab is marked (fermAlarm), so one the brewer deleted is not put back.
import { isFermenterVessel, fermProcName, scheduleText, isUnitank, fermStatusLabel, fermStatusProcName } from '../public/fermschedule.js';
import { showsProcessAlarms } from './processwidgets.js';
import { ALARM_CLASS_IDS } from '../public/naming.js';

const MADE = '//The Fermentation Schedule of ';
const quoteSafe = s => String(s ?? '').replace(/"/g, "'");
export function fermProcText(g) {
  const n = g.name, who = quoteSafe(g.label || g.name);
  return [`//${fermProcName(g)}`,
    '// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.',
    '//MIT License Granted for all Scripts and Configurations',
    '//Copyright © OakBarn Brewery 2026',
    `${MADE}${who} (Rule 16.20), made by Skynet for this fermentor. The Brew Day starts it with start_fermentor once the airlock is on.`,
    '//Each row of the schedule runs by the clock (Override ends the row it is on); the FG is taken before Lagering or Conditioning, or at the end.',
    '//After a power cut it goes on where it is, the time it was off counted. It ends when the fermentor is empty (Dirty) and Clean.',
    'step "Fermentation Schedule"',
    `ferment_schedule "${n}"`,
    `if ${n}.status != "Dirty"`,
    ...(isUnitank(g) ? ['  step "Serving"', '  fermentor_status "Serving"', `  ask "${who}: serve from it. Press Done when it is empty."`]
      : ['  step "Bottle or keg"', `  ask "${who}: bottle or keg it. Press Done when it is all bottled or kegged."`]),
    '  fermentor_status "Dirty"',
    'endif',
    'step "Clean the fermenter"',
    `ask "${who}: clean, rinse and dry it. Press Done when it is clean. Then sanitize it and set it Ready for the next brew."`,
    'fermentor_status "Clean"',
    `print "${who} is clean: its Fermentation Schedule has ended"`, ''].join('\n');
}
// the text Skynet made first (2026-12-21): one still exactly like it is made again
function fermProcTextV1(g) {
  const n = g.name, who = quoteSafe(g.label || g.name);
  return [`//${fermProcName(g)}`,
    '// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.',
    '//MIT License Granted for all Scripts and Configurations',
    '//Copyright © OakBarn Brewery 2026',
    `${MADE}${who} (Rule 16.20), made by Skynet for this fermentor. The Brew Day starts it with start_fermentor once the airlock is on.`,
    '//Each row of the schedule runs by the clock (Override ends the row it is on); after a power cut it goes on where it is, the time it was off counted.',
    '//It ends when the fermentor is empty (Dirty) and Clean.',
    'step "Fermentation Schedule"',
    `ferment_schedule "${n}"`,
    `if ${n}.status != "Dirty"`,
    '  step "Final gravity"',
    '  fermentor_status "FG Sample"',
    `  ask "${who}: take a gravity reading (the FG) and write it down. Press Done when you have it."`,
    '  step "Bottle or keg"',
    `  ask "${who}: bottle or keg it. Press Done when it is all bottled or kegged."`,
    '  fermentor_status "Dirty"',
    'endif',
    'step "Clean the fermenter"',
    `ask "${who}: clean, rinse and dry it, so it is ready for the next brew. Press Done when it is clean."`,
    'fermentor_status "Clean"',
    `print "${who} is clean: its Fermentation Schedule has ended"`, ''].join('\n');
}
export const isMadeFermProc = text => String(text ?? '').split(/\r?\n/).some(l => l.startsWith(MADE));

// the display's name: wgt_TXT_<Label words joined by ~>~Schedule_<Tab ID>
export function fermDisplayName(g, tabId, taken) {
  const words = String(g.label || g.name).replace(/[^\w\s]/g, '').trim().split(/[\s_]+/).filter(Boolean).join('~') || 'Fermentor';
  const base = `wgt_TXT_${words}~Schedule${tabId ? '_' + tabId : ''}`;
  let name = base; for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${base}~${i}`;
  return name;
}
const box = e => [e?.x, e?.y, e?.w, e?.h].every(v => Number.isFinite(Number(v))) ? { x: +e.x, y: +e.y, w: +e.w, h: +e.h } : null;
// beside the fermentor picture: right of everything on its row
export function fermDisplayPlace(config, g, size = { w: 420, h: 150 }) {
  const me = box(g) ?? { x: 40, y: 60, w: 130, h: 200 }, y = me.y;
  let x = me.x + me.w + 20;
  for (const e of [...(config.elements ?? []), ...(config.graphics ?? [])]) {
    if (e === g || e.workspace !== g.workspace) continue;
    const b = box(e); if (!b) continue;
    if (b.y < y + size.h && y < b.y + b.h && b.x + b.w > me.x) x = Math.max(x, b.x + b.w + 20);
  }
  return { x, y, ...size };
}
// Adds what is missing. Returns { processes: [names], displays: [names] }
// the Status Process Widget's Process: asks the brewer for the fermentor's new Status (Rule 16.20)
export const fermStatusProcText = g => `//${fermStatusProcName(g)}
// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.
//MIT License Granted for all Scripts and Configurations
//Copyright © OakBarn Brewery 2026
//Made by Skynet for ${g.label || g.name}'s Status Process Widget (Rule 16.20): one click asks for its new Status.
set_fermentor_status "${g.name}"
`;
export function addFermentProcesses(store, engine, metric = false, now = Date.now()) {
  const c = store.config, out = { processes: [], displays: [] };
  const all = (c.graphics ?? []).filter(isFermenterVessel);
  if (!all.length) return out;
  const taken = new Set([...(c.elements ?? []), ...(c.graphics ?? [])].map(e => String(e.name ?? '').toLowerCase()));
  let changed = false, elsChanged = false;
  const elements = [...(c.elements ?? [])];
  const right = tab => Math.max(40, ...[...elements, ...(c.graphics ?? [])].filter(e => e.workspace === tab).map(e => (box(e)?.x ?? 0) + (box(e)?.w ?? 0)));
  for (const g of all) {
    const n = fermProcName(g);
    try {
      const mine = engine.exists(n) && isMadeFermProc(engine.read(n));
      if (!engine.exists(n) || (mine && (engine.check(engine.read(n)).errors.length || engine.read(n).replace(/\r\n/g, '\n') === fermProcTextV1(g)))) {
        const text = fermProcText(g);
        if (!engine.check(text).errors.length) { engine.write(n, text); out.processes.push(n); }
      }
    } catch { }
    // its Status Process Widget's own Process (OakBarn Brewery, 2026-12-23: "WE need the User to set the Status"; "That might need to be a
    // Process Widget On the Fermentor Page"): one line, made once, one the brewer changed is never written over
    const sn = fermStatusProcName(g);
    try { if (!engine.exists(sn)) { const t = fermStatusProcText(g); if (!engine.check(t).errors.length) { engine.write(sn, t); out.processes.push(sn); } } } catch { }
    if (g.fermDisplay || (c.workspaces ?? []).find(w => w.name === g.workspace)?.build) continue;
    const ws = (c.workspaces ?? []).find(w => w.name === g.workspace);
    if (!ws) continue;
    const name = fermDisplayName(g, ws.id, taken); taken.add(name.toLowerCase());
    c.graphics.push({ id: `t_ferm_${String(g.id ?? g.name).replace(/\W/g, '')}`, kind: 'text', workspace: g.workspace, ...fermDisplayPlace(c, g), text: scheduleText(g, now, metric),
      name, label: `${g.label || g.name} schedule`, fontSize: 15, color: '#fafafa', backColor: '#1d3557', labelVisible: false });
    g.fermDisplay = name; out.displays.push(name); changed = true;
    const d = c.graphics[c.graphics.length - 1], ovr = `wgt_OVR_${name.slice(8).replace(/~Schedule/, '~Override')}`;
    if (!taken.has(ovr.toLowerCase())) {
      taken.add(ovr.toLowerCase());
      c.graphics.push({ id: `ovr_ferm_${String(g.id ?? g.name).replace(/\W/g, '')}`, kind: 'override', workspace: g.workspace, name: ovr, label: `Override ${g.label || g.name}`, process: fermProcName(g),
        showWhen: 'wait', x: d.x + d.w + 10, y: d.y, w: 245, h: 50, fontSize: 18, bold: true, color: '#fafafa', backColor: '#c0392b', align: 'Center' });
      out.displays.push(ovr);
    }
  }
  // under its schedule display, once (mark fermStatusW): its face shows the Status, one click asks for a new one
  for (const g of all) {
    const wsS = (c.workspaces ?? []).find(w => w.name === g.workspace);
    if (wsS && !wsS.build && !g.fermStatusW) {
      const base = `wgt_PSW_${String(g.label || g.name).trim().replace(/\s+/g, '~').replace(/[^\w~]/g, '')}~Status${wsS.id ? '_' + wsS.id : ''}`;
      let nm = base; for (let i = 2; taken.has(nm.toLowerCase()); i++) nm = `${base}~${i}`;
      taken.add(nm.toLowerCase());
      const d = (c.graphics ?? []).find(x => x.name === g.fermDisplay), at = d ? { x: d.x, y: d.y + d.h + 10 } : { x: (g.x ?? 0), y: (g.y ?? 0) + (g.h ?? 200) + 30 };
      elements.push({ workspace: g.workspace, name: nm, type: 'processWidget', label: fermStatusLabel(g), process: fermStatusProcName(g), ...at, w: 245, h: 80 });
      g.fermStatusW = nm; out.displays.push(nm); elsChanged = true; changed = true;
    }
  }
  for (const ws of c.workspaces ?? []) {
    if (ws.build || ws.fermAlarm || !all.some(g => g.workspace === ws.name)) continue;
    if (!elements.some(e => e.workspace === ws.name && showsProcessAlarms(e))) {
      const base = `wgt_${ALARM_CLASS_IDS.user}_Fermentors${ws.id ? '_' + ws.id : ''}`;
      let name = base; for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${base}~${i}`;
      taken.add(name.toLowerCase());
      elements.push({ workspace: ws.name, name, type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Fermentors', processAlarms: true, foreColor: '#fafafa', backColor: '#1d3557',
        x: right(ws.name) + 40, y: 60, w: 280, h: 120, string: '', loop: false, sound: c.brewDefaults?.askSound || 'sounds/alarm_beep.wav' });
      out.displays.push(name); elsChanged = true;
    }
    ws.fermAlarm = true; changed = true;
  }
  if (elsChanged) store.saveLayout({ workspaces: c.workspaces, elements, graphics: c.graphics });
  else if (changed) store.saveLayout({ workspaces: c.workspaces, graphics: c.graphics });
  return out;
}
