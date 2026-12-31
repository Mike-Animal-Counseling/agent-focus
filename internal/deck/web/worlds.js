// Four additional groups. Their saves start after the first 312 cards.
sections.push('经营|經營|Management|経営','导航|導航|Navigation|航路','符号推理|符號推理|Symbols|記号','物理挑战|物理挑戰|Physics|物理')
const worlds=[
 ['♧','月球农场|月球農場|Moon Farm|月面農園','空地播种，浇水两次再收获。别让作物枯萎。|空地播種，澆水兩次再收穫。別讓作物枯萎。|Plant, water twice, then harvest before crops wilt.|種をまき水を2回やり、枯れる前に収穫。'],
 ['☀','能源调度|能源調度|Grid Manager|電力管理','白天充电，夜间放电。保持电量在范围内。|白天充電，夜間放電。保持電量在範圍內。|Charge by day, discharge at night. Keep within capacity.|昼に充電、夜に放電。容量内に保とう。'],
 ['▤','货运码头|貨運碼頭|Cargo Dock|積み荷','给当前货物选船，装满全部货舱。|給當前貨物選船，裝滿全部貨艙。|Assign each shipment to a ship. Fill all holds exactly.|荷物を船に割り振り全て満載にしよう。'],
 ['♨','面包工坊|麵包工坊|Bakery|パン工房','点烤箱开火，指针进入绿色区域时取出。|點烤箱開火，指針進入綠色區域時取出。|Start ovens. Take bread out in the green zone.|焼き始めて緑の範囲で取り出そう。'],
 ['♦','跳蚤市场|跳蚤市場|Flea Market|蚤の市','低价买入，高价卖出。库存最多三件，每回合价格变化。|低價買入，高價賣出。庫存最多三件，每回合價格變化。|Buy low and sell high. Hold up to three items. Prices change each turn.|安く仕入れ高く売ろう。所持は3個まで。毎回価格が変化。'],
 ['⌂','旅店管家|旅店管家|Night Clerk|宿の番人','按客人的住宿天数分房。房满时让时间前进一天。|按客人的住宿天數分房。房滿時讓時間前進一天。|Assign guests by length of stay. Advance a day when full.|宿泊日数を見て部屋を選ぼう。満室なら翌日へ。'],
 ['✈','航向修正|航向修正|Heading|進路修正','执行一串左右转向，选出最终朝向。|執行一串左右轉向，選出最終朝向。|Apply the quarter turns. Pick the final heading.|左右に90度ずつ回し最後の向きを選ぼう。'],
 ['⚓','潮汐航道|潮汐航道|Tide Run|潮の道','每走一步潮水都会推你一次。抵达旗帜。|每走一步潮水都會推你一次。抵達旗幟。|The tide pushes after each step. Reach the flag.|一歩ごとに潮で流される。旗を目指そう。'],
 ['◎','环线地铁|環線地鐵|Metro Loop|環状線','沿环线按步数跳站，停在指定车站。|沿環線按步數跳站，停在指定車站。|Jump the indicated stops around the loop. Land on the flag.|環状線で指定駅数ずつ進み旗の駅へ。'],
 ['⇄','双船靠港|雙船靠港|Twin Ports|二つの港','两个船左右反向移动。让两船同时到达各自的旗。|兩艘船左右反向移動。讓兩船同時抵達各自的旗。|Boats mirror horizontal moves. Dock both at their flags.|左右が逆の2隻を同時に旗へ。'],
 ['✦','跃迁地图|躍遷地圖|Jump Map|ワープ地図','只能沿直线跳当前格的数字步，抵达星星。|只能沿直線跳當前格的數字步，抵達星星。|Jump exactly the indicated distance in a straight line to reach the star.|数字の歩数だけ直進して星へ。'],
 ['◉','风向标|風向標|Wind Rose|風向計','看箭头路线，选出从中心出发的终点。|看箭頭路線，選出從中心出發的終點。|Follow the arrows in your head from the center. Tap the endpoint.|中央から矢印をたどった終点をタップ。'],
 ['⊙','星球代数|星球代數|Planet Math|星の計算','从两个等式推算图案的数值。|從兩個等式推算圖案的數值。|Use two equations to solve for the symbol.|2つの式から記号の値を求めよう。'],
 ['∞','括号工匠|括號工匠|Bracket Forge|括弧工房','按正确顺序闭合所有括号。|按正確順序閉合所有括號。|Close the open brackets in order.|正しい順に括弧を閉じよう。'],
 ['↦','图腾替换|圖騰替換|Totem Shift|記号変換','根据上方替换表，翻译下面的符号串。|根據上方替換表，翻譯下面的符號串。|Translate the sequence with the symbol key.|対応表に従って記号列を変換。'],
 ['☷','缺口拼词|缺口拼詞|Link Pieces|断片つなぎ','按目标顺序拼接符号碎片。|按目標順序拼接符號碎片。|Join fragments to recreate the target sequence.|断片を並べて見本を再現。'],
 ['♜','王冠排序|王冠排序|Crown Order|王冠の順序','根据大小关系，从小到大点选图案。|根據大小關係，從小到大點選圖案。|Use the comparisons. Select smallest to largest.|大小関係から小さい順に選ぼう。'],
 ['∴','印章鉴定|印章鑑定|Stamp Check|印鑑鑑定','找到与样本旋转后完全相同的印章。|找到與樣本旋轉後完全相同的印章。|Find the rotated copy of the sample stamp.|見本を回転した印を探そう。'],
 ['☄','流星投篮|流星投籃|Moon Shot|月面シュート','点空中位置瞄准并投球，落入金色篮筐。|點空中位置瞄準並投球，落入金色籃筐。|Tap above the ball to launch it into the gold hoop.|ボールの上をタップし金のリングへ投げよう。'],
 ['◒','轨道刹车|軌道煞車|Orbit Brake|軌道ブレーキ','点击启动刹车，靠惯性停在金色圆弧内。|點擊啟動煞車，靠慣性停在金色圓弧內。|Tap to brake. Coast to a stop inside the gold arc.|タップで減速し金の弧に止まろう。'],
 ['↗','弹射台|彈射台|Bank Shot|反射ショット','点墙瞄准，球至少反弹一次再碰到星星。|點牆瞄準，球至少反彈一次再碰到星星。|Aim at a wall. Hit the star after at least one bounce.|壁を狙い1回以上反射させて星へ。'],
 ['☁','月面着陆|月面著陸|Soft Landing|月面着陸','点按发动机减速，让着陆器低速落地。|點按引擎減速，讓登陸器低速落地。|Tap to thrust. Touch down at low speed.|タップで逆噴射してゆっくり着陸。'],
 ['⚖','平衡木|平衡木|Tilt Table|バランス台','点左右倾斜木板，让球停留在中央绿区。|點左右傾斜木板，讓球停留在中央綠區。|Tap either side to tilt. Keep the ball in the green center.|左右を押して台を傾け緑の中央で球を保とう。'],
 ['⌁','摆锤快递|擺錘快遞|Pendulum Drop|振り子便','点一下松开摆锤，让货物落入下方盒子。|點一下鬆開擺錘，讓貨物落入下方盒子。|Tap to release the swinging parcel into the box.|タップで振り子の荷物を箱へ落とそう。']
]
games.push(...worlds.map(([icon,title,rule],i)=>[['beat','snap','dice','play'][Math.floor(i/6)],icon,title,rule]))
function worldGame(k,d,{grid,board,tools,cells,button,control,done,award,later,refresh,setCue,lock,animate}){
 const m=k-96,n=4+d,N=n*n,ids=range(N),rand=a=>a[pick(a.length)]
 const icons=shuffle(['★','◆','♣','♥','☀','♫','☂','✿','☾','▲','✈','●'])
 const cue=v=>{setCue(()=>String(v));refresh()}
 const btn=(v,fn)=>button(tools,v,fn)
 const retry=()=>control('retry',()=>lock())
 const every=(ms,fn)=>{function run(){if(fn()!==false)later(run,ms)}later(run,ms)}
 const arrows=['↑','→','↓','←'],dir=[-n,1,n,-1],x=i=>i%n,y=i=>Math.floor(i/n)
 const step=(i,j)=>ids.includes(i+dir[j])&&Math.abs(x(i)-x(i+dir[j]))<=1?i+dir[j]:i
 const moves=fn=>arrows.forEach((v,i)=>btn(v,()=>fn(i)))
 let tiles=[]
 const draw=(cols,a,fn)=>{tiles=cells(cols,a,fn);return tiles}
 const paint=a=>a.forEach((v,i)=>tiles[i].textContent=v)
 const on=(i,v)=>tiles[i].classList.toggle('on',v)
 if(m===0){
  const plots=range(6+3*d).map(()=>0),ages=plots.slice()
  const show=()=>paint(plots.map(v=>['＋','🌱','🌿','🍓'][v]))
  draw(3,plots,i=>{ages[i]=0;if(++plots[i]===4){plots[i]=0;award(2)}show()})
  every(1000,()=>{plots.forEach((v,i)=>{if(v&&++ages[i]>=5-d){plots[i]=0;award(-1)}});show()});show()
 }else if(m===1){
  let energy=5,turn=0
  const changes=range(n*2).map((_,i)=>(i%2?-1:1)*(2+pick(3)))
  const show=()=>cue('⚡ '+energy+'/10   '+(turn%2?'☾':'☀')+'  '+(turn+1)+'/'+changes.length)
  function options(){
   tools.replaceChildren();show()
   const sign=turn%2?-1:1
   for(const v of shuffle([1,Math.abs(changes[turn]),5+d]))btn((sign>0?'+':'−')+v,()=>{
    energy+=sign*v
    if(energy<0||energy>10)return done(false)
    if(++turn===changes.length)return done(true,n)
    options()
   })
  }
  options()
 }else if(m===2){
  const loads=range(n-1).map(()=>[1+pick(n),1+pick(n),1+pick(n)])
  const space=loads.map(a=>a.reduce((s,v)=>s+v)),cargo=shuffle(loads.flat())
  const show=()=>{cue('▣ '+cargo[0]+'   ·   × '+cargo.length);paint(space)}
  draw(n-1,space,i=>{if(space[i]<cargo[0])return;space[i]-=cargo.shift();on(i,!space[i]);if(!cargo.length)return done(true,n);show()})
  show();retry()
 }else if(m===3){
  const ovens=range(3+d).map(()=>0)
  draw(3,ovens,i=>{if(!ovens[i])ovens[i]=1;else{award(ovens[i]>=65?2:-1);ovens[i]=0}})
  every(70,()=>ovens.forEach((v,i)=>{
   if(v&&(ovens[i]+=2+d)>100){award(-1);ovens[i]=0}
   tiles[i].textContent=v?'🍞':'＋'
   tiles[i].style.background='linear-gradient(to top,'+(v>=65?'#65d7ad':'#bc774b')+' '+ovens[i]+'%,#514378 0)'
  }))
 }else if(m===4){
  let price=2,turn=0,cash=20,stock=0
  const show=()=>cue('◈ '+cash+'   ▣ '+stock+'   × '+(12+d*4-turn))
  function trade(q){
   if(stock+q<0||stock+q>3||cash<price*q)return
   stock+=q;cash-=price*q;turn++
   if(turn===12+d*4)return done(cash+stock*price>20,Math.max(1,cash+stock*price-20))
   price=1+pick(9);show();buy.textContent='+ ▣  −'+price;sell.textContent='− ▣  +'+price
  }
  const buy=btn('+ ▣  −2',()=>trade(1)),sell=btn('− ▣  +2',()=>trade(-1))
  btn('→',()=>trade(0));show()
 }else if(m===5){
  const rooms=range(n).map(()=>0)
  let stay=1+pick(n),day=1
  const show=()=>{cue('☀ '+day+'/7   ·   ♟ × '+stay);paint(rooms.map(v=>v||'＋'))}
  draw(3,rooms,i=>{if(rooms[i])return;rooms[i]=stay;award(Math.min(stay,8-day));stay=1+pick(n);show()})
  btn('☀ →',()=>{if(++day>7)return done();rooms.forEach((v,i)=>rooms[i]=Math.max(0,v-1));show()});show()
 }
 else if(m===6){
  const start=pick(4),turns=range(n).map(()=>rand([-1,1])),goal=turns.reduce((a,b)=>(a+4+b)%4,start)
  cue(arrows[start]+'  '+turns.map(v=>v===1?'↷':'↶').join(' '))
  moves(i=>done(i===goal))
 }else if(m===7){
  let pos=0,turn=0
  const winds=range(n).map(()=>pick(4))
  // Derive the destination from a legal walk, then let the player find a route.
  const drift=(p,i,t)=>step(step(p,i),winds[t%n])
  let goal=0
  for(let t=0;t<n*2;t++)goal=drift(goal,pick(4),t)
  if(!goal)goal=drift(0,winds[0]===3?2:1,0)||drift(0,2,0)
  function show(){cue('≈ '+arrows[winds[turn%n]]);paint(ids.map(i=>i===pos?'⛵':i===goal?'⚑':''));ids.forEach(i=>on(i,i===pos))}
  const go=j=>{pos=drift(pos,j,turn++);show();if(pos===goal)done(true,n)}
  draw(n,ids,i=>{const j=dir.indexOf(i-pos);if(j>=0&&step(pos,j)===i)go(j)})
  moves(go);retry();show()
 }else if(m===8){
  const stations=ids.filter(i=>!x(i)||x(i)===n-1||!y(i)||y(i)===n-1)
  const loop=[...range(n),...stations.filter(i=>x(i)===n-1&&y(i)>0),...stations.filter(i=>y(i)===n-1&&x(i)<n-1).reverse(),...stations.filter(i=>!x(i)&&y(i)>0&&y(i)<n-1).reverse()]
  let pos=0
  const goal=1+pick(loop.length-1),show=()=>{paint(ids.map(i=>i===loop[pos]?'🚇':i===loop[goal]?'⚑':loop.includes(i)?'·':''));ids.forEach(i=>on(i,i===loop[pos]))}
  draw(n,ids,()=>{});show()
  for(const v of [n-1,n])btn('↻ '+v,()=>{pos=(pos+v)%loop.length;show();if(pos===goal)done(true,n)})
 }else if(m===9){
  let a=0,b=n-1
  const mirror=[0,3,2,1]
  const ga=(1+pick(n-1))*n+pick(Math.floor(n/2)),gb=y(ga)*n+n-1-x(ga)
  const show=()=>paint(ids.map(i=>i===a?'▲':i===b?'●':i===ga?'△':i===gb?'○':''))
  draw(n,ids,()=>{});show()
  moves(i=>{a=step(a,i);b=step(b,mirror[i]);show();if(a===ga&&b===gb)done(true,n)})
 }else if(m===10){
  const values=ids.map(()=>1+pick(n-1))
  // Guarantee a route, with decoy jumps elsewhere.
  const route=[0]
  while(route.at(-1)!==N-1){
   const i=route.at(-1),horizontal=x(i)<n-1&&(y(i)===n-1||pick(2))
   values[i]=1+pick(n-1-(horizontal?x(i):y(i)))
   route.push(i+values[i]*(horizontal?1:n))
  }
  let pos=0
  draw(n,values.map((v,i)=>i===N-1?'★':v),i=>{
   if((x(i)!==x(pos)&&y(i)!==y(pos))||Math.abs(x(i)-x(pos))+Math.abs(y(i)-y(pos))!==values[pos])return
   on(pos,false);pos=i;on(pos,true);if(pos===N-1)done(true,n)
  })
  on(0,true);btn('↺',()=>{on(pos,false);pos=0;on(0,true)})
 }else if(m===11){
  const size=3+d*2,start=(size*size-1)/2
  let end=start
  const seq=range(n).map(()=>{
   const j=rand(range(4).filter(i=>[end>=size,end%size<size-1,end<size*(size-1),end%size>0][i]))
   end+=[-size,1,size,-1][j];return arrows[j]
  })
  cue(seq.join(' '));draw(size,range(size*size).map(i=>i===start?'●':''),i=>done(i===end))
 }else if(m===12){
  const a=1+pick(n),b=1+pick(n*2),[p,q]=icons
  cue(p+' × '+n+' = '+a*n+'   ·   '+q+' + '+p+' = '+(a+b)+'   ·   '+q+' ?')
  draw(3,shuffle(range(6+3*d).map(i=>b+i-Math.min(b-1,3))),(_,el)=>done(+el.textContent===b))
 }else if(m===13){
  const seq=range(n).map(()=>pick(3))
  let suffix=''
  const prefix=seq.map(i=>'([{'[i]).join('')
  const show=()=>cue(prefix+'  '+suffix)
  show()
  draw(3,[')',']','}'],i=>{if(seq.pop()!==i)return done(false);suffix+=')]}'[i];show();if(!seq.length)done(true,n)})
 }else if(m===14){
  const key=icons.slice(0,n),seq=range(n).map(()=>pick(n))
  node('div',board,'legend',key.map((v,i)=>v+' → '+(i+1)).join('   '))
  const show=()=>cue(seq.map(i=>key[i]).join(' '))
  show();draw(3,range(n).map(i=>i+1),i=>{if(i!==seq.shift())return done(false);if(!seq.length)done(true,n);else show()})
 }else if(m===15){
  const pieces=range(n).map(i=>icons.slice(2*i,2*i+2).join('')),options=shuffle(pieces)
  const show=()=>cue(pieces.join(''))
  show();draw(3,options,(i,b)=>{if(options[i]!==pieces.shift())return done(false);b.disabled=true;on(i,true);if(!pieces.length)done(true,n);else show()})

 }else if(m===16){
  const order=icons.slice(0,n),options=shuffle(order)
  cue(shuffle(order.slice(1).map((v,i)=>order[i]+'<'+v)).join('  '))
  draw(3,options,(i,b)=>{if(order.shift()!==options[i])return done(false);b.disabled=true;on(i,true);if(!order.length)done(true,n)})
 }else if(m===17){
  const shape=shuffle(range(9)).slice(0,n-1),goal=pick(n)
  const rotated=shape.map(i=>i%3*3+2-Math.floor(i/3))
  const stamp=a=>range(3).map(r=>range(3).map(c=>a.includes(r*3+c)?'●':'·').join('')).join('\n')
  node('div',board,'stamp',stamp(shape))
  draw(3,range(n).map(i=>{
   if(i===goal)return stamp(rotated)
   const decoy=rotated.filter((_,j)=>j!==i%rotated.length)
   decoy.push(rand(range(9).filter(j=>!rotated.includes(j))))
   return stamp(decoy)
  }),i=>done(i===goal,n)).forEach(b=>b.classList.add('stamp'))
  cue('↻ 90°')
 }else physics(m-18,d,board,done,animate)
}

