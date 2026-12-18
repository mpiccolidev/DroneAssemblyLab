import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1240,height:760}})
const errors=[]
p.on('pageerror',e=>{console.log(e);errors.push(e)})
for(const file of ['lab','puzzle','workshop']){
 await p.route('**/'+file+'.js*',async route=>{
 const response=await route.fetch()
 const body=(await response.text()).replace('changed()\n\n$(\'#msg\').hidden=true','window.labTest={game,c,ws,restore,commit};changed()\n\n$(\'#msg\').hidden=true').replace('const current=()=>all[index]','const current=()=>all[index];window.stepTest=current').replace('const tools=[],drawers=[]','window.kitTest={kit,u};const tools=[],drawers=[]')
 await route.fulfill({response,body})
 })
}
const wait=t=>p.waitForTimeout(t),snap=async n=>{await wait(400);await p.screenshot({path:'art/V17/'+n+'.jpg',quality:92})}
const click=s=>p.click(s), state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.04')))
await p.goto('http://localhost:5217/taller.html')
await p.waitForSelector('#msg',{state:'hidden',timeout:60000})
await p.waitForLoadState('networkidle')
await click('#build');await click('#fit');await click('#difficulty')
assert.equal((await state()).progress,0);await click('#charge');await snap('real')
await click('#screenView');await snap('manual');await click('#reset')
await click('#difficulty');assert.equal((await state()).progress,1);await click('#difficulty')
console.log('test interfaces',await p.evaluate(()=>[!!window.labTest,!!window.stepTest,!!window.kitTest]))
const coords=()=>p.evaluate(()=>{
 const b=window.stepTest(),cam=window.labTest.c
 const project=v=>{const p=v.clone().project(cam);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}
 return {start:project(b.mid.clone().add(b.start)),end:project(b.mid),name:b.name,bit:b.bit,pin:b.pin}
})
await p.evaluate(()=>{const {game,commit}=labTest;game.restore(56,game.device());commit()})
const at=(n,y=0,x=0,z=0)=>p.evaluate(([n,x,y,z])=>{
 const {u,kit}=kitTest
 const o=kit[n]||labTest.ws.tools.find(o=>o.name===n)||u.head.parent.getObjectByName(n)
 const a=o.localToWorld(o.position.clone().set(x,y,z)).project(labTest.c)
 return [(a.x+1)*620,(1-a.y)*380]
},[n,x,y,z])
const drag=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:5});await p.mouse.up();await wait(250)}
const tap=async a=>{await p.mouse.click(...a);await wait(420)}
const read=async()=>{const w=(await state()).workshop;console.log(w.precision.open,w.precision.feed,w.precision.coated,w.controls.heat,w.taken.map(a=>a[0]),await p.locator('#practice span').innerText())}
await tap(await at('Perilla',0,0,.21))
await tap(await at('flux',3))
await tap(await at('tin',4.6,1))
await read()
await drag(await at('tin',4.6,1),[680,520])
await read()
await drag(await at('iron',9),await at('flux',1.8))
await read()
await click('#focusPart');await wait(350)
await snap('zoom')
await click('#useTool');await tap((await coords()).end)
await read()
assert.equal((await state()).progress,57)
assert.equal(errors.length,0)
}finally{await browser.close()}
