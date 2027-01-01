// The waiting universe. All profile data is local to this deck origin.
const cosmos=[
 ['play','⟡','极光飞驰|極光飛馳|Aurora Rally|オーロラレース','左右变道穿过金环，避开红色路障。|左右換道穿過金環，避開紅色路障。|Switch lanes through gold rings. Dodge red barriers.|左右に移動し金の輪を通ろう。赤い障害物に注意。'],
 ['snap','✧','星海漂流|星海漂流|Nebula Drift|星雲飛行','移动指针或用方向键采集水晶，躲开陨石。|移動指標或用方向鍵採集水晶，躲開隕石。|Steer with pointer or arrows. Collect crystals and dodge rocks.|指か矢印で結晶を集めて隕石を避けよう。'],
 ['beat','◉','脉冲弹珠|脈衝彈珠|Pulse Pinball|光のピンボール','点按左、右半场挥动挡板，撞击发光柱。|點按左、右半場揮動擋板，撞擊發光柱。|Tap either side to flip. Hit the glowing bumpers.|左右をタップしバンパーに当てよう。'],
 ['dice','♧','浮空群岛|浮空群島|Cloud Isles|空の島','点地块种树、盖房或造灯塔。拖动旋转岛屿。|點地塊種樹、蓋房或造燈塔。拖曳旋轉島嶼。|Tap to plant or build. Drag to orbit your island.|タップで植樹や建築。ドラッグで島を回そう。']
]
const cosmosStart=384, standardCount=396
games.push(...cosmos)
sections.push('立体世界|立體世界|3D Worlds|立体世界')
function loadData(key,fallback){
 try{return JSON.parse(localStorage.getItem('af-'+key))??fallback}catch{return fallback}
}
function saveData(key,val){try{localStorage.setItem('af-'+key,JSON.stringify(val));return true}catch{return false}}
const profile=Object.assign({draws:0,plays:0,xp:0,food:3,skin:0,room:1,hp:6,power:1,shield:0,events:0,ranks:{},foils:{},island:{},best:0,pet:0,bosses:0},loadData('galaxy',{}))
const saveProfile=()=>saveData('galaxy',profile)
const ranks=['N','R','SR','SSR','UR']
let lastRank='',lastEvent='',runningSession=false,sessionGeneration=null
const timekeeper=(()=>{
 const waits=new Map(),frames=new Map()
 let frozen=null,lost=0
 const now=()=>(frozen??performance.now())-lost
 const schedule=item=>{
  item.handle=setTimeout(()=>{waits.delete(item);if(typeof journal!=='undefined')journal.record('d');item.fn()},Math.max(0,item.due-now()))
 }
 function delay(fn,ms){
  const item={fn,due:now()+ms}
  waits.set(item,true);if(frozen===null)schedule(item);return item
 }
 function cancel(item){if(!item)return;clearTimeout(item.handle);waits.delete(item);cancelAnimationFrame(item.frame);frames.delete(item)}
 const eco=typeof location!=='undefined'&&location.search?.includes('eco=1')
 let lastFrame=-Infinity
 function start(item){item.frame=requestAnimationFrame(()=>{
  if(eco&&now()-lastFrame<32)return start(item)
  lastFrame=now()
  frames.delete(item)
  if(typeof journal!=='undefined')journal.record('f')
  item.fn(lastFrame)
 })}
 function step(t,type){
  frozen=t+lost
  if(type==='f'){
   const i=frames.keys().next().value
   if(i){frames.delete(i);i.fn(t)}
  }
  if(type==='d'){
   const i=Array.from(waits.keys()).sort((a,b)=>a.due-b.due)[0]
   if(i){waits.delete(i);i.fn()}
  }
 }
 function frame(fn){const item={fn};frames.set(item,true);if(frozen===null)start(item);return item}
 function pause(){
  if(frozen!==null)return
  frozen=performance.now()
  waits.forEach((_,i)=>clearTimeout(i.handle))
  frames.forEach((_,i)=>cancelAnimationFrame(i.frame))
 }
 function resume(){
  if(frozen===null)return
  lost+=performance.now()-frozen;frozen=null
  waits.forEach((_,i)=>schedule(i));frames.forEach((_,i)=>start(i))
 }
 return {step,now,delay,frame,cancel,pause,resume,paused:()=>frozen!==null}
})()
const U={
 hub:'我的宇宙|我的宇宙|My universe|マイ宇宙',three:'3D 乐园|3D 樂園|3D arcade|3D 広場',
 trail:'远征|遠征|Expedition|遠征',pet:'伙伴|夥伴|Buddy|相棒',museum:'荣誉馆|榮譽館|Trophies|実績',
 pack:'卡包工坊|卡包工坊|Card studio|カード工房',agents:'任务|任務|Agents|タスク',
 feed:'喂食|餵食|Feed|食べる',skin:'更换涂装|更換塗裝|Change finish|着せ替え',
 resume:'继续游戏|繼續遊戲|Resume|再開',paused:'进度已保留|進度已保留|Game saved|一時停止中',
 checkpoint:'上次游戏|上次遊戲|Last game|前のゲーム',remain:'预计剩余|預計剩餘|Est. left|残り目安',
 initial:'初始估计|初始估計|Initial estimate|初期推定',samples:'历史样本|歷史樣本|Prior runs|履歴',
 wins:'已结束|已結束|Ended|終了',fail:'任务出错|任務出錯|Task failed|エラー',
 noAgent:'离线试玩。启动托盘并连接 Agent 后可查看任务。|離線試玩。啟動托盤並連接 Agent 後可查看任務。|Offline preview. Connect an agent through the tray to see tasks.|オフライン。トレイで接続するとタスクが表示されます。',
 chest:'发现补给箱 · 食物 +3|發現補給箱 · 食物 +3|Supply cache · Food +3|補給箱 · 食料 +3',
 rain:'星雨 · 双倍经验|星雨 · 雙倍經驗|Star shower · Double XP|星の雨 · 経験値2倍',
 boss:'隐藏 Boss|隱藏 Boss|Secret boss|隠しボス',secret:'隐藏关卡 · 流星风暴|隱藏關卡 · 流星風暴|Hidden stage · Meteor storm|隠しステージ · 流星群',
 stage:'房间|房間|Room|部屋',strike:'攻击|攻擊|Strike|攻撃',guard:'防御反击|防禦反擊|Counter|反撃',
 rest:'休整|休整|Rest|休む',loot:'开宝箱|開寶箱|Open chest|宝箱を開く',gear:'升级武器|升級武器|Upgrade blade|武器強化',
 cleared:'胜利！选择战利品|勝利！選擇戰利品|Victory! Pick a reward|勝利！報酬を選ぼう',
 fallen:'远征结束 · 重新出发|遠征結束 · 重新出發|Run ended · Try again|遠征終了 · 再挑戦',
 monster:'星兽|星獸|Star beast|星獣',fight:'击败星兽获得装备。倒下后从第一层再出发。|擊敗星獸獲得裝備。倒下後從第一層再出發。|Beat beasts for gear. Fall and start a fresh run.|星獣を倒して装備を獲得。倒れると最初から。',
 petHelp:'完成游戏获得食物。每喂食 3 次进化，解锁新涂装。|完成遊戲獲得食物。每餵食 3 次進化，解鎖新塗裝。|Finish games for food. Every 3 meals unlock a new form and finish.|ゲームで食料を獲得。3食ごとに進化し新色を解放。',
 records:'个人记录|個人紀錄|Personal bests|自己ベスト',draws:'抽卡|抽卡|Draws|抽選',plays:'完成游戏|完成遊戲|Games finished|プレイ完了',
 add:'加入卡包|加入卡包|Add to pack|カードを追加',title:'卡片名称|卡片名稱|Card name|カード名',rule:'自定义挑战目标|自訂挑戰目標|Custom challenge goal|目標を入力',
 export:'导出分享|匯出分享|Export pack|書き出し',import:'导入卡包|匯入卡包|Import pack|読み込み',
 invalid:'请检查名称、目标、游戏编号或卡包容量。|請檢查名稱、目標、遊戲編號或卡包容量。|Check name, goal, game ID or pack size.|名前・目標・ゲーム番号・容量を確認。',
 packHelp:'选择游戏和难度，写下新目标。最多 40 张。仅支持数据卡包。|選擇遊戲和難度，寫下新目標。最多 40 張。僅支援資料卡包。|Choose a game and level, then add your goal. Up to 40 cards. Data only.|ゲームと難度を選び目標を設定。40枚まで。データのみ。',
 saved:'已保存|已儲存|Saved|保存済み',storage:'本地存储不可用|本機儲存空間不可用|Local storage unavailable|保存できません',
 idle:'待命|待命|Ready|待機',food:'食物|食物|Food|食料',random:'随机事件|隨機事件|Encounters|遭遇',rare:'稀有度|稀有度|Rarity|レア度',
 rank:'称号|稱號|Title|称号',pilot:'星际领航员|星際領航員|Star pilot|星の航海士',rookie:'见习探险家|見習探險家|Explorer|探検家',ace:'银河守护者|銀河守護者|Galaxy keeper|銀河の守護者'
}
const u=key=>tr(U[key])
const savedPack=loadData('custom',[])
const custom=Array.isArray(savedPack)?savedPack.filter(validCard).slice(0,40):[]
function validCard(c){return !!c&&Number.isInteger(c.game)&&c.game>=0&&c.game<124&&[0,1,2].includes(c.level)&&['name','goal'].every((k,i)=>typeof c[k]==='string'&&c[k].trim()&&c[k].length<=[40,110][i])}
function packCards(){return custom.map(c=>{
 const [art,,,rules]=games[c.game]
 return [art,[30,60,120][c.level],c.name,c.goal+' · '+tr(rules)]
})}
function reveal(id,random){
 const roll=Math.random()
 lastRank=ranks[roll<.01?4:roll<.06?3:roll<.21?2:roll<.51?1:0]
 if(!random)lastRank=profile.foils[id]||'N'
 profile.draws++
 if(ranks.indexOf(lastRank)>ranks.indexOf(profile.foils[id]))profile.foils[id]=lastRank
 if(random)profile.ranks[lastRank]=(profile.ranks[lastRank]||0)+1
 const chance=Math.random()
 lastEvent=!random?'':chance<.04&&id>=12&&!isStory(id)?'secret':chance<.10?'boss':chance<.2?'rain':chance<.30?'chest':''
 if(lastEvent)profile.events++
 if(lastEvent==='chest')profile.food+=3
 if(lastEvent==='boss'){profile.ambush=true;if(!profile.loot&&!profile.fallen)profile.enemy=0}
 card.dataset.rank=lastRank
 $('rankTag').textContent=lastRank
 saveProfile()
 if(!reduced){
  const count=6+8*ranks.indexOf(lastRank)
  for(let i=0;i<count;i++){
   const particle=node('span',$('stage'),'spark',i%3?'✦':'·')
   const a=i/count*Math.PI*2,r=100+Math.random()*190
   particle.style.color=['#bbafff','#82fadd','#6bcfff','#ff8ac7','#ffdb75'][ranks.indexOf(lastRank)]
   const anim=particle.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,offset:.25},{opacity:0,transform:'translate('+Math.cos(a)*r+'px,'+Math.sin(a)*r+'px) rotate(160deg)'}],{duration:710+pick(420),easing:'ease-out'})
   anim.onfinish=()=>particle.remove()
  }
 }
}
function checkpoint(){
 if(!timer||current<0)return
 saveData('checkpoint',{version:2,log:journal.save(),id:current,left:Math.max(1,Math.ceil((end-timekeeper.now())/1000)),score:summary?.[0]==='arc_result'?summary[1]:0,rank:lastRank,event:lastEvent,scene:arcade?.state?.()})
}
function suspend(){
 if(!timer||timekeeper.paused())return
 timekeeper.pause();checkpoint();$('pauseGame').showModal()
}
function resumeGame(){
 timekeeper.resume();$('pauseGame').close()
}
let restore=null
function recover(){
 const cp=loadData('checkpoint',null)
 if(!cp||!Number.isInteger(cp.id)||cp.left<=0||cp.left>3600||!deck[cp.id]||timer||busy||!Number.isFinite(cp.left))return
 restore=cp
 current=previous=cp.id;lastRank=cp.rank;lastEvent=cp.event
 card.dataset.rank=lastRank;$('rankTag').textContent=lastRank
 document.body.classList.add('selected')
 $('limits').hidden=true;$('reset').hidden=false;$('again').hidden=false
 begin();restore=null
}
function onActivity(a){
 if(a.offline)return
 if(!a.count)sessionGeneration=null
 if(runningSession&&(!a.count||!a.enabled))suspend()
 if(a.count&&a.enabled&&a.generation!==sessionGeneration){
  // Each work period supplies one free strike, including while the map is closed.
  const p=profile
  if(!p.loot&&!p.fallen){
   const boss=p.room%5===0||p.ambush
   if(!p.enemy){p.enemy=(boss?6:2)+pick(3)+Math.floor(p.room/3);p.intent=1+pick(boss?4:2)}
   p.enemy-=p.power
   if(p.enemy<=0){p.loot=true;p.best=Math.max(p.room,p.best);p.xp+=boss?50:10;if(boss)p.bosses++}
   saveProfile()
   if($('hub').open&&tab==='trail')openHub('trail')
  }
  if(timekeeper.paused())resumeGame()
  else if(!timer&&phase==='home'&&loadData('checkpoint',null))recover()
  sessionGeneration=a.generation
  if(!timer&&phase==='home'){
   const left=Math.max(0,...Object.values(a.agents||{}).map(v=>v.seconds))
   const recommended=[30,60,180].includes(a.limit)?a.limit:!left?60:left<60?30:left<120?60:left<180?120:180
   $('autoLimit').hidden=recommended!==120
   document.querySelector('#limits [data-n="'+recommended+'"]')?.click()
  }
 }
 runningSession=!!(a.count&&a.enabled)
}
function endRun(){
 if(!timer)return
 profile.plays++;profile.xp+=(lastEvent==='rain'?20:10);profile.food++
 saveProfile();saveData('checkpoint',null)
}
function statusLines(){
 if(!activity||activity.offline)return []
 const rows=Object.entries(activity.agents||{})
 const primary=['Codex','Claude Code','Gemini CLI']
 for(const name of primary)if(!rows.some(([s])=>s===name))rows.push([name,{}])
 return rows
}
function dashboard(){
 const host=$('panels');host.replaceChildren()
 if(!activity||activity.offline)node('p',host,'',u('noAgent'))
 for(const [name,a] of statusLines()){
  const row=node('div',host,'statRow')
  node('b',row,'',name)
  node('span',row,'',a.active?t('tasks',a.active)+' · '+(a.seconds?u('remain')+' ≈ '+a.seconds+'s':'◷ '+(a.elapsed||0)+'s'):a.failed?u('fail'):u('idle'))
  node('small',row,'',u('wins')+' '+(a.completed||0)+(a.active?' · '+(a.samples?u('samples')+' '+a.samples:u('initial')):''))
 }
}

