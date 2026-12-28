// In Simulation a Flow Meter with no Device of its own to follow reads 0 while every pump is Off (OakBarn Brewery, 2026-12-28: the
// meters of a new build read 2.0 qt/min and counted up with everything Off); it flows while a pump runs, and a sample's own sim.when still rules
import assert from 'node:assert/strict';
import { Hardware } from '../lib/hardware.js';
const mk = pumpOn => { const props = {}, els = [{ name: 'Pump_1', type: 'digitalOut', subtype: 'pump' }, { name: 'FM', type: 'flowMeter' }];
  return { props, store: { list: () => els, setProp: (n, k, v) => { props[n + '.' + k] = v; }, getProp: (n, k) => props[n + '.' + k] ?? 0 },
    on: n => n === 'Pump_1' && pumpOn }; };
for (const [pumpOn, rate] of [[false, 0], [true, 2]]) {
  const f = mk(pumpOn); Hardware.prototype._simInput.call(f, { name: 'FM', type: 'flowMeter' }, {}, f.on);
  assert.equal(f.props['FM.rate'], rate, `pump ${pumpOn ? 'On' : 'Off'}: ${rate}`);
  assert.equal(f.props['FM.total'] ?? 0, rate / 60);
}
{ const f = mk(true); Hardware.prototype._simInput.call(f, { name: 'FM', type: 'flowMeter' }, { rate: 8, when: 'Other' }, f.on);
  assert.equal(f.props['FM.rate'], 0, 'its own sim.when is Off: no flow, whatever the pumps do'); }
console.log('simflowidle ok');
