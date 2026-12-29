// Tab Link (OakBarn Brewery, 2026-12-24, Rule 5.53): two Tab Links with one Link name, on two Tabs, are one pipe or hose
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isTabLink, tabPartner, linkProblem, linkedTabs, nextLinkName, renameLink } from '../public/tablink.js';
import { connectTarget, connectChoices } from '../lib/qdhose.js';

const ip = (id, ws, tabLink, more = {}) => ({ id, kind: 'ip', workspace: ws, x: 0, y: 0, w: 40, h: 40, tabLink, label: tabLink, ...more });

test('a pair on two Tabs finds each other, by Link name in any case', () => {
  const a = ip('a', 'Hot Side', 'Wall'), b = ip('b', 'Fermentors', ' wall '), gs = [a, b];
  assert.ok(isTabLink(a)); assert.ok(!isTabLink({ kind: 'ip', id: 'c' }));
  assert.equal(tabPartner(gs, a), b); assert.equal(tabPartner(gs, b), a);
  assert.equal(linkProblem(gs, a), '');
});
test('no partner: alone, three with one name, or both on one Tab', () => {
  const a = ip('a', 'Hot Side', 'Wall');
  assert.equal(tabPartner([a], a), null); assert.match(linkProblem([a], a), /No other Tab/);
  const three = [a, ip('b', 'Fermentors', 'Wall'), ip('c', 'Cellar', 'Wall')];
  assert.equal(tabPartner(three, a), null); assert.match(linkProblem(three, a), /3 Tab Links/);
  const one = [a, ip('b', 'Hot Side', 'Wall')];
  assert.equal(tabPartner(one, a), null); assert.match(linkProblem(one, a), /same Tab/);
});
test('linked Tabs follow the pairs on and on, each Tab once', () => {
  const gs = [ip('a', 'Hot Side', 'L1'), ip('b', 'Fermentors', 'L1'), ip('c', 'Fermentors', 'L2'), ip('d', 'Outside', 'L2'), ip('e', 'Cellar', 'L3')];
  assert.deepEqual(linkedTabs(gs, 'Hot Side'), ['Hot Side', 'Fermentors', 'Outside']);
  assert.deepEqual(linkedTabs(gs, 'Cellar'), ['Cellar']);
  assert.deepEqual(linkedTabs([], 'Hot Side'), ['Hot Side']);
});
test('next Link name, and a rename takes the partner along', () => {
  assert.equal(nextLinkName([ip('a', 'X', 'Link_1'), ip('b', 'Y', 'link_2')]), 'Link_3');
  const a = ip('a', 'Hot Side', 'Wall'), b = ip('b', 'Fermentors', 'Wall'), gs = [a, b];
  a.tabLink = 'Through_Wall';
  assert.equal(renameLink(gs, a, 'Wall'), b); assert.equal(b.tabLink, 'Through_Wall'); assert.equal(tabPartner(gs, a), b);
  const c = ip('c', 'Hot Side', 'Lone'); c.tabLink = 'Lone2';
  assert.equal(renameLink([c], c, 'Lone'), null, 'no partner: nothing else changes');
});
test('a Quick Disconnect hose connects to the Tab Link on its own Tab, though both ends carry the same Label', () => {
  const hose = { id: 'h1', kind: 'pipe', hose: true, qd: true, name: 'Hose_1', workspace: 'Fermentors', from: 'b', points: [[0, 0], [50, 50]] };
  const cfg = { graphics: [ip('a', 'Hot Side', 'Link_1', { name: 'IP_1' }), ip('b', 'Fermentors', 'Link_1', { name: 'IP_2' }), ip('c', 'Fermentors', 'Link_2', { name: 'IP_3' }), hose] };
  assert.equal(connectTarget(cfg, hose, 'Link_2').to, 'c');
  assert.match(connectTarget(cfg, hose, 'Link_1').error, /end the hose hangs from/, 'its own Tab\'s Link_1 is found, not the Hot Side one');
  assert.ok(connectChoices(cfg, hose).some(([n, w]) => n === 'IP_3' && w === 'Tab Link'));
});

// OakBarn Brewery, 2026-12-29: "if a hose is drawn to a tab it appears on that tab"; "Make the 200 px Blue Dot a default setting"
test('a hose drawn or dropped on another Tab goes on there; QD bend dots are a Default setting', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /function hoseDrawnToTab\(w\)/);
  assert.match(app, /if \(hoseDrawnToTab\(w\)\) return;/, 'a Tab button click while drawing a hose carries it over');
  assert.match(app, /function hoseToTab\(p, k, tabName\)/);
  assert.match(app, /hoseToTab\(it, k, w\.name\)/, 'a loose end dropped on a Tab button carries it over');
  assert.match(app, /\['qdBendPx', 'QD Hose Bend Dot every \(px\)', 'num'/, 'the spacing is on Default settings');
  assert.match(app, /const qdBendPx = \(\) => \+S\.config\.brewDefaults\?\.qdBendPx >= 50/);
  assert.match(app, /QD_BEND_PX = 200/);
});
