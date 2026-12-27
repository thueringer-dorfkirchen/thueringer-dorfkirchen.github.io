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
dialog.innerHTML='<div class="shareHead"><h2 id="shareHeading">Kirche teilen</h2><button aria-label="Schließen">×</button></div><label for="shareText">Beitrag</label><textarea rows="3" maxlength="280" id="shareText"></textarea><div class="shareHead"><b>Fotos auswählen</b><span id="shareCount"></span></div><div id="sharePhotos"></div><small id="shareState" role="status"></small><button id="nativeShare">'+icon+'Fotos und Text teilen</button><details id="manualShare" hidden><summary>Andere Möglichkeiten</summary><div class="shareAlt"><button id="copyCaption">Text kopieren</button><a id="openX" target="_blank" rel="noopener noreferrer">Text in X öffnen</a></div><p>X und dein Gerät können eigene Grenzen für Anhänge haben. Wenn die App den Text weglässt, kannst du ihn separat kopieren. Der X-Link übernimmt nur den Text.</p><div id="downloads"></div></details>'
document.body.append(dialog)
const fallback=$('manualShare')
const text=$('shareText'),send=$('nativeShare'),info=$('shareState'),gallery=$('sharePhotos')
dialog.querySelector('button').onclick=()=>dialog.close()
let forX=false,lead=null
let selection,cache,files=[],version=0,urls=[]
function release(){
 files=[]
 for(const url of urls)URL.revokeObjectURL(url)
 urls=[]
 $('downloads').replaceChildren()
}
dialog.onclose=()=>{version++;release();cache.clear();gallery.replaceChildren()}
async function prepare(d,i){
 const r=await fetch(d.shareFull||full(d.id))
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
function captionWithLink(via){
 const first=gallery.children[[...selection][0]]?.dataset.index
 const path=pathFor(items[first??active])
 return text.value+(path?'\n'+linkFor(path,via):'')
}
function caption(){
 $('openX').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(captionWithLink('x'))
}
text.oninput=caption
async function update(){
 fallback.hidden=true;fallback.open=false
 caption()
 const ticket=++version,chosen=[...selection]
 release()
 $('shareCount').textContent=chosen.length+' von '+gallery.childElementCount
 send.textContent='Fotos mit Text teilen'
 send.disabled=true
 send.hidden=typeof navigator.share!=='function'
 Array.from(gallery.children).forEach((b,i)=>{
  const pos=chosen.indexOf(i)
  b.setAttribute('aria-pressed',String(pos!==-1))
  b.lastChild.textContent=pos<0?'':String(pos+1)
 })
 info.textContent=chosen.length?'Fotos werden vorbereitet …':'Bitte mindestens ein Foto wählen.'
 if(!chosen.length)return
 try{
  const result=await Promise.all(chosen.map(i=>{
   if(!cache.has(i))cache.set(i,prepare(items[gallery.children[i].dataset.index],i))
   return cache.get(i)
  }))
  if(ticket!==version)return
  files=result
  send.hidden=!navigator.share||!!navigator.canShare&&!navigator.canShare({files,text:captionWithLink(forX?'x':'apps')})
  send.disabled=false
  fallback.hidden=!send.hidden
  send.textContent=files.length+(files.length===1?' Foto':' Fotos')+' mit Text teilen'
  info.textContent=send.hidden?'Dieses Gerät kann die Auswahl hier nicht direkt teilen. Versuche weniger Fotos oder öffne die Seite in Safari.':'Im nächsten Schritt X oder eine andere App auswählen.'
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
let items,indices,active
const pathFor=d=>d.travel?d.sharePath:cardPaths[d.id]
const linkFor=(path,via)=>{
 const url=new URL(path,photoRoot)
 url.searchParams.set('via',via)
 return url.href
}
open.onclick=()=>{
 const d=photos[current]
 showShare(photos,groups.get(d.group),current,[d.name,siteInfo(d).title].filter(Boolean).join(' · ')+'\nThüringer Dorfkirchen · Fotos © Michael Jahn')
}
window.shareTravelChurch=(list,index)=>{
 const d=list[index]
 const label=[d.title,d.place,d.region,d.country].filter(Boolean).join(' · ')
 showShare(list,list.map((_,i)=>i),index,label+'\nÜber den Tellerrand · Thüringer Dorfkirchen · Fotos © Michael Jahn')
}
function showShare(list,group,index,captionText){
 items=list;indices=group;active=index
 forX=false;lead=active;selection=new Set();cache=new Map();gallery.replaceChildren()
 const d=items[active]
 text.value=captionText
 caption()
 $('copyCaption').textContent='Text kopieren'
 indices.forEach((idx,i)=>{
  const b=document.createElement('button'),im=new Image()
  im.alt='Foto '+(i+1)+' aus '+d.name
  im.src=items[idx].shareThumb||thumb(items[idx].id)
  b.dataset.index=idx
  b.append(im,document.createElement('span'));gallery.append(b)
  if(idx===active)selection.add(i)
  b.onclick=()=>{if(!selection.delete(i))selection.add(i);update()}
 })
 send.textContent='Fotos mit Text teilen'
 startSharing(d)
}
send.onclick=async()=>{
 if(!files.length)return
 send.disabled=true
 try{await navigator.share({text:captionWithLink(forX?'x':'apps'),files})}
 catch(e){if(e.name!=='AbortError'){fallback.hidden=false;info.textContent='Übergabe fehlgeschlagen. Versuche weniger Fotos oder öffne die Seite in Safari.'}}
 finally{send.disabled=!files.length}
}
$('copyCaption').onclick=async()=>{
 try{await navigator.clipboard.writeText(captionWithLink('link'));$('copyCaption').textContent='Kopiert'}
 catch{text.focus();text.select();info.textContent='Text ist markiert. Bitte „Kopieren“ wählen.'}
}
const cardPaths={"0":"kirche/haufeld-60505206c5/","1":"kirche/teichel-1310200931/","2":"kirche/lengefeld-39fa5089dd/","3":"kirche/neckeroda-c7c4c2b6da/","4":"kirche/rittersdorf-0b6cc10f55/","5":"kirche/gernewitz-e15514b097/","6":"kirche/gernewitz-6be3ad05d0/","7":"kirche/gernewitz-b20db96f22/","8":"kirche/gernewitz-eac7712e45/","9":"kirche/gelmeroda-8f1358c42d/","10":"kirche/gelmeroda-53e34f3699/","11":"kirche/gelmeroda-8e1cd3c8d0/","12":"kirche/poessneck-aec729e10f/","14":"kirche/poessneck-c41bba6050/","16":"kirche/seitenroda-d07c528f6f/","17":"kirche/seitenroda-cb2d0de0f4/","18":"kirche/seitenroda-39a4341211/","19":"kirche/seitenroda-ff6a1eb4ec/","20":"kirche/seitenroda-e9d74542a3/","21":"kirche/neuhaus-am-rennweg-3be844cd0e/","22":"kirche/neuhaus-am-rennweg-a1a10df1f1/","23":"kirche/neuhaus-am-rennweg-687535ef33/","24":"kirche/neuhaus-am-rennweg-158c4a75ff/","25":"kirche/neuhaus-am-rennweg-b081533330/","26":"kirche/neuhaus-am-rennweg-013e36689c/","27":"kirche/neuhaus-am-rennweg-a96df66e01/","28":"kirche/neuhaus-am-rennweg-aea4fd7cfa/","29":"kirche/oberbodnitz-07649549ad/","30":"kirche/oberbodnitz-c70117e6ab/","31":"kirche/oberbodnitz-e303a26596/","32":"kirche/oberbodnitz-b634bee07d/","33":"kirche/oberbodnitz-d0602e629f/","34":"kirche/oberbodnitz-a88d505251/","35":"kirche/gumperda-67ede56605/","36":"kirche/gumperda-0ae135021e/","37":"kirche/gumperda-037d5399ee/","38":"kirche/kunitz-908ed934ec/","39":"kirche/kunitz-02e540d917/","40":"kirche/kunitz-388ed8ad1c/","41":"kirche/kunitz-c003524038/","42":"kirche/oberweissbach-dfd6a4a741/","43":"kirche/troebnitz-008be7d176/","44":"kirche/troebnitz-84abe179d7/","45":"kirche/troebnitz-cefe587fc8/","48":"kirche/zwabitz-8974465bbf/","49":"kirche/zwabitz-ecc2486b8e/","50":"kirche/oberweissbach-7c835f5ae3/","53":"kirche/oberweissbach-73fd87a706/","54":"kirche/oberweissbach-f52a76d34c/","55":"kirche/oberweissbach-7b2ebb8657/","56":"kirche/reinstaedt-d015b870ac/","57":"kirche/reinstaedt-a83f75a6ca/","59":"kirche/reinstaedt-8c3c627e96/","60":"kirche/zwaetzen-9d7a85f129/","61":"kirche/neuengoenna-9e871a7e44/","63":"kirche/neuengoenna-551da97267/","64":"kirche/neuengoenna-591c461c2c/","65":"kirche/neuengoenna-5210d6caa2/","66":"kirche/bibra-aa4da3b99b/","67":"kirche/bibra-3538ddf39b/","68":"kirche/bibra-8fa9d02103/","69":"kirche/bibra-dc85d7b336/","70":"kirche/bibra-b26e882d30/","71":"kirche/schwarzburg-3b221c279b/","72":"kirche/schwarzburg-62e6db2a6f/","73":"kirche/schwarzburg-1f0777f29e/","74":"kirche/zwaetzen-e26e9a1085/","75":"kirche/zwaetzen-58e884a89c/","76":"kirche/schwarza-9b6048c5af/","79":"kirche/katzhuette-69071de611/","80":"kirche/seitenbrueck-aefcdce0e0/","81":"kirche/seitenbrueck-0f0f221baf/","82":"kirche/seitenbrueck-77bf70beb8/","83":"kirche/seitenbrueck-c611686bef/","84":"kirche/langenorla-921d322686/","86":"kirche/mellenbach-glasbach-c52485e9c5/","87":"kirche/reinstaedt-5e2b2995c6/","88":"kirche/reinstaedt-90fe2300e0/","89":"kirche/reinstaedt-3f9fd644a8/","90":"kirche/weimar-c6123bdc44/","91":"kirche/weimar-9ad2ff9552/","110":"kirche/dornburg-7c8ff517b1/","114":"kirche/kahla-541013b3f1/","127":"kirche/mellenbach-glasbach-a29ee6c39e/","130":"kirche/bad-blankenburg-bfd7debf3f/","144":"kirche/ilmenau-d8e6307461/","145":"kirche/ilmenau-229fad2599/","150":"kirche/ilmenau-364653dc86/","151":"kirche/ilmenau-6a350efec5/","152":"kirche/ilmenau-dcc377771c/","153":"kirche/ilmenau-c1708585ad/","154":"kirche/ilmenau-ce62087784/","160":"kirche/bauerbach-40050f3bbf/","164":"kirche/orlamuende-5328e15c64/","165":"kirche/orlamuende-b4e00ac39f/","166":"kirche/orlamuende-4569ab95b1/","167":"kirche/orlamuende-b6aa7965f4/","168":"kirche/orlamuende-0618616a56/","169":"kirche/orlamuende-9b472f567c/","170":"kirche/orlamuende-819eb2ff93/","171":"kirche/paulinzella-905a635ef6/","172":"kirche/paulinzella-4a73173d77/","173":"kirche/paulinzella-3dfeed1a34/","174":"kirche/paulinzella-d5e75488e5/","213":"kirche/koenigsee-b03ac61528/","222":"kirche/milbitz-b56d8fe03d/","223":"kirche/milbitz-e9c6835901/","227":"kirche/lauscha-952ac11c79/","228":"kirche/lauscha-a81c086834/","238":"kirche/lengefeld-fbcbd0975c/","239":"kirche/lengefeld-3fea749cee/","240":"kirche/lengefeld-6e6e4be91e/","241":"kirche/neckeroda-f8c0583dc8/","242":"kirche/neckeroda-7fcde71b89/","243":"kirche/neckeroda-b0c2a1de7c/","245":"kirche/oberbodnitz-82922d8098/","249":"kirche/kunitz-ffe0baec64/","250":"kirche/oberweissbach-ceb8678328/","251":"kirche/reinstaedt-34d01025eb/","253":"kirche/reinstaedt-c25aa1e205/","254":"kirche/langenorla-9dd1e620ec/","255":"kirche/langenorla-b8d5d301d5/","258":"kirche/weimar-de42dbb85b/","270":"kirche/grosspuerschuetz-1440294502/","271":"kirche/grosspuerschuetz-7cb03d1325/","272":"kirche/moetzelbach-3c149cb769/","273":"kirche/moetzelbach-95188216de/","274":"kirche/vierzehnheiligen-e6166daf16/","275":"kirche/vierzehnheiligen-88b0f2b187/","276":"kirche/vierzehnheiligen-215fedb59e/","277":"kirche/vierzehnheiligen-df10675e1f/","278":"kirche/vierzehnheiligen-02d99a3bd3/","279":"kirche/vierzehnheiligen-d76ba2c49c/","280":"kirche/altenberga-f09b978d7c/","281":"kirche/altenberga-be6eaf56b4/","282":"kirche/altenberga-012157e31b/","283":"kirche/altenberga-3edb34760c/","284":"kirche/altenberga-30def873ef/","297":"kirche/volkstedt-c82ef2b4b3/","298":"kirche/volkstedt-e05a2a15c0/","299":"kirche/luetzeroda-ef4383881d/","300":"kirche/luetzeroda-94b871c463/","301":"kirche/herressen-b9b02f808a/","302":"kirche/herressen-fddd6c985c/","304":"kirche/kleindembach-6f8f01e331/","305":"kirche/kleindembach-1e230cf59b/","306":"kirche/kleindembach-76fec2ba78/","307":"kirche/lauterbach-74eae6e86a/","308":"kirche/lauterbach-02c15dc171/","309":"kirche/lauterbach-16a1df223b/","310":"kirche/lauterbach-c8bbc07429/","311":"kirche/birkigt-0456a45134/","312":"kirche/birkigt-b2b90a5144/","313":"kirche/birkigt-ae232c016b/","314":"kirche/birkigt-ac2f545076/","315":"kirche/birkigt-8f7fb3794a/","316":"kirche/berka-vor-dem-hainich-6b2a34a07e/","317":"kirche/berka-vor-dem-hainich-8b4c56bd57/","318":"kirche/berka-vor-dem-hainich-094081055b/","319":"kirche/berka-vor-dem-hainich-b735b655df/","320":"kirche/cospeda-c37a6d5dde/","322":"kirche/cospeda-b0391979cf/","326":"kirche/bad-langensalza-aea1742855/","328":"kirche/rudolstadt-2477ebe9f2/","330":"kirche/rudolstadt-4bae18fc52/","331":"kirche/rudolstadt-af47511216/","332":"kirche/rudolstadt-a55c4d0553/","333":"kirche/rudolstadt-9f238a2b96/","334":"kirche/alterstedt-c10334757e/","335":"kirche/alterstedt-c3ef35ea74/","336":"kirche/alterstedt-a475600f44/","337":"kirche/ossmannstedt-093ebf2902/","338":"kirche/ossmannstedt-965cbc5981/","339":"kirche/ossmannstedt-5d1accdff0/","340":"kirche/zimmern-6187be8c7b/","341":"kirche/zimmern-ddff5388a0/","342":"kirche/zimmern-3ca212fd72/","343":"kirche/zimmern-51fbdb30d7/","344":"kirche/zimmern-b17660eb88/","345":"kirche/neunhofen-7fdf383bda/","346":"kirche/neunhofen-e9fd42b733/","347":"kirche/neunhofen-1a16165463/","348":"kirche/neunhofen-e821ed768c/","349":"kirche/langenschade-25d0746fe6/","350":"kirche/langenschade-ce5da952fa/","351":"kirche/jaegersdorf-7e62a5f720/","352":"kirche/jaegersdorf-082fe9a7f4/","353":"kirche/jaegersdorf-85bc109cb1/","354":"kirche/rockendorf-209b7cdbec/","355":"kirche/rockendorf-ce80c14443/","356":"kirche/rockendorf-3b5e09bb45/","357":"kirche/grosskochberg-d73a6b5040/","358":"kirche/grosskochberg-de7b08f809/","362":"kirche/niederdorla-42390b8e46/","363":"kirche/niederdorla-d4d4ed82a8/","364":"kirche/niederdorla-6e6df8d4e8/","365":"kirche/isserstedt-bb01c976b6/","366":"kirche/isserstedt-e24253f5ab/","368":"kirche/oppurg-87ec1042a2/","370":"kirche/oppurg-0c1f336cd4/","374":"kirche/tiefengruben-3bbf5ac034/","375":"kirche/tiefengruben-938dd292b5/","376":"kirche/tiefengruben-990582bdd9/","377":"kirche/tiefengruben-70fb0e7990/","379":"kirche/tiefengruben-6b937c0a35/","380":"kirche/tiefengruben-867ae4f68b/","381":"kirche/ufhoven-03e6ed148a/","382":"kirche/ufhoven-1e66f346da/","383":"kirche/ufhoven-efb60390c6/","384":"kirche/oberdorla-9d0b358ed1/","385":"kirche/oberdorla-923da90dab/","386":"kirche/oberdorla-d7d094cbb7/","387":"kirche/rottdorf-9296cb4912/","388":"kirche/rottdorf-7294a315a5/","389":"kirche/rottdorf-b4440722cf/","390":"kirche/rottdorf-840ba99612/","391":"kirche/freienorla-fa91d4a5ec/","392":"kirche/freienorla-8bae1d24c5/","393":"kirche/freienorla-ae354bf0cf/","394":"kirche/lehesten-735e85e5e1/","395":"kirche/lehesten-721e07225f/","398":"kirche/wittersroda-705162bdbd/","399":"kirche/wittersroda-fddcd11603/","400":"kirche/wittersroda-ecbfcad196/","401":"kirche/wittersroda-8af50ea28d/","402":"kirche/wittersroda-c8143f8723/","403":"kirche/wittersroda-da844f8001/","404":"kirche/wittersroda-15f74f027f/","405":"kirche/rehmen-3c0cf4aa8e/","406":"kirche/rehmen-cf591c7d4a/","407":"kirche/etzelbach-d9cc9208e4/","408":"kirche/etzelbach-6a115d6427/","409":"kirche/etzelbach-74cf2ad7b2/","410":"kirche/dachwig-031b1c53cb/","411":"kirche/dachwig-4b5d7954e7/","412":"kirche/dachwig-1a095cac88/","413":"kirche/dachwig-e4cf7e8d66/","414":"kirche/nazza-06e564433a/","415":"kirche/nazza-cabde8e302/","417":"kirche/eichfeld-96afef0a03/","420":"kirche/niederkrossen-d3028adb44/","421":"kirche/niederkrossen-848bab83b2/","422":"kirche/niederkrossen-55ad006e36/","423":"kirche/kesslar-48bdc580c6/","424":"kirche/kesslar-249c4b2151/","425":"kirche/kesslar-0b17d4bba1/","426":"kirche/krippendorf-c5bbf30914/","427":"kirche/krippendorf-633326f16f/","428":"kirche/kahla-6588aae54b/","429":"kirche/kahla-3fc763f2c8/","430":"kirche/altendorf-9519b1d0b7/","431":"kirche/altendorf-99a077cd02/","432":"kirche/altendorf-a0e0390b66/","433":"kirche/lichtenau-c671b8e0e2/","434":"kirche/lichtenau-10ed8cb990/","435":"kirche/lichtenau-896a20e9e1/","436":"kirche/trannroda-cf9b88dc48/","437":"kirche/trannroda-19d7b77810/","438":"kirche/tiefurt-2bc9e9c279/","439":"kirche/tiefurt-bc95fd8b61/","440":"kirche/tiefurt-b53f1e3599/","441":"kirche/tiefurt-edc960ee0a/","442":"kirche/lausnitz-3c49a0130e/","443":"kirche/lausnitz-0012222ce0/","444":"kirche/lausnitz-ec9cf704e2/","445":"kirche/hohenfelden-085ef7657e/","446":"kirche/hohenfelden-7a752c919a/","447":"kirche/hohenfelden-eb8e26072a/","448":"kirche/hohenfelden-1a89e8e399/","449":"kirche/hohenfelden-57dfa3b96a/","450":"kirche/geunitz-06f4cb2d91/","451":"kirche/geunitz-2bbbffe4da/","452":"kirche/schweinitz-e2babceb9d/","453":"kirche/schweinitz-60b0694da3/","454":"kirche/schweinitz-5ae0d78e29/","455":"kirche/weissen-bdd22a8e33/","456":"kirche/weissen-ae33ba3e3e/","458":"kirche/allendorf-f4a5f5ebae/","459":"kirche/allendorf-19940c23a4/","460":"kirche/allendorf-369a7a237e/","461":"kirche/allendorf-5949a9bf02/","462":"kirche/droessnitz-6c0a6418f2/","463":"kirche/droessnitz-c6d5a7b2ae/","464":"kirche/droessnitz-d23b40f2af/","466":"kirche/oberwellenborn-0bf531f61d/","467":"kirche/oberwellenborn-220a27b4c6/","468":"kirche/oberwellenborn-01d9a5281c/","469":"kirche/oppershausen-efb620a685/","470":"kirche/oppershausen-eba637072a/","471":"kirche/oppershausen-86ade4b1b6/","472":"kirche/oppershausen-a2cea10101/","473":"kirche/muehlhausen-6ab6dfa4e4/","474":"kirche/muehlhausen-70694432cd/","477":"kirche/unterwellenborn-75aa35cd16/","478":"kirche/unterwellenborn-f46130dc53/","479":"kirche/unterwellenborn-f6a46c95f6/","480":"kirche/kolba-d5e89c68bf/","481":"kirche/kolba-470d63b168/","482":"kirche/kolba-b4f60b1425/","483":"kirche/saalfeld-0a5b1ea25d/","484":"kirche/saalfeld-311c6bd106/","486":"kirche/hummelshain-3bd0857c50/","487":"kirche/hummelshain-3ce6eb0c52/","488":"kirche/hummelshain-b75c5d1ff9/","489":"kirche/hummelshain-57b0ce2ded/","492":"kirche/kleinschwabhausen-a7369fb3bd/","493":"kirche/kleinschwabhausen-e876170352/","494":"kirche/grumbach-04b8a049ef/","495":"kirche/grumbach-3090247ba6/","496":"kirche/rothenstein-0d452902c3/","497":"kirche/rothenstein-9912832f59/","498":"kirche/rothenstein-ef3407366b/","499":"kirche/rothenstein-aacf391e4c/","500":"kirche/mihla-12033c0955/","501":"kirche/mihla-bfca9ed7f4/","503":"kirche/oelknitz-8d2250ae4e/","504":"kirche/oelknitz-9316b4f429/","505":"kirche/oelknitz-d028693783/","506":"kirche/herschdorf-7267a4efc1/","507":"kirche/herschdorf-0b63b66fc3/","508":"kirche/herschdorf-0c15419ff1/","509":"kirche/nerkewitz-231b71a505/","510":"kirche/nerkewitz-ed432d3e5c/","511":"kirche/nerkewitz-11ca559e59/","512":"kirche/kammerforst-4d10e22040/","513":"kirche/kammerforst-4948c75604/","514":"kirche/rottenbach-5df9db672a/","515":"kirche/rottenbach-2a148debe6/","516":"kirche/rottenbach-d15e0fd032/","517":"kirche/kroelpa-be122d55b3/","518":"kirche/kroelpa-a7948c0c58/","519":"kirche/roeblitz-ac8be632f6/","520":"kirche/roeblitz-d14e69f92c/","521":"kirche/altengoenna-1ea4fd7e17/","522":"kirche/altengoenna-6333d0c452/","523":"kirche/altengoenna-bba4f7e37a/","524":"kirche/schoenstedt-68eafac398/","525":"kirche/schoenstedt-d9e7e81f49/","526":"kirche/schoenstedt-cf2d68fc72/","527":"kirche/saalfeld-3598228aa4/","528":"kirche/oberweissbach-d6e3e537a3/","529":"kirche/oberweissbach-1b3d35ad92/","530":"kirche/keilhau-a469eae9c6/","533":"kirche/bad-berka-f526f2fa33/","536":"kirche/henningsleben-eae4dff924/","537":"kirche/henningsleben-722492e606/","538":"kirche/kleineutersdorf-63bea1158b/","539":"kirche/kleineutersdorf-c7df55f10d/","540":"kirche/muehlhausen-e958ab79dd/","541":"kirche/saalfeld-30546c53c3/","546":"kirche/lausnitz-f4fc9ec8fc/","547":"kirche/lausnitz-085b2696e5/","549":"kirche/tonndorf-4272a0843f/","550":"kirche/tonndorf-137d4ebaaf/","551":"kirche/neustadt-an-der-orla-53ba6472e6/","556":"kirche/haufeld-70480db7f0/","557":"kirche/haufeld-063be5026f/","558":"kirche/teichel-f5513da1fa/","559":"kirche/teichel-e31500e88d/","560":"kirche/rittersdorf-22a5498799/","561":"kirche/rittersdorf-5d55ee2d57/","564":"kirche/reinstaedt-0f3bc1ad3a/","565":"kirche/reinstaedt-8860010855/","566":"kirche/weimar-8cfe0714eb/","567":"kirche/weimar-748289a1af/","568":"kirche/weimar-926ff4c35a/","569":"kirche/weimar-1f486924bb/","570":"kirche/weimar-7427d352b3/","571":"kirche/weimar-8f9836283c/","572":"kirche/weimar-88d210bc82/","573":"kirche/orlamuende-46c9156236/","574":"kirche/orlamuende-95cf1d837a/","583":"kirche/saalfeld-7c5d705bcf/","585":"kirche/saalfeld-ad16916a76/","586":"kirche/saalfeld-95f462540f/","587":"kirche/saalfeld-410387dec8/","588":"kirche/saalfeld-c6dd72eea9/","589":"kirche/saalfeld-6ca06dff09/","590":"kirche/roeblitz-497d48ce11/","591":"kirche/roeblitz-89752f842e/","595":"kirche/kolkwitz-62c860b5ae/","596":"kirche/kolkwitz-a4018ea9bc/","597":"kirche/kolkwitz-4e462eceb8/","598":"kirche/kolkwitz-4091866cb9/","599":"kirche/teichroeda-c11c287cfe/","600":"kirche/teichroeda-2f6985cbce/","601":"kirche/teichroeda-629b4c07df/","602":"kirche/essbach-544795d029/","603":"kirche/essbach-b319f10f63/","604":"kirche/soellnitz-c5431848f0/","605":"kirche/soellnitz-1cf0df38c2/","607":"kirche/bucha-f21283fa4e/","608":"kirche/bucha-6410922074/","610":"kirche/bodelwitz-2dbfacf683/","611":"kirche/bodelwitz-3fb0c4586a/","612":"kirche/bodelwitz-ffb83bd3e1/","613":"kirche/zoellnitz-086507ee22/","614":"kirche/zoellnitz-24a838be31/","615":"kirche/zoellnitz-a566aef757/","616":"kirche/buchfart-47911ef4a6/","617":"kirche/buchfart-fc27b60511/","618":"kirche/buchfart-358f165ba7/","619":"kirche/drackendorf-9336be25e3/","620":"kirche/drackendorf-91428a142a/","621":"kirche/drackendorf-2624b9a38d/","622":"kirche/drackendorf-ef25b697db/","623":"kirche/pfiffelbach-6cc5d4e3fb/","624":"kirche/pfiffelbach-d10ef5469d/","625":"kirche/pfiffelbach-9bb150d299/","626":"kirche/pfiffelbach-f1bb84052f/","627":"kirche/heilingen-a37ebe1183/","628":"kirche/heilingen-93e9021c27/","629":"kirche/schorba-717d320905/","630":"kirche/schorba-73424512e6/","631":"kirche/schorba-e49d89bdf7/","632":"kirche/schwabsdorf-9bc9b52afc/","633":"kirche/schwabsdorf-e20154184f/","634":"kirche/schwabsdorf-e4939ba100/","635":"kirche/lippersdorf-d3aacffc9c/","636":"kirche/lippersdorf-5bde960666/","637":"kirche/friessnitz-ca41f732b9/","638":"kirche/friessnitz-83c8e96330/","639":"kirche/friessnitz-654cbe125d/","640":"kirche/ehrenstein-78fd215f78/","642":"kirche/ehrenstein-9647088ad4/","643":"kirche/ehrenstein-540251d2c9/","644":"kirche/ehrenstein-1b982552a4/","645":"kirche/ehrenstein-18c6214154/","646":"kirche/ehrenstein-93bad97995/","647":"kirche/cumbach-08d60b2047/","649":"kirche/cumbach-4ce83ec443/","650":"kirche/cumbach-d4ea440749/","651":"kirche/golmsdorf-4b2f53b9fe/","652":"kirche/golmsdorf-3d50fd97ed/","653":"kirche/grosskroebitz-28775ed213/","654":"kirche/grosskroebitz-87d0e1f1a5/","655":"kirche/grosskroebitz-ebc30d915f/","656":"kirche/grosskroebitz-1a194824b1/","657":"kirche/grosskroebitz-352d5492e7/","658":"kirche/schloeben-8d92187de0/","659":"kirche/schloeben-8a4bc4b016/","660":"kirche/schloeben-2b689f1d7a/","661":"kirche/schloeben-24736defb7/","662":"kirche/schloeben-f7f70edbdd/","663":"kirche/bucha-4ce53a2eb4/","664":"kirche/bucha-27f02852f5/","665":"kirche/bucha-5f052df53b/","666":"kirche/bucha-46ff6fef68/","667":"kirche/schoenborn-7b2971ce85/","668":"kirche/schoenborn-b9ab134608/","669":"kirche/schoenborn-07281e2bf3/","670":"kirche/graefenwarth-75da9c7e2e/","671":"kirche/graefenwarth-1a2256c4fd/","672":"kirche/graefenwarth-1ecaaf6c64/","673":"kirche/graefenwarth-c6256f1fb6/","674":"kirche/meckfeld-804c8d8693/","675":"kirche/meckfeld-2cac033fff/","676":"kirche/meckfeld-3d04837c0f/","677":"kirche/meckfeld-8d4fceaa0a/","678":"kirche/neusitz-97f36999ea/","679":"kirche/neusitz-cdf9db1d5a/","680":"kirche/graitschen-631daed0df/","681":"kirche/graitschen-409ca378e1/","682":"kirche/graitschen-266a6facb0/","683":"kirche/graitschen-333f719e19/","684":"kirche/kirchhasel-ebadebc601/","685":"kirche/kirchhasel-0a1e6101e6/","686":"kirche/kirchhasel-477ac8a754/","687":"kirche/kirchhasel-67cf01be95/","688":"kirche/kirchhasel-a9fda7feb2/","689":"kirche/mossbach-4b9d57ca44/","690":"kirche/mossbach-0040b1e7c3/","691":"kirche/mossbach-2cb9800fa1/","692":"kirche/mossbach-cb07c29ebf/","693":"kirche/goettern-445f5c8bfa/","694":"kirche/goettern-0b09bcd20d/","695":"kirche/goettern-2ce47f50a3/","696":"kirche/saalborn-a33c08bc83/","697":"kirche/saalborn-1a18ca1af6/","698":"kirche/saalborn-42f8fea64e/","699":"kirche/saalborn-c42ce72a38/","700":"kirche/saalborn-bf1a1baeaa/","701":"kirche/saalborn-48a1da5154/","702":"kirche/saalborn-7d434a6b2b/","703":"kirche/saalborn-a81efdc3c9/","706":"kirche/loebschuetz-31757156c7/","707":"kirche/loebschuetz-c5a46ac339/","708":"kirche/bothenheilingen-536de57f43/","709":"kirche/bothenheilingen-e694d501f5/","710":"kirche/rattelsdorf-e26f5192ca/","711":"kirche/rattelsdorf-a1b66d0e3b/","713":"kirche/rattelsdorf-c7d9fbe7be/","714":"kirche/closewitz-0340efbc55/","715":"kirche/closewitz-477e8b2e87/","716":"kirche/moxa-7216bf5878/","717":"kirche/moxa-d2c75df813/","718":"kirche/moxa-ed00237828/","720":"kirche/remda-4b287b45a7/","722":"kirche/remda-695d02843b/","723":"kirche/hermstedt-86e621620f/","724":"kirche/hermstedt-5a613711d2/","725":"kirche/hermstedt-618130e394/","727":"kirche/hermstedt-fc4f68e634/","728":"kirche/taubach-85b4214eb6/","729":"kirche/taubach-82f32e3f31/","730":"kirche/hoheneiche-efef35f736/","731":"kirche/hoheneiche-db175ec333/","732":"kirche/hoheneiche-8ff842ed32/","733":"kirche/friedrichswerth-5838e5344a/","734":"kirche/friedrichswerth-e311bdf956/","735":"kirche/friedrichswerth-8c7366acfa/","736":"kirche/koerner-d3c0d3bf51/","737":"kirche/koerner-5062ca5dc6/","738":"kirche/koerner-2bfad76ab7/","739":"kirche/niederrossla-2696b72273/","740":"kirche/niederrossla-585ec4ec31/","741":"kirche/niederrossla-09785fa771/","742":"kirche/wernburg-5085e126a7/","743":"kirche/wernburg-c6ccd7f60d/","744":"kirche/wernburg-b66f4b7df8/","745":"kirche/wernburg-c5f8e2bff2/","746":"kirche/wernburg-d16f34293f/","747":"kirche/schoppendorf-381a27362e/","748":"kirche/schoppendorf-5d9581d938/","749":"kirche/muehlhausen-43d614fac0/","750":"kirche/muehlhausen-f4a53558db/","751":"kirche/altdoernfeld-87b080a43a/","752":"kirche/altdoernfeld-f19e04b3f2/","753":"kirche/altdoernfeld-ddf42d445e/","756":"kirche/oesterbehringen-3614811466/","757":"kirche/oesterbehringen-9ca706cdde/","758":"kirche/oesterbehringen-669bf0fb80/","759":"kirche/laasdorf-17f6ff36f1/","761":"kirche/laasdorf-96efd9f12c/","762":"kirche/laasdorf-fa2f5c93b6/","763":"kirche/rodias-8817c424ce/","764":"kirche/rodias-5116199f53/","765":"kirche/grosslohma-dc1b0f222f/","766":"kirche/grosslohma-afad62677a/","767":"kirche/grosslohma-0af441cb46/","768":"kirche/grosslohma-776a4a6627/","769":"kirche/weischwitz-11fdfa72d2/","770":"kirche/weischwitz-9754344d0d/","771":"kirche/lindig-9a433c9b98/","772":"kirche/lindig-1f341ca89d/","773":"kirche/lindig-5bf5d5184a/","777":"kirche/posterstein-bd04a7bf30/","778":"kirche/posterstein-38e370a1d6/","780":"kirche/posterstein-294ab656f6/","782":"kirche/posterstein-27eaa5df87/","783":"kirche/posterstein-7af9cdc041/","784":"kirche/posterstein-3327fbb378/","785":"kirche/posterstein-84e39b95f8/","786":"kirche/zimmritz-8ab30cdccb/","787":"kirche/zimmritz-e980891b2a/","788":"kirche/zimmritz-11b15c6a8a/","789":"kirche/zimmritz-ab95d87ea4/","790":"kirche/burgau-020a644370/","791":"kirche/burgau-c3d3efc0cf/","793":"kirche/burgau-38bdcc69f4/","794":"kirche/burgau-29eb16ade2/","795":"kirche/burgau-9fea33658c/","796":"kirche/burgau-fe912e242d/","797":"kirche/nohra-4aa56d5c45/","798":"kirche/nohra-47105475bc/","799":"kirche/nohra-c2fedeb631/","800":"kirche/nahwinden-af0ace9937/","801":"kirche/nahwinden-0021f9651e/","802":"kirche/nahwinden-9e3c4a754d/","803":"kirche/nahwinden-f8fc4a7f39/","804":"kirche/nahwinden-5bf2952779/","805":"kirche/altremda-e238ac60e1/","806":"kirche/altremda-7315556f8a/","807":"kirche/liebstedt-61e0d76aac/","808":"kirche/liebstedt-737c9b5514/","809":"kirche/liebstedt-8011962245/","810":"kirche/liebstedt-2a8f3e9557/","811":"kirche/grossbockedra-64e827c37b/","812":"kirche/grossbockedra-ea5a71f669/","813":"kirche/grossbockedra-89e24e39e6/","816":"kirche/dienstaedt-b7eddcdd2c/","817":"kirche/dienstaedt-965a3bf9aa/","818":"kirche/dienstaedt-1669de5b35/","819":"kirche/dienstaedt-e5c72833c4/","820":"kirche/troistedt-4a8bd7de7e/","821":"kirche/troistedt-6878f4b25f/","822":"kirche/troistedt-fbdc8bcde6/","823":"kirche/troistedt-be731ff385/","824":"kirche/maua-11f4ea736f/","825":"kirche/maua-d09a3f1304/","826":"kirche/maua-393fdfc372/","827":"kirche/wilhelmsdorf-e283fe67e6/","828":"kirche/wilhelmsdorf-78a6d112d7/","829":"kirche/wilhelmsdorf-74685cc3eb/","835":"kirche/bergern-e366504f79/","836":"kirche/bergern-9d38cd1587/","837":"kirche/bergern-30bf9ffab9/","838":"kirche/oettern-d7d8edeaca/","839":"kirche/oettern-2417fae5f8/","844":"kirche/beutelsdorf-706c14428a/","845":"kirche/beutelsdorf-a2ea0694bb/","846":"kirche/crispendorf-0331b49dc0/","847":"kirche/crispendorf-c2da9c4f35/","848":"kirche/crispendorf-03c74392ba/","849":"kirche/crispendorf-fa077f054f/","850":"kirche/dreitzsch-6afe10b4e3/","851":"kirche/dreitzsch-42852c9dbb/","852":"kirche/dreitzsch-c0767529ac/","853":"kirche/koethnitz-0bafeefc5d/","854":"kirche/koethnitz-3886eb593c/","855":"kirche/koethnitz-07077067cb/","856":"kirche/ottendorf-0ab5165cf9/","857":"kirche/ottendorf-89896e726d/","858":"kirche/ottendorf-8b87ac60c5/","859":"kirche/schoendorf-46cd956677/","860":"kirche/schoendorf-72fcfc90ba/","861":"kirche/schoendorf-31e1e9d2ec/","862":"kirche/doeblitz-26a939b2ab/","863":"kirche/kaulsdorf-a6deee71af/","864":"kirche/kaulsdorf-b8e6cc8edd/","865":"kirche/umpferstedt-8d83f4af74/","866":"kirche/umpferstedt-2ab818c113/","867":"kirche/umpferstedt-7f82891e95/","868":"kirche/laucha-526ed6b813/","869":"kirche/laucha-c8c855d750/","870":"kirche/laucha-fd21f064bf/","871":"kirche/laucha-fd1606a05c/","872":"kirche/kleinkochberg-5af74b4279/","873":"kirche/kleinkochberg-feb5a5e38e/","874":"kirche/kleinkochberg-93cd13f3c1/","875":"kirche/burkersdorf-1366ab87b9/","876":"kirche/burkersdorf-b208a7e3ab/","877":"kirche/burkersdorf-4ab75d9745/","878":"kirche/burkersdorf-27dfc5c504/","879":"kirche/burkersdorf-876acb9bc3/","880":"kirche/craula-a4150e5943/","881":"kirche/craula-63246c8ba2/","882":"kirche/beutnitz-a380f9000e/","883":"kirche/beutnitz-e60a1ff86d/","884":"kirche/beutnitz-3a04007f1b/","885":"kirche/beutnitz-6469f15aeb/","886":"kirche/beutnitz-736b52ff7e/","887":"kirche/beutnitz-92c6b70f61/","888":"kirche/beutnitz-c4149726ed/","889":"kirche/beutnitz-9edf3f1607/","890":"kirche/wickerstedt-f1b3db63bd/","891":"kirche/wickerstedt-a7e09d11a3/","892":"kirche/grosseutersdorf-ad14fb9f98/","893":"kirche/grosseutersdorf-dcb27f3ed8/","894":"kirche/grosseutersdorf-51af7f6756/","895":"kirche/grosseutersdorf-771be4d7a9/","896":"kirche/eichenberg-b846a339f2/","897":"kirche/eichenberg-4e75b494b9/","898":"kirche/ossmaritz-eec0338ae3/","899":"kirche/ossmaritz-4e0bdf3f4a/","900":"kirche/ossmaritz-2cd5b69e59/","901":"kirche/stroesswitz-1cab5a148d/","902":"kirche/stroesswitz-8f7a3eb5ca/","903":"kirche/stroesswitz-44e201433b/","904":"kirche/stroesswitz-a7c38348b1/","905":"kirche/stroesswitz-641c9e5c30/","906":"kirche/catharinau-c830317530/","907":"kirche/catharinau-dc9fbfb5c0/","908":"kirche/catharinau-64885d5fbc/","910":"kirche/hetschburg-24d5106899/","911":"kirche/hetschburg-362a5c6247/","913":"kirche/hetschburg-96fe3542a5/","914":"kirche/hetschburg-44b7f877e8/","915":"kirche/koenitz-f73ebc2ad2/","917":"kirche/koenitz-3570bbdc33/","918":"kirche/koenitz-175d5ef0cb/","920":"kirche/hohenbergen-26a7ea6ef0/","921":"kirche/hohenbergen-c63436eaea/","922":"kirche/hohenbergen-17b733ddf1/","923":"kirche/breitenhain-bc7876e423/","924":"kirche/breitenhain-6e07eca141/","925":"kirche/eberstedt-3479ef933e/","926":"kirche/eberstedt-b1a063e2c0/","927":"kirche/roedelwitz-717269f0d8/","928":"kirche/roedelwitz-cc7eafc1ed/","929":"kirche/roedelwitz-daa5808012/","937":"kirche/sitzendorf-912ab44ea8/","938":"kirche/sitzendorf-aebef9fa32/","939":"kirche/sitzendorf-82884571f6/","941":"kirche/gosswitz-aa2f3c99e9/","942":"kirche/gosswitz-89a3b20627/","943":"kirche/gosswitz-769244455d/","944":"kirche/gosswitz-5524476c72/","945":"kirche/gosswitz-4dcf03ced9/","946":"kirche/niedertrebra-316793d9cf/","948":"kirche/niedertrebra-2b9f1eb546/","949":"kirche/niedertrebra-1dd9af4521/","952":"kirche/niedertrebra-890ee1ab5d/","953":"kirche/niedertrebra-452ca9b739/","954":"kirche/milda-f7a6cdfb6d/","955":"kirche/milda-b11f2dd866/","957":"kirche/milda-df46f46a33/","958":"kirche/groeben-5ee2e3faf6/","959":"kirche/groeben-d58e21ea90/","960":"kirche/groeben-88b92ec3b6/","961":"kirche/groeben-93ff6e33f6/","962":"kirche/reinstaedt-4c755351f6/","963":"kirche/reinstaedt-ac6f70a5e5/","966":"kirche/reinstaedt-b42228ca11/","969":"kirche/zeutsch-a46e25887c/","970":"kirche/zeutsch-5e79f0026c/","971":"kirche/schmoelln-7bd413c29d/","972":"kirche/schmoelln-e8f3f84c68/","973":"kirche/schmoelln-6e3f572b6e/","974":"kirche/schmoelln-9fa2fb9cc0/","975":"kirche/rosendorf-4a3572ad6c/","976":"kirche/rosendorf-4639b361eb/","977":"kirche/rosendorf-c961c04e0f/","978":"kirche/pflanzwirbach-4e463f1dfc/","979":"kirche/pflanzwirbach-ca1830eac4/","980":"kirche/tromlitz-84f953d297/","981":"kirche/tromlitz-4c2fd36a13/","982":"kirche/tromlitz-6ea37fd7b6/","983":"kirche/niedersynderstedt-081073a12d/","984":"kirche/niedersynderstedt-f0f6ebcc23/","985":"kirche/niedersynderstedt-8ba55fc23c/","986":"kirche/niedersynderstedt-ab35b8d718/","987":"kirche/grossgrabe-f15c1bb6cd/","988":"kirche/grossgrabe-5932fc3cd3/","989":"kirche/grossgrabe-c63ce153af/","990":"kirche/treppendorf-3d9c8c36ab/","991":"kirche/treppendorf-90f405216a/","992":"kirche/treppendorf-97b7ec781b/","993":"kirche/treppendorf-1567ab044c/","994":"kirche/treppendorf-a95b4d2b39/","995":"kirche/sundremda-aa35640bec/","996":"kirche/sundremda-714f37a903/","997":"kirche/sundremda-66724c7474/","998":"kirche/sundremda-7691a5e749/","999":"kirche/oberwirbach-5d790195cc/","1000":"kirche/oberwirbach-3f58d881fc/","1001":"kirche/thamsbrueck-1e7ba1a72e/","1002":"kirche/thamsbrueck-a7fd3189e4/","1003":"kirche/thamsbrueck-0523b132d5/","1004":"kirche/thamsbrueck-098e2a9523/","1005":"kirche/lichstedt-f0729ea1c2/","1006":"kirche/lichstedt-de3844e9ea/","1007":"kirche/lichstedt-351073e981/","1008":"kirche/lichstedt-188365d7b3/","1009":"kirche/wallendorf-ac73fc08c3/","1010":"kirche/wallendorf-d9f3f40918/","1012":"kirche/duerrengleina-c02b3dc26b/","1013":"kirche/duerrengleina-21a53b0969/","1014":"kirche/unterrenthendorf-2447ef958e/","1015":"kirche/unterrenthendorf-37e6a66f4d/","1016":"kirche/unterrenthendorf-f815a26e7a/","1017":"kirche/unterrenthendorf-99a5472777/","1018":"kirche/unterrenthendorf-5230778a12/","1019":"kirche/dienstedt-669a597464/","1020":"kirche/dienstedt-304e4e2800/","1021":"kirche/dienstedt-24fccd2037/","1022":"kirche/loeberschuetz-4da10478bc/","1023":"kirche/loeberschuetz-a1d93884b5/","1024":"kirche/loeberschuetz-0d2274b286/","1025":"kirche/rausdorf-e673f9d01f/","1026":"kirche/rausdorf-ff87e1dc34/","1027":"kirche/rausdorf-033707f047/","1028":"kirche/magdala-426d4988da/","1029":"kirche/magdala-bff86f15eb/","1030":"kirche/barchfeld-636c7ddf6b/","1031":"kirche/barchfeld-3fd08bb3df/","1032":"kirche/barchfeld-2e240ed932/","1033":"kirche/kleinbucha-b3de03f0f8/","1034":"kirche/kleinbucha-dfe527a233/","1035":"kirche/kleinbucha-6e4a0fba38/","1036":"kirche/weissbach-6f2d4472a2/","1037":"kirche/weissbach-a26997cce3/","1038":"kirche/weissbach-900ed9ae99/","1040":"kirche/lotschen-f144f91279/","1041":"kirche/lotschen-f98c2d2d67/","1042":"kirche/hohlstedt-d804267a15/","1043":"kirche/hohlstedt-7d74054b3f/","1044":"kirche/hohlstedt-de404aa579/","1045":"kirche/hohlstedt-6c1cc7769a/","1046":"kirche/hohlstedt-92114caec2/","1047":"kirche/hohlstedt-ca11dcc268/","1048":"kirche/paska-9aeb10e8fa/","1049":"kirche/paska-ddf4410ad4/","1050":"kirche/obersynderstedt-5f31c18bc8/","1051":"kirche/obersynderstedt-88af60f50f/","1052":"kirche/darnstedt-aee75c8f69/","1053":"kirche/darnstedt-85495cdab6/","1054":"kirche/darnstedt-b53ce1ef18/","1055":"kirche/darnstedt-346482b961/","1056":"kirche/grosswelsbach-c17c615a3d/","1057":"kirche/grosswelsbach-b51c41ef5a/","1058":"kirche/grosswelsbach-d60f471726/","1059":"kirche/engerda-f02cb84220/","1060":"kirche/engerda-efffe9ec12/","1061":"kirche/engerda-dcc5537535/","1062":"kirche/schmorda-b3926a1b86/","1063":"kirche/schmorda-38ec12acf0/","1064":"kirche/burkersdorf-fa2a08ad8a/","1065":"kirche/burkersdorf-32b588fe4c/","1066":"kirche/burkersdorf-9b2be4133b/","1067":"kirche/burkersdorf-14302dd060/","1068":"kirche/unterwirbach-6901c273a6/","1069":"kirche/unterwirbach-cac435070e/","1070":"kirche/unterwirbach-6b193ab558/","1072":"kirche/noebdenitz-9a1c8b6c90/","1073":"kirche/noebdenitz-5cbb337904/","1074":"kirche/noebdenitz-3901952e21/","1075":"kirche/reisdorf-0e4867caca/","1076":"kirche/reisdorf-8b344169db/","1077":"kirche/reisdorf-8d1bea488f/","1078":"kirche/ottmannsdorf-6e643cbefe/","1079":"kirche/ottmannsdorf-efd6b3ac54/","1080":"kirche/ottmannsdorf-e3452cf010/","1081":"kirche/ottmannsdorf-86cb4731ed/","1083":"kirche/schoeten-f609f79c6c/","1085":"kirche/schoeten-2a1bb5d57f/","1086":"kirche/dittersdorf-def3252c4a/","1087":"kirche/dittersdorf-8efd61edfd/","1088":"kirche/dittersdorf-5c6ef46b2c/","1090":"kirche/uhlstaedt-364d95a0ae/","1091":"kirche/uhlstaedt-7503f86ec3/","1092":"kirche/uhlstaedt-b3078c01b4/","1093":"kirche/wersdorf-832df569e6/","1094":"kirche/wersdorf-11be71ab82/","1095":"kirche/wersdorf-cfe85a9af2/","1096":"kirche/wersdorf-83aac91bd4/","1097":"kirche/wersdorf-adc8ca735f/","1098":"kirche/wersdorf-29dc5b003a/","1099":"kirche/wersdorf-fe069ab01e/","1100":"kirche/dorndorf-0f3bf704e3/","1101":"kirche/dorndorf-e62dd9d604/","1102":"kirche/dorndorf-a20313cc4b/","1103":"kirche/dorndorf-3c1584b531/","1104":"kirche/auerstedt-95e0591227/","1105":"kirche/auerstedt-f43f12c6b7/","1106":"kirche/auerstedt-6ef35d5335/","1107":"kirche/issersheilingen-8c49d5eaed/","1108":"kirche/issersheilingen-6485723a0d/","1109":"kirche/hochdorf-1e539cfd08/","1110":"kirche/hochdorf-01eceee292/","1111":"kirche/hochdorf-b4be6eabdd/","1112":"kirche/reichmannsdorf-7aa555aecb/","1113":"kirche/reichmannsdorf-dfda9f7bbf/","1114":"kirche/reichmannsdorf-88004fa86b/","1115":"kirche/burgk-b8f4e90ff9/","1116":"kirche/burgk-7f8242c470/","1117":"kirche/zwackau-dab45a9cec/","1118":"kirche/zwackau-578b70e4c3/","1119":"kirche/arnsgereuth-d91c75d99f/","1120":"kirche/arnsgereuth-2b6d70cf4c/","1122":"kirche/schaala-fa544103d0/","1123":"kirche/schaala-eadc60c90e/","1124":"kirche/schaala-0ce019aec8/","1126":"kirche/rutha-7f8b13603b/","1127":"kirche/rutha-1b804d1987/","1128":"kirche/rutha-29bd4a1159/","1129":"kirche/trockenborn-44e95b41bd/","1130":"kirche/trockenborn-380d7ff3d0/","1131":"kirche/trockenborn-6ca88e32b0/","1134":"kirche/braunsdorf-933f2c1ef6/","1135":"kirche/braunsdorf-6258b24714/","1136":"kirche/braunsdorf-3b1f3ff16b/","1137":"kirche/leutra-b004c68bbe/","1138":"kirche/leutra-a326180ba5/","1139":"kirche/bucha-7120627bae/","1140":"kirche/ammerbach-76d60ef9e8/","1141":"kirche/ammerbach-b623de16bf/","1142":"kirche/ammerbach-2307343e23/","1143":"kirche/rabis-e559c0ae2c/","1144":"kirche/rabis-11ca283a1d/","1145":"kirche/rabis-5887f310cd/","1146":"kirche/kleinebersdorf-0716a816b2/","1147":"kirche/kleinebersdorf-d77fdc1204/","1148":"kirche/kleinebersdorf-85a5405106/","1149":"kirche/volkmannsdorf-5dc82beb06/","1150":"kirche/volkmannsdorf-9498febb3a/","1151":"kirche/volkmannsdorf-a584e3828e/","1152":"kirche/volkmannsdorf-2c8e8603c9/","1153":"kirche/doerflas-f96a16b29e/","1154":"kirche/erdmannsdorf-c28713e6f7/","1156":"kirche/linda-2fcc9bf220/","1157":"kirche/linda-927d7795a7/","1163":"kirche/weingarten-95694a3a24/","1164":"kirche/weingarten-1907d5c754/","1167":"kirche/poessneck-24ee627d2b/","1168":"kirche/eberstedt-8a6bfb6795/","1169":"kirche/kahla-66fc62247c/","1170":"kirche/kahla-ad988b5e40/","1171":"kirche/kahla-c201503f93/","1172":"kirche/kahla-4d4462264c/","1173":"kirche/kahla-a6a75cc34b/","1174":"kirche/doerflas-01bc3c1a15/","1175":"kirche/doerflas-c135cf9898/","1176":"kirche/doerflas-f7059b0aab/","1178":"kirche/doerflas-36d8234e2b/","1180":"kirche/lippersdorf-7f072971f9/","1181":"kirche/lippersdorf-f36dd222ac/","1182":"kirche/lippersdorf-2f2396812f/","1183":"kirche/erdmannsdorf-68fa29d512/","1184":"kirche/weissbach-9973f1ecca/","1185":"kirche/kleinebersdorf-dbe8644776/","1186":"kirche/rattelsdorf-87c1cf228c/","1187":"kirche/breitenhain-8c17529683/","1188":"kirche/breitenhain-158ef67a05/","1189":"kirche/doeblitz-04c94afbac/","1190":"kirche/doeblitz-8f8257ed39/","1194":"kirche/reichmannsdorf-6b954363b0/","1195":"kirche/reichmannsdorf-40968ce736/","1196":"kirche/reichmannsdorf-cd7d899102/","1197":"kirche/hoheneiche-4dd45d6847/","1198":"kirche/weingarten-100966f037/","1199":"kirche/altengoenna-97f56ac175/","1200":"kirche/reisdorf-103c280929/","1201":"kirche/beutelsdorf-646ff70c66/","1202":"kirche/beutelsdorf-a818effdf7/","1203":"kirche/bucha-ac0c8d8b58/","1204":"kirche/bucha-8ae15176d1/","1205":"kirche/eichfeld-20f73c1fe1/","1206":"kirche/eichfeld-922e4deac4/","1207":"kirche/kaulsdorf-a67632352a/","1208":"kirche/kaulsdorf-515ee0dc03/","1209":"kirche/wallendorf-11a092637a/","1210":"kirche/wallendorf-dcd837d565/","1211":"kirche/wallendorf-e2b424b9a2/","1212":"kirche/altdoernfeld-5edf2140c9/","1213":"kirche/altendorf-0c66788232/","1214":"kirche/altremda-10eed8e2a6/","1215":"kirche/altremda-c9860c61ac/","1216":"kirche/altremda-20c43cbf06/","1217":"kirche/ammerbach-a3e0a23206/","1218":"kirche/bibra-fc4e0f4f62/","1219":"kirche/bodelwitz-7cf8221f05/","1220":"kirche/bothenheilingen-39913bcdfe/","1221":"kirche/catharinau-143491fe19/","1222":"kirche/catharinau-f364396703/","1223":"kirche/closewitz-e0f7dcbc48/","1224":"kirche/cumbach-ec2ba60948/","1225":"kirche/dienstedt-6f83b56914/","1226":"kirche/dittersdorf-60035a94a5/","1227":"kirche/eichenberg-e177c191af/","1228":"kirche/essbach-79b4e1d277/","1229":"kirche/friedrichswerth-b3e27d72a4/","1230":"kirche/gernewitz-c7ad9faba2/","1231":"kirche/gernewitz-a1dc67a6bd/","1232":"kirche/geunitz-0e4d64481d/","1233":"kirche/golmsdorf-6f5b0e7ccf/","1235":"kirche/goettern-84a08bb410/","1236":"kirche/grossbockedra-678fae3918/","1237":"kirche/grossgrabe-be10881738/","1238":"kirche/grosslohma-b5bb22adc3/","1239":"kirche/grosslohma-46e79f61f2/","1240":"kirche/grosslohma-ffc8480f7e/","1241":"kirche/gumperda-b0f3250337/","1242":"kirche/haufeld-a66fc87ac6/","1243":"kirche/heilingen-7d615f0e5d/","1244":"kirche/henningsleben-047a0ff5a8/","1245":"kirche/hermstedt-78b81a2135/","1246":"kirche/issersheilingen-07ba34ebce/","1247":"kirche/isserstedt-851a307519/","1248":"kirche/kammerforst-8c5abd41d9/","1249":"kirche/kleinbucha-49caf378d3/","1250":"kirche/kleineutersdorf-88412872f1/","1251":"kirche/kolkwitz-41a25a1b4a/","1252":"kirche/krippendorf-c964ff45df/","1253":"kirche/laasdorf-c6316010b9/","1254":"kirche/laasdorf-8a7bd090e5/","1255":"kirche/langenschade-2ae478bf98/","1256":"kirche/leutra-025200cac6/","1257":"kirche/leutra-c4789a2651/","1258":"kirche/liebstedt-ae0207a926/","1259":"kirche/loeberschuetz-cb8ef34e05/","1260":"kirche/loebschuetz-369b81c786/","1261":"kirche/lotschen-44a3df946f/","1262":"kirche/magdala-57f14e425a/","1263":"kirche/meckfeld-21d9c17a99/","1264":"kirche/meckfeld-5bbf813cac/","1265":"kirche/milda-2731cfe060/","1266":"kirche/moetzelbach-6c2e136d5a/","1267":"kirche/moetzelbach-28562c686e/","1268":"kirche/moxa-e41aa8613b/","1269":"kirche/moxa-a6f7d9e268/","1270":"kirche/moxa-98285c4c6f/","1271":"kirche/nahwinden-569e8ab51b/","1272":"kirche/nerkewitz-81ee3cf8ff/","1273":"kirche/neuengoenna-44113f9f56/","1274":"kirche/neunhofen-24f97b5122/","1275":"kirche/neusitz-4c23e02291/","1276":"kirche/niederrossla-682d9f6ef7/","1277":"kirche/niedertrebra-c90fac9717/","1278":"kirche/niedertrebra-128cd14048/","1279":"kirche/noebdenitz-aeb2f1dddd/","1280":"kirche/noebdenitz-bef18b4236/","1281":"kirche/nohra-1157059b82/","1282":"kirche/nohra-a0aabf44ba/","1283":"kirche/obersynderstedt-7c1a9c292d/","1284":"kirche/oberwirbach-4ed76d7b6b/","1285":"kirche/oettern-3a0698795a/","1286":"kirche/ossmaritz-9f2ffbccd1/","1287":"kirche/paska-c6a0246fd4/","1288":"kirche/paska-4b0c810a1d/","1289":"kirche/pfiffelbach-45cf6e6468/","1291":"kirche/pflanzwirbach-d62df5d2da/","1292":"kirche/pflanzwirbach-fb1b85d6b4/","1293":"kirche/remda-2ffaec20ba/","1294":"kirche/remda-62ba0147e4/","1295":"kirche/roeblitz-5ff2092b58/","1296":"kirche/roedelwitz-6c82ed022f/","1298":"kirche/rodias-5c050f5cf1/","1299":"kirche/rodias-0e70a89997/","1300":"kirche/rosendorf-98bbabfd23/","1301":"kirche/rottdorf-63621a3bc0/","1302":"kirche/rottdorf-b178fb73da/","1303":"kirche/rutha-1e8dcf1d4d/","1304":"kirche/schmorda-c33c50d675/","1305":"kirche/schoendorf-cea0c608da/","1306":"kirche/schoenstedt-9b7a4bb0b3/","1307":"kirche/schoppendorf-78881e8926/","1308":"kirche/schorba-446c3049f4/","1309":"kirche/schoeten-2c5f19ec77/","1310":"kirche/schwabsdorf-a9dc7e6842/","1311":"kirche/seitenbrueck-d8caae6bfd/","1312":"kirche/sitzendorf-5565443dfd/","1313":"kirche/sitzendorf-6deaf9d879/","1314":"kirche/soellnitz-04a6fe18e1/","1315":"kirche/taubach-9b295c075e/","1316":"kirche/teichroeda-9fdbdd8cd1/","1317":"kirche/tonndorf-c4bac2e276/","1318":"kirche/troistedt-14797c7f32/","1319":"kirche/umpferstedt-d7d0b671c1/","1320":"kirche/umpferstedt-f766497113/","1321":"kirche/unterwirbach-887ffd4e40/","1322":"kirche/volkmannsdorf-9b62e9d8a1/","1323":"kirche/volkmannsdorf-7b54ce1ea0/","1324":"kirche/weissen-80613edb32/","1325":"kirche/weissen-82a6391718/","1326":"kirche/wickerstedt-8ee1f757c2/","1327":"kirche/wilhelmsdorf-6b43420e45/","1328":"kirche/wilhelmsdorf-960260edd2/","1329":"kirche/zoellnitz-9928da9f97/","1330":"kirche/zwabitz-4302e4c449/","1331":"kirche/zwabitz-c6e6247d6b/","1332":"kirche/zwabitz-f51865079f/","1333":"kirche/zwackau-7cbc1cf093/","1334":"kirche/schweinitz-aef80c61cc/","1335":"kirche/schweinitz-8a7f78c2b4/","1336":"kirche/burgau-616b8e556b/","1337":"kirche/braunsdorf-8e9b7f66a6/","1338":"kirche/schwarza-e52a5253f4/","1339":"kirche/schwarzburg-bfdc7a2efe/","1340":"kirche/schwarzburg-abf0f2cd27/","1341":"kirche/schwarzburg-771d4a4a8b/","1342":"kirche/oberbodnitz-b13263bf9a/","1343":"kirche/oberbodnitz-6d90e469e5/","1344":"kirche/oberbodnitz-7c7688b3eb/","1345":"kirche/oberbodnitz-4b922e61f2/","1347":"kirche/oberbodnitz-02426e2336/","1348":"kirche/paulinzella-7e6c3ba622/","1352":"kirche/paulinzella-ad5880c883/","1353":"kirche/paulinzella-7aefc1bb68/","1354":"kirche/paulinzella-c952a9a504/","1355":"kirche/paulinzella-be9af80f69/","1356":"kirche/paulinzella-bbd4a2d4fb/","1357":"kirche/paulinzella-d984880f63/","1358":"kirche/paulinzella-dc5b2baf40/","1359":"kirche/paulinzella-f17123274e/","1362":"kirche/graba-saalfeld-fb5de13aa8/","1363":"kirche/graba-saalfeld-adac1d5d89/","1364":"kirche/graba-saalfeld-0102dfdd7b/","1365":"kirche/graba-saalfeld-dfc72ef5fa/","1366":"kirche/graba-saalfeld-f9c181e348/","1367":"kirche/graba-saalfeld-ac16035ab1/","1368":"kirche/graba-saalfeld-56e392bcff/","1369":"kirche/graba-saalfeld-a2e885bcfa/","1370":"kirche/graba-saalfeld-7c0c94190c/","1371":"kirche/graba-saalfeld-39ff7e45d6/","1372":"kirche/oettersdorf-5a5d06a439/","1373":"kirche/oettersdorf-de0d510096/","1374":"kirche/oettersdorf-7f7b3589c8/","1375":"kirche/oettersdorf-8bdc5e9e26/","1376":"kirche/oettersdorf-239768d98d/","1377":"kirche/oettersdorf-097c2226bb/","1378":"kirche/blintendorf-c2ea9d802f/","1379":"kirche/blintendorf-32c316e823/","1380":"kirche/blintendorf-2125876c91/","1381":"kirche/tiefurt-5dfdc1ef97/","1382":"kirche/bucha-759862f92a/","1383":"kirche/blintendorf-7e1b12d5f5/","1384":"kirche/volkenroda-c55ac40435/","1385":"kirche/neckeroda-aa275e08bf/","1386":"kirche/orlamuende-8f54508b82/","1387":"kirche/volkenroda-e4b163ddda/","1388":"kirche/volkenroda-550130818a/","1389":"kirche/bibra-6b64174454/","1390":"kirche/langewiesen-63e57c19b4/","1391":"kirche/jena-a8bb006f93/","1392":"kirche/thalbuergel-0c73aebec9/","1393":"kirche/thalbuergel-ea4a9207d2/","1394":"kirche/thalbuergel-a4656fbccd/","1395":"kirche/thalbuergel-14a3a816b8/","1396":"kirche/thalbuergel-857b0bbe42/","1399":"kirche/muehlhausen-debe18333a/","1400":"kirche/muehlhausen-08394f0730/","1401":"kirche/muehlhausen-44edcd1ee8/","1402":"kirche/schoenstedt-370cf55b9c/","1403":"kirche/schoenstedt-7fef7cb296/","1404":"kirche/jena-97623c64d1/","1405":"kirche/langula-8ac80bca40/","1406":"kirche/reichenbach-852e9929fe/","1407":"kirche/reichenbach-60d5ac9f0f/","1408":"kirche/reichenbach-945c0b4487/","1409":"kirche/schlossvippach-d6bd1a5e19/","1410":"kirche/oberweissbach-1442f9d6f0/","1411":"kirche/oberweissbach-6570c13af3/","1413":"kirche/ehrenstein-c05734f9cd/","1414":"kirche/muehlhausen-90b2cf5f52/","1417":"kirche/kahla-fc47cf8618/","1418":"kirche/kahla-a4ae2d6edb/","1419":"kirche/winzerla-d058c68732/","1420":"kirche/winzerla-ec4e05ad56/","1421":"kirche/winzerla-0772aafad4/","1422":"kirche/winzerla-5fe19a9145/","1423":"kirche/winzerla-9e2de48a99/","1424":"kirche/winzerla-c6d13a36dc/","1425":"kirche/winzerla-0212920804/","1426":"kirche/winzerla-c9d4fe2050/","1427":"kirche/winzerla-10c486b788/","1428":"kirche/winzerla-4190a94232/","1429":"kirche/winzerla-6c9ab16d7a/","1430":"kirche/winzerla-2a3c31286f/","1431":"kirche/winzerla-f38008bdd5/","1432":"kirche/winzerla-9df9f0e81a/","1433":"kirche/winzerla-74f99404ff/","1434":"kirche/winzerla-034c49652d/","1435":"kirche/winzerla-a5d4fecb54/","1436":"kirche/winzerla-bda58859fd/","1437":"kirche/winzerla-01d56e13f3/","1438":"kirche/winzerla-9f37f56178/","1439":"kirche/winzerla-92b6c151f2/","1440":"kirche/nennsdorf-51a2c31d47/","1441":"kirche/nennsdorf-b67efd4bed/","1442":"kirche/nennsdorf-afbe5020ee/","1443":"kirche/nennsdorf-821b98e1de/","1444":"kirche/nennsdorf-b8dcfec749/","1445":"kirche/nennsdorf-3f0ea3d6ad/","1446":"kirche/nennsdorf-971c82df3b/","1447":"kirche/nennsdorf-7e9f538177/","1448":"kirche/nennsdorf-36e4a148b2/","1449":"kirche/nennsdorf-a25438f3fe/","1450":"kirche/nennsdorf-cbea925c53/","1451":"kirche/nennsdorf-4934fcf660/","1452":"kirche/weimar-ae5921b417/","1453":"kirche/weimar-63ce7ec2c4/","1454":"kirche/weimar-58e7c1d7bb/","1455":"kirche/weimar-1520ab5a1b/","1456":"kirche/weimar-7f4fa9ebca/","1457":"kirche/weimar-4553a6d767/","1458":"kirche/kromsdorf-sued-c3b95dca4a/","1459":"kirche/kromsdorf-sued-f29259251b/","1460":"kirche/kromsdorf-sued-48aac6e894/","1461":"kirche/kromsdorf-sued-dc0e75fa23/","1462":"kirche/kromsdorf-sued-1ae28a51ef/","1463":"kirche/kromsdorf-sued-e6f6d228b9/","1464":"kirche/kromsdorf-sued-aa2bcb0556/","1465":"kirche/kromsdorf-sued-e5f83459ab/","1466":"kirche/kromsdorf-sued-0d36334dcf/","1467":"kirche/kromsdorf-sued-47141a6fbc/","1468":"kirche/suessenborn-dabb1d7c7b/","1469":"kirche/suessenborn-f531004385/","1470":"kirche/suessenborn-89b0fd3190/","1471":"kirche/suessenborn-567342e4c7/","1472":"kirche/suessenborn-60cbdf751c/","1473":"kirche/suessenborn-337d775f78/","1474":"kirche/goeschwitz-b721a63550/","1475":"kirche/goeschwitz-63a437f2c7/","1476":"kirche/goeschwitz-6bd53980fb/","1477":"kirche/goeschwitz-eabdfd1338/","1478":"kirche/mellingen-159a87b213/","1479":"kirche/mellingen-2679c53a1a/","1480":"kirche/mellingen-2025e5d81f/","1481":"kirche/mellingen-0666028a3e/","1482":"kirche/mellingen-1d7d504f9c/","1483":"kirche/mellingen-c0ce3fc3a2/","1484":"kirche/mellingen-968e364318/","1485":"kirche/mellingen-1d7a7a52d7/","1486":"kirche/mellingen-fa98712bb3/","1487":"kirche/mellingen-e10a925edb/","1488":"kirche/mellingen-916cd5eb1d/","1489":"kirche/mellingen-9281db6caf/","1490":"kirche/partschefeld-825a1afc77/","1491":"kirche/partschefeld-549a2a56f5/","1492":"kirche/partschefeld-005d6969ba/","1493":"kirche/partschefeld-e5c1529ccb/","1494":"kirche/partschefeld-5bacceffbd/","1495":"kirche/partschefeld-e8e1adae5b/","1496":"kirche/partschefeld-41cf2bed45/","1497":"kirche/dorndorf-1afe5f4057/","1498":"kirche/reinstaedt-04d3c935ce/","1499":"kirche/reinstaedt-0634f919a5/","1500":"kirche/neustadt-an-der-orla-2b9e83afcf/","1501":"kirche/neustadt-an-der-orla-0b10b83e1d/","1502":"kirche/neustadt-an-der-orla-d2faea18fa/","1503":"kirche/moderwitz-396dd8de84/","1504":"kirche/moderwitz-fd16f9ac84/","1505":"kirche/moderwitz-f6341a68bc/","1506":"kirche/moderwitz-ce95fd513b/","1507":"kirche/moderwitz-cfa251c900/","1508":"kirche/moderwitz-656c03b1c4/","1509":"kirche/moderwitz-8e5f02b984/","1510":"kirche/steinbruecken-ef5ce15255/","1511":"kirche/steinbruecken-241b614185/","1512":"kirche/steinbruecken-2d47d9b549/","1513":"kirche/steinbruecken-caf78f5744/","1514":"kirche/steinbruecken-9e148a92b5/","1515":"kirche/steinbruecken-4b9115cf96/","1516":"kirche/steinbruecken-147fce4871/","1517":"kirche/steinbruecken-0f87d1c904/","1518":"kirche/steinbruecken-eff787caea/","1519":"kirche/steinbruecken-fda6fc90c6/","1520":"kirche/steinbruecken-da08669167/"}
const photoRoot=location.origin
const toolbar=document.createElement('div')
toolbar.id='churchModes'
toolbar.innerHTML='<button type="button" id="filesMode">Fotos für X</button><button type="button" id="cardMode">Link mit Vorschau</button>'
const filePane=document.createElement('section')
filePane.id='churchFiles'
while(dialog.children.length>1)filePane.append(dialog.children[1])
const cardPane=document.createElement('section')
cardPane.id='churchCard'
cardPane.innerHTML='<img id="photoCardImage" alt=""><div class="shareHead"><b>Vorschaubild wählen</b><span id="photoPosition"></span></div><div id="cardStrip"></div><div class="shareAlt"><button id="photoX" type="button">Auf X teilen · Fotos wählen</button><button id="copyPhotoUrl">Link kopieren</button></div><button id="sendPhotoUrl">Weitere Apps …</button><div id="cardStatus" role="status"></div><input id="photoUrl" aria-label="Link zum Foto" readonly>'
dialog.append(toolbar,cardPane,filePane)
const preview=$('photoCardImage'),address=$('photoUrl'),choices=$('cardStrip'),notice=$('cardStatus')
function selectPhoto(idx){
 const d=items[idx],title=(d.travel?d.title:siteInfo(d).title)+' · '+d.name
 const url=new URL(pathFor(d),photoRoot).href
 address.value=linkFor(url,'link')
 notice.textContent=''
 preview.hidden=false
 preview.alt=title
 preview.src=d.shareFull||url+'card.jpg'
 lead=idx
 for(const b of choices.children)b.setAttribute('aria-pressed',String(Number(b.dataset.index)===idx))
 $('photoPosition').textContent=(Array.from(choices.children).findIndex(b=>Number(b.dataset.index)===idx)+1)+' / '+choices.children.length
}
preview.onerror=()=>{preview.hidden=true;notice.textContent='Vorschaubild konnte nicht geladen werden.'}
address.onclick=()=>address.select()
$('copyPhotoUrl').onclick=async()=>{
 const url=address.value
 try{await navigator.clipboard.writeText(url);if(address.value===url)notice.textContent='Link kopiert.'}
 catch{address.focus();address.select();notice.textContent='Link markiert. Bitte kopieren.'}
}
$('sendPhotoUrl').hidden=!navigator.share
$('sendPhotoUrl').onclick=async()=>{
 try{await navigator.share({title:preview.alt,url:linkFor(address.value,'apps')})}
 catch(e){if(e.name!=='AbortError')notice.textContent='Bitte den Link kopieren.'}
}
function switchMode(card){
 cardPane.hidden=!card;filePane.hidden=card
 $('cardMode').setAttribute('aria-pressed',String(card))
 $('filesMode').setAttribute('aria-pressed',String(!card))
 dialog.scrollTop=0
 if(card){
  const b=choices.querySelector('[aria-pressed=true]')
  if(b)choices.scrollLeft=b.offsetLeft-choices.offsetLeft-(choices.clientWidth-b.clientWidth)/2
 }else{
  update()
  const first=gallery.children[[...selection][0]]
  if(first)gallery.scrollTop=first.getBoundingClientRect().top-gallery.getBoundingClientRect().top+gallery.scrollTop
 }
}
$('cardMode').onclick=()=>switchMode(true)
function chooseFiles(x){
 forX=x
 send.textContent=x?'Mit Fotos teilen · X auswählen':'Fotos und Text teilen'
 if(x&&lead!==null&&selection.size<=1&&filePane.hidden)selection=new Set([indices.indexOf(lead)])
 switchMode(false)
}
$('photoX').onclick=e=>{e.preventDefault();chooseFiles(true)}
$('filesMode').onclick=()=>chooseFiles(true)
function startSharing(d){
 choices.replaceChildren()
 const enabled=indices.some(idx=>pathFor(items[idx]))
 toolbar.hidden=!enabled
 if(enabled){
  for(const idx of indices){
   const item=items[idx]
   if(!pathFor(item))continue
   const b=document.createElement('button'),im=new Image()
   b.dataset.index=idx
   im.src=item.shareThumb||thumb(item.id);im.alt='Foto '+(choices.children.length+1)+' aus '+d.name
   b.append(im);b.onclick=()=>selectPhoto(idx);choices.append(b)
  }
  selectPhoto(pathFor(d)?active:indices.find(idx=>pathFor(items[idx])))
 }
 dialog.showModal();chooseFiles(true)
}

const sharedPhoto=new URLSearchParams(location.search).get('foto')
if(sharedPhoto){
 const ix=photos.findIndex(d=>cardPaths[d.id]==='kirche/'+sharedPhoto+'/')
 if(ix>=0){
  const a=groups.get(photos[ix].group)
  album=a;originalShow(ix)
  $('count').textContent='FOTO '+(a.indexOf(ix)+1)+' / '+a.length+' · '+photos[ix].file
 }
}
function publicKey(pic){
 return pic.publicId||pic.path?.match(/-([a-f0-9]{10})\/$/)?.[1]
}
async function copyUrl(button,url){
 try{
  await navigator.clipboard.writeText(url)
  button.textContent='Kopiert'
  setTimeout(()=>{if(button.textContent==='Kopiert')button.textContent='Link kopieren'},1800)
 }catch{window.prompt('Sammlungslink kopieren',url)}
}
// Bildbände: mehrere Motive pro Kirche, in der gewählten Reihenfolge.
const sets=document.createElement('dialog')
sets.id='collectionShare'
sets.setAttribute('aria-labelledby','setTitle')
sets.innerHTML=`
 <div class="setHeader"><div><small></small><h2 id="setTitle">Als Sammlung teilen</h2></div><button aria-label="Schließen">×</button></div>
 <div class="setFind">
  <input type="search" placeholder="Ort oder Kirche suchen …" aria-label="Kirchen suchen">
  <button class="setExample">Allersberg · 5 Kirchen übernehmen</button>
 </div>
 <div class="setBody"></div>
 <div class="setFoot"><div role="status"></div><div class="setActions"><button class="setBack"></button><button class="setNext"></button></div></div>`
document.body.append(sets)
const q=s=>sets.querySelector(s),area=q('.setBody'),query=q('input'),example=q('.setExample')
const back=q('.setBack'),next=q('.setNext'),status=q('[role=status]')
q('.setHeader button').onclick=()=>sets.close()
const drafts=new Map()
const reinstadt=["aa4da3b99b", "67ede56605", "d015b870ac", "06f4cb2d91", "705162bdbd"]
const allersberg=['e88f4a6631440a65','e745252e0c2a9d0c','c97a1689da7ce2b8','27887a9ca4ccc98b','541348041f64d0e7']
const sampleText='Fünf Kirchen in Allersberg und Sankt Wolfgang. Vom mittelalterlichen Turm von Allerheiligen bis zur Christuskirche von 1933.\n\n#Allersberg #Mittelfranken #Dorfkirchen'
let library,picks,scope,custom,withLinks,run=0
const preparedPhotos=new Map()
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ß','ss')
function add(parent,tag,value,cls){
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(value)el.textContent=value
 parent.append(el)
 return el
}
function control(parent,label,hint,fn){
 const b=add(parent,'button',label)
 b.title=hint;b.setAttribute('aria-label',hint);b.onclick=fn
 return b
}
function tile(parent,pic,label){
 const im=add(parent,'img')
 im.loading='lazy';im.alt=label;im.src=pic.small
}
function startSet(key,entries,preset=false){
 scope=key
 library=entries.sort((a,b)=>a.place.localeCompare(b.place,'de')||a.title.localeCompare(b.title,'de'))
 const saved=drafts.get(scope)
 picks=[]
 for(const {anchor,ids} of saved?.groups||[]){
  const church=library.find(c=>c.pics.some(pic=>pic.id===anchor||ids.includes(pic.id)))
  if(church)picks.push({church,selected:ids.map(id=>church.pics.find(p=>p.id===id)).filter(Boolean)})
 }
 custom=saved?.text
 withLinks=saved?.links??true
 sets.classList.toggle('setTravel',key==='eu')
 q('.setHeader small').textContent=key==='eu'?'Über den Tellerrand':'Thüringer Dorfkirchen'
 query.value=''
 const sample=key==='eu'?allersberg.map(id=>{
  const church=library.find(c=>c.pics.some(pic=>pic.publicId===id))
  return church&&{church,selected:[church.pics.find(pic=>pic.publicId===id)]}
 }):reinstadt.map(group=>{
  const church=library.find(c=>c.pics.some(pic=>publicKey(pic)===group))
  return church&&{church,selected:[church.pics[0]]}
 })
 example.textContent=(key==='eu'?'Allersberg':'Reinstädter Grund')+' · 5 Kirchen übernehmen'
 const available=sample.length===5&&sample.every(Boolean)
 example.hidden=!available
 example.onclick=()=>{
  picks=sample.map(x=>({...x,selected:[...x.selected]}));custom=undefined;withLinks=true;review()
 }
 if(!sets.open)sets.showModal()
 if(preset&&available&&!picks.length)example.click()
 else if(picks.length)review()
 else choose()
}
sets.onclose=()=>{
 run++
 preparedPhotos.clear()
 drafts.set(scope,{groups:picks.map(x=>({anchor:x.church.pics[0].id,ids:x.selected.map(pic=>pic.id)})),text:custom,links:withLinks})
 area.replaceChildren();next.onclick=null;example.onclick=null
}
window.startTravelSet=startSet
window.startThuringiaSet=(preset=false)=>startSet('th',Array.from(groups.values(),indices=>{
 const d=photos[indices[0]]
 return {group:d.group,place:d.name,title:siteInfo(d).title||'Kirche',pics:indices.map(i=>{
  const id=photos[i].id
  return {id,small:thumb(id),src:full(id),path:cardPaths[id]}
 })}
}),preset)
function choose(){
 run++;q('.setFind').hidden=false
 back.textContent='Leeren';back.disabled=!picks.length
 back.onclick=()=>{picks=[];custom=undefined;withLinks=true;choose()}
 next.onclick=review
 area.scrollTop=0
 renderList()
}
function renderList(){
 const term=normalize(query.value.trim())
 const found=library.filter(c=>normalize(c.place+' '+c.title+' '+(c.region||'')).includes(term))
 area.replaceChildren()
 function update(){
  next.disabled=!picks.length
  next.textContent='Auswahl prüfen ('+picks.length+')'
  status.textContent=picks.length?'Pro Kirche kannst du mehrere Fotos auswählen.':'Kirchen antippen, dann die Motive auswählen.'
  back.disabled=!picks.length
  Array.from(area.querySelectorAll('button')).forEach((b,i)=>{
   const n=picks.findIndex(x=>x.church===found[i])
   b.setAttribute('aria-pressed',String(n>=0))
   b.lastChild.textContent=n>=0?n+1:'+'
  })
 }
 for(const church of found){
  const b=add(area,'button','','setRow')
  tile(b,church.pics[0],'')
  const description=add(b,'span')
  add(description,'strong',church.place);add(description,'small',church.title)
  add(b,'span','','setNumber')
  b.onclick=()=>{
   const at=picks.findIndex(x=>x.church===church)
   if(at>=0)picks.splice(at,1)
   else picks.push({church,selected:[church.pics[0]]})
   update()
  }
 }
 if(!found.length)add(area,'p','Keine Kirche gefunden.')
 update()
}
query.oninput=()=>{area.scrollTop=0;renderList()}
function suggested(){
 if(scope==='th'&&picks.length===reinstadt.length&&reinstadt.every(group=>picks.some(x=>x.church.pics.some(pic=>publicKey(pic)===group))))
  return 'Die Kirchen des Reinstädter Grundes\n\nVon Bibra über Gumperda und Reinstädt bis nach Geunitz und Wittersroda. Fünf Dorfkirchen in einem Seitental der Saale.\n\n#Thüringen #Dorfkirchen'

 if(picks.length===5&&allersberg.every(id=>picks.some(x=>x.church.pics.some(p=>p.publicId===id))))return sampleText
 const places=[...new Set(picks.map(x=>x.church.place))]
 return (picks.length===1?picks[0].church.title+' in '+places[0]:picks.length+' Kirchen in '+new Intl.ListFormat('de').format(places))+'\n'+q('.setHeader small').textContent+' · Fotos © Michael Jahn'
}
function review(keep=false){
 q('.setFind').hidden=true
 const top=keep?area.scrollTop:0
 area.replaceChildren()
 back.disabled=false;back.textContent='Kirchen wählen';back.onclick=choose
 for(const [i,x] of picks.entries()){
  const row=add(area,'section','','setChurch')
  const head=add(row,'div','','setLine')
  const label=add(head,'div')
  add(label,'strong',(i+1)+'. '+x.church.place)
  add(label,'small',x.church.title)
  function move(delta){picks.splice(i,1);picks.splice(i+delta,0,x);review(true)}
  control(head,'↑','Nach oben',()=>move(-1)).disabled=!i
  control(head,'↓','Nach unten',()=>move(1)).disabled=i===picks.length-1
  control(head,'×','Kirche entfernen',()=>{picks.splice(i,1);picks.length?review(true):choose()})
  const count=add(label,'small','','setAmount')
  const strip=add(row,'div','','setStrip')
  function mark(){
   count.textContent=x.selected.length+' von '+x.church.pics.length+' ausgewählt'
   Array.from(strip.children).forEach((b,j)=>{
    const pos=x.selected.indexOf(x.church.pics[j])
    b.setAttribute('aria-pressed',String(pos>=0))
    b.dataset.order=pos<0?'':String(pos+1)
   })
  }
  for(const [j,pic] of x.church.pics.entries()){
   const b=control(strip,'','Foto '+(j+1)+' · '+x.church.title,()=>{
    const pos=x.selected.indexOf(pic)
    if(pos<0)x.selected.push(pic)
    else x.selected.splice(pos,1)
    mark()
    refresh()
   })
   tile(b,pic,'')
  }
  mark()
  strip.scrollLeft=Math.max(0,x.church.pics.indexOf(x.selected[0])*82-40)
 }
 const tip=add(area,'small','Fotos antippen zum Auswählen oder Abwählen. Die Zahlen zeigen die Reihenfolge je Kirche.','setTip')
 area.prepend(tip)
 const label=add(area,'label','Beitrag für X','setPost')
 area.prepend(label)
 const input=add(label,'textarea');input.rows=5;input.value=custom??suggested()
 const links=add(area,'label','','setLinks')
 const check=add(links,'input');check.type='checkbox';check.checked=withLinks
 add(links,'span','Sammlungslink im Beitrag')
 const tools=add(area,'div','','setLinkBar')
 const copy=control(tools,'Link kopieren','Sammlungslink kopieren',()=>copyUrl(copy,url))
 const previewLink=add(tools,'a','Vorschau ↗')
 previewLink.target='_blank';previewLink.rel='noopener noreferrer'
 const shareLink=control(tools,'Link teilen','Nur den Link mit Beitrag teilen',async()=>{
  try{await navigator.share({text:input.value.trim(),url})}
  catch(e){if(e.name!=='AbortError')status.textContent='Bitte den Link kopieren.'}
 })
 shareLink.hidden=!navigator.share
 label.after(links,tools)
 let files=[],url=''
 const payload=()=>({files,text:input.value.trim()+(check.checked&&url?'\n'+url:'')})
 function validate(){
  const supported=navigator.share&&(!navigator.canShare||navigator.canShare(payload()))
  next.disabled=!supported
  const length=Array.from(input.value.trim()).length+(check.checked?24:0)
  status.textContent=!supported?'Direktes Teilen nicht verfügbar. Du kannst den Link kopieren oder weniger Fotos wählen.':length>280?'Für X eventuell zu lang. Bitte den Beitrag prüfen.':'Im nächsten Schritt X oder eine andere App auswählen.'
 }
 input.oninput=()=>{custom=input.value;if(files.length)validate()}
 check.onchange=()=>{withLinks=check.checked;if(files.length)validate()}
 async function refresh(){
  const ticket=++run
  files=[];next.disabled=true
  const selection=picks.flatMap(x=>x.selected.map(pic=>({church:x.church,pic})))
  const activeIds=new Set(selection.map(x=>x.pic.id))
  for(const id of preparedPhotos.keys())if(!activeIds.has(id))preparedPhotos.delete(id)
  next.textContent=selection.length+(selection.length===1?' Foto teilen':' Fotos teilen')
  status.textContent='Fotos werden vorbereitet …'
  const keys=selection.map(x=>publicKey(x.pic))
  const complete=picks.every(x=>x.selected.length)
  const target=new URL('/',photoRoot)
  target.searchParams.set('sammlung',[scope==='eu'?'e':'t',...keys].join('.'))
  url=complete&&keys.every(Boolean)&&target.href.length<=7900?target.href:''
  check.disabled=!url;check.checked=!!url&&withLinks
  tools.hidden=!url
  previewLink.href=url
  copy.textContent='Link kopieren'
  links.querySelector('span').textContent=url?'Sammlungslink im Beitrag':!complete?'Pro Kirche mindestens ein Foto wählen.':keys.every(Boolean)?'Zu viele Fotos für einen einzelnen Link.':'Der Link ist nur für veröffentlichte Fotos verfügbar.'
  try{
   const missing=picks.find(x=>!x.selected.length)
   if(missing){
    status.textContent='Bitte für '+missing.church.place+' · '+missing.church.title+' ein Foto wählen oder die Kirche entfernen.'
    return
   }
   const prepared=[]
   for(const [i,x] of selection.entries()){
    if(ticket!==run)return
    const id=x.pic.id
    if(!preparedPhotos.has(id))preparedPhotos.set(id,prepare({name:x.church.place,shareFull:x.pic.src},0))
    const f=await preparedPhotos.get(id)
    prepared.push(new File([f],f.name.replace(/-1\./,'-'+(i+1)+'.'),{type:f.type}))
   }
   if(ticket!==run)return
   files=prepared;validate()
  }catch{if(ticket===run){preparedPhotos.clear();status.textContent='Foto konnte nicht geladen werden. Bitte Motiv erneut wählen.'}}
 }
 next.onclick=async()=>{
  const ticket=run
  next.disabled=true
  try{await navigator.share(payload())}
  catch(e){if(ticket===run&&e.name!=='AbortError')status.textContent='Übergabe fehlgeschlagen. Bitte weniger Bilder versuchen.'}
  finally{if(ticket===run)next.disabled=false}
 }
 area.scrollTop=top
 refresh()
}

// Only resolve identifiers against the published album, never as arbitrary URLs.
function readCollection(raw){
 const [kind,...keys]=raw.split('.')
 const eu=kind==='e'
 const catalog=new Map()
 if(eu){
  for(const d of window.travel.collectionPhotos()){
   catalog.set(d.id,{place:d.place,title:d.name,src:'europa/'+d.id+'.webp',small:'europa/'+d.id+'-small.webp',href:'/?europa='+d.id+'&geschichten=1'})
  }
 }else if(kind==='t'){
  for(const d of photos){
   const key=publicKey({path:cardPaths[d.id]})
   if(key)catalog.set(key,{place:d.name,title:siteInfo(d).title||'Kirche',src:full(d.id),small:thumb(d.id),href:'/'+cardPaths[d.id]})
  }
 }
 const list=[...new Set(keys)].map(key=>catalog.get(key)).filter(Boolean)
 const reader=add(document.body,'dialog','','photoSet')
 reader.setAttribute('aria-label','Geteilte Sammlung')
 reader.classList.toggle('sea',eu)
 const header=add(reader,'div','','galleryHead')
 add(header,'strong',eu?'Über den Tellerrand':'Thüringer Dorfkirchen')
 const close=()=>reader.close()
 control(header,'×','Zurück zur App',close)
 reader.onclose=()=>{
  history.replaceState(null,'','/')
  reader.remove()
  if(eu)window.travel.open()
  else toggleGrid(true)
 }
 if(!list.length){
  add(reader,'p','Diese Sammlung ist nicht verfügbar. Öffne den Bildband, um weitere Kirchen zu entdecken.')
  control(reader,'Zum Bildband','Zum Bildband',close)
  reader.showModal()
  return
 }
 const hero=add(reader,'div','','galleryImage')
 const photo=add(hero,'img')
 const caption=add(reader,'div','','galleryText')
 const place=add(caption,'h2'),title=add(caption,'a'),count=add(caption,'span')
 const nav=add(reader,'div','','galleryNav')
 const prev=control(nav,'←','Vorheriges Foto',()=>show(at-1))
 const strip=add(nav,'div','','galleryStrip')
 const forward=control(nav,'→','Nächstes Foto',()=>show(at+1))
 const foot=add(reader,'div','','galleryFoot')
 add(foot,'small','Fotos © Michael Jahn')
 const copy=control(foot,'Link kopieren','Sammlungslink kopieren',()=>copyUrl(copy,location.href))
 if(list.length!==keys.length)add(reader,'small','Einige Motive sind nicht mehr verfügbar.')
 let at=0,start
 const tiles=list.map((d,i)=>{
  const b=control(strip,'','Foto '+(i+1)+' · '+d.place,()=>show(i))
  tile(b,d,d.place)
  return b
 })
 function show(i){
  at=(i+list.length)%list.length
  const d=list[at]
  photo.src=d.src;photo.alt=d.title+' · '+d.place
  place.textContent=d.place;title.textContent=d.title+' →';title.href=d.href
  count.textContent=(at+1)+' / '+list.length
  tiles.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===at)))
  strip.scrollLeft=tiles[at].offsetLeft-(strip.clientWidth-tiles[at].offsetWidth)/2
 }
 prev.disabled=forward.disabled=list.length<2
 reader.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();show(at+(e.key==='ArrowRight'?1:-1))}
 }
 hero.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null}
 hero.ontouchend=e=>{
  if(!start)return
  const dx=e.changedTouches[0].clientX-start.clientX
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY))show(at+(dx<0?1:-1))
  start=null
 }
 reader.showModal();show(0)
}
const incoming=new URLSearchParams(location.search).get('sammlung')
if(incoming)readCollection(incoming)
const tabs=document.querySelectorAll('header nav button')
const paths=['<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>','<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>','<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>']
for(const [i,b] of tabs.entries())if(paths[i])b.querySelector('svg')?.replaceWith(document.createRange().createContextualFragment(svg(paths[i])))
})()
