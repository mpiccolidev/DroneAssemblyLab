import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge'})
try{
 const p=await b.newPage({viewport:{width:1100,height:680}})
 p.setDefaultTimeout(35000)
 const errs=[]
 p.on('pageerror',e=>{if(errs.length<2)console.log(e);errs.push(e)})
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('zoomTarget'))console.log(m.text().slice(0,180))})
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
 const click=s=>p.click(s),wait=t=>p.waitForTimeout(t),snap=async name=>{await wait(600);await p.screenshot({path:'art/V06/'+name+'.jpg',quality:86})}
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.04')))
 const stat=async()=>console.log(await p.evaluate(()=>window.labStats?.()))
 const go=process.argv[2]||'http://localhost:5198/taller.html'
 await p.goto(go+'?metrics')
 await p.waitForSelector('#msg',{state:'hidden'});await p.waitForLoadState('networkidle')
 console.log('ready')
 await snap('real')
 await stat()
 if(errs.length||!await p.isHidden('#msg'))throw Error('init')
 const drag=async(a,b,x,y)=>{await p.mouse.move(a,b);await p.mouse.down();await p.mouse.move(x,y,{steps:5});await p.mouse.up();await wait(350)}
 await drag(133,386,560,392)
 console.log('moved',JSON.stringify((await state())?.workshop))
 await click('#parts');await click('[data-item="FC"]')
 await click('#tray');await click('#drawers button:first-of-type')
 await click('#tray')
 await click('#lens');await click('#factor')
 await snap('real2');await stat()
 await drag(550,280,451,310)
 console.log('lens',JSON.stringify((await state()).workshop));await snap('moved06')
 assert.ok(Math.abs((await state()).workshop.lens[2])>.02)
 await click('#park');await click('#tray');if(await p.isVisible('#storeTools'))await click('#storeTools')
 
 for(let i=2;i<=6;i++)await click('#drawers button:nth-of-type('+i+')')
 assert.equal((await state()).workshop.open.length,6)
 await click('#tray');await wait(700);await snap('gabeteros')
 await click('#build');await wait(2800)
 await snap('real3');assert.equal(await p.innerText('#counter'),'0 / 8')
 await click('#fit');await p.reload();await p.waitForSelector('#msg',{state:'hidden'})
 assert.equal(await p.innerText('#counter'),'1 / 8')
 for(let i=1;i<8;i++)await click('#fit')
 assert.equal(await p.innerText('#counter'),'8 / 8')
 await click('#back');assert.equal(await p.innerText('#counter'),'7 / 8')
 await click('#forward');await snap('real4');await stat()
 await click('#bench');await click('#reset');await wait(800)
 const perf=await p.evaluate(async()=>{
 const start=performance.now(),base=window.labStats().frames
 for(let i=0;i<32;i++){document.querySelector('[data-pan='+(i%2?'left':'right')+']').click();await new Promise(requestAnimationFrame)}
 return {cameraFPS:Math.round((window.labStats().frames-base)*1000/(performance.now()-start)),stats:window.labStats()}
 })
 console.log('orbit',perf);await wait(400)
 const a=await p.evaluate(()=>window.labStats().frames);await wait(650)
 assert.equal(await p.evaluate(()=>window.labStats().frames),a)
 await p.setViewportSize({width:390,height:844});await wait(500);await snap('mobile06')
 assert.equal(errs.length,0);console.log('passed')
}finally{await b.close()}
