// Brew House starting layout (OakBarn Brewery, 2026-12-25 markup): gauge places, 30% vessels, one valve size, flow reading like a probe
import assert from 'node:assert';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
assert.ok(app.includes('const GAUGE_SLOTS = 7, GAUGE_SLOT_H = 86, VESSEL_START = 0.3;'), '7 gauge places, vessels at 30%');
assert.ok(app.includes('function gaugeRowPlace(tab, VR, ng, ne, vessels, under, pre = 1)'), 'Save and Build all places the vessels under the gauge places');
assert.ok(app.includes('gaugeRowPlace(vt, VR, ng, ne, vMade, under, pre); }'), 'called after the vessels are centered');
assert.ok(app.includes('first = Math.max(0, GAUGE_SLOTS - vs.length)'), 'vessels under the right-hand places');
assert.ok(app.includes('function gaugeFill(tab, VR, list)'), 'flow meter readings in the free places');
assert.ok(app.includes("if (Array.isArray(o.gaugeSlot)) ws.append(gaugeSlotEl(o));"), 'the grey place drawn only with a gauge in it');
assert.ok(css.includes('#ws .gaugeSlot {'), 'grey place style');
assert.ok(app.includes('const gridValveW = ws => Math.round(5 * pipeSize(ws) * 1.5 / 0.5 * 1.5);'), 'every grid valve and flow meter one size');
assert.ok(!/Math\.round\(5 \* pipeSize\(ws\) \* 1\.5 \/ 0\.5\)/.test(app.replace('const gridValveW = ws => Math.round(5 * pipeSize(ws) * 1.5 / 0.5 * 1.5);', '')), 'no grid valve left at the old size');
assert.ok(app.includes('function fillFlowLcd(vl, e, v)'), 'flow meter reading shown like a probe');
// a vessel's bundled parts: 30% on a normal Tab, full size on a Build Tab, the Sight Glass 30% on both, a hose never smaller
const vk = app.match(/const vkOf = o => [^\n]+/)?.[0] || '';
assert.ok(vk.includes('isSightGlass(o) || !L().workspaces.find(w => w.name === o.workspace)?.build'), 'vk only on a normal Tab, Sight Glass always');
assert.ok(app.includes('(p.hose || bySize ? 1 : vkOf(p))'), 'a hose is never drawn smaller');
assert.ok(app.includes('* vkOf(g), [cx, cy] = ipCenter(g);'), 'a Manual Valve on a vessel drawn smaller');
assert.ok(app.includes('const pw = pw0 * vkOf(g);'), 'a TC fitting on a vessel drawn smaller');
assert.ok(app.includes("if (o !== g && !isEl(o) && !o.hose) o.vk = VESSEL_START;"), 'the bundled parts get vk');
assert.ok(app.includes('const BURNER_START = 100;') && !app.includes('const bw = Math.min(200, u.w || 200);'), 'a burner starts at half size');
console.log('build layout ok');
