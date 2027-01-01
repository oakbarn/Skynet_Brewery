// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Brew Day panel of a brewery the Setup Interview built (OakBarn Brewery, 2027-01-01, his One Pot Brew House: "No standard Brew Day
// Process widgets on the left"; Rule 16.19, lib/brewpanel.js):
// 1. a build with no job Device (no probe, no heater) put its Brew Day Widgets on the first Tab in the list, a hidden one: now the Tab
//    of the Hot Side vessels
// 2. the panel (Step text, Next bar, Name of Brew, Step timer, Start / Stop / New, Brew day timer) goes down the left of that Tab,
//    under what is already there; none when the Tab has one (the samples' BrewDay_Flow panel is never touched)
// 3. the Alarms go on the free right side, the Override blue under the Step timer
// 4. the Brew Day Processes get the lines that fill the panel; Start / Stop / New are made for the Brew Day built
// 5. Build the Brew Day makes the panel first, and its Step timer is the Mash and Boil timer when none is picked
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { brewPanel, hasPanel, panelOf, panelNames, hotSideTab, panelLines, panelProcesses, freePlace, mayWrite, PANEL_MARK, BREW_START, BREW_STOP, BREW_NEW } from '../lib/brewpanel.js';
import { brewTab, brewWidgets } from '../lib/processwidgets.js';
import { compile } from '../lib/engine.js';

const onePot = () => ({
  workspaces: [{ name: 'Main', id: 'MA', hidden: true }, { name: 'Brew House', id: 'BH', width: 1900, height: 1000 }, { name: 'Equipment', id: 'EQ' }, { name: 'Fermentor', id: 'FE' }],
  elements: [],
  graphics: [{ id: 'f1', kind: 'vessel', vesselType: 'vessel', vtype: 'Fermentor', workspace: 'Fermentor', name: 'F1', x: 100, y: 100, w: 100, h: 100 },
    { id: 'v1', kind: 'vessel', vesselType: 'vessel', vtype: 'Brew Kettle', workspace: 'Brew House', name: 'BK_Vessel', label: 'My Brew Pot', x: 880, y: 640, w: 150, h: 100 }],
});

// 1. the Brew Day's Tab
{ const c = onePot();
  assert.equal(brewTab(c, {}), 'Brew House', 'no job Device: the Tab of the Hot Side vessel, not the hidden first Tab');
  assert.equal(hotSideTab({ workspaces: [{ name: 'Main', hidden: true }, { name: 'Brew House' }], graphics: [] }), 'Brew House', 'no vessel: the first Tab not hidden');
  c.elements.push({ name: 'Probe_1', type: 'temperature', workspace: 'Equipment' });
  assert.equal(brewTab(c, { Boil_Probe: 'Probe_1' }), 'Equipment', 'a job Device still tells it');
}

// 2. the panel
{ const c = onePot(), bp = brewPanel(c, 'Brew House'), n = panelNames('BH');
  assert.deepEqual(bp.added.sort(), Object.values(n).sort(), 'all eight items');
  assert.equal(c.elements.length, 0, 'the config is left as it is');
  const all = [...bp.elements, ...bp.graphics], get = x => all.find(e => e.name === x);
  assert.equal(get(n.top).y, 0); assert.equal(get(n.top).x, 0, 'down the left, as the sample');
  assert.equal(get(n.start).process, BREW_START); assert.equal(get(n.start).hideRunning, true); assert.equal(get(n.start).brewPanel, true);
  assert.equal(get(n.stop).process, BREW_STOP); assert.equal(get(n.newDay).process, BREW_NEW);
  assert.equal(get(n.stepTimer).type, 'timer'); assert.equal(get(n.dayTimer).timerType, 'countup');
  assert.ok(bp.workspaces.find(w => w.name === 'Brew House').stepPanel, 'the sample\'s step panel catch-up leaves it alone');
  // nothing covered: a Widget on the left already, the panel goes under it
  const c2 = onePot(); c2.elements.push({ name: 'Manual_Pump', workspace: 'Brew House', x: 20, y: 20, w: 150, h: 150 });
  const bp2 = brewPanel(c2, 'Brew House'), top2 = bp2.graphics.find(g => g.name === n.top);
  assert.equal(top2.y, 190, 'under the Manual Pump'); assert.ok(bp2.workspaces.find(w => w.name === 'Brew House').height >= 190 + 1014, 'the Tab taller');
  // a Tab with a panel (the 3 Vessel sample's) gets none
  const s = onePot(); s.elements.push({ name: 'wgt_PSW_Start~Brew~Day_BH', type: 'processWidget', process: 'BrewDay_Flow', workspace: 'Brew House', x: 0, y: 736, w: 125, h: 80 });
  assert.ok(hasPanel(s, 'Brew House')); assert.equal(brewPanel(s, 'Brew House').added.length, 0, 'the sample panel is never doubled');
  // the real sample
  const sample = JSON.parse(fs.readFileSync(new URL('../samples/configs/three-vessel-one-pump/config.json', import.meta.url), 'utf8'));
  assert.ok(hasPanel(sample, 'Brew House'), 'the 3 Vessel sample has its own'); assert.equal(panelOf(sample, 'Brew House'), null);
}

