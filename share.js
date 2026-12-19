;(()=>{
const full=id=>'img/'+id+'.webp',thumb=id=>'img/'+id+'-small.webp'
const svg=path=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>'
const icon=svg('<path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>')
const open=document.createElement('button')
open.id='shareChurch'
open.innerHTML=icon+'Teilen'
open.title='Kirche mit Fotos teilen'
$('strip').after(open)
const dialog=document.createElement('dialog')
dialog.id='churchShare'
dialog.setAttribute('aria-labelledby','shareHeading')
dialog.innerHTML='<div class="shareHead"><h2 id="shareHeading">Kirche teilen</h2><button aria-label="Schließen">×</button></div><label for="shareText">Beitrag</label><textarea rows="3" maxlength="280" id="shareText"></textarea><div class="shareHead"><b>Fotos auswählen</b><span id="shareCount"></span></div><div id="sharePhotos"></div><small id="shareState" role="status"></small><button id="nativeShare">'+icon+'Fotos und Text teilen</button><div class="shareAlt"><button id="copyCaption">Text kopieren</button><a id="openX" target="_blank" rel="noopener noreferrer">Text in X öffnen</a></div><p>Für X bis zu vier Fotos auswählen. Wenn die App den Text weglässt, kannst du ihn separat kopieren. Der X-Link übernimmt nur den Text.</p><div id="downloads"></div>'
document.body.append(dialog)
const text=$('shareText'),send=$('nativeShare'),info=$('shareState'),gallery=$('sharePhotos')
dialog.querySelector('button').onclick=()=>dialog.close()
let selection,cache,files=[],version=0,urls=[]
function release(){
 files=[]
 for(const url of urls)URL.revokeObjectURL(url)
 urls=[]
 $('downloads').replaceChildren()
}
dialog.onclose=()=>{version++;release();cache.clear();gallery.replaceChildren()}
async function prepare(d,i){
 const r=await fetch(full(d.id))
 if(!r.ok)throw Error()
 let blob=await r.blob()
 if(blob.type==='image/webp'){
  const img=new Image(),url=URL.createObjectURL(blob)
  try{
   img.src=url
   await img.decode()
   const c=document.createElement('canvas')
   c.width=img.naturalWidth;c.height=img.naturalHeight
   c.getContext('2d').drawImage(img,0,0)
   blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.95))
   c.width=c.height=0
  }finally{URL.revokeObjectURL(url)}
 }
 if(!blob.type.startsWith('image/'))throw Error()
 const name=d.name.replace(/[^\p{L}\p{N}-]+/gu,'-')
 return new File([blob],name+'-'+(i+1)+(blob.type==='image/webp'?'.webp':'.jpg'),{type:blob.type})
}
function caption(){
 $('openX').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(text.value)
}
text.oninput=caption
async function update(){
 const ticket=++version,chosen=[...selection]
 release()
 $('shareCount').textContent=chosen.length+' von 4'
 send.disabled=true
 send.hidden=typeof navigator.share!=='function'
 Array.from(gallery.children).forEach((b,i)=>{
  const pos=chosen.indexOf(i)
  b.setAttribute('aria-pressed',String(pos!==-1))
  b.disabled=pos<0&&chosen.length>=4
  b.lastChild.textContent=pos<0?'':String(pos+1)
 })
 info.textContent=chosen.length?'Fotos werden vorbereitet …':'Bitte mindestens ein Foto wählen.'
 if(!chosen.length)return
 try{
  const result=await Promise.all(chosen.map(i=>{
   if(!cache.has(i))cache.set(i,prepare(photos[gallery.children[i].dataset.index],i))
   return cache.get(i)
  }))
  if(ticket!==version)return
  files=result
  send.hidden=!navigator.share||!navigator.canShare?.({files})
  send.disabled=false
  info.textContent=send.hidden?'Hier kannst du die Fotos einzeln speichern und in X anhängen.':'Du wählst im nächsten Schritt die App aus.'
  files.forEach((f,i)=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(f);urls.push(a.href)
   a.download=f.name;a.textContent='↓ Foto '+(i+1)+' sichern'
   $('downloads').append(a)
  })
 }catch{
  if(ticket===version){cache.clear();info.textContent='Foto konnte nicht geladen werden. Bitte erneut auswählen.'}
 }
}
open.onclick=()=>{
 selection=new Set();cache=new Map()
 const d=photos[current]
 text.value=[d.name,siteInfo(d).title].filter(Boolean).join(' · ')+'\nThüringer Dorfkirchen · Fotos © Michael Jahn'
 caption()
 $('copyCaption').textContent='Text kopieren'
 groups.get(d.group).forEach((idx,i)=>{
  const b=document.createElement('button'),im=new Image()
  im.alt='Foto '+(i+1)+' aus '+d.name
  im.src=thumb(photos[idx].id)
  b.dataset.index=idx
  b.append(im,document.createElement('span'));gallery.append(b)
  if(idx===current)selection.add(i)
  b.onclick=()=>{if(!selection.delete(i))selection.add(i);update()}
 })
 dialog.showModal();dialog.scrollTop=0;update()
 gallery.children[[...selection][0]]?.scrollIntoView({block:'nearest'})
}
send.onclick=async()=>{
 if(!files.length)return
 send.disabled=true
 try{await navigator.share({text:text.value,files})}
 catch(e){if(e.name!=='AbortError')info.textContent='Teilen nicht möglich. Bitte Text kopieren und Fotos einzeln sichern.'}
 finally{send.disabled=!files.length}
}
$('copyCaption').onclick=async()=>{
 try{await navigator.clipboard.writeText(text.value);$('copyCaption').textContent='Kopiert'}
 catch{text.focus();text.select();info.textContent='Text ist markiert. Bitte „Kopieren“ wählen.'}
}
const tabs=document.querySelectorAll('header nav button')
const paths=['<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>','<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>','<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>']
for(const [i,b] of tabs.entries())if(paths[i])b.querySelector('svg')?.replaceWith(document.createRange().createContextualFragment(svg(paths[i])))
})()
