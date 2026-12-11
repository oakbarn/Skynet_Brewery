// Brew Process jobs from vessel roles (Rule 6.44): public/rolematch.js, the Wiring Table button and the Setup Interview ask
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { roleMatch, roleCandidates, ROLE_JOBS } from '../public/rolematch.js';
import { FIELDS, fieldFits } from '../lib/brewprocess.js';

const cfg = JSON.parse(fs.readFileSync(new URL('../samples/configs/three-vessel-one-pump/config.json', import.meta.url), 'utf8'));
for (const j of Object.keys(ROLE_JOBS)) assert.ok(FIELDS[j], j + ' is a Brew Process job');

// the 3 Vessel sample: one vessel per role, every job filled with no question, each one a Device that fits the job
const m = roleMatch(cfg, {});
assert.deepEqual(m.ask, [], 'one vessel per role: nothing to ask');
assert.deepEqual(Object.keys(m.set).sort(), ['Boil_Heater', 'Boil_Probe', 'HLT_Heater', 'HLT_Probe', 'Mash_Probe']);
for (const [j, n] of Object.entries(m.set)) assert.ok(fieldFits(j, cfg.elements.find(e => e.name === n)), `${j}: ${n} fits`);
assert.equal(m.set.HLT_Probe, 'BM1w1_1_HLT_BH');

// a job already picked is kept unless refill
const k = roleMatch(cfg, { HLT_Probe: 'mine' });
assert.ok(k.kept.includes('HLT_Probe') && !('HLT_Probe' in k.set));
assert.equal(roleMatch(cfg, { HLT_Probe: 'mine' }, { refill: true }).set.HLT_Probe, 'BM1w1_1_HLT_BH');

// two HLTs: asked once per job, both vessels offered
const two = structuredClone(cfg), hlt = two.graphics.find(g => g.kind === 'vessel' && g.vtype === 'HLT');
two.graphics.push({ ...hlt, id: 'v_HLT2', label: 'HLT 2' });
two.elements.push({ ...two.elements.find(e => e.name === 'BM1w1_1_HLT_BH'), name: 'BM1w1_9_HLT2_BH', integratedIn: 'v_HLT2' });
const t = roleMatch(two, {});
assert.deepEqual(t.ask.map(a => a.job), ['HLT_Probe'], 'two HLT probes: one question');
assert.deepEqual(t.ask[0].choices.map(c => c.vessel), ['Hot liquor tank', 'HLT 2']);
assert.equal(t.set.HLT_Heater, 'BM_8_DO@H_Element_HLT~element_BH', 'one HLT heater: still filled');
assert.equal(roleCandidates({}).HLT_Probe.length, 0, 'no vessels: nothing');

// the Wiring Table button and the Setup Interview ask
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.ok(app.includes("'🍺 Brew Process jobs from vessels…'") && app.includes('async function brewJobsFromVessels()'), 'Wiring Table button');
assert.ok(app.includes("roleMatch(S.config, cur, { refill: true })") && app.includes("await api('PUT', '/ui/brewprocess', { fields });"), 'fills the jobs');
assert.ok(app.includes("'(pick which one: more than one vessel fits)'") && app.includes("class: askJob(j) ? 'mustEmpty' : ''"), 'Setup Interview: red until picked');
console.log('rolematch ok');
