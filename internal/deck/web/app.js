const $ = id => document.getElementById(id)
const types = {
  beat:['声音','#fff299','#ff9f46'],
  play:['街机','#d5c7ff','#8872ff'],
  snap:['取景','#b4ffe7','#4ed5bd'],
  dice:['运气','#ffd1ec','#ff7491']
}
const original = [
 ['beat',30,'口袋电音','点下四个音符，给正在写代码的 Agent 编一段开场曲。'],
 ['play',30,'闪电手速','追着亮起的按键点，看你能连中多少次。点错会断连！'],
 ['snap',30,'同色搜寻','环顾四周，找三样和相机机身同色的东西。'],
 ['dice',30,'六点猎手','掷出尽可能多的六点。今天手气怎么样？'],
 ['beat',60,'倒带旋律','先随手弹四个音，再试试倒过来弹一遍。'],
 ['play',60,'左右开弓','左右手轮流击中亮起的按键，挑战连续命中 20 次。'],
 ['snap',60,'人脸侦探','找一张藏在插座、杯子或背包上的「脸」，给它起个名字。'],
 ['dice',60,'双数派对','每次掷出双数就得一分，试着拿到 10 分。'],
 ['beat',120,'四音作曲','用四个音编一段循环，第二遍只改最后一个音。'],
 ['snap',180,'桌面大片','选一个桌面小物，用手机从平视、俯视和贴近桌面的角度各拍一张。'],
 ['play',120,'零失误局','只点亮起的键，稳住节奏，看看最长连击能到多少。'],
 ['dice',300,'骰子漫画','掷三次骰子，分别决定角色的眼睛、手和脚的数量。把它画出来。']
]
let deck=original.concat(allExtra()), arcade=null, recent=[]
try{recent=JSON.parse(localStorage.getItem('af-recent')||'[]').filter(Number.isInteger).slice(-20)}catch{}
let phase='home',activity=null,liveScore=null,rollText=null,version=0
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const toy=$('toy'), card=$('card'), primary=$('primary'), stage=$('stage'), game=$('game')
let limit=300, previous=-1, current=-1, busy=false, timer, end, context, art='beat'
let collected=new Set(), muted=false, summary=''
try {
 muted=localStorage.getItem('af-muted')==='1'
 collected=new Set(JSON.parse(localStorage.getItem('af-collection')||'[]').filter(i=>Number.isInteger(i)&&deck[i]))
} catch {}
function updateSound(){
 $('sound').textContent=t(muted?'off':'on')
 $('sound').setAttribute('aria-pressed',!muted)
}
updateSound()
$('sound').onclick=()=>{
 muted=!muted
 updateSound()
 try{localStorage.setItem('af-muted',muted?'1':'0')}catch{}
 tone(660)
}
$('collection').onclick=()=>{
 if(busy)return
 const shelf=$('shelf')
 shelf.replaceChildren()
 $('albumHelp').textContent=t(timer?'wait':collected.size?'choose':'empty')
 deck.forEach(([key,seconds,title],i)=>{
  const slot=document.createElement('button')
  const unlocked=collected.has(i)
  slot.disabled=!unlocked||!!timer
  slot.classList.toggle('locked',!unlocked)
  const icon=document.createElement('img')
  icon.alt=''
  icon.src=key+'.png'
  const meta=document.createElement('small')
  meta.textContent=unlocked?(isStory(i)?'✦ ':i>=12?tr(levels[gameInfo(i).d])+' · ':'')+duration(seconds):'#'+String(i+1).padStart(2,'0')
  if(unlocked&&profile.foils[i]){
   slot.dataset.rank=profile.foils[i]
   meta.textContent=profile.foils[i]+' · '+meta.textContent
  }
  slot.append(icon,unlocked?title:t('locked'),meta)
  slot.onclick=()=>{$('album').close();draw(i)}
  shelf.append(slot)
 })
 $('album').showModal()
}
$('close').onclick=()=>$('album').close()
function updateCount(){
 $('collection').textContent=t('collection')+' '+collected.size+' / '+deck.length
}
updateCount()
const frames={}
function loadFrames(key){
 if(frames[key]) return
 frames[key]=Array.from({length:21},(_,i)=>{
   const im=new Image()
   im.src=key+i+'.webp'
   return im
 })
}
if(!reduced) loadFrames(art)
function tilt(x,y){
 if(reduced) return
 stage.style.setProperty('--x',-y*11+'deg')
 stage.style.setProperty('--y',x*18+'deg')
 stage.style.setProperty('--shine',50-x*55+'%')
 const frame=frames[art]?.[Math.round(10+x*10)]
 if(frame?.naturalWidth && toy.src!==frame.src) toy.src=frame.src
}
let startX,drag=false
stage.onpointerdown=e=>{startX=e.clientX;drag=false}
stage.onpointermove=e=>{
 if(e.buttons && Math.abs(startX-e.clientX)>7)drag=true
 const r=stage.getBoundingClientRect()
 const clamp=v=>Math.max(-1,Math.min(1,v))
 tilt(clamp(((e.clientX-r.left)/r.width-.5)*3.6),clamp(((e.clientY-r.top)/r.height-.5)*2))
}
stage.onpointerleave=()=>tilt(0,0)
function tone(freq,d=.22){
 if(journal.playing)return
 if(muted)return
 try{
  context ||= new AudioContext()
  if(context.state==='suspended')context.resume()
  const o=context.createOscillator(), g=context.createGain(), t=context.currentTime
  o.frequency.value=freq
  g.gain.setValueAtTime(.001,t)
  g.gain.exponentialRampToValueAtTime(.14,t+.012)
  g.gain.exponentialRampToValueAtTime(.001,t+d)
  o.connect(g).connect(context.destination)
  o.start(t);o.stop(t+d)
 }catch{}
}
function display(key,title,duration,num){
 art=key
 if(!reduced)loadFrames(key)
 toy.src=key+'.png'
 const [type,a,b]=types[key]
 card.style.setProperty('--a',a)
 card.style.setProperty('--b',b)
 $('label').textContent=title
 $('duration').textContent=duration
 $('type').textContent=num?t(key):'AgentFocus'
 $('num').textContent='✦  '+(num?String(num).padStart(2,'0'):'?')
}
function clearGame(){
 journal.stop()
 if(timer)saveData("checkpoint",null)
 if(timekeeper.paused())resumeGame()
 arcade?.dispose()
 arcade=null
 $('remaining').hidden=true
 card.removeAttribute('aria-disabled')
 clearInterval(timer)
 timer=null
 game.hidden=true
 game.replaceChildren()
}
function reset(){
 if(busy)return
 clearGame()
 current=-1
 $('reset').hidden=true
 document.body.classList.remove('selected')
 $('limits').hidden=false
 $('again').hidden=true
 phase='home'
 render()
}
$('limits').onclick=e=>{
 if(!e.target.dataset.n || busy)return
 limit=+e.target.dataset.n
 for(const b of $('limits').children)b.setAttribute('aria-pressed',b===e.target)
}
function draw(choice){
 if(busy)return
 busy=true
 clearGame()
 const pool=deck.map((_,i)=>i).filter(i=>i!==previous && deck[i][1]<=limit)
 const family=i=>i>=standardCount||i<12||isStory(i)?i:cardId(gameInfo(i).kind,0)
 const fresh=pool.filter(i=>!recent.includes(family(i)))
 const candidates=fresh.length?fresh:pool
 const unseen=candidates.filter(i=>!collected.has(i))
 const bag=unseen.length?unseen:candidates
 const next=Number.isInteger(choice)?choice:bag[pick(bag.length)]
 recent=[...recent,family(next)].slice(-20)
 try{localStorage.setItem('af-recent',JSON.stringify(recent))}catch{}
 tone(392)
 if(!reduced)card.animate([
  {transform:'translateZ(10px)'},
  {transform:'translateZ(95px) rotateY(90deg) rotateZ(-10deg)',offset:.4},
  {transform:'translateZ(95px) rotateY(-90deg) rotateZ(-10deg)',offset:.401},
  {transform:'translateZ(34px) rotateY(8deg)',offset:.8},
  {transform:'translateZ(10px)'}
 ],{duration:750})
 setTimeout(()=>{
  previous=current=next
  reveal(next,!Number.isInteger(choice))
  const [key,seconds,title,desc]=deck[next]
  collected.add(next)
  try{localStorage.setItem('af-collection',JSON.stringify([...collected]))}catch{}
  updateCount()
  document.body.classList.add('selected')
  $('limits').hidden=true
  $('reset').hidden=false
  $('again').hidden=false
  phase='ready'
  render()
  tone(784,.45)
 },reduced?0:300)
 setTimeout(()=>busy=false,reduced?1:750)
}
function finish(){
 endRun()
 clearGame()
 phase='done'
 render()
 tone(880,.55)
}
function begin(){
 if(busy)return
 if(current<0)return draw()
 if(timer)return finish()
 const [key,seconds,title,desc]=deck[current]
 summary=''
 $('remaining').hidden=false
 $('remaining').max=seconds
 phase='playing'
 liveScore=rollText=null
 card.setAttribute('aria-disabled','true')
 render()
 end=timekeeper.now()+(restore?.left||seconds)*1000
 let lastSave=timekeeper.now()
 function tick(){
  if(timekeeper.paused())return
  if(timekeeper.now()-lastSave>3000){checkpoint();lastSave=timekeeper.now()}
  const left=Math.ceil((end-timekeeper.now())/1000)
  if(left<=0)return finish()
  $('remaining').value=left
  $('headline').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0')
 }
 tick()
 timer=setInterval(tick,200)
 journal.start(restore)
 if(current>=12){
  game.hidden=true
  arcade=isStory(current)?mountStory(current):mountArcade(current)
  journal.finish()
  checkpoint()
  return
 }
 game.hidden=key==='snap'
 function control(text,click){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=click
  game.append(b)
  return b
 }
 if(key==='beat'){
  let notes=0
  ;['Do','Mi','Sol','La'].forEach((note,i)=>control(note,()=>{
   tone([261.63,329.63,392,440][i],.6)
   summary=['notes',++notes]
  }))
 }
 if(key==='play'){
  let target=Math.floor(journal.random()*4), score=0,best=0
  function light(){
   Array.from(game.children).forEach((b,i)=>b.classList.toggle('lit',i===target))
  }
  for(let i=0;i<4;i++)control(String(i+1),()=>{
   if(i===target){
    score++
    best=Math.max(score,best)
    target=(target+1+Math.floor(journal.random()*3))%4
    light()
    tone(440+score*12)
   }else{score=0;tone(110)}
   liveScore=['streak',score,best]
   $('copy').textContent=t(...liveScore)
   summary=['best',best]
  })
  light()
 }
 if(key==='dice'){
  let points=0
  const results=[]
  control(t('roll'),()=>{
   const roll=1+Math.floor(journal.random()*6)
   results.push(roll)
   if(current===3?roll===6:roll%2===0)points++
   rollText=['points',roll,points]
   result.textContent=current===11?results.slice(-3).join(' · '):t(...rollText)
   summary=current===11?['sketch',result.textContent]:['result',results.length,points]
   tone(260+roll*50)
   if(!reduced)toy.animate([{transform:'rotate(0)'},{transform:'rotate(360deg)'}],{duration:360})
  })
  const result=document.createElement('b')
  game.append(result)
 }
 journal.finish()
 checkpoint()
}
primary.onclick=begin
card.onclick=e=>{if(!timer&&(!drag||!e.detail))begin();drag=false}
document.addEventListener('keydown',e=>{
 if(arcade)return
 if(!timer||$('album').open||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!/^[1-4]$/.test(e.key))return
 if(!['beat','play'].includes(deck[current][0]))return
 const key=game.children[Number(e.key)-1]
 key.click()
 if(!reduced)key.animate([{transform:'scale(.9)'},{transform:'scale(1)'}],{duration:160})
})
$('again').onclick=draw
$('reset').onclick=reset
$('browse').onclick=browse
$('exitLibrary').onclick=()=>$('library').close()

