import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// All dimensions in the bench hierarchy are in centimetres.
export function precision({room,scene,get,group,mesh,box,cyl,mat,label,steel,black,red,gold,caseM,rubber,driver,cutter,flux,meter,dial,head,render,sound,notify,lcd}){
 const V=T.Vector3, world=o=>o.getWorldPosition(new V())
 const state={bit:-1,open:false,coated:false,feed:0,cut:[],discarded:[],lamp:false}
 const round=(p,m,w,h,d,r,...v)=>mesh(p,new RoundedBoxGeometry(w,h,d,1,r),m,...v)
 const brass=mat(0xbf8646,.66,.32),teal=mat(0x168982,.22),orange=mat(0xff8c30),blue=mat(0x2778aa),purple=mat(0x894ca0),alloy=mat(0xbcc5c9,.8,.25)
 for(const [m,i] of [[alloy,0],[brass,1],[orange,5],[teal,7]])m.userData.tile=i
 const families=[
  ['Torx',['T3','T5','T6','T8'],[1.1,1.42,1.7,2.31],orange],
  ['Hexagonal',['1.5','2','2.5','3'],[1.5,2,2.5,3],blue],
  ['Plano',['1.5','2','3','4'],[1.5,2,3,4],teal],
  ['Phillips',['PH000','PH00','PH0','PH1'],[1.1,1.6,2.3,3.1],red],
  ['Estrella',['P2','P5','P6','P8'],[.8,1.2,1.5,2],purple],
  ['Punzón',['0.3','0.5','0.8','1'],[.3,.5,.8,1],gold]
 ]
 const bits=[]
 for(let i=0;i<24;i++){
  const bit=get('Punta_'+String(i).padStart(2,'0')),k=Math.floor(i/4),j=i%4
  const [family,ids,widths,band]=families[k],r=widths[j]/20
  bit.clear();delete bit.userData.interaction
  bit.userData.bit=i;bit.userData.tip=family+' '+ids[j]+([1,2,5].includes(k)?' mm':' · '+widths[j]+' mm')
  bits.push({bit,slot:bit.parent,p:bit.position.clone()})
  cyl(bit,steel,.34,.34,.87,.435,6)
  cyl(bit,band,.35,.35,.13,.935,6)
  cyl(bit,steel,.18,.34,.23,1.115,6)
  cyl(bit,alloy,Math.max(r,.09),.18,.27,1.365,10)
  if(k===2)box(bit,alloy,2*r,.42,.052,0,1.71,0)
  else if(k===1||k===5)cyl(bit,alloy,k===5?r*.15:r,k===5?.12:r,.42,1.71,k===1?6:10)
  else{
   const n=[6,0,0,4,5][k],points=[]
   for(let a=0;a<2*n;a++){
    const rad=r*(a%2?(k===3?.35:.67):1),theta=a*Math.PI/n
    points.push(new T.Vector2(rad*Math.cos(theta),rad*Math.sin(theta)))
   }
   const shape=new T.Shape(points)
   mesh(bit,new T.ExtrudeGeometry(shape,{depth:.42,bevelEnabled:false}),alloy,0,1.5,0).rotation.x=-Math.PI/2
  }
 }
 function select(i){
  for(const [j,{bit,slot,p}] of bits.entries()){
   if(j===i){driver.add(bit);bit.position.set(0,10.93,0)}
   else{slot.add(bit);bit.position.copy(p)}
  }
  state.bit=i;driver.userData.tip=i<0?'Mango magnético':bits[i].bit.userData.tip
 }
 const rocker=group(room,'Interruptor',null,-47.7,1.84,-11.4)
 round(rocker,black,2.7,.63,2.1,.26)
 const key=round(rocker,red,2.2,.48,1.64,.17,0,.41,0)
 box(key,alloy,.085,.025,.46,0,.25,-.3)
 mesh(key,new T.RingGeometry(.17,.225,14),alloy,0,.255,.34).rotation.x=-Math.PI/2
 rocker.userData.tip='Lámpara · encender o apagar'
 const tilt=group(head,'Inclinación',null,0,.5,0)
 cyl(tilt,steel,.18,.18,3.7,0,10).rotation.z=-Math.PI/2
 round(tilt,blue,2.75,1,1,.36,-2.65,0,0)
 tilt.userData.tip='Arrastrá verticalmente para inclinar'
 const lever=group(head,'Palanca',null,0,0,0)
 cyl(lever,steel,.185,.185,3.6,0,10).rotation.z=Math.PI/2
 round(lever,orange,2.8,.92,1.08,.39,2.7,0,0)
 lever.userData.tip='Arrastrá para orientar la luz'
 head.userData.tip='Arrastrá la pantalla para mover el brazo'
 let diffuser
 head.traverse(o=>{if(o.material?.name==='Difusor'){o.material=o.material.clone();diffuser=o.material}})
 function power(){
  key.rotation.x=state.lamp?-.24:.24
  if(diffuser){diffuser.emissiveIntensity=state.lamp?4:0;diffuser.color.setHex(state.lamp?0xfffdf2:0xb8b5aa)}
 }
 const lid=group(flux,'Tapa',null,0,2.42,0)
 for(const o of [...flux.children])if(o!==lid&&o.position.y>2.4){lid.add(o);o.position.y-=2.42}
 cyl(flux,mat(0xe99125,.12,.12),1.33,1.33,.095,2.419,32)
 mesh(flux,new T.TorusGeometry(1.43,.085,4,18),brass,0,2.42,0).rotation.x=Math.PI/2
 flux.userData.tip='Flux · tocá para abrir o cerrar'
 const tin=get('Estaño');get('Hilo_libre')?.removeFromParent()
 const coil=group(tin,'Carrete',null)
 for(const o of [...tin.children])if(o!==coil)coil.add(o)
 const wire=mesh(tin,new T.TubeGeometry(new T.CatmullRomCurve3([new V(1.55,2.6,0),new V(2,2,2),new V(1.9,.34,4.2),new V(.3,.1,6),new V(-1,.22,8)]),19,.068,6),alloy)
 tin.userData.tip='Estaño · tocá para desplegar o recoger'
 const halves=cutter.children.filter(o=>o.name==='Corte')
 cutter.userData.tip='Arrastrá las mordazas a un cable o precinto'
 function jaws(f){halves.forEach((o,i)=>o.rotation.z=(i?1:-1)*f*.17)}
 let revision=0
 function tween(fn,ms){
  const token=revision
  const start=performance.now()
  function step(t){if(revision!==token)return;const f=Math.max(0,Math.min(1,(t-start)/ms));fn(f);render();if(f<1)requestAnimationFrame(step)}
  requestAnimationFrame(step)
 }
 function open(f){lid.position.set(-3.35*f,2.42-2.39*f+2.4*Math.sin(Math.PI*f),0);lid.rotation.y=4*f}
 function feed(f){wire.scale.z=.075+.925*f;coil.rotation.y=f*5}
 function tap(o){
  if(o===flux){const old=+state.open;state.open=!state.open;tween(f=>open(old+(+state.open-old)*f),370);sound(220,.1);return true}
  if(o===tin){const old=state.feed;state.feed=(old+1)%4;tween(f=>feed((old+(state.feed-old)*f)/3),340);sound(490,.055);return true}
  if(o===cutter){snap();return true}
  return false
 }
 function snap(){tween(f=>jaws(1-Math.sin(Math.PI*f)),230);sound(810,.04)}
 // A pair of small parts dishes and a rolled-edge metal scrap tin.
 const trayBox=(p,m,w,h,d,r,...v)=>box(p,m,w,h,d,...v)
 const trays=[]
 for(const [i,x] of [ -11.8,-1.1,10 ].entries()){
  const tray=group(room,'Bandeja_'+i,null,x,0,-28.6);trays.push(tray)
  const w=i===2?9.6:9.8,d=5.5,h=i===2?2.25:1.08,m=i===2?alloy:caseM
  trayBox(tray,m,w,.29,d,.14,0,.15,0)
  trayBox(tray,i===2?black:rubber,w-.4,.1,d-.4,.04,0,.33,0)
  for(const sign of [-1,1]){
   trayBox(tray,m,w,h,.24,.11,0,h/2,sign*(d/2-.12))
   trayBox(tray,m,.24,h,d-.25,.11,sign*(w/2-.12),h/2,0)
   if(i===2)trayBox(tray,steel,w,.17,.32,.08,0,h,sign*(d/2-.12))
  }
  mesh(tray,new T.PlaneGeometry(5,.84),label(['M2','M3','DESCARTES'][i]),0,h/2,d/2+.013)
 }
 const scraps=[],stock=[]
 for(let i=0;i<3;i++){
  const sample=group(room,'Cable de práctica '+i,'grab',21,.16,-30+i*1.6)
  sample.userData.tip='Cable de práctica · arrastrá al área de trabajo'
  const m=[red,black,blue][i]
  cyl(sample,m,.145,.145,4,0,9,-2).rotation.z=Math.PI/2
  const tail=cyl(sample,m,.145,.145,4,0,9,2);tail.rotation.z=Math.PI/2
  stock.push([sample,tail])
 }
 for(let i=0;i<6;i++){
  const tie=get('Precintos'+i)
  if(tie)stock.push([tie,tie.children[0]])
 }
 for(const [i,[o,tail]] of stock.entries()){
  const piece=box(room,tail.material,2.6,.27,.42,0,-100,0)
  piece.name='Recorte_'+i;piece.userData.interaction='grab';piece.userData.tip='Recorte · soltalo en la lata'
  scraps.push(piece)
 }
 function trimmed(i,yes){
  const [o,tail]=stock[i]
  if(i<3){tail.scale.y=yes?.02:1;tail.position.x=yes?.035:2}
  else{tail.scale.z=yes?.47:1;tail.position.z=yes?1.54:0}
 }
 function cut(ray,placed){
  const target=stock.find(([o])=>placed.has(o)&&ray.ray.distanceToPoint(world(o))<.023)
  if(!target)return false
  const i=stock.indexOf(target)
  if(state.cut.includes(i)){notify('Ya está cortado');return true}
  trimmed(i,true);state.cut.push(i)
  const p=room.worldToLocal(world(target[0]));scraps[i].position.set(p.x,.31,p.z+1.7)
  snap();notify('Corte hecho · llevá el recorte a la lata');return true
 }
 const probes=[get('Punta_roja'),get('Punta_negra')]
 get('Cable')?.removeFromParent();get('Cable001')?.removeFromParent()
 const indicator=get('Indicador')
 meter.updateWorldMatrix(true,true);dial.attach(indicator)
 get('Latiguillo')?.removeFromParent()
 const iron=get('iron'),cord=mesh(scene,new T.BufferGeometry(),black),prev=new V()
 function flex(){
  const p=iron.localToWorld(new V(0,13.8,0))
  if(p.equals(prev))return
  prev.copy(p)
  const q=iron.localToWorld(new V(0,16.8,0))
  const bend=p.clone().lerp(new V(.427,.038,-.126),.47)
  bend.z+=.036;bend.y=Math.max(.013,p.y*.44)
  const path=new T.CatmullRomCurve3([p,q,bend,new V(.43,.04,-.11),new V(.419,.034,-.128)])
  cord.geometry.dispose();cord.geometry=new T.TubeGeometry(path,24,.0018,7)
 }
 const leads=probes.map((o,i)=>{
  o.userData.tip=i?'Sonda negra':'Sonda roja'
  const line=mesh(scene,new T.BufferGeometry(),i?black:red)
  const jack=get(i?'Jack':'Jack001'),a=new V(),b=new V()
  return ()=>{
   const p=world(jack),q=world(o)
   if(a.equals(p)&&b.equals(q))return
   a.copy(p);b.copy(q)
   const mid=p.clone().lerp(q,.5);mid.z+=.048+i*.019;mid.y=.004
   const curve=new T.CatmullRomCurve3([p,p.clone().add(new V(0,.009,.025)),mid,q.clone().add(new V(.008,.004,.017)),q])
   line.geometry.dispose();line.geometry=new T.TubeGeometry(curve,22,.00135,6)
  }
 })
 function probe(o,hit){
  if(!probes.includes(o)||!hit)return false
  const v=new V(o===probes[0]?.46:-.46,1,.55).normalize()
  o.quaternion.setFromUnitVectors(new V(0,-1,0),v)
  o.position.copy(hit.point).addScaledVector(v,.1015*o.scale.y*100)
  return true
 }
 function restore(data={}){
  revision++
  Object.assign(state,{bit:-1,open:false,coated:false,feed:0,cut:[],discarded:[],lamp:false},data)
  select(state.bit);power();open(+state.open);feed(state.feed/3);jaws(1)
  scraps.forEach((o,i)=>{const active=state.cut.includes(i);trimmed(i,active)
   if(active&&data.locations?.[i])o.position.fromArray(data.locations[i]);else o.position.set(0,-100,0)})
 }
 restore()
 return {snap,wire,state,restore,data:()=>({...state,locations:scraps.map(o=>o.position.toArray())}),bits,select,rocker,lever,tilt,power,flux,tin,cutter,cut,tap,probe,probes,trays,scraps,update:()=>{flex();leads.forEach(fn=>fn())}}
}
