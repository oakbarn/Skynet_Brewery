// The fermentor hold (Rule 6.3, its Fermentation exception; OakBarn Brewery, 2026-12-21: "change both Rules, but only for fermentation",
// and 2026-12-24: "Can the 8266 do the same with power loss (continue with last until reconnected)", picked "ESP32 and ESP8266").
// The Brain hands each running Fermentor Control whose probe (a DS18B20) and heat / cool outputs are all on one Skynet ESP32 or ESP8266
// board to that board, as one CFG HOLD line per slot (0-3). The board keeps it in flash and holds the last Setpoint by itself only while
// the Brain is away (Lost Comm, or the board's own power cut with no Brain); the Brain controls it as always while it is there.
// Numbers go in the probe's raw °F x 10 (the board compares what the probe says), so the probe's calibration is taken out here.
import { FERM_TYPE, fermModeKey } from '../public/fermentor.js';
import { isHeatElem, heatHysRange } from '../public/heatmethod.js';
import { BOARD_INFO } from '../public/boards.js';
import { boardOf } from '../public/links.js';
import { owCircuitOf, owPinOf } from '../public/naming.js';
import { applyCalibrations } from '../public/calibrations.js';
import { pinOf, temperatureFrom } from './sensors.js';

export const HOLD_SLOTS = 4;
// the boards whose Skynet firmware holds a fermentor (every ESP32 chip and the ESP8266)
export const holdsFermentor = board => /^esp32|^esp8266$/.test(String(board || '')) && !!BOARD_INFO[board]?.skynetFw;

// the probe's raw °F for a shown temperature (its two-point, offset and calibrations taken out); NaN if it can't be found
export function rawF(probe, shown) {
  const f = x => { const v = temperatureFrom(probe, 'T', x); return probe.calibrations?.length && Number.isFinite(v) ? applyCalibrations(probe.calibrations, v) : v; };
  let lo = -150, hi = 450, flo = f(lo), fhi = f(hi);
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || !Number.isFinite(shown)) return NaN;
  const up = fhi >= flo;
  if (up ? shown < flo || shown > fhi : shown > flo || shown < fhi) return NaN;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, fm = f(m); if ((fm < shown) === up) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// why a fermentor can't be held by this board (null = it can), and its CFG HOLD values when it can
export function holdOf(store, fe, dev) {
  const get = (n, k) => store.getProp(n, k), num = k => Number(get(fe.name, k)) || 0;
  if (!get(fe.name, 'state')) return { why: 'the Fermentor is Off' };
  const probe = store.get(fe.input);
  if (!probe || probe.type !== 'temperature' || (probe.sensor || 'ds18b20') !== 'ds18b20') return { why: 'its probe is not a 1-Wire probe' };
  if (probe.device !== dev.name) return { why: 'its probe is on another Interface' };
  let rom = String(probe.probe || '').toUpperCase();
  if (probe.probeIndex) rom = String((store.config.probes ?? []).find(p => Number(p.index) === Number(probe.probeIndex) && owCircuitOf(p) === owCircuitOf(probe) && (!p.device || p.device === dev.name))?.rom || '').toUpperCase();
  if (!/^[0-9A-F]{16}$/.test(rom)) return { why: 'its probe has no ROM id yet' };
  const mode = fermModeKey(get(fe.name, 'mode')) ?? 'auto';
  const side = (n, want) => {
    const el = n && store.get(n);
    if (!el || el.futureUse || !want) return { pin: -1 };
    if (el.device !== dev.name) return { bad: 'its heat or cool output is on another Interface' };
    if (el.dualThrowChannel !== undefined && el.dualThrowChannel !== null && String(el.dualThrowChannel).trim() !== '') return { bad: 'its output has two Ports (Dual Throw)' };
    const p = parseInt(pinOf(el.channel), 10);
    return Number.isFinite(p) ? { pin: p, el } : { bad: 'its output has no Port' };
  };
  const h = side(fe.heat, mode !== 'cool'), c = side(fe.cool, mode !== 'heat');
  if (h.bad || c.bad) return { why: h.bad || c.bad };
  if (h.pin < 0 && c.pin < 0) return { why: 'it has no heat or cool output' };
  const sp = num('target');
  let ho = Math.abs(num('heatoffset')), hd = Math.max(0, num('heatdelay'));
  if (h.el && isHeatElem(h.el)) { const r = heatHysRange(h.el, probe); ho = Math.min(Math.max(r.max, r.maxX), Math.max(Math.min(r.min, r.minX), ho)); hd = Math.max(hd, r.delay); }
  const co = Math.abs(num('cooloffset'));
  const t10 = v => Math.round(rawF(probe, v) * 10);
  const spR = t10(sp), hAt = t10(sp - ho), cAt = t10(sp + co);
  if (![spR, hAt, cAt].every(Number.isFinite)) return { why: 'its Setpoint is outside what the probe reads' };
  const s = v => Math.max(0, Math.min(65535, Math.round(v)));
  const ow = parseInt(owPinOf(probe, dev.cfg, BOARD_INFO[boardOf(dev.cfg)]), 10);
  if (!Number.isFinite(ow)) return { why: 'its 1-Wire circuit has no pin' };
  return { why: null, values: [ow, rom, h.pin, c.pin, spR, Math.min(hAt, spR), Math.max(cAt, spR), s(hd), s(Math.max(0, num('cooldelay'))), s(Math.max(0, num('changeover'))), s(Math.max(0, num('heatminrun'))), s(Math.max(0, num('coolminrun'))), 0] };
}

// the CFG HOLD lines for one Interface: a slot for each fermentor it can hold (by name), OFF for the rest. [] for a board that can't hold.
export function holdLines(store, dev) {
  if (!holdsFermentor(boardOf(dev.cfg))) return [];
  const held = store.list().filter(e => e.type === FERM_TYPE).sort((a, b) => String(a.name).localeCompare(String(b.name)))
    .map(fe => ({ ...holdOf(store, fe, dev), name: fe.name })).filter(r => !r.why).slice(0, HOLD_SLOTS);
  const lines = Array.from({ length: HOLD_SLOTS }, (_, i) => `CFG HOLD ${i} ${held[i] ? held[i].values.join(' ') : 'OFF'}`);
  lines.names = Array.from({ length: HOLD_SLOTS }, (_, i) => held[i]?.name ?? null);     // the Fermentor in each slot
  return lines;
}

// the words when a Fermentor is turned Off (Emergency Off, by hand, a Process) while the board holding it can't be reached, so the person
// never thinks it is Off (coordinator check, 2026-12-24): one notice for all of them
export function unreachedWords(list) {
  const by = list.map(({ fermentor, device }) => `${fermentor} (on ${device})`);
  const one = list.length === 1;
  return `${by.join(', ')}: ${one ? 'its board' : 'their boards'} can't be reached, so ${one ? 'it' : 'they'} may still be heating or cooling by ${one ? 'itself' : 'themselves'}. Turn ${one ? 'its' : 'their'} heating and cooling power Off by hand.`;
}
