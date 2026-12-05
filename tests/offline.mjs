import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.start_url, './');
for (const icon of manifest.icons) assert.ok(fs.existsSync(icon.src));

const listeners = {}, stored = new Map();
let network, storageError, writeError, releaseWrite, stallWrite, readError;
const cache = {
  async addAll(paths) {
    for (const p of paths) {
      assert.ok(p === './' || fs.existsSync(p), p);
      stored.set(p, new Response('shell'));
    }
  },
  async match(request) {
    if (readError) throw Error('storage read failed');
    return stored.get(typeof request === 'string' ? request : request.url)?.clone();
  },
  async put(request, response) {
    if (stallWrite) await new Promise(resolve => { releaseWrite = resolve; });
    if (writeError) throw Error('quota exceeded');
    stored.set(request.url, response);
  }
};
const origin = 'https://example.test';
const scope = origin + '/retro-hoops/';
const sandbox = {
  URL, Response,
  self: {location: {origin}, registration: {scope}, clients: {claim: async () => {}}, addEventListener: (type, fn) => listeners[type] = fn},
  caches: {open: async () => { if (storageError) throw Error('storage unavailable'); return cache; }, keys: async () => [], delete: async () => true},
  fetch: async () => { if (!network) throw Error('offline'); return network; }
};
vm.runInNewContext(fs.readFileSync(process.argv[2] || 'sw.js', 'utf8'), sandbox);
let install;
listeners.install({waitUntil: p => install = p});
await install;
assert.ok(stored.has('./src/game.js'));
const asset = scope + 'src/game.js';
function request(url = asset, mode = 'cors', method = 'GET') {
  let reply, update;
  listeners.fetch({request: {url, mode, method}, respondWith: p => reply = p, waitUntil: p => update = p});
  return {reply, update};
}
async function checkBody(want) {
  const {reply, update} = request();
  assert.equal(await (await reply).text(), want);
  await update;
}
network = new Response('new');
await checkBody('new');
network = null;
await checkBody('new');

writeError = true;
network = new Response('newer');
await checkBody('newer');
stored.delete(asset);
network = new Response('newest');
await checkBody('newest');
writeError = false;
storageError = true;
network = new Response('online without storage');
await checkBody('online without storage');
network = new Response('server failure', {status: 503});
assert.equal((await request().reply).status, 503);
storageError = false;

stallWrite = true;
network = new Response('response does not wait for cache');
const delayed = request();
let timeout;
try {
  const replied = await Promise.race([delayed.reply, new Promise((_, reject) => {timeout = setTimeout(() => reject(Error('online response waited for cache')), 1500);})]);
  assert.equal(await replied.text(), 'response does not wait for cache');
} finally {
  clearTimeout(timeout);
  releaseWrite?.();
}
await delayed.update;
stallWrite = false;

network = new Response('server failure', {status: 503});
await checkBody('response does not wait for cache');
stored.delete(asset);
assert.equal((await request().reply).status, 503);
network = null;
assert.equal(await (await request(scope + '?new', 'navigate').reply).text(), 'shell');
assert.equal((await request().reply).type, 'error');
readError = true;
assert.equal((await request().reply).type, 'error');
assert.equal(request(scope + 'index.html', 'cors', 'POST').reply, undefined);
assert.equal(request(origin + '/outside').reply, undefined);
console.log('Offline shell, cache hits, network response independence, and failure fallbacks passed.');
