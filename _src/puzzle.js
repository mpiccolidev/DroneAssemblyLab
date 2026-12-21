import {finishJoint} from './solder20.js'
import {straps,terminals,wrap} from './benchParts.js'
import {narrate} from './voices.js'
import {wiring} from './wiring.js'
import {operations} from './operations.js'
import {laptop} from './config.js'
import {manual} from './display17.js'
import * as T from 'three'
const $=q=>document.querySelector(q)
// studio05 has one set of four bottom-up fasteners per arm.
// Align the shoulder before cloning the reference into either assembly mode.
function seatMotorBolts(meshes){
 const arms=meshes.filter(m=>/^Wing/.test(m.name)).map(m=>new T.Box3().setFromObject(m,true))
 for(const m of meshes.filter(o=>/^TornillosMotor/.test(o.name))){
  const center=new T.Box3().setFromObject(m,true).getCenter(new T.Vector3())
  const arm=arms.find(a=>a.min.x<center.x&&center.x<a.max.x&&a.min.z<center.z&&center.z<a.max.z)
  if(!arm)continue
  const attr=m.geometry.attributes.position,v=new T.Vector3()
  const levels=Array.from({length:attr.count},(_,i)=>v.fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld).y).sort((a,b)=>a-b)
  // The longest span between rings is the straight shank.
  let gap=0,shoulder
  for(let i=1;i<levels.length;i++){
   const span=levels[i]-levels[i-1]
   if(span>gap){gap=span;shoulder=levels[i-1]}
  }
  if(!gap)continue
  const origin=m.getWorldPosition(v)
  origin.y+=arm.min.y-shoulder
  m.position.copy(m.parent.worldToLocal(origin))
  m.updateMatrixWorld(true)
 }
}
export function puzzle({meshes,scene,commit,render,notify}){
 seatMotorBolts(meshes)
 const group=new T.Group(),bins=new Map(),plane=new T.Plane(new T.Vector3(0,1,0),0)
 group.visible=false;scene.add(group)
 const offset=new T.Vector3(),cursor=new T.Vector3(),size=.51
 const translucent=new T.MeshBasicMaterial({color:0xc5ff78,transparent:true,opacity:.28,depthWrite:false})
 const names=['Chasis','Brazos','Motores','Electrónica','Cámara y antenas','Cubierta superior','Batería y velcro','Hélices']
 function component(o){
  let id=o.name
  while(o.parent){o=o.parent;id+=' '+o.name}
  if(/^(ink_)?CubreMotor/.test(id))return 2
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
 let all=[...bins.values()].sort((a,b)=>names.indexOf(a.name)-names.indexOf(b.name))
 for(const b of all){
  group.add(b.part,b.ghost);b.mid=new T.Box3().setFromObject(b.part).getCenter(new T.Vector3())
  const bounds=new T.Box3().setFromObject(b.part)
  b.start=new T.Vector3(.184,0,-.04).sub(b.mid);b.start.y=.0018-new T.Box3().setFromObject(b.part,true).min.y
  if(bounds.max.x-bounds.min.x>.18)b.start.x=.145
 }
 let index=0,drag=false
 let prep=0,picked='',cuts=[]
 const aux=terminals()
 const preparing=()=>hard&&all[index]===powerStep&&prep<aux.length
 const current=()=>preparing()?aux[prep]:all[index]
 const need=()=>hard&&!seated&&picked!==current()?.name?current()?.supply:null
 function takeSupply(kind){
  if(!group.visible||!need()||kind!==need())return false
  picked=current().name;show();commit();notify(picked+' · En la mesa a la derecha');return true
 }
 function inspect(ray){
  if(!group.visible)return
  const names=new Map()
  for(const b of [...all,...aux])if(b.part.visible&&(b!==current()||seated))
   for(const m of b.part.children)if(m.visible)names.set(m,hard?b.name:real.find(p=>p.items.some(([,o])=>o&&o===m.userData.source))?.label||b.name)
  const hit=ray.intersectObjects([...names.keys()],false)[0]
  return names.get(hit?.object)?.replace('Separar ·','Cable ·').replace('Soldar ·','Soldadura ·')
 }
 function trim(ray){
  if(!hard||!group.visible)return false
  const tie=real.find(b=>b.tail&&b.part.visible&&b!==current()&&b.tail.visible&&ray.ray.distanceToPoint(b.tail.position)<.009)
  if(!tie)return false
  cuts.push(tie.name);tie.tail.visible=false;return tie
 }
 const easy=all,real=operations(meshes)
 const powerStep=real.find(b=>b.lead?.id===12&&!b.pin)
 straps(real)
 for(const b of [...real,...aux]){
  if(b.bit!==undefined)b.supply='Tornillos'
  if(b.order===34)b.supply='Tuercas'
  if([11,19].includes(b.order))b.supply='Precintos'
  b.part=new T.Group();b.ghost=new T.Group()
  for(const [m,source] of b.items){
   m.userData.source=source;m.castShadow=true;b.part.add(m)
   const shadow=new T.Mesh(m.geometry,translucent)
   shadow.position.copy(m.position);shadow.quaternion.copy(m.quaternion);shadow.scale.copy(m.scale);b.ghost.add(shadow)
   if(b.pin)m.material=new T.MeshStandardMaterial({color:0xd3dce3,roughness:.2,metalness:.85})
  }
  group.add(b.part,b.ghost)
  const box=new T.Box3().setFromObject(b.part,true)
  b.mid=box.getCenter(new T.Vector3())
  b.start=new T.Vector3(.189-b.mid.x,.002-box.min.y,-.042-b.mid.z)
  if(b.lead&&!b.pin){b.mid.copy(b.lead.pad);b.start.copy(b.lead.loose).sub(b.mid)}
  b.radius=box.getSize(new T.Vector3()).length()/2
 }
 let resume=null
 const circuit=wiring(group,real,commit,()=>{if(resume){index=resume.progress-1;usb=resume.usb;on=resume.on;resume=null}fit(false);notify('ESC verificado · 14 conexiones y 9 aislamientos')})
 const ring=new T.Mesh(new T.RingGeometry(.0052,.0075,32),new T.MeshBasicMaterial({color:0xbaff58,side:T.DoubleSide,transparent:true,depthTest:false}))
 ring.renderOrder=12;ring.rotation.x=-Math.PI/2;group.add(ring)
 const stage=ring.clone();stage.material=ring.material.clone();stage.material.color.setHex(0xffcd67);group.add(stage)
 let hard=false,seated=false,other={progress:0},charging=0
 const pack=real.find(b=>b.order===31)
 const chargeLabel=()=>charging?Math.min(100,Math.floor(20+Math.max(0,Date.now()-charging)/7500)):20
 const waiting=()=>hard&&current()===pack&&chargeLabel()<100
 const station=new T.Group();scene.add(station)
 const meter=document.createElement('canvas');meter.width=512;meter.height=176
 const tex=new T.CanvasTexture(meter);tex.colorSpace=T.SRGBColorSpace
 const readout=new T.Mesh(new T.PlaneGeometry(.076,.03),new T.MeshBasicMaterial({map:tex}))
 readout.position.set(.308,.089,-.363);station.add(readout)
 const spare=new T.Group()
 for(const [m] of pack.items){const copy=new T.Mesh(m.geometry,m.material);copy.position.copy(m.position);copy.quaternion.copy(m.quaternion);copy.scale.copy(m.scale);spare.add(copy)}
 spare.position.set(.254-pack.mid.x,.005,-.157-pack.mid.z)
 spare.position.y=.003-new T.Box3().setFromObject(spare,true).min.y+.005
 station.add(spare)
 const leads=new T.Group();station.add(leads)
 for(const [i,color] of [0x24252b,0xad3023,0x4b5258].entries()){
  const path=[[.258,.071+i*.005,-.402],[.241,.067+i*.005,-.388],[.233+i*.004,.021,-.31],[.238+i*.004,.008,-.268],[.25+i*.004,.032,-.24],[.255+i*.004,.046,-.21]]
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  leads.add(new T.Mesh(new T.TubeGeometry(curve,24,i===2?.0022:.0015,6),new T.MeshStandardMaterial({color,roughness:.48})))
 }
 const connector=new T.Mesh(new T.BoxGeometry(.014,.008,.014),new T.MeshStandardMaterial({color:0xffad19}))
 connector.position.set(.251,.028,-.245);leads.add(connector)
 let pct=-1
 function chargeUI(){
  const val=chargeLabel(),ctx=meter.getContext('2d')
  ctx.fillStyle='#07151a';ctx.fillRect(0,0,512,176)
  ctx.fillStyle='#87e7de';ctx.font='bold 42px monospace'
  ctx.fillText(charging?(val===100?'6S   READY':'6S   BALANCE'):'6S   STANDBY',20,55)
  ctx.fillStyle='#d9ff87';ctx.font='bold 67px monospace';ctx.fillText(val+'%',20,136)
  for(let i=0;i<6;i++)ctx.fillRect(235+i*42,140-val*.7,30,val*.7)
  tex.needsUpdate=true
  $('#charge').textContent=val===100?'6S lista':charging?'6S · '+val+'%':'Cargar 6S · 10 min'
  $('#charge').disabled=!!charging
  station.visible=hard&&group.visible
  leads.visible=spare.visible=!!charging&&val<100
  pct=val
 }
 function charge(){
  if(!hard||charging)return
  charging=Date.now();show();commit();notify('Balanceo virtual iniciado · 10 min')
 }
 $('#charge').onclick=charge
 setInterval(()=>{if(charging&&pct!==chargeLabel()){
  chargeUI()
  if(pct===100&&!drag){show();if(hard&&group.visible)notify('Batería lista')}
  else if(hard&&group.visible){status();render()}
 }},750)
 function changeMode(){
  const saved={config,progress:index,seated,usb,on,profile}
  hard=!hard;all=hard?real:easy
  index=limit(other.progress);seated=!!other.seated;usb=!!other.usb;profile=other.profile||0;on=!!other.on;config=other.config||{};other=saved
  drag=false;show();commit()
 }
 $('#difficulty').onclick=changeMode
 const redo=()=>hard&&group.visible?circuit.repair:null
 const target=()=>redo()||(hard&&group.visible&&current()&&(current().pin||seated)?current():null)
 function toolHit(ray,iron){
  const b=target()
  if(!b||iron!==b.pin)return
  const d=ray.ray.distanceToPoint(b.mid)
  const bridge=b.pin&&!b.aux?circuit.bridge(b,ray):-1
  if(bridge<0&&d>(b.pin?.0021:.006))return
  return {bridge,offset:d,point:b.mid.clone(),operation:b,object:b.part.children[0]}
 }
 function fasten(hit,bit){
  const b=target()
  if(!b||!seated)return false
  if(hit?.operation!==b)notify('Apuntá al aro verde del tornillo')
  else if(bit!==b.bit)notify('Punta incompatible · Usá '+b.requires)
  else{
   fit(false)
   const start=performance.now(),pivot=b.mid,axis=b.order===7?new T.Vector3(0,-1,0):b.name.includes('lateral')?new T.Vector3(1,0,0):new T.Vector3(0,1,0)
   function tighten(t){
    const left=T.MathUtils.clamp(1-(t-start)/420,0,1)
    b.part.quaternion.setFromAxisAngle(axis,Math.PI*4*left)
    b.part.position.copy(pivot).applyQuaternion(b.part.quaternion).negate().add(pivot).addScaledVector(axis,left*.002)
    render()
    if(left)requestAnimationFrame(tighten)
   }
   requestAnimationFrame(tighten)
   return true
  }
  return false
 }
 function solder(hit,q={kind:'good',dose:2}){
  const b=target()
  if(!b?.pin||hit?.operation!==b)return false
  const retry=redo()
  if(b.aux){
   finishJoint(b,q)
   if(!['good','heavy'].includes(q.kind)){b.part.visible=true;return 'retry'}
  }else hit.shorted=circuit.record(b,q,hit.bridge)
  if(retry)show()
  else fit(false)
  const origin=b.mid.clone(),dot=new T.Mesh(new T.SphereGeometry(.00135,12,8),b.part.children[0].material)
  dot.position.copy(origin);dot.position.y+=.00055;dot.scale.y=.59
  b.part.add(dot)
  const time=performance.now()
  function melt(t){const f=Math.min(1,(t-time)/460);dot.scale.set(f,.8-.34*f,f);render();if(f<1)requestAnimationFrame(melt);else{dot.removeFromParent();dot.geometry.dispose()}}
  requestAnimationFrame(melt);return true
 }
 const guide=document.createElement('div');guide.id='guide'
 guide.innerHTML='<b>Luz</b><p></p><div><button id="usb">Conectar USB-C</button><button id="profile">Perfil · Suave</button><button id="power">Encender</button></div>'
 document.body.append(guide)
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=576
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 const display=new T.MeshBasicMaterial({map:texture,toneMapped:false})
 const shell=new T.MeshStandardMaterial({color:0x1d2529,metalness:.62,roughness:.33})
 function block(p,x,y,z,w,h,d,m=shell){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o
 }
 const panel=new T.Group();scene.add(panel);panel.position.set(0,.371,-.453)
 const rim=new T.MeshStandardMaterial({color:0x282c32,roughness:.36,metalness:.46})
 block(panel,0,0,-.027,.175,.124,.046)
 block(panel,0,0,0,.547,.323,.016)
 block(panel,0,-.154,.009,.546,.014,.004,rim)
 block(panel,.25,-.154,.012,.005,.0015,.001,new T.MeshBasicMaterial({color:0xa9ffac}))
 const lcd=new T.Mesh(new T.PlaneGeometry(.531,.299),display)
 lcd.position.set(0,.004,.009);panel.add(lcd)
 for(let i=0;i<18;i++)block(panel,(i-8.5)*.012,.145,-.009,.006,.019,.004,rim)
 const pc=new T.Group();scene.add(pc);pc.position.set(-.197,.004,-.143)
 let config={}
 const desk=laptop(pc,render,data=>{config=data;profile=data.profile;on=false;show();commit()})
 const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.082,.003,0),new T.Vector3(.11,.004,.002),new T.Vector3(.137,.004,.098),new T.Vector3(.18,.033,.142)]),24,.0018,7),shell)
 pc.add(cable);block(pc,.081,.004,0,.007,.003,.009)
 const plug=block(pc,.085,.004,0,.012,.004,.007,new T.MeshStandardMaterial({color:0xaaaaaa}))
 const led=block(pc,.18,.033,.142,.004,.004,.005,new T.MeshBasicMaterial({color:0x75ff83}))
 let usb=false,on=false,profile=0
 const presets=['Suave','Normal','Ágil']
 function status(){
  const done=!current(),title=group.visible?(current()?.name||'Modelo completo'):'Dron Assembly Lab'
  pc.visible=group.visible&&done;desk.update(pc.visible,usb,config);guide.hidden=!group.visible
  cable.visible=plug.visible=usb;led.visible=on
  guide.querySelector('div').hidden=!done
  $('#usb').textContent=usb?'Desconectar':'Conectar USB-C'
  $('#profile').disabled=!usb;$('#power').disabled=!usb||!config.ok
  $('#profile').textContent=config.ok?'Configurado ✓':'Configurar';$('#power').textContent=on?'Apagar':'Encender'
  const help=['Tomá el chasis de la derecha y alinealo con la silueta.','Acercá los brazos al centro hasta que se ilumine la guía.','Ubicá los motores sobre los extremos de los brazos.','La electrónica está sobre la alfombrilla. Movela al centro.','Buscá la cámara y las antenas a la derecha.','Alineá la cubierta con la parte superior del conjunto.','La batería y el velcro están sobre la mesa, a la derecha.','Último conjunto. Alineá las hélices con los motores.']
  const b=current()
  const tip=redo()?'Volvé a soldar el contacto sin estaño y medilo otra vez.':need()?'Abrí '+need()+' en Gaveteros y volvé a tocarlo para retirar la pieza.':done?(usb?(on?'Encendido simulado. LED activo.':'Abrí Configurar, guardá el perfil y verificá la controladora.'):'Conectá la notebook para probar el modelo virtual.'):!hard?help[index]:waiting()?'Iniciá la carga 6S y esperá a que termine.':b.check?'Usá el tester. Verificá los 14 cables y luego el aislamiento entre pares.':b.lead&&!b.pin?'Separá la punta ámbar del mazo y arrastrala al contacto verde.':b.pin?'Arrastrá el estaño del rollo al aro verde o usá Tomar estaño. Calentá el soldador y tomá flux.':seated?'Elegí '+b.requires+' en el estuche y arrastrá el destornillador al aro verde.':'Arrastrá '+b.name+' desde la derecha hasta la guía verde.'
  narrate(guide,group.visible,hard,index,b,seated,waiting(),usb,on,tip,circuit.next())
  manual(canvas.getContext('2d'),{title,index:group.visible?index:0,count:all.length,active:group.visible,done:done&&group.visible,mode:hard?'Realista':'Fácil',tip:group.visible?tip:'Elegí el modo de armado para ver el plano de cada pieza.',position:group.visible?b?.mid:null,charge:hard?chargeLabel()+' %':'6S',profile:usb?presets[profile]+(on?' · ON':' · OFF'):'USB-C desconectado'})
  texture.needsUpdate=true
 }
 $('#usb').onclick=()=>{usb=!usb;on=false;show();commit()}
 $('#power').onclick=()=>{on=!on;show();commit()}
 $('#profile').onclick=desk.open
 function show(){
  if(current()){usb=false;on=false}
  status();chargeUI();circuit.show(index,hard,group.visible)
  for(const b of hard?easy:real)b.part.visible=b.ghost.visible=false
  for(const [i,b] of all.entries()){
   b.part.visible=i<index||i===index&&!b.pin&&!b.lead&&!waiting();b.ghost.visible=i===index
   b.part.position.copy(i===index&&!seated?b.start:new T.Vector3())
   if(i===index&&seated)b.part.position.y+=b.order===7?-.002:.002
   if(!b.pin)for(const o of b.part.children)if(o.userData.source)o.material=o.userData.source.material
  }
  const b=current()
  if(preparing())all[index].part.visible=all[index].ghost.visible=false
  for(const [i,p] of aux.entries()){
   p.part.visible=preparing()&&(i<prep||i===prep&&!p.pin)
   p.ghost.visible=preparing()&&i===prep
   p.part.position.copy(p===b?p.start:new T.Vector3())
  }
  for(const p of real)if(p.tail)p.tail.visible=!cuts.includes(p.name)
  if(need())b.part.visible=false
  ring.visible=!!(hard&&b&&!b.check&&!waiting());stage.visible=!need()&&ring.visible&&!b.pin&&!seated
  if(ring.visible){
   ring.position.copy(b.mid);ring.scale.setScalar(b.lead?.41:b.pin?.49:b.radius<.01?1.12:1.33)
   stage.scale.setScalar(b.lead?.66:1);stage.position.copy(b.mid).add(b.start)
  }
  if(redo()){
   const pin=redo()
   if(b)b.ghost.visible=false
   pin.part.visible=false;pin.ghost.visible=true
   ring.visible=true;stage.visible=false;ring.position.copy(pin.mid);ring.scale.setScalar(.43)
  }
  $('#difficulty').textContent=hard?'Realista ⇄':'Fácil ⇄'
  $('#charge').hidden=!hard
  $('#useTool').hidden=!target()
  $('#useTool').classList.remove('active')
  $('#useTool').textContent=target()?.pin?'Tomar soldador':'Tomar destornillador'
  $('#focusPart').hidden=!hard||!b||!target()
  $('#tray').classList.toggle('used',!!(group.visible&&need()))
  $('#step').textContent=redo()?'Resoldar · '+redo().lead.name:need()?'Gaveteros → '+need()+' · '+b.name:b?.aux?(prep+1)+'/12 · '+b.name:b?(seated?'Ajustar · '+b.requires:b.name):'Modelo completo'
  $('#fit').hidden=hard||!current()
  $('#replay').hidden=!index
  $('#buildInfo').hidden=!group.visible
  if(group.visible){$('#counter').textContent=index+' / '+all.length;$('#bar').max=all.length;$('#bar').value=index}
  render()
 }
 function fit(save=true){
  if(!current())return
  const finished=current()
  if(finished.order===32)wrap(finished,render)
  if(finished.tail)notify('Podés cortar el sobrante con el alicate')
  if(preparing())prep++
  else index++
  if(hard)picked=''
  seated=false;drag=false;show();if(save)commit()
  if(!current())notify('¡Modelo completo!')
 }
 $('#fit').onclick=()=>{if(!hard)fit()}
 $('#replay').onclick=()=>$('#restart').click()
 function begin(ray){
  const b=current()
  if(!group.visible)return false
  if(pc.visible&&ray.intersectObject(pc,true).length){if(usb)desk.open();else notify('Conectá el USB virtual para configurar');return true}
  if(hard&&ray.intersectObject(readout).length){charge();return true}
  if(redo()||need()||!b||b.check||seated||b.pin||waiting())return false
  if(!hard&&ray.intersectObject(b.ghost,true).length){fit();return true}
  if((b.lead||!ray.intersectObject(b.part,true).length)&&!(stage.visible&&ray.ray.distanceToPoint(stage.position)<.009))return false
  plane.constant=-(b.mid.y+b.start.y)
  if(!ray.ray.intersectPlane(plane,cursor))return false
  offset.copy(b.part.position).sub(cursor);drag=true;return true
 }
 function move(ray){
  if(!drag||!current())return false
  if(ray.ray.intersectPlane(plane,cursor)){
   current().part.position.copy(cursor).add(offset)
   if(hard&&ray.ray.distanceToPoint(current().mid)<tolerance())current().part.position.set(0,0,0)
   const b=current()
   if(b.lead){circuit.move(b.lead,b.part.position);stage.position.copy(b.mid).add(b.part.position)}
   translucent.opacity=distance()<tolerance()?.72:.28
  }
  return true
 }
 function tolerance(){return current()?.lead?.002:hard?Math.max(.004,Math.min(.016,current().radius*.46)):.042}
 function distance(){const p=current().part.position;return Math.hypot(p.x,p.z)}
 function end(){
  if(!drag)return
  drag=false;translucent.opacity=.28
  if(current()&&distance()<tolerance()){
   if(hard&&current().bit!==undefined){seated=true;show();commit();notify('Presentado · '+current().requires)}
   else fit()
  }
  else{show();notify(hard?'Alineá los centros de los dos aros':'Acercá la pieza a la silueta o tocá Encajar')}
 }
 function limit(n){return Math.min(hard&&!circuit.ready()?circuit.checkpoint:all.length,Math.max(0,n||0))}
 show()
 return {get auxiliary(){return preparing()},need,inspect,trim,takeSupply,circuit,targets:()=>[...all,...aux].filter(b=>b.part.visible).map(b=>b.part),begin,move,end,get busy(){return drag},get index(){return index},get visible(){return group.visible},toolHit,fasten,solder,get tinTarget(){
  if(redo())return redo()
  const b=current()
  if(preparing())return group.visible&&b.pin?b:null
  if(!hard||!group.visible||!b?.lead)return null
  if(b.pin)return b
  const next=all[index+1]
  return next?.pin&&next.lead===b.lead?next:null
 },get operation(){return target()},get hard(){return hard},get total(){return all.length},get focus(){return (redo()||current())?.mid},device:()=>({prep,picked,cuts,config,resume,wiring:circuit.data(),usb,on,profile,hard,other,seated,charging,total:all.length}),restore(i,d={}){prep=d.prep||0;picked=d.picked||"";cuts=d.cuts||[];hard=!!d.hard;all=hard?real:easy;seated=!!d.seated;charging=d.charging||0;
 if(charging&&d.prep===undefined)charging=Date.now()-Math.min(600000,Math.max(0,Date.now()-charging)*10);
 other=d.other||{progress:0};usb=!!d.usb;on=!!d.on;profile=d.profile||0;config=d.config||{};on=on&&!!config.ok;circuit.restore(d.wiring)
 resume=d.resume||null
 if(!d.wiring){
  const old=hard?{progress:i,usb,on}:other
  if(old.progress>=circuit.checkpoint-11)resume={...old,progress:Math.min(real.length,old.progress+12)}
  if(hard&&i>52){i=52;seated=false;usb=on=false}
  if(!hard&&other.progress>52)other={progress:52}
 }
 index=limit(i);if(current()?.check)seated=false;drag=false;show()},view(v){group.visible=v;drag=false;show()},show}
}
