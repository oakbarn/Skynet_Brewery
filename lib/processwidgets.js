// Alarms and the Override in a Process are Widgets, not pop-ups (OakBarn Brewery, 2026-12-05: "Alarms like Hop Warnings are Alarm
// Widgets, not the Red Pop Up. Same true for Override Button. It needs to be a Widget. Red Pop-ups are fine in the Interview and other
// places, but not for something a User could add in a Process himself"; "when translated to a Process, the Hop Warnings become Alarm
// Widgets"; Rules 17.4, 17.20, 2.26).
//
// - The Recipe's hop alerts (start_hop_alerts, hop_alert) turn On every Alarm Widget with "Shows the hop alerts" switched on (a Pre-Hop
//   or User Alarm: they have a text box). Its text is the alert, green behind it for a warning and red for a drop. Two alerts while it
//   is still On become one text, the newest last; a drop keeps the red.
// - A Process's own alarms (OakBarn Brewery, 2026-12-11: "Process alarms should be Alarm Widgets so a User can add his own pictures and
//   sounds"): a plain ask "..." line and the Recipe Steps (recipe_steps) turn On every Alarm Widget with "Shows the Process alarms"
//   switched on, its words as the Text, in the Alarm's own look, picture and sound. Tapping it Off (or Done or Alarm Off by voice) is
//   Done. Two at once wait in turn, oldest first: the next comes On when the first is Off. With no such Alarm on a Tab the Brew Day
//   pop-up shows it, so a Process never waits on something nobody can see.
//   An ask that needs typing or a choice has both (OakBarn Brewery, 2026-12-11: "an Ask could have Both. An Alarm and the Ask"): the
//   Alarm comes On and the pop-up takes the answer; answering it turns the Alarm Off (tapping the Alarm Off only quiets it).
// - Building the Brew Day (☰ Menu > Brew Process) puts a Hop Alerts Alarm and an Override button that shows only while a Process waits
//   on the Brew Day's Tab when that Schema has none yet.
import { cleanLabel, ALARM_CLASS_IDS } from '../public/naming.js';
import { HOPDROP_PIC } from './store.js';
import { hotSideTab, panelOf, freePlace } from './brewpanel.js';

// the Pre-Hop warning (OakBarn Brewery, 2026-12-11: "Skynet_Westminster_Chime_Short.mp3 (14 s) for the pre hop warning and make the wait
// that long"): its own sound, and it is On that long, then Off by itself; it never holds anything. A drop keeps the Alarm's own sound.
export const PREHOP_WARN_SOUND = 'sounds/Skynet/Songs/Skynet_Westminster_Chime_Short.mp3';
export const PREHOP_WARN_MS = 14000;
export const HOP_ALERT_LOOK = { warn: { fore: '#fafafa', back: '#1d5e2a' }, drop: { fore: '#fafafa', back: '#8f1d17' } };
// The Hop Drop Alarm (OakBarn Brewery, 2026-12-20: "Since the Hop Drop Alarms are sort of a Skynet Thing, they could be their own
// subclass because the user ... has little interaction with the Basic Hop Drop Alarm creation and the whole Hop Alarm Process which is
// behind the curtain"; Rule 7.12): Skynet makes it, its Kind is always Hop, and it always shows the hop alerts. It starts with the Skynet
// picture; each alert can show its own picture, picked on the Recipe's Drops tab beside the Browser Voice and Audio File ticks ("The
// Picture change can take place where the Voice is set now"). A drop plays the Sound before each hop alert setting (set in the
// interview: "The sound is already done"), else the Alarm's own sound.
export const isHopDrop = e => e?.type === 'alarm' && e.alarmClass === 'hopdrop';
// an Alarm that can show the hop alerts: it has a text box (a Hop Drop, Pre-Hop or User Alarm, Rule 7.21)
export const canShowHopAlerts = e => e?.type === 'alarm' && (e.alarmClass === 'hopdrop' || e.alarmClass === 'prehop' || e.alarmClass === 'user');
export const showsHopAlerts = e => isHopDrop(e) || (canShowHopAlerts(e) && e.recipeAlerts === true);

