// Conversions for Devices (elements tied to a PLC port): analog signals, temperature probes, outputs.
// Pure functions so they can be tested without hardware.

// ---- temperature ----
export const ANALOG_TEMP = ['ntc', 'lm35', 'tmp36'];      // read from an analog pin
export const isCelsius = units => /c/i.test(String(units ?? '')) && !/f/i.test(String(units ?? ''));
const cToUnits = (c, units) => isCelsius(units) ? c : c * 9 / 5 + 32;

// PT100 / PT1000 on a MAX31865 board: raw is the board's 15-bit ratio (0-32767), rref its reference resistor
const CVD_A = 3.9083e-3, CVD_B = -5.775e-7;
export function rtdCelsius(raw, r0, rref) {
  const r = raw / 32768 * rref;
  const x = 1 - r / r0;
  const c = (-CVD_A + Math.sqrt(CVD_A * CVD_A - 4 * CVD_B * x)) / (2 * CVD_B);   // Callendar-Van Dusen, good to about ±0.1 °C over brewing temps
  return Number.isFinite(c) ? c : NaN;
}

// NTC thermistor on an analog pin, series resistor to Vcc and thermistor to GND (Beta equation)
// With Steinhart-Hart A, B and C (sh, a probe's own numbers, OakBarn Brewery 2026-12-12, Rule 6.46) they are used in place of Beta
export function ntcCelsius(raw, { r0 = 10000, beta = 3950, series = 10000, adcMax = 1023, toVcc = false, sh = null } = {}) {
  if (!(raw > 0 && raw < adcMax)) return NaN;                      // open or shorted probe
  const r = toVcc ? series * (adcMax - raw) / raw : series * raw / (adcMax - raw);
  if (sh) { const ln = Math.log(r); return 1 / (sh.a + sh.b * ln + sh.c * ln ** 3) - 273.15; }
  return 1 / (1 / 298.15 + Math.log(r / r0) / beta) - 273.15;
}
// a thermistor probe's Steinhart-Hart A, B, C; null (use Beta) unless A and B are set
export const shOf = el => {
  const n = k => el?.[k] === '' || el?.[k] === null || el?.[k] === undefined ? NaN : Number(el[k]);
  const a = n('shA'), b = n('shB'), c = n('shC');
  return Number.isFinite(a) && Number.isFinite(b) && b !== 0 ? { a, b, c: Number.isFinite(c) ? c : 0 } : null;
};

// Two-point calibration (Fritz, 2026-11-07: precise control "using offsets to get to .1 F or .1 C"): the probe read calLowRead
// when the truth was calLowTrue (ice water) and calHighRead when it was calHighTrue (boiling water at your altitude). A plain
// offset only moves every reading by the same amount; two points also fix a probe that reads right at one end and wrong at the
// other. Only the low (or only the high) point set = an offset of (true - read). In the probe's own units, before its offset.
const given = v => v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v));
export function twoPoint(el, v) {
  const lo = given(el.calLowRead) && given(el.calLowTrue), hi = given(el.calHighRead) && given(el.calHighTrue);
  if (lo && hi && Number(el.calHighRead) !== Number(el.calLowRead)) {
    const r1 = Number(el.calLowRead), t1 = Number(el.calLowTrue), r2 = Number(el.calHighRead), t2 = Number(el.calHighTrue);
    return t1 + (v - r1) * (t2 - t1) / (r2 - r1);
  }
  if (lo) return v + Number(el.calLowTrue) - Number(el.calLowRead);
  if (hi) return v + Number(el.calHighTrue) - Number(el.calHighRead);
  return v;
}

