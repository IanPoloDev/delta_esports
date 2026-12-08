import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const sw=await readFile('public/sw.js','utf8');
function harness(){const handlers={};const stored=new Map();let fetched=0,offline=false;const cache={addAll:async()=>{},match:async key=>stored.get(typeof key==='string'?key:key.url),put:async(key,val)=>stored.set(typeof key==='string'?key:key.url,val),keys:async()=>[],delete:async()=>true};runInNewContext(sw,{self:{location:{origin:'https://delta.test'},addEventListener:(n,f)=>handlers[n]=f,clients:{claim:async()=>{}},skipWaiting:()=>{}},caches:{open:async()=>cache,keys:async()=>[],delete:async()=>{},match:cache.match},URL,fetch:async()=>{fetched++;if(offline)throw new Error('offline');return new Response('public page',{headers:{'Content-Type':'text/html','Cache-Control':'public, max-age=0'}})}});return {handlers,stored,get fetched(){return fetched},setOffline(){offline=true}};}
test('Manifest supports standalone, regular and maskable icons',async()=>{const m=JSON.parse(await readFile('public/manifest.webmanifest','utf8'));assert.equal(m.id,'/');assert.equal(m.start_url,'/');assert.equal(m.display,'standalone');assert.equal(m.scope,'/');assert.ok(m.icons.some(i=>i.purpose==='maskable'));for(const i of m.icons)assert.ok((await readFile('public'+i.src)).length>0);});
test('Service worker never intercepts private/auth/API or POST requests',()=>{const h=harness();for(const [path,method] of [['/admin','GET'],['/api/public','GET'],['/login','GET'],['/auth/callback','GET'],['/actualizar-contrasena','GET'],['/torneos','POST']]){let intercepted=false;h.handlers.fetch({request:{url:'https://delta.test'+path,method,mode:'navigate',headers:new Headers()},respondWith:()=>{intercepted=true}});assert.equal(intercepted,false,path);}});
test('RSC payloads are never stored as navigable HTML',()=>{const h=harness();let intercepted=false;h.handlers.fetch({request:{url:'https://delta.test/torneos?_rsc=test',method:'GET',mode:'navigate',headers:new Headers()},respondWith:()=>{intercepted=true}});assert.equal(intercepted,false);});
test('Public navigation uses network first and retains the visited page offline',async()=>{const h=harness();const request={url:'https://delta.test/torneos',method:'GET',mode:'navigate',headers:new Headers()};let p;h.handlers.fetch({request,respondWith:r=>p=r});assert.equal(await(await p).text(),'public page');assert.equal(h.fetched,1);h.setOffline();h.handlers.fetch({request,respondWith:r=>p=r});assert.equal(await(await p).text(),'public page');assert.equal(h.fetched,2);});
test('Unvisited public route falls back to the offline page',async()=>{const h=harness();h.stored.set('/offline.html',new Response('offline warning'));h.setOffline();let p;h.handlers.fetch({request:{url:'https://delta.test/torneos/new',method:'GET',mode:'navigate',headers:new Headers()},respondWith:r=>p=r});assert.equal(await(await p).text(),'offline warning');});

test('Upgrade removes only retired app caches and honors the legacy activation message', async () => {
  const handlers = {}, removed = [];
  let activated = false, claimed = false, done;
  runInNewContext(sw, {
    self: { addEventListener: (name, handler) => handlers[name] = handler,
      skipWaiting: async () => { activated = true; }, clients: {claim: async () => { claimed = true; }} },
    Response, caches: {open:async()=>({put:async()=>{}}),keys: async () => ['delta-v2-pages','delta-v2-static','delta-other','playforge-v1-static','unrelated'],
      delete: async key => removed.push(key)}
  });
  handlers.message({data:{type:'ACTIVATE_UPDATE'},waitUntil:p=>done=p});
  await done;
  handlers.activate({waitUntil:p=>done=p});
  await done;
  assert.deepEqual(removed,['delta-v2-pages','delta-v2-static']);
  assert.ok(activated && claimed);
});
