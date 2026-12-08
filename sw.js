// Sempre busca a versão nova quando há internet (assim toda atualização chega a todos); usa cache só offline.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(fetch(e.request,{cache:"no-cache"}).then(r=>{const c=r.clone();caches.open('am').then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
