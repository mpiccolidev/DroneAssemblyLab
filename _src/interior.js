import * as T from 'three'
export async function furnish(scene,asset){
 const loader=new T.TextureLoader()
 const [trees,plant,atlas,metal]=await Promise.all(['trees12','plant12','surfaces12','tools08'].map(n=>loader.loadAsync(import.meta.env.BASE_URL+n+'.webp')))
 for(const t of [trees,plant,atlas,metal]){t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4}
 const palette={'Junta':0x161719,'Azul mineral':0xffffff,'Cal':0xffffff,'Hormigón':0xb9b6b3,'Esmalte grafito':0x3a3d40,'Zinc':0x848783,'Acero satinado':0xc8ced0,'Cajas':0x5b6166,'Papel':0xeee3d5,'Kraft':0xb98958,'Chapa petróleo':0x285261,'ABS':0xdf4013,'Vinilo negro':0x252426,'botanical':0xffffff}
 const cells=['Cal','Azul mineral','Hormigón']
 const prepared=new Set(),bounds=[]
 asset.scene.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,n=m.name.replace(/^V12 /,'')
  o.receiveShadow=true
  o.geometry.computeBoundingBox()
  bounds.push([o,o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)])
  if(prepared.has(m))return
  if(!['Exterior fresco','Opal'].includes(n)&&!n.startsWith('Ámbar'))prepared.add(m)
  m.color.set(palette[n]??(n.startsWith('Hoja')?0x455727:0x777777))
  if(n==='Exterior fresco'){o.material=new T.MeshBasicMaterial({map:trees,side:T.DoubleSide,fog:false});return}
  if(n==='Opal'||n.startsWith('Ámbar')){o.material=new T.MeshBasicMaterial({color:n==='Opal'?0xfff5df:0xffc079});return}
  if(n==='botanical')m.map=plant
  const i=cells.indexOf(n)
  if(i!==-1){
   m.map=atlas.clone();m.map.offset.set(.008+(i%2)*.5,.008+Math.floor(i/2)*.5);m.map.repeat.set(.484,.484);m.map.needsUpdate=true
   m.bumpMap=m.map;m.bumpScale=.0006
  }else if(['Acero satinado','Esmalte grafito','Vinilo negro','ABS','Zinc'].includes(n)){
   const brushed=n==='Acero satinado'||n==='Zinc'
   m.bumpMap=metal.clone();m.bumpMap.offset.y=brushed?.008:.508;m.bumpMap.repeat.y=.48;m.bumpMap.needsUpdate=true;m.bumpScale=.00013
  }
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

