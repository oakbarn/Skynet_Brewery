// Order your vessels starts on the Standard Order, HLT, Mash Tun, Boil Kettle from the left (OakBarn Brewery, 2026-12-28: "That the way I
// order them and it was wrong. Maybe Auto Order for a Standard Layout so the Fly sparge works"); an order the Skynet Manifold can not fly
// sparge in asks once, in the large tan pop-up: Use the Standard Order (focus) or Keep My Order
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const src = app.slice(app.indexOf('const STD_VESSEL_RANK'), app.indexOf('const FLY_ORDER_TITLE'));
const { stdVesselOrder, flyOrderBad } = new Function(src + 'return { stdVesselOrder, flyOrderBad };')();
const a = { v1Use: 'bk', v2Use: 'mlt', v3Use: 'hlt', flySparge: 'yes' };
assert.deepEqual(stdVesselOrder(a, ['v1', 'v2', 'v3']), ['v3', 'v2', 'v1'], 'entered Boil Kettle, Mash Tun, HLT: HLT first');
assert.deepEqual(stdVesselOrder({ v1Use: 'mlt', v2Use: 'bkhlt' }, ['v1', 'v2']), ['v2', 'v1'], '2 vessels: the BK and HLT one, then the Mash Tun');
assert.deepEqual(stdVesselOrder({ v1Use: 'other', v2Use: 'bk', v3Use: 'hlt', v4Use: 'mlt' }, ['v1', 'v2', 'v3', 'v4']), ['v3', 'v4', 'v2', 'v1'], '4: any other vessel after them');
assert.equal(flyOrderBad(a, ['v3', 'v2', 'v1']), false, 'the Standard Order');
assert.equal(flyOrderBad(a, ['v1', 'v2', 'v3']), false, 'Boil Kettle, Mash Tun, HLT: no pop-up, the Manifold is mirrored');
assert.equal(flyOrderBad(a, ['v2', 'v3', 'v1']), true, 'the Mash Tun at an end asks');
assert.equal(flyOrderBad({ ...a, flySparge: 'no' }, ['v1', 'v2', 'v3']), false, 'no fly sparge: no pop-up');
assert.match(app, /else \{ const ts = buildTargets\(a\), so = stdVesselOrder\(a, ts\);/, 'never ordered: the Standard Order is used');
assert.match(app, /askBig\(FLY_ORDER_TITLE, FLY_ORDER_TEXT, \[\['Use the Standard Order', true, true\], \['Keep My Order', false\]\]\)/);
console.log('stdorder ok');
