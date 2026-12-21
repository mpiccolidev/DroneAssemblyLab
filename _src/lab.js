import {respond} from './voices.js'
import {furnish} from './interior.js'
import {workshop} from './workshop.js'
import {puzzle} from './puzzle.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const $=s=>document.querySelector(s),r=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"}),s=new T.Scene(),c=new T.PerspectiveCamera(36,1,.001,30)
document.body.append(r.domElement)
r.setPixelRatio(Math.min(devicePixelRatio,1.4,Math.sqrt(1700000/(innerWidth*innerHeight))))
r.shadowMap.enabled=true;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;r.shadowMap.type=T.PCFShadowMap
const orbit=new OrbitControls(c,r.domElement)
orbit.maxAzimuthAngle=1.68;orbit.minAzimuthAngle=-1.68;orbit.maxPolarAngle=1.54;orbit.minDistance=.09;orbit.maxDistance=3.5
let wide=false,focused=false
function frameRoom(value){
 wide=value;document.body.classList.toggle("overview",wide)
 $('#roomView').classList.toggle('active',wide)
 $('#roomView').setAttribute('aria-pressed',String(wide))
 c.fov=wide?Math.max(38,Math.min(82,T.MathUtils.radToDeg(2*Math.atan(.58/c.aspect)))):36
 c.updateProjectionMatrix()
 if(wide){
  orbit.target.set(0,.035,-.09);c.position.set(-.04,.65,2.81);orbit.update()
 }
}
$('#roomView').onclick=()=>wide?reset():frameRoom(true)
function rootVisible(){return document.body.classList.contains('reference')} function reset(){focused=false;frameRoom(false);orbit.target.set(0,rootVisible()?.07:0,rootVisible()?-.085:0);if(rootVisible())c.position.set(.18,.87,.73).multiplyScalar(Math.max(1,1.25/c.aspect)).add(new T.Vector3(0,0,-.085));else {orbit.target.set(0,.092,-.092);c.position.set(0,.68,.72).multiplyScalar(Math.max(1,1.72/c.aspect))};orbit.update()}
onresizeHandler()
function onresizeHandler(){r.setSize(innerWidth,innerHeight);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();if(wide)frameRoom(true);else reset()}
window.onresize=onresizeHandler
$('#reset').onclick=reset
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture
const light=new T.DirectionalLight(0xfff6e5,2);light.position.set(-.4,1,.3);light.castShadow=true
Object.assign(light.shadow.camera,{left:-.7,right:.7,top:.7,bottom:-.7,near:.01,far:3})
light.shadow.mapSize.set(768,768);light.shadow.normalBias=.0006;s.add(light);light.intensity=1.35;s.environmentIntensity=.32
const amber=new T.PointLight(0xffab61,.019,.5);amber.position.set(0,.069,-.22);s.add(amber)
const cool=new T.PointLight(0xfff2e0,.052,.52);cool.position.set(-.145,.14,-.009);s.add(cool)
let pending=true,ws,game,frames=0,draws=0,last=0
function invalidate(){pending=true}
function changed(){pending=true;r.shadowMap.needsUpdate=true;ws?.dirty()}
orbit.addEventListener('change',invalidate)
T.DefaultLoadingManager.onLoad=changed

