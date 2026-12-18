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
 const click=s=>p.click(s),wait=t=>p.waitForTimeout(t),snap=async name=>{await wait(600);await p.screenshot({path:'art/V16/'+process.argv[3]+''+name+'.jpg',quality:86})}
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.04')))
 const stat=async()=>console.log(await p.evaluate(()=>window.labStats?.()))
 const go=process.argv[2]||'http://localhost:5206/taller.html'
 await p.goto(go+'?metrics')
 await p.waitForSelector('#msg',{state:'hidden'});await p.waitForLoadState('networkidle')
 console.log('ready')




 for(const v of ['mesa','sala']){
  if(v==='sala')await click('#roomView')
  await wait(1100)
  const stats=await p.evaluate(async()=>{
   const samples=[]
   for(let i=0;i<24;i++){
    const t=performance.now()
    document.querySelector('[data-pan='+(i%2?'left':'right')+']').click()
    await new Promise(requestAnimationFrame)
    samples.push(performance.now()-t)
   }
   samples.sort((a,b)=>a-b)
   return {...window.labStats(),median:samples[12],p90:samples[21]}
  })
  console.log(v,JSON.stringify(stats));await snap(v)
 }
 assert.equal(errs.length,0)
}finally{await b.close()}


