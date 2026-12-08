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
  assert.match(html, /id="mqHomeAt"[\s\S]*value="brain"> On this computer \(the Brain\)[\s\S]*value="other"> On a Pi or other computer/);
  assert.doesNotMatch(html, /id="mqTls"/);
  assert.doesNotMatch(app, /#mqTls/);
});

test('the tick sets TLS and the Brain tick fills in localhost', () => {
  assert.match(app, /tls: where === 'cloud'/);
  assert.match(app, /if \(brain\) host\.value = 'localhost';/);
  assert.match(server, /tls: body\.where === 'cloud'/);
  assert.match(server, /body\.homeAt === 'brain' \? \{ host: 'localhost' \}/);
});
