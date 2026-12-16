// The Recipe tab's Gristmark link is Gristmark's own icon (Rule 17.27 point 4, Rule 9.12 exception): used only as the link,
// credited in the README and Media_Licenses.csv, and plain Hover Help.
import assert from 'node:assert';
import fs from 'node:fs';
const rd = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const app = rd('public/app.js');
assert.match(app, /h\('a', \{ class: 'rcGristmark', href: GRISTMARK_URL, target: '_blank', rel: 'noopener noreferrer', title: GRISTMARK_TIP \},\s*h\('img', \{ src: 'icons\/Gristmark_Icon\.png', alt: 'Gristmark'/, 'the link is the icon');
assert.ok(!app.includes("'Gristmark ↗'"), 'the old text link is gone');
assert.ok(fs.existsSync(new URL('../public/icons/Gristmark_Icon.png', import.meta.url)), 'icon is there');
assert.match(rd('README.md'), /\*\*Gristmark icon\*\*[^]*written permission/, 'README credit');
assert.match(rd('docs/Media_Licenses.csv'), /^Gristmark_Icon\.png,public\/icons,/m, 'Media_Licenses row');
assert.ok(!/@/.test(rd('docs/Media_Licenses.csv').split('\n').find(l => l.startsWith('Gristmark_Icon'))), 'no email address');
console.log('gristmarkicon ok');
