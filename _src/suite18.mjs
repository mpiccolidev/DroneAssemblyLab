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
 const body=(await response.text()).replace('changed()\n\n$(\'#msg\').hidden=true','window.labTest={game,c,ws,restore,commit};changed()\n\n$(\'#msg\').hidden=true').replace('const current=()=>all[index]','const current=()=>all[index];window.stepTest=current;window.steps=()=>real').replace('const tools=[],drawers=[]','window.kitTest={kit,u};const tools=[],drawers=[]')
 await route.fulfill({response,body})
 })
}
const wait=t=>p.waitForTimeout(t),snap=async n=>{await wait(400);await p.screenshot({path:'art/V18/'+n+'.jpg',quality:92})}
const click=s=>p.click(s), state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.05')))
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
for(let i=0;i<126;i++){
 const a=await coords()
 if(i%10===0)console.log(i,a.name)
 if(a.name.startsWith('Tester')){
  await click('#testMode')
  const measure=async()=>{await click('#samples button:first-child');await click('#samples button:last-child')}
  for(let j=0;j<15;j++)await measure()
  await snap('short')
  assert.ok(await p.isVisible('#wick'))
  assert.equal((await state()).progress,i)
  await click('#wick')
  for(let j=0;j<23;j++)await measure()
  assert.equal((await state()).progress,i+1)
  continue
 }
 if(a.pin){

  const first=await p.evaluate(()=>!window.kitTest.u.settings().heat)
  if(first){
   await snap('contacts')
   await click('#testMode');await click('#samples button:first-child');await click('#samples button:last-child')
   assert.match(await p.innerText('#diagnosis output'),/Abierto/)
   await click('#useTool');await p.mouse.click(...a.end)
   assert.equal((await state()).progress,i)
   await p.evaluate(()=>{
    const {ws}=window.labTest,d=ws.data()
    d.controls.heat=3;d.precision.feed=2
    d.taken=[['Estaño',[.045,.003,.01],[0,0,0,1]]]
    ws.restore(d)
   })
   await wait(1100)
  }
  await p.evaluate(()=>{window.kitTest.kit.state.coated=true;window.labTest.ws.data().practice.dirt=0})
  if(i===53)a.end=await p.evaluate(()=>{
   const v=window.steps()[55].mid.clone().project(window.labTest.c)
   return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
  })
  await click('#useTool');await p.mouse.click(...a.end)
  assert.equal((await state()).progress,i+1,'pin '+i)
  continue
 }
 if(a.name.startsWith('Batería')){
  await p.waitForFunction(()=>document.querySelector("#charge").textContent.includes("lista"),null,{timeout:65000})
 }
 
 await p.mouse.move(...a.start);await p.mouse.down();await p.mouse.move(...a.end,{steps:3});await p.mouse.up()
 if(a.bit!==undefined){
  if(i===7)await snap('screw')
  assert.ok((await state()).device.seated)
  if(i===7){await p.evaluate(()=>kitTest.kit.select(8))
  await click('#useTool');await p.mouse.click(...a.end)
  assert.equal((await state()).progress,i)}
  await p.evaluate(v=>kitTest.kit.select(v),a.bit)
  await click('#useTool');await p.mouse.click(...a.end)
 }
 assert.equal((await state()).progress,i+1,a.name+' '+i)
}
await click('#usb');await click('#profile');await click('#fdNext')
for(const axis of await p.locator('[data-axis]').all())await axis.fill('73')
await click('#fdCenter');await click('#fdAssign');await click('#fdSwitch');await click('#fdNext')
await click('[data-profile="2"]');await click('#fdWrite');await click('#fdTest');await click('#fdClose');await click('#power');await snap('complete')
assert.ok((await state()).device.on)
await p.reload();await p.waitForSelector('#msg',{state:'hidden',timeout:60000})
assert.equal(await p.locator('#counter').innerText(),'126 / 126')
console.log('OK 126')
assert.equal(errors.length,0)
}finally{await browser.close()}
