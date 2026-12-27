const C="afaf-v22";
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(["./","index.html","./manifest.json","./icon-192.png","./icon-512.png","./logo.png","./offline.js","./features.js","./intro.mp4"])));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
/* open instantly from the saved copy, then refresh that copy in the background */
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||e.request.headers.has("range"))return;
 e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}).then(hit=>{const fresh=fetch(e.request).then(r=>{if(r.status===200)c.put(e.request,r.clone());return r});
  if(hit){e.waitUntil(fresh.catch(()=>{}));return hit}
  return fresh.catch(()=>c.match("index.html"))})))});
