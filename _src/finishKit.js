import * as T from 'three'

export function finishKit({room,render,get,mesh,plate,black,steel,red,gold,yellow,driver,cutter,flux,kit}){
 const loader=new T.TextureLoader()
 function atlas(name){
  const map=loader.load(import.meta.env.BASE_URL+name+'15.webp',render)
  map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=8
  return [false,true].map(metal=>new T.MeshStandardMaterial({
   map,metalness:metal?.64:.03,roughness:metal?.31:.5,side:T.DoubleSide
  }))
 }
 const hand=atlas('hand'),stock=atlas('stock')
 // Cells 0–8 belong to the tools, 9–17 to the consumables.
 function paint(o,index,mode='wrap',rect=[0,0,1,1]){
  const cell=index%9
  const g=o.geometry=o.geometry.clone()
  g.computeBoundingBox()
  const {min,max}=g.boundingBox,p=g.attributes.position
  const uv=g.attributes.uv||new T.BufferAttribute(new Float32Array(p.count*2),2)
  const [left,top,right,bottom]=rect
  for(let i=0;i<p.count;i++){
   const x=(p.getX(i)-min.x)/(max.x-min.x||1)
   const y=(max.y-p.getY(i))/(max.y-min.y||1)
   const z=(p.getZ(i)-min.z)/(max.z-min.z||1)
   let u=uv.getX(i),v=1-uv.getY(i)
   if(mode==='face'){u=x;v=y}
   if(mode==='top'){u=x;v=z}
   if(mode==='handle')v=y
   if(mode==='radial'&&Math.abs(g.attributes.normal.getY(i))>.8){u=x;v=z}
   const edge=t=>.014+.972*T.MathUtils.clamp(t,0,1)
   uv.setXY(i,(cell%3+edge(left+u*(right-left)))/3,(Math.floor(cell/3)+edge(top+v*(bottom-top)))/3)
  }
  g.setAttribute('uv',uv)
  o.material=(index<9?hand:stock)[+[1,2,4,5,9,11,16].includes(index)]
  return o
 }
 const [handle,collar,shaft,socket]=driver.children
 paint(handle,0,'handle');paint(collar,3,'wrap',[.02,.1,.44,.18])
 paint(shaft,1);paint(socket,8,'wrap',[.2,.1,.8,.9])
 for(const {bit} of kit.bits){
  for(const part of bit.children)if(part.material===steel)paint(part,1,'wrap',[0,.31,1,.68])
 }
 get('kit_mesh').traverse(o=>{if(o.isMesh&&['Goma','Grafito'].includes(o.material.name))paint(o,8,'top')})
 for(const half of cutter.children.filter(o=>o.name==='Corte')){
  paint(half.children[0],2,'face',[.66,.18,.84,.83])
  paint(half.children[1],3,'face',[.09,.08,.38,.91])
 }
 paint(cutter.children.at(-1),4,'radial')
 for(const [i,probe] of kit.probes.entries()){
  paint(probe.children[0],6+i)
  paint(probe.children[3],1,'wrap',[0,.31,1,.68])
  paint(probe.children[4],16)
 }
 // Thin stamped arms, with separate ceramic tips on the insulated pair.
 for(const [i,name] of ['Pinza_fina','Pinza_dieléctrica'].entries()){
  const pair=get(name);pair.clear()
  for(const sign of [-1,1]){
   const arm=plate(pair,steel,[[0,-3.83],[.29,-3.77],[.76,3.28],[.64,3.98],[.43,3.98],[.38,3.25]].map(([x,y])=>[sign*x,y]),.22)
   arm.rotation.x=-Math.PI/2;arm.position.set(0,0,0)
   paint(arm,i?8:5,'face',i?[.45,.16,.49,.89]:[.46,.01,.54,.99])
   const tip=plate(pair,i?new T.MeshStandardMaterial({color:0xf8efda,roughness:.33}):steel,
    [[.43,3.96],[.64,3.96],[.47,4.63],[.18,5.14],[.13,5.1],[.3,4.54]].map(([x,y])=>[sign*x,y]),.12)
   tip.rotation.x=-Math.PI/2;tip.position.set(0,.02,0)
   if(!i)paint(tip,1,'face',[0,.31,1,.68])
  }
 }
 room.traverse(o=>{
  if(o.parent?.name!=='XT60')return
  if(o.material===yellow)paint(o,15,'face')
  if(o.material===gold)paint(o,16)
 })
 const cap=flux.children.find(o=>o.name==='Tapa')
 for(const o of cap.children)paint(o,o.geometry.type==='CircleGeometry'?12:14)
 for(const o of flux.children)if(o.geometry?.parameters?.height===.095)paint(o,13,'radial')
 function spool(parent,r,h,bottom,wick){
  parent.clear()
  const core=r*.256,lip=wick?.12:.29,N=28
  const side=(radius,depth,y,m)=>mesh(parent,new T.CylinderGeometry(radius,radius,depth,N,1,true),m,0,y,0)
  const annulus=(inner,outer,y,up=true)=>{
   const o=mesh(parent,new T.RingGeometry(inner,outer,N),black,0,y,0)
   o.rotation.x=(up?-1:1)*Math.PI/2
   return o
  }
  for(const y of [bottom+lip/2,bottom+h-lip/2])side(r,lip,y,black)
  annulus(core,r,bottom,false)
  annulus(r*.91,r,bottom+lip)
  annulus(r*.91,r,bottom+h-lip,false)
  side(core,h,bottom+h/2,black).scale.x=-1
  paint(side(r*.92,h-2*lip,bottom+h/2,steel),wick?11:9)
  paint(annulus(core,r,bottom+h),wick?17:10)
 }
 spool(kit.tin.children.find(o=>o.name==='Carrete'),2.37,4.65,.025,false)
 const wick=get('Malla_desoldante')
 spool(wick,1.98,.99,-.41,true)
 const tail=mesh(wick,new T.BoxGeometry(.25,.046,2.45),steel,1.83,-.35,1.26)
 tail.rotation.y=-.18;paint(tail,11,'top')
}
