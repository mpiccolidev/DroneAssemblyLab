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
await p.waitForSelector('#msg',{state:'hidden',timeout:60000})
await p.mouse.move(300,300)
await p.evaluate(()=>{for(const s of ['build','fit','difficulty'])document.getElementById(s).click()})

console.log(await p.evaluate(()=>{
 const {game:g,ws,restore,commit}=labTest
 const d=JSON.parse(localStorage.getItem('dal.studio.05'))
 const load=i=>{d.progress=i;restore(JSON.stringify(d));commit()}
 const ray=v=>{const r=getRay();r.ray.origin.copy(v);r.ray.origin.y+=.1;r.ray.direction.set(0,-1,0);return r}
 const require=(v,t)=>{if(!v)throw Error(t+' '+stepTest()?.name)}
 const place=()=>{
  const b=stepTest()
  if(b.supply){
   const drawer=ws.drawers.find(o=>o.name==='drawer_'+b.supply)
   for(let i=0;!b.part.visible&&i<2;i++)document.getElementById('toggle-'+drawer.id).click()
  }
  b.part.updateMatrixWorld(true)
  require(b.part.visible&&g.begin(ray(b.mid.clone().add(b.start))),'begin')
  g.move(ray(b.mid));g.end();require(stepTest()!==b||g.operation,'drop')
 }
 load(7);place();require(g.operation,'screw')
 load(76)
 for(let i=0;i<8;i++)place()
 const log=[]
 for(let i=0;i<12;i++){
  const b=stepTest();require(b.aux,'aux');log.push(b.name)
  if(b.pin){require(g.tinTarget===b&&g.solder(g.toolHit(ray(b.mid),true)),'pin');commit()}
  else place()
  if(i===2)restore(localStorage.getItem('dal.studio.05'))
 }
 require(!stepTest().aux&&stepTest().lead.id===12,'finish')
 const result=[log,g.index]
 d.device.wiring.passed=Array.from({length:23},(_,i)=>i)
 d.device.charging=Date.now()-300000
 load(116)
 require(document.querySelector('#charge').textContent.includes('60%'),'charge')
 d.device.charging=Date.now()-601000
 load(117);place();require(g.index===118,'strap')
 load(122);place();require(g.index===123,'nut')
 load(76);place()
 const tie=window.steps()[76];tie.part.updateMatrixWorld(true)
 require(g.inspect(ray(tie.tail.position))?.includes('Precinto'),'inspect')
 const {kit}=kitTest
 const pos=o=>o.getWorldPosition(tie.mid.clone())
 const zero={clientX:0,clientY:0},drag={clientX:80,clientY:50}
 const state=ws.data()
 state.taken.push([kit.cutter.name,[-.14,.007,.07],[0,0,0,1]])
 ws.restore(state)
 kit.cutter.updateMatrixWorld(true)
 const target=kit.cutter.children.find(o=>o.isMesh)
 require(ws.begin(ray(pos(target)),zero,null),'grab cutter')
 ws.move(ray(tie.tail.position),drag);ws.end()
 const piece=ws.tools.find(o=>o.name==='Sobrante_0')
 require(!tie.tail.visible&&pos(piece).y>0,'cut')
 const before=localStorage.getItem('dal.studio.05')
 for(const move of [true,false]){
  restore(before)
  require(ws.begin(ray(pos(piece)),zero,null),'grab scrap')
  if(move)ws.move(ray(pos(kit.trays[2])),drag)
  ws.end()
  restore(localStorage.getItem('dal.studio.05'))
  require(pos(piece).distanceTo(pos(kit.trays[2]))<.04&&!tie.tail.visible,'discard '+move)
 }
 return result
}))
await wait(300);assert.equal(errors.length,0)
}finally{await browser.close()}

