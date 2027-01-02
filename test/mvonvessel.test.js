// A Manual Valve joined on a vessel's opening, or a Spigot standing on a vessel (a pot with no outlet), is in proportion to the vessel on a
// normal Tab, through Finish Build, Save layout and a reload (Rule 5.29, Rule 5.56; OakBarn Brewery, 2027-01-02: "it was enlarged as normal
// on the build tab. On a normal tab it needs to be proportional"). Fails if any step of that comes back full size.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fn = app.slice(app.indexOf('const ON_VESSEL_VK = 0.3;'), app.indexOf('// Skynet gives every pipe, hose, fitting and IP widget a fixed name'));
assert.ok(fn.length > 100, 'mvOnVessel and sizeFitting are there');
assert.match(fn, /if \(!isMv\(g\) \|\| isTapMv\(g\) \|\| !draft \|\| g\.chainOf\) return null;/, 'Manual Valves only; the vessel\'s own chain is sized with it');
assert.match(fn, /p\.kind !== 'pipe' \|\| !p\.direct/, 'joined IP to IP');
assert.match(fn, /v\.kind !== 'vessel' \|\| isUnit\(v\)/, 'on a vessel, not a pipe fitting');
assert.match(fn, /return o \? \+o\.vk : \+g\.vk > 0 && \+g\.vk < 1 \? \+g\.vk : ON_VESSEL_VK;/, "the vessel's own valves' size, else its own (scaled with the vessel), else the Rule's 30%");
// a vessel resized on a normal Tab takes a Spigot standing on it along, in proportion, as its own valves (scaleVesselGroup's extra)
assert.match(app, /if \(!g\.freeSize\) n = scaleVesselGroup\(g, w !== \+g\.w \? w \/ \(\+g\.w \|\| w\) : hh \/ \(\+g\.h \|\| hh\), spigots\);/);
assert.match(fn, /const isSpigot = g => isMv\(g\) && \(g\.spigot \|\| /, 'a Spigot');
assert.match(fn, /if \(!isSpigot\(g\)\) return null;/, 'only a Spigot counts as on a vessel without a join');
assert.match(fn, /const onV = mvOnVessel\(g\); if \(onV\) g\.vk = onV\.vk;/, 'sizeFitting takes it');
assert.match(fn, /\* vkOf\(g\);/, 'drawn at that size (vkOf: full size on the Build Tab)');
assert.match(fn, /q\.id === onV\.mine\); if \(end\) \{ g\.x \+= onV\.at\[0\] - end\.c\[0\]; g\.y \+= onV\.at\[1\] - end\.c\[1\]; \}/, "its joined end stays on the vessel's IP");
assert.match(fn, /p\.from === q\.id \? 0 : p\.to === q\.id \? p\.points\.length - 1 : -1; if \(k >= 0\) p\.points\[k\] = /, 'a hose on its spout follows the spout');
// Save layout sizes every Tab (sizeToPipes), so what is saved is the proportional size, not the Build Tab's
assert.match(app, /function sizeToPipes\(wsn\) \{\n  if \(!draft\) return;\n  for \(const g of draft\.graphics\.filter\(g => g\.workspace === wsn && isMv\(g\) && autoSized\(g\) && mvOnVessel\(g\)\)\) sizeFitting\(g\);/);
assert.match(app, /for \(const w of draft\.workspaces\) sizeToPipes\(w\.name\);/, 'Save layout runs it on every Tab');
assert.match(app, /const vkOf = o => \+o\?\.vk > 0 && \+o\.vk < 1 \? \(isSightGlass\(o\) \|\| previewing \|\| !L\(\)\.workspaces\.find\(w => w\.name === o\.workspace\)\?\.build \? \+o\.vk/, 'normal Tab: vk; Build Tab: full size');
console.log('mvonvessel ok');
