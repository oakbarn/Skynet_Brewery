// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Lighting a gas burner (OakBarn Brewery, 2026-12-07, Rule 2.75: "Gas Valve opens, Ignition starts if there is ignition, wait 8 second,
// flame, 2 seconds Ignition off, Warning Pop up"; "This must be acknowledged to check the Burner is lit. Do this every time manually or by
// process turned on"): each time a gas burner turns on, by hand, a Process, MQTT or voice, its Igniter (when it has one) turns on with the
// gas. LIGHT_MS later (8 s of flashing bolt, the flame, 2 s more) the Igniter turns off and the burner's Burner Lit Alarm Widget goes
// active, with its sound, until it is acknowledged. Turned off before then: the Igniter goes off and no alarm.
import { isGasBurner } from '../public/flameout.js';

export const LIGHT_MS = 10000;      // the bolt flashes 8 s, then the flame, the Igniter 2 s more

// The Gas Burner (Rule 6.49): only an Electronic igniter is sparked (a Pilot stays lit, Hand Lit and Integrated have no Igniter here). In
// Hysteresis or Duty Cycle the Brain itself shuts and opens the gas, so the igniter sparks again at EVERY opening (a relight); the Burner
// Lit Alarm only asks at the first lighting after the burner is turned On.
import { isMethodDevice, heatMethodKey } from '../public/heatmethod.js';
import { isElectronic, isIntegratedBurner } from '../public/gasburner.js';

export class BurnerLight {
  constructor({ store, log = () => { }, setTimer = setTimeout, clearTimer = clearTimeout, defaults = () => ({}) }) {
    this.store = store; this.defaults = defaults; this.log = log; this.setTimer = setTimer; this.clearTimer = clearTimer;
    this.on = new Map();       // burner name -> its gas was open
    this.lit = new Map();      // burner name -> lit once since it was turned On (the Burner Lit Alarm asked)
    this.t = new Map();        // burner name -> its timer
    this.seen = new Map();     // 'name.prop' -> the last state / output / method it changed to
    store.on('change', (name, prop, v) => { if (prop === 'state' || prop === 'output' || prop === 'method') { this.seen.set(`${name}.${prop}`, v); this.changed(name); } });
  }
  _set(n, p, v) { try { if (n && this.store.get(n)) this.store.setProp(n, p, v, 'control'); } catch (e) { this.log(`${n}: ${e.message}`); } }
  _get(n, p) { const k = `${n}.${p}`; if (this.seen.has(k)) return this.seen.get(k); try { return this.store.getProp?.(n, p); } catch { return undefined; } }
  // is the gas open now? Direct: while On; Hysteresis or Duty Cycle: while On and its pin is on
  _open(el) {
    const st = this._get(el.name, 'state'); if (!(st === true || st === 1 || st === 'true')) return false;
    if (!isMethodDevice(el) || (heatMethodKey(this._get(el.name, 'method') ?? el.heatMethod) ?? 'onoff') === 'onoff') return true;
    return !!this._get(el.name, 'output');
  }
  changed(name) {
    const el = this.store.get(name); if (!isGasBurner(el)) return;
    const st = this._get(name, 'state'), isOn = st === true || st === 1 || st === 'true';
    if (!isOn) this.lit.delete(name);
    const now = this._open(el), was = this.on.get(name) === true;
    this.on.set(name, now);
    if (now === was) return;
    this.clearTimer(this.t.get(name)); this.t.delete(name);
    const igEl = el.flameIgniter ? this.store.get(el.flameIgniter) : null;
    // a Pilot Light is lit all the time: it is not turned on and off here (2026-12-07: "On pilot light": gas valve, 8 s, flame, 10 s, warning)
    const pilot = /^pilot/.test(igEl?.igniter ?? '') || /Pilot/.test(`${igEl?.imageOff ?? ''} ${igEl?.imageOn ?? ''}`);
    const spark = !isIntegratedBurner(el) && (el.ignition ? isElectronic(el) : true) && !pilot;      // only an Electronic igniter (Rule 6.49)
    const ig = el.flameIgniter && spark ? el.flameIgniter : '';
    if (!now) { if (ig) this._set(ig, 'state', false); return; }
    if (ig) this._set(ig, 'state', true);
    const first = !this.lit.get(name); this.lit.set(name, true);
    if (!first) this.log(`${el.label || name}: relit (the gas opened again)`);
    // the Igniter's On Time (OakBarn Brewery, 2026-12-10: "on for 10 seconds (settable)"): its own, else Default settings', else 10 s
    let d = {}; try { d = this.defaults() ?? {}; } catch { }
    const ms = +igEl?.igniterSec > 0 ? +igEl.igniterSec * 1000 : +d.igniterSec > 0 ? +d.igniterSec * 1000 : LIGHT_MS;
    this.t.set(name, this.setTimer(() => {
      this.t.delete(name);
      if (this.on.get(name) !== true) return;
      if (ig) this._set(ig, 'state', false);
      if (first && el.litAlarm) { this._set(el.litAlarm, 'active', true); this.log(`${el.label || name}: check the burner is lit`); }
    }, ms));
  }
}
