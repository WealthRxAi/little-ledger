// Little Ledger offline support: network first for the app files, cached copy when offline.
const CACHE='ll-v9';
const FILES=['./','index.html','styles.css','app.js','wizard.js','track.js','pixel.js','engine.js','states.js','stateplan.js','history.js','invest.js','kit.js','qr.js','content.js','facts.js','calc.js','codes.js','manifest.webmanifest','icons/icon-192.png','icons/hero.svg','privacy.html','terms.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
