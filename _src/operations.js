import {expand} from './wiring.js'
import * as T from 'three'
export function islands(g){
 const p=g.attributes.position,ids=g.index?.array||Array.from({length:p.count},(_,i)=>i)
 const parent=new Map(),vertices=new Map()
 const root=i=>{while(parent.has(i))i=parent.get(i);return i}
 for(let i=0;i<ids.length;i++){
  const n=ids[i],key=[p.getX(n),p.getY(n),p.getZ(n)].map(x=>Math.round(x*1e5)).join()
  const face=Math.floor(i/3)
  if(vertices.has(key)){const a=root(face),b=root(vertices.get(key));if(a!==b)parent.set(b,a)}
  vertices.set(key,face)
 }
 const sets=new Map()
 for(let i=0;i<ids.length;i++){const key=root(Math.floor(i/3));if(!sets.has(key))sets.set(key,[]);sets.get(key).push(ids[i])}
 return [...sets.values()]
}

// Each operation retains the source transform. Cluster concentric pieces of a fastener.
function split(o){
 const g=o.geometry,p=g.attributes.position,sets=[]
 for(const ids of islands(g)){
  const box=new T.Box3()
  for(const id of ids)box.expandByPoint(new T.Vector3().fromBufferAttribute(p,id).applyMatrix4(o.matrixWorld))
  const c=box.getCenter(new T.Vector3())
  let part=sets.find(a=>Math.hypot(a.c.x-c.x,a.c.z-c.z)<.00065)
  if(!part){part={ids:[],c};sets.push(part)}
  part.ids.push(...ids)
 }
 return sets.map(a=>{
  const geo=new T.BufferGeometry()
  for(const key in g.attributes)geo.setAttribute(key,g.attributes[key])
  geo.setIndex(a.ids)
  return geo.toNonIndexed()
 })
}
export function operations(meshes){
 const groups=new Map()
 const rules=[
  [/^FrameInferior/,0,'Placa inferior'],[/^Wing/,1,'Brazo'],[/^RefuerzoAlar/,2,'Refuerzo'],
  [/^TornilloRefuerzo/,3,'Tornillo de refuerzo',5],[/^Tornillo2Wing/,4,'Tornillo de chasis',5],
  [/^SeparadorFrame/,5,'Separador de chasis'],[/^(vehicle#engine|CubreMotor|ink_Cubre)/,6,'Motor'],
  [/^TornillosMotor/,7,'Tornillo de motor',4],[/^ESC/,8,'Placa ESC'],[/^CablesMotor/,9,'Mazo de motor'],
  [/^Soldaduras/,10,'Contacto ESC'],[/^Precintos?Cables/,11,'Precinto'],[/^CableBateriaPlaca/,12,'Cable de alimentación'],
  [/^Separadores_Boards/,13,'Separador de placa'],[/^FC/,14,'Controladora'],[/^VTX/,15,'Placa de vídeo'],
  [/^TornilloDisipador/,16,'Tornillo de disipador',14],[/^Bridge/,17,'Puente'],[/^PlacaRF/,18,'Receptor'],
  [/^Precinto/,19,'Precinto de placa'],[/^CablePlaca/,20,'Cable de receptor'],[/^PortaAntenas/,21,'Portaantenas'],
  [/^Cable/,22,'Cable de antena'],[/^Antena/,23,'Antena'],[/^Gimball/,24,'Soporte de cámara'],
  [/^TornilloSoporte/,25,'Tornillo de soporte',5],[/^Camera/,26,'Cámara'],[/^Lens/,27,'Lente'],
  [/^TornilloAngulo/,28,'Tornillo lateral',13],[/^FrameSuperior/,29,'Cubierta superior'],
  [/^Apoyo/,30,'Protector de batería'],[/^Bateria/,31,'Batería 6S'],[/^Velcro/,32,'Correa'],
  [/^vehicle#prop/,33,'Hélice'],[/^Tuerca/,34,'Tuerca de hélice']
 ]
 for(const o of meshes){
  const id=o.name
  const [,order,label,bit]=/^Cable_Bateria/.test(id)?[null,31,'Batería 6S']:rules.find(([rx])=>rx.test(id))||[null,21,id]
  const pieces=/^(TornillosMotor|TornilloRefuerzo|Separadores_Boards|Soldaduras)/.test(id)?split(o):[o.geometry]
  for(const geometry of pieces){
   const m=new T.Mesh(geometry,o.material)
   o.matrixWorld.decompose(m.position,m.quaternion,m.scale)
   m.position.multiplyScalar(.51);m.position.y+=.0018*.49;m.scale.multiplyScalar(.51)
   const center=new T.Box3().setFromObject(m,true).getCenter(new T.Vector3())
   const quadrant=(center.x>0?'D':'I')+(center.z>0?'F':'P')
   const key=order===31?'pack':[6,33].includes(order)?order+quadrant:Symbol()
   if(!groups.has(key))groups.set(key,{order,label,bit,pin:order===10,items:[]})
   groups.get(key).items.push([m,o])
  }
 }
 const result=expand([...groups.values()])
 const counts={}
 for(const b of result){
  const n=counts[b.label]=(counts[b.label]||0)+1
  b.name=b.label+(result.some(x=>x!==b&&x.label===b.label)?' · '+n:'')
  b.requires=b.bit!==undefined?({4:'Hex 1,5 mm',5:'Hex 2 mm',13:'PH00',14:'PH0'})[b.bit]:b.pin?'Soldador':null
 }
 return result
}
