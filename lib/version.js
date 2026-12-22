// Panel version: version.json at the top of the panel, written by GitHub on every merge
// (.github/workflows/panel-version.yml), named PR<n>_<owner>-v.yyyymmdd_hh_mm: PR<n> is the highest merged pull request,
// <owner> is Skynet for oakbarn's own copy, the GitHub user name for someone else's copy (a fork). Never edit it by hand.
// Names without the PR<n>_ part (made before 2026-10-22) still count.
import fs from 'node:fs';
import path from 'node:path';

const NAME = /^(PR\d+_)?[A-Za-z0-9-]+-v\.\d{8}_\d{2}_\d{2}(_\d+)?$/;
const when = v => v.slice(v.lastIndexOf('-v.') + 3);   // yyyymmdd_hh_mm[_n] (the PR<n>_ and owner parts are skipped): newer sorts later
const SAFE = /^[\w.-]+\/[\w.-]+$/;            // owner/repo
const CHECK_EVERY = 10 * 60 * 1000;           // ask GitHub at most every 10 minutes

// what this copy of the panel is; version '' when it was never stamped (copied by hand, or not merged yet).
// Whether its program files are still the ones GitHub stamped is lib/official.js (Rule 9.14).
export function readVersion(root) {
  try {
    const v = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
    if (!NAME.test(v.version ?? '')) return { version: '' };
    return { version: v.version, merged: v.merged ?? '', commit: String(v.commit ?? '').slice(0, 7), owner: String(v.owner ?? ''), repo: SAFE.test(v.repo ?? '') ? v.repo : '', branch: String(v.branch ?? '') };
  } catch { return { version: '' }; }
}

// the newest version on GitHub, from the same repository this copy came from, read from its Releases (Rule 9.23):
// once a public Release exists (one OakBarn Brewery made public, not a Pre-release), only public Releases count, so a brewer
// is never told to update to a test build. Before the first public Release, the newest Pre-release counts (test builds).
export function newestRelease(list) {
  const ok = (Array.isArray(list) ? list : []).filter(r => r && !r.draft && NAME.test(r.tag_name ?? ''));
  const pub = ok.filter(r => !r.prerelease), pick = pub.length ? pub : ok;
  if (!pick.length) return null;
  const top = pick.reduce((a, r) => when(r.tag_name) > when(a.tag_name) ? r : a);
  return { version: top.tag_name, merged: top.published_at ?? '', test: !!top.prerelease };
}

export class VersionCheck {
  constructor(local, fetcher = globalThis.fetch) { this.local = local; this.fetch = fetcher; this.last = null; this.at = 0; }
  async latest() {
    const { version, repo } = this.local;
    if (!version || !repo) return { state: 'unknown', text: 'This copy has no Panel version, so it cannot be compared with GitHub.' };
    if (this.last && Date.now() - this.at < CHECK_EVERY) return this.last;
    let r;
    try {
      const url = `https://api.github.com/repos/${repo}/releases?per_page=30`;
      const res = await this.fetch(url, { signal: AbortSignal.timeout(6000), cache: 'no-store', headers: { accept: 'application/vnd.github+json' } });
      if (res.status === 404) throw new Error('GitHub has no Panel version yet, or the repository is private');
      if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
      const gh = newestRelease(JSON.parse(await res.text()));
      if (!gh) throw new Error('GitHub has no Panel version yet');
      const kind = gh.test ? 'test version (Pre-release)' : 'version';
      r = gh.version === version ? { state: 'current', latest: gh.version, text: `Up to date: this is the latest ${kind}.` }
        : when(gh.version) > when(version) ? { state: 'old', latest: gh.version, merged: gh.merged, text: `A newer ${kind} is on GitHub: ${gh.version}.` }
          : { state: 'current', latest: gh.version, text: 'Up to date (GitHub has not caught up yet).' };
    } catch (e) {
      r = { state: 'unknown', text: `Could not check GitHub (${e.name === 'TimeoutError' ? 'no answer' : e.message}).` };
    }
    this.last = r; this.at = Date.now();
    return r;
  }
}
