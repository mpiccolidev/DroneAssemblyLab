import * as T from 'three'

export function finishEquipment({room,get,mesh,fan,rotor,bars,render}){
 const loader=new T.TextureLoader()
 const materials=['light','metal'].flatMap(name=>{
  const map=loader.load(import.meta.env.BASE_URL+name+'16.webp',()=>render(false))
  map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4
  return [false,true].map(metal=>new T.MeshStandardMaterial({map,metalness:metal?.57:.11,roughness:metal?.34:.49,side:T.DoubleSide}))
 })
 function surface(o,tile,projection='front',crop=[0,0,1,1]){
  const g=o.geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  g.computeBoundingBox()
  const p=g.attributes.position,{min,max}=g.boundingBox
  const uv=new T.BufferAttribute(new Float32Array(2*p.count),2)
  const [l,t,r,b]=crop
  for(let j=0;j<p.count;j+=3){
   const angles=[0,1,2].map(k=>Math.atan2(p.getX(j+k),p.getZ(j+k))/(2*Math.PI)+.5)
   const seam=Math.max(...angles)-Math.min(...angles)>.5
   for(let k=0;k<3;k++){
    const i=j+k
    const x=(p.getX(i)-min.x)/(max.x-min.x||1)
    const y=(max.y-p.getY(i))/(max.y-min.y||1)
    const z=(p.getZ(i)-min.z)/(max.z-min.z||1)
    let u=x,v=y
    if(projection==='top')v=z
    if(projection==='round')u=angles[k]+(seam&&angles[k]<.5?1:0)
    if(projection==='side')u=z
    if(projection==='panel'){
     u=x*7-Math.floor([0,1,2].reduce((s,a)=>s+p.getX(j+a),0)/3/110*7+3.5)
     v=z*4-Math.floor([0,1,2].reduce((s,a)=>s+p.getZ(j+a),0)/3/54*4+2)
    }
    const inset=a=>.012+.976*T.MathUtils.clamp(a,0,1)
    uv.setXY(i,(tile%3+inset(l+(r-l)*u))/3,(Math.floor(tile%9/3)+inset(t+(b-t)*v))/3)
   }
  }
  g.setAttribute('uv',uv)
  o.material=materials[(tile>=9?2:0)+Number([1,2,9,11,13,14,15,16].includes(tile))]
  return o
 }
 function parts(parent,assignments){
  parent.traverse(o=>{
   const spec=assignments[o.material?.name]
   if(spec)surface(o,...spec)
  })
 }
 parts(get('lamp_head_mesh'),{'Acero pavonado':[0,'round'],'Acero':[1,'round']})
 for(const bar of bars)surface(bar,5,'round')
 for(const n of ['Pivote002','Pivote003'])surface(get(n),2,'top')
 // Keep the existing diffuser and optical render target independent of the enamel.
 const lens=get('Lente_y_LED')
 surface(lens.children.find(o=>o.name.startsWith('Carcasa')),3,'top',[.02,.18,.12,.81])
 for(const n of ['Aro_superior','Aro_inferior']){
  const band=surface(get(n),4,'top')
  band.material=band.material.clone()
  band.material.emissiveMap=band.material.map
  band.material.emissive.setHex(0xfff2db)
  band.material.emissiveIntensity=.38
 }
 surface(get('Base_lupa'),5,'top')
 const panel=get('Patrón_único')
 panel.geometry=new T.PlaneGeometry(110,54,7,4).rotateX(-Math.PI/2)
 surface(panel,17,'panel',[.034,.014,.995,.975])
 room.traverse(o=>{
  if(!o.name.startsWith('Llave')||o.userData.interaction!=='grab')return
  const [body,stamp]=o.children
  surface(body,15)
  stamp.scale.x=2.55
  stamp.scale.y=.29
  surface(stamp,16,'front',[.30,0,.70,1])
 })
 parts(get('Extractor_4_pulgadas_mesh'),{'Acero pavonado':[5,'top'],'Goma':[5,'top'],'Acero':[1,'top']})
 function face(parent,g,tile,x,y,z){
  return surface(mesh(parent,g,materials[0],x,y,z),tile)
 }
 face(fan,new T.PlaneGeometry(11.44,11.44),7,0,0,1.661)
 face(fan,new T.CircleGeometry(5.02,36),6,0,0,1.671)
 face(fan,new T.CircleGeometry(1.51,32),8,0,0,2.435)
 rotor.position.z=1.79
 const charger=get('Cargador_balanceador')
 parts(get('Cargador_balanceador_mesh'),{'Acero pavonado':[11,'front',[.02,.37,.98,.59]],'Grafito':[11,'side']})
 const vent=charger.children.find(o=>o.name.startsWith('Ventilación'))
 vent.geometry=new T.PlaneGeometry(11.15,8.54).rotateX(-Math.PI/2)
 surface(vent,9,'top')
 for(const sign of [-1,1]){
  const side=face(charger,new T.PlaneGeometry(6.77,3.65),10,sign*5.92,2.51,0)
  side.rotation.y=sign*Math.PI/2
 }
 parts(get('iron_mesh'),{'Goma':[12,'round'],'Acero':[13,'round'],'Acero pavonado':[5,'round']})
 surface(get('iron_socket_mesh'),14,'round')
}
