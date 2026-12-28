// Brew House starting layout (OakBarn Brewery, 2026-12-25 markup): gauge places, 30% vessels, one valve size, flow reading like a probe
import assert from 'node:assert';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
assert.ok(app.includes('const GAUGE_SLOTS = 7, GAUGE_SLOT_H = 86, VESSEL_AREA_H = 140, BURNER_AREA_H = 84;'), '7 gauge places, the Vessel and Burner Areas');
assert.ok(app.includes('function gaugeRowPlace(tab, VR, ng, ne, vessels, under, pre = 1)'), 'Save and Build all places the vessels under the gauge places');
assert.ok(app.includes('gaugeRowPlace(vt, VR, ng, ne, vMade, under, pre); }'), 'called after the vessels are centered');
assert.ok(app.includes('first = Math.max(0, GAUGE_SLOTS - vs.length)'), 'vessels under the right-hand places');
assert.ok(app.includes('function gaugeFill(tab, VR, list, { bottom = false } = {})'), 'flow meter readings in the free places');
assert.ok(app.includes("if (Array.isArray(o.gaugeSlot)) ws.append(gaugeSlotEl(o));"), 'the grey place drawn only with a gauge in it');
assert.ok(css.includes('#ws .gaugeSlot {'), 'grey place style');
assert.ok(app.includes('const VALVE_LEN = 75, inlineLen = pw => Math.round(VALVE_LEN * pw / 10);') && app.includes('const gridValveW = ws => 2 * VALVE_LEN;'), 'one length for valves, check valves and flow meters');
assert.ok(app.includes("const INLINE_FITS = ['check', 'flowMeter', 'flowMeterTemp']") && app.includes('if (span > 0.4) S = inlineLen(S / 5) / span;'), 'check valves, flow meters and Manual Valves sized to that length');
assert.ok(app.includes("control: { x: 552, y: 795 }") && app.includes('VESSEL_LABEL_H = 28'), 'the Tab areas; each vessel fits its slot');
assert.ok(app.includes('function fillFlowLcd(vl, e, v)'), 'flow meter reading shown like a probe');
// a vessel's bundled parts: 30% on a normal Tab, full size on a Build Tab, the Sight Glass 30% on both, a hose never smaller
const vk = app.match(/const vkOf = o => [^\n]+/)?.[0] || '';
assert.ok(vk.includes('isSightGlass(o) || previewing || !L().workspaces.find(w => w.name === o.workspace)?.build ? +o.vk : isFrontValvePic(o)'), 'vk only on a normal Tab, Sight Glass always; a front-view valve half its box on a Build Tab');
assert.ok(app.includes('(p.hose || bySize ? 1 : vkOf(p))'), 'a hose is never drawn smaller');
assert.ok(app.includes('5 * defaultWidth(g.workspace, g)) * vkOf(g); const [cx, cy] = ipCenter(g);'), 'a Manual Valve on a vessel drawn smaller');
assert.ok(app.includes('const pw = pw0 * vkOf(g);'), 'a TC fitting on a vessel drawn smaller');
assert.ok(app.includes("if (o !== g && !isEl(o) && !o.hose) o.vk = +K.toFixed(3);"), 'the bundled parts get vk');
assert.ok(app.includes('const BURNER_START = 100;') && !app.includes('const bw = Math.min(200, u.w || 200);'), 'a burner starts at half size');
console.log('build layout ok');
