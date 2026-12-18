import * as T from 'three'
export function detailBench(room,render){
 const texture=new T.TextureLoader().load(import.meta.env.BASE_URL+'instruments14.webp',()=>render())
 texture.colorSpace=T.SRGBColorSpace
 texture.flipY=false
 texture.anisotropy=8
 const face=new T.MeshStandardMaterial({map:texture,roughness:.49,metalness:.12})
 const gloss=new T.MeshStandardMaterial({map:texture,roughness:.25,metalness:.08})
 const get=name=>room.getObjectByName(name)
 function set(g,i,u,v,t){
  const inset=x=>.018+.964*T.MathUtils.clamp(x,0,1)
  const row=Math.floor(t/3),edges=[0,418,798,1254]
  g.attributes.uv.setXY(i,(t%3+inset(u))/3,(edges[row]+(edges[row+1]-edges[row])*inset(v))/1254)
 }
 function plate(parent,t,w,h,x,y,z,top=false){
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
  for(let i=0;i<4;i++)set(g,i,uv.getX(i),1-uv.getY(i),t)
  const o=new T.Mesh(g,face)
  o.position.set(x,y,z)
  if(top)o.rotation.x=-Math.PI/2
  parent.add(o)
 }
 function unwrap(o,t,material=face){
  const g=o.geometry=o.geometry.clone()
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  const {position:p,normal:n}=g.attributes
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*p.count),2))
  for(let i=0;i<p.count;i++){
   const x=(p.getX(i)-min.x)/(max.x-min.x),y=(max.y-p.getY(i))/(max.y-min.y),z=(p.getZ(i)-min.z)/(max.z-min.z)
   const side=Math.abs(n.getX(i))>.7,up=Math.abs(n.getY(i))>.7
   set(g,i,side?z:x,up?z:y,t)
  }
  o.material=material
 }
 const meter=get('Multímetro'),station=get('Station')
 const markings=get('Serigrafía')
 // Only retain the legends below the dial, cropping the old dial out of the UVs.
 const strip=markings.geometry=markings.geometry.clone()
 const {position,uv}=strip.attributes
 for(let i=0;i<position.count;i++){
  if(position.getZ(i)<0){
   position.setZ(i,3.25)
   uv.setY(i,.5+3.25/12.21)
  }
 }
 unwrap(meter.children.find(o=>o.name.startsWith('Carcasa')),5)
 plate(meter,0,5.84,5.58,0,2.789,.445,true)
 plate(meter,4,6.3,2.98,0,2.80,-3.86,true)
 unwrap(get('Protector'),7)
 unwrap(get('Esponja'),8)
 const shell=get('Station_mesh')
 for(const o of [...shell.children]){
  if(o.material.name==='Marfil')o.removeFromParent()
  if(o.material.name==='Cavidad'){
   // Keep LCD recess, remove the raised ventilation strips.
   const g=o.geometry=o.geometry.clone(),p=g.attributes.position
   const indices=[]
   for(let i=0;i<g.index.count;i+=3){
    if(p.getY(g.index.getX(i))<5)indices.push(...g.index.array.slice(i,i+3))
   }
   g.setIndex(indices)
  }
  if(o.material.name==='Grafito')unwrap(o,5)
 }
 plate(station,2,5.35,5.92,-2.34,8.012,-1,true)
 plate(station,1,4.44,4.65,3.03,4.53,5.473)
 room.traverse(o=>{
  if(!o.isMesh)return
  if(o.parent.name.startsWith('drawer_')&&(o.material.name==='Grafito'||o.geometry.parameters?.depth===.32))unwrap(o,3,gloss)
  if(o.parent.name==='Perilla'&&o.geometry.type==='CylinderGeometry'){
   const g=o.geometry,uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)set(g,i,uv.getX(i),uv.getY(i),Math.abs(g.attributes.normal.getY(i))>.8?5:6)
   o.material=face
  }
 })
}
