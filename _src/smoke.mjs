import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge'})
try{
const p=await browser.newPage({viewport:{width:1200,height:720}})
p.setDefaultTimeout(16000)
const errs=[]
p.on('pageerror',e=>{console.log(e);errs.push(e)})
p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
await p.goto(process.argv[2]||'http://localhost:5198/taller.html')
const click=s=>p.click(s),ready=()=>p.waitForSelector('#msg',{state:'hidden'}),count=async n=>assert.equal(await p.innerText('#counter'),n+' / 6')
await ready()
await click('#reference');await p.waitForTimeout(900);await p.screenshot({path:'art/model04.png'})
await click('#bench')
for(const [i,k] of ['Bateria','FC','WingFrente','MotorFrente','PropellerFrente','Velcro'].entries()){
 await click('#parts');await click('[data-item="'+k+'"]');await count(i+1)
 if(i===0){await click('#paint');await click('#palette button:last-child');await click('#paint');await click('#save')}
}
await click('#reference');await click('#bench');await count(6)
await p.reload();await ready();await count(6)
await p.screenshot({path:'art/studio04.png'})
await click('#load');await count(1);await click('#back');await count(6);await click('#forward');await count(1)
p.once('dialog',d=>d.accept());await click('#clear');await count(0);await click('#back');await count(1)
assert.equal(errs.length,0);console.log('OK')
}finally{await browser.close()}
