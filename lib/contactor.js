// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The optional Contactor step when a Process turns a heater On (Rule 6.63, OakBarn Brewery 2026-12-31: "It is an additional safety measure in
// the way I have my heaters wired. I have the Manual Wall safety switch that must be on, then a contactor that must be energised"; "Process turns
// it on but it can be clicked"; "Add the optional Contactor step Branch in turning on a electric element").
//   - Which heater (OakBarn Brewery: "in the set up for each element (and a Rims Tube is an Element) if there is a Contactor or Relay Safety in
//     addition to the On/Off of the heater"): each heater's own Properties, "Contactor or Safety Relay" (.safetyContactor). One Contactor may
//     power several heaters. A heater with None, and a brewery with no Contactor, runs every step exactly as before.
//   - On: when a Process turns a heater On, every Contactor that powers it is turned On FIRST (it is already On: nothing happens).
//     A click on the heater never turns a Contactor On (the brewer's own safety step, answered "No, you or a Process switch it").
//   - Off: when a Process turns a heater Off, a Contactor that powers it goes Off too, once no other heater it powers is still On.
//     all_heaters_off, Brew Day Stop and Emergency Off turn every Contactor Off (lib/heatersoff.js).
//   - Turned Off by hand in the middle of a step: Skynet leaves it Off (the brewer decides) and says once in the Process output that the heater
//     has no power; the next time a Process turns that heater On, the Contactor goes On again.
import { isHeaterDevice } from '../public/owntypes.js';

export const isContactor = el => el?.subtype === 'contactor' && (el.type === 'digitalOut' || el.type === 'pwmOut');
// the Contactor that powers this heater (its own pick), as a list; and the heaters a Contactor powers
export const contactorsOf = (elements, heater) => { const h = (elements ?? []).find(e => e.name === heater), c = h?.safetyContactor;
  return c ? (elements ?? []).filter(e => isContactor(e) && e.name === c) : []; };
export const heatersOf = (elements, contactor) => (elements ?? []).filter(e => e.safetyContactor && e.safetyContactor === contactor && isHeaterDevice(e));
// a heater is On: its On / Off, its % above 0, or an older control switched on
export function heaterOn(store, name) {
  const g = p => { try { return store.getProp(name, p); } catch { return undefined; } };
  const el = store.get(name); if (!el) return false;
  if (el.type === 'pwmOut' || el.type === 'analogOut') return Number(g('value')) > 0;
  if (['hysteresis', 'pid', 'dutyCycle', 'deadband'].includes(el.type)) return g('enabled') === true;
  return g('state') === true;
}
const contactorOn = (store, c) => { try { return c.type === 'pwmOut' ? Number(store.getProp(c.name, 'value')) > 0 : store.getProp(c.name, 'state') === true; } catch { return false; } };
const setContactor = (store, c, on) => store.setProp(c.name, c.type === 'pwmOut' ? 'value' : 'state', c.type === 'pwmOut' ? (on ? 100 : 0) : on, 'contactor');

// before a Process sets name.prop: the Contactors to turn On first (when this set turns a heater On). Returns the names turned On.
export function contactorsBefore(store, name, prop, value) {
  const el = store.get(name); if (!el || !isHeaterDevice(el)) return [];
  const on = prop === 'value' ? Number(value) > 0 : (prop === 'state' || prop === 'enabled') ? value === true || value === 1 || /^(on|true)$/i.test(String(value)) : false;
  if (!on) return [];
  const done = [];
  for (const c of contactorsOf(store.config?.elements, el.name)) if (!contactorOn(store, c)) { setContactor(store, c, true); done.push(c.name); }
  return done;
}
// after a Process set name: a Contactor goes Off once none of the heaters it powers is On. Returns the names turned Off.
export function contactorsAfter(store, name) {
  const el = store.get(name); if (!el || !isHeaterDevice(el) || heaterOn(store, el.name)) return [];
  const done = [];
  for (const c of contactorsOf(store.config?.elements, el.name)) {
    const others = heatersOf(store.config?.elements, c.name).filter(h => h.name !== el.name);
    if (contactorOn(store, c) && !others.some(h => heaterOn(store, h.name))) { setContactor(store, c, false); done.push(c.name); }
  }
  return done;
}
// a heater a Process left On whose Contactor is Off (turned Off by hand): the heater has no power
export const unpowered = (store, name) => heaterOn(store, name) && contactorsOf(store.config?.elements, name).some(c => !contactorOn(store, c));
// a Contactor turned Off by hand (or by anything but the Contactor step) while a heater it powers is On: said once, nothing switched back
export function watchContactors(store, { log = () => {} } = {}) {
  store.on('change', (name, prop, v, source) => {
    if (source === 'contactor' || !((prop === 'state' && v === false) || (prop === 'value' && Number(v) === 0))) return;
    const c = store.get(name); if (!isContactor(c)) return;
    for (const h of heatersOf(store.config?.elements, name)) if (heaterOn(store, h.name)) log(`Contactor ${name} is Off while ${h.name} is On: ${h.name} has no power until the Contactor is On again`);
  });
}
