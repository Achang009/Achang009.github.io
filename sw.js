/* 離線快取：有網路時一律抓最新版（同時更新快取），沒網路時才用快取。 */
const C="eng4-v10";
const CORE=["./","index.html","app.js","base.js","levels.js","more.js","more2.js","manifest.webmanifest","icon.svg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const same=new URL(r.url).origin===location.origin;
  e.respondWith(caches.open(C).then(async c=>{
    if(same){try{const res=await fetch(r,{cache:"no-cache"});if(res.ok)c.put(r,res.clone());return res}catch(x){return (await c.match(r,{ignoreSearch:true}))||(await c.match("index.html"))}}
    const hit=await c.match(r);if(hit)return hit;
    try{const res=await fetch(r);if(res.ok||res.type==="opaque")c.put(r,res.clone());return res}catch(x){return hit}
  }));
});
