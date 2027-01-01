// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Brew Day panel of a brewery the Setup Interview built (OakBarn Brewery, 2027-01-01, his One Pot Brew House: "No standard Brew
// Day Process widgets on the left"; Rule 16.19). The samples ship the step panel down the left of their Brew House, run by their own
// BrewDay_Flow. A brewery the Setup Interview builds runs on the Brew Day Processes of ☰ Menu > Brew Process (Brew_1_PreBrew ...), and
// had no panel at all, for every Brewer Type. Now Build the Brew Day puts the same panel on the Brew Day's Tab, once, when that Tab
// has none:
//   - the Step text (what to do now), the Next bar (which step of the Brew Day), the Name of Brew (the Recipe name),
//   - the Step timer (the Mash and Boil timer when no timer is picked for those jobs, so the hop alerts run on it),
//   - Start Brew Day / Stop (all off) / New Brew Day, then the Brew day timer.
// Start Brew Day runs Brew_Day_Start: the Brew day timer, then the first Brew Day Process, and it stays on until the last one ends.
// Stop (all off) runs Brew_Day_Stop, New Brew Day runs Brew_Day_New (pick_recipe, everything off, then Start again). Skynet makes
// those three each time the Brew Day is built; one the brewer changed (no "Made by Skynet for the Brew Day panel" line) is kept.
// Each Brew Day Process gets the lines that fill the panel: the Next bar at its start, the Step text at each of its steps, the Name of
// Brew after the Recipe is checked. Nothing here waits on a probe, so a brewery with nothing Skynet controls runs the same way.
import { isProcessWidget } from '../public/processwidget.js';

export const BREW_START = 'Brew_Day_Start', BREW_STOP = 'Brew_Day_Stop', BREW_NEW = 'Brew_Day_New';
export const PANEL_MARK = '//Made by Skynet for the Brew Day panel';
const SAMPLE_FLOW = 'BrewDay_Flow';
const LEFT_W = 530, GAP = 20;

const box = e => {
  if ([e?.x, e?.y, e?.w, e?.h].every(v => Number.isFinite(Number(v)))) return { x: +e.x, y: +e.y, w: +e.w, h: +e.h };
  // a pipe or hose: the box around its points (an Alarm put over a hose hid it; found 2027-01-01)
  const pts = Array.isArray(e?.points) ? e.points.filter(p => Array.isArray(p) && p.every(Number.isFinite)) : [];
  if (!pts.length) return null;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs) - 6, y = Math.min(...ys) - 6;
  return { x, y, w: Math.max(...xs) + 6 - x, h: Math.max(...ys) + 6 - y };
};
const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const onTab = (c, tab) => [...(c.elements ?? []), ...(c.graphics ?? [])].filter(e => e?.workspace === tab);
const q = s => String(s ?? '').replace(/"/g, "'").replace(/\s+/g, ' ').trim();

// the names of a Tab's panel, by its Tab ID (the same names as the 3 Vessel sample's)
export function panelNames(id) {
  const t = id ? '_' + id : '';
  return { top: `wgt_TXT_Step~Text~Top${t}`, next: `wgt_TXT_Step~Next${t}`, brew: `wgt_TXT_Brew${t}`, stepTimer: `wgt_TMR_Step~timer${t}`,
    start: `wgt_PSW_Start~Brew~Day${t}`, stop: `wgt_PSW_Stop~all~off${t}`, newDay: `wgt_PSW_New~Brew~Day${t}`, dayTimer: `wgt_TMR_Brew~day${t}` };
}

// a Tab that already has a Brew Day panel: a Start Brew Day button (the sample's or this one), or a Step text
export function hasPanel(c, tab) {
  return onTab(c, tab).some(e => (isProcessWidget(e) && [SAMPLE_FLOW, BREW_START].includes(String(e.process ?? '').trim()))
    || /^wgt_TXT_Step~Text~Top(_|$)/.test(String(e.name ?? '')));
}
// the panel this file made on a Tab (its Start Brew Day runs Brew_Day_Start): its names, else null
export function panelOf(c, tab) {
  const start = onTab(c, tab).find(e => isProcessWidget(e) && String(e.process ?? '').trim() === BREW_START && e.brewPanel);
  if (!start) return null;
  const id = (c.workspaces ?? []).find(w => w.name === tab)?.id || '', n = panelNames(id), have = new Set(onTab(c, tab).map(e => e.name));
  return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, have.has(v) ? v : '']));
}