import {createIcons,Save,History,Undo2,Redo2,Maximize,Blocks,Palette,Inbox,Trash2,Layers,Cpu,Cylinder,Fan,BatteryFull,Link,Plus,Minus,Focus,Scan,LayoutGrid,Box,Hand,ChevronUp,ChevronDown,ChevronLeft,ChevronRight,Search,Puzzle,RotateCcw} from 'lucide'
createIcons({icons:{Save,History,Undo2,Redo2,Maximize,Blocks,Palette,Inbox,Trash2,Layers,Cpu,Cylinder,Fan,BatteryFull,Link,Plus,Minus,Focus,Scan,LayoutGrid,Box,Hand,ChevronUp,ChevronDown,ChevronLeft,ChevronRight,Search,Puzzle,RotateCcw},attrs:{width:18,height:18,'stroke-width':1.75}})
for(const el of document.querySelectorAll('button[title]'))el.setAttribute('aria-label',el.title)
for(const el of document.querySelectorAll('[data-color]'))el.style.setProperty('--chip',el.dataset.color)
function texture(name){
 const t=new T.TextureLoader().load(import.meta.env.BASE_URL+name+'.webp')
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=r.capabilities.getMaxAnisotropy();return t
}
function zoom(factor){
 const v=c.position.clone().sub(orbit.target);v.setLength(T.MathUtils.clamp(v.length()*factor,.09,2));c.position.copy(orbit.target).add(v);orbit.update()
}
$('#plus').onclick=()=>zoom(.82);$('#minus').onclick=()=>zoom(1.22)
$('#top').onclick=()=>{frameRoom(false);orbit.target.set(0,0,rootVisible()?-.085:0);c.position.set(0,Math.max(rootVisible()?1.08:.64,.94/c.aspect),orbit.target.z+.0001);orbit.update()}
$('#bench').onclick=()=>{if(rootVisible())$('#reference').click();else reset()}


