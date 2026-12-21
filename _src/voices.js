import clips from './voices.json'

const easy=['inicio','brazos','motores','electronica','camara','tapa','bateria','helices']
const alerts=new Set(['corto','riesgo','quemada'])
const reactions=[
 ['Fuera del objetivo','aro'],['Alineá los centros','respiro'],
 ['Batería lista','lista'],['ESC verificado','paso'],
 ['Arrastrá el aro','lupa'],['Mesa dañada','quemada'],['Al soporte','soporte_boton'],
 ['En soporte','soporte_iron'],['Flux en la punta','flux_ok'],['Punta limpia','limpia'],
 ['Soldador apagado','apagado'],['Calentando','calor'],['Tocá el rollo','rollo'],
 ['Falta estaño','lejos'],['Limpiá la punta','sucia'],['Abrí el flux','flux'],
 ['Elegí una placa','practica'],['Punto ya','repetido'],['Punto simulado','practica_ok'],
 ['Corte hecho','cortar'],['Ya está cortado','cortado'],['Recorte descartado','recorte'],
 ['Tester · altura','altura'],['Partida recuperada','volver'],['Mesa ordenada','orden'],
 ['Herramienta cancelada','cancelar'],['Arrastrá para mover','herramienta'],['Punto de guardado','guardar'],
 ['No se pudo guardar','sin_guardar'],['Taller reiniciado','reinicio']
]
const replies={v20_bridge:'v20_zoom',v20_zoom:'v20_wait',v20_good:'v20_cooling',v20_clear:'v20_retest',v20_retest:'v20_calm',lupa:'lupa2',corto:'malla',bip:'bip_r',mate:'mate_r',chat1:'chat2',chat2:'chat3',chat6:'chat7',led:'cierre',cierre:'cierre_r',dejalo:'perdon',perdon:'manos'}
const audio=new Audio()
audio.id='castPlayer'
const ui=document.createElement('div')
ui.id='castSettings'
ui.innerHTML='<button id="castToggle" title="Voces del chat" aria-label="Voces del chat" aria-expanded="false"><svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14"/></svg></button><div hidden><label><input type="checkbox" checked> Voces</label><input type="range" aria-label="Volumen de voces" min="0" max="100" value="65"><label><input type="checkbox" checked> Subtítulos</label><button id="repeatLine">Repetir frase</button></div>'
document.querySelector('#openXR').before(ui)
document.body.append(audio)
const [sound,volume,captions]=ui.querySelectorAll('input')
const panel=ui.querySelector('div'),toggle=ui.querySelector('button')
toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))}
document.addEventListener('pointerdown',e=>{if(!ui.contains(e.target)&&!panel.hidden)toggle.click()})
let guide,active=false,state='',base='',tip='',current='',pending,idle,reply,timeout,serial=0,topic=0
let unlocked=navigator.userActivation?.hasBeenActive
const storage='dal.chat.audio'
try{
 const s=JSON.parse(localStorage.getItem(storage))
 if(s){sound.checked=s.sound;volume.value=s.volume;captions.checked=s.captions}
}catch{}
function paint(){
 if(!guide)return
 const b=guide.querySelector('b'),p=guide.querySelector('p')
 const line=clips[current]
 b.hidden=p.hidden=!captions.checked
 b.textContent=line?'@'+line[0]:'Guía'
 p.textContent=line?line[1]:tip
}
function stop(){
 serial++;clearTimeout(pending);clearTimeout(reply);clearTimeout(timeout)
 audio.onended=null;audio.pause();current=''
}
import audio20 from './audio20.json'
const available20=new Set(audio20)
function play(id){
 if(!active||!clips[id])return
 stop();clearTimeout(idle);current=id;paint()
 const n=serial
 function end(){
  if(n!==serial)return
  current='';paint()
  if(replies[id])reply=setTimeout(()=>play(replies[id]),650)
 }
 const fallback=()=>{if(n===serial)timeout=setTimeout(end,Math.max(2400,clips[id][1].length*65))}
 if(!sound.checked||!unlocked||id.startsWith('v20_')&&!available20.has(id)){fallback();return}
 audio.src='./voices/'+clips[id][0]+'/'+id+'.mp3'
 audio.onended=end
 audio.play().catch(fallback)
}
function settings(){
 audio.volume=Number(volume.value)/100
 audio.muted=!sound.checked
 toggle.style.opacity=sound.checked?'1':'.55'
 paint()
}
settings()
ui.oninput=()=>{settings();try{localStorage.setItem(storage,JSON.stringify({sound:sound.checked,volume:volume.value,captions:captions.checked}))}catch{}}
ui.querySelector('#repeatLine').onclick=()=>{play(current||base);toggle.click()}
document.addEventListener('click',()=>{if(!unlocked){unlocked=true;if(active&&current)play(current)}},{once:true,capture:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();clearTimeout(idle);paint()}})
export function say(id){
 if(!active||!clips[id]||document.hidden||current===id)return
 if(alerts.has(current)&&!alerts.has(id)&&!id.startsWith('v20_'))return
 play(id)
}
let screw=null
export function respond(message){
 if(screw&&active){
  if(message.startsWith('Punta incompatible')){
   if(!screw.warned){screw.warned=true;say(screw.bit)}
   return
  }
  if(/^(Fuera del objetivo|Apuntá al aro|Alineá los centros)/.test(message)){
   if(++screw.misses===2)say(screw.seated?'aro':'respiro')
   return
  }
 }
 const match=reactions.find(([prefix])=>message.startsWith(prefix))
 if(match)say(match[1])
}
export function narrate(node,visible,hard,index,b,seated,waiting,usb,on,help,measurement){
 guide=node;active=visible;tip=help
 const id=!b?on?'led':usb?'perfil':'fin':!hard?easy[index]:waiting?'espera':
 seated?({4:'hex15',5:'hex2',13:'ph00',14:'ph0'})[b.bit]:
 b.check&&measurement>=0?'medir_'+String(measurement+1).padStart(3,'0'):'paso_'+String(index+1).padStart(3,'0')
 const key=[visible,hard,index,b?.aux?b.name:"",id].join('/')
 if(state===key){paint();return}
 state=key;stop();clearTimeout(idle);base=id;paint()
 screw=null
 if(!active||document.hidden||b?.aux)return
 // Keep screw instructions available on demand without narrating every fastener.
 if(hard&&b?.bit!==undefined){
  screw={bit:seated?id:null,seated,warned:false,misses:0}
  return
 }
 pending=setTimeout(()=>play(id),b?.check?600:240)
 if(b&&!b.check&&!b.pin&&!waiting)idle=setTimeout(()=>{
  if(!current&&!document.hidden)say(['mate','chat6'][topic++%2])
 },45000)
}
