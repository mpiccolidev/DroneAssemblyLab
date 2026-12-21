import {braid,evaluateJoint} from './solder20.js'
import {scorch} from './benchParts.js'
import {say} from './voices.js'
import {upgrade} from './upgrade.js'
import {batch} from './batch.js'
import * as T from 'three'
const $=q=>document.querySelector(q),V=T.Vector3
export function workshop({scene:s,camera:c,renderer:r,lab,game,notify,commit,mode,openPanel,render,cool,targets,invalidate}){
 const room=lab.scene;room.scale.setScalar(.01);s.add(room);room.updateMatrixWorld(true)
 const u=upgrade(room,s,cool,flag=>flag===false?invalidate():render(),notify)
 const kit=u.kit,driver=room.getObjectByName('Mango_universal')
 const offcuts=Array.from({length:8},(_,i)=>{
  const piece=new T.Mesh(new T.BoxGeometry(.8,.05,.21),new T.MeshStandardMaterial({color:0x262a32,roughness:.48}))
  piece.name='Sobrante_'+i;piece.position.y=-100
  piece.userData={interaction:'grab',tip:'Recorte · tocá para tirar o arrastrá a Descartes'}
  room.add(piece);return piece
 })
 const isScrap=o=>offcuts.includes(o)||kit.scraps.includes(o)
 function discard(o){
  const p=world(kit.trays[2])
  const count=[...placed].filter(a=>a!==o&&isScrap(a)&&world(a).distanceTo(p)<.052).length
  p.x+=(count%3-1)*.026;p.z+=count%6<3?-.01:.01
  place(o,p);o.position.y+=.002+Math.floor(count/6)*.003
  notify('Recorte descartado')
 }
 function cutTie(ray){
  const tie=game.trim(ray)
  if(!tie)return false
  const piece=offcuts[tie.offcut]
  const p=tie.tail.position.clone()
  p.z+=Math.sign(p.z)*.016
  place(piece,p);kit.snap();notify('Recorte en la mesa · tocá para tirar o arrastrá a Descartes')
  return true
 }
 const tools=[],drawers=[],home=new Map(),placed=new Set(),opened=new Set()
 let swivel,head,glass,active=false,mag=2,held=null,anchor,dirty=true
 const pos=new V(0,.116,.022),focus=new V(),floor=new T.Plane(new V(0,1,0),0)
 const world=o=>o.getWorldPosition(new V())
 room.traverse(o=>{
  const type=o.userData.interaction
  if(type==='slide'){drawers.push(o);o.userData.z=o.position.z}
  if(type==='grab'){
   tools.push(o);home.set(o,{parent:o.parent,p:o.position.clone(),q:o.quaternion.clone(),scale:o.scale.clone()})
  }
  if(o.name.startsWith('Lupa_giro')&&type==='rotate')swivel=o
  if(o.name.startsWith('Lente_y_LED')&&type==='rotate')head=o
  if(!o.isMesh)return
  o.castShadow=true;o.receiveShadow=true
  const m=o.material
  if(m.map)m.map.anisotropy=4
  if(m.name==='Vidrio óptico'||o.name.startsWith('Cristal001'))glass=o
  if(m.name==='Nogal'||m.name==='Alfombrilla')o.castShadow=false
 })
 glass=head.children.find(o=>o.isMesh&&o.material.name==='Vidrio óptico')||head.children.find(o=>o.name.startsWith('Cristal'))
 const parked=world(head)
 s.attach(head)
 const q0=head.quaternion.clone()
 glass.visible=false;const sync=batch(room,s,swivel)
 const rt=new T.WebGLRenderTarget(320,320,{depthBuffer:true})
 const eye=new T.OrthographicCamera(-1,1,1,-1,.002,2);eye.up.set(0,0,-1)
 const disk=new T.Mesh(new T.CircleGeometry(.0386,48),new T.MeshBasicMaterial({map:rt.texture,side:T.DoubleSide}))
 disk.rotation.x=-Math.PI/2;disk.visible=false;s.add(disk)
 const armMaterial=new T.MeshStandardMaterial({color:0x454b50,metalness:.65,roughness:.33})
 const bars=[0,1].map(()=>{const a=new T.Mesh(new T.CylinderGeometry(.003,.003,1,10),armMaterial);s.add(a);return a})
 const joint=new T.Mesh(new T.SphereGeometry(.009,14,10),armMaterial);s.add(joint)
 const lamp=new T.PointLight(0xe0f6ff,.002,.205);s.add(lamp)
 function arm(){
  const base=world(swivel)
  const knee=new V((base.x+pos.x)*.5,.21,Math.min(base.z,pos.z)-.068)
  const rim=pos.clone().add(new V(.045,0,0))
  joint.position.copy(knee);joint.visible=active
  bars.forEach((a,i)=>{
   const l=i?knee:base,h=i?rim:knee
   a.visible=active;a.position.lerpVectors(l,h,.5);a.scale.y=l.distanceTo(h)
   a.quaternion.setFromUnitVectors(new V(0,1,0),h.clone().sub(l).normalize())
  })
  head.position.copy(active?pos:parked);head.quaternion.copy(active?new T.Quaternion():q0)
  disk.position.copy(pos);disk.visible=active;lamp.visible=active;lamp.position.copy(pos);lamp.position.y-=.012;lamp.position.x+=.033
  swivel.visible=!active
  $('#lens').classList.toggle('active',active);$('#magnify').hidden=!active
  $('#factor').textContent=mag+'×'
  dirty=true;render()
 }
 arm()
 function setLens(on){active=on;arm();commit();if(on)notify('Arrastrá el aro para mover la lupa')}
 $('#lens').onclick=()=>{openPanel('');setLens(!active)}
 $('#factor').onclick=()=>{mag=mag===4?2:mag+1;arm();commit()}
 $('#park').onclick=()=>{mag=2;pos.set(0,.116,.022);setLens(false)}
 $('#relight').onclick=()=>{u.light(u.origin);u.rotate(-u.settings().angle);commit()}
 function place(o,target){
  if(!placed.has(o)){s.attach(o);placed.add(o)}
  if(o.name==='iron'){
   o.quaternion.setFromUnitVectors(new V(0,1,0),new V(target.x>0?-.82:.82,.1,-.56).normalize())
   o.position.copy(target).addScaledVector(new V(target.x>0?-.82:.82,.1,-.56),.01);o.position.y=.003
   o.updateMatrixWorld(true);dirty=true;render();return
  }
  const b=new T.Box3().setFromObject(o,true),mid=b.getCenter(new V())
  o.position.add(new V(target.x-mid.x,.002-b.min.y,target.z-mid.z))
  o.updateMatrixWorld(true);dirty=true;render()
 }
 function putBack(o){
  u.pose(o,null)
  const h=home.get(o);h.parent.add(o);o.position.copy(h.p);o.quaternion.copy(h.q);o.scale.copy(h.scale);placed.delete(o);o.updateMatrixWorld(true)
 }
 function refresh(){
  drawers.forEach(d=>{d.position.z=d.userData.z+(opened.has(d)?6.3:0)
   const btn=document.getElementById('toggle-'+d.id);if(btn)btn.classList.toggle('used',opened.has(d))
  })
  $('#storeTools').hidden=!placed.size
  dirty=true;render()
 }
 let slideId=0
 function withdraw(d){
  if(!opened.has(d)||!game.takeSupply(d.name.replace('drawer_','')))return false
  openPanel('');return true
 }
 function toggle(d){
  u.slide(opened.has(d));const old=d.position.z;cancelAnimationFrame(slideId)
  if(opened.has(d))opened.delete(d);else opened.add(d)
  refresh();drawerLabels();commit()
  const dest=d.position.z,started=performance.now()
  function slide(now){
   const f=Math.min(1,(now-started)/320)
   d.position.z=T.MathUtils.lerp(old,dest,1-(1-f)**3)
   dirty=true;render()
   if(f<1)slideId=requestAnimationFrame(slide)
  }
  slide(started)
 }
 for(const d of drawers){
  const btn=document.createElement('button');btn.textContent=d.name.replace('drawer_','');btn.id='toggle-'+d.id;btn.onclick=()=>withdraw(d)||toggle(d)
  $('#drawers').insertBefore(btn,$('#storeTools'))
 }
 $('#storeTools').onclick=()=>{clearTimeout(timeout);hint='';for(const o of placed)putBack(o);refresh();commit()}
 function drawerLabels(){
  for(const d of drawers){
   const name=d.name.replace('drawer_','')
   document.getElementById('toggle-'+d.id).textContent=(game.visible&&name===game.need()?(opened.has(d)?'Retirar · ':'Abrir · '):'')+name
  }
 }
 $('#tray').onclick=()=>{drawerLabels();openPanel(mode()==='drawers'?'':'drawers')}
 const iron=tools.find(o=>o.name==='iron'),tin=tools.find(o=>o.name==='Estaño'),flux=tools.find(o=>o.name==='Flux')
 const sponge=room.getObjectByName('Esponja'),socket=room.getObjectByName('iron_socket')
 let practice={points:100,dirt:0,burns:[],joints:[]},zone='',marks=[],hint='',timeout
 const hud=$('#practice')
 const roll=room.getObjectByName('Malla_desoldante'),ribbon=braid(s,roll),wick=$('#wick')
 const doseBtn=document.createElement('button')
 doseBtn.id='dose20';doseBtn.title='Cantidad de estaño · tocá para cambiar'
 wick.before(doseBtn)
 let absorbed=null,absorbTimer
 let dose=2,fluxLoads=0,heatStart=0,wickMode='',wickHit=null,wickEnd=null,wiggle=null
 const updateDose=()=>doseBtn.textContent='Estaño · '+['','Poco','Normal','Mucho'][dose]
 doseBtn.onclick=()=>{dose=dose%3+1;updateDose();commit()}
 updateDose()
 const viewESC=document.createElement('button')
 viewESC.id='viewESC';viewESC.textContent='Ver ESC';wick.before(viewESC)
 const cancel=document.createElement('button')
 cancel.textContent='Cancelar';wick.after(cancel)
 function wickUI(){
  const allowed=game.circuit.available()&&!game.auxiliary
  if(!allowed){wickMode='';wickHit=wickEnd=null}
  wick.hidden=!allowed;cancel.hidden=!wickMode
  doseBtn.hidden=!game.tinTarget||!!wickMode
  viewESC.hidden=!!game.auxiliary
  const text=wickMode==='aim'?'Elegí una gota':wickMode==='set'?(wickHit?.pair!==undefined?'Calentar puente':'Calentar gota'):wickMode==='heat'?'Tocá la malla':'Usar malla'
  if(wick.textContent!==text)wick.textContent=text
  ribbon(wickEnd||absorbed,!!absorbed&&!wickEnd)
 }
 function setWick(mode){
  armed=feedTarget=null;wickMode=mode
  if(!mode)wickHit=wickEnd=null
  wickUI();render()
 }
 cancel.onclick=()=>setWick('')
 wick.onclick=()=>{
  if(!wickMode){setWick('aim');notify('Tocá la gota o el puente para desplegar la malla');say('v20_wick')}
  else if(wickMode==='set')setWick('heat')
  else setWick('')
 }
 function aimWick(ray){
  wickHit=game.circuit.locate(ray)
  const plane=new T.Plane(new V(0,1,0),-.011)
  wickEnd=wickHit?.point||ray.ray.intersectPlane(plane,new V())
  ribbon(wickEnd||absorbed,!!absorbed&&!wickEnd);render()
 }
 function heatWick(){
  if(!u.settings().heat||u.level<1.85){hint='La malla necesita más calor';say('v20_coolwick');setWick('set');return}
  if(!wickHit||!game.circuit.remove(wickHit)){setWick('');hint='Volvé a apuntar';return}
  const bridge=wickHit.pair!==undefined
  u.plume(wickHit.point,'tin');u.sound(530,.06)
  practice.dirt=Math.min(1,practice.dirt+.12)
  absorbed=wickHit.point.clone()
  clearTimeout(absorbTimer);absorbTimer=setTimeout(()=>{absorbed=null;render()},440)
  selectedPin='';setWick('');game.show()
  hint=bridge?'Puente retirado · Volvé a medir':'Contacto libre · Volvé a soldarlo'
  say(bridge?'v20_clear':'v20_redo')
 }
 let lastTalk=0
 function react(id){
  const now=performance.now()
  if(lastTalk&&now-lastTalk<6500)return
  lastTalk=now;say('v20_'+id)
 }

 const charMap=scorch()
 function drawPractice(){
  for(const m of marks){s.remove(m);m.geometry.dispose();m.material.dispose()}
  marks=[]
  for(const [list,burn] of [[practice.burns,true],[practice.joints,false]]){
   for(const p of list){
    const geo=burn?new T.PlaneGeometry(.012,.008):new T.SphereGeometry(.0024,9,6)
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({...(burn?{map:charMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}: {color:0xcbd1d4}),metalness:burn?0:.68,roughness:burn?.94:.28}))
    if(!burn)m.userData.pin=p
    m.position.fromArray(p);m.rotation.x=-Math.PI/2
    if(burn)m.rotation.z=p[0]*147+p[2]*31
    marks.push(m);s.add(m)
   }
  }
  u.stain(practice.dirt);render()
 }
 function info(){
  const hot=u.settings().heat
  hud.hidden=!hot&&!placed.has(iron)&&!practice.burns.length&&!practice.joints.length
  const heating=held===iron&&heatStart&&contact?.operation?.pin
  const heatText=heating?'Contacto '+((performance.now()-heatStart)/1000).toFixed(1)+' s':game.circuit.cooling!==null?'Enfriando · no muevas el cable':hint==='Dejá enfriar la unión'?'Unión asentada':hint
  const tip=hot?'L'+u.level.toFixed(1)+' · Punta '+Math.round(practice.dirt*100)+' % sucia':'En reposo'
  hud.querySelector('span').textContent=practice.points+' pts · '+(heatText?heatText+' · ':'')+tip
  $('#dock').hidden=!placed.has(iron)
 }
 function dock(){
  clearTimeout(timeout);putBack(iron);hint='En soporte';refresh();info();commit()
 }
 $('#dock').onclick=dock
 function risk(){
  clearTimeout(timeout)
  if(!placed.has(iron)||held===iron||!u.settings().heat)return
  const p=iron.localToWorld(new V(0,-1,0))
  if(p.y>.005)return
  hint='¡Retirá el soldador de la mesa!';say('riesgo')
  timeout=setTimeout(()=>{
   if(held===iron||!placed.has(iron)||!u.settings().heat)return
   practice.burns.push([p.x,.0021,p.z]);practice.points=Math.max(0,practice.points-15)
   practice.dirt=Math.min(1,practice.dirt+.35)
   hint='Quemadura · −15';notify('Mesa dañada · −15 puntos');drawPractice();info();commit()
  },1700)
 }
 function releaseIron(){
  hint=''
  if(zone==='socket'){putBack(iron);hint='En soporte'}
  else if(zone==='flux'){if(!kit.state.coated&&contact)u.plume(contact.point,'flux');fluxLoads=Math.min(3,fluxLoads+1);kit.state.coated=true;hint=fluxLoads>1?'Doble carga de flux':'Flux en la punta'}
  else if(zone==='clean'){fluxLoads=0;kit.state.coated=false;practice.dirt=0;hint='Punta limpia';react('clean')}
  else if(contact){
   const p=contact.point,near=o=>placed.has(o)&&world(o).distanceTo(p)<.095
   if(contact.wicking)heatWick()
   else if(!u.settings().heat)hint='Soldador apagado'
   else if(u.level<.5)hint='Calentando…'
   else if(contact.operation?.pin&&selectedPin!==contact.operation.name&&(!kit.state.feed||!near(tin)))hint='Tomá estaño y tocá el aro verde'
   else if(!contact.operation&&!kit.state.feed)hint='Tocá el rollo para sacar estaño'
   else if(!contact.operation&&!near(tin))hint='Falta estaño cerca'
   else if(contact.operation){
    const flux=kit.state.coated?Math.max(1,fluxLoads):0
    const q=evaluateJoint({level:u.level,dirt:practice.dirt,dose,flux,ms:heatStart?performance.now()-heatStart:0,offset:contact.offset})
    const result=game.solder(contact,q)
    if(result){
     selectedPin='';u.plume(p,flux?'joint':'tin')
     if(q.residue)u.plume(p,'flux')
     kit.state.coated=false;fluxLoads=0;practice.dirt=Math.min(1,practice.dirt+.22)
     if(contact.operation.lead)setTimeout(render,1750)
     hint=result==='retry'?'XT60 · Repetí la unión':contact.operation.aux?'Unión realizada':'Dejá enfriar la unión'
     const line=contact.shorted?'bridge':q.residue?'flux':q.dirty?'dirt':q.kind==='cold'?'temp':q.kind
     react(line)
    }
   }
   else if(!['FC','ESC','VTX'].includes(contact.object?.parent?.userData.key))hint='Elegí una placa de práctica'
   else if(practice.dirt>=.95)hint='Limpiá la punta'
   else if(practice.joints.some(a=>a[3]===targets().indexOf(contact.object.parent)&&new V(...a.slice(0,3)).distanceTo(contact.object.parent.worldToLocal(p.clone()))<.005))hint='Punto ya marcado'
   else{
    const owner=contact.object.parent
    practice.joints.push([...owner.worldToLocal(p.clone()).toArray(),targets().indexOf(owner),owner.userData.key]);hint='Punto simulado'
    u.plume(p,kit.state.coated?'joint':'tin');kit.state.coated=false
    practice.dirt=Math.min(1,practice.dirt+.25)
   }
  }

  zone='';drawPractice();notify(hint||'Soldador en la mesa')
 }
 const tooltip=$('#toolHint')
 function hover(ray,e){
  tooltip.hidden=true
  if(e.buttons||held)return
  ray.layers.enable(2)
  const h=ray.intersectObjects([room,...placed],true).find(x=>!parent(x.object,o=>!o.visible))
  const text=h&&parent(h.object,o=>o.userData.tip)?.userData.tip
  if(!text)return
  tooltip.hidden=false;tooltip.textContent=text
  tooltip.style.left=Math.max(6,Math.min(innerWidth-tooltip.offsetWidth-10,e.clientX+14))+'px'
  tooltip.style.top=Math.max(5,e.clientY-44)+'px'
 }
 let lastRay
 function parent(o,f){while(o){if(f(o))return o;o=o.parent}}
 let armed,feedTarget=null,feeding=false,snapped=false,selectedPin=''
 const take=document.createElement('button')
 take.id='takeTin';take.hidden=true;take.textContent='Tomar estaño'
 $('#useTool').before(take)
 const wireEnd=new V(),wirePlane=new T.Plane(new V(0,1,0),0)
 const line=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0xe3e7ea,metalness:.6,roughness:.28}))
 const tipRing=new T.Mesh(new T.RingGeometry(.003,.0043,28),new T.MeshBasicMaterial({color:0xffbd56,side:T.DoubleSide,depthTest:false,transparent:true}))
 tipRing.rotation.x=-Math.PI/2;tipRing.renderOrder=15
 line.visible=tipRing.visible=false;s.add(line,tipRing)
 let lastPath=''
 function showTin(){
  wickUI()
  const op=game.tinTarget,pin=op?.pin?op:null,ready=!!pin&&selectedPin===pin.name
  if(feedTarget!==pin)feedTarget=null
  take.hidden=!pin
  const label=ready?'Estaño ✓':feedTarget?'Tocá el aro':'Tomar estaño'
  if(take.textContent!==label)take.textContent=label
  take.classList.toggle('active',!!feedTarget||ready)
  tin.userData.tip=pin?'Estaño · arrastrá desde el rollo al aro verde':'Estaño · tocá para desplegar o recoger'
  line.visible=!!pin&&(ready||feeding)
  kit.wire.visible=!line.visible
  tipRing.visible=!!pin&&!ready
  if(!pin)return
  const from=tin.localToWorld(new V(1.55,2.6,0))
  tipRing.position.copy(feeding?wireEnd:from)
  if(!line.visible)return
  const end=feeding?wireEnd:pin.mid
  const key=from.toArray().join()+':'+end.toArray().join()
  if(key===lastPath)return
  lastPath=key
  const mid=from.clone().lerp(end,.46);mid.y=Math.max(from.y,end.y)+.022
  const near=end.clone().lerp(from,.1);near.y=end.y+.008
  line.geometry.dispose()
  line.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([from,mid,near,end]),24,.00062,7)
 }
 function aimTin(ray){
  const op=game.tinTarget
  if(!op?.pin)return
  wirePlane.constant=-op.mid.y
  ray.ray.intersectPlane(wirePlane,wireEnd)
  snapped=ray.ray.distanceToPoint(op.mid)<(snapped?.008:.005)
  if(snapped)wireEnd.copy(op.mid)
  tipRing.material.color.setHex(snapped?0xbaff58:0xffbd56)
  render()
 }
 take.onclick=()=>{
  const op=game.tinTarget
  if(!op?.pin)return
  armed=null;$('#useTool').classList.remove('active')
  if(selectedPin===op.name){selectedPin='';commit();render();return}
  feedTarget=feedTarget?null:op
  if(feedTarget)notify('Tocá el aro verde o arrastrá el hilo hasta el pin')
  render()
 }

 $('#useTool').onclick=()=>{
  feedTarget=null;render()
  if(wickMode==='set'){setWick('heat');notify('Tocá la malla con el soldador');return}
  const op=game.operation
  if(!op)return
  armed=armed===op?null:op
  $('#useTool').classList.toggle('active',!!armed)
  notify(armed?(op.pin&&!kit.state.coated?'Tocá el flux abierto con el soldador':'Tocá el centro del aro verde'):'Herramienta cancelada')
 }
 function begin(ray,e,other){
  heatStart=0
  if(wickMode==='aim'){held=roll;aimWick(ray);return true}
  if(wickMode==='set'&&ray.ray.distanceToPoint(wickHit.point)<.004){held=roll;setWick('aim');aimWick(ray);return true}
  if(wickMode==='heat'){
   if(!wickHit||ray.ray.distanceToPoint(wickHit.point)>.004){notify('Apuntá al extremo de la malla');return true}
   held=iron;zone='';moved=true;contact={point:wickHit.point.clone(),wicking:true}
   start.set(e.clientX,e.clientY);lastRay=ray
   if(!placed.has(iron)){s.attach(iron);placed.add(iron)}
   clearTimeout(timeout);u.pose(iron,contact);u.effects();render();return true
  }
  $('#useTool').classList.remove('active')
  if(game.tinTarget&&(feedTarget===game.tinTarget||(!armed&&ray.ray.distanceToPoint(tin.localToWorld(new V(1.55,2.6,0)))<.008))){
   tooltip.hidden=true;feedTarget=null;held=tin;feeding=true;snapped=false;aimTin(ray);return true
  }
  if(armed&&armed===game.operation){
   if(armed.pin&&kit.state.open&&ray.ray.distanceToPoint(world(kit.flux))<.025){
    armed=null;held=iron;zone='flux';moved=true;contact={point:world(kit.flux).add(new V(0,.024,0))}
    start.set(e.clientX,e.clientY);lastRay=ray
    if(!placed.has(iron)){s.attach(iron);placed.add(iron)}
    clearTimeout(timeout);u.pose(iron,contact);u.effects();render();return true
   }
   const dest=game.toolHit(ray,armed.pin)
   armed=null
   if(!dest){notify('Fuera del objetivo · Volvé a tomar la herramienta');return true}
   held=dest.operation.pin?iron:driver
   if(!placed.has(held)){s.attach(held);placed.add(held)}
   heatStart=performance.now();contact=dest;zone='';moved=true;lastRay=ray;start.set(e.clientX,e.clientY)
   clearTimeout(timeout);u.pose(held,contact);if(held===iron)u.effects();render()
   return true
  }
  armed=null
  const hot=game.circuit.hot(ray)
  if(hot&&!wickMode){wiggle=hot;held=hot;start.set(e.clientX,e.clientY);return true}
  ray.layers.enable(2);const hits=ray.intersectObjects([room,head,disk,...placed],true)
  const hit=hits.find(h=>!parent(h.object,o=>!o.visible))
  if(!hit)return false
  if(other&&hit.distance>ray.intersectObject(other,false)[0]?.distance)return false
  tooltip.hidden=true
  let o=hit.object
  const bit=parent(o,x=>x.userData.bit!==undefined)
  if(bit&&bit.parent.name!=='Mango_universal'){
   kit.select(bit.userData.bit);u.sound(1020,.055);notify(bit.userData.tip+' · montada');render();commit();return true
  }
  if(parent(o,x=>x===kit.rocker)){
   kit.state.lamp=!kit.state.lamp;u.rotate(0);u.sound(210,.049);commit();return true
  }
  if(u.turn(o)){game.circuit.reset();hint='';risk();info();commit();return true}
  if(parent(o,x=>x===u.fan)){u.toggle();return true}
  if(parent(o,x=>x===kit.tilt)){held=kit.tilt;anchor=u.settings().pitch}
  else if(parent(o,x=>x===kit.lever)){held=kit.lever;anchor=u.settings().angle}
  else if(parent(o,x=>x===u.head)){held=u.head;anchor=world(held).sub(hit.point)}
  else if(parent(o,x=>x===head||x===disk)){
   if(!active){setLens(true);return true}
   held=head;anchor=pos.clone().sub(hit.point)
  }else{
   const tool=parent(o,x=>home.has(x)),drawer=parent(o,x=>drawers.includes(x))
   if(drawer&&withdraw(drawer))return true
   if(drawer&&(!tool||!opened.has(drawer))){toggle(drawer);return true}
   if(!tool)return false
   if(tool===roll&&game.circuit.available()&&!game.auxiliary){held=roll;setWick('aim');return true}
   if(tool===tin&&game.tinTarget){held=tin;feeding=true;snapped=false;aimTin(ray);return true}
   u.sound(620);held=tool
   if(tool===iron){clearTimeout(timeout);hint='Esponja · soporte · pieza';info()}
   const b=new T.Box3().setFromObject(tool,true)
   anchor=held===iron?new V():b.getCenter(new V()).sub(hit.point)
  }
  start.set(e.clientX,e.clientY);moved=false;return true
 }
 const start=new T.Vector2();let moved=false,contact
 function move(ray,e){
  if(wiggle){
   if(start.distanceTo(new T.Vector2(e.clientX,e.clientY))>6){
    game.circuit.disturb(wiggle);game.show();commit()
   }
   return true
  }
  if(held===roll&&wickMode==='aim'){aimWick(ray);return true}
  if(feeding){aimTin(ray);return true}
  if(!held)return false
  if(!moved&&start.distanceTo(new T.Vector2(e.clientX,e.clientY))<4)return true
  moved=true;lastRay=ray
  if(held===kit.tilt){u.tilt(anchor+(e.clientY-start.y)*.014);return true}
  if(held===kit.lever){u.rotate(anchor+(e.clientX-start.x)*.018+(e.clientY-start.y)*.01-u.settings().angle);return true}
  floor.constant=held===head?-pos.y:held===u.head?-.16:0
  if(!ray.ray.intersectPlane(floor,focus))return true
  if(held===u.head){
   const base=new V(-.477,.16,-.14)
   focus.add(anchor).sub(base).clampLength(.10,.59).add(base)
   u.light(focus.multiplyScalar(100));return true
  }
  focus.add(anchor);focus.x=T.MathUtils.clamp(focus.x,-.28,.28);focus.z=T.MathUtils.clamp(focus.z,-.235,.158)
  if(held===head){pos.x=focus.x;pos.z=focus.z;arm()}
  
  else {
   const precise=kit.probes.includes(held)?game.circuit.hit(ray):held===iron||held===driver?game.toolHit(ray,held===iron):null
   let hit=precise||ray.intersectObjects(targets(),true)[0]
   if(held===iron){
    zone=kit.state.open&&ray.ray.distanceToPoint(world(kit.flux))<.022?'flux':ray.ray.distanceToPoint(world(sponge))<.026?'clean':ray.ray.distanceToPoint(world(socket))<.04?'socket':''
    if(zone){
     const center=world(zone==='flux'?kit.flux:zone==='clean'?sponge:socket)
     center.y+=zone==='flux'?.024:zone==='clean'?.002:0
     hit={point:center};contact=null
    }
    hint=zone==='flux'?'Soltá para tomar flux':zone==='clean'?'Soltá para limpiar':zone==='socket'?'Soltá para guardar':hit?'Contacto':'Esponja · soporte · pieza'
    info()
   }
   if(!precise&&!kit.probes.includes(held)&&contact&&!contact.operation&&ray.ray.distanceToPoint(contact.point)<.012&&(!hit||hit.point.distanceTo(contact.point)>.009))hit=contact
   if(held===iron){
    if(wickMode==='set'&&wickHit&&ray.ray.distanceToPoint(wickHit.point)<.0035){hit={point:wickHit.point.clone(),wicking:true};zone=''}
    if(!hit?.operation)heatStart=0
    else if(!heatStart||hit.operation!==contact?.operation)heatStart=performance.now()
   }
   contact=hit
   if(!placed.has(held)){s.attach(held);placed.add(held);if(held===iron)u.effects()}
   if(held===kit.cutter){held.quaternion.identity();held.position.set(focus.x-anchor.x,.007,focus.z-anchor.z+.055);render()}
   else if(!u.pose(held,hit)){held.quaternion.copy(home.get(held).parent.getWorldQuaternion(new T.Quaternion())).multiply(home.get(held).q);place(held,focus)}
   else render()
  }
  return true
 }
 function end(){
  if(!held)return
  if(wiggle){held=wiggle=null;return}
  if(held===roll&&wickMode==='aim'){
   held=null
   if(wickHit){setWick('set');notify(wickHit.pair!==undefined?'Malla sobre el puente · Aplicá el soldador':'Malla sobre la gota · Aplicá el soldador');say('v20_apply')}
   else{wickEnd=null;render();notify('Apuntá a una soldadura o al centro del puente')}
   return
  }
  if(feeding){
   feeding=false;held=null
   const op=game.tinTarget
   if(snapped&&op?.pin){selectedPin=op.name;u.sound(740,.06);commit();notify(game.operation===op?'Estaño en el pin · Prepará el soldador':'Estaño listo · Arrastrá la punta del cable al aro verde')}
   else{feedTarget=op?.pin?op:null;notify('Tocá el aro verde para colocar el estaño')}
   tipRing.material.color.setHex(0xffbd56);render();return
  }
  const wasIron=held===iron
  if(wasIron&&moved)releaseIron()
  if(held===driver&&moved&&contact?.operation){
   if(game.fasten(contact,kit.state.bit)){
    const turning=new T.Group()
    turning.position.copy(driver.position);turning.scale.copy(driver.scale);turning.quaternion.copy(driver.quaternion)
    for(const child of driver.children){
     const copy=child.clone()
     copy.traverse(o=>o.layers.set(0))
     turning.add(copy)
    }
    s.add(turning)
    const begin=performance.now(),rest=driver.quaternion.clone()
    function spin(now){
     const f=T.MathUtils.clamp((now-begin)/420,0,1)
     turning.quaternion.copy(rest);turning.rotateY(-4*Math.PI*f)
     if(f<1)requestAnimationFrame(spin);else turning.removeFromParent()
     render()
    }
    requestAnimationFrame(spin)
    u.sound(490,.08);putBack(driver)
   }
  }
  if(kit.probes.includes(held))game.circuit.probe(kit.probes.indexOf(held),moved?contact?.terminal:null)
  contact=null
  if(held===kit.tilt&&!moved)u.tilt(anchor>.5?-.5:anchor+.25)
  if(held===kit.lever&&!moved)u.rotate(Math.PI/6)
  if(moved&&held===kit.cutter&&(cutTie(lastRay)||kit.cut(lastRay,placed))){held.position.x+=.044;held.position.y=.0065}
  else if(moved&&!wasIron&&placed.has(held)&&held!==u.head&&held!==head&&held!==kit.tilt&&held!==kit.lever){
   const index=kit.trays.findIndex(t=>{
    const p=world(t),point=new V()
    return lastRay.ray.intersectPlane(new T.Plane(new V(0,1,0),-p.y-.009),point)&&Math.abs(point.x-p.x)<.048&&Math.abs(point.z-p.z)<.029
   })
   if(index===2&&isScrap(held))discard(held)
   else if(index>=0&&index!==2){
    const tray=kit.trays[index],p=world(tray)
    const count=[...placed].filter(o=>o!==held&&world(o).distanceTo(p)<.05).length
    const size=new T.Box3().setFromObject(held).getSize(new V())
    if(size.x<.092&&size.z<.052){
     p.x+=((count%3)-1)*.026;p.z+=count%6<3?-.01:.01
     place(held,p);held.position.y+=.002+Math.floor(count/6)*.004

    }
   }
  }
  if(held!==u.head&&held!==kit.tilt&&held!==kit.lever&&held!==head&&!moved&&!kit.tap(held)){
   u.sound(325);
   if(isScrap(held))discard(held)
   else if(placed.has(held)&&held===iron){hint='Usá Al soporte para devolverlo'}
   else if(placed.has(held))putBack(held)
   else{place(held,new V(-.15+(placed.size%5)*.07,0,.092));notify('Arrastrá para mover · Tocá para devolver')}
  }
  held=null;if(wasIron){if(!moved)hint='';risk();info();u.effects()}refresh();commit()
 }
 function capture(){
  sync();kit.update();showTin();info()
  for(const m of marks){
   const pin=m.userData.pin;if(!pin)continue
   const owner=targets()[pin[3]]
   m.visible=!!owner&&owner.userData.key===pin[4]
   if(m.visible)owner.localToWorld(m.position.fromArray(pin))
  }
  if(!active||!dirty)return
  dirty=false
  const half=.0386/mag
  eye.left=-half;eye.right=half;eye.top=half;eye.bottom=-half;eye.position.copy(pos);eye.position.y=.116;eye.lookAt(pos.x,0,pos.z);eye.updateProjectionMatrix()
  const hidden=[disk,head,joint,...bars];hidden.forEach(o=>o.visible=false)
  r.setRenderTarget(rt);r.render(s,eye);r.setRenderTarget(null)
  hidden.forEach(o=>o.visible=true)

 }
 function data(){return {dose,fluxLoads,selectedPin,practice,precision:kit.data(),controls:u.settings(),light:u.head.position.toArray(),open:[...opened].map(o=>o.name),taken:[...placed].map(o=>[o.name,o.position.toArray(),o.quaternion.toArray()]),lens:[active,mag,...pos.toArray()]}}
 function restore(state={}){
  dose=state.dose||2;fluxLoads=state.fluxLoads||0;updateDose()
  heatStart=0;absorbed=wiggle=wickHit=wickEnd=null;wickMode='';ribbon(null)
  selectedPin=state.selectedPin||'';feedTarget=null;feeding=false;armed=null
  armed=null
  cancelAnimationFrame(slideId);held=null;for(const o of placed)putBack(o);opened.clear()
  for(const d of drawers)if(state.open?.includes(d.name))opened.add(d)
  refresh();room.updateMatrixWorld(true)
  clearTimeout(timeout);hint="";practice=state.practice||{points:100,dirt:0,burns:[],joints:[]};drawPractice();contact=null;kit.restore(state.precision);u.apply(state.controls);u.light(state.light?new V(...state.light):u.origin)
  for(const [name,p,q] of state.taken||[]){const o=tools.find(a=>a.name===name);if(o){s.attach(o);o.position.fromArray(p);if(q)o.quaternion.fromArray(q);placed.add(o)}}
  const [on,z,...v]=state.lens||[false,2,0,.116,.022];active=on;mag=z;pos.fromArray(v);arm();refresh();info()
  if(placed.has(iron))u.effects()
  if(placed.has(iron)&&!practice.burns.some(a=>new V(...a).distanceTo(iron.localToWorld(new V(0,-1,0)))<.006))risk()
 }
 refresh()
 function lensHit(ray){return active&&ray.intersectObjects([head,disk],true).length>0}
 game.circuit.connect({
  mode:()=>u.settings().mode,
  enable:()=>u.apply({...u.settings(),mode:2}),
  place(i,point){
   const o=kit.probes[i]
   if(!placed.has(o)){s.attach(o);placed.add(o)}
   kit.probe(o,{point:point.clone()});refresh()
  },
  read(text,beep){u.read(text);if(beep)u.sound(1540,.12);refresh()},
  release(){for(const o of kit.probes)if(placed.has(o))putBack(o)}
 })
 return {get pickingWick(){return !!wickMode},hover,tidy(){
  game.circuit.reset()
  const state=data()
  armed=null;state.selectedPin='';state.open=[];state.taken=[];delete state.precision;state.controls.heat=0;state.controls.angle=0;state.controls.pitch=0
  state.practice.burns=[];delete state.light;delete state.lens
  restore(state)
 },clearJoints(){practice.joints=[];drawPractice()},begin,move,end,capture,lensHit,data,restore,dirty:()=>dirty=true,get busy(){return !!held},get active(){return active},tools,drawers,head}
}
