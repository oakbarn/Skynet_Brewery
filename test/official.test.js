// Official Skynet (Rule 9.14, lib/official.js): the core program files are checked against OakBarn Brewery's list on every start
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { checkOfficial, repair, makeList, coreFiles, fingerprint, setReadOnly, canLock, LIST_FILE, OFFICIAL_REPO, RETIRED, moveRetired } from '../lib/official.js';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-official-'));
// a test writing over a core file plays the brewer editing it: after Repair the file is Read-only, so it is made writable first
// (root ignores Read-only, a normal user such as the GitHub test runner does not)
const put = (f, t) => { const full = path.join(root, f); fs.mkdirSync(path.dirname(full), { recursive: true }); try { fs.chmodSync(full, fs.statSync(full).mode | 0o200); } catch { /* new file */ } fs.writeFileSync(full, t); };
const OFFICIAL = { 'server.js': '// panel\n', 'lib/a.js': 'export const a = 1;\n', 'public/app.js': 'app();\n', 'templates/t.json': '{}\n' };
for (const [f, t] of Object.entries(OFFICIAL)) put(f, t);
put('config/brewery.json', '{"mine":true}');            // yours: never checked
put('help/01-start.md', '# Mine');                      // Help pages: edited by Admins, never checked
put('node_modules/x/index.js', 'x');                    // made by npm on the Brain
const version = 'PR363_Skynet-v.20261112_17_00';
const stamp = (extra = {}) => fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ version, owner: 'oakbarn', repo: OFFICIAL_REPO, ...extra }));
stamp();
const list = makeList(root);
assert.deepEqual(Object.keys(list).sort(), Object.keys(OFFICIAL).sort(), 'only the core files are listed');
assert.deepEqual(coreFiles(root), Object.keys(OFFICIAL).sort());
fs.writeFileSync(path.join(root, LIST_FILE), JSON.stringify({ files: list }));

// a fake GitHub: the official list and files of this version
let ghList = list, calls = [];
const gh = async url => {
  calls.push(url);
  const base = `https://raw.githubusercontent.com/${OFFICIAL_REPO}/${version}/`;
  assert.ok(url.startsWith(base), 'always asks OakBarn Brewery\'s own GitHub: ' + url);
  const f = decodeURIComponent(url.slice(base.length));
  const body = f === LIST_FILE ? JSON.stringify({ files: ghList }) : OFFICIAL[f];
  return body == null ? { ok: false, status: 404, text: async () => '' } : { ok: true, status: 200, text: async () => body, arrayBuffer: async () => new TextEncoder().encode(body).buffer };
};
const offline = async () => { throw new Error('offline'); };

let r = await checkOfficial(root, { fetcher: gh });
assert.equal(r.state, 'official'); assert.equal(r.confirmed, true);
r = await checkOfficial(root, { fetcher: offline });
assert.equal(r.state, 'official', 'offline: the list that came with it'); assert.equal(r.confirmed, false);
assert.match(r.text, /Could not ask OakBarn Brewery's GitHub/);

// Windows line ends still match
put('lib/a.js', 'export const a = 1;\r\n');
assert.equal((await checkOfficial(root, { fetcher: gh })).state, 'official', 'CRLF is the same file');
assert.equal(fingerprint(Buffer.from('a\r\nb')), fingerprint(Buffer.from('a\nb')));
assert.notEqual(fingerprint(Buffer.from([0, 13, 10])), fingerprint(Buffer.from([0, 10])), 'binary files are compared byte for byte');

// your own files never count
put('config/brewery.json', '{"changed":true}'); put('help/01-start.md', '# Changed');
assert.equal((await checkOfficial(root, { fetcher: gh })).state, 'official');

// changed, missing and added core files
put('lib/a.js', 'export const a = 2;\n');
fs.rmSync(path.join(root, 'templates/t.json'));
put('public/evil.js', 'steal();\n');
r = await checkOfficial(root, { fetcher: gh });
assert.equal(r.state, 'changed');
assert.deepEqual([r.changed, r.missing, r.added], [['lib/a.js'], ['templates/t.json'], ['public/evil.js']]);
assert.match(r.text, /1 changed, 1 missing, 1 added/);

// an edited list on the Brain can't hide a change: GitHub's list wins
fs.writeFileSync(path.join(root, LIST_FILE), JSON.stringify({ files: makeList(root) }));
assert.equal((await checkOfficial(root, { fetcher: offline })).state, 'official', 'offline, the edited list fools it (said in the text)');
assert.equal((await checkOfficial(root, { fetcher: gh })).state, 'changed', 'online, OakBarn Brewery\'s list catches it');

// Repair: official files back, the old and added ones moved to backups (never deleted); your files untouched
const fix = await repair(root, { fetcher: gh });
assert.deepEqual(fix.fixed.sort(), ['lib/a.js', 'templates/t.json']);
assert.deepEqual(fix.moved, ['public/evil.js']);
assert.deepEqual(fix.failed, []);
assert.equal(fs.readFileSync(path.join(root, 'lib/a.js'), 'utf8'), OFFICIAL['lib/a.js']);
assert.equal(fs.readFileSync(path.join(root, fix.backup, 'lib/a.js'), 'utf8'), 'export const a = 2;\n', 'the changed file is kept in backups');
assert.equal(fs.readFileSync(path.join(root, fix.backup, 'public/evil.js'), 'utf8'), 'steal();\n', 'the added file is kept in backups');
assert.ok(!fs.existsSync(path.join(root, 'public/evil.js')));
assert.equal(fs.readFileSync(path.join(root, 'config/brewery.json'), 'utf8'), '{"changed":true}');
assert.equal((await checkOfficial(root, { fetcher: gh })).state, 'official', 'official again after Repair');
// Repair refuses a download that is not the official file
put('lib/a.js', 'changed again');
ghList = { ...list, 'lib/a.js': 'f'.repeat(64) };
const bad = await repair(root, { fetcher: gh });
assert.equal(bad.fixed.length, 0); assert.match(bad.failed[0], /did not match/);
ghList = list;
await assert.rejects(repair(root, { fetcher: offline }), /needs OakBarn Brewery's GitHub/);

// Read-only: core files only; not in a developer's copy
assert.equal(canLock(root), true);
setReadOnly(root, coreFiles(root));
if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(root, 'server.js')).mode & 0o222, 0, 'read-only');
setReadOnly(root, coreFiles(root), false);
assert.notEqual(fs.statSync(path.join(root, 'server.js')).mode & 0o200, 0);
fs.mkdirSync(path.join(root, '.git'));
assert.equal(canLock(root), false, 'a git copy is never made Read-only');
fs.rmSync(path.join(root, '.git'), { recursive: true });

