import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge'})
try{
 const p=await b.newPage({viewport:{width:1100,height:680}})
 p.setDefaultTimeout(55000)
 const errs=[]
 p.on('pageerror',e=>{if(errs.length<2)console.log(e);errs.push(e)})
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('zoomTarget'))console.log(m.text().slice(0,180))})
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
 const click=s=>p.click(s),wait=t=>p.waitForTimeout(t),snap=async name=>{await wait(600);await p.screenshot({path:'art/V17/'+name+'.jpg',quality:86})}
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.04')))
 const stat=async()=>console.log(await p.evaluate(()=>window.labStats?.()))
 const go=process.argv[2]||'http://localhost:5206/taller.html'
 await p.goto(go+'?metrics')
 await p.waitForSelector('#msg',{state:'hidden'});await p.waitForLoadState('networkidle')
 console.log('ready')



 await snap('bench11');await stat()
 const tap=async(x,y)=>{await p.mouse.click(x,y);await wait(220)}
 const drag=async(x,y,a,b)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(a,b,{steps:6});await p.mouse.up();await wait(300)}
 const ws=async()=> (await state())?.workshop
 const report=async()=>{const d=await ws();if(d){delete d.precision.locations;console.log(JSON.stringify([d.precision,d.controls,d.taken.map(a=>a[0])]))}}

 await tap(105,379);await tap(206,399);assert.equal((await ws()).precision.bit,0);assert.equal((await ws()).precision.lamp,true)
 await tap(222,422);assert.equal((await ws()).precision.bit,15)
 await drag(274,274,350,240);await tap(344,292);await tap(379,290);await report()
 await drag(726,307,550,450);await report()
 await drag(128,528,550,450);assert.deepEqual((await ws()).precision.cut,[1]);await snap('cut11')
 await drag(996,480,739,520);await report()
 for(let i=0;i<5;i++)await tap(943,403)
 assert.equal((await ws()).controls.heat,5);await snap('after11')
 await p.reload();await p.waitForSelector('#msg',{state:'hidden'});await report()
 assert.equal((await ws()).precision.open,true);assert.equal((await ws()).precision.feed,1)
 assert.ok((await ws()).controls.angle>.4)
 await click('#tidy');assert.equal((await ws()).precision.lamp,false)
 await click('#build');for(let i=0;i<8;i++)await click('#fit')
 await click('#usb');await click('#power');assert.equal((await state()).device.on,true)
 console.log('V17 passed')
 assert.equal(errs.length,0)
}finally{await b.close()}