// 3. the Alarms and the Override with the panel
{ const c = onePot(), bp = brewPanel(c, 'Brew House'); Object.assign(c, { elements: bp.elements, graphics: bp.graphics, workspaces: bp.workspaces });
  const n = panelOf(c, 'Brew House'); assert.equal(n.stepTimer, 'wgt_TMR_Step~timer_BH');
  const w = brewWidgets(c, {}, {});
  assert.equal(w.added.length, 3);
  const ovr = w.graphics.find(g => g.kind === 'override'), st = w.elements.find(e => e.name === n.stepTimer);
  assert.equal(ovr.workspace, 'Brew House'); assert.equal(ovr.backColor, '#2e86de', 'blue'); assert.equal(ovr.y, st.y + 136, 'under the Step timer');
  for (const a of w.elements.filter(e => e.type === 'alarm')) {
    assert.equal(a.workspace, 'Brew House'); assert.ok(a.x >= 530, `${a.name} on the right side, off the panel`);
    for (const o of [...w.elements, ...w.graphics].filter(o => o !== a && o.workspace === 'Brew House' && Number.isFinite(+o.w)))
      assert.ok(a.x >= o.x + o.w || o.x >= a.x + a.w || a.y >= o.y + o.h || o.y >= a.y + a.h, `${a.name} not over ${o.name}`);
  }
  // without a panel, as before
  const plain = brewWidgets(onePot(), {}, {});
  assert.equal(plain.graphics.find(g => g.kind === 'override').backColor, '#c0392b');
  assert.equal(plain.elements.find(e => e.type === 'alarm').workspace, 'Brew House', 'and on the Brew House too');
  assert.deepEqual(freePlace({ workspaces: [{ name: 'T', width: 1000 }] }, 'T', 200, 100, []), { x: 780, y: 20 });
  // a hose is kept clear too (its box is round its points)
  assert.deepEqual(freePlace({ workspaces: [{ name: 'T', width: 1000 }] }, 'T', 200, 100, [{ kind: 'pipe', points: [[900, 0], [900, 300]] }]), { x: 780, y: 320 }, 'under the hose, off it');
  // the Fermentors Alarm (it shows the Process alarms too) on the Fermentor Tab does not take the Brew Day Alarm's place on the Brew House
  const f = onePot(); f.elements.push({ workspace: 'Fermentor', name: 'wgt_ALM~USR_Fermentors_FE', type: 'alarm', alarmClass: 'user', kind: 'brewflow', processAlarms: true, x: 935, y: 60, w: 280, h: 120 });
  const fw = brewWidgets(f, {}, {});
  assert.ok(fw.elements.some(e => e.type === 'alarm' && e.processAlarms && e.workspace === 'Brew House'), 'a Brew Day Alarm on the Brew House');
}