// A temperature reading in the element's units with its calibration (two points, then the offset); NaN = probe fault
// boardVolts: the board's analog full scale (boards.js volts: 5 on a Mega, 3.3 on an ESP32, Grand Central, Feather M0, ESP8266)
export function temperatureFrom(el, kind, reading, boardVolts = 5) {
  let c;
  switch (kind) {
    case 'T': {                                                                                    // DS18B20, °F from the firmware
      const f = Number(reading);
      if (!Number.isFinite(f)) return NaN;
      return twoPoint(el, isCelsius(el.units) ? (f - 32) * 5 / 9 : f) + (Number(el.offset) || 0);
    }
    case 'RTD': {
      const pt1000 = el.sensor === 'pt1000';
      c = rtdCelsius(Number(reading), Number(el.r0) || (pt1000 ? 1000 : 100), Number(el.rref) || (pt1000 ? 4300 : 430));
      break;
    }
    case 'TC': c = Number(reading); break;                                                       // MAX31855 / MAX31856 report °C
    case 'A':
      if (el.sensor === 'lm35' || el.sensor === 'tmp36') {          // 10 mV per °C; a TMP36 starts at 0.5 V for 0 °C
        const volts = Number(reading) / (Number(el.adcMax) || 1023) * (Number(el.vref) || Number(boardVolts) || 5);   // blank Board voltage = the board's own
        c = el.sensor === 'tmp36' ? (volts - 0.5) * 100 : volts * 100;
        break;
      }
      c = ntcCelsius(Number(reading), { r0: Number(el.r0) || 10000, beta: Number(el.beta) || 3950, series: Number(el.series) || 10000, adcMax: Number(el.adcMax) || 1023, toVcc: el.wiring === 'toVcc', sh: shOf(el) }); break;
    default: return NaN;
  }
  if (!Number.isFinite(c) || c < -200 || c > 1800) return NaN;
  return twoPoint(el, cToUnits(c, el.units)) + (Number(el.offset) || 0);
}

// ---- analog inputs ----
// signal: what the sensor sends. raw = old scale/offset behaviour.
const num = (v, d) => (v === undefined || v === null || v === '' || !Number.isFinite(+v)) ? d : +v;

// returns { value, fault }
// boardVolts (OakBarn Brewery, 2027-01-02, first ESP32): a board pin reads 0-1023 as 0 V to the board's own volts, 3.3 V on a 3.3 V board.
// A 5 V or 10 V sensor reaches a 3.3 V pin only through something that lowers it, so a blank Input divider means the one that brings
// the sensor's top volts to the board's (5 V -> 3.3 V, 10 V -> 3.3 V), and a blank resistor the one that makes 20 mA the board's top volts
// (250 ohm at 5 V, 165 ohm at 3.3 V). Blank boxes read exactly as before on every board; a typed 0-10 V divider or resistor now means what it says.
export function analogFrom(el, raw, boardVolts = 5) {
  raw = Number(raw);
  const sig = el.signal || 'raw';
  if (sig === 'raw') return { value: raw * num(el.scale, 1) + num(el.offset, 0), fault: false };
  if (sig === 'twoPoint') {          // two readings taken in known conditions, e.g. pH 4 and pH 7 buffers
    const r1 = num(el.cal1Raw, 0), v1 = num(el.cal1Value, 0), r2 = num(el.cal2Raw, 1023), v2 = num(el.cal2Value, 1023);
    const v = r2 === r1 ? v1 : v1 + (raw - r1) * (v2 - v1) / (r2 - r1);
    return { value: v + num(el.offset, 0), fault: false };
  }
  const ads = el.adc === 'ads1115';                        // ADS1115 board at gain 2/3: 0-32767 = 0-6.144 V, whatever the board
  const bv = ads ? 5 : (Number(boardVolts) > 0 ? Number(boardVolts) : 5);
  const pin = raw / num(el.adcMax, ads ? 32767 : 1023) * num(el.vref, ads ? 6.144 : bv);     // volts at the pin
  const top = sig === '0-10V' ? 10 : 5;                    // the sensor's own top volts
  // volts the sensor sends. Only a 0-10 V sensor has an Input divider box (a Mega: blank = 2, as before); a 5 V sensor always gets the
  // blank one (1 on a 5 V board), so a divider left from an earlier 0-10 V choice changes nothing, as before.
  const volts = pin * (sig === '0-10V' ? num(el.divider, top / bv) : top / bv);
  let frac, fault = false;
  switch (sig) {
    case '0-5V': frac = volts / 5; break;
    case '0.5-4.5V': frac = (volts - 0.5) / 4; fault = volts < 0.25 || volts > 4.75; break;   // most pressure transducers
    case '1-5V': frac = (volts - 1) / 4; fault = volts < 0.8; break;
    case '0-10V': frac = volts / 10; break;
    case '4-20mA': case '0-20mA': {
      const mA = pin / num(el.shunt, 250 * bv / 5) * 1000;                                     // blank: 20 mA = the board's top volts
      frac = sig === '4-20mA' ? (mA - 4) / 16 : mA / 20;
      fault = sig === '4-20mA' && (mA < 3.6 || mA > 21);                                       // broken wire or shorted sensor
      break;
    }
    default: frac = volts / 5;
  }
  const lo = num(el.rangeLow, 0), hi = num(el.rangeHigh, 100);
  return { value: lo + frac * (hi - lo) + num(el.offset, 0), fault };
}

