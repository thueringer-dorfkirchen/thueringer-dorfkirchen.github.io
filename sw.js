const shell='dorfkirchen-app-a504365c195b', albums='dorfkirchen-alben-1'
const files=['europa/album.js?v=480163c7ac81','europa/album.css?v=20588feaa92e','original-cover.jpg','title-page.jpg','pages-106-107.jpg','modern.css?v=quer114','share.js?v=5a4605598d41','./','leaflet.css','leaflet.js','upload.css','kreise.js?v=1','app.js?v=4724cbe24164','spuren.js?v=b985eacaf2e7','spuren.css?v=teilen11','mobil.js?v=5b754cc6efb2','mobil.css','manifest.webmanifest?v=atlas7','thueringen-herz.png?v=atlas6','herz-michael-jahn.png','region.png','icons/kirche-180.png?v=atlas7','icons/kirche-192.png?v=atlas7','icons/kirche-512.png?v=atlas7']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(shell)
 await cache.addAll(files.map(f=>new Request(f,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('dorfkirchen-app-')&&key!==shell)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin)return
 if(/^\/img\/\d+(-small)?\.webp$/.test(url.pathname)){
  e.respondWith((async()=> (await (await caches.open(albums)).match(req)) || fetch(req))())
  return
 }
 if(/^\/europa\/[a-f0-9]{16}(-small)?\.webp$/.test(url.pathname)){
  e.respondWith((async()=> (await (await caches.open('tellerrand-alben-v1')).match(req)) || fetch(req))())
  return
 }
 const home=['/','/index.html'].includes(url.pathname)
 if(!home&&!files.some(f=>new URL(f,location.href).pathname===url.pathname))return
 const key=home?new URL('./',location.href).href:req.url
 const fresh=fetch(req,{cache:'no-cache'}).then(async response=>{
  if(response.ok){
   const copy=response.clone()
   await (await caches.open(shell)).put(key,copy).catch(()=>{})
  }
  return response
 })
 e.waitUntil(fresh.then(()=>{},()=>{}))
 e.respondWith((async()=>{
  const cached=await (await caches.open(shell)).match(key)
  if(!cached)return fresh
  return Promise.race([fresh.then(r=>r.ok?r:cached).catch(()=>cached),new Promise(resolve=>setTimeout(()=>resolve(cached),2500))])
 })())
})
