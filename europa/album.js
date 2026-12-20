window.travel=(()=>{
 const node=(parent,tag,cls='',text='')=>{
  const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el
 }
 const button=(p,t,fn,cls='')=>{const b=node(p,'button',cls,t);b.type='button';b.onclick=fn;return b}
 const modal=(label)=>{
  const d=node(document.body,'dialog','euDialog');d.setAttribute('aria-label',label)
  return d
 }
 const credits='<small class="euCredit">Kirchen © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> (Geofabrik) · Orte und Grenzen © EuroGeographics für die Verwaltungsgrenzen, Eurostat/GISCO 2024 · Natural Earth · <a target="_blank" rel="noopener" href="https://www.geonames.org/">GeoNames</a> (CC BY 4.0)</small>'
 const makeMap=(el,p,z)=>{
  const m=L.map(el,{attributionControl:false,scrollWheelZoom:false,zoomAnimation:false}).setView(p,z)
  L.control.attribution({prefix:false}).addTo(m)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m)
  return m
 }
 const marker=(m,p)=>L.circleMarker(p,{radius:9,color:'#fff',weight:3,fillColor:'#a14325',fillOpacity:1}).addTo(m)
 const album=modal('Über den Tellerrand'),view=modal('Foto ansehen')
 let mode='Bildband',atlas,rows=[]
 const image=(parent,r,small)=>{const pic=node(parent,'img');pic.alt=r.name+' in '+r.place;pic.loading='lazy';pic.src='europa/'+r.id+(small?'-small':'')+'.webp';return pic}
 function photo(list,index){
  const r=list[index]
  view.replaceChildren()
  const bar=node(view,'div','euButtons')
  button(bar,'← Zurück',()=>view.close())
  node(bar,'b','',index+1+' / '+list.length)
  const send=button(bar,'Teilen',()=>share(send,r))
  image(view,r,false)
  node(view,'h2','',r.name)
  node(view,'p','',[r.place,r.region,r.country].join(' · '))
  if(list.length>1){
   const arrows=node(view,'div','euButtons')
   button(arrows,'← Voriges',()=>photo(list,(index+list.length-1)%list.length))
   button(arrows,'Nächstes →',()=>photo(list,(index+1)%list.length))
   const strip=node(view,'div','euStrip')
   list.forEach((item,i)=>{
    const tile=button(strip,'',()=>photo(list,i))
    tile.setAttribute('aria-label','Foto '+(i+1)+' von '+list.length)
    tile.setAttribute('aria-pressed',String(i===index))
    image(tile,item,true)
   })
   strip.scrollLeft=Math.max(0,index*66-strip.clientWidth/2+30)
  }
  if(!view.open)view.showModal()
 }
 view.classList.add('euView')
 const unique=values=>Array.from(new Set(values)).sort((a,b)=>a.localeCompare(b,'de'))
 function render(){
  atlas?.remove();atlas=null
  const grid=$('euGrid'),country=$('euCountry').value,region=$('euArea').value
  const list=rows.filter(r=>(!country||country===r.country)&&(!region||region===r.region))
  const sites=new Map()
  for(const r of list){
   const k=r.p.join(',')
   if(!sites.has(k))sites.set(k,[])
   sites.get(k).push(r)
  }
  grid.replaceChildren()
  $('euTotal').textContent=sites.size+' '+(sites.size===1?'Standort':'Standorte')+' · '+list.length+' '+(list.length===1?'Foto':'Fotos')
  for(const b of album.querySelectorAll('.euTabs button'))b.setAttribute('aria-pressed',String(b.textContent===mode))
  if(mode==='Karte'){
   const el=node(grid,'div','euAtlas')
   atlas=makeMap(el,[50,9],4)
   for(const group of sites.values()){
    const r=group[0],label=node(document.createDocumentFragment(),'b','',r.place+' · '+r.name+' ('+group.length+')')
    marker(atlas,r.p).bindTooltip(label).on('click',()=>photo(group,0))
   }
   if(list.length)atlas.fitBounds(list.map(r=>r.p),{padding:[35,35],maxZoom:16,animate:false})
  }else{
   const cards=node(grid,'div','euCards')
   for(const group of sites.values()){
    const r=group[0]
    const card=button(cards,'',()=>photo(group,0),'euCard')
    image(card,r,true)
    node(card,'span','euBadge',group.length+(group.length===1?' Foto':' Fotos'))
    node(card,'small','',r.region+' · '+r.country)
    node(card,'b','',r.place)
    node(card,'span','',r.name)
   }
  }
 }
 function open(){
  window.publicVisit?.('/europa','Über den Tellerrand')
  album.innerHTML=`<div class="euButtons"><small class="euKicker">Europa · Fotoarchiv</small><button aria-label="Schließen" id="euClose">×</button></div>
  <h2>Über den Tellerrand</h2><p>Dorfkirchen jenseits von Thüringen · Fotos © Michael Jahn</p>
  <div class="euButtons"><div class="euTabs"></div><button id="euShare" class="euOn">Teilen</button></div>
  <div class="euFilters"><select id="euCountry" aria-label="Land"></select><select id="euArea" aria-label="Region"></select></div>
  <p id="euTotal" role="status">Lade Fotos …</p><div id="euGrid"></div>${credits}`
  $('euClose').onclick=()=>album.close()
  $('euShare').onclick=()=>share($('euShare'))
  album.onclose=()=>{atlas?.remove();atlas=null}
  if(!album.open)album.showModal()
  album.scrollTop=0
  try{
   rows=[{"id": "4f7d9dc7550e2d26", "place": "Ambon", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cyr et Sainte-Julitte", "p": [47.55465, -2.55887]}, {"id": "41a7671a886e040d", "place": "Ambon", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cyr et Sainte-Julitte", "p": [47.55465, -2.55887]}, {"id": "484b1aab32625a85", "place": "Ambon", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cyr et Sainte-Julitte", "p": [47.55465, -2.55887]}, {"id": "864691d0861b7716", "place": "Saint-Gildas-de-Rhuys", "region": "Bretagne", "country": "Frankreich", "name": "Abbaye Saint-Gildas-de-Rhuys", "p": [47.49989, -2.83968]}, {"id": "406e40a0759116d9", "place": "Ambon", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cyr et Sainte-Julitte", "p": [47.55465, -2.55887]}, {"id": "858c6ca162d19827", "place": "Ambon", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cyr et Sainte-Julitte", "p": [47.55465, -2.55887]}, {"id": "770567ba810c72cc", "place": "Saint-Gildas-de-Rhuys", "region": "Bretagne", "country": "Frankreich", "name": "Abbaye Saint-Gildas-de-Rhuys", "p": [47.49989, -2.83968]}, {"id": "c96a5ff63d15b410", "place": "Saint-Gildas-de-Rhuys", "region": "Bretagne", "country": "Frankreich", "name": "Abbaye Saint-Gildas-de-Rhuys", "p": [47.49989, -2.83968]}, {"id": "d80f2a99b7788cf0", "place": "Saint-Gildas-de-Rhuys", "region": "Bretagne", "country": "Frankreich", "name": "Abbaye Saint-Gildas-de-Rhuys", "p": [47.49989, -2.83968]}, {"id": "750efd9c2e35a121", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "83c0d32d163b27ba", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "7b93ec9be8ca1c77", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "76821f00df4223c0", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "f94d15218ff4a96e", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame-de-la-Côte", "p": [47.49358, -2.68099]}, {"id": "e9cc5973e97ae513", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Kirche", "p": [47.5071, -2.68482]}, {"id": "b097998248c9a9b6", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Jacques de Trevenaste", "p": [47.50038, -2.78153]}, {"id": "1f5c3bb5eaad449e", "place": "Saint-Gildas-de-Rhuys", "region": "Bretagne", "country": "Frankreich", "name": "Abbaye Saint-Gildas-de-Rhuys", "p": [47.49989, -2.83968]}, {"id": "dc5f33cddd22bed3", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame-de-la-Côte", "p": [47.49358, -2.68099]}, {"id": "d969f6a28d3e9121", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame-de-la-Côte", "p": [47.49358, -2.68099]}, {"id": "c1d189d72eaa77b7", "place": "Saint-Gildas-de-Rhuys", "region": "Bretagne", "country": "Frankreich", "name": "Abbaye Saint-Gildas-de-Rhuys", "p": [47.49989, -2.83968]}, {"id": "3e3f55c4b1641bc7", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Saturnin", "p": [47.52735, -2.76838]}, {"id": "5347341ec2837bc6", "place": "Saint-Gildas-de-Rhuys", "region": "Bretagne", "country": "Frankreich", "name": "Abbaye Saint-Gildas-de-Rhuys", "p": [47.49989, -2.83968]}, {"id": "c79e1f7498b5d0ca", "place": "Saint-Gildas-de-Rhuys", "region": "Bretagne", "country": "Frankreich", "name": "Abbaye Saint-Gildas-de-Rhuys", "p": [47.49989, -2.83968]}, {"id": "3c37be79121a3a01", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Saturnin", "p": [47.52735, -2.76838]}, {"id": "d40a79945c1f7e3c", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Saturnin", "p": [47.52735, -2.76838]}, {"id": "7a88d9a62e9c60d4", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Saturnin", "p": [47.52735, -2.76838]}, {"id": "bfa3254885698552", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Saturnin", "p": [47.52735, -2.76838]}, {"id": "520ccf610568b700", "place": "Le Hézo", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Vincent", "p": [47.58571, -2.70496]}, {"id": "cb1ca02d63ccf022", "place": "Le Hézo", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Vincent", "p": [47.58571, -2.70496]}, {"id": "7e2c989b585a9555", "place": "Séné", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Patern", "p": [47.61903, -2.73716]}, {"id": "107c9bd8a2005a30", "place": "Séné", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Patern", "p": [47.61903, -2.73716]}, {"id": "f0c1dd551066d7bc", "place": "Le Hézo", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Vincent", "p": [47.58571, -2.70496]}, {"id": "5fef4e70e5d75eae", "place": "Vannes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [47.65789, -2.75678]}, {"id": "575f8acee452cc42", "place": "Vannes", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Patern", "p": [47.65944, -2.754]}, {"id": "e0508259de24a559", "place": "Vannes", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Patern", "p": [47.65944, -2.754]}, {"id": "739979f03b985d76", "place": "Vannes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [47.65789, -2.75678]}, {"id": "0d16633d5b0e66d1", "place": "Vannes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [47.65789, -2.75678]}, {"id": "ecd37291bd24fca5", "place": "Vannes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [47.65789, -2.75678]}, {"id": "d83555290e923ad2", "place": "Vannes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [47.65789, -2.75678]}, {"id": "6c699fa80ca926ee", "place": "Theix-Noyalo", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame-la-Blanche", "p": [47.62861, -2.65036]}, {"id": "fda1cfab9d8e7d92", "place": "Theix-Noyalo", "region": "Bretagne", "country": "Frankreich", "name": "Église Sainte-Cécile", "p": [47.62853, -2.6492]}, {"id": "601e5f8e5b7c10fd", "place": "Saint-Armel", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Armel", "p": [47.573, -2.70947]}, {"id": "4876c222d6640460", "place": "Sarzeau", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Colombier", "p": [47.54673, -2.72295]}, {"id": "10e08140d5c2ad37", "place": "Le Tour-du-Parc", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Vincent-Ferrier", "p": [47.52613, -2.64815]}, {"id": "5c86b51641b252c3", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "f9bbd4f7aa132473", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "f43ee9bf4de57436", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "d42ee0e530f1da65", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "6f842466093c1386", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "ba75175aac919ae6", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "ba88d4faeca757e4", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "ed508d2eef19b3e1", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "9b463960ae4bce5a", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "9d546be94781bf8e", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "4069ac3381fab22c", "place": "Rennes", "region": "Bretagne", "country": "Frankreich", "name": "Cathédrale Saint-Pierre", "p": [48.11159, -1.68338]}, {"id": "c2ce8980050b41b1", "place": "Ambon", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cyr et Sainte-Julitte", "p": [47.55465, -2.55887]}, {"id": "4303691ea1551992", "place": "Ambon", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cyr et Sainte-Julitte", "p": [47.55465, -2.55887]}, {"id": "29f183a2f5da1008", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Église Notre-Dame-de-Bonne-Nouvelle", "p": [47.5204, -2.57863]}, {"id": "5fbd112399009ec5", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Église Notre-Dame-de-Bonne-Nouvelle", "p": [47.5204, -2.57863]}, {"id": "61c06c44e45944d0", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Église Notre-Dame-de-Bonne-Nouvelle", "p": [47.5204, -2.57863]}, {"id": "f245bed29461baea", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Église Notre-Dame-de-Bonne-Nouvelle", "p": [47.5204, -2.57863]}, {"id": "f2b735f100120d37", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Pierre", "p": [47.51367, -2.6231]}, {"id": "e11dfb43cf186223", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Pierre", "p": [47.51367, -2.6231]}, {"id": "8462c029bad8ad0c", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Pierre", "p": [47.51367, -2.6231]}, {"id": "4ba28daaf1f3d959", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Pierre", "p": [47.51367, -2.6231]}, {"id": "8d14463ba2f63dcf", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Pierre", "p": [47.51367, -2.6231]}, {"id": "4bb29ef491d7127e", "place": "Damgan", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Pierre", "p": [47.51367, -2.6231]}, {"id": "88fe1e05f66e3154", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "9fc4396e66e117be", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "4a034bd8ef36807d", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "b01c7138480f6212", "place": "Surzur", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Symphorien", "p": [47.57777, -2.6297]}, {"id": "349971c6c18dcddd", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Armel", "p": [47.59778, -3.11301]}, {"id": "bde3cdbc449250cb", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Armel", "p": [47.59778, -3.11301]}, {"id": "26fe555a836e6aa7", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Armel", "p": [47.59778, -3.11301]}, {"id": "593f89acdb860686", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Armel", "p": [47.59778, -3.11301]}, {"id": "a33db44b332febfd", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame des Fleurs", "p": [47.59626, -3.11367]}, {"id": "47d925ade8101e32", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame des Fleurs", "p": [47.59626, -3.11367]}, {"id": "9d2d25ac781c6d22", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Sainte-Barbe", "p": [47.60676, -3.13523]}, {"id": "c1ec136ed83f1f05", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Sainte-Barbe", "p": [47.60676, -3.13523]}, {"id": "7755532628c67644", "place": "Plouharnel", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Sainte-Barbe", "p": [47.60676, -3.13523]}, {"id": "4ce1086709460244", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Gildas", "p": [47.66728, -2.98615]}, {"id": "871c25fe34ab68e9", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Gildas", "p": [47.66728, -2.98615]}, {"id": "efc1207853bcdebf", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Gildas", "p": [47.66728, -2.98615]}, {"id": "3c3826a343a86053", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Gildas", "p": [47.66728, -2.98615]}, {"id": "cfd5a75c6ece3395", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame de Lourdes", "p": [47.66558, -2.97708]}, {"id": "76f103973f444e52", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Sauveur", "p": [47.66533, -2.97687]}, {"id": "8134b41ad52f1c20", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Sauveur", "p": [47.66533, -2.97687]}, {"id": "7760a0fe234353fb", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Sauveur", "p": [47.66533, -2.97687]}, {"id": "7278cfa00644b89b", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame de Lourdes", "p": [47.66558, -2.97708]}, {"id": "d334342155a32982", "place": "Auray", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Notre-Dame de Lourdes", "p": [47.66558, -2.97708]}, {"id": "d0903b65c041915d", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cornély", "p": [47.58335, -3.07886]}, {"id": "7db08d067e1edd3d", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cornély", "p": [47.58335, -3.07886]}, {"id": "662056b22976bcd3", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cornély", "p": [47.58335, -3.07886]}, {"id": "4e4314fb67f2f874", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cornély", "p": [47.58335, -3.07886]}, {"id": "7b7a477ad61ba9c1", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cornély", "p": [47.58335, -3.07886]}, {"id": "74248eb925c1fc8f", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cornély", "p": [47.58335, -3.07886]}, {"id": "d5114997e78943d7", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cornély", "p": [47.58335, -3.07886]}, {"id": "1f0ebb698168cffd", "place": "Erdeven", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Pierre-et-Saint-Paul", "p": [47.64135, -3.15561]}, {"id": "83f2b7cca3dc05ae", "place": "Erdeven", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Pierre-et-Saint-Paul", "p": [47.64135, -3.15561]}, {"id": "a485b9d61f8f4192", "place": "Erdeven", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Pierre-et-Saint-Paul", "p": [47.64135, -3.15561]}, {"id": "fca7d0e0dcb269f2", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Cornély", "p": [47.58335, -3.07886]}, {"id": "f839ba7d21165784", "place": "Crach", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Thuriau", "p": [47.61644, -3.00129]}, {"id": "c8c1e14c4397a85a", "place": "Crach", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Thuriau", "p": [47.61644, -3.00129]}, {"id": "8c1c45dfff515d1f", "place": "Crach", "region": "Bretagne", "country": "Frankreich", "name": "Église Saint-Thuriau", "p": [47.61644, -3.00129]}, {"id": "3646df8c982d20c0", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Colomban", "p": [47.57316, -3.09584]}, {"id": "7dccd2281e7cdc68", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Colomban", "p": [47.57316, -3.09584]}, {"id": "7497e06cb483f052", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Colomban", "p": [47.57316, -3.09584]}, {"id": "4951333efc5efe4c", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Colomban", "p": [47.57316, -3.09584]}, {"id": "637017869d9a0200", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Colomban", "p": [47.57316, -3.09584]}, {"id": "ceda730715deb5f6", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Colomban", "p": [47.57316, -3.09584]}, {"id": "5231d74ef30a89f5", "place": "Carnac", "region": "Bretagne", "country": "Frankreich", "name": "Chapelle Saint-Colomban", "p": [47.57316, -3.09584]}]
   if(!album.open)return
   const country=$('euCountry'),region=$('euArea')
   for(const value of ['Bildband','Karte'])button(album.querySelector('.euTabs'),value,()=>{mode=value;render()})
   country.add(new Option('Alle Länder',''))
   for(const value of unique(rows.map(r=>r.country)))country.add(new Option(value,value))
   country.onchange=()=>{
    region.replaceChildren(new Option('Alle Regionen',''))
    for(const value of unique(rows.filter(r=>!country.value||r.country===country.value).map(r=>r.region)))region.add(new Option(value,value))
    render()
   }
   region.onchange=render;country.onchange()
  }catch(e){$('euTotal').textContent='Album konnte nicht geladen werden. Bitte erneut öffnen.'}
 }

 async function share(btn,r){
  const u=new URL('/',location.origin)
  u.searchParams.set('europa',r?.id||'bildband')
  if(!r&&mode==='Karte')u.searchParams.set('karte','1')
  const title=r?r.name+' · '+r.place:'Über den Tellerrand'
  try{
   if(navigator.share)await navigator.share({title,url:u.href})
   else{await navigator.clipboard.writeText(u.href);btn.textContent='Kopiert';setTimeout(()=>btn.textContent='Teilen',2000)}
  }catch(e){if(e.name!=='AbortError')window.prompt('Link kopieren',u.href)}
 }
 const params=new URLSearchParams(location.search)
 if(params.has('europa')){
  if(params.get('karte')==='1')mode='Karte'
  open()
  const item=rows.find(r=>r.id===params.get('europa'))
  if(item){
   const group=rows.filter(r=>r.p.join(',')===item.p.join(','))
   photo(group,group.indexOf(item))
  }
 }
 return {open}
})()
