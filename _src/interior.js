import * as T from 'three'
export async function furnish(scene,asset){
 const loader=new T.TextureLoader()
 const [trees,plant,atlas,panels]=await Promise.all(['trees12','plant12','room13','furniture14'].map(n=>loader.loadAsync(import.meta.env.BASE_URL+n+'.webp')))
 for(const t of [trees,plant,atlas,panels]){t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4}
 const materials={
  Panels:new T.MeshStandardMaterial({map:panels,roughness:.54,metalness:.15,vertexColors:true}),
  Room:new T.MeshStandardMaterial({map:atlas,roughness:.66,vertexColors:true}),
  Metal:new T.MeshStandardMaterial({map:atlas,metalness:.73,roughness:.32,vertexColors:true}),
  botanical:new T.MeshStandardMaterial({map:plant,side:T.DoubleSide,roughness:.74,vertexColors:true}),
  'Exterior fresco':new T.MeshBasicMaterial({map:trees,side:T.DoubleSide,fog:false}),
  LED:new T.MeshBasicMaterial({color:0xffeacc})
 }
 const bounds=[]
 asset.scene.traverse(o=>{
  if(!o.isMesh)return
  o.geometry.computeBoundingBox()
  bounds.push([o,o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)])
  o.material=materials[o.material.name.slice(4)]
 })
 scene.add(asset.scene)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64)
 fade.addColorStop(0,'rgba(0,0,0,0.93)');fade.addColorStop(.52,'rgba(0,0,0,.54)');fade.addColorStop(1,'rgba(0,0,0,0)')
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
 const shade=new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(canvas),depthWrite:false})
 const spots=[[0,-.21,1.9,1.37],[-.39,.49,.61,.54],[-.94,.52,.84,2.53],[.96,-.1,.87,1.7],[.94,.64,.75,1.08]]
 for(const x of [-.51,.51])for(const z of [-.5,.14])spots.push([x,z,.21,.21])
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shade,spots.length)
 spots.forEach(([x,z,w,d],i)=>shadow.setMatrixAt(i,new T.Matrix4().makeScale(w,1,d).setPosition(x,-.759,z)))
 scene.add(shadow)
 const sky=new T.DirectionalLight(0xe0efff,1.35)
 sky.position.set(-2,1.35,1.2);scene.add(sky)
 const ceiling=new T.PointLight(0xffe1bb,.81,2.55)
 ceiling.position.set(0,.82,-.09);scene.add(ceiling)
 const strip=new T.PointLight(0xffaa54,.012,.53)
 strip.position.set(0,.039,-.306);scene.add(strip)
 const frustum=new T.Frustum(),matrix=new T.Matrix4()
 return camera=>{
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const [mesh,box] of bounds)mesh.visible=frustum.intersectsBox(box)
 }
}


