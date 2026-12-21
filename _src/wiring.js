import {finishJoint} from './solder20.js'
import {say} from './voices.js'
import * as T from 'three'
const V=T.Vector3
const center=b=>new T.Box3().setFromObject(b.items[0][0],true).getCenter(new V())
const mesh=(g,color)=>new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.43}))
const tube=(a,b,r)=>new T.TubeGeometry(new T.LineCurve3(a,b),1,r,8)
// Cross sections in world space keep the wiring on the carbon, even on asymmetric arms.
function armPath(list,x,z){
 const corner=b=>{const p=center(b);return Math.sign(p.x)===x&&Math.sign(p.z)===z}
 const arm=list.find(b=>b.order===1&&corner(b)).items[0][0]
 const hub=center(list.find(b=>b.order===6&&corner(b)))
 arm.updateMatrixWorld(true)
 const {index,attributes:{position}}=arm.geometry
 const vertices=Array.from({length:position.count},(_,i)=>new V().fromBufferAttribute(position,i).applyMatrix4(arm.matrixWorld))
 const ids=index?.array||vertices.map((_,i)=>i)
 const top=Math.max(...vertices.map(p=>p.y)),bottom=Math.min(...vertices.map(p=>p.y))
 hub.y=top+.00076
 const axis=new V(-x*.81,0,-z*.59).normalize(),side=new V(axis.z,0,-axis.x)
 const along=vertices.map(v=>v.clone().sub(hub).dot(axis))
 function section(d){
  let min=Infinity,max=-Infinity
  for(let j=0;j<ids.length;j+=3)for(let k=0;k<3;k++){
   const a=ids[j+k],b=ids[j+(k+1)%3]
   if((along[a]<d)===(along[b]<d))continue
   const offset=vertices[a].clone().lerp(vertices[b],(d-along[a])/(along[b]-along[a])).sub(hub).dot(side)
   min=Math.min(min,offset);max=Math.max(max,offset)
  }
  return {p:hub.clone().addScaledVector(axis,d).addScaledVector(side,(min+max)/2),width:max-min}
 }
 const stations=[.014,.021,.030,.042,.051,.058].map(section)
 const tangent=stations[4].p.clone().sub(stations[0].p).normalize()
 const normal=new V(tangent.z,0,-tangent.x)
 return {stations,normal,top,bottom,hub}
}
export function route(l,end){
 if(l.arm){
  const {stations,normal,hub}=l.arm
  const lane=(l.id%3-1)*.00162*Math.sign(normal.z)
  const path=stations.map(({p})=>p.clone().addScaledVector(normal,lane))
  const bend=path.at(-1).clone().lerp(end,.55);bend.y=Math.max(end.y,.012)
  const curve=new T.CatmullRomCurve3([hub.clone().lerp(path[0],.62),...path,bend,end])
  if(end===l.pad)l.testPoint=curve.getPointAt(.84)
  return new T.TubeGeometry(curve,36,.00072,7)
 }
 const mid=l.from.clone().lerp(l.pad,.58)
 mid.y=.017
 const bend=mid.clone().lerp(end,.64);bend.y=.014
 const path=new T.CatmullRomCurve3([l.from,mid,bend,end])
 if(end===l.pad)l.testPoint=path.getPointAt(.87)
 return new T.TubeGeometry(path,24,.00135,9)
}
export function expand(list){
 const pins=list.filter(b=>b.pin).sort((a,b)=>(center(a).x>0)===(center(b).x>0)?center(a).z-center(b).z:center(a).x-center(b).x)
 // Dedicated power tongue attached to the rear edge of the ESC in studio05.
 const esc=list.find(b=>b.order===8)
 const tongue=mesh(new T.BoxGeometry(.014,.0012,.0058),0x19332f)
 tongue.position.set(-.0023,.0088,-.0119)
 esc.items.push([tongue])
 for(const sign of [1,-1]){
  const bead=mesh(new T.SphereGeometry(.0017,12,8),0xcdd6db)
  bead.position.set(-.0023+sign*.0033,.0101,-.0122);bead.scale.y=.55
  const terminal=mesh(new T.BoxGeometry(.0046,.00022,.0042),0xe6ad45)
  terminal.position.set(bead.position.x,.00951,bead.position.z)
  terminal.material.metalness=.55;esc.items.push([terminal])
  for(const angle of sign>0?[0,Math.PI/2]:[0]){
   const mark=mesh(new T.BoxGeometry(.00155,.0001,.00032),sign>0?0xff5241:0xf3f6f7)
   mark.position.set(bead.position.x+sign*.00275,.00949,bead.position.z)
   mark.rotation.y=angle;esc.items.push([mark])
  }
  pins.push({items:[[bead]],pin:true})
 }
 const out=list.filter(b=>![9,10,12].includes(b.order))
 const paths=[]
 pins.forEach((pin,id)=>{
  const pad=center(pin),power=id>=12,k=id%3-1,x=Math.sign(pad.x),z=pad.z>.005?1:-1
  const name=power?id===12?'BAT+':'BAT−':'M'+(1+Math.floor(id/3))+'·'+'ABC'[k+1]
  const from=power?new V(-.004+x*.002,.056,-.091):new V(x>0?.070:-.075,.011,(z>0?.086:-.075)+k*.002)
  const loose=pad.clone().add(power?new V(0,.005,-.025):new V(x*.023,.005,z*.018+k*.002))
  const lead={pad,from,loose,name,id,color:power?id===12?0xc62c21:0x16171c:[0x294051,0x34343a,0x584232][k+1]}
  if(!power)lead.arm=paths[Math.floor(id/3)]??=armPath(list,x,z)
  const wire=mesh(route(lead,pad),lead.color)
  const order=power?12:9
  out.push({label:'Separar · '+name,order,lead,items:[[wire]],pin:false})
  out.push({...pin,label:'Soldar · '+name,order,lead})
 })
 out.push({order:12.5,label:'Tester · Verificar ESC',check:true,items:[]})
 return out.sort((a,b)=>a.order-b.order)
}
export function wiring(group,steps,commit,finish){
 const wires=steps.filter(b=>b.lead&&!b.pin),pins=steps.filter(b=>b.lead&&b.pin)
 const lines=wires.map(b=>b.lead),checkpoint=steps.findIndex(b=>b.check)
 const pairs=lines.flatMap(({id})=>id===12?[[12,13]]:id<12&&id%3!==2?[[id,id+1]]:[])
 const trials=[...lines.map(({id})=>[id,id+14]),...pairs.map(([a,b])=>[a+14,b+14])]
 const name=i=>lines[i%14].name+(i<14?' cable':' pad')
 const overlay=new T.Group();group.add(overlay)
 for(const l of lines){
  const pad=mesh(new T.CylinderGeometry(.00125,.00125,.00045,12),0xe2ad53)
  pad.position.copy(l.pad);overlay.add(pad)
  l.tail=mesh(route(l,l.loose),l.color)
  l.tip=mesh(new T.SphereGeometry(.00125,10,6),0xedab63)
  l.tip.position.copy(l.loose);overlay.add(l.tail,l.tip)
 }
 const links=pairs.map(([a,b])=>{
  const m=mesh(tube(lines[a].pad,lines[b].pad,.00105),0xd1d9e1)
  overlay.add(m);return m
 })
 let quality={},repair=null,cooling=null
 const failed=id=>['dry','cold','unstable','burn','open'].includes(quality[id]?.kind)
 const installed=id=>index>steps.indexOf(pins[id])
 const available=()=>active&&repair===null&&pins.some((_,id)=>installed(id))
 function invalidate(ids){
  passed=passed.filter(i=>!trials[i].some(n=>ids.includes(n%14)))
  reset()
 }
 function locate(ray){
  if(!available())return
  let result,best=.003
  for(const i of faults){
   const point=lines[pairs[i][0]].pad.clone().lerp(lines[pairs[i][1]].pad,.5)
   const d=ray.ray.distanceToPoint(point)
   if(d<best){best=d;result={point,pair:i}}
  }
  for(const [id,l] of lines.entries()){
   if(!installed(id))continue
   const d=ray.ray.distanceToPoint(l.pad)
   if(d<best){best=d;result={point:l.pad.clone(),id}}
  }
  return result
 }
 let faults=[],passed=[],index=0,active=false,meter,points=[null,null],reading=''
 const box=document.createElement('aside')
 box.id='diagnosis';box.hidden=true;document.body.append(box)
 box.innerHTML='<div><strong>ESC · SIM</strong> <button id="testMode">Continuidad</button> <span></span></div><output></output><div id="samples"></div><button id="wick">Retirar puente con malla</button>'
 const output=box.querySelector('output'),wick=box.querySelector('#wick'),samples=box.querySelector('#samples')
 const ready=()=>passed.length===trials.length&&!faults.length&&repair===null&&!lines.some(l=>failed(l.id))
 const mode=()=>meter?.mode()===2
 const pos=n=>n<14?lines[n].testPoint:lines[n-14].pad
 const rings=[0xff4331,0xf0faff].map((color,i)=>{
  const m=new T.Mesh(new T.RingGeometry(.00145,.0019,28),new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide}))
  m.rotation.x=-Math.PI/2;m.renderOrder=20+i;overlay.add(m);return m
 })
 function draw(){
  box.hidden=!active
  rings.forEach(m=>m.visible=false)
  if(!active)return
  box.querySelector('span').textContent=passed.length+' / '+trials.length
  const next=repair!==null?trials[repair]:index<checkpoint?trials[steps[index].lead?.id??0]:trials.find((_,i)=>!passed.includes(i))
  const task=trials.indexOf(next),guided=index===checkpoint&&repair===null&&next
  const phase=task<14?'Continuidad · '+(task+1)+'/14':'Aislamiento · '+(task-13)+'/9'
  const goal=task<14?'Esperado · continuidad':'Esperado · OL (sin conexión)'
  const title=repair!==null?'Resoldar '+lines[repair].name:index<checkpoint?'Prueba opcional · '+name(next[0]):next?phase+' · '+name(next[0]).split(' ')[0]:'Verificado'
  const bad=/CORTO|insuficiente|alta|Intermitente|dañado/.test(reading)
  const first=next&&points[0]===next[0]
  const instruction=!mode()?'Tocá Continuidad para empezar':bad?(reading==='CORTO'?'Usá malla entre los dos pads':'Usá malla sobre la gota y resoldá'):first?'2 · Tocá Negra o mové la punta al aro blanco':'1 · Tocá Roja o mové la punta al aro rojo'
  output.textContent=[title,guided?goal:'',mode()?reading:'',guided?instruction:mode()?'':'Activá continuidad'].filter(Boolean).join('\n')
  samples.replaceChildren()
  if(mode()&&next&&repair===null)for(const [i,n] of next.entries()){
   const b=document.createElement('button')
   b.textContent=(points[i]===n?'✓ ':'')+(i?'Negra · ':'Roja · ')+name(n)
   if(guided){
    rings[i].visible=points[i]!==n
    rings[i].position.copy(pos(n))
    if(i===Number(first))b.style.outline='1px solid #baff58'
   }
   b.onclick=()=>{meter.place(i,pos(n));probe(i,n);commit()}
   samples.append(b)
  }
  wick.hidden=!available()
 }
 function reset(){points=[null,null];reading='';draw()}
 box.querySelector('#testMode').onclick=()=>{meter.enable();reset();commit()}
 function probe(i,n){
  if(!active||!mode())return
  points[i]=n??null
  if(points.includes(null)){reading=n==null?'Sin contacto':name(n);meter.read('—');draw();return}
  const [a,b]=points
  const edges=lines.filter(l=>installed(l.id)&&!failed(l.id)).map(l=>[l.id,l.id+14])
  for(const f of faults)edges.push(pairs[f].map(x=>x+14))
  const net=new Set([a])
  for(const v of net)for(const [x,y] of edges){if(v===x)net.add(y);if(v===y)net.add(x)}
  const closed=net.has(b),short=closed&&a%14!==b%14
  const defect=a%14===b%14&&a!==b&&installed(a%14)&&failed(a%14)?quality[a%14]:null
  reading=defect?({burn:'Pad dañado',dry:'OL · Unión insuficiente',unstable:'Intermitente · 0 Ω ↔ OL',cold:'Resistencia alta · Unión fría',open:'Sin estaño'})[defect.kind]:short?'CORTO':closed?'Continuidad':'OL · Abierto'
  meter.read(defect?(defect.kind==='unstable'?'0 / OL':defect.kind==='cold'?'HIGH':'OL'):short?'SHORT':closed?'0.0 Ω':'OL',closed)
  const task=trials.findIndex(([x,y])=>a===x&&b===y||a===y&&b===x)
  if(index===checkpoint&&task>=0&&!passed.includes(task)&&closed===(task<14)){
   passed.push(task);points=[null,null];reading='✓ '+reading
  }
  if(ready()&&index===checkpoint){meter.release();finish();say('v20_passed');return}
  draw()
  if(defect)say('v20_'+defect.kind)
  else if(short)say('corto')
  else if(!closed&&task>=0&&task<14)say('abierto')
 }

 return {
  available,locate,
  get cooling(){return active&&cooling&&cooling.until>performance.now()?cooling.id:null},
  get repair(){return repair===null?null:pins[repair]},
  get active(){return active},
  remove(hit){
   if(!available())return false
   if(hit.pair!==undefined){
    if(!faults.includes(hit.pair))return false
    faults=faults.filter(i=>i!==hit.pair);links[hit.pair].visible=false
    invalidate(pairs[hit.pair])
   }else{
    const id=hit.id
    if(!installed(id))return false
    repair=id;quality[id]={kind:'open'};cooling=null
    invalidate([id])
   }
   meter.read('RETEST');return true
  },
  record(b,q,bridge){
   const id=b.lead.id
   quality[id]=q;repair=null
   if(q.dose===3&&bridge<0)bridge=pairs.findIndex(pair=>pair.includes(id)&&pair.every(k=>installed(k)||k===id))
   if(bridge>=0&&!faults.includes(bridge))faults.push(bridge)
   invalidate(bridge>=0?pairs[bridge]:[id])
   cooling={id,until:performance.now()+1700}
   return bridge>=0
  },
  hot(ray){
   if(!active||!cooling||performance.now()>cooling.until)return null
   const id=cooling.id
   if(!installed(id))return null
   const l=lines[id],end=l.pad.clone().lerp(l.from,.09)
   return ray.intersectObject(wires[id].part,true).length||ray.ray.distanceToPoint(end)<.002||ray.ray.distanceToPoint(l.pad)<.0015?l:null
  },
  disturb(l){
   if(cooling?.id!==l.id||performance.now()>cooling.until)return
   const q=quality[l.id]
   if(q&&!failed(l.id)){q.kind='unstable';invalidate([l.id]);say('v20_move')}
   cooling=null
  },
  next:()=>trials.findIndex((_,i)=>!passed.includes(i)),
  connect(m){meter=m},reset,probe,ready,checkpoint,
  hit(ray){
   if(!active||!mode())return
   let best=.0022,result
   for(let n=0;n<28;n++){
    const point=pos(n),d=ray.ray.distanceToPoint(point)
    if(d<best){best=d;result={point:point.clone(),terminal:n}}
   }
   return result
  },
  bridge(b,ray){
   const id=b.lead.id
   return pairs.findIndex(pair=>pair.includes(id)&&pair.some(j=>j!==id&&ray.ray.distanceToPoint(lines[j].pad)<.00125))
  },
  move(l,offset){
   l.tip.position.copy(l.pad).add(offset)
   l.tail.geometry.dispose();l.tail.geometry=route(l,l.tip.position)
  },
  show(i,hard,visible){
   if(!hard||!visible||i!==index&&i!==index+1)cooling=null
   pins.forEach((b,j)=>finishJoint(b,quality[j]))
   const changed=index!==i||!hard||!visible
   index=i;overlay.visible=hard&&i>=steps.indexOf(wires[0])
   active=visible&&overlay.visible&&i<=checkpoint
   for(const [j,l] of lines.entries()){
    const k=steps.indexOf(wires[j])
    l.tail.visible=l.tip.visible=i<=k&&i>=steps.indexOf(wires[j-j%3])
    if(i===k)this.move(l,l.loose.clone().sub(l.pad))
   }
   links.forEach((m,j)=>m.visible=faults.includes(j))
   if(changed){if(points.some(n=>n!==null))meter?.release();reset()}else draw()
  },
  data:()=>({faults,passed,quality,repair}),
  restore(d){cooling=null;quality=d?.quality||{};repair=d?.repair??null;points=[null,null];reading='';faults=d?.faults||[];passed=d?.passed||[]}
 }
}
