import * as T from 'three'

// Relative units for the workshop. A quick tap is a standard pulse.
export function evaluateJoint({level,dirt,dose,flux,ms,offset=0}){
 const heat=level*(1-.46*dirt)
 const burn=level>=4.6&&ms>1250||level>=3&&ms>3200
 const cold=heat<1.85||!flux
 const kind=burn?'burn':dose===1?'dry':cold?'cold':offset>.00165?'unstable':dose===3?'heavy':'good'
 return {kind,dose,residue:flux>1,dirty:dirt>=.55}
}
export function finishJoint(b,q){
 const bad=['cold','dry','burn','unstable'].includes(q?.kind)
 for(const [m] of b.items){
  m.material.color.setHex(q?.kind==='burn'?0x4c3227:bad?0x84888b:0xd3dce3)
  m.material.roughness=bad?.83:.18
  if(!m.userData.originalScale){
   m.userData.originalScale=m.scale.clone()
   m.userData.jointOffset=m.position.clone().sub(b.mid)
  }
  const factor=q?.dose===1?.59:q?.dose===3?1.36:1
  m.scale.copy(m.userData.originalScale).multiplyScalar(factor)
  m.position.copy(b.mid).addScaledVector(m.userData.jointOffset,factor)
 }
 if(!b.bead&&!b.aux){
  const bead=new T.Mesh(new T.SphereGeometry(.00127,16,10),b.items[0][0].material)
  bead.position.copy(b.mid);bead.position.y+=.00045
  b.part.add(bead);b.bead=bead
 }
 if(b.bead){
  const r=q?.dose===3?1.34:q?.dose===1?.52:1
  b.bead.scale.set(r,bad?.48*r:.77*r,r)
  b.bead.visible=q?.kind!=='open'
 }
 if(q?.residue&&!b.stain){
  const stain=new T.Mesh(new T.RingGeometry(.0011,.0024,19),new T.MeshBasicMaterial({color:0xad5313,transparent:true,opacity:.64,depthWrite:false,side:T.DoubleSide}))
  stain.position.copy(b.mid);stain.position.y+=.00014;stain.rotation.x=-Math.PI/2;stain.scale.x=1.25
  b.part.add(stain);b.stain=stain
 }
 if(b.stain)b.stain.visible=!!q?.residue
}
export function braid(scene,roll){
 const V=T.Vector3
 // A repeating diagonal weave keeps the copper strands visible in the close view.
 const tile=document.createElement('canvas');tile.width=tile.height=96
 const ctx=tile.getContext('2d'),pixels=ctx.createImageData(96,96)
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const a=(x+y)/12,b=(x-y)/12
  const over=(Math.floor(a)+Math.floor(b))&1
  const light=.47+.53*Math.pow(Math.abs(Math.sin(Math.PI*(over?a:b))),.65)
  pixels.data.set([246*light,225*light,198*light,255],4*(y*96+x))
 }
 ctx.putImageData(pixels,0,0)
 const weave=new T.CanvasTexture(tile);weave.wrapS=T.RepeatWrapping;weave.colorSpace=T.SRGBColorSpace;weave.anisotropy=4
 const ribbon=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({map:weave,color:0xd08044,metalness:.63,roughness:.4,side:T.DoubleSide}))
 const tip=new T.Mesh(new T.BoxGeometry(.0026,.00045,.003),new T.MeshStandardMaterial({color:0xf09b56,map:weave.clone(),metalness:.6}))
 scene.add(ribbon,tip)
 let path=''
 function update(end,used=false){
  ribbon.visible=tip.visible=!!end
  if(!end)return
  const from=roll.localToWorld(new V(1.6,-.35,2.46)),to=end.clone();to.y+=.0011
  tip.position.copy(to);tip.material.color.setHex(used?0xbabfc1:0xf09b56)
  const key=from.toArray().join()+':'+to.toArray().join()
  if(path===key)return
  path=key
  const mid=from.clone().lerp(to,.55);mid.y=Math.max(from.y,to.y)+.025
  const c=new T.CatmullRomCurve3([from,mid,to.clone().add(new V(-.006,.003,0)),to])
  const g=new T.PlaneGeometry(1,1,36,1),p=g.attributes.position
  for(let i=0;i<=36;i++){
   const v=c.getPointAt(i/36),n=c.getTangentAt(i/36).cross(new V(0,1,0)).normalize()
   for(const j of [0,1])p.setXYZ(i+37*j,v.x+n.x*(j-.5)*.00245,v.y,v.z+n.z*(j-.5)*.00245)
  }
  weave.repeat.x=c.getLength()/.00245
  g.computeVertexNormals();ribbon.geometry.dispose();ribbon.geometry=g
 }
 update(null)
 return update
}
