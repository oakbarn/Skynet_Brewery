// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Bundle or Chimera (OakBarn Brewery, 2026-12-20, Rule 1.12a): a group of parts that move and act as one is named by what is in it.
//   "maybe Bundled can mean something like a Gas Burner where it is bundle of two devices with no widgets. A chillers with all of its
//   fittings and Hoses but not Device would be a Bundle, add a Device like a Pump and it is a Chimera"
//   "there is a Base Widget:Vessel that forms the base of the Chimera Vessel or is a Stand Alone Pot with no fittings. And it could also be
//   the base for a Bundled Vessel where there are only IPs, Fittings and Manual Widgets attached"
// (empty) = the base by itself, nothing joined to it: a plain Widget, no Group Type ("the Widget:Vessel is just a regular sub class widget")
// Bundle  = only one kind: only Devices, or only Widgets (IPs, fittings, hoses, Manual Widgets)
// Chimera = Devices and Widgets together
// It is never set by hand: it follows the parts, so adding a Pump to a Bundle makes it a Chimera, and taking it off makes it a Bundle again.
import { isDevice } from './naming.js';

export const GROUP_TYPES = ['Bundle', 'Chimera'];
// counts: { devices, widgets } of the parts joined to the base; base: 'widget' (a vessel or chiller picture), 'device' or none
export function groupKind({ devices = 0, widgets = 0 } = {}, base) {
  const d = devices + (base === 'device' ? 1 : 0), w = widgets + (base === 'widget' ? 1 : 0);
  if (!devices && !widgets) return '';
  return d && w ? 'Chimera' : 'Bundle';
}
// the parts of one vessel (or other picture with IPs) g in cfg { elements, graphics }: the Devices and Widgets built into it
// (integratedIn), its IPs, the fittings joined to its ports and their IPs and End Caps
export function groupParts(g, cfg) {
  const els = (cfg?.elements ?? []).filter(e => g?.id && e.integratedIn === g.id);
  const gs = cfg?.graphics ?? [], ips = gs.filter(x => x.kind === 'ip' && x.attachTo === g?.id);
  const fits = gs.filter(x => x.kind === 'vessel' && x.vesselType === 'bfit' && x.onVessel === g?.id);
  const fitIps = gs.filter(x => x.kind === 'ip' && fits.some(f => f.id === x.attachTo));
  return { devices: els.filter(isDevice), widgets: [...els.filter(e => !isDevice(e)), ...ips, ...fits, ...fitIps] };
}
// "Bundle" | "Chimera" | "" (a plain Widget) for a vessel or a Tab_Fitting on a Tab (its .groupType)
export function groupTypeOf(g, cfg) {
  const p = groupParts(g, cfg);
  return groupKind({ devices: p.devices.length, widgets: p.widgets.length }, 'widget');
}
// a Chiller Template's pieces { elements, graphics }: a Chimera when a Device (a Sump Pump on a Port) is with it, else a Bundle
export const piecesKind = b => groupKind({ devices: (b?.elements ?? []).filter(isDevice).length, widgets: (b?.graphics ?? []).length + (b?.elements ?? []).filter(e => !isDevice(e)).length }, 'widget');
// the word on a switch or a heading: Bundled / Chimera
export const groupWord = t => t === 'Chimera' ? 'Chimera' : 'Bundled';
