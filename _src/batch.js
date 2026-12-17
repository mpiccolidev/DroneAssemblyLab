import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
// Batch the workbench by material. Keep individual objects on the picking layer.
export function batch(room,scene,arm){
 const sets=new Map(),updates=[]
 room.updateMatrixWorld(true)
 room.traverse(o=>{
  if(!o.isMesh||!o.visible)return
  let parent=o
  while(parent){if(parent===arm)return;parent=parent.parent}
  if(!sets.has(o.material))sets.set(o.material,[])
  sets.get(o.material).push(o)
 })
 for(const [m,objects] of sets){
  if(objects.length<2)continue
  const geometries=objects.map(o=>{
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
   if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   return g
  })
  const g=mergeGeometries(geometries)
  if(!g)continue
  const merged=new T.Mesh(g,m);merged.frustumCulled=false;merged.castShadow=true;merged.receiveShadow=true;scene.add(merged)
  let off=0
  objects.forEach((o,i)=>{
   const geo=geometries[i],start=off,prev=new T.Matrix4().multiplyScalar(0)
   off+=geo.attributes.position.count
   o.layers.set(2)
   updates.push(()=>{
    if(prev.equals(o.matrixWorld))return
    prev.copy(o.matrixWorld)
    const norm=new T.Matrix3().getNormalMatrix(prev),v=new T.Vector3()
    const {position:p,normal:n}=geo.attributes,a=g.attributes
    for(let j=0;j<p.count;j++){
     v.fromBufferAttribute(p,j).applyMatrix4(prev);a.position.setXYZ(start+j,v.x,v.y,v.z)
     v.fromBufferAttribute(n,j).applyNormalMatrix(norm);a.normal.setXYZ(start+j,v.x,v.y,v.z)
    }
    a.position.needsUpdate=true;a.normal.needsUpdate=true
   })
  })
 }
 return ()=>{scene.updateMatrixWorld(true);updates.forEach(update=>update())}
}
