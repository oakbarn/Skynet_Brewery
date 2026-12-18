// A vessel's or fermentor's page heading shows its Label (OakBarn Brewery, 2026-12-18: "On these vessels add the label that was inputed by the
// user so they know which vessel they are working on"; "and label here as well" on How is Fermentor 2 cooled?)
import assert from 'node:assert/strict';
import { SETUP_QUESTIONS, headOf } from '../public/setupinterview.js';
const a = { vesselCount: 3, v2Label: 'Mash Tun', vesselLabel: 'HLT', fermentorCount: 2, f2Label: 'Ferment 2' };
const head = id => headOf(SETUP_QUESTIONS.find(q => q.id === id), a);
assert.equal(head('v2Size'), 'Size of Vessel 2 (Mash Tun)');
assert.equal(head('v2Heat'), 'Vessel 2 of 3 (Mash Tun)');
assert.equal(head('f2Cool'), 'Cold Side: Fermentor 2 of 2 (Ferment 2)');
assert.equal(head('v1Size'), 'Size of Vessel 1', 'no Label typed: the heading as before');
assert.equal(head('vesselSize'), 'Size of your vessel (HLT)');
assert.equal(head('vesselCount'), 'Number of Hot Side Vessels');
console.log('vessel Label in page headings tests passed');
