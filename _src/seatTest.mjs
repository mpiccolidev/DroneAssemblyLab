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
 const body=(await response.text()).replace('const canvas=r.domElement','window.labTest={game,c,ws,restore,commit,orbit};const canvas=r.domElement').replace('r.render(s,c);frames++', "r.render(s,c);if(window.observeSmoke)window.observeSmoke(s,r);frames++").replace('game=puzzle(', 'window.labTest={c,restore,commit};game=puzzle(').replace('changed()\n\n$(\'#msg\').hidden=true','window.labTest={game,c,ws,restore,commit,orbit};changed()\n\n$(\'#msg\').hidden=true').replace('const current=()=>preparing()?aux[prep]:all[index]','const current=()=>preparing()?aux[prep]:all[index];window.stepTest=current;window.getRay=()=>new T.Raycaster();window.steps=()=>real').replace('const tools=[],drawers=[]','window.kitTest={kit,u,room};const tools=[],drawers=[]')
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
 const {restore,c,orbit}=labTest,d=JSON.parse(localStorage.getItem('dal.studio.05'))
 d.progress=51;restore(JSON.stringify(d))

 const group=steps()[35].part.parent
 for(const o of group.parent.children)if(o!==group&&!o.isLight&&!o.getObjectByProperty('isLight',true))o.visible=false
 orbit.minDistance=.02;orbit.maxPolarAngle=3
 orbit.target.set(-.074,.006,-.074);c.position.set(-.084,-.008,-.028);orbit.update()
 return steps().filter(b=>b.order===7).map((b,i)=>{
 let m=b.items[0][0],p=m.geometry.attributes.position,ys={}
 m.updateWorldMatrix(true,false)
 for(let j=0;j<p.count;j++){let v=b.mid.clone().fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld),y=(v.y*1000).toFixed(2);ys[y]=Math.max(ys[y]||0,Math.round(1000*Math.hypot(v.x-b.mid.x,v.z-b.mid.z)*100)/100)}
 const shoulder=Number(Object.keys(ys).find(y=>ys[y]>1.65))
 const arm=steps().find(a=>a.order===1&&Math.sign(a.mid.x)===Math.sign(b.mid.x)&&Math.sign(a.mid.z)===Math.sign(b.mid.z))
 const wing=arm.items[0][0],attr=wing.geometry.attributes.position
 wing.updateWorldMatrix(true,false)
 const floor=1000*Math.min(...Array.from({length:attr.count},(_,n)=>b.mid.clone().fromBufferAttribute(attr,n).applyMatrix4(wing.matrixWorld).y))
 if(!Number.isFinite(shoulder)||Math.abs(shoulder-floor)>.015)throw Error([i,shoulder,floor])
 return +(shoulder-floor).toFixed(3)
 })
}))
await wait(700);await p.screenshot({path:'art/V19/seat.jpg',quality:90})
}finally{await browser.close()}
