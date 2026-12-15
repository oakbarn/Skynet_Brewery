// How is the MQTT Broker connected (Rule 6.14, OakBarn Brewery, 2026-12-08): Home network / Cloud Tick Boxes, then under Home
// On this computer (the Brain, localhost filled in) or On a Pi or other computer. No separate Encrypted (TLS) switch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const server = readFileSync(new URL('../server.js', import.meta.url), 'utf8');

test('Settings asks how the MQTT Broker is connected, with Tick Boxes, and has no TLS switch', () => {
  assert.match(html, /How is the MQTT Broker connected/);
  assert.match(html, /id="mqWhere"[\s\S]*value="home"[\s\S]*value="cloud"/);
  assert.match(html, /id="mqHomeAt"[\s\S]*value="brain"> On this computer \(the Brain\)[\s\S]*value="ha"> On Home Assistant[\s\S]*value="other"> On another Pi or computer/);
  assert.match(html, /id="mqSteps"/);
  assert.doesNotMatch(html, /id="mqTls"/);
  assert.doesNotMatch(app, /#mqTls/);
});

test('What to do: steps for each case, the Brain by its own computer', () => {
  for (const k of ['win32', 'linux', 'darwin', 'ha', 'other', 'cloud']) assert.match(app, new RegExp(`\\n  ${k}: \\[`));
  assert.match(app, /at === 'brain' \? MQ_STEPS\[S\.brainOs\] \|\| MQ_STEPS\.linux/);
  assert.match(server, /brainOs: process\.platform/);
});

test('Pi install asks to install the broker, and Move Brain has an MQTT step', () => {
  const pi = readFileSync(new URL('../install/pi/skynet-first-install-pi.sh', import.meta.url), 'utf8');
  assert.match(pi, /Install the MQTT broker \(Mosquitto\) on THIS Pi\? \[y\/N\]/);
  assert.match(pi, /listener 1883\\nallow_anonymous false\\npassword_file \/etc\/mosquitto\/passwd/);
  assert.doesNotMatch(pi, /\/6\]/);
  assert.match(app, /h\('h4', \{\}, '4\. On the NEW Brain, after the move: MQTT'\), brainMoveMqtt\(\)/);
});

test('the tick sets TLS and the Brain tick fills in localhost', () => {
  assert.match(app, /tls: where === 'cloud'/);
  assert.match(app, /if \(brain\) host\.value = 'localhost';/);
  assert.match(server, /tls: body\.where === 'cloud'/);
  assert.match(server, /body\.homeAt === 'brain' \? \{ host: 'localhost' \}/);
});
