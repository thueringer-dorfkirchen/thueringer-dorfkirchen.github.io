const shell='dorfkirchen-app-1e8643b331f4', albums='dorfkirchen-alben-1'
const files=['europa/album.js?v=42ee4d8ff2f0','europa/album.css?v=5ea3c320a6d6','original-cover.jpg','title-page.jpg','pages-106-107.jpg','modern.css?v=quer114','share.js?v=ebac23aa9679','./','leaflet.css','leaflet.js','upload.css','kreise.js?v=1','app.js?v=090d8d157fd5','spuren.js?v=0b996d1f81fd','spuren.css?v=teilen11','mobil.js?v=buch79-1','mobil.css','manifest.webmanifest?v=atlas7','thueringen-herz.png?v=atlas6','herz-michael-jahn.png','region.png','icons/kirche-180.png?v=atlas7','icons/kirche-192.png?v=atlas7','icons/kirche-512.png?v=atlas7']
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
