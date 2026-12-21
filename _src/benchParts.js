import * as T from 'three'
const V=T.Vector3
const surface=color=>new T.MeshStandardMaterial({color,roughness:.5})
function box(x,y,z,w,h,d,color){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),surface(color))
 m.position.set(x,y,z);return [m]
}
export function straps(real){
 const ties=real.filter(b=>b.order===11)
 ties.forEach((b,i)=>{
  const motor=Math.floor(i/2),l=real.find(b=>b.lead?.id===3*motor+1).lead
  const p=l.from.clone().lerp(l.pad,i%2?.47:.25),angle=Math.atan2(l.pad.x-l.from.x,l.pad.z-l.from.z)
  const band=0x232730
  b.name='Precinto M'+(motor+1)+' · '+(i%2+1)+'/2'
  b.items=[...[-.008,.008].map(x=>box(x,.0066,0,.00065,.009,.0024,band)),
   ...[.00215,.0109].map(y=>box(0,y,0,.016,.0006,.0024,band)),
   box(.006,.012,0,.003,.002,.003,band),box(.011,.014,0,.01,.00055,.0023,band)]
  b.tail=b.items.at(-1)[0];b.tail.rotation.z=.31
  for(const [m] of b.items){m.position.applyAxisAngle(new V(0,1,0),angle);m.position.x+=p.x;m.position.z+=p.z;m.rotateOnWorldAxis(new V(0,1,0),angle)}
 })
}
export function terminals(){
 const list=[]
 for(const side of [-1,1]){
  const x=side*.018,z=-.112,label='XT60 '+(side<0?'macho':'hembra')
  const items=[box(x,.006,z,.017,.008,.012,0xf4ae16),box(x,.006,z-.005,.018,.009,.002,0xcb8212)]
  const pins=[],covers=[]
  for(const sign of [-1,1]){
   const u=x+sign*.004
   for(const [y,depth,r,col] of [[z-.008,.005,.002,side<0?0xe9b849:0x30261b],[z+.009,.007,.00175,0xe5ad42],[z+.02,.017,.00145,sign>0?0xbd2924:0x222228]]){
    const m=new T.Mesh(new T.CylinderGeometry(r,r,depth,12),surface(col));m.rotation.x=Math.PI/2;m.position.set(u,.006,y);items.push([m])
   }
   const dot=new T.Mesh(new T.SphereGeometry(.00155,12,8),surface(0xcacaca))
   dot.position.set(u,.0076,z+.011);dot.scale.y=.6
   pins.push({name:'Soldar '+label+(sign>0?' +':' −'),items:[[dot]],pin:true})
   const sleeve=new T.Mesh(new T.CylinderGeometry(.00215,.00215,.011,12),surface(sign>0?0x882223:0x17181a))
   sleeve.position.set(u,.006,z+.012);sleeve.rotation.x=Math.PI/2
   covers.push({name:'Aislar '+label+(sign>0?' +':' −'),supply:'Termocontraíbles',items:[[sleeve]]})
  }
  list.push({name:label,supply:'Conectores',items},...pins,...covers,{name:'Encintar '+label,supply:'Cintas',items:[box(x,.006,z+.021,.012,.0038,.005,0x303138)]})
 }
 return list.map(b=>({...b,aux:true,pin:!!b.pin}))
}
export function wrap(b,render){
 const start=performance.now(),pivot=b.mid.clone()
 pivot.y-=b.radius*.45
 function animate(t){
  const u=Math.max(0,1-(t-start)/850)
  b.part.scale.set(1+u*.35,1+u*.48,1+u*.1)
  b.part.rotation.z=.45*u
  b.part.position.copy(pivot).multiply(b.part.scale).applyQuaternion(b.part.quaternion).negate().add(pivot)
  render();if(u)requestAnimationFrame(animate)
 }
 requestAnimationFrame(animate)
}
export function scorch(){
 const c=document.createElement('canvas');c.width=c.height=128
 const ctx=c.getContext('2d'),img=ctx.createImageData(128,128)
 let seed=512
 const noise=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<16384;i++){
  const x=(i%128-64)/62,y=(Math.floor(i/128)-64)/62,a=Math.atan2(y,x)
  const r=Math.hypot(x,y)+.041*Math.sin(7*a)+.028*Math.sin(17*a)+.14*(noise()-.5)
  const k=noise()*19
  img.data.set([r<.38?24+k:100+k,r<.38?16+k:51+k,10+k,Math.max(0,Math.min(255,470*(.84-r)))*(r>.53?noise():1)],i*4)
 }
 ctx.putImageData(img,0,0)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}
