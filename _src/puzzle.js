import * as T from 'three'
const $=q=>document.querySelector(q)
export function puzzle({meshes,scene,commit,render,notify}){
 const group=new T.Group(),bins=new Map(),plane=new T.Plane(new T.Vector3(0,1,0),0)
 group.visible=false;scene.add(group)
 const offset=new T.Vector3(),cursor=new T.Vector3(),size=.51
 const translucent=new T.MeshBasicMaterial({color:0xc5ff78,transparent:true,opacity:.28,depthWrite:false})
 const names=['Chasis','Brazos','Motores','Electrónica','Cámara y antenas','Cubierta superior','Batería y velcro','Hélices']
 function component(o){
  let id=o.name
  while(o.parent){o=o.parent;id+=' '+o.name}
  if(/Propeller|TuercaMotor/i.test(id))return 7
  if(/Velcro|^Bateria|^Cable_Bateria/i.test(id))return 6
  if(/Camera|Lens|Antena|Gimball/i.test(id))return 4
  if(/FrameSuperior|ApoyoDeBater/i.test(id))return 5
  if(/Board|Cable|Placa|RFx|Bridge|VTX|Disipador|Soldadura/i.test(id))return 3
  if(/Motor/i.test(id))return 2
  if(/Wing|Ala/i.test(id))return 1
  return 0
 }
 for(const original of meshes){
  const m=new T.Mesh(original.geometry,original.material)
  original.matrixWorld.decompose(m.position,m.quaternion,m.scale)
  m.position.multiplyScalar(size);m.position.y+=.0018*(1-size);m.scale.multiplyScalar(size)
  const key=names[component(original)]
  if(!bins.has(key))bins.set(key,{name:key,part:new T.Group(),ghost:new T.Group()})
  const b=bins.get(key);b.part.add(m);m.castShadow=true;m.userData.source=original
  const shadow=new T.Mesh(m.geometry,translucent);shadow.position.copy(m.position);shadow.quaternion.copy(m.quaternion);shadow.scale.copy(m.scale);b.ghost.add(shadow)
 }
 const all=[...bins.values()].sort((a,b)=>names.indexOf(a.name)-names.indexOf(b.name))
 for(const b of all){
  group.add(b.part,b.ghost);b.mid=new T.Box3().setFromObject(b.part).getCenter(new T.Vector3())
  const bounds=new T.Box3().setFromObject(b.part)
  b.start=new T.Vector3(.184,0,-.04).sub(b.mid);b.start.y=.0018-new T.Box3().setFromObject(b.part,true).min.y
  if(bounds.max.x-bounds.min.x>.18)b.start.x=.145
 }
 let index=0,drag=false
 const current=()=>all[index]
 const guide=document.createElement('div');guide.id='guide'
 guide.innerHTML='<b>Luz</b><p></p><div><button id="usb">Conectar USB-C</button><button id="profile">Perfil · Suave</button><button id="power">Encender</button></div>'
 document.body.append(guide)
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=368
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 const display=new T.MeshBasicMaterial({map:texture,toneMapped:false})
 const shell=new T.MeshStandardMaterial({color:0x1d2529,metalness:.62,roughness:.33})
 function block(p,x,y,z,w,h,d,m=shell){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o
 }
 const panel=new T.Group();scene.add(panel);panel.position.set(0,.371,-.453)
 function monitor(p,w,h,y,z){
  block(p,0,y,z,w,h,.006)
  const face=new T.Mesh(new T.PlaneGeometry(w-.009,h-.009),display)
  face.position.set(0,y,z+.004);p.add(face)
 }
 const rim=new T.MeshStandardMaterial({color:0x282c32,roughness:.36,metalness:.46})
 block(panel,0,0,-.027,.175,.124,.046)
 block(panel,0,0,0,.547,.323,.016)
 block(panel,0,-.154,.009,.546,.014,.004,rim)
 block(panel,.25,-.154,.012,.005,.0015,.001,new T.MeshBasicMaterial({color:0xa9ffac}))
 const lcd=new T.Mesh(new T.PlaneGeometry(.531,.299),display)
 lcd.position.set(0,.004,.009);panel.add(lcd)
 for(let i=0;i<18;i++)block(panel,(i-8.5)*.012,.145,-.009,.006,.019,.004,rim)
 const pc=new T.Group();scene.add(pc);pc.position.set(-.197,.004,-.143)
 block(pc,0,.003,0,.164,.006,.104)
 monitor(pc,.164,.085,.049,-.049)
 const keys=new T.InstancedMesh(new T.BoxGeometry(.009,.0014,.008),new T.MeshStandardMaterial({color:0x090a0c}),65)
 for(let i=0;i<65;i++)keys.setMatrixAt(i,new T.Matrix4().makeTranslation((i%13-6)*.011,.0066,-.034+Math.floor(i/13)*.010))
 pc.add(keys);block(pc,0,.0064,.03,.052,.0008,.03)
 const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.082,.003,0),new T.Vector3(.11,.004,.002),new T.Vector3(.137,.004,.098),new T.Vector3(.18,.033,.142)]),24,.0018,7),shell)
 pc.add(cable);block(pc,.081,.004,0,.007,.003,.009)
 const plug=block(pc,.085,.004,0,.012,.004,.007,new T.MeshStandardMaterial({color:0xaaaaaa}))
 const led=block(pc,.18,.033,.142,.004,.004,.005,new T.MeshBasicMaterial({color:0x75ff83}))
 let usb=false,on=false,profile=0
 const presets=['Suave','Normal','Ágil']
 function status(){
  const done=!current(),title=group.visible?(current()?.name||'Modelo completo'):'Dron Assembly Lab'
  pc.visible=group.visible&&done;guide.hidden=!group.visible
  cable.visible=plug.visible=usb;led.visible=on
  guide.querySelector('div').hidden=!done
  $('#usb').textContent=usb?'Desconectar':'Conectar USB-C'
  $('#profile').disabled=$('#power').disabled=!usb
  $('#profile').textContent='Perfil · '+presets[profile];$('#power').textContent=on?'Apagar':'Encender'
  const help=['Tomá el chasis de la derecha y alinealo con la silueta.','Acercá los brazos al centro hasta que se ilumine la guía.','Ubicá los motores sobre los extremos de los brazos.','La electrónica está sobre la alfombrilla. Movela al centro.','Buscá la cámara y las antenas a la derecha.','Alineá la cubierta con la parte superior del conjunto.','La batería y el velcro están sobre la mesa, a la derecha.','Último conjunto. Alineá las hélices con los motores.']
  const tip=done?(usb?(on?'Encendido simulado. LED activo.':'Elegí un perfil y probá el encendido virtual.'):'Conectá la notebook para probar el modelo virtual.'):help[index]
  guide.querySelector('p').textContent=tip
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#102024';ctx.fillRect(0,0,768,368)
  ctx.fillStyle='#c4f67b';ctx.font='bold 34px Arial';ctx.fillText(done&&group.visible?'PRUEBA VIRTUAL':'DAL    /    ESTUDIO 16',42,75)
  ctx.fillStyle='#fff';ctx.font='bold 66px Arial';ctx.fillText(title,40,173,685)
  ctx.font='36px Arial';ctx.fillText(done&&group.visible?(usb?presets[profile]+(on?'    •    ON':'    •    OFF'):'USB-C    /    Sin conexión'):(group.visible?'Paso '+(index+1)+' de 8':'Seleccioná Armar'),42,252)
  for(let i=0;i<8;i++){ctx.fillStyle=i<index?'#bcff62':'#39535c';ctx.fillRect(44+i*86,297,77,14)}
  texture.needsUpdate=true
 }
 $('#usb').onclick=()=>{usb=!usb;on=false;show();commit()}
 $('#power').onclick=()=>{on=!on;show();commit()}
 $('#profile').onclick=()=>{profile=(profile+1)%3;show();commit()}
 function show(){
  if(current()){usb=false;on=false}
  status()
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
 $('#replay').onclick=()=>$('#restart').click()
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
 show()
 return {targets:()=>all.filter(b=>b.part.visible).map(b=>b.part),begin,move,end,get busy(){return drag},get index(){return index},get visible(){return group.visible},device:()=>({usb,on,profile}),restore(i,d={}){usb=!!d.usb;on=!!d.on;profile=d.profile||0;index=Math.min(all.length,Math.max(0,i||0));drag=false;show()},view(v){group.visible=v;drag=false;show()},show}
}



