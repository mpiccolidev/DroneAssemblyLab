import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const $=s=>document.querySelector(s),r=new T.WebGLRenderer({antialias:true}),s=new T.Scene(),c=new T.PerspectiveCamera(36,1,.001,30)
document.body.append(r.domElement)
r.setPixelRatio(Math.min(devicePixelRatio,2))
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
const orbit=new OrbitControls(c,r.domElement)
orbit.maxPolarAngle=1.54;orbit.minDistance=.09;orbit.maxDistance=2
function rootVisible(){return document.body.classList.contains('reference')} function reset(){orbit.target.set(0,rootVisible()?.04:0,0);if(rootVisible())c.position.set(.41,.51,.63).multiplyScalar(Math.max(1.22,1.55/c.aspect));else c.position.set(.035,.53,.28).multiplyScalar(Math.max(1.09,1.59/c.aspect));orbit.update()}
onresizeHandler()
function onresizeHandler(){r.setSize(innerWidth,innerHeight);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();reset()}
window.onresize=onresizeHandler
$('#reset').onclick=reset
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture
const light=new T.DirectionalLight(0xfff6e5,2);light.position.set(-.4,1,.3);light.castShadow=true
Object.assign(light.shadow.camera,{left:-.7,right:.7,top:.7,bottom:-.7,near:.01,far:3})
light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.0006;s.add(light)
import {createIcons,Save,History,Undo2,Redo2,Maximize,Blocks,Palette,Inbox,Trash2,Layers,Cpu,Cylinder,Fan,BatteryFull,Link,Plus,Minus,Focus,Scan,LayoutGrid,Box,Columns2} from 'lucide'
createIcons({icons:{Save,History,Undo2,Redo2,Maximize,Blocks,Palette,Inbox,Trash2,Layers,Cpu,Cylinder,Fan,BatteryFull,Link,Plus,Minus,Focus,Scan,LayoutGrid,Box,Columns2},attrs:{width:18,height:18,'stroke-width':1.75}})
for(const el of document.querySelectorAll('button[title]'))el.setAttribute('aria-label',el.title)
for(const el of document.querySelectorAll('[data-color]'))el.style.setProperty('--chip',el.dataset.color)
function texture(name){
 const t=new T.TextureLoader().load(import.meta.env.BASE_URL+name+'.webp')
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=r.capabilities.getMaxAnisotropy();return t
}
const wood=texture('walnut')
wood.wrapS=wood.wrapT=T.MirroredRepeatWrapping;wood.repeat.set(10,10);wood.offset.set(.5,.5)
const table=new T.Mesh(new T.PlaneGeometry(10,10),new T.MeshStandardMaterial({map:wood,roughness:.77,bumpMap:wood,bumpScale:.00025}))
table.rotation.x=-Math.PI/2;table.position.y=-.003;table.receiveShadow=true;s.add(table)
const print=texture('mat')
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const mat=new T.Mesh(new RoundedBoxGeometry(.42,.003,.297,3,.00145),Array.from({length:6},(_,i)=>new T.MeshStandardMaterial(i===2?{map:print,roughness:.86}:{color:0x073b30})))
mat.position.y=-.0015;mat.receiveShadow=true;mat.castShadow=true;s.add(mat)
function zoom(factor){
 const v=c.position.clone().sub(orbit.target);v.setLength(T.MathUtils.clamp(v.length()*factor,.09,2));c.position.copy(orbit.target).add(v);orbit.update()
}
$('#plus').onclick=()=>zoom(.82);$('#minus').onclick=()=>zoom(1.22)
$('#top').onclick=()=>{orbit.target.set(0,0,0);c.position.set(0,Math.max(rootVisible()?1.08:.64,.83/c.aspect),.0001);orbit.update()}
$('#bench').onclick=()=>{if(rootVisible())$('#reference').click();else reset()}


