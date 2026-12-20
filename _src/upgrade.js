import {finishEquipment} from './equipment.js'
import {finishKit} from './finishKit.js'
import {detailBench} from './detailBench.js'
import {finishTools} from './finishes.js'
import {precision} from './precision.js'
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js'
import * as T from 'three'
export function upgrade(room,scene,cool,render,notify){
 const get=n=>room.getObjectByName(n),V=T.Vector3
 function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
 function group(p,name,interaction,...xyz){const g=add(p,new T.Group(),...xyz);g.name=name;g.userData.interaction=interaction;return g}
 const mat=(color,metalness=0,roughness=.5)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const steel=mat(0xd4dce1,.78,.26),black=mat(0x222731),red=mat(0xce3520),gold=mat(0xffc65b,.66,.23),yellow=mat(0xffa614),caseM=mat(0x354653,.22)
 const mesh=(p,g,m,...v)=>add(p,new T.Mesh(g,m),...v)
 const box=(p,m,w,h,d,...v)=>mesh(p,new T.BoxGeometry(w,h,d),m,...v)
 const cyl=(p,m,a,b,h,y,n=16,x=0,z=0)=>mesh(p,new T.CylinderGeometry(a,b,h,Math.min(n,Math.max(a,b)<.3?8:Math.max(a,b)<1?12:24)),m,x,y,z)
 function plate(p,m,pts,h,hole){
  const shape=new T.Shape(pts.map(a=>new T.Vector2(...a)))
  if(hole){const path=new T.Path();path.absarc(0,0,hole,0,Math.PI*2);shape.holes.push(path)}
  return mesh(p,new T.ExtrudeGeometry(shape,{depth:h,bevelSegments:1,bevelSize:.025,bevelThickness:.025,curveSegments:3,bevelEnabled:!hole}),m,0,0,-h/2)
 }
 function label(text,bg='#19232b',fg='#fff'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const m=mat(0xffffff);m.map=map
  m.print=t=>{ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.font='bold 78px monospace';ctx.fillStyle=fg;ctx.textAlign='center';ctx.fillText(t,256,92,468);map.needsUpdate=true}
  m.print(text);return m
 }
 new EXRLoader().load('./aerodynamics_workshop_2k.exr',map=>{
  map.mapping=T.EquirectangularReflectionMapping
  scene.environment=map;scene.environmentIntensity=.65
  render()
 })
  get('Miniatura_de_exposición')?.removeFromParent()
 const top=get('Tapa_de_nogal'),pad=get('A3')
 for(const o of [...room.children]){
  if(o.name==='Panel'||o.name==='Patrón_único'){o.position.y=31.86;if(o.name==='Panel')o.scale.y*=1.18;else o.scale.z*=1.18}
  if(o===top||o===pad)continue
  if(/^(Estante|Canal|Soporte$|Soporte00|Panel|Patrón|Carcasa|Guía|drawer_|Gancho|Llave|Cargador|Extractor|Maceta|Luz_difusa)/.test(o.name))o.position.z-=18
  else if(!/^(Tope|Remache|Cruz)/.test(o.name))o.position.x+=Math.sign(o.position.x)*10
 }
 get('Estaño').position.set(-20,0,-28.5)
 get('Flux').position.set(-25,0,-28.5)
 top.scale.z*=75/57;top.position.z=-18
 pad.rotation.y=Math.PI/2;pad.position.set(-14.85,.085,-3.5)
 const outline=new T.Shape()
 outline.moveTo(-20.35,-14.85)
 for(let i=0;i<4;i++){
  const a=(i-1)*Math.PI/2,b=i*Math.PI/2
  outline.absarc(i===0||i===1?20.35:-20.35,i===0||i===3?-14.2:14.2,.65,a,b,false)
 }
 const sheet=new T.ExtrudeGeometry(outline,{depth:.11,bevelSegments:1,bevelSize:.026,bevelThickness:.03,curveSegments:3})
 sheet.rotateX(-Math.PI/2);sheet.translate(0,-.055,0)
 const attr=sheet.attributes.position
 for(let i=0;i<attr.count;i++)sheet.attributes.uv.setXY(i,attr.getX(i)/42+.5,attr.getZ(i)/29.7+.5)
 pad.geometry=sheet
 const right=pad.clone();right.position.x=14.85;room.add(right)
 for(const x of [-51,51])for(const z of [-50,14]){
  box(room,black,4.4,71,4.4,x,-39,z);box(room,caseM,5,1.5,5,x,-75.25,z)
  box(room,caseM,6,2,6,x,-4.6,z)
 }
 for(const x of [-51,51])box(room,black,3,5,64,x,-6.25,-18)
 for(const z of [-50,14])box(room,black,102,5,3,0,-6.25,z)
 const rubber=mat(0x25272b)
 const driver=get('Mango_universal')
 driver.clear()
 const profile=[[0,0],[.79,0],[.96,.17],[.96,.5],[.77,.64],[.77,2],[.94,2.5],[.94,5.9],[.7,6.6],[.7,7.6],[0,7.6]]
 mesh(driver,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),20),rubber)

 cyl(driver,red,.71,.71,.28,7.74);cyl(driver,steel,.32,.49,3,9.38);cyl(driver,black,.21,.3,.9,11.33,6)
 const nodes=[];room.traverse(o=>{if(o.userData.interaction==='grab')nodes.push(o)})
 for(const hook of [...room.children])if(hook.name.startsWith('Gancho'))hook.removeFromParent()
 const wrenchCount=nodes.filter(o=>o.name.startsWith('Llave')).length
 for(let j=wrenchCount;j<12;j++)nodes.push(group(room,'Llave_extra_'+j,'grab'))
 let k=0
 for(const o of nodes){
  if(o.name.startsWith('Llave')){
   o.clear()
   const i=k%6,sign=k++<6?-1:1,s=1.32+.06*i,l=(11.8+i*1.04)/s
   o.position.set(sign*(30.7+3.97*i),51-.19*i,-50.55)
   o.scale.setScalar(s)
   o.userData.tip='Llave combinada · '+[6,7,8,10,12,13][i]+' mm'
   plate(o,steel,[[-.35,.82],[-.8,.36],[-.87,-.28],[-.34,-1.14],[-.34,-l],[ -1.1,-l-.63],[-1.22,-l-1.53],[-.86,-l-2.12],[-.56,-l-1.03],[.1,-l-.84],[.62,-l-1.13],[.4,-l-2.31],[1.12,-l-1.82],[1.25,-l-.95],[.34,-l],[.34,-1.14],[.87,-.28],[.8,.36],[.35,.82]],.32,.52)
   box(o,caseM,.18,l-2,.035,0,-l/2-.48,.18)
  }
  if(o.name.startsWith('Conectores_sample')){
   o.clear()
   const g=group(o,'XT60',null,0,.04,0);g.rotation.x=-Math.PI/2
   const outline=[[-.75,-.4],[.75,-.4],[.75,.17],[.51,.41],[-.51,.41],[-.75,.17]]
   plate(g,yellow,outline.map(([x,y])=>[x*1.06,y*1.09]),.13).position.z=.24
   const shell=new T.Shape(outline.map(p=>new T.Vector2(...p)))
   for(const x of [-.36,.36]){
    const bore=new T.Path()
    bore.absarc(x,0,.244,0,2*Math.PI)
    shell.holes.push(bore)
    mesh(g,new T.CircleGeometry(.242,12),black,x,0,.32)
    mesh(g,new T.RingGeometry(.132,.216,12),gold,x,0,.91)
    const contact=mesh(g,new T.CylinderGeometry(.132,.132,.57,12,1,true),gold,x,0,.625)
    contact.rotation.x=Math.PI/2
   }
   mesh(g,new T.ExtrudeGeometry(shell,{depth:.71,bevelEnabled:false,curveSegments:6}),yellow,0,0,.31)
   box(g,black,.19,.034,.014,.36,-.32,1.026)
   box(g,black,.034,.135,.014,.36,-.32,1.026)
   box(g,black,.19,.034,.014,-.36,-.32,1.026)
   box(g,black,1.56,.89,.15,0,0,.095)
  }
 }
 const cutter=get('Alicate');cutter.clear()
 for(const sign of [-1,1]){
  const half=group(cutter,'Corte',null,0,0,-3.5);half.rotation.x=-Math.PI/2;const mirror=points=>points.map(([x,y])=>[x*sign,y])
  plate(half,steel,mirror([[.02,2.25],[.65,1.59],[.84,.65],[.48,-.42],[1,-2],[.48,-2],[0,-.64]]),.39)
  const grip=plate(half,red,mirror([[.42,-1.35],[1.18,-1.28],[1.92,-4.35],[1.62,-6.36],[.99,-6.16],[1.05,-4.1]]),.74);grip.position.z=-.37
 }
 cyl(cutter,black,.53,.53,.6,0,16,0,-3.5);cyl(cutter,steel,.34,.34,.12,.36,12,0,-3.5)
 const flux=get('Flux');flux.clear()
 cyl(flux,mat(0x8a4416,.12,.19),1.52,1.45,2.38,1.21,32)
 cyl(flux,label('   LAB   /   FLUX   •   20 g   ' ,'#eadbbe','#221e1b'),1.51,1.5,1.16,1.22,32).rotation.y=Math.PI
 cyl(flux,black,1.6,1.6,.61,2.72,40)

 mesh(flux,new T.CircleGeometry(1.58,32),black,0,3.04,0).rotation.x=-Math.PI/2
 const colors=[red,yellow,mat(0x2688db),mat(0x22a764),black,mat(0xdadada)]
 const rack=group(room,'Consumibles',null,13.9,18.4,-36.1)
 for(const y of [-1.43,1.43])box(rack,caseM,20.5,.2,7.1,0,y,-3.99)
 for(const [i,name] of ['Precintos','Termocontraíbles'].entries()){
  const d=group(rack,'drawer_'+name,'slide',i?5.04:-5.04,0,0)
  box(d,black,9.96,2.62,.32);box(d,black,9.85,.22,6.91,0,-1.19,-3.6)
  for(const x of [-4.81,4.81])box(d,caseM,.2,2.36,6.9,x,0,-3.6)
  mesh(d,new T.PlaneGeometry(7,1.53),label(name,'#d4dcd7','#151e28'),0,0,.168)
  for(let j=0;j<6;j++){
   const piece=group(d,name+j,'grab',j*1.5-3.75,-.73,-3.55)
   if(i){mesh(piece,new T.CylinderGeometry(.34,.34,4.3,12,1,true),colors[j]).rotation.x=Math.PI/2;mesh(piece,new T.RingGeometry(.23,.34,12),colors[j],0,0,2.15)}
   else{box(piece,colors[j],.29,.11,5.82);box(piece,colors[j],.55,.42,.41,0,0,2.7)}
  }
 }

 const meter=get('Multímetro'),lcd=label('SIM —','#a7bda4','#13251e'),dial=get('Mando')
 get('lcd_value').removeFromParent()
 mesh(meter,new T.PlaneGeometry(5.48,2.57),lcd,0,2.91,-3.81).rotation.x=-Math.PI/2
 const head=get('lamp_head'),origin=head.position.clone()
 for(const n of ['Brazo005','Brazo007','Alimentación'])get(n)?.removeFromParent()
 for(const n of ['Brazo004','Brazo006'])get(n)?.removeFromParent()
 const bars=Array.from({length:4},()=>cyl(room,black,.265,.265,1,9,10))
 const hinge=get('Bisagra002'),pin=get('Pivote002'),base=new V(-47.7,2,-14)
 function light(p){
  const axis=p.clone().sub(base),length=axis.length()
  axis.normalize()
  const lift=new V(0,1,0).addScaledVector(axis,-axis.y)
  if(lift.lengthSq()<.0001)lift.set(-1,0,0)
  const knee=base.clone().lerp(p,.5).addScaledVector(lift.normalize(),Math.sqrt(Math.max(0,30.6**2-length**2/4)))
  hinge.position.copy(knee);pin.position.copy(knee);pin.position.z+=.88
  head.position.copy(p);get('Bisagra003').position.copy(p)
  bars.forEach((b,i)=>{
   const a=i<2?base:knee,d=i<2?knee:p
   b.position.lerpVectors(a,d,.5);b.position.z+=i%2-.5
   b.scale.y=a.distanceTo(d);b.quaternion.setFromUnitVectors(new V(0,1,0),d.clone().sub(a).normalize())
  })
  get('Pivote003').position.copy(p).add(new V(0,0,.88));aimLamp()
 }
 const fan=get('Extractor_4_pulgadas'),flat=get('Cooler_4_in')
 flat.removeFromParent()
 const rotor=group(fan,'Aspas',null,0,0,1.71)
 const blade=mat(0x475057,.32);blade.side=T.DoubleSide
 for(let i=0;i<7;i++){
  const vane=group(rotor,'',null);vane.rotation.z=i*2*Math.PI/7
  plate(vane,blade,[[.75,-.29],[2,-1.21],[4.33,-1.55],[4.71,-.21],[4.43,.56],[2.87,.22],[1.02,.53]],.07)
 }

 const foliage=get('Maceta').children.filter(o=>o.name.startsWith('Poto')).map(o=>[o,o.rotation.z])
 for(const [i,n] of ['Punta_roja','Punta_negra'].entries()){
  const probe=get(n);probe.clear();probe.position.set(6.55+i*1.54,.81,5.42)
  const grip=i?black:red
  cyl(probe,grip,.46,.41,6.5,3.25)
  cyl(probe,grip,.68,.68,.36,6.55)
  cyl(probe,grip,.21,.42,1.04,7.25)
  cyl(probe,steel,.09,.15,1.9,8.72)
  cyl(probe,gold,.012,.09,.48,9.91)

 }
 const station=get('Station'),iron=get('iron'),selector=get('Selector')
 const knob=group(station,'Perilla',null,3.03,4.53,6.58)
 knob.rotation.z=2.92
 cyl(knob,rubber,1.57,1.57,.35,0,24).rotation.x=Math.PI/2
 box(knob,red,.17,1,.12,0,.9,.2)
 const screen=label('SLEEP','#08171d','#96f7ef')
 mesh(station,new T.PlaneGeometry(6.46,2.6),screen,-1.74,5.39,5.85)
 const kit=precision({room,scene,get,group,mesh,box,cyl,mat,label,steel,black,red,gold,caseM,rubber,driver,cutter,flux,meter,dial,head,render,sound,notify,lcd})
 const original=head.quaternion.clone()
 let heat=0,pitch=0,angle=0,mode=0,fxTimer,level=0,lastTemp=performance.now(),lastReadout=''
 function aimLamp(){
  head.quaternion.copy(original).premultiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),pitch)).premultiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),angle))
  cool.position.copy(new V(.042,-.04,.058).applyAxisAngle(new V(1,0,0),pitch).applyAxisAngle(new V(0,1,0),angle)).addScaledVector(head.position,.01)
  beam.position.copy(cool.position)
  beam.target.position.copy(new V(.094,-.13,.136).applyAxisAngle(new V(1,0,0),pitch).applyAxisAngle(new V(0,1,0),angle)).addScaledVector(head.position,.01)
  beam.visible=cool.visible=kit.state.lamp;kit.power()
  cool.intensity=.012
  render()
 }
 function tilt(value){pitch=T.MathUtils.clamp(value,-.65,.65);aimLamp()}
 function rotate(delta){angle+=delta;aimLamp()}
 const beam=new T.SpotLight(0xfff1de,.024,.84,.73,.58)
 scene.add(beam,beam.target)
 const tipMaterial=mat(0xc4b9aa,.57,.31)
 get('FX_heat').traverse(o=>{if(o.isMesh)o.material=tipMaterial})
 // Keep the source fixed at the joint even when the iron moves away.
 const emissions=[]
 function plume(p,kind='joint'){
  if(level<.2)return
  const duration=kind==='joint'?540:kind==='flux'?225:300
  const power=kind==='joint'?1:kind==='flux'?.54:.32
  const start=performance.now()
  emissions.push({p:p.clone(),start,duration,power,next:start})
  effects()
 }
 function stain(f){tipMaterial.color.setHex(0xc4b9aa).lerp(new T.Color(0x151313),f)}
 const haze=document.createElement('canvas');haze.width=haze.height=64
 const ctx=haze.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32)
 grad.addColorStop(0,'#e1e6f9');grad.addColorStop(1,'#e1e6f900');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
 const puff=new T.CanvasTexture(haze)
 const count=112
 const geo=new T.BufferGeometry()
 const centers=new T.BufferAttribute(new Float32Array(count*3),3)
 const life=new T.BufferAttribute(new Float32Array(count),1)
 geo.setAttribute('position',centers);geo.setAttribute('age',life)
 const density=new T.BufferAttribute(new Float32Array(count),1)
 geo.setAttribute('density',density)
 const vapour=new T.ShaderMaterial({
  uniforms:{cloud:{value:puff}},
  vertexShader:`attribute float age;attribute float density;varying float strength;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.0);
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp(((4.0+age*32.0)*(.65+density*2.))/max(.08,-p.z),1.,112.);
   strength=density*smoothstep(0.,.09,age)*pow(1.-age,1.6);}`,
  fragmentShader:`uniform sampler2D cloud;varying float strength;
  void main(){gl_FragColor=vec4(vec3(.96,.97,1.),texture2D(cloud,gl_PointCoord).a*strength);}`,
  transparent:true,depthWrite:false
 })
 const smoke=new T.Points(geo,vapour);smoke.visible=false;smoke.frustumCulled=false;scene.add(smoke)
 smoke.name='Vapor de soldadura'
 const pool=Array.from({length:count},()=>({p:new V(),end:0}))
 let cursor=0,nextTip=0
 function emit(p,now,power){
  const a=pool[cursor++%count],hot=Math.min(1,level/5)
  a.p.copy(p);a.p.y+=.0008
  a.start=now;a.duration=920+Math.random()*420;a.end=now+a.duration
  a.speed=.093+.056*hot+Math.random()*.019
  a.phase=Math.random()*6.28
  a.density=power*(.64+.36*hot)
 }
 function animate(){
  if(document.hidden)return
  const now=performance.now(),t=now/1000
  const dt=Math.min(1,(now-lastTemp)/1000);lastTemp=now
  level+=Math.sign(heat-level)*Math.min(Math.abs(heat-level),dt*(heat>level?1.25:.68))
  const text=level===0&&!heat?'SLEEP':(heat?'L'+heat:'OFF')+' '+Math.round(level*20)+'%'
  if(text!==lastReadout){screen.print(text);lastReadout=text}
  if(timer)rotor.rotation.z=(t*3.6)%(Math.PI*2)
  foliage.forEach(([o,a],i)=>o.rotation.z=a+(timer?.075*Math.sin(t*4+i*.53):0))
  const tip=iron.localToWorld(new V(0,-1,0)),vent=fan.localToWorld(new V(0,0,2))
  const out=iron.parent===scene&&level>.2
  if(out&&now>=nextTip){
   if(!emissions.length)emit(tip,now,.009+.003*level)
   nextTip=now+55
  }
  for(let i=emissions.length-1;i>=0;i--){
   const e=emissions[i]
   while(e.next<=now&&e.next<e.start+e.duration){
    const f=(e.next-e.start)/e.duration
    emit(e.p,e.next,.31*e.power*(1-.75*f))
    e.next+=15
   }
   if(now>=e.start+e.duration)emissions.splice(i,1)
  }
  let live=0
  const step=Math.min(dt,.08)
  for(const a of pool){
   if(now>=a.end)continue
   const age=(now-a.start)/a.duration,p=a.p
   p.y+=step*a.speed
   p.x+=step*(.018+age*.060)*(Math.sin(6*t-age*10)+.45*Math.sin(a.phase))
   p.z+=step*(.007+age*.029)*Math.cos(4*t-age*7+a.phase)
   if(timer)p.lerp(vent,1-Math.exp(-step*age*6))
   centers.setXYZ(live,p.x,p.y,p.z);life.setX(live,age);density.setX(live,a.density);live++
  }
  smoke.visible=live>0;geo.setDrawRange(0,live)
  if(live)centers.needsUpdate=life.needsUpdate=density.needsUpdate=true
  render(false)
  if(!timer&&level===heat&&!out&&!live&&!emissions.length){clearInterval(fxTimer);fxTimer=null}
 }
 function effects(){
  if(!fxTimer)fxTimer=setInterval(animate,32)
  animate()
 }
 function settings(){return {heat,angle,pitch,mode}}
 function apply(state={}){
  pitch=state.pitch||0;heat=state.heat||0;angle=state.angle||0;mode=state.mode||0
  knob.rotation.z=2.92-heat*1.07;lastTemp=performance.now()
  dial.rotation.y=-.67+mode*1.2;lcd.print(['SIM —','ALT mm','CONTACT'][mode])
  aimLamp();effects()
 }
 function turn(o){
  if(o===selector||o===dial||o.parent===dial||o.parent===knob){
   if(o.parent===knob)heat=(heat+1)%6
   else mode=(mode+1)%3
   apply(settings());sound(270,.038);return true
  }
  return false
 }
 function slide(close){
  if(muted||!window.AudioContext)return
  ac??=new AudioContext();ac.resume()
  const sr=ac.sampleRate,b=ac.createBuffer(1,Math.ceil(sr*.42),sr),data=b.getChannelData(0)
  let low=0,body=0
  for(let i=0;i<data.length;i++){
   const t=i/sr,n=Math.random()*2-1
   low+=.14*(n-low);body+=.023*(low-body)
   const tail=Math.max(0,t-.295)
   data[i]=(low-body)*.27*Math.sin(Math.PI*Math.min(1,t/.31))*(.85+.15*Math.sin(165*t))+
    (t>.295?1:0)*Math.exp(-tail*43)*(body*1.3+.13*Math.sin(tail*(close?665:910)))*(close?1:.57)
  }
  const src=ac.createBufferSource();src.buffer=b;src.playbackRate.value=.95+Math.random()*.1;src.connect(ac.destination);src.start()
 }
 light(origin)
 let ac,hum,wind,timer,muted=false
 function sound(hz=330,d=.085){
  if(muted||!window.AudioContext)return
  ac??=new AudioContext()
  if(ac.state==='suspended')ac.resume()
  const t=ac.currentTime,a=ac.createOscillator(),g=ac.createGain()
  a.type='triangle';a.frequency.value=hz;a.frequency.exponentialRampToValueAtTime(hz*.44,t+d)
  g.gain.value=.085;g.gain.exponentialRampToValueAtTime(.0001,t+d)
  a.connect(g).connect(ac.destination);a.start();a.stop(t+d)
 }
 function motor(){
  wind?.stop();wind=null;hum?.stop();hum=null
  if(!timer||muted||!window.AudioContext)return
  ac??=new AudioContext();ac.resume()
  hum=ac.createOscillator();hum.frequency.value=92;hum.type='triangle'
  const g=ac.createGain();g.gain.value=.027;hum.connect(g).connect(ac.destination);hum.start()
  const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  wind=ac.createBufferSource();wind.buffer=noise;wind.loop=true
  const filter=ac.createBiquadFilter();filter.frequency.value=580
  wind.connect(filter).connect(g);wind.start()
 }
 function toggle(){
  timer=!timer;effects();motor();document.querySelector('#fan').textContent=timer?'Apagar extractor':'Encender extractor'
 }
 document.querySelector('#fan').onclick=toggle
 document.querySelector('#mute').onclick=e=>{muted=!muted;sound();motor();e.currentTarget.textContent=muted?'Activar audio':'Silenciar'}
 let last
 function pose(o,hit){
  if(kit.probe(o,hit)){
   const both=kit.probes.every(p=>p.parent===scene)
   lcd.print(mode===2?(both?'2 / 2':'1 / 2'):mode?'SIM '+Math.round(hit.point.y*1000)+'mm':'SIM —')
   return true
  }
  if(o!==meter&&o!==driver&&o.name!=='iron')return false
  if(o===meter){
   const state=hit?.object||null
   if(hit)lcd.print(mode===2?'CONTACT':'SIM '+Math.round(hit.point.y*1000)+'mm')
   if(last!==state){if(!hit)lcd.print('SIM —');if(hit&&!last){sound(1540,.14);notify('Tester · altura virtual sobre la mesa en mm')}last=state}
   if(!hit)return false
   o.position.copy(hit.point);o.position.x+=hit.point.x>0?-.105:.105;o.position.y=.001;o.position.z=T.MathUtils.clamp(o.position.z,-.063,.063);o.rotation.set(0,hit.point.x>0?.35:-.35,0)
  }else{
   if(!hit)return false
   const v=new V(hit.point.x>0?.52:-.52,1,o===driver?.24:.6).normalize()
   if(hit.face){const normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld));if(normal.y>=0)v.lerp(normal,.45).normalize()}
   o.quaternion.setFromUnitVectors(new V(0,o===driver?-1:1,0),v)
   o.position.copy(hit.point).addScaledVector(v,o===driver?(kit.state.bit<0?.1178:.1285):.01)
  }
  return true
 }
 finishKit({room,render,get,mesh,plate,black,steel,red,gold,yellow,driver,cutter,flux,kit})
 finishEquipment({room,get,mesh,head,fan,rotor,bars,render})
 detailBench(room,render)
 finishTools(room,new Map([[steel,0],[gold,1],[rubber,3],[red,4],[yellow,5],[black,6],[caseM,2]]),render)
 return {read:t=>lcd.print(t),kit,effects,get level(){return level},plume,stain,head,light,origin,fan,tilt,toggle,turn,rotate,apply,settings,slide,pose,sound}
}
