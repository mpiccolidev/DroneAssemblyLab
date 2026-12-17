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


 await click('#parts');await click('[data-item="FC"]')
 await click('#tray');await click('#drawers button:first-of-type');await click('#tray')
 await click('#build');await click('#fit');await click('#save');await click('#fit')
 await click('#tidy');assert.equal((await state()).progress,2);assert.equal((await state()).items.length,1);assert.equal((await state()).workshop.open.length,0)
 await wait(2700);await snap('layout10')
 await click('#restart');await click('[value=cancel]');assert.equal((await state()).progress,2)
 await click('#restart');await click('#fresh');assert.equal((await state()).progress,0)
 await p.reload();await p.waitForSelector('#msg',{state:'hidden'})
 await click('#load');await click('#choices button:first-child');assert.equal((await state()).progress,2)
 await click('#load');await click('#choices button:last-child');assert.equal((await state()).progress,1)
 console.log('bytes',await p.evaluate(()=>Object.keys(localStorage).map(k=>[k,localStorage[k].length])))
 await p.setViewportSize({width:390,height:844});await snap('mobile10')
 assert.equal(errs.length,0);console.log('passed')
}finally{await b.close()}