let tab='trail',petFrame=0
function openHub(key){
 if(timer||busy)return
 tab=key
 const panel=$('panels'),nav=$('tabs')
 panel.replaceChildren();nav.replaceChildren()
 cancelAnimationFrame(petFrame)
 const btn=(parent,label,fn)=>{const b=node('button',parent,'',label);b.onclick=fn;return b}
 const act=(label,fn)=>btn(panel,label,fn)
 for(const k of ['trail','pet','museum','pack','agents']){
  btn(nav,u(k),()=>openHub(k)).setAttribute('aria-pressed',key===k)
 }
 const p=profile
 const change=fn=>()=>{fn();saveProfile();openHub(key)}
 const stat=(name,v)=>{const row=node('div',panel,'statRow');node('b',row,'',name);node('span',row,'',v)}
 if(key==='agents')dashboard()
 if(key==='trail'){
  const boss=p.room%5===0||p.ambush
  if(!p.enemy&&!p.loot&&!p.fallen){
   p.enemy=(boss?6:2)+pick(3)+Math.floor(p.room/3)
   p.intent=1+pick(boss?4:2);saveProfile()
  }
  const foe=node('canvas',panel,'foe');foe.width=680;foe.height=224
  monster(foe,boss,p.room,p.loot)
  node('p',panel,'',u('fight')+' '+tr('每次新等待自动攻击一次。|每次新等待自動攻擊一次。|Each new wait grants one free strike.|待ち時間ごとに自動で一撃。'))
  const strip=node('div',panel,'route')
  range(5).forEach(i=>node('b',strip,i===(p.room-1)%5?'here':'',i===4?'♛':String(1+i+5*Math.floor((p.room-1)/5))))
  stat(u('stage')+' '+p.room,'♥ '+p.hp+'   ⚔ '+p.power+'   ◈ '+p.shield)
  if(p.fallen)act(u('fallen'),change(()=>Object.assign(p,{hp:6,room:1,shield:0,power:1,enemy:0,ambush:false,fallen:false})))
  else if(p.loot){
   node('h3',panel,'',u('cleared'))
   const take=fn=>change(()=>{fn();p.loot=false;p.room++;p.ambush=false})
   act(u('gear')+' +1',take(()=>p.power++))
   act(u('rest')+' ♥ +4',take(()=>p.hp+=4))
   act(u('loot'),take(()=>{p.shield+=2+pick(4);p.food+=2}))
  }else{
   stat((boss?'♛ ':'✦ ')+u(boss?'boss':'monster'),'♥ '+p.enemy+'   →   −'+p.intent)
   function battle(guard){
    const hit=guard?Math.floor(p.power/2)+(p.intent>=2?2:0):p.power+pick(2)
    p.enemy-=hit
    if(p.enemy<=0){
     p.loot=true;p.best=Math.max(p.room,p.best);p.xp+=boss?50:10
     if(boss)p.bosses++
    }else{
     const damage=Math.max(0,p.intent-(guard?2:0))
     p.hp-=Math.max(0,damage-p.shield);p.shield=Math.max(0,p.shield-damage)
     p.intent=1+pick(boss?4:2);p.fallen=p.hp<=0
    }
   }
   act('⚔ '+u('strike'),change(()=>battle(false)))
   act('◈ '+u('guard'),change(()=>battle(true)))
   if(p.food>0)act(u('rest')+' ♥ +2',change(()=>{p.food--;p.hp+=2}))
  }
 }
 if(key==='pet'){
  if(window.documentPictureInPicture){
   const pin=act('↗ '+tr('桌面伙伴|桌面夥伴|Desktop buddy|デスクトップ相棒'),()=>popBuddy(pin))
  }
  const layer=node('canvas',panel,'buddy');layer.width=720;layer.height=360
  const level=Math.min(4,Math.floor(p.pet/3))
  const paint=ms=>{
   if(!$('hub').open||tab!=='pet')return
   if(!document.hidden)robot(layer,reduced?0:ms/1000,level,p.skin,activity)
   if(!reduced)petFrame=requestAnimationFrame(paint)
  }
  petFrame=requestAnimationFrame(paint)
  stat('PIP  ·  Lv. '+(level+1),'✦ '+p.pet+'    '+u('food')+' × '+p.food)
  node('p',panel,'',u('petHelp'))
  act('♥ '+u('feed'),change(()=>{p.food--;p.pet++;tone(730)})).disabled=p.food<1
  act(u('skin'),change(()=>p.skin=(p.skin+1)%(2+level)))
 }
 if(key==='museum'){
  stat(u('rank'),u(p.bosses?'ace':p.plays>=10?'pilot':'rookie')+' · '+p.xp+' XP')
  const ribbon=node('div',panel,'ribbon')
  ranks.forEach(r=>node('b',ribbon,'',r+' × '+(p.ranks[r]||0)).dataset.rank=r)
  for(const [name,v,goal] of [['draws',p.draws,100],['plays',p.plays,10],['stage',p.best,5],['boss',p.bosses,1],['random',p.events,10],['pet',p.pet,12]]){
   stat((v>=goal?'🏆 ':'◇ ')+u(name),v+' / '+goal)
  }
  node('h3',panel,'',u('records'))
  deck.forEach((c,i)=>{if(high(i))stat(c[2]+' · '+duration(c[1]),'★ '+high(i))})
 }
 if(key==='pack'){
  node('p',panel,'',u('packHelp'))
  const pickGame=node('select',panel,''),level=node('select',panel,'')
  games.forEach((g,i)=>node('option',pickGame,'',tr(g[2])).value=i)
  levels.forEach((g,i)=>node('option',level,'',tr(g)).value=i)
  const input=(name,max)=>{const el=node('input',panel,'');el.placeholder=u(name);el.maxLength=max;return el}
  const name=input('title',40),goal=input('rule',110)
  const msg=node('p',panel,'notice')
  function add(items){
   if(!Array.isArray(items)||!items.length||custom.length+items.length>40||!items.every(validCard)){msg.textContent=u('invalid');return}
   const next=items.map(({name,goal,game,level})=>({name,goal,game,level}))
   if(!saveData('custom',[...custom,...next])){msg.textContent=u('storage');return}
   custom.push(...next);render();openHub('pack')
  }
  act('+ '+u('add'),()=>add([{name:name.value,goal:goal.value,game:+pickGame.value,level:+level.value}]))
  const file=node('input',panel,'');file.type='file';file.accept='.json';file.hidden=true
  file.onchange=async()=>{
   try{const f=file.files[0];if(!f||f.size>65536)throw Error()
    const data=JSON.parse(await f.text());if(data.version!==1)throw Error()
    add(data.cards)
   }catch{msg.textContent=u('invalid')}
  }
  act('↑ '+u('import'),()=>file.click())
  act('↓ '+u('export'),()=>{
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,cards:custom})],{type:'application/json'}))
   link.download='AgentFocus-pack.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1200)
  }).disabled=!custom.length
  node('h3',panel,'',custom.length+' / 40')
  custom.forEach((c,i)=>act('▶ '+c.name,()=>{$('hub').close();draw(standardCount+i)}))
 }
 if(!$('hub').open)$('hub').showModal()
}
function universeUI(){
 $('hubTitle').textContent=u('hub')
 $('homeHub').textContent='✦  '+u('hub')
 $('quick3d').textContent='◈  '+u('three')
 $('quick3d').hidden=phase!=='home'
 $('homeHub').hidden=phase==='playing'
 $('pauseLabel').textContent=u('paused')
 $('unpause').textContent=u('resume')
 $('loadGame').textContent='↻  '+u('checkpoint')
 $('loadGame').hidden=phase!=='home'||!loadData('checkpoint',null)
 $('encounter').hidden=!lastEvent||!['ready','done'].includes(phase)
 $('encounter').textContent=lastEvent?'✦ '+u(lastEvent):''
 $('rankTag').hidden=phase==='home'
 $('hubClose').setAttribute('aria-label',t('close'))
 if(phase==='home')delete card.dataset.rank
 $('status').title=u('agents')
}
function connectHub(){
 $('homeHub').onclick=()=>openHub('trail')
 $('hubClose').onclick=()=>$('hub').close()
 $('status').onclick=()=>openHub('agents')
 $('quick3d').onclick=()=>{category=sections.length-1;difficulty=0;browse()}
 $('unpause').onclick=resumeGame
 $('pauseGame').oncancel=e=>{e.preventDefault();resumeGame()}
 $('loadGame').onclick=recover
 $('encounter').onclick=()=>openHub(lastEvent==='boss'?'trail':lastEvent==='chest'?'pet':'museum')
 window.addEventListener('pagehide',checkpoint)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){checkpoint();if(timer)suspend()}else if(timer&&timekeeper.paused()&&(!connected||runningSession))resumeGame()})
 window.addEventListener('blur',()=>{if(timer&&runningSession)suspend()})
 window.addEventListener('focus',()=>{if(runningSession&&timekeeper.paused())resumeGame()})
}
async function popBuddy(button){
 try{
  const win=await window.documentPictureInPicture.requestWindow({width:340,height:200})
  const doc=win.document
  doc.body.style.cssText='margin:0;background:#11102a;color:white;font:600 13px system-ui;text-align:center'
  const canvas=doc.createElement('canvas');canvas.width=640;canvas.height=320;canvas.style.width='100%'
  const label=doc.createElement('div')
  doc.body.append(canvas,label)
  let prior=0,lastCount=activity?.count||0,tap=0
  function loop(now){
   if(win.closed)return
   if(now-prior>50){
    prior=now
    if(lastCount&&!activity?.count&&!activity?.offline)tap=now+2500
    lastCount=activity?.count||0
    robot(canvas,reduced?0:now/1000,Math.min(4,Math.floor(profile.pet/3)),profile.skin,activity,now<tap)
    label.textContent='PIP    ·    '+$('status').textContent
   }
   win.requestAnimationFrame(loop)
  }
  win.requestAnimationFrame(loop)
 }catch{button.textContent=tr('窗口未打开，请重试|視窗未開啟，請重試|Window unavailable. Retry|もう一度お試しください')}
}
