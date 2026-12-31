// Brewing guides (Rule 11.18, Help 270): ☰ Menu > Brewing guides lists the oakbarnbrewery.com how-to pages, and only those.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GUIDE_GROUPS, GUIDES_INDEX, allGuides, guideUrl } from '../public/brewguides.js';
import { menuTopic } from '../public/helpmap.js';

const all = allGuides();
assert.ok(all.length >= 27, 'every guide on the site is listed');
for (const g of all) {
  assert.match(g.url, /^https:\/\/oakbarnbrewery\.com\/brewing\/[a-z0-9-]+\.html$/, `${g.title}: only an oakbarnbrewery.com guide page`);
  assert.ok(g.title.trim() && g.tip.trim(), `${g.file}: a title and a hover tip`);
  assert.doesNotMatch(g.tip + g.title, /Fritz|Rule \d|amazon|amzn/i, `${g.file}: plain words, no shop links`);
}
assert.equal(new Set(all.map(g => g.file)).size, all.length, 'no guide listed twice');
assert.equal(new Set(GUIDE_GROUPS.map(g => g[0])).size, GUIDE_GROUPS.length, 'no group twice');
assert.equal(GUIDES_INDEX, 'https://oakbarnbrewery.com/brewing/');
assert.equal(guideUrl('mashing.html'), 'https://oakbarnbrewery.com/brewing/mashing.html');

// the ☰ Menu tab, its Help page and its yellow ?
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
assert.match(app, /key: 'brewguides', title: 'Brewing guides'/, 'the ☰ Menu tab is there');
assert.deepEqual(menuTopic('brewguides', 'Brewing guides'), ['brewing-guides']);
assert.ok(fs.existsSync(new URL('../help/270-brewing-guides.md', import.meta.url)), 'Help 270');
console.log('brewguides ok');
