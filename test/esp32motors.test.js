// The ESP32 firmware has HX711 scales and stepper motors (firmware esp32-1.3; OakBarn Brewery, 2026-12-24: "Build both the steeper and
// the scale onto the ESP-32"), the same commands as the Mega's (firmware/Skynet_Board). GitHub builds it for every chip.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const fw = fs.readFileSync(new URL('../firmware/ESP32_Skynet/ESP32_Skynet.cpp', import.meta.url), 'utf8');
assert.match(fw, /FIRMWARE = "esp32-1\.[3-9]"/);
assert.match(fw, /#include <HX711\.h>/); assert.match(fw, /#include <AccelStepper\.h>/);
assert.match(fw, /kind == "HX"/); assert.match(fw, /say\("W", hxDt\[i\]/, 'W <DT pin> <raw>, as the Mega');
assert.match(fw, /kind == "STEP" \|\| kind == "STEP4"/); assert.match(fw, /kind == "HOME"/);
assert.match(fw, /op == "GO" .* motorCommand\(op/);
assert.doesNotMatch(fw, /not in the ESP32 firmware yet/, 'no more "use a Mega" refusals');
assert.match(fw, /void allOff\(\) \{\n  haltMotors\(\);/, 'all Off (lost link) stops the motors too');
assert.match(fw, /SP " \) \+ m\.id|String\("SP "\) \+ m\.id/);
const wf = fs.readFileSync(new URL('../.github/workflows/esp32-firmware.yml', import.meta.url), 'utf8');
assert.match(wf, /"HX711@0\.7\.0" "AccelStepper@1\.64"/, 'the build gets both libraries');
for (const f of ['help/260-load-firmware.md', 'help/fr/260-load-firmware.md']) assert.doesNotMatch(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /Not in the ESP32 firmware yet|Pas encore dans le firmware ESP32/, f);
console.log('esp32motors ok');
