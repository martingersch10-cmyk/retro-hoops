import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const text = path => readFileSync(new URL(path, root), 'utf8');
const pathExists = path => statSync(fileURLToPath(new URL(path, root))).isFile();
const html = text('index.html');
const manifest = JSON.parse(text('manifest.webmanifest'));
const worker = text('sw.js');
const match = worker.match(/const SHELL\s*=\s*\[(.*?)\]/s);
assert(match, 'Service worker declares offline assets');
const shell = [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map(x => x[1]);
assert(shell.includes('./'));
for (const p of shell.filter(p => p !== './')) assert(pathExists(p), 'Missing offline asset: '+p);
assert.equal(manifest.scope, './');
assert.equal(manifest.start_url, './');
assert.equal(manifest.display, 'standalone');
for (const icon of manifest.icons) {
  assert(pathExists(icon.src), 'Missing manifest icon: '+icon.src);
  assert(shell.includes('./'+icon.src), 'Icon not available offline: '+icon.src);
}
for (const path of ['index.html','src/game.js','src/teams.js','src/controls.js','style.css','manifest.webmanifest']) {
  assert(shell.includes('./'+path), 'Offline shell misses '+path);
}
assert.match(html, /serviceWorker\.register\(['"]\.\/sw\.js['"]\)/);
assert.match(html, /src="src\/game\.js"/);
console.log('Release shell: referenced files, PWA configuration and precache list verified.');
