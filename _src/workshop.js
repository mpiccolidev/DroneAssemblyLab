import {batch} from './batch.js'
import * as T from 'three'
const $=q=>document.querySelector(q),V=T.Vector3
export function workshop({scene:s,camera:c,renderer:r,lab,notify,commit,mode,openPanel,render}){
 const room=lab.scene;room.scale.setScalar(.01);s.add(room);room.updateMatrixWorld(true)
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
 $('#park').onclick=()=>setLens(false)
 function place(o,target){
  if(!placed.has(o)){s.attach(o);placed.add(o)}
  const b=new T.Box3().setFromObject(o),mid=b.getCenter(new V())
  o.position.add(new V(target.x-mid.x,.002-b.min.y,target.z-mid.z))
  o.updateMatrixWorld(true);dirty=true;render()
 }
 function putBack(o){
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
  const old=d.position.z;cancelAnimationFrame(slideId)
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
 $('#storeTools').onclick=()=>{for(const o of placed)putBack(o);refresh();commit()}
 $('#tray').onclick=()=>openPanel(mode()==='drawers'?'':'drawers')
 function parent(o,f){while(o){if(f(o))return o;o=o.parent}}
 function begin(ray,e,other){
  ray.layers.enable(2);const hits=ray.intersectObjects([room,head,disk,...placed],true)
  const hit=hits.find(h=>!parent(h.object,o=>!o.visible))
  if(!hit)return false
  if(other&&hit.distance>ray.intersectObject(other,false)[0]?.distance)return false
  let o=hit.object
  if(parent(o,x=>x===head||x===disk)){
   if(!active){setLens(true);return true}
   held=head;anchor=pos.clone().sub(hit.point)
  }else{
   const tool=parent(o,x=>home.has(x)),drawer=parent(o,x=>drawers.includes(x))
   if(drawer&&(!tool||!opened.has(drawer))){toggle(drawer);return true}
   if(!tool)return false
   held=tool
   const b=new T.Box3().setFromObject(tool)
   anchor=b.getCenter(new V()).sub(hit.point)
  }
  start.set(e.clientX,e.clientY);moved=false;return true
 }
 const start=new T.Vector2();let moved=false
 function move(ray,e){
  if(!held)return false
  if(!moved&&start.distanceTo(new T.Vector2(e.clientX,e.clientY))<4)return true
  moved=true
  floor.constant=held===head?-pos.y:0
  if(!ray.ray.intersectPlane(floor,focus))return true
  focus.add(anchor);focus.x=T.MathUtils.clamp(focus.x,-.19,.19);focus.z=T.MathUtils.clamp(focus.z,-.131,.131)
  if(held===head){pos.x=focus.x;pos.z=focus.z;arm()}
  else place(held,focus)
  return true
 }
 function end(){
  if(!held)return
  if(held!==head&&!moved){
   if(placed.has(held))putBack(held)
   else{place(held,new V(-.15+(placed.size%5)*.07,0,.092));notify('Arrastrá para mover · Tocá para devolver')}
  }
  held=null;refresh();commit()
 }
 function capture(){
  sync();if(!active||!dirty)return
  dirty=false
  const half=.0386/mag
  eye.left=-half;eye.right=half;eye.top=half;eye.bottom=-half;eye.position.copy(pos);eye.position.y=.116;eye.lookAt(pos.x,0,pos.z);eye.updateProjectionMatrix()
  const hidden=[disk,head,joint,...bars];hidden.forEach(o=>o.visible=false)
  r.setRenderTarget(rt);r.render(s,eye);r.setRenderTarget(null)
  hidden.forEach(o=>o.visible=true)

 }
 function data(){return {open:[...opened].map(o=>o.name),taken:[...placed].map(o=>[o.name,o.position.toArray()]),lens:[active,mag,...pos.toArray()]}}
 function restore(state={}){
  cancelAnimationFrame(slideId);held=null;for(const o of placed)putBack(o);opened.clear()
  for(const d of drawers)if(state.open?.includes(d.name))opened.add(d)
  refresh();room.updateMatrixWorld(true)
  for(const [name,p] of state.taken||[]){const o=tools.find(a=>a.name===name);if(o){s.attach(o);o.position.fromArray(p);placed.add(o)}}
  const [on,z,...v]=state.lens||[false,2,0,.116,.022];active=on;mag=z;pos.fromArray(v);arm();refresh()
 }
 refresh()
 function lensHit(ray){return active&&ray.intersectObjects([head,disk],true).length>0}
 return {begin,move,end,capture,lensHit,data,restore,dirty:()=>dirty=true,get busy(){return !!held},get active(){return active},tools,drawers,head}
}