// one hop alert to its Alarm Widgets; returns the names of the Alarms that show it (none: nothing on a Tab shows it)
export function hopAlertToAlarms(store, a, defaults = {}, warnMs = PREHOP_WARN_MS) {
  const names = [];
  for (const e of store.config.elements ?? []) {
    if (!showsHopAlerts(e)) continue;
    const r = store.rt.get(e.name); if (!r) continue;
    const drop = a.kind === 'drop', was = r.active && r._hopAlert;
    const text = was && r.string ? `${r.string}\n${a.text}` : a.text;
    try {
      store.setProp(e.name, 'string', text, 'hop');
      if (!was || drop) {
        const look = HOP_ALERT_LOOK[drop ? 'drop' : 'warn'];
        store.setProp(e.name, 'forecolor', look.fore, 'hop'); store.setProp(e.name, 'backcolor', look.back, 'hop');
      }
      // a Hop Drop Alarm: this alert's own picture (Drops tab), else its Skynet picture; a second alert with no picture keeps the first's
      if (isHopDrop(e) && (!was || a.picture)) store.setProp(e.name, 'backpath', a.picture || e.backpath || HOPDROP_PIC, 'hop');
      r._hopAlert = true;
      const dropSound = isHopDrop(e) ? String(defaults.hopAlertSound || '').trim() || e.sound || '' : e.sound ?? '';
      if (drop) { r._hopDrop = true; clearTimeout(r._hopWarnOff); store.setProp(e.name, 'sound', dropSound, 'hop'); }
      else if (!r._hopDrop) {
        store.setProp(e.name, 'sound', String(defaults.preHopSound || '').trim() || PREHOP_WARN_SOUND, 'hop');
        clearTimeout(r._hopWarnOff);
        const name = e.name;
        r._hopWarnOff = setTimeout(() => { const x = store.rt.get(name); if (x?.active && x._hopAlert && !x._hopDrop) try { store.setProp(name, 'active', false, 'hop'); } catch { /* gone */ } }, warnMs);
        r._hopWarnOff.unref?.();
      }
      store.setProp(e.name, 'active', true, 'hop');
      names.push(e.name);
    } catch { /* an Alarm that will not take it is left as it is */ }
  }
  return names;
}
// tapped Off: the next hop alert starts a new text
export function hopAlarmOff(store, name) { const r = store.rt.get(name); if (r) { r._hopAlert = false; r._hopDrop = false; clearTimeout(r._hopWarnOff); } }

export const showsProcessAlarms = e => canShowHopAlerts(e) && !isHopDrop(e) && e.processAlarms === true;      // a Hop Drop Alarm shows hop alerts only
export const ASK_ALARM_TAIL = 'Tap the Alarm when it is done.';
export const ASK_BOTH_TAIL = 'Answer it in the pop-up.';
const askText = ask => `${String(ask.label).replace(/\n?Press Done when it is done\.\s*$/, '')}\n${ask.both && !ask.good ? ASK_BOTH_TAIL : ASK_ALARM_TAIL}`;
const showAsk = (store, name, ask) => {
  store.setProp(name, 'string', askText(ask), 'process');
  store.setProp(name, 'active', true, 'process');
};
// a Process alarm (a plain ask or a Recipe Step) to its Alarm Widgets; returns the names of the Alarms that show it (none: no Alarm
// on a Tab shows it). An Alarm already showing one keeps it; this one waits its turn.
export function askToAlarms(store, ask) {
  const names = [];
  for (const e of store.config.elements ?? []) {
    if (!showsProcessAlarms(e)) continue;
    const r = store.rt.get(e.name); if (!r) continue;
    try {
      r._asks = (r._asks ?? []).filter(a => !a.done);
      r._asks.push(ask);
      if (r._asks.length === 1) showAsk(store, e.name, ask);
      names.push(e.name);
    } catch { /* an Alarm that will not take it is left as it is */ }
  }
  return names;
}
// tapped Off while it showed this ask: Done. An ask with an answer box or choices (both) is answered only in its pop-up; a blue note (good) either way.
export function askAnswered(store, ask) {
  return (!ask.both || ask.good) && (ask.alarms ?? []).some(n => { const r = store.rt.get(n); return r && r._asks?.[0] === ask && !r.active; });
}
// the ask is over (Done any way, or its Process stopped): off its Alarms; the next one waiting comes On
export function askAlarmsOff(store, ask) {
  for (const n of ask.alarms ?? []) {
    const r = store.rt.get(n); if (!r?._asks) continue;
    const first = r._asks[0] === ask;
    r._asks = r._asks.filter(a => a !== ask && !a.done);
    if (!first) continue;
    try {
      if (r._asks.length) showAsk(store, n, r._asks[0]);
      else { if (r.active) store.setProp(n, 'active', false, 'process'); store.setProp(n, 'string', '', 'process'); }
    } catch { /* gone */ }
  }
}

