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

const go=async()=>p.evaluate(async()=>{
 const {game:g,restore,commit,ws}=labTest,{kit,u,room}=kitTest
 const base=JSON.parse(localStorage.getItem('dal.studio.05'))
 const {evaluateJoint:q}=await import('/solder20.js')
 const norm={level:3,dirt:0,dose:2,flux:1,ms:150,offset:0}
 for(const [patch,expected] of [[{},'good'],[{level:1},'cold'],[{dose:1},'dry'],[{dose:3},'heavy'],[{ms:3400},'burn'],[{offset:.002},'unstable'],[{dirt:1},'cold']]){
  if(q({...norm,...patch}).kind!==expected)throw Error(expected)
 }
 base.progress=88;base.device.prep=12;base.device.wiring={faults:[0],passed:[2,3,4],quality:{2:q({...norm,dose:1})}}
 base.workshop.controls.heat=3;restore(JSON.stringify(base));commit()
 window.testRay=v=>{let r=getRay();r.ray.origin.copy(v);r.ray.origin.y+=.15;r.ray.direction.set(0,-1,0);return r}
 window.act=(v,drag=false)=>{
  const r=testRay(v)
  if(!ws.begin(r,{clientX:0,clientY:0},null))throw Error('begin')
  if(drag)ws.move(r,{clientX:55,clientY:40})
  ws.end()
 }
 window.pins=steps().filter(b=>b.lead&&b.pin)
 window.point=pins[0].mid.clone().lerp(pins[1].mid,.5)
 const roll=room.getObjectByName('Malla_desoldante')
 if(!ws.tools.includes(roll))throw Error('roll not grabbable')
 document.querySelector('#testMode').click()
 g.circuit.probe(0,14);g.circuit.probe(1,15)
 if(!document.querySelector('#diagnosis output').textContent.includes('CORTO'))throw Error('short')
 document.querySelector('#viewESC').click()
 const r=roll.localToWorld(point.clone().set(1,0,0))
 if(!ws.begin(testRay(r),{clientX:0,clientY:0},null))throw Error('roll pick')
 ws.move(testRay(point),{clientX:50,clientY:30});ws.end()
 if(!ws.pickingWick)throw Error('roll drop')
 return [g.index,document.querySelector('#wick').textContent,room.getObjectByName('Malla_desoldante')?.name]
})
console.log(await go())
await wait(3400)
await p.screenshot({path:'art/V20/malla.jpg',quality:90})
console.log(await p.evaluate(()=>{
 const {game:g,ws,commit,restore}=labTest
 const click=()=>document.querySelector('#wick').click()
 const expect=(v,msg)=>{if(!v)throw Error(msg)}
 click();act(point)
 expect(g.circuit.data().faults.length===0,'remove bridge '+kitTest.u.level)
 expect(g.circuit.data().passed.includes(3),'retain')
 g.circuit.probe(0,2);g.circuit.probe(1,16)
 expect(document.querySelector('#diagnosis output').textContent.includes('insuficiente'),'dry')
 click();act(pins[2].mid);click();act(pins[2].mid)
 expect(g.operation===pins[2],'redo')
 restore(localStorage.getItem('dal.studio.05'))
 expect(g.tinTarget===pins[2],'reload repair')
 expect(g.solder(g.toolHit(testRay(pins[2].mid),true)),'resolder')
 expect(g.index===88&&!g.circuit.repair,'step')
 g.circuit.probe(0,2);g.circuit.probe(1,16)
 expect(g.circuit.data().passed.includes(2),'pass')
 const l=g.circuit.hot(testRay(pins[2].mid));expect(l,'cooling')
 g.circuit.disturb(l);g.circuit.probe(0,2);g.circuit.probe(1,16)
 expect(!g.circuit.data().passed.includes(2),'unstable')
 const result=[document.querySelector('#diagnosis output').textContent,g.circuit.data()]
 click();act(pins[2].mid);click();act(pins[2].mid)
 expect(g.solder(g.toolHit(testRay(pins[2].mid),true)),'second redo')
 for(let i=0;i<23&&g.index===88;i++){
  const [a,b]=document.querySelectorAll('#samples button')
  if(!a||!b)throw Error('samples missing')
  a.click();b.click()
 }
 expect(g.index===89,'finish test')
 return result
}))
assert.equal(errors.length,0)
}finally{await browser.close()}