// 4. the Processes
{ const n = panelNames('BH');
  const out = [{ name: 'Brew_1_PreBrew', text: '//Brew_1_PreBrew\n// risk\nha_power_on\nstep 1.00000 "Recipe"\nask_recipe\nask "Check"\n\nstart Brew_2_Boil\n' },
    { name: 'Brew_2_Boil', text: '//Brew_2_Boil\nstep 2.00000 "Up to the boil"\nwait_boil\n' }];
  const lines = panelLines(out, n, ['PreBrew', 'Boil']);
  const t1 = lines[0].text.split('\n'), t2 = lines[1].text.split('\n');
  assert.equal(t1[2], 'wgt_TXT_Step~Next_BH = "Step 1 of 2: PreBrew"', 'the Next bar first, after the comments');
  assert.equal(t1[t1.indexOf('step 1.00000 "Recipe"') + 1], 'wgt_TXT_Step~Text~Top_BH = "Recipe"');
  assert.equal(t1[t1.indexOf('ask_recipe') + 1], 'wgt_TXT_Brew_BH = skn_rcp_Name');
  assert.equal(t2[1], 'wgt_TXT_Step~Next_BH = "Step 2 of 2: Boil"');
  assert.equal(panelLines(out, null), out, 'no panel: the Processes as built');
  const procs = panelProcesses(n, out.map(x => x.name), ['wgt_ALM~HD_Hop~Alerts_BH']);
  assert.deepEqual(procs.map(p => p.name), [BREW_START, BREW_STOP, BREW_NEW]);
  for (const p of [...procs, ...lines]) assert.deepEqual(compile(p.text).errors, [], `${p.name} compiles`);
  const start = procs[0].text;
  assert.ok(start.includes('start Brew_1_PreBrew') && start.includes('wait not (Brew_1_PreBrew.running or Brew_2_Boil.running)'), 'on until the last Brew Day Process ends');
  assert.ok(start.includes(`start "${n.dayTimer}"`));
  assert.ok(!/wait_boil|\.temp|Probe/.test(procs.map(p => p.text).join('\n')), 'nothing waits on a probe');
  for (const p of procs) assert.ok(p.text.includes(PANEL_MARK), `${p.name} carries the mark`);
  for (const p of procs.slice(1)) for (const x of ['stop "Brew_Day_Start"', 'stop "Brew_1_PreBrew"', 'stop "Brew_2_Boil"', 'all_pumps_off', 'all_heaters_off', 'stop_hop_alerts', 'wgt_ALM~HD_Hop~Alerts_BH = false'])
    assert.ok(p.text.includes(x), `${p.name}: ${x}`);
  assert.ok(procs[2].text.includes('pick_recipe') && procs[2].text.includes('restart "Brew_Day_Start"'));
  // one the brewer changed is kept
  const eng = t => ({ exists: () => t !== null, read: () => t });
  assert.ok(mayWrite(eng(null), BREW_STOP)); assert.ok(mayWrite(eng(procs[1].text), BREW_STOP)); assert.ok(!mayWrite(eng('//Brew_Day_Stop\nall_pumps_off\n'), BREW_STOP));
}

// 5. Build the Brew Day
{ const srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8'), i = srv.indexOf("p === '/ui/brewprocess/build' && m === 'POST'"), body = srv.slice(i, i + 4000);
  assert.ok(body.indexOf('brewPanel(store.config, bTab)') < body.indexOf('buildBrewDay('), 'the panel is made before the Brew Day Processes');
  assert.ok(body.includes("for (const j of ['Mash_Timer', 'Boil_Timer']) if (!setup0.fields[j]) { setup0.fields[j] = panel.stepTimer;"), 'the Step timer for a job left blank');
  assert.ok(body.includes('out = panelLines(out, panel,'), 'the panel lines');
  assert.ok(body.includes('panelProcesses(panel, out.map(x => x.name), alarms)') && body.includes('!mayWrite(engine, name)'), 'Start / Stop / New, one the brewer changed kept');
}
// 6. Save and Build all with an All in One from a Template (a BrewZilla): a const made inside its block hid the build's list of what it
//    made, so the build stopped with "Cannot access 'made' before initialization" (found by the replay of 2027-01-01)
{ const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), i = app.indexOf('async function buildBrewery(a, how) {'), j = app.indexOf('\n}\n', i);
  const body = app.slice(i, j);
  assert.equal((body.match(/\b(?:const|let|var)\s+made\b/g) || []).length, 1, 'only the build\'s own list is called made');
  assert.ok(body.includes('const known = !own && tg !== \'vessel\' ? aioModelsOf(S.config.brewDefaults)'), 'the maker\'s data is called known');
}
console.log('brewpanel ok');
