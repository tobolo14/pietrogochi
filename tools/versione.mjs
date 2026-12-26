// Aggiorna in sw.js l'elenco dei file e la versione, calcolata dal loro contenuto.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const root = path.join(import.meta.dirname, '..'), walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(d + '/' + f.name) : [d + '/' + f.name]);
const files = ['index.html', 'app.js', 'game.js', 'pietro3d.js', 'pwa.js', 'manifest.webmanifest', 'pietro.glb', ...['icons', 'vendor'].flatMap(walk).filter(f => /\.(js|css|woff2|png)$/.test(f))].sort();
const h = createHash('sha256'); for (const f of files) h.update(f).update(fs.readFileSync(path.join(root, f)));
const p = path.join(root, 'sw.js'), v = 'pietrogochi-' + h.digest('hex').slice(0, 10);
fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/VERSIONE = '.*?'/, `VERSIONE = '${v}'`).replace(/FILES = \[.*?\]/s, 'FILES = ' + JSON.stringify(['./', ...files])));
console.log(v, files.length + 1, 'file');
