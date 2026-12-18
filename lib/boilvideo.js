// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The boil videos (OakBarn Brewery, 2026-12-18: "I want the ein zwei g'suffa mp4 to play at the start of boil taking most of the
// screen"; "And again at the end of the Boil"; Rule 7.28). A Video Widget with "Play at the start of the boil" or "Play at the end of
// the boil" On is played by the Brain, the same way it runs the hop alerts by itself (Skynet back house):
//   - the START of the boil: a Process starts the boil timer (start_hop_alerts on a timer, skn_Boil_Timer, or the Brew Process's
//     Boil timer pick). Nothing to add to a Process, so it works for every Schema and in Manual mode too.
//   - the END of the boil: that timer runs out (a countdown reaches 0; a timer that counts up reaches the boil time). A Process that
//     stops the boil early (Stop (all off), New Brew Day) plays nothing.
// Every Tab with a Start Brew Day button gets Skynet's "Ein, zwei, g'suffa" boil video once (addBoilVideo), so an update brings it to
// a Schema already loaded without loading the sample again. The Tab is marked (boilVideo): a boil video the brewer deleted is not put back.
import { isProcessWidget } from '../public/processwidget.js';
import { isVideo, playsAtBoil, SKYNET_BOIL_VIDEO, VIDEO_TYPE } from '../public/videowidget.js';
import { isBrewTimer, brewTimerName } from './brewtimers.js';
import { newBrewDayPlace } from './newbrewday.js';

const FLOW = 'BrewDay_Flow', NEW = 'BrewDay_New', STOP = 'BrewDay_Stop';
export const BOIL_VIDEO_LABEL = "Ein, zwei, g'suffa";
const SIZE = { w: 142, h: 80 };      // the shape of a wide screen, as tall as the Brew Day buttons beside it

// the Video Widgets that play at this end of the boil ('start' or 'end')
export const boilVideosOf = (config, when) => (config?.elements ?? []).filter(e => playsAtBoil(e, when));

export class BoilVideo {
  // timers: the Skynet Brew Timers (engine.brewTimers); play(names, when, by): sets .play = true on them (server.js)
  constructor({ store, timers = null, clock = () => Date.now(), play }) { Object.assign(this, { store, timers, clock, play }); this.run = null; this.tick = null; }
  _brew(n) { return !!this.timers && isBrewTimer(n) && !this.store.has(n); }
  // the boil started on this timer (none: Skynet's own clock from now, which needs the boil time); perMinute = timer seconds a boil minute
  start({ timer = null, perMinute = 60, boilTime = null, by = '' } = {}) {
    if (timer && this._brew(timer)) timer = brewTimerName(timer);
    // already boiling: start_hop_alerts and the boil timer start moments apart are the same boil. An older one (a Brew Day stopped
    // without stop_hop_alerts, a Restart) is over: this is a new boil.
    if (this.run && (this.clock() - this.run.t0 < 120000 || this.run.timer === (timer || null) && this.left() > 0.5 && this.timerRunning())) return null;
    this.cancel();
    const spm = +perMinute > 0 ? +perMinute : 60;
    this.run = { timer: timer || null, spm, boilTime: Number.isFinite(+boilTime) && +boilTime > 0 ? +boilTime : null, t0: this.clock(), by, seen: false };
    if (!this.run.timer && !this.run.boilTime) this.run = null;      // nothing to tell the end by: the start video still plays
    if (this.run) { this.tick = setInterval(() => this.check(), 500); this.tick.unref?.(); }
    return this.play(boilVideosOf(this.store.config, 'start').map(e => e.name), 'start', by);
  }
  // the boil timer still runs (a Skynet Brew Timer, or a Timer Widget's .running)
  timerRunning() {
    const R = this.run; if (!R?.timer) return true;
    if (this._brew(R.timer)) return this.timers.running?.(R.timer) ?? true;
    return this.store.has(R.timer) ? !!this.store.getProp(R.timer, 'running') : false;
  }
  // seconds left in the boil, or null when it can't be told
  left() {
    const R = this.run; if (!R) return null;
    if (!R.timer) return R.boilTime * 60 - (this.clock() - R.t0) / 1000;
    if (!this._brew(R.timer) && !this.store.has(R.timer)) return null;
    const v = this._brew(R.timer) ? this.timers.value(R.timer) : this.store.getProp(R.timer, 'value');
    const sec = typeof v === 'object' && v !== null && 's' in v ? +v.s : +v || 0;
    const down = this._brew(R.timer) ? true : this.store.getProp(R.timer, 'countdown') !== false;
    if (down) return sec;
    return R.boilTime ? R.boilTime * R.spm - sec : null;
  }
  check() {
    const R = this.run; if (!R) return;
    const left = this.left();
    if (left === null) return;
    if (left > 0.5) { R.seen = true; return; }
    if (R.seen) this.end();      // the timer ran out: the boil is over
  }
  end() {
    const R = this.run; if (!R) return null;
    this.cancel();
    return this.play(boilVideosOf(this.store.config, 'end').map(e => e.name), 'end', R.by);
  }
  // a Process stopped the hop alerts (the Boil Done step, or Stop (all off) / New Brew Day): the end video plays only when the timer
  // has run out; stopped with time left, the boil was stopped early and nothing plays
  stopped() {
    const R = this.run; if (!R) return null;
    const left = this.left();
    if (left !== null && left <= 1.5 && R.seen) return this.end();
    this.cancel(); return null;
  }
  cancel() { if (this.tick) clearInterval(this.tick); this.tick = null; this.run = null; }
}

// Skynet's boil video for every Tab with a Start Brew Day button, once. Returns the names of the Video Widgets added.
export function addBoilVideo(store) {
  const c = store.config, out = [];
  const starts = (c.elements ?? []).filter(e => isProcessWidget(e) && String(e.process ?? '').trim() === FLOW);
  let elements = null, marked = false;
  for (const start of starts) {
    const tab = start.workspace, ws = (c.workspaces ?? []).find(w => w.name === tab);
    if (!ws || ws.boilVideo) continue;
    const els = elements ?? (elements = [...c.elements]);
    ws.boilVideo = true; marked = true;
    if (els.some(e => e.workspace === tab && isVideo(e) && playsAtBoil(e))) continue;      // the brewer has one already
    const proc = n => els.find(e => isProcessWidget(e) && e.workspace === tab && String(e.process ?? '').trim() === n);
    const ref = proc(NEW) ?? proc(STOP) ?? start;
    const taken = new Set(els.map(e => e.name)), base = `wgt_VID_Ein~Zwei~Gsuffa${ws.id ? '_' + ws.id : ''}`;
    let name = base, i = 2; while (taken.has(name)) name = `${base}~${i++}`;
    const r = { x: +ref.x || 0, y: +ref.y || 0, w: +ref.w || 125, h: +ref.h || SIZE.h };
    const at = newBrewDayPlace({ ...c, elements: els }, tab, { ...r, w: SIZE.w, h: SIZE.h, x: r.x + r.w - SIZE.w }, ws.width || 1920);
    els.push({ workspace: tab, name, type: VIDEO_TYPE, ...at, label: BOIL_VIDEO_LABEL, hideName: true, path: SKYNET_BOIL_VIDEO,
      boilStart: true, boilEnd: true, bigScreen: true });
    out.push(name);
  }
  if (out.length) store.saveLayout({ workspaces: c.workspaces, elements });
  else if (marked) store.writeConfig();
  return out;
}
