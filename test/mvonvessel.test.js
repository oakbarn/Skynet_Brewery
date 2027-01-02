// A Manual Valve (a Spigot too) joined IP to IP on a vessel's opening is in proportion to the vessel on a normal Tab (Rule 5.29, Rule 5.56;
// 2027-01-02: a Spigot on the Brew House drawn nearly as big as its pot). Fails if sizeFitting stops taking the vessel's valve size or
// stops keeping the joined end on the vessel's IP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fn = app.slice(app.indexOf('function mvOnVessel(g)'), app.indexOf('// Skynet gives every pipe, hose, fitting and IP widget a fixed name'));
assert.ok(fn.length > 100, 'mvOnVessel and sizeFitting are there');
assert.match(fn, /if \(!isMv\(g\) \|\| isTapMv\(g\) \|\| !draft \|\| g\.chainOf\) return null;/, 'Manual Valves only (a Hose Bib is on a wall, not a vessel)');
assert.match(fn, /p\.kind !== 'pipe' \|\| !p\.direct/, 'joined IP to IP');
assert.match(fn, /v\.kind !== 'vessel' \|\| isUnit\(v\)/, 'on a vessel, not a pipe fitting');
assert.match(fn, /vesselGroup\(v\)\]\.find\(o => o !== g && isMv\(o\) && \+o\.vk > 0 && \+o\.vk < 1\)/, "the vessel's own valves' size");
assert.match(fn, /const onV = mvOnVessel\(g\); if \(onV\) \{ if \(onV\.vk\) g\.vk = onV\.vk; else delete g\.vk; \}/, 'sizeFitting takes it');
assert.match(fn, /let S = \(5 \* majorityWidth\(on\) \|\| 5 \* defaultWidth\(g\.workspace, g\)\) \* vkOf\(g\);/, 'drawn at that size (vkOf: full size on the Build Tab)');
assert.match(fn, /const end = onV\?\.at && mvEnds\(g\)\.find\(q => q\.id === onV\.mine\); if \(end\) \{ g\.x \+= onV\.at\[0\] - end\.c\[0\]; g\.y \+= onV\.at\[1\] - end\.c\[1\]; \}/, "its joined end stays on the vessel's IP");
console.log('mvonvessel ok');
