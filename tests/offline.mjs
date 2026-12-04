import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.start_url,'./');
for(const icon of manifest.icons)assert.ok(fs.existsSync(icon.src));
const listeners={},stored=new Map(),cache={
 async addAll(paths){for(const p of paths){assert.ok(p==='./'||fs.existsSync(p),p);stored.set(p,{ok:true});}},
 async match(request){return stored.get(typeof request==='string'?request:request.url);},
 async put(request,response){stored.set(request.url,response);}
};
let offline=false;
const sandbox={URL,Response,self:{location:{origin:'https://example.test'},registration:{scope:'https://example.test/retro-hoops/'},clients:{claim:async()=>{}},addEventListener:(type,fn)=>listeners[type]=fn},caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},fetch:async()=>{if(offline)throw Error('offline');return {ok:true,clone(){return this}}}};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),sandbox);
let task;listeners.install({waitUntil:p=>task=p});await task;
assert.ok(stored.has('./src/game.js'));
const request={url:'https://example.test/retro-hoops/src/game.js',method:'GET',mode:'cors'};
listeners.fetch({request,respondWith:p=>task=p});assert.ok((await task).ok);
offline=true;listeners.fetch({request,respondWith:p=>task=p});assert.ok((await task).ok);
listeners.fetch({request:{url:'https://example.test/retro-hoops/?new',method:'GET',mode:'navigate'},respondWith:p=>task=p});assert.ok((await task).ok);
console.log('Manifest icons, shell install, network cache, offline asset and navigation fallback passed (mocked service worker).');
