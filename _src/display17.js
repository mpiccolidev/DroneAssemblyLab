import * as T from 'three'

export function manual(ctx,{title,index,count,active,done,mode,tip,position,charge,profile}){
 const W=1024,H=576
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function text(str,x,y,size,color='#e4edef',width=950){
  ctx.fillStyle=color;ctx.font='bold '+size+'px "Segoe UI",sans-serif';ctx.fillText(str,x,y,width)
 }
 const lime='#c6fa69',muted='#92adb5'
 rect(0,0,W,H,'#111c22')
 rect(0,0,W,77,'#1d303a');rect(31,24,7,31,lime)
 text('DAL   /   MANUAL DE BANCO',56,50,26)
 text(active?mode.toUpperCase():'FPV    •    01',798,49,24,lime,195)
 rect(30,100,510,404,'#162931')
 for(let i=0;i<24;i++)rect(43+i*21,111,1,378,'#223842')
 for(let i=0;i<18;i++)rect(42,120+i*21,485,1,'#223842')
 ctx.save();ctx.translate(286,297);ctx.lineJoin='round'
 function outline(x,y,w,h,angle=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.strokeStyle='#98becd';ctx.lineWidth=2
  rect(-w/2,-h/2,w,h,'#28404a');ctx.strokeRect(-w/2,-h/2,w,h);ctx.restore()
 }
 for(const x of [-1,1])for(const y of [-1,1]){
  const a=Math.atan2(112*y,102*x)
  outline(x*51,y*56,153,18,a)
  for(const r of [14,23,62]){
   ctx.beginPath();ctx.arc(x*102,y*112,r,0,Math.PI*2)
   ctx.strokeStyle=r===62?'#527785':'#b0cbd3';ctx.lineWidth=2;ctx.stroke()
  }
 }
 outline(0,0,51,203);outline(0,9,42,43);outline(0,81,30,20)
 if(position){
  const x=position.x*1390,y=position.z*1300
  ctx.strokeStyle=lime;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.stroke()
  rect(x-3,y-3,6,6,lime)
 }
 ctx.restore()
 text('01   /   VISTA SUPERIOR',48,132,16,muted)
 text(active?(done?'COMPLETADO':'OPERACIÓN  '+String(index+1).padStart(2,'0')+'   /   '+count):'TALLER   /   EN ESPERA',573,157,23,lime)
 text(title,573,221,42,'#f1f6f6',417)
 const words=tip.split(' ');let line='',y=279
 ctx.font='bold 26px "Segoe UI"'
 for(const word of words){
  if(ctx.measureText(line+word).width>408){text(line,573,y,26,muted);line='';y+=35}
  line+=word+' '
 }
 text(line,573,y,26,muted)
 text(done?profile:active?'BATERÍA   '+charge:'Seleccioná Armar',573,460,25,lime)
 rect(30,533,963,8,'#324751');rect(30,533,963*index/count,8,lime)
}

export function notebook(pc,block,display){
 const black=new T.MeshStandardMaterial({color:0x262a30,roughness:.56})
 const deep=new T.MeshStandardMaterial({color:0x101316})
 const metal=new T.MeshStandardMaterial({color:0x878a8e,metalness:.72})
 const red=new T.MeshStandardMaterial({color:0xc3242d})
 block(pc,0,.004,0,.166,.008,.125,black)
 const lid=new T.Group();lid.position.set(0,.008,-.058);lid.rotation.x=-.24;pc.add(lid)
 block(lid,0,.057,0,.166,.115,.006,deep)
 const screen=new T.Mesh(new T.PlaneGeometry(.151,.097),display)
 screen.position.set(0,.059,.0032);lid.add(screen)
 for(const x of [-.063,.063])block(pc,x,.009,-.058,.022,.007,.009,metal)
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512
 const c=canvas.getContext('2d')
 c.fillStyle='#080b0c';c.fillRect(0,0,1024,512);c.font='22px monospace'
 const rows=['Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12','1 2 3 4 5 6 7 8 9 0 - + DEL','TAB Q W E R T Y U I O P [ ]','CAP A S D F G H J K L Ñ : ↵','↑ Z X C V B N M , . / ↑ ↑','Fn Ctrl Alt ─ ─ ─ ─ ─ Alt Ctrl ← ↓ →']
 rows.forEach((row,j)=>row.split(' ').forEach((key,i)=>{
  c.fillStyle=i===12&&j===3?'#345479':'#292c30';c.fillRect(5+i*78,4+j*85,73,78)
  c.fillStyle='#d3d6d8';c.fillText(key,15+i*78,36+j*85)
 }))
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const keys=new T.Mesh(new T.PlaneGeometry(.15,.069),new T.MeshStandardMaterial({map}))
 keys.rotation.x=-Math.PI/2;keys.position.set(0,.0085,-.015);pc.add(keys)
 block(pc,0,.0084,.043,.048,.001,.028,deep)
 for(const x of [-.018,0,.018])block(pc,x,.009,.025,.016,.002,.006,black)
 const dot=new T.Mesh(new T.CylinderGeometry(.0027,.0027,.002,12),red);dot.position.set(.001,.0097,-.009);pc.add(dot)
}
