// A Flow Meter, Check Valve or Reducer dropped on a pipe cuts it and joins both pieces (OakBarn Brewery, 2026-12-28, his Lauter Rate flow
// meter turned Vertical on the upright pipe: "not joining pipe"; "Also a check valve, reducer"), and a pipe or hose never starts on an IP or
// end that is already joined ("it is already taken so it should not have started a new Hose as there was no open IP").
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(ROOT, 'public', 'app.js'), 'utf8');
const line = re => { const m = re.exec(app); assert.ok(m, String(re)); return m[0]; };
// an opening named Left, Right, Top or Bottom on a fitting's Template is that side's middle, so a straight fitting has a middle to go in by
const f = new Function(`${line(/const FRAC_POS = [^\n]+/)} ${line(/const fracPos = [^\n]+/)} ${line(/const SIDE_FRAC = [^\n]+/)} ${line(/const fitPos = [^\n]+/)} return fitPos;`)();
assert.deepEqual(f('Left').slice(1), [0, 0.5]); assert.deepEqual(f('Right').slice(1), [1, 0.5]);
assert.deepEqual(f('Top').slice(1), [0.5, 0]); assert.deepEqual(f('Bottom').slice(1), [0.5, 1]);
assert.deepEqual(f('0,0.5').slice(1), [0, 0.5]); assert.equal(f('Element Housing'), null);
for (const n of ['Flow_Meter', 'Flow_Meter_Temp', 'Check_Valve']) {
  const t = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates', 'fitting', n + '.json'), 'utf8'));
  assert.equal(Object.values(t.ipPos).filter(v => f(v)).length, 2, `${n}: both openings are found`);
}
assert.ok(app.includes('const ends = Object.values(g?.ipPos || t?.ipPos || {}).map(fitPos).filter(Boolean); if (ends.length !== 2) return null;'), 'no bend: the middle of its two openings');
assert.ok(/function tcArms\(u\) \{[\s\S]{0,300}const q = fitPos\(pos\)/.test(app), 'its arms read named openings too');
assert.ok(app.includes('if (isMeterFit(it)) return tcFitOnPipe(it);'), 'a Flow Meter fitting cuts the pipe it is dropped on');
assert.ok(app.includes('!(isTcFit(u) || isMf(u) || isMeterFit(u))) return null;'), 'tcFitOnPipe takes a Flow Meter fitting');
// a RIMS tube never cuts a pipe: it is piped by hand, its IPs join open IPs
assert.ok(!app.includes('rimsOnPipe'), 'no RIMS tube pipe cutting');
// a taken IP or a joined pipe end is no start
assert.ok(app.includes('if (!last && !ipId) { const t = takenStart(c); if (t) return toast(takenMsg(t), true, 5000); }'), 'a hose never starts on a taken IP');
assert.ok(app.includes('if (!drawPts.length && !id) { const t = takenStart(c); if (t) return toast(takenMsg(t), true, 5000); }'), 'nor a pipe');
console.log('pipejoinfits: ok');
