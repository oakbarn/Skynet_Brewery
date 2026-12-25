// Simulation mode. Rule 10.10: its settings are only on the Simulator bar.
// While it is on, every board is replaced by the simulator, so nothing real is switched: the panel, the
// processes, timers and alarms run exactly as on brew day, but heaters, pumps and valves are only pretend.
// Time can run faster (speed), skip ahead by hand, skip to the next thing a process waits for, or
// skip ahead by itself from the Time jumps table ("5 seconds after tm_Mash starts, jump 50 minutes").
import { EventEmitter } from 'node:events';
import { clock } from './simclock.js';
import { cleanName, PIN_OUTPUTS } from './store.js';
import { parseTime, fmtTime } from './values.js';

export const SPEEDS = [1, 2, 5, 10, 20, 25, 30, 60, 120];
// Each time Simulator mode is switched on (the Simulator bar first opens) it starts at 25x with Auto skip on (Fritz, 2026-10-28).
// Hiding or showing the bar changes nothing; a speed or Auto skip sent in the same save wins.
export const START_SPEED = 25;
export const JUMP_WHEN = { process: 'A Process starts', timer: 'A timer starts' };

const num = (v, def, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def; };
const secs = v => { const t = parseTime(String(v ?? '').trim()); return t !== null ? Math.max(0, t) : num(v, 0, 0, 7 * 86400); };

export function cleanSimulation(s = {}) {
  return {
    on: !!s.on,
    speed: num(s.speed, 1, 1, 1000),
    lead: num(s.lead, 5, 0, 600),               // "Skip to next event" stops this many seconds before it
    autoSkip: !!s.autoSkip,                     // skip to the next event by itself after each one
    watch: num(s.watch, 5, 1, 600),             // real seconds to watch after each event before auto skip moves on
    reachWaits: s.reachWaits !== false,         // a wait on a reading (a temperature reaching 152 °F, boil start) is pretended reached (Fritz, 2026-10-27)
    reachAfter: num(s.reachAfter, 60, 1, 7200), // ... after this many clock seconds
    jumps: (Array.isArray(s.jumps) ? s.jumps : []).slice(0, 200).map(j => ({
      on: j.on !== false,
      when: j.when in JUMP_WHEN ? j.when : 'process',
      name: cleanName(String(j.name ?? '')),
      after: num(j.after, 5, 0, 3600),          // real seconds to wait first
      jump: fmtTime(secs(j.jump)),              // how far to jump, hh:mm:ss
      note: String(j.note ?? '').slice(0, 200),
    })).filter(j => j.name),
  };
}

export class Simulation extends EventEmitter {
  constructor({ store, engine, hw }) {
    super();
    this.store = store; this.engine = engine; this.hw = hw;
    this.pending = new Set();       // time jumps waiting for their "after" seconds
    engine.on('started', n => this._trigger('process', n));
    store.on('change', (name, prop, v) => { if (prop === 'running' && v === true && store.get(name)?.type === 'timer') this._trigger('timer', name); });
    clock.on('change', () => this.emit('status'));
    this.auto = { until: 0, seen: 0 };
    this.autoTimer = setInterval(() => this._autoSkip(), 250);
    this.autoTimer.unref?.();
  }

  // Auto skip: let each step run for "watch" real seconds, then skip to "lead" seconds before the next
  // thing that happens by itself. A wait on a button or a temperature is not skipped: press it as usual.
  _autoSkip() {
    const c = this.cfg;
    if (!clock.active || !c.autoSkip) { this.auto = { until: 0, seen: 0 }; return; }
    const realNow = Date.now();
    if (clock.now() < this.auto.until) return;                 // still running up to the event we skipped to
    if (!this.auto.seen) { this.auto.seen = realNow; return; }   // the event happened: watch it for a while
    if (realNow - this.auto.seen < c.watch * 1000) return;
    const lead = c.lead * 1000, now = clock.now();
    const next = this.upcoming().find(e => e.at - lead > now + 1000);
    if (!next) return;                                          // nothing counting down (waiting on a button?)
    this.skip(next.at - lead - now, 'auto skip to just before ' + next.what);
    this.auto = { until: next.at, seen: 0 };
  }

  get cfg() { return cleanSimulation(this.store.config.simulation); }

  // Set the clock from the saved settings (at start-up, before the boards are opened)
  apply() {
    const c = this.cfg;
    if (c.on) { clock.active = true; clock.setSpeed(c.speed); }
    else { this._cancel(); if (clock.active || clock.speed !== 1) clock.reset(); }
  }

  status() { const c = this.cfg; return { ...clock.status(), lead: c.lead, autoSkip: c.autoSkip, watch: c.watch }; }

