// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Brew Day Advance switch becomes a Lighted Button, Style Lamp only (OakBarn Brewery, 2026-12-18: "In the 3 vessel sample,
// replace the advance switch with a lighted Button style Lamp"; Rule 1.20). The samples ship it that way; a Schema saved before
// (his own "Three Vessel Brewery") gets it once, when the Brain starts and when a Schema or a sample is loaded. Only the Advance
// switch exactly as Skynet shipped it is changed (a plain Switch labelled Advance with GO / ▶ CLICK); its name stays
// wgt_SW_Advance_<Tab> so BrewDay_Flow and looper_Advance_Switch still find it. It keeps its place: the lamp is centered where
// the switch was.
export const ADVANCE_LAMP_SIZE = 60;
const isShippedAdvance = e => e?.type === 'switch' && /^wgt_SW_Advance_/.test(String(e.name ?? '')) && !e.boolStyle
  && e.label === 'Advance' && e.onText === 'GO' && e.offText === '▶ CLICK';

// one element, changed in place
export function toAdvanceLamp(e) {
  const s = ADVANCE_LAMP_SIZE, w = +e.w || s, h = +e.h || s;
  Object.assign(e, { boolStyle: 'lighted', lightedStyle: 'lamp', hideName: true, x: Math.round((+e.x || 0) + (w - s) / 2), y: Math.round((+e.y || 0) + (h - s) / 2), w: s, h: s });
  delete e.look; delete e.background;
  return e;
}
// store: lib/store.js. Returns the names changed.
export function catchUpAdvanceLamp(store) {
  const c = store.config, done = [];
  for (const e of c.elements ?? []) if (isShippedAdvance(e)) { toAdvanceLamp(e); done.push(e.name); }
  if (done.length) store.writeConfig();
  return done;
}
