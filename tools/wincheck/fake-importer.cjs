// A stand-in for importer.js on the Windows start-window check (.github/workflows/windows-start.yml): it answers on the Importer's Port,
// writes its process id, and writes which console signal reached it (Ctrl+Break, or the window / shutdown signal) before it ends.
const fs = require('node:fs'), path = require('node:path'), net = require('node:net');
const here = path.dirname(process.argv[1] || __filename);
fs.writeFileSync(path.join(here, 'pid.txt'), String(process.pid));
console.log(`fake importer ${process.pid} started`);
for (const sig of ['SIGBREAK', 'SIGHUP', 'SIGINT']) process.on(sig, () => { fs.writeFileSync(path.join(here, 'signal.txt'), sig); console.log(`got ${sig}`); process.exit(0); });
net.createServer(s => s.end()).listen(8095, '127.0.0.1');