// The Tab of the Brew Day when no job Device tells it: the Tab of the Hot Side vessels, else the first Tab that is not hidden
export function hotSideTab(c) {
  const shown = (c.workspaces ?? []).filter(w => w && !w.hidden && !w.build);
  const v = (c.graphics ?? []).find(g => g?.kind === 'vessel' && g.vesselType !== 'bfit' && !g.attachTo && !/ferment/i.test(String(g.vtype ?? ''))
    && shown.some(w => w.name === g.workspace));
  return v?.workspace ?? shown[0]?.name ?? c.workspaces?.[0]?.name ?? '';
}

// The panel's items, down the left of the Tab like the 3 Vessel sample; under whatever is already on the left, so nothing is covered.
// Returns { elements, graphics, workspaces, added, names }, the config left as it is
export function brewPanel(c, tab) {
  const elements = [...(c.elements ?? [])], graphics = [...(c.graphics ?? [])], workspaces = (c.workspaces ?? []).map(w => ({ ...w }));
  const ws = workspaces.find(w => w.name === tab);
  if (!ws || hasPanel(c, tab)) return { elements, graphics, workspaces, added: [], names: null };
  const n = panelNames(ws.id), taken = new Set([...elements, ...graphics].map(e => e?.name).filter(Boolean));
  if (Object.values(n).some(x => taken.has(x))) return { elements, graphics, workspaces, added: [], names: null };      // its names are used: left as it is
  const left = onTab(c, tab).map(box).filter(b => b && b.x < LEFT_W && b.w > 0 && b.h > 0);
  const y0 = left.length ? Math.max(...left.map(b => b.y + b.h)) + GAP : 0;
  const black = { backColor: '#000000', foreColor: '#fafafa' };
  const timer = { look: 'led', nameFontSize: 22, nameBold: true, backColor: '#fafafa', nameBg: '#fafafa', nameColor: '#111111', valueColor: '#e01b1b' };
  graphics.push(
    { id: `t_step_${ws.id || 'tab'}_bp`, kind: 'text', workspace: tab, x: 0, y: y0, w: 520, h: 320, text: 'Click Start Brew Day to begin.', name: n.top, label: 'Step text',
      fontSize: 24, color: '#fafafa', backColor: '#000000', align: 'Center', labelVisible: false },
    { id: `t_next_${ws.id || 'tab'}_bp`, kind: 'text', workspace: tab, x: 0, y: y0 + 328, w: 520, h: 60, text: 'Not running', name: n.next, label: 'Advance label',
      fontSize: 28, color: '#111111', backColor: '#27ae60', bold: true, align: 'Center', labelVisible: false },
    { id: `t_brew_${ws.id || 'tab'}_bp`, kind: 'text', workspace: tab, x: 0, y: y0 + 396, w: 520, h: 50, text: 'Name of Brew', name: n.brew, label: 'Brew',
      fontSize: 26, bold: true, color: '#fafafa', backColor: '#000000', align: 'Center', labelVisible: false });
  elements.push(
    { workspace: tab, name: n.stepTimer, type: 'timer', x: 0, y: y0 + 532, w: 505, h: 130, label: 'Step timer', timerType: 'countdown', valueFont: { size: 44 }, ...timer },
    { workspace: tab, name: n.start, type: 'processWidget', x: 0, y: y0 + 736, w: 125, h: 80, label: 'Start Brew Day', process: BREW_START, hideRunning: true, brewPanel: true, ...black },
    { workspace: tab, name: n.stop, type: 'processWidget', x: 132, y: y0 + 736, w: 125, h: 80, label: 'Stop (all off)', process: BREW_STOP, ...black },
    { workspace: tab, name: n.newDay, type: 'processWidget', x: 264, y: y0 + 736, w: 125, h: 80, label: 'New Brew Day', process: BREW_NEW, ...black },
    { workspace: tab, name: n.dayTimer, type: 'timer', x: 0, y: y0 + 824, w: 520, h: 190, label: 'Brew day', timerType: 'countup', valueFont: { size: 60 }, ...timer });
  ws.stepPanel = true; ws.newBrewDay = true;      // the sample's catch-ups (lib/steppanel.js, lib/newbrewday.js) leave it alone
  if (+ws.height && y0 + 1014 + GAP > +ws.height) ws.height = y0 + 1014 + GAP;      // the Tab tall enough for it
  return { elements, graphics, workspaces, added: Object.values(n), names: n, y0 };
}

// A free place on a Tab for a Widget of w x h, from its right side down (the Brew Day alarms, beside the panel as in the sample)
export function freePlace(c, tab, w, h, items = onTab(c, tab)) {
  const W = +(c.workspaces ?? []).find(x => x.name === tab)?.width || 1920, taken = items.map(box).filter(Boolean);
  for (let x = W - w - GAP; x >= LEFT_W; x -= 40) for (let y = GAP; y < 1400; y += 20) {
    const b = { x, y, w, h }; if (!taken.some(t => hits(b, t))) return { x, y };
  }
  return { x: W - w - GAP, y: GAP };
}

