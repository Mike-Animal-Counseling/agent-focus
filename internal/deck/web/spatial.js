// Software 3D renderer. Camera-space projection, flat shading, sorted faces and emissive accents.
const tau=2*Math.PI
function space(canvas,yaw,pitch,depth,zoom,center=.51){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const faces=[],sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch)
 function project([x,y,z]){
  const a=x*cy-z*sy,b=z*cy+x*sy,d=depth+b*cp-y*sp
  return [w*.5+zoom*a/d,h*center-zoom*(y*cp+b*sp)/d,d]
 }
 const shade=(color,f)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(color.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join('')
 function face(points,color,lit=false){
  const pts=points.map(project)
  if(pts.some(p=>p[2]<.15))return
  faces.push({pts,color,lit,d:pts.reduce((a,p)=>a+p[2],0)/pts.length})
 }
 function box(x,y,z,width,height,length,color,a=0,lit=false){
  const sn=Math.sin(a),cs=Math.cos(a)
  const pts=range(8).map(i=>{
   const xx=(i&1?1:-1)*width/2,zz=(i&2?1:-1)*length/2
   return [x+xx*cs-zz*sn,y+(i&4?1:-1)*height/2,z+xx*sn+zz*cs]
  })
  ;[[0,1,3,2],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6],[4,5,7,6]].forEach((ids,i)=>{
   face(ids.map(j=>pts[j]),lit?color:shade(color,[.45,.83,.65,.92,.74,1.22][i]),lit)
  })
 }
 function orb(x,y,z,r,color,glow=false){
  const [a,b,d]=project([x,y,z])
  if(d>.2)faces.push({a,b,d:d-r*.4,r:r*zoom/d,color,glow})
 }
 function draw(){
  faces.sort((a,b)=>b.d-a.d)
  for(const f of faces){
   if(f.pts){
    c.beginPath();f.pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
    c.fillStyle=f.color;c.strokeStyle=f.color;c.lineWidth=.7
    if(f.lit){c.shadowColor=f.color;c.shadowBlur=11}
    c.fill();c.stroke();c.shadowBlur=0
   }else{
    const {a,b,r,color}=f
    const g=c.createRadialGradient(a-r*.35,b-r*.43,0,a,b,r)
    g.addColorStop(0,shade(color,1.95));g.addColorStop(.43,color);g.addColorStop(1,shade(color,.42))
    c.beginPath();c.arc(a,b,r,0,tau);c.fillStyle=g
    if(f.glow){c.shadowColor=color;c.shadowBlur=18}
    c.fill();c.shadowBlur=0
   }
  }
 }
 return {c,project,face,box,orb,draw}
}
function sky(canvas,t,weather=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#090f2c');g.addColorStop(.38,weather?'#af3862':'#5425a4');g.addColorStop(.62,'#251352');g.addColorStop(1,'#101026')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=1;i<104;i++){
  const x=(i*i*97.23+t*(weather?130:2))%w,y=i*73.7%h
  c.fillStyle=i%2?'#a0dbffb0':'#ffffff6a';c.fillRect(x,y,i%3+1,weather?12:2)
 }
 const x=w*.7,y=h*.25,r=h*.135
 const sun=c.createLinearGradient(0,y-r,0,y+r)
 sun.addColorStop(0,'#fff8ba');sun.addColorStop(1,'#f55798')
 c.fillStyle=sun;c.shadowColor='#ff6998';c.shadowBlur=38;c.beginPath();c.arc(x,y,r,0,tau);c.fill();c.shadowBlur=0
 for(let j=0;j<5;j++){c.fillStyle='#542582';c.fillRect(x-r,y+j*r*.19,2*r,1+j*1.3)}
}
function robot(canvas,t,level,skin,activity,tap=false){
 sky(canvas,t)
 const busy=activity?.count>0,failed=Object.values(activity?.agents||{}).some(a=>a.failed)
 const {box,orb,draw}=space(canvas,Math.sin(t*.83)*.42,.21,9,720)
 const y=Math.sin(t*2)*.14,color=['#ff9c32','#7d66f4','#22dbc5','#ff5889','#6db9ff','#fabe4c'][skin]
 const lamp=failed?'#ff576d':busy?'#ffe888':'#6efae7'
 box(0,y-.75,.15,1.55,1.35,1.1,color)
 box(0,y+.36,0,2.32,1.57,1.45,color)
 box(0,y+.36,-.79,2.06,1.24,.2,'#15162f')
 box(0,y+.13,-.93,.36,.056,.06,lamp,0,true)
 box(0,y-.83,-.52,.68,.32,.23,'#363960')
 for(let i=-1;i<=1;i++)box(i*.16,y-.83,-.67,.07,.15,.09,lamp,0,true)
 for(const side of [-1,1]){
  box(side*.21,y+.18,-.96,.08,.1,.06,lamp,0,true)
  box(side*.69,y+.11,-.94,.19,.06,.06,'#ff7799')
 }
 for(const s of [-1,1]){
  box(.46*s,y+.53,-.92,.17,Math.sin(t*3)>.96?.05:.36,.07,lamp,0,true)
  orb(1.2*s,y+.32,0,.36,'#50557e')
  orb(1.46*s,y+.32,-.05,.16,lamp,true)
  orb(1.15*s,y+(tap?.25:-.87)+Math.sin(t*(busy?8:2))*s*.2,tap?-1.1+Math.cos(t*13)*.4:-.15,.29,color)
  orb(.49*s,y-1.46,0,.29,'#9097b8')
  if(level>0)box(s*.6,y+1.28,0,.18,.45,.18,color)
  if(level>1)box(1.29*s,y-.5,.66,1.4,.24,.76,'#b9abff',s*.45)
  if(level>2)orb(Math.sin(t)*2.3*s,y+Math.cos(t)*s,.2,.14,'#ffcb62',true)
 }
 box(0,y+1.35,0,.075,.5,.075,'#959dc2')
 orb(0,y+1.65,0,.15,lamp,true)
 if(failed)for(let i=0;i<4;i++)orb(.8+i*.13,1+(t+i*.25)%1,0,.16,'#8b849e')
 if(level===4)box(0,y+1.15,0,1.8,.12,1.45,'#ffc550',0,true)
 draw()
}
function dimension(id,kind,d){
 const root=$('arena'),board=$('board'),controls=$('controls')
 const canvas=node('canvas',board,'universeGame')
 canvas.width=800;canvas.height=670
 const secret=lastEvent==='secret',mode=secret?1:kind-120
 let s=restore?.scene||{t:0,score:restore?.score||0,x:0,y:0,tx:0,ty:0,spawn:0,items:[],vx:2.2,vy:7,angle:.6,tool:0,hit:0}
 const pink='#fe4679',mint='#43f8dc',gold='#ffbf45',purple='#9557ff',ink='#272651'
 let frame,prior=timekeeper.now(),down=null,dragged=false,plots=[]
 const clamp=(a,l,r)=>Math.max(l,Math.min(r,a))
 function refresh(){
  $('arcTitle').textContent=secret?u('secret'):deck[id][2]
  $('score').textContent=say('score')+' '+s.score+'  /  ★ '+high(id)
  $('hint').textContent=tr(cosmos[mode][3])
  if(secret)$('copy').textContent=tr(cosmos[1][3])
  summary=['arc_result',s.score,high(id)]
 }
 function score(v){
  s.score=Math.max(0,s.score+v)
  if(s.score>high(id))saveData('best-'+id,s.score)
  tone(v>0?680:135,.12);refresh()
  if(v<0)s.hit=.24
 }
 function input(i){
  if(mode===0)s.tx=clamp(s.tx+i,-1,1)
  if(mode===1)s.tx=clamp(s.tx+i,-2.3,2.3)
  if(mode===2)s[i<0?'left':'right']=s.t+.19
  if(mode===3)s.angle+=i*.32
 }
 const keyboard=e=>{
  if(timekeeper.paused())return
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault()
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')input(e.key==='ArrowLeft'?-1:1)
  if(mode===1&&['ArrowUp','ArrowDown'].includes(e.key))s.ty=clamp(s.ty+(e.key==='ArrowUp'?1:-1),-1.55,1.55)
 }
 document.addEventListener('keydown',keyboard)
 const button=(v,fn)=>{const b=node('button',controls,'',v);b.onclick=fn;return b}
 if(mode!==1){
  button('◀',()=>input(-1))
  if(mode===3)['🌲','⌂','⚑','×'].forEach((v,i)=>{
   const b=button(v,()=>{s.tool=i;[...controls.children].forEach(el=>el.classList.toggle('chosen',el===b))})
   b.classList.toggle('chosen',s.tool===i)
  })
  button('▶',()=>input(1))
 }
 const point=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*800/b.width,(e.clientY-b.top)*670/b.height]}
 canvas.onpointerdown=e=>{
  const [x,y]=point(e);down=x;dragged=false;canvas.setPointerCapture(e.pointerId)
  if(mode===0)s.tx=clamp(Math.round((x-400)/166),-1,1)
  if(mode===2)input(x<400?-1:1)
  if(mode===1)canvas.onpointermove(e)
 }
 canvas.onpointermove=e=>{
  const [x,y]=point(e)
  if(mode===1){s.tx=clamp((x-400)/135,-2.3,2.3);s.ty=clamp((330-y)/135,-1.55,1.55)}
  if(mode===3&&down!==null&&Math.abs(x-down)>3){s.angle+=(x-down)/145;down=x;dragged=true}
 }
 canvas.onpointercancel=()=>down=null
 canvas.onpointerup=e=>{
  down=null
  if(mode!==3||dragged)return
  const [x,y]=point(e)
  const tile=plots.map(([a,b,key])=>[Math.hypot(a-x,(b-y)*1.5),key]).sort((a,b)=>a[0]-b[0])[0]
  if(!tile||tile[0]>70)return
  const key=tile[1]
  if(s.tool===3)delete profile.island[key]
  else{if(profile.island[key]===undefined)score(1);profile.island[key]=s.tool}
  saveProfile()
 }
 function race(dt){
  const road=mode===0,t=s.t
  const {box,orb,draw,face}=space(canvas,0,road?.245:.03,road?5:5.9,road?630:780,road?.69:.5)
  s.x+=(s.tx-s.x)*Math.min(1,dt*12);s.y+=(s.ty-s.y)*Math.min(1,dt*12)
  const speed=(road?8:6)+d*2+(secret?3:0),offset=t*speed%2
  for(let i=0;i<15;i++){
   const z=i*2-offset+1
   if(road){
    face([[-2.4,-1,z-1],[2.4,-1,z-1],[2.4,-1,z+1],[-2.4,-1,z+1]],i%2?'#282545':'#302e56')
    for(const side of [-1,1]){
     box(side*2.34,-.88,z,.1,.15,2,i%2?mint:purple,0,true)
     box(side*.73,-.965,z,.055,.04,.92,'#e4caff')
     const h=1.1+Math.sin((i+Math.floor(t*speed/2))*2+side)*.9
     box(side*3.25,h-1,z,1,2*h,1.45,ink)
     box(side*3.25,h*2-1,z,.96,.075,1.45,pink,0,true)
    }
   }else for(const side of [-1,1])box(3.25*side,Math.sin(i+Math.floor(t*speed/2))*1.7,z,.035,.035,1.5,mint,0,true)
  }
  if(s.spawn<=t){
   s.items.push({z:20,x:road?(pick(3)-1)*1.46:Math.random()*4-2,y:road?-.42:Math.random()*2.6-1.3,good:pick(3)!==0})
   s.spawn=t+(secret?.48:1.08-d*.18)
  }
  const x=s.x*(road?1.46:1),y=road?-.48:s.y
  s.items=s.items.filter(o=>{
   o.z-=speed*dt
   if(Math.abs(o.z)<.54&&Math.hypot(x-o.x,y-o.y)<.82){score(o.good?3:-2);return false}
   if(o.good){
    if(road)for(let j=0;j<14;j++)orb(o.x+.55*Math.cos(j*tau/14),o.y+.56*Math.sin(j*tau/14),o.z,.105,gold,j%4===0)
    else box(o.x,o.y,o.z,.47,.6,.47,mint,t*3,true)
   }else if(road)box(o.x,o.y,o.z,1.02,.9,.55,pink)
   else orb(o.x,o.y,o.z,.43,pink)
   return o.z>-.9
  })
  const lean=(s.tx-s.x)*-.2
  box(x,y,0,road?1.07:.46,.32,1.45,road?'#ff594e':'#91bcfa',lean)
  box(x,y+.24,.12,.6,.26,.72,ink,lean)
  for(const a of [-1,1]){
   if(road)for(const z of [-.44,.45])box(x+a*.51,y-.13,z,.22,.4,.36,'#16172b')
   else box(x+a*.47,y+a*lean,-.04,.92,.12,.54,purple,a*.4)
   box(x+a*.32,y,-.77,.24,.08,.06,road?gold:mint,0,true)
   box(x+a*.32,y-.1,-.99,.055,.045,.44+Math.sin(t*33)*.1,mint,0,true)
  }
  draw()
 }

 function pin(dt){
  const {box,orb,draw}=space(canvas,0,.98,10,810,.47)
  for(let i=-3;i<=3;i++){
   box(0,-.36,i,5.2,.18,.99,i%2?'#25244e':'#2a2956')
   for(const a of [-1,1])box(a*2.35,-.11,i,.045,.08,.55,i%2?mint:gold)
  }
  const bumps=[[-1,1.7],[1,1.7],[0,.36],[-1.56,-.4],[1.56,-.4]]
  for(const side of [-1,1]){
   box(side*2.58,0,0,.15,.36,7.3,purple)
   box(side*2.58,.21,0,.1,.04,7.3,mint,0,true)
  }
  box(0,0,3.62,5.3,.35,.16,purple)
  for(const [x,z] of bumps){orb(x,0,z,.47,pink);orb(x,.34,z,.22,gold,true)}
  const bats=[-1,1].map(a=>{
   const active=s[a<0?'left':'right']>s.t,angle=active?.56:-.27
   const x=a*(1.93-.88*Math.cos(angle)),z=-2.35+.88*Math.sin(angle)
   box(x,.08,z,1.78,.2,.2,active?gold:mint,-a*angle,true)
   return {x,z,a,active,angle}
  })
  for(let i=0;i<4;i++){
   s.vy-=(4.4+d)*dt/4;s.y+=s.vy*dt/4;s.x+=s.vx*dt/4
   if(Math.abs(s.x)>2.29){s.x=Math.sign(s.x)*2.29;s.vx*=-1}
   if(s.y>3.3){s.y=3.3;s.vy=-Math.abs(s.vy)}
   for(const [x,z] of bumps){
    const dx=s.x-x,dz=s.y-z,r=Math.hypot(dx,dz)||.01
    if(r<.66){
     const dot=(s.vx*dx+s.vy*dz)/r
     s.x=x+.67*dx/r;s.y=z+.67*dz/r
     if(dot<0){s.vx-=(2*dot-1)*dx/r;s.vy-=(2*dot-1)*dz/r;score(1)}
    }
   }
   for(const b of bats){
    const dx=s.x-b.x,dz=s.y-b.z,cos=Math.cos(b.angle),sin=Math.sin(b.angle)
    if(Math.abs(-dx*b.a*cos+dz*sin)<1&&Math.abs(dx*b.a*sin+dz*cos)<.36&&s.vy<0){
     s.vy=b.active?9.3:Math.max(1,-s.vy*.48);s.vx=-b.a*(b.active?3.5:1.7);s.y+=.09
    }
   }
   if(s.y< -3.5){s.y=-2.1;s.x=2.18;s.vx=-1.6;s.vy=8;score(-1)}
  }
  orb(s.x,.29,s.y,.225,'#d7faff',true);draw()
 }
 function island(){
  const {project,box,orb,draw,face}=space(canvas,s.angle,.72,12,950,.52)
  if(!profile.seeded){
   Object.assign(profile.island,{'0,0':1,'1,1':0,'-1,1':0,'0,2':2,'-2,0':0})
   profile.seeded=true;saveProfile()
  }
  for(let i=0;i<9;i++){
   const a=tau*i/9
   box(Math.sin(a)*3.55,-1.4+Math.cos(s.t+i)*.24,Math.cos(a)*3.55,.38,.48,.38,'#8e75f3',a)
  }
  plots=[]
  for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
   if(Math.hypot(x,z)>2.38+d*.48)continue
   const id=x+','+z
   const extent=.64+Math.max(0,2.4-Math.hypot(x,z))*.61
   box(x,-extent/2,z,.98,extent,.98,'#745383')
   if((x+z)%3===0)box(x,-extent,z,.54,.72,.54,'#4e3f81')
   box(x,0,z,.99,.18,.99,(x+z)%2?'#41b997':'#58cca4')
   plots.push([...project([x,.1,z]).slice(0,2),id])
   const type=profile.island[id]
   if(type===0){box(x,.42,z,.15,.7,.15,'#945a52');orb(x,.88,z,.45,'#54dc98')}
   if(type===1){
    box(x,.43,z,.77,.7,.72,'#ffdcaa');box(x,.87,z,.84,.23,.82,'#ed646d')
    box(x,.44,z-.38,.22,.32,.04,ink)
    box(x+.38,.44,z,.06,.2,.22,gold,0,true)
    for(const a of [-1,1]){
     face([[x-.47,.96,z+a*.44],[x+.47,.96,z+a*.44],[x+.47,1.35,z],[x-.47,1.35,z]],a>0?'#ef5670':'#fa986c')
    }
   }
   if(type===2){box(x,.83,z,.42,1.52,.42,'#f67565');box(x,1,z,.44,.4,.44,'#ffefd8');orb(x,1.72,z,.24,gold,true)}
  }
  draw()
 }
 function loop(now){
  if(now!==prior&&(now-prior<15||document.hidden)){frame=timekeeper.frame(loop);return}
  const dt=Math.min(.045,Math.max(0,(now-prior)/1000));prior=now
  s.t+=dt
  sky(canvas,s.t,lastEvent==='rain'||secret)
  if(mode<2)race(dt);else if(mode===2)pin(dt);else island()
  if(s.hit>0){canvas.getContext('2d').fillStyle='rgba(255,60,95,'+s.hit+')';canvas.getContext('2d').fillRect(0,0,800,670);s.hit-=dt}
  frame=timekeeper.frame(loop)
 }
 root.hidden=false;document.body.classList.add('arcading');refresh();loop(prior)
 return {refresh,state:()=>s,dispose(){timekeeper.cancel(frame);document.removeEventListener('keydown',keyboard);board.replaceChildren();controls.replaceChildren();root.hidden=true;document.body.classList.remove('arcading')}}
}
function monster(canvas,boss,room,loot){
 sky(canvas,0)
 const {box,orb,draw}=space(canvas,.36,.24,9,480)
 const color=loot?'#f7bc50':boss?'#ed5088':['#9374ff','#52d1dd','#629def'][room%3]
 if(loot){
  box(0,0,0,3,1.8,1.5,color)
  box(0,.2,0,3.05,.2,1.55,'#533b79')
  box(0,0,-.85,.5,.55,.21,'#ffce52',0,true)
 }else{
  orb(0,0,0,1.32,color)
  for(const a of [-1,1]){
   box(a*.61,.06,-1.23,.29,.43,.28,'#272340')
   box(a*.61,.12,-1.4,.15,.17,.08,'#ffe8f4',0,true)
   orb(a*1.47,-.22,0,.47,color)
   box(a*.86,1.12,0,.38,.68,.4,boss?'#ffbe63':color)
   if(boss)box(a*1.76,.44,.26,1.3,.55,.44,'#fb7e74',a*.3)
  }
  if(boss)box(0,1.35,0,.44,.74,.55,'#ffbe63')
 }
 draw()
}
