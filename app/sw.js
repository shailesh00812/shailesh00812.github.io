// Only a generic offline page is stored. No authenticated pages, ledger records,
// API responses, profile, receipts, or financial data are cached by this worker.
const CACHE='family-ledger-pwa-offline-v1';
self.addEventListener('install', event=>event.waitUntil(caches.open(CACHE).then(c=>c.add(new URL('offline.html',self.registration.scope).href))));
self.addEventListener('activate', event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('family-ledger-pwa-offline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event=>{
 const request=event.request;
 if(request.method!=='GET'||request.mode!=='navigate')return;
 const url=new URL(request.url),scope=new URL(self.registration.scope);
 if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||url.pathname!==scope.pathname)return;
 event.respondWith(fetch(request).catch(()=>caches.open(CACHE).then(c=>c.match(new URL('offline.html',scope).href))));
});