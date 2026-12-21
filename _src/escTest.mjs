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
 const body=(await response.text()).replace('const canvas=r.domElement','window.labTest={game,c,ws,restore,commit};const canvas=r.domElement').replace('r.render(s,c);frames++', "r.render(s,c);if(window.observeSmoke)window.observeSmoke(s,r);frames++").replace('game=puzzle(', 'window.labTest={c,restore,commit};game=puzzle(').replace('changed()\n\n$(\'#msg\').hidden=true','window.labTest={game,c,ws,restore,commit};changed()\n\n$(\'#msg\').hidden=true').replace('const current=()=>preparing()?aux[prep]:all[index]','const current=()=>preparing()?aux[prep]:all[index];window.stepTest=current;window.getRay=()=>new T.Raycaster();window.steps=()=>real').replace('const tools=[],drawers=[]','window.kitTest={kit,u,room};const tools=[],drawers=[]')
 await route.fulfill({response,body})
 })
}
const wait=t=>p.waitForTimeout(t),snap=async n=>{await wait(400);await p.screenshot({path:'art/V18/'+n+'.jpg',quality:92})}
const click=s=>p.click(s), state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.05')))
await p.goto('http://localhost:5217/taller.html')
await p.waitForSelector('#msg',{state:'hidden',timeout:120000})
await p.mouse.move(300,300)
await p.evaluate(()=>{for(const s of ['build','fit','difficulty'])document.getElementById(s).click()})


console.log(await p.evaluate(()=>{
const {game:g,restore,commit}=labTest
const d=JSON.parse(localStorage.getItem('dal.studio.05'))
d.progress=88;d.device.prep=12;d.device.wiring={passed:[0,1,2,3,4,5,6,7]}
restore(JSON.stringify(d));commit()
document.querySelector('#viewESC').click()
document.querySelector('#testMode').click()
let b=steps()[51],r=getRay()
b.part.updateWorldMatrix(true,true)
r.ray.direction.set(0,-1,0)
return steps().filter(a=>a.pin&&a.lead?.id>=12).map(a=>{
 const pad=a.lead.pad
 r.ray.origin.copy(pad);r.ray.origin.y=.04
 const hits=r.intersectObject(b.part,true)
 if(hits[0]?.object.material.color.getHex()!==0xe6ad45||hits.some(h=>h.object===b.items[0][0]))throw Error('pad overlap')
 return a.lead.name
})
}))
await wait(600);await p.screenshot({path:'art/V20/esc.jpg',quality:93})
console.log(await p.evaluate(()=>{
 const g=labTest.game
 for(let i=8;i<23;i++){
  for(const color of ['Roja','Negra']){
   const btn=[...document.querySelectorAll('#samples button')].find(b=>b.textContent.includes(color))
   if(!btn)throw Error('button '+i)
   btn.click()
  }
  if(g.circuit.data().passed.length!==i+1)throw Error('step '+i)
 }
 if(g.index!==89)throw Error('blocked')
 return g.index
}))
assert.equal(errors.length,0)
}finally{await browser.close()}
