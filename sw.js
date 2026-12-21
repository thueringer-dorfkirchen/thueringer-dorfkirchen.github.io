const shell='dorfkirchen-app-7ccceaf2280b', albums='dorfkirchen-alben-1'
const files=['europa/album.js?v=3ee868b26951','europa/album.css?v=1','original-cover.jpg','title-page.jpg','pages-106-107.jpg','modern.css?v=foto12','share.js?v=7e7794e3f3d4','./','leaflet.css','leaflet.js','upload.css','kreise.js?v=1','app.js?v=4a53cc789f60','spuren.js?v=23977b2f5686','spuren.css?v=teilen11','mobil.js?v=atlas7','mobil.css','manifest.webmanifest?v=atlas7','thueringen-herz.png?v=atlas6','herz-michael-jahn.png','region.png','icons/kirche-180.png?v=atlas7','icons/kirche-192.png?v=atlas7','icons/kirche-512.png?v=atlas7']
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
