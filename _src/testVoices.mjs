import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.argv[2]||'msedge'})
try{
const p=await browser.newPage({viewport:{width:1240,height:760}})
p.setDefaultTimeout(45000)
console.log(browser.version());const errors=[]
p.on('pageerror',e=>{errors.push(e);console.log(e)})
await p.goto('http://localhost:5220/taller.html')
await p.waitForSelector('#msg',{state:'hidden'})
const clips=JSON.parse(fs.readFileSync('voices.json','utf8'))
const duration=await p.evaluate(async clips=>{
 const ctx=new AudioContext(),times=[]
 for(const [id,[user]] of Object.entries(clips)){
 const r=await fetch('./voices/'+user+'/'+id+'.mp3')
 const b=await ctx.decodeAudioData(await r.arrayBuffer())
 times.push(b.duration)
 }
 await ctx.close()
 return [times.length,Math.min(...times),Math.max(...times),times.reduce((a,b)=>a+b)]
},clips)
console.log(duration)
const click=s=>p.click('#'+s)
const check=async id=>{
 await p.waitForFunction(id=>{const a=document.querySelector('audio');return a.src.endsWith('/'+id+'.mp3')&&!a.paused&&a.currentTime>0},id,{timeout:6000})
 assert.equal(await p.innerText('#guide p'),clips[id][1])
}
await click('build');await check('inicio')
await click('fit');await check('brazos')
await click('difficulty');await check('paso_001')
for(const width of [1024,1366,1240]){
 await p.setViewportSize({width,height:760})
 assert.ok(await p.evaluate(()=>document.querySelector('.progress').getBoundingClientRect().right<document.querySelector('#castToggle').getBoundingClientRect().left))
}
await click('castToggle')
await p.screenshot({path:'art/V18/audio.jpg'})
await p.locator('#castSettings input').first().uncheck()
await click('repeatLine')
assert.ok(await p.evaluate(()=>document.querySelector('audio').paused))
await click('castToggle');await p.locator('#castSettings input').first().check();await click('repeatLine');await check('paso_001')
await click('bench')
assert.ok(await p.evaluate(()=>document.querySelector('audio').paused))
await click('castToggle')
await p.locator('#castSettings input').last().uncheck()
await p.locator('#castSettings input[type=range]').fill('37')
await p.reload()
await p.waitForSelector('#msg',{state:'hidden'})
await click('build')
await p.waitForFunction(()=>!document.querySelector('audio').paused)
assert.equal(await p.isVisible('#guide p'),false)
assert.equal(await p.evaluate(()=>document.querySelector('audio').volume),.37)
assert.equal(errors.length,0)
console.log('VOICES OK')
}finally{await browser.close()}
