// Panel version: version.json (stamped by GitHub on every merge) and the "up to date" check
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readVersion, VersionCheck, newestRelease } from '../lib/version.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-ver-'));
fs.mkdirSync(path.join(root, 'lib'));
fs.writeFileSync(path.join(root, 'server.js'), '// panel');
assert.deepEqual(readVersion(root), { version: '' }, 'no version.json: not stamped');

const stamp = (v, extra = {}) => fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ version: v, merged: '2026-10-21T16:00:00Z', commit: 'abcdef1234', repo: 'oakbarn/Skynet_Brewery', branch: 'claude/project-thread-vzxi0a', ...extra }));
stamp('not a version');
assert.equal(readVersion(root).version, '', 'a wrong name is ignored');
stamp('Skynet-v.20261021_16_00');
const v = readVersion(root);
assert.equal(v.version, 'Skynet-v.20261021_16_00');
assert.equal(v.commit, 'abcdef1');

const gh = (version, status = 200, more = []) => async url => {
  assert.equal(url, 'https://api.github.com/repos/oakbarn/Skynet_Brewery/releases?per_page=30');
  return { ok: status === 200, status, text: async () => JSON.stringify([...more, { tag_name: version, prerelease: true, draft: false }]) };
};
assert.equal((await new VersionCheck(v, gh('Skynet-v.20261021_16_00')).latest()).state, 'current');
const old = await new VersionCheck(v, gh('Skynet-v.20261022_08_15')).latest();
assert.equal(old.state, 'old');
assert.match(old.text, /Skynet-v\.20261022_08_15/);
assert.equal((await new VersionCheck(v, gh('Skynet-v.20261021_16_00_2')).latest()).state, 'old', 'a second merge in the same minute is newer');
assert.equal((await new VersionCheck(v, gh('', 404)).latest()).state, 'unknown', 'private or missing: cannot check');
assert.equal((await new VersionCheck(v, async () => { throw new Error('offline'); }).latest()).state, 'unknown');
assert.equal((await new VersionCheck({ version: '' }, gh('x')).latest()).state, 'unknown', 'not stamped: nothing to compare');

// someone else's copy (a fork): their GitHub user name instead of Skynet
stamp('brewer-42-v.20261021_16_00');
const fork = readVersion(root);
assert.equal(fork.version, 'brewer-42-v.20261021_16_00');
assert.equal((await new VersionCheck(fork, gh('brewer-42-v.20261021_16_00')).latest()).state, 'current');
assert.equal((await new VersionCheck(fork, gh('brewer-42-v.20261101_09_00')).latest()).state, 'old', 'newer by date, whatever the name');
// the highest merged pull request number in front (since 2026-10-22); older names without it still count
stamp('PR85_Skynet-v.20261022_18_05');
const pr = readVersion(root);
assert.equal(pr.version, 'PR85_Skynet-v.20261022_18_05');
assert.equal((await new VersionCheck(pr, gh('PR86_Skynet-v.20261022_19_00')).latest()).state, 'old');
assert.equal((await new VersionCheck(v, gh('PR85_Skynet-v.20261022_18_05')).latest()).state, 'old', 'an old name compared with a new one');
assert.equal((await new VersionCheck(pr, gh('PR85_Skynet-v.20261022_18_05')).latest()).state, 'current');
stamp('PR_Skynet-v.20261022_18_05');
assert.equal(readVersion(root).version, '', 'PR needs a number');
stamp('PR85-Skynet-v.20261022_18_05x');
assert.equal(readVersion(root).version, '', 'a wrong ending is ignored');
stamp('bad name!-v.20261021_16_00');
assert.equal(readVersion(root).version, '', 'only GitHub user name characters');
stamp('Skynet-v.20261021_16_00');

// Releases (Rule 9.23): test builds are Pre-releases; once a public Release exists, only public ones count
const rel = (t, pre = true, draft = false) => ({ tag_name: t, prerelease: pre, draft });
assert.equal(newestRelease([]), null);
assert.equal(newestRelease([rel('Skynet-Sounds', false), rel('Skynet-Music-Pack', false)]), null, 'media Releases are not versions');
assert.deepEqual(newestRelease([rel('PR2_Skynet-v.20261222_10_00'), rel('PR1_Skynet-v.20261221_10_00')]), { version: 'PR2_Skynet-v.20261222_10_00', merged: '', test: true }, 'no public Release yet: newest test build');
assert.equal(newestRelease([rel('PR9_Skynet-v.20270105_10_00'), rel('PR5_Skynet-v.20270101_10_00', false), rel('PR3_Skynet-v.20261230_10_00', false)]).version, 'PR5_Skynet-v.20270101_10_00', 'a public Release wins over newer test builds');
assert.equal(newestRelease([rel('PR9_Skynet-v.20270105_10_00', false, true), rel('PR5_Skynet-v.20270101_10_00')]).version, 'PR5_Skynet-v.20270101_10_00', 'a Draft never counts');
const pubOld = await new VersionCheck(v, gh('PR9_Skynet-v.20270105_10_00', 200, [rel('Skynet-v.20261021_16_00', false)])).latest();
assert.equal(pubOld.state, 'current', 'a newer test build does not ask a brewer on the public version to update');
const pubNew = await new VersionCheck(v, gh('PR9_Skynet-v.20270105_10_00', 200, [rel('PR5_Skynet-v.20270101_10_00', false)])).latest();
assert.equal(pubNew.state, 'old');
assert.match(pubNew.text, /newer version is on GitHub: PR5_/);
assert.match(old.text, /test version \(Pre-release\)/);

// whether the program files are the official ones: test/official.test.js (Rule 9.14)

// asks GitHub at most every 10 minutes
let calls = 0;
const vc = new VersionCheck(v, async (...a) => { calls++; return gh('Skynet-v.20261021_16_00')(...a); });
await vc.latest(); await vc.latest();
assert.equal(calls, 1);
fs.rmSync(root, { recursive: true, force: true });
console.log('version tests passed');
