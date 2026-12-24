// The Feather M0 fermentation log (OakBarn Brewery, 2026-12-24: "OK that is the plan", the 8-byte reading; "Ok THat seems like a plan").
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const here = path.dirname(new URL(import.meta.url).pathname);
const sb = fs.readFileSync(path.join(here, '../firmware/Skynet_Board/Skynet_Board.cpp'), 'utf8');
assert.match(sb, /CHIP = "featherM0"; const char\* FIRMWARE = "m0-1\.1"/);
const a = sb.indexOf('#if SK_M0\n// ---- the fermentation log, Feather M0'), b = sb.indexOf('\n#endif\n', a);
assert.ok(a > 0 && b > a, 'the M0 log block');
const block = sb.slice(sb.indexOf('\n', a) + 1, b);
assert.match(block, /struct Rec8 \{ uint32_t t; int16_t v; uint8_t slot; uint8_t f; \}/, 'an 8-byte reading');
assert.match(block, /LOG_TABLE = 0x20000UL/, 'above the program');
assert.match(block, /fsOk = \(uint32_t\)&__etext/, 'a program grown into the log area turns the log off');
assert.doesNotMatch(block, /holdStart|CFG HOLD/, 'no fermentor hold on the M0 (Rule 6.3)');
for (const re of [/#if SK_8266 \|\| SK_M0\n  if \(cmd == "LOG\?"\) \{ sendLog\(\); return; \}/, /#if SK_8266 \|\| SK_M0\n    if \(pin > 0\) setClock/,
  /#if SK_8266 \|\| SK_M0\n  logStart\(\);/, /#if SK_8266 \|\| SK_M0\n  static bool wasTripped/, /#if SK_8266 \|\| SK_M0\n    owDropRest\(\);/]) assert.match(sb, re);
for (const f of ['../help/260-load-firmware.md', '../help/fr/260-load-firmware.md']) assert.match(fs.readFileSync(path.join(here, f), 'utf8'), /m0-1\.1/);
console.log('m0log ok');
// run the block itself on this computer (flash mapped at the M0's own addresses), when a C++ compiler is here
let gpp = true; try { execFileSync('g++', ['--version'], { stdio: 'ignore' }); } catch { gpp = false; }
if (!gpp || process.platform !== 'linux') console.log('m0log sim skipped (no g++ on Linux)');
else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm0sim-'));
  fs.writeFileSync(path.join(dir, 'block.inc'), block.replace(/^extern uint32_t __etext.*$/m, '').replaceAll('(uint32_t)&__', '__'));
  for (const f of ['host.h', 'main.cpp']) fs.copyFileSync(path.join(here, 'm0sim', f), path.join(dir, f));
  execFileSync('g++', ['-std=c++17', '-O1', '-w', '-o', path.join(dir, 'sim'), path.join(dir, 'main.cpp')], { cwd: dir, stdio: 'inherit' });
  console.log(execFileSync(path.join(dir, 'sim'), { encoding: 'utf8' }).trim());
  fs.rmSync(dir, { recursive: true, force: true });
}
