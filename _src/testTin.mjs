import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.argv[2]||'chrome'})
try{
const p=await browser.newPage({viewport:{width:1240,height:760}})
const errors=[];p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,450))})
p.on('pageerror',e=>{console.log(e);errors.push(e)})
for(const file of ['lab','puzzle','workshop']){
 await p.route('**/'+file+'.js*',async route=>{
 const response=await route.fetch()
 const body=(await response.text()).replace('const canvas=r.domElement','window.labTest={game,c,ws,restore,commit};const canvas=r.domElement').replace('r.render(s,c);frames++', "r.render(s,c);if(window.observeSmoke)window.observeSmoke(s,r);frames++").replace('game=puzzle(', 'window.labTest={c,restore,commit};game=puzzle(').replace('changed()\n\n$(\'#msg\').hidden=true','window.labTest={game,c,ws,restore,commit};changed()\n\n$(\'#msg\').hidden=true').replace('const current=()=>preparing()?aux[prep]:all[index]','const current=()=>preparing()?aux[prep]:all[index];window.stepTest=current;window.steps=()=>real').replace('const tools=[],drawers=[]','window.kitTest={kit,u,room};const tools=[],drawers=[]')
 await route.fulfill({response,body})
 })
}
const wait=t=>p.waitForTimeout(t),snap=async n=>{await wait(400);await p.screenshot({path:'art/V20/'+n+'.jpg',quality:92})}
const click=s=>p.click(s), state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.05')))
await p.goto('http://localhost:5217/taller.html')
await p.waitForSelector('#msg',{state:'hidden',timeout:120000})
await p.mouse.move(300,300)
await p.evaluate(()=>{for(const s of ['build','fit','difficulty'])document.getElementById(s).click()})

await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('dal.studio.05'));d.progress=53;labTest.restore(JSON.stringify(d));labTest.commit()})
await snap('tin0')
const points=await p.evaluate(()=>{
 const {kit,room}=kitTest,{c}=labTest
 function pos(o,x=0,y=0,z=0){const pt=o.localToWorld(c.position.clone().set(x,y,z)).project(c);return [(pt.x+1)*innerWidth/2,(1-pt.y)*innerHeight/2]}
 const pt=stepTest().mid.clone().project(c)
 return {pin:[(pt.x+1)*innerWidth/2,(1-pt.y)*innerHeight/2],tin:pos(kit.tin,1.55,2.6),flux:pos(kit.flux,0,2),heat:pos(room.getObjectByName('Perilla')),iron:pos(room.getObjectByName('iron'))}
})
console.log(points)
const tap=async a=>{await p.mouse.click(...points[a]);await wait(260)}
const drag=async(a,b)=>{await p.mouse.move(...points[a]);await p.mouse.down();await p.mouse.move(...points[b],{steps:12});await p.mouse.up();await wait(300)}
await drag('tin','pin')
assert.ok((await state()).workshop.selectedPin)
await snap('tin1')
await click('#takeTin');await wait(300);await click('#takeTin');await wait(300);await tap('pin')
assert.ok((await state()).workshop.selectedPin)
await tap('heat');await tap('heat');await tap('heat');await tap('flux')
await wait(750)
await click('#useTool');await tap('flux')
const w=(await state()).workshop;console.log(w.controls,w.precision.open,w.precision.coated,w.taken.map(o=>o[0]))
await p.evaluate(()=>{
 window.samplesSmoke=[]
 window.observeSmoke=(s,r)=>{
  const cloud=s.getObjectByName('Vapor de soldadura')
  const n=cloud.geometry.drawRange.count
  if(!Number.isFinite(n))return
  const peak=Math.max(...cloud.geometry.attributes.density.array.slice(0,n),0)
  window.samplesSmoke.push([n,peak])
  if(n>=34&&peak>.12&&!window.smokeFrame)window.smokeFrame=r.domElement.toDataURL('image/jpeg',.96)
 }
})
await click('#useTool');await tap('pin');await snap('tin2')
await wait(1800)
const samples=await p.evaluate(()=>window.samplesSmoke)
console.log('smoke',samples.length,Math.max(...samples.map(s=>s[1])),samples.at(-1))
assert.ok(samples.some(([n,d])=>n>20&&d>.12))
assert.ok(samples.at(-1)[1]<.04)
const frame=await p.evaluate(()=>window.smokeFrame)
if(frame)(await import('node:fs')).writeFileSync('art/V20/smoke.jpg',Buffer.from(frame.split(',')[1],'base64'))
assert.equal((await state()).progress,54)
for(const before of [true,false]){
 const index=(await state()).progress
 await p.waitForSelector('#takeTin',{state:'visible',timeout:3000})
 const coords=await p.evaluate(()=>{
  const b=stepTest()
  function xy(v){const q=v.clone().project(labTest.c);return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]}
  return {wire:xy(b.mid.clone().add(b.start)),pin:xy(b.mid)}
 })
 Object.assign(points,coords)
 if(before)await drag('tin','pin')
 await drag('wire','pin')
 assert.equal((await state()).progress,index+1)
 if(!before)await drag('tin','pin')
 assert.ok((await state()).workshop.selectedPin)
 await click('#useTool');await tap('flux')
 await click('#useTool');await tap('pin')
 assert.equal((await state()).progress,index+2)
 console.log('joint',index+2,'tin first',before)
}
assert.equal(errors.length,0)
}finally{await browser.close()}


