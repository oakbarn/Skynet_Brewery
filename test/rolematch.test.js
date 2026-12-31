// Brew Process jobs from vessel roles (Rule 6.44): public/rolematch.js, the Wiring Table button and the Setup Interview ask
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { roleMatch, roleCandidates, ROLE_JOBS, brewJobDevice } from '../public/rolematch.js';
import { portKeys } from '../public/naming.js';
import { FIELDS, fieldFits } from '../lib/brewprocess.js';

const cfg = JSON.parse(fs.readFileSync(new URL('../samples/configs/three-vessel-one-pump/config.json', import.meta.url), 'utf8'));
for (const j of Object.keys(ROLE_JOBS)) assert.ok(FIELDS[j], j + ' is a Brew Process job');

// the 3 Vessel sample: one vessel per role, every job filled with no question, each one a Device that fits the job
const m = roleMatch(cfg, {});
assert.deepEqual(m.ask, [], 'one vessel per role: nothing to ask');
assert.deepEqual(Object.keys(m.set).sort(), ['Boil_Heater', 'Boil_Probe', 'HLT_Heater', 'HLT_Probe', 'Mash_Probe']);
for (const [j, n] of Object.entries(m.set)) assert.ok(fieldFits(j, cfg.elements.find(e => e.name === n)), `${j}: ${n} fits`);
assert.equal(m.set.HLT_Probe, 'BM_1wire_1x1_HLT_BH');

// a job already picked is kept unless refill
const k = roleMatch(cfg, { HLT_Probe: 'mine' });
assert.ok(k.kept.includes('HLT_Probe') && !('HLT_Probe' in k.set));
assert.equal(roleMatch(cfg, { HLT_Probe: 'mine' }, { refill: true }).set.HLT_Probe, 'BM_1wire_1x1_HLT_BH');

// two HLTs: asked once per job, both vessels offered
const two = structuredClone(cfg), hlt = two.graphics.find(g => g.kind === 'vessel' && g.vtype === 'HLT');
two.graphics.push({ ...hlt, id: 'v_HLT2', label: 'HLT 2' });
two.elements.push({ ...two.elements.find(e => e.name === 'BM_1wire_1x1_HLT_BH'), name: 'BM_1wire_1x9_HLT2_BH', integratedIn: 'v_HLT2' });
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

// the Setup Interview's Brew Processes after its build (2026-12-12): each job's Device found again after Move to Tab renamed it
{ const probe = cfg.elements.find(e => e.name === 'BM_1wire_1x1_HLT_BH'), saved = { name: 'BM_1wire_1x1_HLT', type: probe.type, ports: portKeys(probe) };
  assert.equal(brewJobDevice(cfg.elements, { name: 'BM_1wire_1x1_HLT_BH' }), 'BM_1wire_1x1_HLT_BH', 'same name');
  assert.equal(brewJobDevice(cfg.elements, saved), 'BM_1wire_1x1_HLT_BH', 'renamed (Tab ID added): found by its Interface and Port');
  assert.equal(brewJobDevice(cfg.elements, { ...saved, type: 'digitalOut' }), '', 'another type on that Port is not it');
  assert.equal(brewJobDevice(cfg.elements, { name: 'Gone', ports: [] }), '', 'gone: left to pick');
  assert.equal(brewJobDevice(cfg.elements, null), ''); }
assert.ok(app.includes('if (!p?.steps?.length || editing) return') && app.includes('brewJobDevice(els, p.jobs?.[j])') && app.includes('const m = roleMatch(S.config, fields);'), 'built from the saved jobs, the rest from the vessel roles');
assert.ok(app.includes('else { setEditing(false); if (!snap) afterInterviewBuild(); }') && app.includes("toast(notes.join(' ')"), 'once the Build is done and saved, one note');
assert.ok(app.includes("brewPending: p || null") && app.includes('await keepBrewPending(steps.length ?'), 'kept on the Brain until built');
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
const renamesJs = fs.readFileSync(new URL('../lib/renames.js', import.meta.url), 'utf8');
assert.ok(server.includes("if (!('brewPending' in bd) && store.config.brewDefaults?.brewPending)") && server.includes('followRenames(store, engine, renames)') && renamesJs.includes('renameElementRefs(c.brewProcess.fields, renames, false)'), 'kept by other saves; jobs follow a rename');
console.log('rolematch ok');