// the Tab of the Brew Day: the Tab of the first Device or Widget picked for a job, else the Tab of the Hot Side vessels (OakBarn
// Brewery, 2027-01-01, his One Pot with no probe or heater: the first Tab in the list was taken, a hidden one, so the Brew Day's
// Widgets were not on his Brew House), else the first Tab that is not hidden
export function brewTab(config, picks = {}) {
  const els = new Map((config.elements ?? []).map(e => [e.name, e]));
  for (const n of Object.values(picks)) { const ws = els.get(n)?.workspace; if (ws) return ws; }
  return hotSideTab(config);
}
const tabId = (config, ws) => (config.workspaces ?? []).find(w => w.name === ws)?.id || '';
const wgtName = (type, label, id, taken) => {
  const base = `wgt_${type}_${cleanLabel(label).replace(/ /g, '~')}${id ? '_' + id : ''}`;
  let n = base, i = 2; while (taken.has(n)) n = `${base}~${i++}`;
  return n;
};
// the Widgets a Brew Day needs that the Schema does not have yet: { elements, graphics, added }
export function brewWidgets(config, picks = {}, defaults = {}) {
  const elements = [...(config.elements ?? [])], graphics = [...(config.graphics ?? [])], added = [];
  const ws = brewTab(config, picks); if (!ws) return { elements, graphics, added };
  const id = tabId(config, ws), taken = new Set([...elements.map(e => e.name), ...graphics.map(g => g.name).filter(Boolean)]);
  // with the Brew Day panel down the left (lib/brewpanel.js): the Alarms on the free right side and the blue Override under the Step
  // timer, as in the 3 Vessel sample (Rule 16.19: "The red Override should be used sparingly")
  const panel = panelOf({ ...config, elements, graphics }, ws), onWs = () => [...elements, ...graphics].filter(e => e?.workspace === ws);
  const spot = (w, h, x, y) => panel ? freePlace(config, ws, w, h, onWs()) : { x, y };
  if (!elements.some(showsHopAlerts)) {
    const name = wgtName(ALARM_CLASS_IDS.hopdrop, 'Hop Alerts', id, taken); taken.add(name);
    elements.push({ workspace: ws, name, type: 'alarm', alarmClass: 'hopdrop', kind: 'hop', label: 'Hop Alerts', recipeAlerts: true,
      ...spot(240, 120, 390, 400), w: 240, h: 120, string: '', background: '1', backpath: HOPDROP_PIC, loop: false, sound: defaults.hopAlertSound || 'sounds/alarm_beep.wav' });
    added.push(name);
  }
  // the Fermentors Alarm on a Fermentor Tab does not count (a build with fermentors has it, and it shows the Process alarms too: it took
  // the Brew Day Alarm's place, so the Brew Day's asks were only on the Fermentor Tab; found 2027-01-01)
  const fermOnly = t => t !== ws && (graphics.some(g => g?.kind === 'vessel' && g.workspace === t && /ferment/i.test(String(g.vtype ?? '')))
    || elements.some(e => e?.workspace === t && e.type === 'fermentor')) && !graphics.some(g => g?.kind === 'vessel' && g.workspace === t && g.vesselType !== 'bfit' && !/ferment/i.test(String(g.vtype ?? '')));
  if (!elements.some(e => showsProcessAlarms(e) && !fermOnly(e.workspace))) {
    const name = wgtName(ALARM_CLASS_IDS.user, 'Brew Day', id, taken); taken.add(name);
    elements.push({ workspace: ws, name, type: 'alarm', alarmClass: 'user', kind: 'brewflow', label: 'Brew Day', processAlarms: true, foreColor: '#fafafa', backColor: '#1f4e79',
      ...spot(280, 120, 640, 400), w: 280, h: 120, string: '', loop: false, sound: defaults.askSound || 'sounds/alarm_beep.wav' });
    added.push(name);
  }
  if (!graphics.some(g => g?.kind === 'override' && !String(g.process ?? '').trim() && g.showWhen === 'wait')) {
    const name = wgtName('OVR', 'Override', id, taken), st = panel && elements.find(e => e.name === panel.stepTimer);
    graphics.push({ id: 'ovr_' + Math.random().toString(36).slice(2, 10), kind: 'override', workspace: ws, name, label: 'Override', process: '',
      showWhen: 'wait', ...(st ? { x: 137, y: +st.y + 136 } : { x: 130, y: 330 }), w: 245, h: 60, fontSize: 20, bold: true, color: '#fafafa', backColor: st ? '#2e86de' : '#c0392b', align: 'Center' });
    added.push(name);
  }
  return { elements, graphics, added };
}

