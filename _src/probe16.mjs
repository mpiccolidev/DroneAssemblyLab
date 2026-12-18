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
 const click=s=>p.click(s),wait=t=>p.waitForTimeout(t),snap=async name=>{await wait(600);await p.screenshot({path:'art/V16/'+process.argv[3]+''+name+'.jpg',quality:95})}
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dal.studio.04')))
 const stat=async()=>console.log(await p.evaluate(()=>window.labStats?.()))
 const go=process.argv[2]||'http://localhost:5206/taller.html'
 await p.route('**/assets/*.js',async r=>{
 const response=await r.fetch()
 return r.fulfill({response,body:camera(await response.text())})
 function camera(src){return src
.replace(/([\w$]+)\.target\.set\(0,\.092,-\.092\),([\w$]+)\.position\.set/,'window.view=(x,y,z,a,b,c)=>{$1.target.set(x,y,z);$2.position.set(a,b,c);$1.update();$2.updateMatrixWorld();return $1.target.clone().set(-.3467,.435,-.502).project($2)},$1.target.set(0,.092,-.092),$2.position.set')
 }
 })
 await p.goto(go+'?metrics')
 await p.waitForSelector('#msg',{state:'hidden'});await p.waitForLoadState('networkidle')
 await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){visibility:hidden}'})

 const pt=await p.evaluate(()=>window.view(-.344,.391,-.495,-.344,.39,-.237))
 await wait(800)
 await p.mouse.move(550*(1+pt.x),340*(1-pt.y));await p.mouse.down();await p.mouse.move(525,565,{steps:7});await p.mouse.up()
 await wait(600)
 const taken=(await state())?.workshop?.taken?.map(o=>o[0])
 console.log('tools',taken);assert.ok(taken?.some(n=>n.startsWith('Llave')))
 await p.evaluate(()=>document.querySelector('#tidy').click())
 await p.evaluate(()=>document.querySelector('#lens').click())
 await wait(700);assert.ok(await p.locator('#lens').evaluate(b=>b.classList.contains('active')))
 await p.evaluate(()=>document.querySelector('#fan').click());await wait(400)
 assert.match(await p.locator('#fan').textContent(),/Apagar/)
 await p.evaluate(()=>document.querySelector('#fan').click());assert.equal(errs.length,0)
 console.log('V16 · llave, lupa y extractor OK')
}finally{await b.close()}
