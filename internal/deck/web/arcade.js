// Each row is one ruleset. The three levels change the board, target or speed.
const games=[
 ['play','✦','星尘捕手|星塵捕手|Star Catch|星集め','移动飞船接住星星，避开红色陨石。|移動飛船接星星，避開紅色隕石。|Move the ship to catch stars. Dodge red rocks.|星を集めて赤い隕石をよけよう。'],
 ['play','◈','霓虹弹球|霓虹彈球|Neon Volley|ネオンピンポン','左右移动挡板，弹碎所有砖块。|左右移動擋板，彈碎所有磚塊。|Move the paddle to break every brick.|バーを動かしてブロックを壊そう。'],
 ['play','◎','轨道对接|軌道對接|Docking Run|軌道ドック','小球进入薄荷色弧线时点击。命中后反向。|小球進入薄荷色弧線時點擊。命中後反向。|Tap when the satellite enters the mint arc. Hits reverse its orbit.|緑の弧に入ったらタップ。成功すると逆回転。'],
 ['play','▰','云端高塔|雲端高塔|Cloud Stack|雲のタワー','点击落下平台。没对齐的部分会被切掉。|點擊落下平台。沒對齊的部分會被切掉。|Tap to drop each floor. Only the overlap stays.|タップで床を落とそう。重なった部分だけ残るよ。'],
 ['play','↗','翻转重力|翻轉重力|Flip Flight|重力反転','点击切换重力方向，穿过一道道缺口。|點擊切換重力方向，穿過每個缺口。|Tap to flip gravity and fly through the gaps.|タップで重力を反転して隙間を通ろう。'],
 ['play','✧','彗星射手|彗星射手|Comet Pop|彗星ハント','点中移动的光球，别碰红色诱饵。|點中移動的光球，別碰紅色誘餌。|Tap moving orbs. Avoid the red decoys.|動く光をタップ。赤いおとりに注意。'],
 ['snap','◐','色差侦探|色差偵探|Hue Hunt|色さがし','找出颜色略有不同的一格。|找出顏色略有不同的一格。|Spot the tile with a slightly different shade.|少しだけ色が違うマスを探そう。'],
 ['snap','☾','月光配对|月光配對|Moon Pairs|月のペア','翻开两张相同的图案，清空棋盘。|翻開兩張相同的圖案，清空棋盤。|Flip matching pairs to clear the board.|同じ絵柄を2つずつめくろう。'],
 ['snap','▦','像素闪存|像素快閃|Flash Grid|瞬間記憶','记住短暂亮起的格子，熄灭后全部点出。|記住短暫亮起的格子，熄滅後全部點出。|Memorize the highlights. Find them after they fade.|光ったマスを覚えて、消えたらタップ。'],
 ['snap','∿','镜像修复|鏡像修復|Mirror Ink|鏡の修復','点击右半边，补全左右对称的图案。|點擊右半邊，補全左右對稱的圖案。|Recreate the left pattern in mirror image on the right.|右半分をタップして左右対称にしよう。'],
 ['snap','◉','熄灯计划|熄燈計畫|Lights Out|消灯作戦','点击会翻转自己和上下左右。让所有灯熄灭。|點擊會翻轉自己和上下左右。讓所有燈熄滅。|Toggle a light and its neighbors. Turn them all off.|押したマスと上下左右が反転。全部消そう。'],
 ['snap','⇄','数字拼盘|數字拼盤|Slide Sort|数字パズル','移动空位旁的方块，按升序排列，空位留在最后。|移動空位旁的方塊，依序排列，空位留在最後。|Slide tiles into the gap. Sort in order with the gap last.|空きマスにスライドして数字を順番に並べよう。'],
 ['dice','Σ','凑个整数|湊個整數|Sum Rush|ぴったり足し算','选几个数凑出目标，重复点击可以取消。|選幾個數湊出目標，重複點擊可以取消。|Select numbers that add up to the target. Tap again to undo.|合計を目標の数字にしよう。再タップで解除。'],
 ['dice','↕','冷热探针|冷熱探針|Signal Seek|数字レーダー','猜隐藏的数字，箭头提示目标更大还是更小。|猜隱藏的數字，箭頭提示目標更大或更小。|Guess the hidden number. Arrows point higher or lower.|数字を当てよう。矢印は正解の方向。'],
 ['dice','◇','藏宝雷达|藏寶雷達|Treasure Ping|宝のレーダー','点击探测宝藏。数字是到宝藏的横纵总步数。|點擊探測寶藏。數字是到寶藏的橫縱總步數。|Probe tiles. Numbers count horizontal plus vertical steps to treasure.|宝を探そう。数字は宝までの縦と横の合計歩数。'],
 ['dice','⚑','最后一颗|最後一顆|Last Spark|最後の星','和电脑轮流取星星，拿到最后一颗获胜。|和電腦輪流取星星，拿到最後一顆獲勝。|Take turns with the bot. Take the last star to win.|交互に星を取って、最後の星を取れば勝ち。'],
 ['dice','✕','算式审判|算式審判|True or False|計算ジャッジ','判断算式对错，答错扣一分。|判斷算式對錯，答錯扣一分。|Is the equation true? Wrong answers cost a point.|式が正しいか判定。間違えると1点減点。'],
 ['dice','⌗','密码花园|密碼花園|Glyph Lock|記号の鍵','猜不重复的图案顺序。● 位置正确，○ 位置错误。|猜不重複的圖案順序。● 位置正確，○ 位置錯誤。|Guess the unique symbols in order. ● exact, ○ right symbol, wrong spot.|重複なしの順番を当てよう。●は位置も正解、○は位置違い。'],
 ['beat','♬','回声记忆|回聲記憶|Echo Pads|エコーパッド','看灯光顺序，结束后按原顺序重复。|看燈光順序，結束後按原順序重複。|Watch the pads light up, then repeat the sequence.|光る順番を覚えて繰り返そう。'],
 ['beat','◷','人肉秒表|人體碼錶|Blind Timer|体内時計','点击开始，心算指定秒数后再点一次。越接近越好。|點擊開始，默數指定秒數後再點一次。越接近越好。|Tap to start. Tap again after the target time without a clock.|タップして指定秒数を数え、もう一度タップ。'],
 ['beat','↑','反调指挥|反調指揮|Opposite Day|逆方向','绿箭头按原方向，红箭头按相反方向。|綠箭頭按原方向，紅箭頭按相反方向。|Follow mint arrows. Reverse red arrows.|緑は同じ方向、赤は反対方向を押そう。'],
 ['beat','◌','气泡排序|氣泡排序|Bubble Order|順番タップ','从最小的数字开始，依次点完所有气泡。|從最小的數字開始，依序點完所有氣泡。|Tap every bubble from lowest to highest.|小さい数字から順番にタップ。'],
 ['beat','✺','万花绘板|萬花繪板|Prism Ink|万華鏡','拖动画出旋转对称的光纹。点色块换色。|拖曳畫出旋轉對稱的光紋。點色塊換色。|Drag to paint a kaleidoscope. Tap a swatch to change ink.|ドラッグで万華鏡を描こう。色はタップで変更。'],
 ['beat','▥','萤火乐盒|螢火樂盒|Glow Loops|光の音箱','点亮格子编一段循环，移动的光带会演奏它。|點亮格子編一段循環，移動的光帶會演奏它。|Light up cells to compose a loop. The sweeping bar plays it.|マスを点灯してループを作ろう。光の帯が演奏するよ。']
]
function tr(line){return line.split('|')[languages.indexOf(lang)]}
const levels=['轻松|輕鬆|Easy|初級','进阶|進階|Plus|中級','极限|極限|Pro|上級']
const labels={
 browse:'游戏厅|遊戲廳|Arcade|ゲーム一覧',best:'最佳|最佳|Best|最高',score:'得分|得分|Score|得点',
 next:'下一局|下一局|Next|次へ',retry:'重来|重來|Restart|やり直す',
 result:'本局 {0} 分 · 个人最佳 {1} 分|本局 {0} 分 · 個人最佳 {1} 分|Score {0} · Personal best {1}|今回 {0} 点 · 最高 {1} 点',
 creative:'作品已完成，点「再玩一次」探索新图案。|作品已完成，點「再玩一次」探索新圖案。|All done. Play again to make something new.|完成！もう一度遊んで新しい作品を作ろう。',
 hand:'拖动或点击 · 方向键也可操作|拖曳或點擊 · 也可用方向鍵|Drag or tap · Arrow keys supported|ドラッグ・タップ・矢印キー',
 tap:'点击画面或按空格|點擊畫面或按空白鍵|Tap the board or press Space|タップまたはスペースキー',
 touch:'点击游戏区开始挑战|點擊遊戲區開始挑戰|Play on the board|ゲーム画面をタップ',
 ready:'轮到你了|輪到你了|Your turn|あなたの番',
 watch:'记住顺序|記住順序|Watch closely|覚えよう',
 win:'成功！|成功！|Nice!|成功！',miss:'再试试|再試試|Try again|もう一度',
 bot:'电脑|電腦|Bot|相手',clear:'清空|清空|Clear|消去',
 startTap:'点击开始|點擊開始|Tap to start|タップで開始',stopTap:'点击停止|點擊停止|Tap to stop|タップで停止',
 mode:'难度|難度|Level|難易度',mix:'随机挑战|隨機挑戰|Shuffle|ランダム',
}
for(const [name,value] of Object.entries(labels))words['arc_'+name]=value.split('|')
const say=(name,...args)=>t('arc_'+name,...args)
function gameInfo(id){
 if(id>=396){const c=custom[id-396];return {kind:c.game,d:c.level}}
 if(id>=384)return {kind:120+(id-384)%4,d:Math.floor((id-384)/4)}
 if(id>=312)return {kind:96+(id-312)%24,d:Math.floor((id-312)/24)}
 const index=id<96?id-12:id-96
 const count=id<96?24:expansion.length
 return {kind:index%count+(id<96?0:24),d:Math.floor(index/count)}
}
function high(id){
 try{return Number(localStorage.getItem('af-best-'+id))||0}catch{return 0}
}
const pick=n=>Math.floor((typeof journal==='undefined'?Math.random():journal.random())*n)
const range=n=>Array.from({length:n},(_,i)=>i)
function shuffle(list){
 const a=[...list]
 for(let i=a.length-1;i>0;i--){const j=pick(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function node(tag,parent,cls,text){
 const el=document.createElement(tag)
 el.className=cls
 el.textContent=text??''
 parent.append(el)
 return el
}
function browse(){
 if(busy||timer)return
 const menu=$('library')
 const list=$('catalog')
 list.replaceChildren()
 $('libTitle').textContent=say('browse')
 $('levels').replaceChildren()
 ;[...levels,null].forEach((level,i)=>{
  const b=node('button',$('levels'),'level',level?tr(level)+' · '+duration([30,60,120][i]):'✦ '+oddTitle())
  b.setAttribute('aria-pressed',i===difficulty)
  b.onclick=()=>{if((difficulty===3)!==(i===3))$('gameSearch').value='';difficulty=i;browse()}
 })
 const filters=$('categories')
 filters.replaceChildren()
 filters.hidden=difficulty===3
 if(!filters.hidden)['全部|全部|All|すべて',...sections].forEach((name,j)=>{
  const b=node('button',filters,'',tr(name))
  b.setAttribute('aria-pressed',category===j-1)
  b.onclick=()=>{category=j-1;$('gameSearch').value='';browse();filters.children[j].focus({preventScroll:true})}
 })
 if(difficulty===3)prompts.forEach(([title],i)=>{
  const b=node('button',list,'entry '+deck[84+i][0])
  node('span',b,'symbol','✦')
  node('span',b,'',tr(title))
  b.onclick=()=>{menu.close();draw(84+i)}
 })
 else games.forEach(([art,icon,title],i)=>{
  const group=Math.floor(i/6)
  if(category!==-1&&category!==group)return
  if(i%6===0)node('h3',list,'groupName',tr(sections[group])+'  ·  '+Math.min(6,games.length-i))
  const id=cardId(i,difficulty)
  const b=node('button',list,'entry '+art)
  node('span',b,'symbol',icon)
  node('span',b,'',tr(title))
  if(high(id))node('small',b,'','★ '+high(id))
  b.onclick=()=>{menu.close();draw(id)}
 })
 const search=$('gameSearch')
 search.placeholder=tr('搜索游戏或分类|搜尋遊戲或分類|Find a game or category|ゲーム・分類を検索')
 search.setAttribute('aria-label',search.placeholder)
 const entries=[...list.querySelectorAll('button')]
 function filter(){
  const q=search.value.trim().toLowerCase()
  let header=null
  for(const entry of list.children){
   if(entry.tagName==='H3'){header=entry;header.hidden=true;continue}
   entry.hidden=!(entry.textContent+' '+(header?.textContent||'')).toLowerCase().includes(q)
   if(!entry.hidden&&header)header.hidden=false
  }
  const count=entries.filter(e=>!e.hidden).length
  $('rollGroup').textContent='⚄  '+say('mix')+' · '+count
  $('rollGroup').disabled=!count
  $('emptyGames').hidden=!!count
 }
 $('emptyGames').textContent=tr('没有匹配的卡片，试试其他分类或关键词。|沒有相符的卡片，試試其他分類或關鍵字。|No matches. Try another category or search.|該当なし。分類や検索語を変えてください。')
 $('rollGroup').onclick=()=>{
  const available=entries.filter(e=>!e.hidden)
  available[pick(available.length)]?.click()
 }
 search.oninput=filter
 if(!menu.open){search.value='';menu.showModal();menu.scrollTop=0}
 filter()
}
let difficulty=0
function mountArcade(id){
 const {kind:k,d}=gameInfo(id)
 if(k>=120||lastEvent==='secret')return dimension(id,k,d)
 const root=$('arena')
 const board=$('board')
 const cue=$('cue')
 const grid=$('grid')
 const tools=$('controls')
 const points=$('score')
 const listeners=new AbortController()
 let score=typeof journal==="undefined"?(restore?.score||0):journal.initial, record=high(id),nextFrame,expires=[],busyRound=false,paint=()=>{},message=()=>'',keyHandler
 const later=(fn,ms)=>{
  const task=timekeeper.delay(()=>{expires=expires.filter(x=>x!==task);fn()},ms)
  expires.push(task)
 }
 function refresh(){
  $('arcTitle').textContent=deck[id][2]+' · '+tr(levels[d])
  points.textContent=(k===22||k===23)?'✦ '+games[k][1]:say('score')+' '+score+'   /   '+say('best')+' '+record
  $('hint').textContent=say(k<2?'hand':[2,3,4,19].includes(k)?'tap':'touch')
  cue.textContent=message()
  for(const el of root.querySelectorAll('[data-word]'))el.textContent=say(el.dataset.word)
 }
 function award(n=1){
  score=Math.max(0,score+n)
  if(score>record){
   record=score
   try{localStorage.setItem('af-best-'+id,record)}catch{}
  }
  summary=['arc_result',score,record]
  tone(n>0?540+score%7*40:128,.12)
  if(!reduced&&!journal.playing)points.animate([{color:n>0?'#68ffcd':'#ff859d',transform:'scale(1.12)'},{transform:'none'}],{duration:240})
  refresh()
 }
 function button(parent,text,fn,cls=''){
  const b=node('button',parent,cls,text)
  b.onclick=()=>{if(!busyRound)fn(b)}
  return b
 }
 function control(word,fn){
  const b=button(tools,say(word),fn)
  b.dataset.word=word
  return b
 }
 function cells(n,items,fn){
  grid.style.setProperty('--cols',n)
  return items.map((v,i)=>button(grid,v,b=>fn(i,b),'cell'))
 }
 function done(ok=true,value=1){
  busyRound=true
  message=()=>say(ok?'win':'miss')
  award(ok?value:-1)
  later(round,600)
 }
 function reset(){
  for(const task of expires)timekeeper.cancel(task)
  expires=[]
  timekeeper.cancel(nextFrame)
  grid.replaceChildren()
  tools.replaceChildren()
  board.replaceChildren()
  cue.className=''
  cue.textContent=''
  document.body.classList.remove('blind')
  keyHandler=null
  busyRound=false
  message=()=>''
 }
 const icons=['★','☂','◆','☀','♣','♫','☯','✿','▲','♛','♥','☾','●','✈','✚','⚡']
 function round(){
  reset()
  if(k>=24){
   const mount=k>=96?worldGame:expandedGame
   mount(k,d,{grid,board,tools,cells,button,control,done,award,later,refresh,
   animate:fn=>{
    function frame(now){if(fn(now))nextFrame=timekeeper.frame(frame)}
    nextFrame=timekeeper.frame(frame)
   },
   setCue:fn=>message=fn,
   lock:(ok,value)=>{
    if(ok===undefined)return round()
    busyRound=true
    later(()=>done(ok,value),450)
   }})
  }else if(k<6||k===22)canvasGame()
  else if(k<12)visual()
  else if(k<18)logic()
  else rhythm()
  refresh()
 }
 function visual(){
  const n=3+d, all=range(n*n)
  if(k===6){
   const hue=pick(360),target=pick(all.length)
   const tiles=cells(n,all.map(()=>''),i=>i===target?done():award(-1))
   tiles.forEach((b,i)=>{
    b.setAttribute('aria-label',i+1)
    b.style.background='hsl('+hue+' 72% '+(51+(i===target?17-5*d:0))+'%)'
   })
  }else if(k===7){
   const total=[8,12,20][d]
   const set=shuffle(icons).slice(0,total/2)
   const values=shuffle([...set,...set])
   let prev=-1,pairs=0
   const tiles=cells(d===2?5:4,values.map(()=>'?'),(i,b)=>{
    if(prev===i||b.disabled)return
    b.textContent=values[i];b.classList.add('on')
    if(prev<0){prev=i;return}
    const a=tiles[prev]
    if(values[prev]===values[i]){
     b.disabled=a.disabled=true
     pairs++
     if(pairs===total/2)done(true,2);else award()
    }else{
     busyRound=true
     later(()=>{for(const el of [a,b]){el.textContent='?';el.classList.remove('on')}busyRound=false},580)
    }
    prev=-1
   })
  }else if(k===8){
   const targets=new Set(shuffle(all).slice(0,3+d*2))
   busyRound=true
   const tiles=cells(n,all.map(()=>'·'),(i,b)=>{
    if(targets.delete(i)){b.classList.add('on');b.disabled=true;if(!targets.size)done(true,3)}
    else done(false)
   })
   for(const i of targets)tiles[i].classList.add('on')
   later(()=>{tiles.forEach(b=>b.classList.remove('on'));busyRound=false;refresh()},1300-d*150)
   message=()=>say(busyRound?'watch':'ready')
  }else if(k===9){
   const width=2*(2+d)
   const pattern=range(n*width).map(()=>pick(2))
   pattern[0]=1
   const left=i=>i%width<width/2
   const mirror=i=>i+width-1-2*(i%width)
   const tiles=cells(width,pattern.map(()=>''),(i,b)=>{
    b.classList.toggle('on')
    if(tiles.every((x,j)=>left(j)||x.classList.contains('on')===!!pattern[mirror(j)]))done(true,4)
   })
   tiles.forEach((b,i)=>{
    b.disabled=left(i)
    b.setAttribute('aria-label',i+1)
    if(left(i)&&pattern[i])b.classList.add('on')
    if(i%width===width/2)b.classList.add('seam')
   })
  }else if(k===10){
   function toggle(i){
    for(const j of all)if(Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))<=1)tiles[j].classList.toggle('on')
   }
   const tiles=cells(n,all.map(()=>'✦'),i=>{
    toggle(i)
    if(!tiles.some(b=>b.classList.contains('on')))done(true,5)
   })
   shuffle(all).slice(0,2+2*d).forEach(toggle)
   if(!tiles.some(b=>b.classList.contains('on')))toggle(0)
   control('next',round)
  }else{
   const width=d===2?4:3, a=range(width*width)
   let gap=a.length-1,last=-1
   const near=i=>Math.abs(gap%width-i%width)+Math.abs(Math.floor(gap/width)-Math.floor(i/width))===1
   const move=i=>{last=gap;a[gap]=a[i];gap=i;a[i]=a.length-1}
   const order=[...a]
   for(let i=0;i<[5,19,41][d];i++){
    const choices=order.filter(j=>near(j)&&j!==last)
    move(choices[pick(choices.length)])
   }
   const tiles=cells(width,a,i=>{
    if(!near(i))return
    move(i);paint()
    if(a.every((v,j)=>v===j))done(true,8)
   })
   paint=()=>tiles.forEach((b,i)=>{b.textContent=i===gap?'':a[i]+1;b.classList.toggle('blank',i===gap)})
   paint()
   control('next',round)
  }
 }
 function logic(){
  const n=3+d
  if(k===12){
   const a=range(n*n).map(()=>1+pick(8+d*12))
   const target=shuffle(a).slice(0,2+d).reduce((v,i)=>v+i,0)
   let sum=0
   cells(n,a,(i,b)=>{
    sum+=a[i]*(b.classList.toggle('on')?1:-1)
    refresh()
    if(sum===target)done(true,2)
   })
   message=()=>sum+'  /  '+target
   control('next',round)
  }else if(k===13){
   const count=(n+1)**2
   const target=pick(count)
   let hint='?',attempt=0
   const tiles=cells(n+1,range(count).map(i=>i+1),(i,b)=>{
    if(i===target){b.classList.add('on');done(true,Math.max(1,7-attempt));return}
    attempt++
    hint=(i+1)+(i<target?' ↑':' ↓')
    tiles.forEach((el,j)=>{if(i<target?j<=i:j>=i)el.disabled=true})
    refresh()
   })
   message=()=>hint
  }else if(k===14){
   const w=n+1,target=pick(w*w)
   let moves=0
   cells(w,range(w*w).map(()=>'·'),(i,b)=>{
    if(i===target){b.textContent='★';b.classList.add('on');done(true,Math.max(1,9-moves));return}
    moves++
    b.textContent=Math.abs(i%w-target%w)+Math.abs(Math.floor(i/w)-Math.floor(target/w))
    b.disabled=true
   })
  }else if(k===15){
   const max=d+3
   let pile=(max+1)*2+1+pick(max)
   const choices=cells(max,range(max).map(i=>'−'+(i+1)),i=>{
    pile-=i+1
    if(!pile)return done(true,5)
    busyRound=true;refresh()
    later(()=>{
     const ideal=pile%(max+1)
     const take=ideal&&pick(3)<=d?ideal:1+pick(Math.min(max,pile))
     pile-=take
     if(!pile)return done(false)
     busyRound=false
     choices.forEach((b,j)=>b.disabled=j>=pile)
     refresh()
    },620)
   })
   message=()=>say(busyRound?'bot':'ready')+'   ·   ★ × '+pile
   node('div',board,'pile')
   paint=()=>board.firstChild.textContent='★'.repeat(pile)
   paint()
   const prior=message
   message=()=>{paint();return prior()}
  }else if(k===16){
   const a=1+pick(10+d*22),b=1+pick(9+d*5)
   const op=pick(d?3:2)
   const answer=[a+b,a-b,a*b][op]
   const right=!!pick(2)
   const shown=answer+(right?0:(pick(2)?1:-1)*(1+pick(4)))
   message=()=>a+' '+['+','−','×'][op]+' '+b+' = '+shown
   cells(2,['✓','✕'],i=>done((i===0)===right))
  }else{
   const marks=icons.slice(0,4+d)
   const secret=shuffle(marks).slice(0,2+d)
   let guess=[],attempt=0
   const history=node('div',board,'history')
   const keys=cells(marks.length,marks,(i,b)=>{
    guess.push(marks[i])
    b.disabled=true
    if(guess.length===secret.length){
     const exact=guess.filter((v,j)=>v===secret[j]).length
     const found=guess.filter(v=>secret.includes(v)).length
     if(exact===secret.length)return done(true,Math.max(1,10-attempt))
     attempt++
     node('div',history,'',guess.join(' ')+'    '+('●'.repeat(exact)+'○'.repeat(found-exact)||'—'))
     if(history.children.length>4)history.firstChild.remove()
     clear()
    }
    refresh()
   })
   function clear(){guess=[];keys.forEach(b=>b.disabled=false);refresh()}
   message=()=>guess.join(' ')+'  '+'· '.repeat(secret.length-guess.length)
   control('clear',clear)
   control('next',round)
  }
 }

 function rhythm(){
  if(k===18){
   const length=3+d*2
   const seq=range(length).map(()=>pick(4))
   let step=0
   const sound=i=>tone([262,330,392,494][i])
   const pads=cells(2,['◆','♣','✦','☾'],(i,b)=>{
    sound(i)
    if(seq[step]!==i)return done(false)
    b.classList.add('on')
    later(()=>b.classList.remove('on'),150)
    if(++step===length)done(true,length);else refresh()
   })
   busyRound=true
   seq.forEach((v,i)=>{
    const time=360+i*(650-d*80)
    later(()=>{pads[v].classList.add('on');sound(v)},time)
    later(()=>{pads[v].classList.remove('on');if(i===length-1){busyRound=false;refresh()}},time+315)
   })
   message=()=>busyRound?say('watch'):say('ready')+'  '+step+'/'+length
  }else if(k===19){
   document.body.classList.add('blind')
   const target=1+pick(2+d)+d+pick(10)/10
   let start,delta
   const hit=button(grid,say('startTap'),b=>{
    if(!start){
     start=timekeeper.now()
     b.dataset.word='stopTap';refresh();return
    }
    delta=Math.abs(target-(timekeeper.now()-start)/1000)
    busyRound=true
    award(Math.max(0,10-Math.round(delta*(8+d*4))))
    later(round,1150)
   },'timerHit')
   hit.dataset.word='startTap'
   grid.style.setProperty('--cols',1)
   keyHandler=e=>{if(e.code==='Space'){e.preventDefault();hit.click()}}
   message=()=>delta===undefined?target.toFixed(1)+' s':'Δ '+delta.toFixed(2)+' s'
  }else if(k===20){
   const arrows=['↑','→','↓','←']
   let target,inverse
   function turn(){
    target=pick(4)
    inverse=pick(2)
    cue.className=inverse?'reverse':'forward'
    refresh()
   }
   message=()=>(inverse?'−  ':'+  ')+arrows[target]
   const pads=cells(4,arrows,i=>{
    award(i===(target+2*inverse)%4?1:-1)
    turn()
   })
   turn()
   keyHandler=e=>{
    const i=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key)
    if(i>=0){e.preventDefault();pads[i].click()}
   }
   if(d) {
    const expire=()=>{turn();later(expire,d===1?2300:1400)}
    later(expire,d===1?2300:1400)
   }
  }else if(k===21){
   const w=3+d
   const sorted=shuffle(range(99)).slice(0,w*w).sort((a,b)=>a-b)
   let index=0
   const list=shuffle(sorted)
   cells(w,list.map(i=>i+1),(i,b)=>{
    if(list[i]!==sorted[index]){award(-1);return}
    b.disabled=true
    if(++index===list.length)done(true,3);else award()
   })
   message=()=>'↑   '+index+' / '+list.length
  }else{
   const cols=8,rows=5
   const freq=[523,440,392,330,262]
   const keys=cells(cols,range(rows*cols).map(()=>''),(i,b)=>{
    if(b.classList.toggle('on'))tone(freq[Math.floor(i/cols)])
   })
   keys.forEach((b,i)=>b.setAttribute('aria-label',Math.floor(i/cols)+1+' · '+(i%cols+1)))
   let pos=0
   const pulse=()=>{
    keys.forEach((b,i)=>{
     b.classList.toggle('sweep',i%cols===pos)
     if(i%cols===pos&&b.classList.contains('on')&&!document.hidden&&!$('album').open)tone(freq[Math.floor(i/cols)],.3)
    })
    pos=(pos+1)%cols
    later(pulse,[360,260,175][d])
   }
   pulse()
   control('clear',()=>keys.forEach(b=>b.classList.remove('on')))
   message=()=>[360,260,175][d]+' ms  ·  8 × 5'
  }
 }

 function canvasGame(){
  const canvas=node('canvas',board,'field')
  canvas.width=canvas.height=840
  canvas.tabIndex=0
  canvas.setAttribute('aria-label',deck[id][3])
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2)
  const mint='#74ffdb',gold='#ffcf68',pink='#ff729a',lilac='#bba6ff'
  const speed=1+d*.26
  const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
  function disc(x,y,r,color){
   ctx.beginPath();ctx.fillStyle=color;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  function rect(x,y,w,h,color,r=6){
   ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()
  }
  function glyph(x,y,text,color,size){
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+size+'px Segoe UI Symbol, sans-serif';ctx.fillStyle=color;ctx.fillText(text,x,y)
  }
  const stars=range(55).map(()=>[pick(420),pick(420),pick(3)*.5+.4])
  let x=210,y=210,vx=135,vy=0,dir=1,angle=0,goal=2,spawn=0,items=[],click=()=>{},drawFrame
  const keys=new Set()
  keyHandler=e=>{
   if(e.code==='Space'){e.preventDefault();if(!busyRound)click(x,y)}
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();keys.add(e.key)}
  }
  const release=e=>keys.delete(e.key)
  canvas.onblur=()=>keys.clear()
  canvas.onpointerdown=e=>{
   if(busyRound)return
   canvas.setPointerCapture(e.pointerId)
   const [a,b]=coords(e)
   if(k<2)x=a
   click(a,b)
  }
  function coords(e){
   const box=canvas.getBoundingClientRect()
   return [(e.clientX-box.left)*420/box.width,(e.clientY-box.top)*420/box.height]
  }
  canvas.onpointermove=e=>{if(k<2)x=coords(e)[0]}
  if(k===0){
   drawFrame=dt=>{
    spawn-=dt
    if(spawn<=0){items.push({x:25+pick(370),y:-15,good:pick(4)>0});spawn=.53/speed}
    for(const a of items){
     a.y+=dt*148*speed
     glyph(a.x,a.y,a.good?'★':'✖',a.good?gold:pink,29)
     if(Math.abs(a.y-370)<15&&Math.abs(a.x-x)<34){a.y=460;award(a.good?1:-2)}
    }
    items=items.filter(a=>a.y<437)
    glyph(x,370,'▲',mint,42)
    rect(x-12,391,24,4,lilac)
   }
  }else if(k===1){
   const w=98-17*d
   items=range(24).map(i=>({x:14+66*(i%6),y:24+32*Math.floor(i/6),color:[pink,gold,mint,lilac][Math.floor(i/6)]}))
   let bx=210,by=270
   vy=-185
   drawFrame=dt=>{
    bx+=dt*vx*speed;by+=dt*vy*speed
    if(bx<8||bx>412){vx*=-1;bx=clamp(bx,8,412)}
    if(by<8)vy=Math.abs(vy)
    const center=clamp(x,w/2,420-w/2)
    if(by>365&&by<384&&vy>0&&Math.abs(bx-center)<w/2+6){
     vy=-Math.abs(vy);vx=240*(bx-center)/w*2
     if(Math.abs(vx)<20)vx=35
    }
    if(by>430){by=240;bx=210;vy=-185;vx=135;award(-1)}
    for(const b of items)rect(b.x,b.y,60,25,b.color)
    const hit=items.findIndex(b=>bx>b.x-5&&bx<b.x+65&&by>b.y-6&&by<b.y+31)
    if(hit>=0){
     items.splice(hit,1);vy*=-1;award()
     if(!items.length)done(true,5)
    }
    rect(clamp(x-w/2,0,420-w),374,w,12,mint)
    disc(bx,by,8,'white')
   }
  }else if(k===2){
   const margin=.43-.09*d
   drawFrame=dt=>{
    angle+=dir*dt*2.25*speed
    ctx.lineWidth=19;ctx.lineCap='round'
    for(const [a,b,c] of [[0,7,'#45386f'],[goal-margin,goal+margin,mint]]){
     ctx.strokeStyle=c;ctx.beginPath();ctx.arc(210,210,148,a,b);ctx.stroke()
    }
    disc(210+148*Math.cos(angle),210+148*Math.sin(angle),15,pink)
    glyph(210,210,score,'white',60)
   }
   click=()=>{
    const ok=Math.cos(angle-goal)>=Math.cos(margin)
    if(ok){dir*=-1;goal=angle+dir*(1.3+(typeof journal==='undefined'?Math.random():journal.random())*3)}
    award(ok?1:-1)
   }
  }else if(k===3){
   items=[{x:110,w:200}]
   x=0
   drawFrame=dt=>{
    const last=items.at(-1)
    x+=dir*dt*172*speed
    if(x<0||x+last.w>420){dir*=-1;x=clamp(x,0,420-last.w)}
    items.forEach((a,i)=>rect(a.x,378-25*i,a.w,22,'hsl('+(235+i*11)+' 75% 72%)'))
    rect(x,378-25*items.length,last.w,22,mint)
   }
   click=()=>{
    const last=items.at(-1)
    const w=last.w-Math.abs(x-last.x)
    if(w<3)return done(false)
    items.push({x:Math.max(x,last.x),w})
    if(items.length>13)items.shift()
    award(w>last.w-6?3:1)
    x=dir>0?0:420-w
   }
  }else if(k===4){
   const gap=159-d*23
   click=()=>{dir*=-1;vy=dir*110}
   drawFrame=dt=>{
    vy=clamp(vy+dir*dt*380,-205,205)
    y=clamp(y+vy*dt,12,408)
    spawn-=dt
    if(spawn<=0){items.push({x:430,y:105+pick(210)});spawn=2.2/speed}
    for(const b of items){
     b.x-=117*speed*dt
     rect(b.x,0,36,b.y-gap/2,lilac)
     rect(b.x,b.y+gap/2,36,420-b.y-gap/2,lilac)
     if(!b.hit&&b.x<105&&b.x>42&&Math.abs(y-b.y)>gap/2-10){b.hit=true;award(-1)}
     if(b.x<=42&&!b.hit){b.hit=true;award()}
    }
    items=items.filter(a=>a.x>-40)
    disc(90,y,12,mint);glyph(90,y,dir>0?'↓':'↑','#151027',15)
   }
  }else if(k===5){
   const orb=()=>({x:38+pick(344),y:38+pick(344),vx:pick(180)-90,vy:pick(180)-90})
   items=range(5+d).map(orb)
   drawFrame=dt=>items.forEach((a,i)=>{
    a.x+=dt*speed*a.vx;a.y+=dt*speed*a.vy
    if(a.x<25||a.x>395)a.vx*=-1
    if(a.y<25||a.y>395)a.vy*=-1
    const c=i<=d?pink:mint
    disc(a.x,a.y,27,c+'33');disc(a.x,a.y,20,c);glyph(a.x,a.y,i<=d?'×':'✦','#161129',22)
   })
   click=(a,b)=>{
    const i=items.findLastIndex(v=>Math.hypot(v.x-a,v.y-b)<27)
    if(i>=0){items[i]=orb();award(i<=d?-1:1)}
   }
  }else{
   let color=mint,last
   for(const c of [mint,gold,pink,lilac,'#ffffff']){
    const swatch=button(tools,'●',()=>color=c)
    swatch.style.color=c
   }
   control('clear',()=>ctx.clearRect(0,0,420,420))
   ctx.lineWidth=3;ctx.lineCap='round'
   const stroke=(a,b)=>{
    ctx.save();ctx.translate(210,210);ctx.strokeStyle=color
    const arms=[4,8,12][d]
    for(let i=0;i<arms;i++){
     ctx.rotate(Math.PI*2/arms)
     ctx.beginPath();ctx.moveTo(last[0]-210,last[1]-210);ctx.lineTo(a-210,b-210);ctx.stroke()
    }
    ctx.restore()
    last=[a,b]
   }
   click=(a,b)=>{last=[a,b];stroke(a+.1,b)}
   canvas.onpointermove=e=>{if(e.buttons&&last)stroke(...coords(e))}
   return
  }
  let prior=timekeeper.now()
  function frame(now){
   const dt=Math.min(.035,(now-prior)/1000)
   prior=now
   if(!busyRound&&!document.hidden&&!$('album').open){
    if(keys.has('ArrowLeft'))x-=330*dt
    if(keys.has('ArrowRight'))x+=330*dt
    x=clamp(x,15,405)
    ctx.clearRect(0,0,420,420)
    for(const [a,b,r] of stars)disc(a,b,r,'#ffffff42')
    drawFrame(dt)
   }
   nextFrame=timekeeper.frame(frame)
  }
  canvas.onkeyup=release
  canvas.onkeydown=e=>{e.stopPropagation();if(!e.repeat)keyHandler(e)}
  keyHandler.release=release
  frame(prior)
 }
 document.addEventListener('keydown',e=>{
  if(!keyHandler||e.repeat||e.altKey||e.ctrlKey||e.metaKey||$('album').open||e.target.closest('select,button:focus-visible'))return
  keyHandler(e)
 },{signal:listeners.signal})
 document.addEventListener('keyup',e=>keyHandler?.release?.(e),{signal:listeners.signal})
 root.hidden=false
 document.body.classList.add('arcading')
 summary=(k===22||k===23)?['arc_creative']:['arc_result',score,record]
 round()
 return {refresh,dispose(){listeners.abort();reset();root.hidden=true;document.body.classList.remove('arcading')}}
}
