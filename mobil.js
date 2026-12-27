;(()=>{
const help=document.createElement('dialog')
help.id='appInfo'
help.setAttribute('aria-labelledby','appTitle')
help.innerHTML=`<form method="dialog"><button class="close" aria-label="Schließen">×</button></form>
<img width="60" height="60" src="icons/kirche-192.png?v=atlas7" alt="">
<h2 id="appTitle">Dorfkirchen unterwegs</h2>
<section id="installGuide"><h3>Als App installieren</h3>
<p><b>iPhone und iPad</b> · In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“ wählen. Falls angeboten, „Als Web-App öffnen“ aktivieren und „Hinzufügen“ antippen.</p>
<p><b>Android</b> · Im Browsermenü „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.</p>
<button hidden id="installNow">App installieren</button></section>
<h3>Dein Bildband für unterwegs</h3>
<p>Öffne eine Kirche und tippe auf das Lesezeichen neben dem Ortsnamen. Sobald es ausgefüllt ist, sind die Fotos offline gespeichert. Unter „Alle“ findest du deine Merkliste und die Umkreissuche.</p>
<p>Fotos und Steckbriefe bleiben in diesem Browser auf diesem Gerät, solange der Speicher verfügbar ist. Die Straßenkarte und externe Links brauchen Internet.</p>
<p id="appState" role="status"></p>`
document.body.append(help)
$('appHelp').onclick=()=>help.showModal()
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('installGuide').hidden=true
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 $('installNow').hidden=false
 $('installNow').onclick=async()=>{await e.prompt();$('installNow').hidden=true}
})
let registration
if('serviceWorker' in navigator){
 registration=navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null)
 registration.then(r=>$('appState').textContent=r?'Offline-Funktion bereit.':'Offline-Funktion ist nicht verfügbar.')
}else $('appState').textContent='Offline-Funktion ist nicht verfügbar.'
const storage='dorfkirchen-merkliste-1',cacheName='dorfkirchen-alben-1'
function read(){try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}}
const key=d=>d.p.join(',')+'|'+d.name
const paths=d=>groups.get(d.group).flatMap(i=>['.webp','-small.webp'].map(s=>'img/'+photos[i].id+s))
let saved=read(),position=null,request=0
const favorites=new Option('Merkliste','saved')
typeFilter.add(favorites,1)
const near=document.createElement('optgroup')
near.label='In meiner Nähe'
for(const k of [5,10,25])near.append(new Option('Bis '+k+' km','km'+k))
typeFilter.append(near,new Option('App & Offline','app'))
typeFilter.setAttribute('aria-label','Kirchentyp, Merkliste, Umkreis oder App')
const mark=document.createElement('button'),note=document.createElement('small')
mark.id='saveAlbum'
note.id='saveNote'
note.setAttribute('role','status')
mark.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.8L5 21V4a1 1 0 0 1 1-1Z"/></svg>'
const heading=document.createElement('div')
heading.id='albumHeading'
const pendingAlbums=new Map()
function update(){
 favorites.textContent='Merkliste ('+Object.keys(saved).length+')'
 const d=photos[current],k=key(d),busy=pendingAlbums.has(k)
 mark.disabled=busy
 mark.setAttribute('aria-pressed',String(!!saved[k]))
 mark.title=busy?pendingAlbums.get(k):saved[k]?'Aus der Offline-Merkliste entfernen':'Offline merken'
 mark.setAttribute('aria-label',mark.title)
 note.toggleAttribute('data-busy',busy)
 note.textContent=busy?pendingAlbums.get(k):''
}
const details=window.bookPage
window.bookPage=i=>{details(i);if(!heading.isConnected){$('name').before(heading);heading.append($('name'),mark);heading.after(note)}update()}
mark.onclick=async()=>{
 const d=photos[current],k=key(d),files=paths(d)
 if(pendingAlbums.has(k))return
 let error=''
 pendingAlbums.set(k,'Vorbereiten …');update()
 try{
  if(!registration||!await Promise.race([registration,new Promise(r=>setTimeout(()=>r(null),15000))]))throw Error()
  const cache=await caches.open(cacheName)
  const before=read()
  if(before[k]){
   const list=before[k]
   delete before[k]
   localStorage.setItem(storage,JSON.stringify(before))
   await Promise.all(list.map(f=>cache.delete(f)))
  }else{
   for(let i=0;i<files.length;i++){
    pendingAlbums.set(k,'Speichere Foto '+(Math.floor(i/2)+1)+' von '+files.length/2+' …')
    if(key(photos[current])===k)update()
    if(!await cache.match(files[i]))await cache.add(files[i])
   }
   localStorage.setItem(storage,JSON.stringify({...read(),[k]:files}))
  }
 }catch{error='Speichern nicht möglich. Bitte Verbindung und freien Speicher prüfen.'}
 finally{
  saved=read()
  pendingAlbums.delete(k)
  update()
  if(key(photos[current])===k)note.textContent=error
  if(typeFilter.value==='saved')fit()
 }
}
window.kirchenFilter=d=>{
 const mode=typeFilter.value
 if(mode==='saved')return !!saved[key(d)]
 if(mode.startsWith('km'))return !!position&&map.distance(position,d.p)<=Number(mode.slice(2))*1000
 return null
}
let gpsDot
window.radiusPosition=()=>{
 if(!typeFilter.value.startsWith('km')||!position){
  gpsDot?.remove();gpsDot=null
  return null
 }
 if(gpsDot)gpsDot.setLatLng(position)
 else gpsDot=window.travel.locationDot(map,position)
 return position
}
let previous=''
function apply(){
 previous=typeFilter.value
 fit()
 $('empty').textContent=previous==='saved'?'Keine passenden Einträge in der Merkliste.':previous.startsWith('km')?'Keine Kirche in diesem Umkreis gefunden.':'Kein Ort gefunden'
}
typeFilter.onchange=()=>{
 const id=++request,mode=typeFilter.value
 if(mode==='app'){typeFilter.value=previous;help.showModal();return}
 if(!mode.startsWith('km')){apply();return}
 typeFilter.value=previous
 const fail=()=>{if(id===request)alert('Standort nicht verfügbar. Bitte prüfe die Standortfreigabe im Browser.')}
 if(!navigator.geolocation)return fail()
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(id!==request)return
  position=[coords.latitude,coords.longitude]
  typeFilter.value=mode
  search.value=''
  apply()
 },fail,{timeout:12000,maximumAge:60000})
}
const mapTab=document.querySelector('nav button')
function connectivity(){
 mapTab.disabled=!navigator.onLine
 mapTab.title=navigator.onLine?'Karte':'Karte benötigt Internet'
 for(const opt of typeFilter.options)opt.disabled=!navigator.onLine&&!['app','saved'].includes(opt.value)
}
connectivity()
window.addEventListener('online',connectivity)
window.addEventListener('offline',connectivity)
function offline(){
 ++request
 search.value=''
 typeFilter.value='saved'
 apply()
 toggleGrid(true)
 $('empty').textContent='Offline · Hier erscheinen deine gemerkten Kirchen.'
}
window.addEventListener('offline',()=>{if(!dlg.open)offline();else dlg.addEventListener('close',()=>{if(!navigator.onLine)offline()},{once:true})})
window.addEventListener('online',()=>{if(typeFilter.value==='saved')apply()})
window.addEventListener('storage',e=>{if(e.key===storage){saved=read();update();apply()}})
$('browseBook').addEventListener('click',()=>{previous='';if(!navigator.onLine)offline()})
update()
if(!navigator.onLine)offline()
})()