function renderStatus(){
 if(!activity){$('status').textContent=t('free');return}
 const {agent,count,enabled,offline}=activity
 $('status').textContent=offline?t('offline'):!enabled?t('pause'):count?agent+' · '+(count>1?t('tasks',count):t('active')):t('idle')
 const left=Math.max(0,...Object.values(activity.agents||{}).map(v=>v.seconds))
 if(count){
 const stats=Object.values(activity.agents||{}),elapsed=Math.max(0,...stats.map(v=>v.elapsed||0)),waiting=stats.reduce((n,v)=>n+(v.waiting||0),0)
 $('status').textContent+=left?' · ≈ '+left+'s':' · ◷ '+elapsed+'s'
 if(waiting)$('status').textContent+=' · 🔒 '+waiting
 }
}
function render(){
 universeUI()
 document.documentElement.lang=lang
 document.title='AgentFocus · '+t('title')
 $('language').value=lang
 $('language').setAttribute('aria-label',t('language'))
 $('reset').textContent='↺ '+t('reset')
 $('albumTitle').textContent=t('album')
 $('close').setAttribute('aria-label',t('close'))
 $('remaining').setAttribute('aria-label',t('remaining'))
 $('limits').setAttribute('aria-label',t('budget'))
 Array.from($('limits').children).forEach((b,i)=>b.textContent=i===3?duration(120):t(['any','half','one','two','three'][i]))
 $('again').textContent=t('again')
 updateSound()
 updateCount()
 renderStatus()
 deck=(lang==='zh-CN'?original:original.map(([key,seconds],i)=>[key,seconds,...cards[lang][i]])).concat(allExtra())
 $('browse').textContent=say('browse')+' · '+games.length
 $('draft').hidden=phase!=='done'||!isStory(current)||!$('draft').value
 $('draft').setAttribute('aria-label',oddTitle())
 $('browse').hidden=phase!=='home'
 $('exitLibrary').setAttribute('aria-label',t('close'))
 $('library').setAttribute('aria-label',say('browse'))
 if($('album').open)$('collection').onclick()
 const action={home:'draw',ready:'start',playing:'finish',done:'replay'}[phase]
 primary.textContent=t(action)
 card.setAttribute('aria-label',t(action))
 if(phase==='home'){
  const accent=document.createElement('em')
  accent.textContent=t('accent')
  $('headline').replaceChildren(t('hero'),document.createElement('br'),accent)
  $('copy').textContent=t('intro')
  $('hint').textContent=t('drawHint')
  display('beat',t('mystery'),t('seconds','?'),0)
  return
 }
 const [key,seconds,title,desc]=deck[current]
 display(key,title,t('estimate',duration(seconds)),current+1)
 if(isStory(current))$('type').textContent='✦  '+oddTitle()
 else if(current>=12){
  const {kind,d}=gameInfo(current)
  $('type').textContent=games[kind][1]+'  '+tr(levels[d])
 }
 if(phase==='done'){
  $('headline').textContent=t('done')
  $('copy').textContent=summary?t(...summary):t('saved')
  $('hint').textContent=t('replayHint')
 }else if(phase==='ready'){
  $('headline').textContent=title
  $('copy').textContent=desc
  $('hint').textContent=t('readyHint')
 }else{
  $('copy').textContent=liveScore?t(...liveScore):desc
  card.setAttribute('aria-label',t('playing',title))
  $('hint').textContent=t(key==='play'||key==='beat'?'playHint':'rotate')
  if(current>=12){arcade?.refresh();return}
  if(key==='dice'&&game.children.length){
   game.firstChild.textContent=t('roll')
   if(rollText&&current!==11)game.lastChild.textContent=t(...rollText)
  }
 }
}
function applyLanguage(code){
 lang=code
 try{localStorage.setItem('af-language',lang)}catch{}
 render()
}
const connected=location.protocol!=='file:' && location.pathname.startsWith('/deck/')
$('language').onchange=async e=>{
 const code=e.target.value
 const old=lang
 version++
 applyLanguage(code)
 if(!connected)return
 $('language').disabled=true
 try{
  const reply=await fetch('language',{method:'PUT',headers:{'X-Deck':'1','X-Language':code},signal:AbortSignal.timeout(3000)})
  if(!reply.ok)throw Error()
 }catch{
  applyLanguage(old)
  $('status').textContent=t('error')
 }finally{
  version++
  $('language').disabled=false
 }
}
async function sync(){
 const request=version
 try{
  const response=await fetch('state',{headers:{'X-Deck':'1'},signal:AbortSignal.timeout(2000)})
  activity=await response.json()
  onActivity(activity)
  if(request===version&&!$('language').disabled&&languages.includes(activity.language)&&lang!==activity.language)applyLanguage(activity.language)
 }catch{activity={offline:true}}
 renderStatus()
 if($('hub').open&&tab==='agents')dashboard()
 setTimeout(sync,document.hidden?5000:1200)
}
connectHub()
render()
if(connected)sync()