// World units are CSS-independent. Fixed timesteps keep trajectories stable.
function physics(mode,d,board,done,animate){
 const canvas=node('canvas',board,'physics')
 canvas.width=840;canvas.height=640
 const c=canvas.getContext('2d')
 c.scale(2,2)
 const gold='#ffca79',mint='#78f6d6',purple='#b9a5ff',pink='#ff819c'
 const stars=range(54).map(()=>[pick(420),pick(320),.4+(typeof journal==='undefined'?Math.random():journal.random())])
 const sky=c.createLinearGradient(0,0,420,320)
 sky.addColorStop(0,'#181637');sky.addColorStop(1,'#392161')
 const circle=(x,y,r,color)=>{
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 const line=(a,b,x,y,color,w=4)=>{
  c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.lineWidth=w;c.lineCap='round';c.strokeStyle=color;c.stroke()
 }
 const text=(s,x,y,color)=>{c.fillStyle=color;c.font='bold 19px Segoe UI';c.textAlign='center';c.fillText(s,x,y)}
 const ball=(x,y,color=mint)=>{
  circle(x,y,17,color+'25');circle(x,y,11,color);circle(x-3,y-4,3,'#ffffffad')
 }
 let x=50,y=258,vx=0,vy=0,time=0,active=false,finished=false
 let target=275+pick(90),radius=44-d*8,angle=0,speed=2+d*.6,bounces=0,held=0
 const gravity=435,omega=1.8+d*.22
 if(mode===1)target=(typeof journal==='undefined'?Math.random():journal.random())*Math.PI*2
 if(mode===2){x=80;y=150}
 if(mode===3){x=210;y=38}
 if(mode===4){x=100;y=180}
 if(mode===5){target=125+pick(170);radius=54-9*d}
 const end=ok=>{if(!finished){finished=true;done(ok,4+d)}}
 canvas.onpointerdown=e=>{
  if(finished)return
  const box=canvas.getBoundingClientRect()
  const a=(e.clientX-box.left)*420/box.width,b=(e.clientY-box.top)*320/box.height
  if(mode===3){vy=Math.max(-130,vy-91);active=true;return}
  if(mode===4){angle=a<210?-.14:.14;active=true;return}
  if(active)return
  if(mode===0){vx=(a-x)*1.2;vy=Math.min(-60,(b-y)*1.42)}
  if(mode===2){
   const scale=(220+d*60)/Math.max(1,Math.hypot(a-x,b-y))
   vx=(a-x)*scale;vy=(b-y)*scale
  }
  active=true
 }
 function update(dt){
  time+=dt
  if(mode===5&&!active){
   angle=.85*Math.sin(time*omega)
   const rate=.85*omega*Math.cos(time*omega)
   x=210+140*Math.sin(angle);y=20+140*Math.cos(angle)
   vx=140*Math.cos(angle)*rate;vy=-140*Math.sin(angle)*rate
  }
  if(!active)return
  if(mode===1){
   speed=Math.max(0,speed-3.7*dt)
   if(!speed)end(Math.cos(angle-target)>Math.cos(.58-d*.13))
  }else if(mode===4){
   vx+=(Math.sin(angle)*720-vx*.74)*dt
   x+=vx*dt
   held=Math.abs(x-210)<radius?held+dt:0
   if(held>.75)end(true)
   if(x<20||x>400)end(false)
  }else if(mode===2){
   x+=vx*dt;y+=vy*dt
   if(x<11||x>409){vx*=-1;bounces++;x=Math.max(11,Math.min(409,x))}
   if(y<11||y>309){vy*=-1;bounces++;y=Math.max(11,Math.min(309,y))}
   if(bounces&&Math.hypot(x-target,y-95)<radius)end(true)
   if(bounces>5)end(false)
  }else{
   vy+=(mode===3?128+d*38:gravity)*dt
   x+=vx*dt;y+=vy*dt
   if(y<16&&mode===3){y=16;vy=0}
   if(mode===3&&y>=274)end(vy<=95-15*d)
   if(mode!==3&&vy>0&&y>=(mode===5?274:243))end(Math.abs(x-target)<=radius)
   if(x<0||x>420)end(false)
  }
 }
 function scene(){
  c.fillStyle=sky;c.fillRect(0,0,420,320)
  for(const [a,b,r] of stars)circle(a,b,r,'#ffffff58')
  if(mode===0||mode===5){
   const h=mode===5?285:254
   line(target-radius,h,target-radius+8,h+23,gold);line(target+radius,h,target+radius-8,h+23,gold)
   line(target-radius+8,h+23,target+radius-8,h+23,gold)
   if(mode===5&&!active){line(210,20,x,y,purple);circle(210,20,6,gold)}
   if(mode===0&&!active)text('↗',80,223,gold)
   ball(x,y)
  }else if(mode===1){
   const width=.58-d*.13
   for(const [a,b,color] of [[0,2*Math.PI,'#5e5287'],[target-width,target+width,gold]]){
    c.beginPath();c.arc(210,160,110,a,b);c.lineWidth=12;c.strokeStyle=color;c.stroke()
   }
   ball(210+110*Math.cos(angle),160+110*Math.sin(angle));text(active?'▼':'⏸',210,166,mint)
  }else if(mode===2){
   circle(target,95,radius,gold+'35');text('★',target,102,gold);ball(x,y)
   text('↗ × '+bounces,210,303,purple)
  }else if(mode===3){
   const safe=vy<=95-15*d
   line(108,290,312,290,mint,7)
   text(Math.round(vy)+' ↓',340,40,safe?mint:pink)
   if(vy<0)line(x,y,x,y+26,gold,8)
   ball(x,y,safe?mint:pink)
   line(x-12,y+14,x+12,y+14,purple)
  }else{
   const h=a=>200+(a-210)*Math.tan(angle)
   line(20,h(20),400,h(400),purple,10)
   line(210-radius,h(210-radius),210+radius,h(210+radius),mint,10)
   ball(x,h(x)-16,gold);text('◀     '+Math.min(100,Math.round(held/.75*100))+'%     ▶',210,272,mint)
  }
 }
 let prior=typeof timekeeper==='undefined'?performance.now():timekeeper.now(),carry=0
 animate(now=>{
  carry+=Math.min(.06,(now-prior)/1000);prior=now
  while(carry>=1/120&&!finished){
   if(mode===1)angle+=speed/120
   update(1/120);carry-=1/120
  }
  scene()
  return !finished
 })
}
