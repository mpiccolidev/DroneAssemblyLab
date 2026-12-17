import {upgrade} from './upgrade.js'
import {batch} from './batch.js'
import * as T from 'three'
const $=q=>document.querySelector(q),V=T.Vector3
export function workshop({scene:s,camera:c,renderer:r,lab,notify,commit,mode,openPanel,render,cool,targets,invalidate}){
 const room=lab.scene;room.scale.setScalar(.01);s.add(room);room.updateMatrixWorld(true)
 const u=upgrade(room,s,cool,flag=>flag===false?invalidate():render(),notify)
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
  const b=new T.Box3().setFromObject(o),mid=b.getCenter(new V())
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
 function toggle(d){
  u.slide(opened.has(d));const old=d.position.z;cancelAnimationFrame(slideId)
  if(opened.has(d))opened.delete(d);else opened.add(d)
  refresh();commit()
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
  const btn=document.createElement('button');btn.textContent=d.name.replace('drawer_','');btn.id='toggle-'+d.id;btn.onclick=()=>toggle(d)
  $('#drawers').insertBefore(btn,$('#storeTools'))
 }
 $('#storeTools').onclick=()=>{clearTimeout(timeout);hint='';for(const o of placed)putBack(o);refresh();commit()}
 $('#tray').onclick=()=>openPanel(mode()==='drawers'?'':'drawers')
 const iron=tools.find(o=>o.name==='iron'),tin=tools.find(o=>o.name==='Estaño'),flux=tools.find(o=>o.name==='Flux')
 const sponge=room.getObjectByName('Esponja'),socket=room.getObjectByName('iron_socket')
 let practice={points:100,dirt:0,burns:[],joints:[]},zone='',marks=[],hint='',timeout
 const hud=$('#practice')
 function drawPractice(){
  for(const m of marks){s.remove(m);m.geometry.dispose();m.material.dispose()}
  marks=[]
  for(const [list,burn] of [[practice.burns,true],[practice.joints,false]]){
   for(const p of list){
    const geo=burn?new T.CircleGeometry(.012,18):new T.SphereGeometry(.0024,9,6)
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:burn?0x291407:0xcbd1d4,metalness:burn?0:.68,roughness:burn?.94:.28}))
    if(!burn)m.userData.pin=p
    m.position.fromArray(p);m.rotation.x=-Math.PI/2
    if(burn)m.scale.x=1.62
    marks.push(m);s.add(m)
   }
  }
  u.stain(practice.dirt);render()
 }
 function info(){
  const hot=u.settings().heat
  hud.hidden=!hot&&!placed.has(iron)&&!practice.burns.length&&!practice.joints.length
  hud.querySelector('span').textContent=practice.points+' pts · '+(hint||(hot?'Punta '+Math.round(practice.dirt*100)+' % sucia':'En reposo'))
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
  if(p.y>.04)return
  hint='¡Retirá el soldador de la mesa!'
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
  else if(zone==='clean'){practice.dirt=0;hint='Punta limpia';putBack(iron)}
  else if(contact){
   const p=contact.point,near=o=>placed.has(o)&&world(o).distanceTo(p)<.095
   if(!u.settings().heat)hint='Soldador apagado'
   else if(!near(tin))hint='Falta estaño cerca'
   else if(!['FC','ESC','VTX'].includes(contact.object?.parent?.userData.key))hint='Elegí una placa de práctica'
   else if(practice.dirt>=.95)hint='Limpiá la punta'
   else if(practice.joints.some(a=>a[3]===targets().indexOf(contact.object.parent)&&new V(...a.slice(0,3)).distanceTo(contact.object.parent.worldToLocal(p.clone()))<.005))hint='Punto ya marcado'
   else{
    const owner=contact.object.parent
    practice.joints.push([...owner.worldToLocal(p.clone()).toArray(),targets().indexOf(owner),owner.userData.key]);hint='Punto simulado'
    if(near(flux))u.plume(p)
    practice.dirt=Math.min(1,practice.dirt+.25)
   }
   putBack(iron)
  }
  zone='';drawPractice();notify(hint||'Soldador en la mesa')
 }
 for(const [id,sign] of [['leftLamp',-1],['rightLamp',1]])$('#'+id).onclick=()=>{u.rotate(sign*Math.PI/8);commit()}
 function arrows(){
  const p=world(u.head).project(c),el=$('#lampArrows')
  el.hidden=p.z>1||Math.abs(p.x)>.94||Math.abs(p.y)>.95
  el.style.left=(1+p.x)*50+'%';el.style.top='calc('+((1-p.y)*50)+'% - 32px)'
 }
 function parent(o,f){while(o){if(f(o))return o;o=o.parent}}
 function begin(ray,e,other){
  ray.layers.enable(2);const hits=ray.intersectObjects([room,head,disk,...placed],true)
  const hit=hits.find(h=>!parent(h.object,o=>!o.visible))
  if(!hit)return false
  if(other&&hit.distance>ray.intersectObject(other,false)[0]?.distance)return false
  let o=hit.object
  if(u.turn(o)){hint='';risk();info();commit();return true}
  if(parent(o,x=>x===u.fan)){u.toggle();return true}
  if(parent(o,x=>x===u.head)){held=u.head;anchor=world(held).sub(hit.point)}
  else if(parent(o,x=>x===head||x===disk)){
   if(!active){setLens(true);return true}
   held=head;anchor=pos.clone().sub(hit.point)
  }else{
   const tool=parent(o,x=>home.has(x)),drawer=parent(o,x=>drawers.includes(x))
   if(drawer&&(!tool||!opened.has(drawer))){toggle(drawer);return true}
   if(!tool)return false
   u.sound(620);held=tool
   if(tool===iron){clearTimeout(timeout);hint='Esponja · soporte · pieza';info()}
   const b=new T.Box3().setFromObject(tool)
   anchor=held===iron?new V():b.getCenter(new V()).sub(hit.point)
  }
  start.set(e.clientX,e.clientY);moved=false;return true
 }
 const start=new T.Vector2();let moved=false,contact
 function move(ray,e){
  if(!held)return false
  if(!moved&&start.distanceTo(new T.Vector2(e.clientX,e.clientY))<4)return true
  moved=true
  floor.constant=held===head?-pos.y:held===u.head?-.16:0
  if(!ray.ray.intersectPlane(floor,focus))return true
  focus.add(anchor);focus.x=T.MathUtils.clamp(focus.x,-.28,.28);focus.z=T.MathUtils.clamp(focus.z,-.235,.158)
  if(held===head){pos.x=focus.x;pos.z=focus.z;arm()}
  else if(held===u.head)u.light(new V(focus.x*100,16,focus.z*100))
  else {
   let hit=ray.intersectObjects(targets(),true)[0]
   if(held===iron){
    zone=ray.ray.distanceToPoint(world(sponge))<.026?'clean':ray.ray.distanceToPoint(world(socket))<.04?'socket':''
    if(zone){hit={point:world(zone==='clean'?sponge:socket)};contact=null}
    hint=zone==='clean'?'Soltá para limpiar':zone==='socket'?'Soltá para guardar':hit?'Contacto':'Esponja · soporte · pieza'
    info()
   }
   if(contact&&ray.ray.distanceToPoint(contact.point)<.012&&(!hit||hit.point.distanceTo(contact.point)>.009))hit=contact
   contact=hit
   if(!placed.has(held)){s.attach(held);placed.add(held)}
   if(!u.pose(held,hit)){held.quaternion.copy(home.get(held).parent.getWorldQuaternion(new T.Quaternion())).multiply(home.get(held).q);place(held,focus)}
   else render()
  }
  return true
 }
 function end(){
  if(!held)return
  const wasIron=held===iron
  if(wasIron&&moved)releaseIron()
  contact=null;if(held===u.head&&!moved)u.rotate(Math.PI/6);u.sound(325);if(held!==u.head&&held!==head&&!moved){
   if(placed.has(held))putBack(held)
   else{place(held,new V(-.15+(placed.size%5)*.07,0,.092));notify('Arrastrá para mover · Tocá para devolver')}
  }
  held=null;if(wasIron){if(!moved)hint='';risk();info()}refresh();commit()
 }
 function capture(){
  sync();arrows();info()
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
 function data(){return {practice,controls:u.settings(),light:u.head.position.toArray(),open:[...opened].map(o=>o.name),taken:[...placed].map(o=>[o.name,o.position.toArray(),o.quaternion.toArray()]),lens:[active,mag,...pos.toArray()]}}
 function restore(state={}){
  cancelAnimationFrame(slideId);held=null;for(const o of placed)putBack(o);opened.clear()
  for(const d of drawers)if(state.open?.includes(d.name))opened.add(d)
  refresh();room.updateMatrixWorld(true)
  clearTimeout(timeout);hint="";practice=state.practice||{points:100,dirt:0,burns:[],joints:[]};drawPractice();contact=null;u.apply(state.controls);u.light(state.light?new V(...state.light):u.origin)
  for(const [name,p,q] of state.taken||[]){const o=tools.find(a=>a.name===name);if(o){s.attach(o);o.position.fromArray(p);if(q)o.quaternion.fromArray(q);placed.add(o)}}
  const [on,z,...v]=state.lens||[false,2,0,.116,.022];active=on;mag=z;pos.fromArray(v);arm();refresh();info()
  if(placed.has(iron)&&!practice.burns.some(a=>new V(...a).distanceTo(iron.localToWorld(new V(0,-1,0)))<.006))risk()
 }
 refresh()
 function lensHit(ray){return active&&ray.intersectObjects([head,disk],true).length>0}
 return {tidy(){
  const state=data()
  state.open=[];state.taken=[];state.controls.heat=0;state.controls.angle=0
  state.practice.burns=[];delete state.light;delete state.lens
  restore(state)
 },clearJoints(){practice.joints=[];drawPractice()},begin,move,end,capture,lensHit,data,restore,dirty:()=>dirty=true,get busy(){return !!held},get active(){return active},tools,drawers,head}
}

