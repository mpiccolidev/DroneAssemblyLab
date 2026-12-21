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
  return new T.TubeGeometry(new T.CatmullRomCurve3([hub.clone().lerp(path[0],.62),...path,bend,end]),36,.00072,7)
 }
 const mid=l.from.clone().lerp(l.pad,.58)
 mid.y=.009
 const bend=mid.clone().lerp(end,.64);bend.y=.014
 return new T.TubeGeometry(new T.CatmullRomCurve3([l.from,mid,bend,end]),18,l.id<12?.00072:.00135,7)
}
export function expand(list){
 const pins=list.filter(b=>b.pin).sort((a,b)=>(center(a).x>0)===(center(b).x>0)?center(a).z-center(b).z:center(a).x-center(b).x)
 for(const sign of [1,-1]){
  const bead=mesh(new T.SphereGeometry(.0017,12,8),0xcdd6db)
  bead.position.set(sign*.005,.011,-.009);bead.scale.y=.55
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
 let faults=[],passed=[],index=0,active=false,meter,points=[null,null],reading=''
 const box=document.createElement('aside')
 box.id='diagnosis';box.hidden=true;document.body.append(box)
 box.innerHTML='<div><strong>ESC · SIM</strong> <button id="testMode">Continuidad</button> <span></span></div><output></output><div id="samples"></div><button id="wick">Retirar puente con malla</button>'
 const output=box.querySelector('output'),wick=box.querySelector('#wick'),samples=box.querySelector('#samples')
 const ready=()=>passed.length===trials.length&&!faults.length
 const mode=()=>meter?.mode()===2
 function draw(){
  box.hidden=!active
  if(!active)return
  box.querySelector('span').textContent=passed.length+' / '+trials.length
  const next=index<checkpoint?trials[steps[index].lead?.id??0]:trials.find((_,i)=>!passed.includes(i))
  const title=index<checkpoint?'Prueba opcional · '+name(next[0]):next?'Medí '+next.map(name).join(' ↔ '):'Verificado'
  output.textContent=(mode()?reading||'Puntas libres':'Activá continuidad')+'\n'+title
  samples.replaceChildren()
  if(mode()&&next)for(const [i,n] of next.entries()){
   const b=document.createElement('button')
   b.textContent=(i?'● Negra · ':'● Roja · ')+name(n)
   b.onclick=()=>{meter.place(i,pos(n));probe(i,n);commit()}
   samples.append(b)
  }
  wick.hidden=!faults.length||!reading.startsWith('CORTO')
 }
 function reset(){points=[null,null];reading='';draw()}
 box.querySelector('#testMode').onclick=()=>{meter.enable();reset();commit()}
 wick.onclick=()=>{
  const bad=faults.find(i=>pairs[i].includes(points[0]%14))
  if(bad===undefined)return
  faults=faults.filter(i=>i!==bad);links[bad].visible=false
  passed=[];reset();meter.read('RETEST');commit()
 }
 function probe(i,n){
  if(!active||!mode())return
  points[i]=n??null
  if(points.includes(null)){reading=n==null?'Sin contacto':name(n);meter.read('—');draw();return}
  const [a,b]=points
  const edges=lines.filter(l=>steps.indexOf(pins[l.id])<index).map(l=>[l.id,l.id+14])
  for(const f of faults)edges.push(pairs[f].map(x=>x+14))
  const net=new Set([a])
  for(const v of net)for(const [x,y] of edges){if(v===x)net.add(y);if(v===y)net.add(x)}
  const closed=net.has(b),short=closed&&a%14!==b%14
  reading=short?'CORTO':closed?'Continuidad':'OL · Abierto'
  meter.read(short?'SHORT':closed?'0.0 Ω':'OL',closed)
  const task=trials.findIndex(([x,y])=>a===x&&b===y||a===y&&b===x)
  if(index===checkpoint&&task>=0&&!passed.includes(task)&&closed===(task<14))passed.push(task)
  if(ready()&&index===checkpoint){meter.release();finish();return}
  draw()
  if(short)say('corto')
  else if(!closed&&task>=0&&task<14)say('abierto')
 }
 const pos=n=>n<14?lines[n].from:lines[n-14].pad
 return {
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
  fault(i){if(i>=0&&!faults.includes(i)){faults.push(i);passed=[]}},
  move(l,offset){
   l.tip.position.copy(l.pad).add(offset)
   l.tail.geometry.dispose();l.tail.geometry=route(l,l.tip.position)
  },
  show(i,hard,visible){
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
  data:()=>({faults,passed}),
  restore(d){points=[null,null];reading='';faults=d?.faults||[];passed=d?.passed||[]}
 }
}
