import {chromium} from 'playwright'
import assert from 'node:assert/strict'
for(const channel of ['chrome','msedge']){
 const browser=await chromium.launch({channel})
 try{
 const page=await browser.newPage()
 await page.route('**/test-chat',r=>r.fulfill({contentType:'text/html',body:'<button id="openXR">Start</button><main><b></b><p></p></main>'}))
 await page.goto('http://localhost:5217/test-chat')
 await page.click('button')
 const events=await page.evaluate(async()=>{
  const {narrate,respond}=await import('/voices.js')
  const audio=document.querySelector('audio'),log=[]
  audio.play=async()=>{log.push(audio.src.split('/').pop())}
  const step=(i,seated,bit=5)=>narrate(document.querySelector('main'),true,true,i,{bit},seated,false,false,false,'ayuda',-1)
  const wait=()=>new Promise(r=>setTimeout(r,350))
  for(let i=7;i<10;i++){step(i,false);await wait();step(i,true);await wait()}
  respond('Punta incompatible · Usá Hex 2 mm')
  audio.onended()
  respond('Punta incompatible · Usá Hex 2 mm')
  step(10,true);respond('Fuera del objetivo');respond('Fuera del objetivo');respond('Fuera del objetivo')
  step(35,true,4);respond('Punta incompatible')
  step(36,true,4);document.querySelector('#repeatLine').click()
  return log
 })
 assert.deepEqual(events,['hex2.mp3','aro.mp3','hex15.mp3','hex15.mp3'])
 console.log(channel,events)
 }finally{await browser.close()}
}