  // Save new settings. Turning simulation on or off stops every process and turns every output off
  // first, so nothing a pretend brew switched on is ever sent to a real board.
  save(body) {
    const was = this.cfg.on, start = !was && !!body.on;
    const c = cleanSimulation({ ...this.cfg, ...(start ? { speed: START_SPEED, autoSkip: true } : {}), ...body });
    this.store.config.simulation = c;
    // the first switch to Real ends a new Schema's Simulation start (Rule 10.15): from then on it stays as it is left, restarts too
    if (was && !c.on) delete this.store.config.startSim;
    this.store.writeConfig();
    if (c.on !== was) {
      this.engine.stopAll();
      this.allOff();
      this.apply();
      this.hw.restart();
      this.engine.print('simulation', c.on ? 'Simulation mode ON: no real board is switched. Every process was stopped and every output turned off.'
        : 'Simulation mode OFF: real boards are back. Every process was stopped and every output turned off.');
    } else this.apply();
    this.emit('status');
    return c;
  }

  // Rule 10.15 (OakBarn Brewery, 2026-12-25: "always start in simulation mode, with a Blue Pop up to start in Real Mode As the very first
  // step on a Brew Day"; picked A: until it is first switched to Real, restarts stay Real): a new or imported Schema (startSim, set by
  // lib/schemas.js) puts the whole panel in Simulation when it is loaded. boot: at start-up, before the boards are opened (nothing runs yet).
  forNewSchema({ boot = false } = {}) {
    if (!this.store.config.startSim || this.cfg.on) return false;
    if (boot) { this.store.config.simulation = cleanSimulation({ ...this.cfg, speed: START_SPEED, autoSkip: true, on: true }); this.store.writeConfig(); this.apply(); }
    else this.save({ on: true });
    this.engine.print('simulation', 'A new Schema starts in Simulation: nothing real is switched. The Brew Day asks at its first step whether to start in Real mode.');
    return true;
  }
  // The Brew Day's first step (ask_mode, Rule 10.15) picked Real: the panel goes to the Real boards the usual way (every Process stopped,
  // every output off, Rule 10.3), then that Process starts again from its top, where ask_mode now goes straight on.
  async realForBrewDay(name) {
    if (!this.cfg.on) return false;
    this.save({ on: false });
    for (let i = 0; i < 50 && this.engine.running?.has(name); i++) await new Promise(r => setTimeout(r, 100));
    const r = this.engine.start(name, 'Real mode');
    this.engine.print(name, r?.ok === false ? `Not started again in Real mode: ${r.msg ?? ''}` : 'Started again in Real mode: the real boards are switched from now on.');
    return true;
  }

  allOff() {
    for (const el of this.store.list()) {
      try {
        if (el.type === 'digitalOut') this.store.setProp(el.name, 'state', false, 'sim');
        else if (['pwmOut', 'analogOut'].includes(el.type)) this.store.setProp(el.name, 'value', 0, 'sim');
        else if (PIN_OUTPUTS.includes(el.type)) this.store.setProp(el.name, 'enabled', false, 'sim');
      } catch { /* an element without that property */ }
    }
  }

  // Jump the clock ahead (simulation mode only)
  skip(ms, why = '') {
    if (!clock.active) throw new Error('Turn on simulation mode first (the 🔌 Real button beside ☰ Menu)');
    ms = Math.round(Number(ms) || 0);
    if (ms <= 0) throw new Error('Nothing to skip');
    clock.jump(ms);
    this.engine.print('simulation', `Skipped ahead ${fmtTime(ms / 1000)}${why ? ' - ' + why : ''}`);
    return ms;
  }

  // What happens next by itself: a process sleep ending, a process waiting on a timer, a countdown timer running out
  upcoming() {
    const now = clock.now(), out = this.engine.upcoming(now);
    for (const el of this.store.list('timer')) {
      const r = this.store.rt.get(el.name);
      if (r?.running && r.type === 'countdown' && r.value?.s > 0) out.push({ at: now + r.value.s * 1000, what: `timer "${el.name}" reaches 00:00:00` });
    }
    return out.filter(e => e.at > now).sort((a, b) => a.at - b.at).map(e => ({ ...e, in: Math.round((e.at - now) / 1000) }));
  }

  // Skip to a few seconds ("lead") before the next thing that happens by itself
  skipToNext() {
    const lead = this.cfg.lead * 1000, now = clock.now();
    const next = this.upcoming().find(e => e.at - lead > now + 500);
    if (!next) {
      const soon = this.upcoming()[0];
      throw new Error(soon ? `The next event (${soon.what}) is only ${soon.in} seconds away` : 'Nothing is counting down: no process is sleeping or waiting on a timer, and no countdown timer is running');
    }
    return { skipped: this.skip(next.at - lead - now, 'to just before ' + next.what), next: next.what };
  }

  _trigger(kind, name) {
    if (!clock.active) return;
    for (const j of this.cfg.jumps) {
      if (!j.on || j.when !== kind || j.name.toLowerCase() !== cleanName(name).toLowerCase()) continue;
      const ms = secs(j.jump) * 1000;
      if (!ms) continue;
      const t = setTimeout(() => {
        this.pending.delete(t);
        if (clock.active) try { this.skip(ms, `${JUMP_WHEN[kind].toLowerCase().replace('a ', '')} "${j.name}" + ${j.after} s (Time jumps table)`); } catch { }
      }, j.after * 1000);
      this.pending.add(t);
    }
  }

  _cancel() { for (const t of this.pending) clearTimeout(t); this.pending.clear(); }
}
