// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// Fixed or Movable floats (OakBarn Brewery, 2026-12-24: "A float can be on a vessel or movable. It could have an Attribute of Movable or
// Fixed, and if fixed, the vessel"). Rule 6.59, Help 266. Shared by the Panel, the Brain and the BruControl Importer.
// A float is a Digital Input that is a Float / level switch (Type ID Float, or float / level in its name). Fixed (the default): it stays on
// one vessel, .floatVessel = that vessel's id; a float built into a vessel (.integratedIn) is always Fixed on that vessel. Movable
// (.floatMount = 'movable'): moved by hand from vessel to vessel, on no vessel, so Brew Day asks a person to put it in place first.
export const FLOAT_MOUNTS = [['fixed', 'Fixed (it stays on one vessel)'], ['movable', 'Movable (you move it by hand)']];
export const FLOAT_MOUNT_TIP = 'Fixed: the float stays on one vessel. Pick that vessel. Movable: you move the float by hand from vessel to vessel, so before a Process uses it, Brew Day asks you to put it in place.';
export const FLOAT_VESSEL_TIP = 'The vessel this float is on.';
export const FLOAT_BUILT_IN_TIP = 'This float is built into its vessel, so it is always Fixed on it.';
const words = e => `${e?.name ?? ''} ${e?.label ?? ''} ${e?.bru?.name ?? ''} ${e?.bru?.display ?? ''}`.replace(/[_~.@-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
export const isFloat = e => e?.type === 'digitalIn' && e.mode !== 'counter' && (e.typeCode === 'Float' || /\b(float|level)\b/i.test(words(e)));
// 'fixed' or 'movable'; a float with nothing set is Fixed, and so is a built-in one whatever it says
export const floatMount = e => e?.integratedIn ? 'fixed' : e?.floatMount === 'movable' ? 'movable' : 'fixed';
export const isMovableFloat = e => isFloat(e) && floatMount(e) === 'movable';
// the id of the vessel a Fixed float is on ('' when none is picked, or when it is Movable)
export const floatVesselId = e => !isFloat(e) || floatMount(e) !== 'fixed' ? '' : String(e.integratedIn || e.floatVessel || '');
// the vessels a Fixed float can be on: every vessel on every Tab (not a fitting, a stove top or an ice can), as [id, Label]
export const floatVesselChoices = graphics => (graphics || []).filter(g => g?.kind === 'vessel' && !g.attachTo && (g.vesselType || 'vessel') === 'vessel')
  .map(g => [g.id, String(g.label || g.name || g.id)]);
// the words Brew Day uses when it asks for a Movable float to be put in place
export const floatPlaceAsk = (name, where) => `Put the float ${name} in ${where}. You are responsible for making sure it is in the right place, and that it is safe. Press Done when it is in.`;
// the fly sparge pump restart delay (OakBarn Brewery, 2026-12-29: "If you used a normally open to stop a pump, there would need to be a
// delay (set by user but at least 30 sec so the pump does not constantly cycle) and then pump back on"; "maybe 15 seconds min then"): once
// the mash tun float has stopped the sparge pump, the pump starts again only after the float has been clear this many seconds. Set on
// the float (.floatRestart); empty = 30, below 15 = 15. The same for a Normally Open and a Normally Closed float (Contact, read the same).
export const FLOAT_RESTART = { def: 30, min: 15 };
export const FLOAT_RESTART_TIP = 'When this float stops a pump in a fly sparge, the pump starts again only after the float has been clear this many seconds, so it does not keep switching on and off. At least 15; empty: 30.';
export const floatRestartSec = e => { const n = Number(e?.floatRestart); return e?.floatRestart === '' || e?.floatRestart == null || !Number.isFinite(n) ? FLOAT_RESTART.def : Math.max(FLOAT_RESTART.min, Math.round(n)); };
