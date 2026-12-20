import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import './config.css'
const tabs=['Conexión','Receptor','Modos','Perfil','Verificación']
const profiles=['Suave','Normal','Ágil']
const source='https://sketchfab.com/3d-models/lenovo-thinkpad-l410-open-16f1a19af9e6431f83ec5ef13e106435'
export function laptop(pc,render,save){
 const dialog=document.createElement('dialog')
 dialog.id='flightDesk'
 document.body.append(dialog)
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=576
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const lcd=new T.Mesh(new T.PlaneGeometry(.149,.084),new T.MeshBasicMaterial({map,toneMapped:false}))
 lcd.position.set(0,.068,-.0497)
 const axes=[0,0,0]
 let loaded=false,connected=false,page=0,cfg={},draft={},mode=0
 function load(){
  if(loaded)return
  loaded=true
  new GLTFLoader().load('./laptop/thinkpad-l410.glb',({scene})=>{
   const bounds=new T.Box3().setFromObject(scene,true)
   const center=bounds.getCenter(new T.Vector3())
   scene.scale.setScalar(.0104)
   scene.position.set(-center.x*.0104,0,-center.z*.0104)
   scene.traverse(o=>{if(o.isMesh){o.material.map.anisotropy=4;o.castShadow=true}})
   pc.add(scene,lcd);render()
  },undefined,()=>{loaded=false})
 }
 function screen(){
  ctx.fillStyle='#161c23';ctx.fillRect(0,0,1024,576)
  ctx.fillStyle='#ffc52a';ctx.fillRect(0,90,1024,6)
  ctx.font='bold 38px Arial';ctx.fillText('DAL   /   CONFIGURADOR',38,60)
  ctx.fillStyle=connected?'#9af4c9':'#c3c9ce';ctx.fillText(connected?'USB • SIM':'SIN USB',790,60)
  tabs.forEach((name,i)=>{
   ctx.fillStyle=page===i?'#ffca35':'#c9cdd3';ctx.font='26px Arial';ctx.fillText(name,38,162+i*74)
  })
  ctx.fillStyle='#e9edf0';ctx.fillRect(270,125,720,408)
  ctx.fillStyle='#202631';ctx.font='bold 36px Arial'
  ctx.fillText(!connected?'Conectá el USB':cfg.ok?'Prueba completada':tabs[page],310,190)
  for(let i=0;i<4;i++){
   ctx.fillStyle='#bcc7ce';ctx.fillRect(320,250+i*52,570,26)
   ctx.fillStyle=['#dc5f51','#40a685','#5688c1','#e6ac2c'][i];ctx.fillRect(320,250+i*52,connected?([...axes.map(v=>285+v*2.8),mode?560:12][i]):0,26)
  }
  ctx.font='26px Arial';ctx.fillStyle='#28313a';ctx.fillText('Perfil   /   '+profiles[cfg.profile||0],320,496)
  map.needsUpdate=true;render()
 }
 const btn=(id,label,disabled=false)=>'<button id="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
 function draw(){
  axes.fill(0);screen()
  const complete=draft.rx&&draft.aux&&draft.profile!=null
  const rows=[
   '<h2>Controladora virtual</h2><p>El USB conecta la notebook con el dron del taller. Vamos a comprobar el receptor, asignar un interruptor y guardar un perfil.</p><div class="fdStatus">USB virtual conectado · Sin acceso a hardware real</div>'+btn('fdNext','Comprobar receptor →'),
   '<h2>Monitor de canales</h2><p>Mové cada eje más del 15 % en cualquier dirección. Cuando los tres tengan una marca, centrá y validá.</p>'+['Alabeo','Cabeceo','Guiñada'].map((name,i)=>'<label>'+name+'<input type="range" min="-100" max="100" value="0" data-axis="'+i+'"><output>0 %</output></label>').join('')+btn('fdCenter','Centrar y validar',true),
   '<h2>Interruptor de modo</h2><p>Asigná AUX 1 a la vista de entrenamiento. Probá el interruptor para verificar que cambia el indicador.</p><label><input type="checkbox" id="fdAssign" '+(draft.aux?'checked':'')+'> AUX 1 · Entrenamiento</label>'+btn('fdSwitch','Probar interruptor')+'<p id="fdSignal">Inactivo</p>'+btn('fdNext','Elegir perfil →',!draft.aux),
   '<h2>Respuesta del simulador</h2><p>Elegí cómo responde la previsualización al mover el control. El cambio se aplica cuando escribís el perfil.</p><div class="choices">'+profiles.map((s,i)=>'<button data-profile="'+i+'" aria-pressed="'+(draft.profile===i)+'">'+s+'</button>').join('')+'</div><label>Entrada<input id="fdStick" type="range" min="0" max="100" value="50"><output id="fdOut"></output></label>'+btn('fdWrite','Guardar en la controladora virtual',!complete)+(!complete?'<p>Validá receptor, interruptor y perfil para continuar.</p>':''),
   '<h2>Lectura de la controladora</h2><p>'+(cfg.saved?'Perfil guardado · '+profiles[cfg.profile]+'<br>Receptor verificado · AUX 1 asignado':'Guardá un perfil desde la pestaña Perfil.')+'</p>'+btn('fdTest','Ejecutar prueba virtual',!cfg.saved||!complete||draft.profile!==cfg.profile)+'<div class="fdStatus">'+(cfg.ok?'✓ Configuración verificada · Ya podés encender el modelo virtual.':'Prueba pendiente')+'</div>'
  ]
  dialog.innerHTML='<header><strong>DAL <span>/ CONFIGURADOR</span></strong><small>USB · SIMULACIÓN</small>'+btn('fdClose','Cerrar ×')+'</header><div class="fdGrid"><div class="fdNav">'+tabs.map((s,i)=>'<button data-page="'+i+'" aria-current="'+(page===i)+'">'+(i+1)+'　'+s+'</button>').join('')+'</div><article><div class="fdTitle">'+tabs[page]+'</div>'+rows[page]+'</article></div><small>Modelo 3D · <a href="'+source+'" target="_blank" rel="noopener">Lenovo ThinkPad L410 — AquaEquinox</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · Texturas recomprimidas y pantalla interactiva</small>'
  const q=s=>dialog.querySelector(s)
  q('#fdClose').onclick=()=>dialog.close()
  dialog.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{page=+b.dataset.page;draw()})
  if(q('#fdNext'))q('#fdNext').onclick=()=>{page++;draw()}
  if(page===1){
   const touched=new Set()
   dialog.querySelectorAll('[data-axis]').forEach(r=>r.oninput=()=>{
    if(Math.abs(+r.value)>15)touched.add(r)
    axes[+r.dataset.axis]=+r.value;screen();r.nextElementSibling.textContent=(touched.has(r)?'✓ ':'')+r.value+' %'
    q('#fdCenter').disabled=touched.size<3
   })
   q('#fdCenter').onclick=()=>{axes.fill(0);draft.rx=true;page=2;draw()}
  }
  if(page===2){
   mode=0
   q('#fdAssign').onchange=()=>{draft.aux=false;q('#fdNext').disabled=true;q('#fdSignal').textContent='Inactivo';mode=0}
   q('#fdSwitch').onclick=()=>{
    if(!q('#fdAssign').checked){q('#fdSignal').textContent='Primero asigná AUX 1';return}
    mode=1-mode;draft.aux=true;q('#fdNext').disabled=false
    q('#fdSignal').textContent=mode?'Entrenamiento activo':'Inactivo';screen()
   }
  }
  if(page===3){
   dialog.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>{draft.profile=+b.dataset.profile;draw()})
   const r=q('#fdStick')
   r.oninput=()=>q('#fdOut').textContent=draft.profile==null?'—':Math.round(100*Math.pow(r.value/100,[1.65,1,.6][draft.profile]))+' %'
   r.oninput()
   q('#fdWrite').onclick=()=>{cfg={...draft,saved:true,ok:false};page=4;save({...cfg});draw()}
  }
  if(page===4)q('#fdTest').onclick=()=>{cfg={...cfg,ok:!!(cfg.rx&&cfg.aux&&cfg.profile!=null)};save({...cfg});draw()}
 }
 function open(){
  if(!connected)return
  draft={...cfg};page=cfg.saved?4:0;mode=0;draw();dialog.showModal()
 }
 return {open,update(visible,usb,data){
  cfg=data;connected=visible&&usb
  if(!connected&&dialog.open)dialog.close()
  if(visible){load();screen()}
 }}
}

