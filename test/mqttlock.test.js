// The MQTT broker password is locked like the email app password (Rule 8.5; Fritz, 2026-12-10: "Can the password be encrypted"):
// saved locked, a plain one locked at start and after a Config Editor save or backup restore, unlocked only to connect.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { seal, unseal, isSealed, _forgetKeys } from '../lib/seal.js';
import { MqttBridge } from '../lib/mqtt.js';
import { EventEmitter } from 'node:events';

const server = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');

test('the server locks the MQTT password when it is saved, at start and after a config change', () => {
  assert.match(server, /password: body\.password === undefined \? \(old\.password \?\? ''\) : seal\(DATA, String\(body\.password\)\)/);
  assert.equal((server.match(/lockMqttPassword\(\)/g) || []).length, 4);       // definition + start + Config Editor + backup restore
  assert.match(server, /new MqttBridge\(store, engine, \{ dataDir: DATA \}\)/);
  assert.match(server, /const \{ password, \.\.\.m \} = c\.mqtt;/);                // never to the browser
});

test('the bridge connects with the unlocked password', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mqlock-')); _forgetKeys();
  const locked = seal(dir, 'hops&malt');
  assert.ok(isSealed(locked)); assert.equal(unseal(dir, locked), 'hops&malt');
  const store = Object.assign(new EventEmitter(), { config: { mqtt: { enabled: true, host: '127.0.0.1', port: 1, username: 'skynet', password: locked } } });
  const b = new MqttBridge(store, new EventEmitter(), { dataDir: dir });
  b.start();
  assert.equal(b.client.o.password, 'hops&malt');
  b.client.end?.(); b.client = null;
});

test('one eye on password boxes, and the steps name the Save button', () => {
  assert.match(css, /input::-ms-reveal, input::-ms-clear \{ display: none; \}/);
  assert.doesNotMatch(app, /tick Turn on MQTT and Save/);
  assert.match(app, /then click Save MQTT and voice at the bottom of this section/);
});
