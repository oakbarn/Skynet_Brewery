// MIT License Granted
// Copyright (c) OakBarn Brewery 2026
// 🔁 Make it Motorized / Make it Manual (OakBarn Brewery, 2026-12-25): a swapped valve's old name is renamed to the new one on Save layout
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8'), srv = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');

test('a valve swap sends its old name and the Brain renames it everywhere', () => {
  assert.match(src, /function propsValveSwap\(it\)/, 'the swap button in Properties');
  assert.match(src, /function mvToMotorized\(mv\)/);
  assert.match(src, /function motorToMv\(e\)/);
  assert.match(src, /\.\.\.layoutSwaps\(\) \}\)/, 'Save layout sends the swaps');
  assert.match(srv, /body\.swaps/, 'the Brain reads the swaps');
  assert.match(srv, /manifoldSets = [^\n]*renameElementRefs/, 'Manifold Sets follow renames');
});
