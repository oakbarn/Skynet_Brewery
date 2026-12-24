// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Mash Delta (OakBarn Brewery, 2026-12-23: "if there is a Mash, A Mash Delta is always good with the BackGround relateing to the
// Delta > -1 Cold Blue > +1 Red Hot On Temp Green"; "Do you think 1 degree C is enough for Hysteresis ? 1 degree C (or lager if you
// think needed) but have the display based on user metric"; "And that would be Below and above the Hysteresis Floor and Roof").
// A Value Widget with Temperature Delta On (tempDelta) holds a temperature difference in °C (Processes work in °C, Rule 2.59) and
// shows it in the Units with its sign and a word, over a background that follows it:
//   below the Floor (Setpoint - Band): Blue, Cold;  above the Roof (Setpoint + Band): Red, Hot;  between: Green, On Temp.
// The Band starts at 1 °C (1.8 °F on a US screen). Once Blue or Red, it goes back to Green only 0.2 °C inside the line, so a reading
// sitting on the line does not flicker. A Hysteresis heater on the same probe turns On at Setpoint + its Offset and Off at the
// Setpoint (Rule 6.19): when that turn-On point is at or below the Floor, the Floor moves to 0.5 °C below it, so a normal heating
// cycle (and its small dip after turning On) stays Green. Cooling the same way ("Above the Cool Roof (or Cool Floor) where it turn on"):
// a Hysteresis cooler (plus Offset) on the probe moves the Roof to 0.5 °C above where it turns On, when that is at or above the Roof. Nothing to show (no Setpoint, no reading): grey, "---", never Blue.
// The word is there for a color-blind brewer: the sign and the word say the same as the color.
import { dShow, showLetter } from './tempshow.js';

export const DELTA_BAND_C = 1;          // the Band to start (Rule 2.90)
export const DELTA_GAP_C = 0.2;         // back to Green only this far inside the line
export const DELTA_HYS_C = 0.5;         // the Floor below a Hysteresis heater's turn-On point
export const DELTA_ZONES = {
  cold: { word: 'Cold', bg: '#2e86de', fg: '#ffffff' },
  on: { word: 'On Temp', bg: '#27ae60', fg: '#111111' },
  hot: { word: 'Hot', bg: '#c0392b', fg: '#ffffff' },
  none: { word: '', bg: '#7f8c8d', fg: '#ffffff' },
};
export const isTempDelta = e => e?.type === 'valueWidget' && !!e.tempDelta;
const num = v => v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);

// { floor, roof } in °C around 0. band: the Widget's Band (°C); offsets: the Offsets (°C) of the Hysteresis heaters (minus) and
// coolers (plus) on its probe
export function deltaLines(band, offsets = []) {
  const b = Math.abs(num(band) ?? DELTA_BAND_C) || DELTA_BAND_C;
  let floor = -b, roof = b;
  for (const o of (Array.isArray(offsets) ? offsets : [offsets]).map(num)) {
    if (o !== null && o < 0 && o - DELTA_HYS_C < floor) floor = o - DELTA_HYS_C;
    if (o !== null && o > 0 && o + DELTA_HYS_C > roof) roof = o + DELTA_HYS_C;
  }
  return { floor, roof };
}
// 'cold' | 'on' | 'hot' | 'none' for a delta in °C; prev = the zone shown before (for the 0.2 °C gap)
export function deltaZone(dC, lines, prev = 'none') {
  const d = num(dC);
  if (d === null) return 'none';
  const { floor, roof } = lines;
  if (prev === 'cold' && d < floor + DELTA_GAP_C) return 'cold';
  if (prev === 'hot' && d > roof - DELTA_GAP_C) return 'hot';
  return d < floor ? 'cold' : d > roof ? 'hot' : 'on';
}
// "+1.4 °F" / "−2.0 °C" / "0.0 °F" in the Units (a difference: no 32), or "---"
export function deltaText(dC, to, precision = 1) {
  const d = num(dC);
  if (d === null) return '---';
  const p = Math.max(0, Math.min(3, Number.isFinite(Number(precision)) ? Number(precision) : 1));
  const s = dShow(d, '°C', to), r = Number(s.toFixed(p)), z = r === 0 ? 0 : r;
  return `${z > 0 ? '+' : z < 0 ? '−' : ''}${Math.abs(z).toFixed(p)} ${showLetter(to)}`;
}