s.background=new T.Color(0x17191b);s.fog=null
const loader=new GLTFLoader(),read=n=>loader.loadAsync(import.meta.env.BASE_URL+n+'.glb')
async function init(){
const [model,t,cullRoom]=await Promise.all([read('studio05'),read('bench06'),read('room16').then(a=>furnish(s,a))])
const root=model.scene,box=new T.Box3().setFromObject(root,true),center=box.getCenter(new T.Vector3())
root.position.sub(center);root.position.y=.0018-box.min.y
root.visible=false;s.add(root);root.updateMatrixWorld(true)
const atlas=texture('drone13');atlas.flipY=false;atlas.wrapS=atlas.wrapT=T.RepeatWrapping
const parts=[...document.querySelectorAll('[data-item]')]
const meshes=[],samples=[],past=[],future=[]
root.traverse(o=>{
 if(!o.isMesh)return
 o.castShadow=true;meshes.push(o);if(o.material.name.startsWith("Carbon")&&o.material.map)o.material.map.wrapS=o.material.map.wrapT=T.RepeatWrapping
 if(o.material.name.startsWith('DAL')){
  o.material.map=atlas;if(o.material.sheen)o.material.sheen=.045;o.material.color.set(0xffffff)
  o.material.roughness=/Velcro/.test(o.name)?.84:/Bateria/.test(o.name)?.31:.48
 }
 o.userData.base=o.material
})
game=puzzle({meshes,scene:s,commit,render:changed,notify:note})
let mode='',timer,delay,drag,guide,target,selected
ws=workshop({scene:s,camera:c,renderer:r,lab:t,game,cool,invalidate,targets:()=>root.visible?meshes:game.visible?game.targets():samples,notify:note,commit,mode:()=>mode,openPanel:setMode,render:changed})
function note(v){respond(v);$('#msg').hidden=false;$('#msg').textContent=v;clearTimeout(delay);delay=setTimeout(()=>$('#msg').hidden=true,2600)}
function wake(){document.body.classList.remove('hide');clearTimeout(timer);timer=setTimeout(()=>{if(!mode&&!game.visible&&!ws.active&&!document.querySelector('button:hover'))document.body.classList.add('hide')},12000)}
for(const e of ['pointermove','pointerdown','keydown','focusin'])window.addEventListener(e,wake)
function setMode(v){
 $('#drawers').hidden=v!=='drawers';$('#tray').classList.toggle('active',v==='drawers')
 const pan=v==='pan'
 $('#pan').classList.toggle('active',pan)
 $('#pan').setAttribute('aria-pressed',String(pan))
 orbit.mouseButtons.LEFT=pan?T.MOUSE.PAN:T.MOUSE.ROTATE
 orbit.touches.ONE=pan?T.TOUCH.PAN:T.TOUCH.ROTATE
 r.domElement.style.cursor=pan?'grab':'default'
 mode=v
 for(const k of ['parts','paint'])$('#'+k).classList.toggle('active',v===k)
 $('#catalog').hidden=v!=='parts';$('#palette').hidden=v!=='paint';wake()
}
function view(model,build=false){
 game.view(build);document.body.classList.toggle('building',build);changed()
 root.position.z=-center.z+(model?-.085:0);root.visible=model;for(const a of samples)a.visible=!model&&!build
 document.body.classList.toggle('reference',model);selected=null;setMode('');reset();update()
}
$('#viewESC').onclick=()=>{
 if(focused){reset();focused=false;return}
 frameRoom(false);orbit.target.set(-.002,.011,.005)
 c.position.copy(orbit.target).add(new T.Vector3(0,.091,.008));orbit.update();focused=true
}
$('#focusPart').onclick=()=>{
 if(focused){reset();focused=false;return}
 const p=game.focus;if(!p)return
 frameRoom(false);orbit.target.copy(p);c.position.copy(p).add(new T.Vector3(.01,.099,.035));orbit.update();focused=true
}
$('#build').onclick=()=>{view(false,true);if(!game.index)note('Arrastrá la pieza a la silueta verde');commit()}
$('#reference').onclick=()=>{view(true);commit()}
$('#bench').onclick=()=>{view(false);commit()}
function eachMesh(obj,fn){obj.traverse(x=>{if(x.isMesh)fn(x)})}
function sample(key,position){
 const src=root.getObjectByName(keys.find(n=>n.startsWith(key)))
 if(!src)throw Error(key)
 const group=new T.Group();group.userData.key=key
 const collect=o=>{
  if(!o.isMesh)return
  const a=new T.Mesh(o.geometry,o.userData.base)
  a.userData.base=a.material;a.castShadow=true
  o.matrixWorld.decompose(a.position,a.quaternion,a.scale);group.add(a)
 }
 const addNode=n=>{collect(n);for(const child of n.children)if(child.isMesh && model.parser.associations.get(child)?.nodes===undefined)collect(child)}
 addNode(src)
 if(key==='MotorFrente'){
 const cover=src.children.find(o=>o.name.startsWith('CubreMotor'));if(cover)addNode(cover)
 }
 if(!group.children.length)throw Error('Sin geometría '+key)
 const b=new T.Box3().setFromObject(group),mid=b.getCenter(new T.Vector3())
 mid.y=new T.Box3().setFromObject(group,true).min.y-.0018
 for(const child of group.children)child.position.sub(mid)
 if(key==='Velcro')group.rotation.y=Math.PI/2
 if(position)group.position.fromArray(position)
 else{
 const placements={Bateria:[-.05,0],FC:[-.159,-.071],MotorFrente:[-.16,.035],PropellerFrente:[.098,-.048],WingFrente:[.105,.096],Velcro:[-.12,.105]}
 const slots=[placements[key]||[0,-.15],[0,0],[-.135,-.065],[.135,.065],[-.135,.065],[.135,-.065],[0,.09],[0,-.09],[-.237,0],[.237,0]]
 for(let z=-.185;z<.13;z+=.045)for(let x=-.24;x<.25;x+=.04)slots.splice(slots.length-1,0,[x,z])
 let best=-Infinity
 for(const [x,z] of slots){
 group.position.set(x,0,z)
 const bounds=new T.Box3().setFromObject(group).expandByScalar(.004)
 const collisions=(bounds.min.x<-.3||bounds.max.x>.3||bounds.min.z<-.25||bounds.max.z>.18?20:0)+samples.filter(a=>bounds.intersectsBox(new T.Box3().setFromObject(a))).length
 if(collisions<1)break
 if(-collisions>best){best=-collisions;group.userData.fallback=[x,0,z]}
 if(x===.237)group.position.fromArray(group.userData.fallback)
 }
 }
 samples.push(group);s.add(group);return group
}
const keys=[];root.traverse(o=>keys.push(o.name))
const profiles={
 Carbon:[['Resina mate',.72,.12],['Resina pulida',.18,.3]],
 Nylon:[['Nailon satinado',.39,0],['Humo translúcido',.22,.06,.55]],
 Tips:[['Naranja satinado',.45,0],['Ámbar translúcido',.18,0,.65]],
 Anodized:[['Jade satinado',.34,.74],['Titanio pulido',.21,.88,1,0xaab3bf]],
 Copper:[['Cobre cepillado',.5,.73],['Cobre pulido',.19,.92]],
 Steel:[['Acero cepillado',.49,.82],['Acero pulido',.14,.95]],
 Velcro:[['Tejido mate',.96,0],['Tejido satinado',.62,0]],
 Bateria:[['Envoltorio mate',.69,0],['Envoltorio brillante',.19,0]],
 Board:[['Máscara mate',.67,.05],['Máscara satinada',.32,.1]]
}
function profile(o){
 const name=o.userData.base.name
 return Object.entries(profiles).find(([k])=>name.includes(k))?.[1]||[['Mate',.8,0],['Satinado',.35,.05]]
}
function finish(o,id){
 const base=o.userData.base
 if(o.material!==base)o.material.dispose()
 o.material=base;o.userData.finish=id
 if(!id)return
 const [,roughness,metalness,opacity=1,tint]=profile(o)[id-1]
 o.material=base.clone();Object.assign(o.material,{roughness,metalness,opacity,transparent:opacity<1||base.transparent})
 if(tint)o.material.color.setHex(tint)
}
function palette(o){
 selected=o;const el=$('#palette');el.replaceChildren()
 const title=document.createElement('b');title.textContent='Acabados';el.append(title)
 const sub=document.createElement('small');sub.textContent=o?o.userData.base.name:'Tocá una superficie para ver los acabados disponibles.';el.append(sub)
 if(!o)return
 ;['Original',...profile(o).map(p=>p[0])].forEach((label,i)=>{
 const btn=document.createElement('button');btn.textContent=label;btn.classList.toggle('active',(o.userData.finish||0)===i)
 btn.onclick=()=>{finish(o,i);commit();palette(o)};el.append(btn)
 })
}
for(const k of ['parts','paint'])$('#'+k).onclick=()=>{if(k==='paint')palette(selected);setMode(mode===k?'':k)}
$('#pan').onclick=()=>setMode(mode==='pan'?'':'pan')
const moveView=direction=>{
 const [x,y]={left:[-1,0],right:[1,0],up:[0,1],down:[0,-1]}[direction]
 const v=new T.Vector3(x,y,0).applyQuaternion(c.quaternion).multiplyScalar(c.position.distanceTo(orbit.target)*.058)
 c.position.add(v);orbit.target.add(v);orbit.update();wake()
}
for(const el of document.querySelectorAll('[data-pan]'))el.onclick=()=>moveView(el.dataset.pan)
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||!/^Arrow(Left|Right|Up|Down)$/.test(e.key))return
 e.preventDefault();moveView(e.key.slice(5).toLowerCase())
})
const key='dal.studio.05'
const snapshot=()=>JSON.stringify({workshop:ws.data(),device:game.device(),progress:game.index,building:game.visible,items:samples.map(a=>[a.userData.key,a.position.toArray(),a.children.map(o=>o.userData.finish||0)]),model:meshes.map(o=>o.userData.finish||0)})
const initial=snapshot()
let current=initial
function update(){
 $('#progressName').textContent=game.visible?'Armado':'Colección'
 $('#bar').max=parts.length
 const types=new Set(samples.map(a=>a.userData.key))
 $('#counter').textContent=types.size+' / '+parts.length
 $('#bar').value=types.size
 if(game.visible){
  game.show()
  if(focused&&!game.operation&&!game.circuit.active)reset()
  else if(focused&&game.operation){orbit.target.copy(game.focus);c.position.copy(game.focus).add(new T.Vector3(.01,.099,.035));orbit.update()}
 }
 for(const btn of parts)btn.classList.toggle('used',types.has(btn.dataset.item))
 $('#back').disabled=!past.length;$('#forward').disabled=!future.length
}
function save(manual=false){
 try{localStorage.setItem(key,current);if(manual)localStorage.setItem(key+'.manual',current);$('#status').textContent='Guardado'
 if(manual)note('Punto de guardado creado en este navegador')
 }catch{$('#status').textContent='Sin guardar';note('No se pudo guardar en este navegador')}
}
function commit(){
 changed()
 const next=snapshot()
 if(next===current)return
 past.push(current);if(past.length>20)past.shift();future.length=0
 current=next;update();save()
}
function empty(){
 for(const a of samples.splice(0)){eachMesh(a,o=>finish(o,0));s.remove(a)}
 selected=null;drag=null;removeGuide();setMode('')
}
function restore(data){
 const state=JSON.parse(data);empty()
 for(const [k,p,ids] of state.items){const a=sample(k,p);a.visible=!root.visible;a.children.forEach((o,i)=>finish(o,ids[i]))}
 meshes.forEach((o,i)=>finish(o,state.model[i]));ws.restore(state.workshop);game.restore(state.progress,state.device);view(false,!!state.building)
}
function history(from,to){if(!from.length)return;to.push(current);current=from.pop();restore(current);save()}
$('#back').onclick=()=>history(past,future)
$('#forward').onclick=()=>history(future,past)
$('#save').onclick=()=>save(true)
$('#load').onclick=()=>sessions(false)
const dialog=$('#session')
function sessions(restart){
 setMode('')
 $('#fresh').hidden=!restart
 dialog.querySelector('h2').textContent=restart?'¿Reiniciar el taller?':'Retomar partida'
 dialog.querySelector('p').textContent=restart?'Se vaciará la mesa y el armado volverá al inicio. Podés recuperar la partida anterior hasta el próximo reinicio.':'Elegí un punto guardado en este navegador.'
 const list=$('#choices');list.replaceChildren()
 if(!restart){
  for(const [slot,label] of [['.before','Antes del reinicio'],['.manual','Guardado manual']]){
   try{
    const data=localStorage.getItem(key+slot)
    if(!data)continue
    const state=JSON.parse(data),btn=document.createElement('button')
    btn.type='button';btn.textContent=label+' · '+(state.device?.hard?'Realista ':'Fácil ')+(state.progress||0)+'/'+(state.device?.total||8)+' · '+state.items.length+' piezas'
    btn.onclick=()=>{dialog.close();restore(data);commit();note('Partida recuperada')}
    list.append(btn)
   }catch{}
  }
  if(!list.children.length)dialog.querySelector('p').textContent='Todavía no hay puntos disponibles. Usá Guardar para crear uno.'
 }
 dialog.showModal()
}
$('#restart').onclick=()=>sessions(true)
$('#fresh').onclick=()=>{
 const state=snapshot()
 if(state!==initial){
  try{localStorage.setItem(key+'.before',state)}
  catch{dialog.querySelector('p').textContent='No hay espacio para guardar la partida actual. Se canceló el reinicio.';return}
 }
 dialog.close()
 if($('#fan').textContent.startsWith('Apagar'))$('#fan').click()
 restore(initial);commit();save();note('Taller reiniciado · Retomá desde Historial')
}
$('#tidy').onclick=()=>{
 const items=JSON.parse(snapshot()).items,building=game.visible,modelView=root.visible
 ws.tidy();empty()
 for(const [k,,ids] of items){const a=sample(k);a.children.forEach((o,i)=>finish(o,ids[i]))}
 view(modelView,building);commit();note('Mesa ordenada · Progreso conservado')
}
$('#clear').onclick=()=>{if(game.visible)return;if(samples.length&&confirm('¿Vaciar la mesa? Podés deshacer esta acción.')){empty();ws.clearJoints();view(false);commit()}}
for(const button of parts)button.onclick=()=>{
 if(root.visible||game.visible)view(false)
 const a=sample(button.dataset.item);selected=a.children[0];setMode('');commit()
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')setMode('')
 if((e.ctrlKey||e.metaKey)&&['s','z','y'].includes(e.key.toLowerCase())){
 e.preventDefault();$(e.key.toLowerCase()==='s'?'#save':e.shiftKey||e.key==='y'?'#forward':'#back').click()
 }
})
function removeGuide(){if(guide){s.remove(guide);guide.geometry.dispose();guide.material.dispose();guide=null}}
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3(),offset=new T.Vector3()
function aim(e){ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},c);return ray.ray.intersectPlane(plane,point)}
$('#screenView').onclick=()=>{frameRoom(false);orbit.target.set(0,.365,-.45);c.position.set(0,.36,.32);orbit.update()}
const canvas=r.domElement
canvas.addEventListener('contextmenu',e=>{
 e.preventDefault();aim(e)
 const name=game.inspect(ray)
 if(name)note(name)
})
canvas.addEventListener('pointerleave',()=>$('#toolHint').hidden=true)
canvas.addEventListener('pointerdown',e=>{

if(e.button!==0||e.shiftKey||e.ctrlKey||e.metaKey)return
const onBench=aim(e)
if(!onBench){
 if(mode!=='paint'&&ws.begin(ray,e,null)){canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation()}
 return
}
if(mode==='drawers'||mode==='parts')setMode('')
 if(mode!=='paint'&&!ws.pickingWick&&!ws.lensHit(ray)&&game.begin(ray)){canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();return}
 const o=ray.intersectObjects(root.visible?meshes:game.visible?[]:samples,!root.visible)[0]?.object
 if(mode!=='paint'&&ws.begin(ray,e,o)){canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();return}
if(!o)return
if(mode==='paint')palette(o)
else if(!root.visible){
 selected=o;drag=o.parent;offset.copy(drag.position).sub(point);canvas.setPointerCapture(e.pointerId)
}else return
e.stopImmediatePropagation()
},true)
canvas.addEventListener('pointermove',e=>{
 if(!e.buttons&&!drag&&!ws.busy){aim(e);ws.hover(ray,e)}
 if((game.busy||ws.busy)&&aim(e)){if(game.busy)game.move(ray);else ws.move(ray,e);ws.dirty();invalidate();return}
 if(drag&&aim(e)){changed()
 drag.position.copy(point).add(offset)
 drag.position.x=T.MathUtils.clamp(drag.position.x,-.28,.28);drag.position.z=T.MathUtils.clamp(drag.position.z,-.23,.155)
}})
for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,()=>{
 if(game.busy)game.end();if(ws.busy)ws.end();changed()

 if(drag){if(e==="pointerup")commit();else restore(current)}
 removeGuide();drag=null
})
r.info.autoReset=false
let times=[]
r.setAnimationLoop(time=>{
 if(!pending)return
 c.position.clamp(new T.Vector3(-1.11,-.69,-.53),new T.Vector3(1.11,1.57,3.02))
 c.lookAt(orbit.target)
 pending=false;r.info.reset()
 ws.capture();cullRoom(c);r.render(s,c);frames++;draws=r.info.render.calls
 if(time-last<400)times.push(time-last);last=time
 if(times.length>60)times.shift()
})
if(location.search.includes('metrics'))window.labStats=()=>({height:new T.Box3().setFromObject(root,true).min.y,frames,draws,triangles:r.info.render.triangles,ms:times.length?times.reduce((a,b)=>a+b,0)/times.length:null,resources:r.info.memory})
changed()

$('#msg').hidden=true;wake();update()
try{const saved=localStorage.getItem(key)||localStorage.getItem("dal.studio.04");if(saved){restore(saved);current=saved;$('#status').textContent='Guardado'}}catch{note('No se pudo abrir la partida local')}

}
init().catch(e=>{$('#msg').textContent='Error al abrir el taller';console.error(e)})