// The Brew Day Processes with the lines that fill the panel: out = [{ name, text }] in order, titles = each one's step title
export function panelLines(out, n, titles = []) {
  if (!n) return out;
  return out.map(({ name, text }, i) => {
    const lines = String(text).split('\n'), res = [];
    let first = true;
    for (const l of lines) {
      if (first && l.trim() && !l.trim().startsWith('//')) {
        if (n.next) res.push(`${n.next} = "Step ${i + 1} of ${out.length}: ${q(titles[i] || name.replace(/^Brew_\d+_/, '').replace(/_/g, ' '))}"`);
        first = false;
      }
      res.push(l);
      const m = /^\s*step\s+[\d.]+\s+"([^"]*)"\s*$/.exec(l);
      if (m && n.top) res.push(`${n.top} = "${q(m[1])}"`);
      if (/^\s*ask_recipe\s*$/.test(l) && n.brew) res.push(`${n.brew} = skn_rcp_Name`);
    }
    return { name, text: res.join('\n') };
  });
}

const HEAD = ['// Use at YOUR own Risk! Follow Your Own Safety Guidelines. You are Responsible.', '//MIT License Granted for all Scripts and Configurations', '//Copyright © OakBarn Brewery 2026'];
// what Stop (all off) and New Brew Day both do: the Brew Day Processes stopped, everything off, the panel cleared
function offLines(n, brew, alarms) {
  return [`stop "${BREW_START}"`, ...brew.map(b => `stop "${b}"`), 'stop_hop_alerts', 'all_pumps_off', 'all_heaters_off', 'close_all_valves',
    ...(n.stepTimer ? [`stop "${n.stepTimer}"`] : []), ...(n.dayTimer ? [`stop "${n.dayTimer}"`] : []), ...alarms.map(a => `${a} = false`)];
}
// The three Processes of the panel: [{ name, text }]. brew = the Brew Day Process names in order, alarms = the Alarms on its Tab
export function panelProcesses(n, brew, alarms = []) {
  if (!n || !brew.length) return [];
  const running = brew.map(b => `${b}.running`).join(' or ');
  const start = [`//${BREW_START}`, ...HEAD,
    `${PANEL_MARK} (Rule 16.19): Start Brew Day runs it. It starts the Brew Day Processes of ☰ Menu > Brew Process, in order, and stays on`,
    '//until the last one ends. Build the Brew Day again to make it again (a copy you changed without this line is kept).',
    ...(n.top ? [`${n.top} = "The Brew Day is starting."`] : []),
    ...(n.dayTimer ? [`stop "${n.dayTimer}"`, `${n.dayTimer}.countdown = false`, `${n.dayTimer} = 00:00:00`, `start "${n.dayTimer}"`] : []),
    `start ${brew[0]}`, 'sleep 2000', `wait not (${running})`,
    ...(n.dayTimer ? [`stop "${n.dayTimer}"`] : []), ...(n.next ? [`${n.next} = "Not running"`] : []),
    ...(n.top ? [`${n.top} = "The Brew Day is over. Click Start Brew Day for the next one."`] : []), ''].join('\n');
  const stop = [`//${BREW_STOP}`, ...HEAD, `${PANEL_MARK} (Rule 16.19): Stop (all off) runs it. It stops the Brew Day and turns everything off.`,
    ...offLines(n, brew, alarms), ...(n.next ? [`${n.next} = "Stopped"`] : []), ...(n.top ? [`${n.top} = "Stopped. Everything is off."`] : []), ''].join('\n');
  const fresh = [`//${BREW_NEW}`, ...HEAD, `${PANEL_MARK} (Rule 16.19): New Brew Day runs it. The pop-up keeps this Recipe or picks another`,
    '//(✕ = nothing changes). Then the Brew Day running now stops, everything goes off, and the Brew Day starts again at step 1.',
    'pick_recipe', ...offLines(n, brew, alarms), ...(n.stepTimer ? [`${n.stepTimer} = 00:00:00`] : []), `restart "${BREW_START}"`, ''].join('\n');
  return [{ name: BREW_START, text: start }, { name: BREW_STOP, text: stop }, { name: BREW_NEW, text: fresh }];
}
// a panel Process Skynet may write: none yet, or one still carrying its mark
export const mayWrite = (engine, name) => !engine.exists(name) || engine.read(name).split('\n').some(l => l.startsWith(PANEL_MARK));

