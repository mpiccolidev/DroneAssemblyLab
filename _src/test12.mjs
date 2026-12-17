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
 const click=s=>p.click(s),wait=t=>p.waitForTimeout(t),snap=async name=>{await wait(600);await p.screenshot({path:'art/V12/'+name+'.jpg',quality:86})}
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.04')))
 const stat=async()=>console.log(await p.evaluate(()=>window.labStats?.()))
 const go=process.argv[2]||'http://localhost:5206/taller.html'
 await p.goto(go+'?metrics')
 await p.waitForSelector('#msg',{state:'hidden'});await p.waitForLoadState('networkidle')
 console.log('ready')



await snap('MesaWeb');await click('#plus');await click('#minus');await stat()
 await click('#roomView');await snap('SalaWeb');await stat()
 await click('#roomView');await click('#build');await click('#fit');await click('#roomView');await click('#roomView')
 assert.equal((await state()).progress,1)
 await click('#bench');await snap('MesaRetorno');await stat()
 await p.setViewportSize({width:390,height:844});await click('#roomView');await snap('Movil')
 assert.equal(errs.length,0);console.log('Vista V12 OK')
}finally{await b.close()}
