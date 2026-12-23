// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// The Setup Interview after an import (Rule 2.75, 2026-12-23): 🔄 Start Over only when there is something to lose, and ⧉ Copy on a
// vessel's Size and Parts pages copies only that page
import assert from 'node:assert/strict';
import { importPickAnswers, startOverLoses, startOverWarn, startOverLine, START_OVER_WARN, copyVesselPage, VESSEL_PAGE_COPY } from '../public/setupinterview.js';

const list = [{ id: 'units' }, { id: 'brewerType' }, { id: 'potKind' }, { id: 'vesselCount' }, { id: 'interfaceCount' }];
// a first run: nothing after the page, so no Start Over
assert.equal(startOverLoses({ setupAnswered: ['units', 'brewerType', 'potKind'] }, 'potKind', list), false);
assert.equal(startOverLoses({}, 'potKind', list), false);
assert.equal(startOverLoses(null, 'potKind', list), false);
// a later answer, imported Ports or a finished interview: something to lose
assert.equal(startOverLoses({ setupAnswered: ['units', 'vesselCount'] }, 'potKind', list), true);
assert.equal(startOverLoses({ importPorts: { items: [{ key: 'a' }] } }, 'potKind', list), true);
assert.equal(startOverLoses({ importPorts: { items: [] } }, 'potKind', list), false);
assert.equal(startOverLoses({ setupFinished: true }, 'potKind', list), true);
// How many Interfaces keeps what is before it: an answer on that page is lost, one before it is not
assert.equal(startOverLoses({ setupAnswered: ['vesselCount'] }, 'vesselCount', list), false);
assert.equal(startOverLoses({ setupAnswered: ['interfaceCount'] }, 'vesselCount', list), true);
// the warning says what is lost
assert.match(startOverWarn(true), /after this page/);
assert.match(startOverWarn(false), /from this page on/);
assert.equal(START_OVER_WARN, startOverWarn(false));
assert.notEqual(startOverLine(true), startOverLine(false));

// ⧉ Copy on the Size and Parts pages
assert.deepEqual('v2Size'.match(VESSEL_PAGE_COPY).slice(1), ['2', 'Size']);
assert.deepEqual('v3Parts'.match(VESSEL_PAGE_COPY).slice(1), ['3', 'Parts']);
assert.equal(VESSEL_PAGE_COPY.test('v2Box'), false);
const a = { v1Size: { height: 15.5, diameter: 24.625, stated: 15 }, v1Parts: {}, v2Parts: { outlet: true, probe: true }, v2Box: { label: 'HLT' } };
const c = copyVesselPage(a, 1, 3, 'Size');
assert.deepEqual(c, { v3Size: { height: 15.5, diameter: 24.625, stated: 15 } });
c.v3Size.height = 1; assert.equal(a.v1Size.height, 15.5);      // a copy, not a link
assert.deepEqual(copyVesselPage(a, 2, 3, 'Parts'), { v3Parts: { outlet: true, probe: true } });
assert.deepEqual(copyVesselPage(a, 1, 3, 'Parts'), {});      // nothing to copy: no answer changes
assert.deepEqual(copyVesselPage(a, 4, 3, 'Size'), {});
// an imported probe: Temperature Probe starts ticked on the parts page, only while that page has no answer yet
assert.deepEqual(importPickAnswers({ label: 'HLT', probes: [{ probeType: '' }] }, 2, {}).v2Parts, { probe: 'fmlc' });
assert.equal(importPickAnswers({ label: 'HLT', probes: [] }, 2, {}).v2Parts, undefined);
assert.equal(importPickAnswers({ label: 'HLT', probes: [{}] }, 2, { v2Parts: { tangential: 'fll' } }).v2Parts, undefined);
console.log('interviewafterimport ok');
