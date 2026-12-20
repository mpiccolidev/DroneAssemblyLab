import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.argv[3]||'chrome'})
try{
const p=await browser.newPage({viewport:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>{console.log(e);errors.push(e)})
p.on('response',r=>{if(r.status()>=400)console.log(r.url(),r.status())})
const click=id=>p.click('#'+id,{timeout:5000}), snap=async name=>{await p.waitForTimeout(700);await p.screenshot({path:'art/V18/'+name+'.jpg',quality:90})}
await p.goto(process.argv[2]||'http://localhost:5221/taller.html')
await p.waitForSelector('#msg',{state:'hidden',timeout:60000})
await click('build')
for(let i=0;i<8;i++)await click('fit')
await p.waitForTimeout(1500)
await click('usb')
assert.ok(await p.isDisabled('#power'))
await snap('notebook')
await click('profile');await click('fdNext')
await snap('receiver')
for(const r of await p.locator('[data-axis]').all())await r.fill('73')
await click('fdCenter');await click('fdAssign');await click('fdSwitch');await click('fdNext')
await p.click('[data-profile="2"]');await click('fdWrite');await click('fdTest');await click('fdClose')
await click('power');await p.reload();await p.waitForSelector('#msg',{state:'hidden',timeout:60000})
assert.equal(await p.innerText('#power'),'Apagar')
await click('profile');assert.match(await p.innerText('#flightDesk'),/Ágil/)
assert.equal(errors.length,0);console.log('USB + profile + reload OK')
}finally{await browser.close()}