// A Hop Alarm made before the Hop Drop Alarm (2026-12-20) becomes one, once per Schema (when the Brain starts and when a Schema or a
// sample is loaded): a Basic, User or Pre-Hop Alarm whose Kind is Hop, or that shows the hop alerts, and that does not show the Process
// alarms (that one stays as it is, so no Process alarm is lost). Its name, place, size, sound, timer and Alarm Chain stay; a User Alarm
// keeps its own picture as its Hop Drop picture; the rest get the Skynet picture. The Schema is marked (hopDropAlarms) so a later
// Alarm is never changed behind the user's back. Returns the names changed.
// what only another subclass has (its other pictures, bell, colors, Set Graphic, Play Time, Pre-Hop link) goes; the rest stays
const NOT_HOPDROP = ['backpath_2', 'backpath_3', 'bell', 'setGraphic', 'foreColor', 'backColor', 'playTime', 'hopAlarm', 'before', 'processAlarms', 'activeText', 'idleText'];
export function toHopDrop(e) {
  const own = e.alarmClass === 'user' && e.backpath ? e.backpath : '';
  for (const k of NOT_HOPDROP) delete e[k];
  Object.assign(e, { alarmClass: 'hopdrop', kind: 'hop', recipeAlerts: true, string: '', background: '1', backpath: own || HOPDROP_PIC });
  if (!e.w || !e.h) Object.assign(e, { w: 240, h: 120 });
  return e;
}
export function catchUpHopDrop(store) {
  const c = store.config; if (c.hopDropAlarms) return [];
  const done = [];
  for (const e of c.elements ?? []) {
    if (e?.type !== 'alarm' || !['basic', 'user', 'prehop'].includes(e.alarmClass) || e.processAlarms === true) continue;
    if (e.kind === 'hop' || (canShowHopAlerts(e) && e.recipeAlerts === true)) { toHopDrop(e); done.push(e.name); }
  }
  c.hopDropAlarms = true;
  if (done.length) store.saveLayout({ elements: c.elements }); else store.writeConfig();
  return done;
}