// ---- outputs ----
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// PWM output: value is percent 0-100, the pin gets 0-255
export const pwmDuty = pct => Math.round(clamp(Number(pct) || 0, 0, 100) * 255 / 100);
// Analog output (0-10 V / 4-20 mA module): value in the element's range, the device gets 0-1000 (per mille of full scale)
export function analogOutLevel(el, value) {
  const lo = num(el.rangeLow, 0), hi = num(el.rangeHigh, 100);
  return Math.round(clamp(hi === lo ? 0 : (Number(value) - lo) / (hi - lo), 0, 1) * 1000);
}

// ---- pulse flow meters ----
// The firmware sends a running pulse count; returns {total, rate} given the previous reading
export function flowFrom(el, count, prev, now) {
  const ppu = num(el.pulsesPerUnit, 450) || 450;
  if (!prev) return { delta: 0, rate: 0 };
  let d = count - prev.count;
  if (d < 0) d = count;                                  // the device restarted and its count went back to 0
  const dt = (now - prev.t) / 60000;                     // minutes
  return { delta: d / ppu, rate: dt > 0 ? d / ppu / dt : 0 };
}

// ---- scales (load cells on HX711 boards) ----
// Net weight from the summed raw counts of the vessel's cells, and the liquid volume it holds.
// volume = weight / (water density x specific gravity). Water: 8.3454 lb per US gallon, 0.9982 kg per liter (at about 68 °F).
export const LB_PER_KG = 2.20462;
const WATER = { gal: 8.3454 / LB_PER_KG, L: 0.9982 };   // kg per gallon / liter
export function scaleFrom(el, rawSum, sg = 1) {
  const cpu = num(el.countsPerUnit, 0) || 1;
  const weight = (rawSum - num(el.tareRaw, 0)) / cpu + num(el.offset, 0);      // in the element's weight units
  const kg = (el.weightUnits || 'lb') === 'kg' ? weight : weight / LB_PER_KG;
  const g = Number(sg) > 0.5 && Number(sg) < 2 ? Number(sg) : 1;                    // ignore nonsense (e.g. an unset Global)
  return { weight, volume: kg / (WATER[el.volumeUnits === 'L' ? 'L' : 'gal'] * g) };
}
// counts per weight unit, from a reading with a known weight on the scale
export function scaleCalibration(el, rawSum, knownWeight) {
  const w = Number(knownWeight);
  return w > 0 ? (rawSum - num(el.tareRaw, 0)) / w : undefined;
}

// ---- pin names ----
// Arduino Mega 2560: "A0".."A15" are the analog pins, which BruControl (and the Arduino core) number 54-69.
// "D22" or "22" = digital pin 22. Both names reach the same pin. Raspberry Pi: "GPIO17" (or "BCM17") = 17. Anything else is passed through.
export const MEGA_A0 = 54;
export function pinNumber(ch) {
  const s = String(ch ?? '').trim().toUpperCase();
  let m = /^A(\d{1,2})$/.exec(s);
  if (m && +m[1] <= 15) return MEGA_A0 + +m[1];
  m = /^(?:D|GPIO|BCM)?\s*(\d+)$/.exec(s);
  return m ? +m[1] : NaN;
}
// the pin as sent to the board
export const pinOf = ch => { const n = pinNumber(ch); return Number.isFinite(n) ? String(n) : String(ch ?? '').trim(); };
// analog input number as the board reports it (0 = A0): "A3", "57" (BruControl) and "3" all give 3
export function analogIndex(ch, board = '') {
  const s = String(ch ?? '').trim().toUpperCase();
  const m = /^A(\d{1,2})$/.exec(s);
  if (m) return +m[1];
  const n = Number(s);
  if (!Number.isInteger(n)) return NaN;
  // the Grand Central's own (and BruControl's) numbers: A0-A7 = 67-74, A8-A15 = 54-61 (the Skynet board firmware reports A <0-15>)
  if (board === 'grandCentral') return n >= 67 && n <= 74 ? n - 67 : n >= 54 && n <= 61 ? n - 46 : n;
  if (board === 'featherM0') return n >= 14 && n <= 19 ? n - 14 : n;      // A0-A5 = pins 14-19
  return n >= MEGA_A0 && n < MEGA_A0 + 16 ? n - MEGA_A0 : n;
}
