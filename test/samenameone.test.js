// Two BruControl items with the same name (OakBarn Brewery markup, 2026-12-28: "Only one will be selected so the name can be a normal
// Skynet one"): only the ticked one is imported, so it gets the plain Skynet name, never _2, whichever of the two is picked; the glitch
// pop-up shows one Becomes cell for the pair.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { importBruControl } from '../lib/bruimport.js';

const xml = `<?xml version="1.0"?><Configuration xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Devices/>
<Workspaces><Workspace><Name>Brew Day</Name><Elements>
 <Element i:type="AlarmElement"><ID>a1</ID><Name>SpargeIndicator</Name><DisplayName>Sparge Indicator</DisplayName><X>770</X><Y>170</Y><Width>50</Width><Height>50</Height></Element>
 <Element i:type="AlarmElement"><ID>a2</ID><Name>SpargeIndicator</Name><DisplayName>SPARGE ALARM</DisplayName><X>690</X><Y>320</Y><Width>50</Width><Height>50</Height></Element>
</Elements></Workspace></Workspaces><Processes/></Configuration>`;
const names = skips => importBruControl(xml, { skips, labels: { a1: 'Sparge Indicator', a2: 'Sparge Indicator' } }).conv.elements.map(e => e.name);
const top = names(['a2']), low = names(['a1']);
assert.equal(top.length, 1); assert.equal(low.length, 1);
assert.ok(!/_2_/.test(top[0]) && !/_2_/.test(low[0]), `no _2: ${top} / ${low}`);
assert.equal(low[0], top[0], 'the same plain name whichever one is kept');
const r = importBruControl(xml, { skips: ['a1'] });
assert.ok(!r.report.renames.some(x => x.to.includes('_2')), 'the one left out leaves no rename behind');

const js = fs.readFileSync(new URL('../public/importer/importer.js', import.meta.url), 'utf8');
assert.ok(js.includes('class="sameSky sameBecomes"') && js.includes('rowspan="${g.items.length}"'), 'one Becomes cell for the pair');
assert.ok(js.includes('function sameConv(g, pick)'), 'its name made with the other one left out');
console.log('samenameone tests passed');
