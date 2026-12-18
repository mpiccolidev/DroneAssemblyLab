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
.replace(/([\w$]+)\.target\.set\(0,\.092,-\.092\),([\w$]+)\.position\.set/,'window.view=(x,y,z,a,b,c)=>{$1.target.set(x,y,z);$2.position.set(a,b,c);$1.update()},$1.target.set(0,.092,-.092),$2.position.set')
 }
 })
 await p.goto(go+'?metrics')
 await p.waitForSelector('#msg',{state:'hidden'});await p.waitForLoadState('networkidle')
 await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){visibility:hidden}'})
 for(const [name,...args] of [['luz',-.291,.16,-.08,-.125,.304,.14],['lupa',.361,.077,.176,.401,.268,.247],['fan',-.247,.13,-.412,-.208,.188,-.187],['carga',.318,.09,-.412,.263,.196,-.227],['iron',.461,.086,-.112,.335,.162,.033],['panel',-.344,.391,-.495,-.344,.39,-.237]]){
 await p.evaluate(a=>window.view(...a),args);await snap(name)
 }
 assert.equal(errs.length,0)
}finally{await b.close()}
