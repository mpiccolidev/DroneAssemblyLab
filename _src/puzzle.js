import * as T from 'three'
const $=q=>document.querySelector(q)
export function puzzle({meshes,scene,commit,render,notify}){
 const group=new T.Group(),bins=new Map(),plane=new T.Plane(new T.Vector3(0,1,0),0)
 group.visible=false;scene.add(group)
 const offset=new T.Vector3(),cursor=new T.Vector3(),size=.51
 const translucent=new T.MeshBasicMaterial({color:0xc5ff78,transparent:true,opacity:.28,depthWrite:false})
 for(const original of meshes){
  const m=new T.Mesh(original.geometry,original.material)
  original.matrixWorld.decompose(m.position,m.quaternion,m.scale)
  m.position.multiplyScalar(size);m.scale.multiplyScalar(size)
  const center=new T.Box3().setFromObject(m).getCenter(new T.Vector3())
  const key=Math.abs(center.x)>.037?(center.x<0?'Izquierda':'Derecha')+(center.z<0?' · fondo':' · frente'):(center.y>.04?'Centro alto':center.z<-.014?'Centro · fondo':center.z>.014?'Centro · frente':'Centro')
  if(!bins.has(key))bins.set(key,{name:key,part:new T.Group(),ghost:new T.Group()})
  const b=bins.get(key);b.part.add(m);m.castShadow=true;m.userData.source=original
  const shadow=new T.Mesh(m.geometry,translucent);shadow.position.copy(m.position);shadow.quaternion.copy(m.quaternion);shadow.scale.copy(m.scale);b.ghost.add(shadow)
 }
 const all=[...bins.values()].sort((a,b)=>a.name.localeCompare(b.name,'es'))
 for(const b of all){
  group.add(b.part,b.ghost);b.mid=new T.Box3().setFromObject(b.part).getCenter(new T.Vector3())
  b.start=new T.Vector3(b.mid.x>0?-.116:.116,0,.073).sub(b.mid);b.start.y=.015
 }
 let index=0,drag=false
 const current=()=>all[index]
 function show(){
  for(const [i,b] of all.entries()){
   b.part.visible=i<=index;b.ghost.visible=i===index
   b.part.position.copy(i===index?b.start:new T.Vector3())
   for(const o of b.part.children)o.material=o.userData.source.material
  }
  $('#step').textContent=current()?.name||'Modelo completo'
  $('#fit').hidden=!current()
  $('#replay').hidden=!index
  $('#buildInfo').hidden=!group.visible
  if(group.visible){$('#counter').textContent=index+' / '+all.length;$('#bar').max=all.length;$('#bar').value=index}
  render()
 }
 function fit(){
  if(!current())return
  index++;drag=false;show();commit()
  if(!current())notify('¡Modelo completo!')
 }
 $('#fit').onclick=fit
 $('#replay').onclick=()=>{if(confirm('¿Reiniciar el rompecabezas? Podés deshacerlo.')){index=0;show();commit()}}
 function begin(ray){
  const b=current()
  if(!group.visible||!b)return false
  if(ray.intersectObject(b.ghost,true).length){fit();return true}
  if(!ray.intersectObject(b.part,true).length)return false
  plane.constant=-b.mid.y
  if(!ray.ray.intersectPlane(plane,cursor))return false
  offset.copy(b.part.position).sub(cursor);drag=true;return true
 }
 function move(ray){
  if(!drag||!current())return false
  if(ray.ray.intersectPlane(plane,cursor)){
   current().part.position.copy(cursor).add(offset)
   translucent.opacity=distance()<.042?.72:.28
  }
  return true
 }
 function distance(){const p=current().part.position;return Math.hypot(p.x,p.z)}
 function end(){
  if(!drag)return
  drag=false;translucent.opacity=.28
  if(current()&&distance()<.042)fit()
  else{show();notify('Acercá la pieza a la silueta o tocá Encajar')}
 }
 return {begin,move,end,get busy(){return drag},get index(){return index},get visible(){return group.visible},restore(i){index=Math.min(all.length,Math.max(0,i||0));drag=false;show()},view(v){group.visible=v;drag=false;show()},show}
}

