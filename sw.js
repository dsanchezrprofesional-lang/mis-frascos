// Al publicar cambios hay que subir este número: así los teléfonos se enteran y se actualizan solos.
const C='frascos-v4',G='grande-1',F=['./','index.html','config.js','nube.js','ticket.js','manifest.webmanifest','iconos/192.png','vendor/firebase-app-compat.js','vendor/firebase-auth-compat.js','vendor/firebase-firestore-compat.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:u.startsWith('vendor/')?'default':'no-cache'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('frascos-')).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// Primero internet para recibir cambios; si no hay, la copia guardada.
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  // Las librerías pesan y no cambian: primero la copia guardada.
  if(/\/(vendor|ocr)\//.test(r.url))return e.respondWith(caches.match(r).then(x=>x||fetch(r).then(y=>{if(y.ok){const z=y.clone();e.waitUntil(caches.open(G).then(c=>c.put(r,z)))}return y})));
  e.respondWith(fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,y)))}return x}).catch(async()=>(await caches.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?caches.match('index.html'):Response.error())))});
