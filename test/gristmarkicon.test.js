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
// Gristmark will not always be free (OakBarn Brewery, 2026-12-30): no Skynet words about Gristmark call it free (or gratuit in French)
const shipped = ['public/app.js', 'public/setupinterview.js', 'public/hoverhelp-fr.json',
  ...fs.readdirSync(new URL('../help/', import.meta.url)).filter(f => f.endsWith('.md')).map(f => 'help/' + f),
  ...fs.readdirSync(new URL('../help/fr/', import.meta.url)).filter(f => f.endsWith('.md')).map(f => 'help/fr/' + f)];
for (const f of shipped) for (const l of rd(f).split('\n')) if (/gristmark/i.test(l)) assert.ok(!/\bfree\b|gratuit/i.test(l), f + ' calls Gristmark free: ' + l.slice(0, 120));
console.log('gristmarkicon ok');