// not OakBarn Brewery's: someone else's copy, or no version at all
stamp({ owner: 'brewer42', repo: 'brewer42/Skynet_Brewery', version: 'brewer42-v.20261112_17_00' });
calls = [];
r = await checkOfficial(root, { fetcher: gh });
assert.equal(r.state, 'unofficial'); assert.match(r.text, /brewer42's copy/); assert.equal(calls.length, 0);
await assert.rejects(repair(root, { fetcher: gh }), /Only an Official Skynet version/);
fs.rmSync(path.join(root, 'version.json'));
assert.equal((await checkOfficial(root, { fetcher: gh })).state, 'unofficial');
// no list anywhere
stamp(); fs.rmSync(path.join(root, LIST_FILE));
assert.equal((await checkOfficial(root, { fetcher: offline })).state, 'unknown');

// retired program files left by an older Setup (OakBarn Brewery, 2026-11-18: "2 added program files"): moved aside on the check,
// never deleted, and no longer counted as added; a file of the same name that this version still lists is never moved
stamp(); fs.writeFileSync(path.join(root, LIST_FILE), JSON.stringify({ files: list })); ghList = list;
put('install/windows/SkynetMedia.nsi', '; old Media Setup\n');
put('install/windows/SkynetSampleSchemas.nsi', '; old Sample Schemas Setup\n');
r = await checkOfficial(root, { fetcher: gh });
assert.deepEqual(r.added, [], 'the retired files are no longer counted as added');
assert.match(r.text, /Moved 2 retired program files to backups\/retired_files_/);
assert.ok(!fs.existsSync(path.join(root, 'install/windows/SkynetMedia.nsi')));
const kept = fs.readdirSync(path.join(root, 'backups')).find(d => d.startsWith('retired_files_'));
assert.equal(fs.readFileSync(path.join(root, 'backups', kept, 'install/windows/SkynetMedia.nsi'), 'utf8'), '; old Media Setup\n');
assert.deepEqual(moveRetired(root, list).moved, [], 'nothing left to move');
put('lib/gstandard.js', 'still used\n');
assert.deepEqual(moveRetired(root, { ...list, 'lib/gstandard.js': 'x' }).moved, [], 'a file this version lists stays');
assert.ok(RETIRED.every(f => !fs.existsSync(path.join(process.cwd(), f))), 'every retired file is really gone from the repo');

// A core file removed or renamed without adding it to RETIRED stays on every Brain after a Setup and shows as "1 added program
// file" (OakBarn Brewery, 2026-12-21: public/chart.js renamed public/graph.js). skynet_files.json in the repo is the list of the last
// merge, so a pull request that drops a file from it must name that file in RETIRED.
{
  const repo = process.cwd();
  const lastList = JSON.parse(fs.readFileSync(path.join(repo, LIST_FILE), 'utf8')).files;
  const gone = Object.keys(lastList).filter(f => !fs.existsSync(path.join(repo, f)) && !RETIRED.includes(f));
  assert.deepEqual(gone, [], `core files removed or renamed since the last merge must be added to RETIRED in lib/official.js: ${gone.join(', ')}`);
  // with the git history (a developer's copy; GitHub's test run has only the last commit): every core file ever removed or
  // renamed since the Official check began (2026-11-12)
  let log = '';
  try { log = execFileSync('git', ['log', '--since=2026-11-12', '--diff-filter=DR', '--name-status', '--format=', '--', 'server.js', 'importer.js', 'package.json', 'lib', 'public', 'templates', 'firmware', 'install', 'samples'], { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { /* no git */ }
  const old = [...new Set(log.split('\n').map(l => l.split('\t')[1]).filter(Boolean))];
  const missed = old.filter(f => !fs.existsSync(path.join(repo, f)) && !RETIRED.includes(f));
  assert.deepEqual(missed, [], `core files removed or renamed in the git history must be added to RETIRED in lib/official.js: ${missed.join(', ')}`);
}

fs.rmSync(root, { recursive: true, force: true });
console.log('official tests passed');
