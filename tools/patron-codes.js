// Short Patron codes (Rule 12.4, OakBarn Brewery 2026-12-22: "can we make the code less obtuse maybe 12 char"; "Short for montly
// codes"; "Have the hand made parton codes 12 char as well").
//   node tools/patron-codes.js 2026-12 2031-12 100 2031-12-31 <folder>
// makes one random 12-letter code per month (2026-12 to 2031-12) and 100 spare hand codes that can be started until 2031-12-31.
// The plain codes go to <folder> (keep it OUT of the Skynet folder and off GitHub): monthly_codes.json for the Patron thank-you
// page of oakbarnbrewery.com, and Patron_Hand_Codes.md, the list OakBarn Brewery hands out one by one (it goes in the PRIVATE repo only). Only their scrambled
// (hashed) form goes in lib/patroncodes.js. Running it again makes NEW codes for everything: the thank-you page, the hand list and
// lib/patroncodes.js must then change together, and codes already handed out stop working after the next update.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { SHORT_ALPHABET, shortHash } from '../lib/patron.js';

const [from, to, handCount, handLast, out] = process.argv.slice(2);
if (!/^\d{4}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}$/.test(to || '') || !(+handCount >= 0) || !/^\d{4}-\d{2}-\d{2}$/.test(handLast || '') || !out) {
  console.error('Use: node tools/patron-codes.js 2026-12 2031-12 100 2031-12-31 <folder outside the Skynet folder>'); process.exit(1);
}
const iso = d => d.toISOString().slice(0, 10);
const seen = new Set();
const pick = () => { let s = ''; while (s.length < 12) { const b = crypto.randomBytes(1)[0]; if (b < 248) s += SHORT_ALPHABET[b % 31]; } return seen.has(s) ? pick() : (seen.add(s), s); };   // 248 = 8 x 31: no bias
const show = c => `${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8)}`;
const monthly = {}, mRows = [], hand = [], hRows = [];
let [y, m] = from.split('-').map(Number);
const [ty, tm] = to.split('-').map(Number);
while (y < ty || (y === ty && m <= tm)) {
  const c = pick();
  monthly[`${y}-${String(m).padStart(2, '0')}`] = show(c);
  mRows.push([shortHash(c), iso(new Date(Date.UTC(y, m - 1, 0))), iso(new Date(Date.UTC(y, m + 6, 0)))]);
  if (++m > 12) { m = 1; y++; }
}
for (let i = 0; i < +handCount; i++) { const c = pick(); hand.push(show(c)); hRows.push([shortHash(c), handLast]); }
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'monthly_codes.json'), JSON.stringify(monthly, null, 1));
fs.writeFileSync(path.join(out, 'Patron_Hand_Codes.md'), `# Skynet Patron hand codes

Made ${iso(new Date())}. **Private: never in the public repo.** Give each code to ONE person, then write their name beside it.

- A code works for **6 months from the day it is first saved** in Settings > Patron, and can be started until **${handLast}**.
- Every Patron code works **once only** on a Brain: saving it there again is refused (it can still start once on another Brain).
- The codes work in any Skynet released after ${iso(new Date())}.

| # | Code | Given to | Date |
|---|------|----------|------|
${hand.map((c, i) => `| ${i + 1} | \`${c}\` | | |`).join('\n')}
`);
const rows = r => r.map(x => '  ' + JSON.stringify(x)).join(',\n');
fs.writeFileSync(new URL('../lib/patroncodes.js', import.meta.url), `// Short Patron codes, scrambled (made by tools/patron-codes.js, Rule 12.4). The plain codes are never in this repo: the monthly ones
// are on the Patron thank-you page of oakbarnbrewery.com, the hand codes only with OakBarn Brewery.
// Monthly: [hash, first day, last day]. Hand: [hash, last day it can be started] (it then works for 6 months).
export const MONTHLY_CODES = [
${rows(mRows)},
];
export const HAND_CODES = [
${rows(hRows)},
];
`);
console.log(`${mRows.length} monthly codes, ${hRows.length} hand codes. Plain codes in ${out}. Scrambled: lib/patroncodes.js`);
