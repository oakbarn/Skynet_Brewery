// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Skynet Panel's own kinds of Device for a digital input, a temperature probe and an analog sensor, as its Add menu lists them
// ([words, type, Type ID, the settings it starts with]). Shared with the BruControl Importer, so its lists use the Panel's own words and
// choices and its answers set the same settings (OakBarn Brewery, 2026-12-16: "Any DDLB in the Importer should match the one in Skynet
// and not offer different choices").
export const DIGITAL_INPUT_KINDS = [
    ['Switch (on while closed)', 'digitalIn', 'DI', { mode: 'switch' }],
    ['Push button (ON only while held, OFF when released)', 'digitalIn', 'PB', { mode: 'switch' }],
    ['Toggle button (press once: ON, press again: OFF)', 'digitalIn', 'Toggle', { mode: 'toggle' }],
    // "Momentary" in front, its pulse on the release (OakBarn Brewery, 2026-12-31; lib/hardware.js); a Latching input says that pressing again does nothing (his Toggle vs Latching question)
    ['Momentary DIN / Pulse button (one short ON when released; 3 s lockout)', 'digitalIn', 'Pulse', { mode: 'momentary', pulse: 100, lockout: 3000 }],
    ['Latching input (stays ON until reset; pressing again does nothing: leak, E-stop, alarm)', 'digitalIn', 'DI', { mode: 'latch', onText: 'TRIPPED', offText: 'OK' }],
    ['Pulse counter (counts presses or pulses)', 'digitalIn', 'Count', { mode: 'counter' }],
    ['Float / level switch', 'digitalIn', 'Float', { mode: 'switch', onText: 'FULL', offText: 'LOW', onDelay: 2, offDelay: 2 }],
    ['Flow switch', 'digitalIn', 'FlowSw', { mode: 'switch', onText: 'FLOW', offText: 'NO FLOW', offDelay: 3 }],
    ['Door / lid / safety interlock', 'digitalIn', 'Interlock', { mode: 'switch', onText: 'CLOSED', offText: 'OPEN' }],
];
export const TEMP_PROBE_KINDS = [
    ['DS18B20 (OneWire, waterproof probe)', 'temperature', 'Temp', { sensor: 'ds18b20' }],
    ['PT100 RTD (MAX31865 board)', 'temperature', 'Temp', { sensor: 'pt100', wires: 3 }],
    ['PT1000 RTD (MAX31865 board)', 'temperature', 'Temp', { sensor: 'pt1000', wires: 3 }],
    ['Thermocouple type K (MAX31855 board)', 'temperature', 'Temp', { sensor: 'thermocouple', tcType: 'K' }],
    ['Thermocouple K / J / T and others (MAX31856 board)', 'temperature', 'Temp', { sensor: 'thermocouple', tcType: 'J' }],
    ['NTC thermistor 10K, Beta 3950 (analog pin)', 'temperature', 'Temp', { sensor: 'ntc', r0: 10000, beta: 3950, series: 10000 }],
    ['NTC thermistor 10K, BCS-462 type, Beta 3977 (analog pin)', 'temperature', 'Temp', { sensor: 'ntc', r0: 10000, beta: 3977, series: 10000 }],
    ['NTC thermistor 50K, Beta 3950 (analog pin)', 'temperature', 'Temp', { sensor: 'ntc', r0: 50000, beta: 3950, series: 50000 }],
    ['NTC thermistor 100K, Beta 3950, 3D printer type (analog pin)', 'temperature', 'Temp', { sensor: 'ntc', r0: 100000, beta: 3950, series: 100000 }],
    ['LM35 analog temperature sensor (10 mV per °C)', 'temperature', 'Temp', { sensor: 'lm35' }],
    ['TMP36 analog temperature sensor (10 mV per °C, 0.5 V at 0 °C)', 'temperature', 'Temp', { sensor: 'tmp36' }],
];
export const ANALOG_SENSOR_KINDS = [
    ['Analog input 0-5 V', 'analogIn', 'AI', { signal: '0-5V', rangeLow: 0, rangeHigh: 100 }],
    ['Analog input 0-10 V (with voltage divider)', 'analogIn', 'AI', { signal: '0-10V', rangeLow: 0, rangeHigh: 100 }],
    ['Analog input 4-20 mA (250 ohm resistor or current-to-voltage module)', 'analogIn', 'AI', { signal: '4-20mA', rangeLow: 0, rangeHigh: 100 }],
    ['Analog input on an ADS1115 board (16-bit)', 'analogIn', 'AI', { adc: 'ads1115', signal: '0-5V', rangeLow: 0, rangeHigh: 100 }],
    ['Analog input, raw reading (scale / offset)', 'analogIn', 'AI', { signal: 'raw' }],
    ['Pressure transducer 0.5-4.5 V (5 V hobby type)', 'analogIn', 'Pressure', { signal: '0.5-4.5V', rangeLow: 0, rangeHigh: 30, units: 'psi', precision: 1 }],
    ['Level transmitter 4-20 mA', 'analogIn', 'Level', { signal: '4-20mA', rangeLow: 0, rangeHigh: 100, units: 'L', precision: 1 }],      // new items start in metric (Rule 2.59)
    ['Volume sensor (pressure in the vessel, 0-5 V)', 'analogIn', 'Volume', { signal: '0-5V', rangeLow: 0, rangeHigh: 100, units: 'L', precision: 1 }],
    ['Flow meter 4-20 mA (magnetic, e.g. IFM SM6004)', 'analogIn', 'FlowA', { signal: '4-20mA', rangeLow: 0, rangeHigh: 25, units: 'L/min', precision: 1 }],
    ['pH probe board (two-point calibration)', 'analogIn', 'pH', { signal: 'twoPoint', cal1Raw: 410, cal1Value: 7, cal2Raw: 560, cal2Value: 4, units: 'pH', precision: 2 }],
    ['Flow meter (hall sensor, e.g. YF-S201)', 'flowMeter', 'Flow', { pulsesPerUnit: 450, units: 'L', precision: 2 }],      // the YF-S201 data sheet: 450 pulses per liter
];