s.background=new T.Color(0x17191b);s.fog=new T.FogExp2(0x17191b,.42)
const loader=new GLTFLoader(),read=n=>loader.loadAsync(import.meta.env.BASE_URL+n+'.glb')
async function init(){
const [model,t]=await Promise.all([read('studio'),read('tray')])
const root=model.scene,box=new T.Box3().setFromObject(root),center=box.getCenter(new T.Vector3())
root.position.sub(center);root.position.y=center.y-box.min.y+.001
root.visible=false;s.add(root,t.scene);root.updateMatrixWorld(true);t.scene.position.set(.028,.006,-.18);t.scene.traverse(o=>{if(o.isMesh)o.material=new T.MeshStandardMaterial({color:0xd09000})});t.scene.visible=false
const mixer=new T.AnimationMixer(t.scene),clip=mixer.clipAction(t.animations[0])
clip.setLoop(T.LoopOnce,1);clip.clampWhenFinished=true
$('#tray').onclick=()=>{t.scene.visible=!t.scene.visible;if(t.scene.visible)clip.reset().play()}
const atlas=texture('atlas4k');atlas.flipY=false;atlas.wrapS=atlas.wrapT=T.RepeatWrapping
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
let mode='',timer,delay,drag,guide,target,selected
function note(v){$('#msg').hidden=false;$('#msg').textContent=v;clearTimeout(delay);delay=setTimeout(()=>$('#msg').hidden=true,2600)}
function wake(){document.body.classList.remove('hide');clearTimeout(timer);timer=setTimeout(()=>{if(!mode&&!document.querySelector('button:hover'))document.body.classList.add('hide')},12000)}
for(const e of ['pointermove','pointerdown','keydown','focusin'])window.addEventListener(e,wake)
function setMode(v){
 mode=v
 for(const k of ['parts','paint'])$('#'+k).classList.toggle('active',v===k)
 $('#catalog').hidden=v!=='parts';$('#palette').hidden=v!=='paint';wake()
}
function view(model){
 root.visible=model;for(const a of samples)a.visible=!model
 document.body.classList.toggle('reference',model);selected=null;setMode('');reset()
}
$('#reference').onclick=()=>view(true)
$('#bench').onclick=()=>view(false)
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
 mid.y=b.min.y-.001
 for(const child of group.children)child.position.sub(mid)
 if(key==='Velcro')group.rotation.y=Math.PI/2
 if(position)group.position.fromArray(position)
 else{
 const placements={Bateria:[-.05,0],FC:[-.159,-.071],MotorFrente:[-.16,.035],PropellerFrente:[.098,-.048],WingFrente:[.105,.096],Velcro:[-.12,.105]}
 const slots=[placements[key],[0,0],[-.135,-.065],[.135,.065],[-.135,.065],[.135,-.065],[0,.09],[0,-.09],[-.237,0],[.237,0]]
 let best=-Infinity
 for(const [x,z] of slots){
 group.position.set(x,0,z)
 const bounds=new T.Box3().setFromObject(group).expandByScalar(.004)
 const collisions=samples.filter(a=>bounds.intersectsBox(new T.Box3().setFromObject(a))).length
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
const key='dal.studio.04'
const snapshot=()=>JSON.stringify({items:samples.map(a=>[a.userData.key,a.position.toArray(),a.children.map(o=>o.userData.finish||0)]),model:meshes.map(o=>o.userData.finish||0)})
let current=snapshot()
function update(){
 const types=new Set(samples.map(a=>a.userData.key))
 $('#counter').textContent=types.size+' / '+parts.length
 $('#bar').value=types.size
 for(const btn of parts)btn.classList.toggle('used',types.has(btn.dataset.item))
 $('#back').disabled=!past.length;$('#forward').disabled=!future.length
}
function save(manual=false){
 try{localStorage.setItem(key,current);if(manual)localStorage.setItem(key+'.manual',current);$('#status').textContent='Guardado'
 if(manual)note('Punto de guardado creado en este navegador')
 }catch{$('#status').textContent='Sin guardar';note('No se pudo guardar en este navegador')}
}
function commit(){
 const next=snapshot()
 if(next===current)return
 past.push(current);if(past.length>60)past.shift();future.length=0
 current=next;update();save()
}
function empty(){
 for(const a of samples.splice(0)){eachMesh(a,o=>finish(o,0));s.remove(a)}
 selected=null;drag=null;removeGuide();setMode('')
}
function restore(data){
 const state=JSON.parse(data);empty()
 for(const [k,p,ids] of state.items){const a=sample(k,p);a.visible=!root.visible;a.children.forEach((o,i)=>finish(o,ids[i]))}
 meshes.forEach((o,i)=>finish(o,state.model[i]));update()
}
function history(from,to){if(!from.length)return;to.push(current);current=from.pop();restore(current);save()}
$('#back').onclick=()=>history(past,future)
$('#forward').onclick=()=>history(future,past)
$('#save').onclick=()=>save(true)
$('#load').onclick=()=>{
 try{const data=localStorage.getItem(key+'.manual');if(!data)return note('Todavía no hay guardado manual')
 restore(data);view(false);commit();note('Punto de guardado recuperado')}catch{note('No se pudo abrir el guardado')}
}
$('#clear').onclick=()=>{if(samples.length&&confirm('¿Vaciar la mesa? Podés deshacer esta acción.')){empty();view(false);commit()}}
for(const button of parts)button.onclick=()=>{
 if(root.visible)view(false)
 const a=sample(button.dataset.item);selected=a.children[0];setMode('');commit()
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')setMode('')
 if((e.ctrlKey||e.metaKey)&&['s','z','y'].includes(e.key.toLowerCase())){
 e.preventDefault();$(e.key.toLowerCase()==='s'?'#save':e.shiftKey||e.key==='y'?'#forward':'#back').click()
 }
})
function removeGuide(){if(guide){s.remove(guide);guide.geometry.dispose();guide.material.dispose();guide=null}}
function showGuide(o){
 removeGuide();target=new T.Vector3()
 const size=new T.Box3().setFromObject(o).getSize(new T.Vector3())
 guide=new T.Box3Helper(new T.Box3().setFromCenterAndSize(new T.Vector3(0,size.y/2,0),size),0xdcfa80)
 guide.visible=false;s.add(guide)
}

const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3(),offset=new T.Vector3()
function aim(e){ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},c);return ray.ray.intersectPlane(plane,point)}
const canvas=r.domElement
canvas.addEventListener('pointerdown',e=>{

if(!aim(e))return
const o=ray.intersectObjects(root.visible?meshes:samples,!root.visible)[0]?.object
if(!o)return
if(mode==='paint')palette(o)
else if(!root.visible){
 selected=o;drag=o.parent;showGuide(drag);offset.copy(drag.position).sub(point);canvas.setPointerCapture(e.pointerId)
}else return
e.stopImmediatePropagation()
},true)
canvas.addEventListener('pointermove',e=>{if(drag&&aim(e)){
 drag.position.copy(point).add(offset)
 guide.visible=drag.position.distanceTo(target)<.115
 guide.material.color.set(drag.position.distanceTo(target)<.045?0x4dffd1:0xffc800)
}})
for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,()=>{
 if(drag&&e==='pointerup'&&drag.position.distanceTo(target)<.045)drag.position.copy(target)
 if(drag){if(e==="pointerup")commit();else restore(current)}
 removeGuide();drag=null
})
let last=0;r.setAnimationLoop(time=>{mixer.update((time-last)/1000);last=time;r.render(s,c)})

$('#msg').hidden=true;wake();update()
try{const saved=localStorage.getItem(key);if(saved){restore(saved);current=saved;$('#status').textContent='Guardado'}}catch{note('No se pudo abrir la partida local')}

}
init().catch(e=>{$('#msg').textContent='Error al abrir el taller';console.error(e)})





