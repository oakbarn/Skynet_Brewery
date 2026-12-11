// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Lighting a gas burner (OakBarn Brewery, 2026-12-07, Rule 2.75: "Gas Valve opens, Ignition starts if there is ignition, wait 8 second,
// flame, 2 seconds Ignition off, Warning Pop up"; "This must be acknowledged to check the Burner is lit. Do this every time manually or by
// process turned on"): each time a gas burner turns on, by hand, a Process, MQTT or voice, its Igniter (when it has one) turns on with the
// gas. LIGHT_MS later (8 s of flashing bolt, the flame, 2 s more) the Igniter turns off and the burner's Burner Lit Alarm Widget goes
// active, with its sound, until it is acknowledged. Turned off before then: the Igniter goes off and no alarm.
import { isGasBurner } from '../public/flameout.js';

export const LIGHT_MS = 10000;      // the bolt flashes 8 s, then the flame, the Igniter 2 s more

export class BurnerLight {
  constructor({ store, log = () => { }, setTimer = setTimeout, clearTimer = clearTimeout, defaults = () => ({}) }) {
    this.store = store; this.defaults = defaults; this.log = log; this.setTimer = setTimer; this.clearTimer = clearTimer;
    this.on = new Map();       // burner name -> was on
    this.t = new Map();        // burner name -> its timer
    store.on('change', (name, prop, v) => { if (prop === 'state') this.changed(name, v); });
  }
  _set(n, p, v) { try { if (n && this.store.get(n)) this.store.setProp(n, p, v, 'control'); } catch (e) { this.log(`${n}: ${e.message}`); } }
  changed(name, v) {
    const el = this.store.get(name); if (!isGasBurner(el)) return;
    const now = v === true || v === 1 || v === 'true', was = this.on.get(name) === true;
    this.on.set(name, now);
    if (now === was) return;
    this.clearTimer(this.t.get(name)); this.t.delete(name);
    // a Pilot Light is lit all the time: it is not turned on and off here (2026-12-07: "On pilot light": gas valve, 8 s, flame, 10 s, warning)
    const igEl = el.flameIgniter ? this.store.get(el.flameIgniter) : null, pilot = /^pilot/.test(igEl?.igniter ?? '') || /Pilot/.test(`${igEl?.imageOff ?? ''} ${igEl?.imageOn ?? ''}`);      // a Pilot (with Valve Control or no Safety), on a Burner or Stand Alone
    const ig = el.flameIgniter && !pilot ? el.flameIgniter : '';
    if (!now) { if (ig) this._set(ig, 'state', false); return; }
    if (ig) this._set(ig, 'state', true);
    // the Igniter's On Time (OakBarn Brewery, 2026-12-10: "on for 10 seconds (settable)"): its own, else Default settings', else 10 s
    let d = {}; try { d = this.defaults() ?? {}; } catch { }
    const ms = +igEl?.igniterSec > 0 ? +igEl.igniterSec * 1000 : +d.igniterSec > 0 ? +d.igniterSec * 1000 : LIGHT_MS;
    this.t.set(name, this.setTimer(() => {
      this.t.delete(name);
      if (this.on.get(name) !== true) return;
      if (ig) this._set(ig, 'state', false);
      if (el.litAlarm) { this._set(el.litAlarm, 'active', true); this.log(`${el.label || name}: check the burner is lit`); }
    }, ms));
  }
}
