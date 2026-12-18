import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1})
const root=(await new GLTFLoader().parseAsync(new Uint8Array(fs.readFileSync('public/studio05.glb')).buffer,'')).scene
const box=new T.Box3().setFromObject(root,true)
root.position.sub(box.getCenter(new T.Vector3()));root.position.y=.0018-box.min.y;root.updateMatrixWorld(true)
const fmt=v=>v.toArray().map(n=>Math.round(n*510)).join(',')
const meshes=[]
root.traverse(o=>{if(o.isMesh)meshes.push(o)})
import {operations} from './operations.js'
const a=operations(meshes)
console.log(a.length,a.filter(x=>x.pin).length,a.filter(x=>x.bit!==undefined).length,a.filter(x=>x.order===21).map(x=>x.name),a.filter(x=>[6,33].includes(x.order)).map(x=>x.items.length))

