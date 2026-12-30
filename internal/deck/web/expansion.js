// Keep the first 96 IDs stable, including the original twelve stories.
const sections=[
 '街机|街機|Action|アクション','视觉|視覺|Visual|視覚','逻辑|邏輯|Logic|論理','节奏与创作|節奏與創作|Rhythm & art|リズムと創作',
 '迷宫|迷宮|Trails|迷路','桌游|桌遊|Tabletop|テーブル','反应|反應|Reflex|反射神経','图形|圖形|Patterns|図形','策略|策略|Strategy|戦略','实验室|實驗室|Lab|実験室'
]
const expansion=[
 ['➤','星际迷航|星際迷航|Star Route|星の航路','从 ● 走到 ★，避开墙。|從 ● 走到 ★，避開牆。|Step from ● to ★ around walls.|壁を避けて●から★へ。'],
 ['♞','骑士远征|騎士遠征|Knight Hop|騎士の旅','走日字跳到星星。|走日字跳到星星。|Reach the star with L-shaped jumps.|ナイトの動きで星へ。'],
 ['❄','冰湖漂移|冰湖漂移|Ice Drift|氷の湖','点方向滑到底，停在星上。|點方向滑到底，停在星上。|Slide to a wall. Stop on the star.|壁まで滑って星に止まろう。'],
 ['⚑','钥匙地牢|鑰匙地牢|Vault Run|鍵の迷宮','按顺序拿齐数字再去 ★。|依序拿齊數字再去 ★。|Collect numbers in order before ★.|数字を順に集めてから★へ。'],
 ['✎','一笔铺路|一筆鋪路|Ink Trail|一筆書き','上下左右走遍空格，不回头。|上下左右走遍空格，不回頭。|Visit every open tile once. No diagonals.|縦横に一度ずつ全マスを通ろう。'],
 ['☁','雾中寻路|霧中尋路|Fog Walk|霧の道','记住星的位置，走出迷雾。|記住星的位置，走出迷霧。|Remember the star and navigate the fog.|星の位置を覚えて霧の中を進もう。'],
 ['♠','月下二十一|月下二十一|Moon 21|月夜の21','抽到比对手大，别超过 21。|抽到比對手大，別超過 21。|Draw to beat the rival without passing 21.|21を超えず相手より大きく。'],
 ['⚄','存钱罐|存錢罐|Piggy Bank|貯金箱','掷出 1 清空本轮，及时存分。|擲出 1 清空本輪，及時存分。|Bank points before a one wipes the pot.|1が出る前に得点を確保。'],
 ['↕','高低预言|高低預言|High Low|大小予想','猜下张牌更大还是更小，范围 1–13。|猜下張牌更大還是更小，範圍 1–13。|Predict higher or lower, from 1 to 13.|次の札の大小を予想。範囲は1〜13。'],
 ['⚂','幸运重投|幸運重投|Lucky Reroll|振り直し','点骰子锁定，重投凑齐相同点数。|點骰子鎖定，重投湊齊相同點數。|Lock dice and reroll until all match.|サイコロを固定し同じ目を揃えよう。'],
 ['✌','手势对决|手勢對決|Hand Duel|じゃんけん','猜拳连胜，平局不算。|猜拳連勝，平局不算。|Win consecutive rounds of rock paper scissors.|じゃんけんで連勝しよう。'],
 ['▤','多米诺接龙|骨牌接龍|Domino Chain|ドミノつなぎ','接上相同数字，用完所有牌。|接上相同數字，用完所有牌。|Match either end to the number. Use every tile.|数字の合う牌を全部つなごう。'],
 ['✹','地心冒头|地心冒頭|Pop Up|穴たたき','点冒出的星星，别碰炸弹。|點冒出的星星，別碰炸彈。|Tap popping stars. Avoid bombs.|星を叩いて爆弾を避けよう。'],
 ['◉','红灯急停|紅燈急停|Green Light|青信号','等到出现 GO 再点，越快越好。|等到出現 GO 再點，越快越好。|Wait for GO, then tap fast.|GO が出たらすぐタップ。'],
 ['⇆','双轨分拣|雙軌分揀|Split Shift|仕分け','按左右键分拣队首图案。|按左右鍵分揀隊首圖案。|Sort the first symbol into its matching lane.|先頭の記号を左右に仕分けよう。'],
 ['◎','脉冲锁定|脈衝鎖定|Pulse Lock|パルス','光点走到金框时按下。|光點走到金框時按下。|Tap when the light reaches the gold frame.|光が金枠に来たらタップ。'],
 ['☄','流星雨|流星雨|Meteor Rain|流星群','移动底部飞船躲开下落的陨石。|移動底部飛船躲開下落的隕石。|Move your ship to dodge falling rocks.|下の船を動かして隕石を避けよう。'],
 ['✂','拆弹专家|拆彈專家|Fuse Cut|導火線','倒计时内依次剪断指定符号。|倒數內依序剪斷指定符號。|Cut symbols in order before time runs out.|時間内に記号を順番に切ろう。'],
 ['◫','转角拼画|轉角拼畫|Quarter Turn|回転パズル','点小方阵顺时针旋转，拼出主对角线。|點小方陣順時針旋轉，拼出主對角線。|Rotate blocks to light the main diagonal.|ブロックを回して左上から右下の線を作ろう。'],
 ['▥','缺失一格|缺失一格|Missing Tile|欠けたマス','找出数列中缺失的数字。|找出數列中缺失的數字。|Fill the gap in the number sequence.|数列の空欄を埋めよう。'],
 ['✜','叠影|疊影|Overprint|重ね絵','点亮上面两行图案的重合位置。|點亮上面兩列圖案的重合位置。|Mark columns lit in both top rows.|上の2行で両方光る列を選ぼう。'],
 ['◐','半面旗|半面旗|Half Tone|半分の旗','每行每列恰好一半亮格，锁定格不动。|每行每列恰好一半亮格，鎖定格不動。|Light half of each row and column. Locks stay fixed.|縦横とも半分を点灯。鍵は固定。'],
 ['⬡','星图复刻|星圖復刻|Trace Map|星図模写','记住星点连线顺序，再依次点出。|記住星點連線順序，再依序點出。|Remember the numbered stars. Tap them in order.|星の番号を覚えて順にタップ。'],
 ['◒','色谱工坊|色譜工坊|Spectrum|色の工房','交换两格，从暗到亮排列。|交換兩格，從暗到亮排列。|Swap tiles to sort from dark to light.|2枚ずつ交換し暗い順に並べよう。'],
 ['♛','女王花园|女王花園|Queen Garden|女王の庭','每行放一后，横竖斜都不能相遇。|每行放一后，橫豎斜都不能相遇。|Place one queen per row. No shared lines or diagonals.|各行に女王を置き縦横斜めの衝突を防ごう。'],
 ['✕','连线对决|連線對決|Line Duel|三目勝負','抢先连成指定长度，横竖斜都行。|搶先連成指定長度，橫豎斜都行。|Make a line of the shown length before the bot.|相手より先に指定数を並べよう。'],
 ['♧','森林守卫|森林守衛|Firebreak|防火帯','点空地建墙，阻止火蔓延到树。|點空地建牆，阻止火蔓延到樹。|Build walls each turn to protect the tree from fire.|空き地に壁を築き木を火から守ろう。'],
 ['⚑','夺旗战|奪旗戰|Flag Race|旗争奪','每回合走一步，抢在对手前拿旗。|每回合走一步，搶在對手前拿旗。|Step one square per turn. Beat the bot to the flag.|一歩ずつ進み相手より先に旗へ。'],
 ['▲','三塔搬运|三塔搬運|Tower Shift|塔の引越し','把左塔移到右边，大盘不能压小盘。|把左塔移到右邊，大盤不能壓小盤。|Move the left tower right. Smaller discs go on top.|小さい円盤を上にして右の塔へ移そう。'],
 ['♢','领地染色|領地染色|Flood Land|陣取り','从左上角换色，在步数内占满全场。|從左上角換色，在步數內佔滿全場。|Flood from top left in the allotted turns.|左上から色を広げて手数内に全体を染めよう。'],
 ['⚗','药水配方|藥水配方|Potion Mix|調合','加减原料，调出目标浓度。|加減原料，調出目標濃度。|Add or remove ingredients to match the target.|材料を加減して目標値へ。'],
 ['☼','光束折射|光束折射|Beam Bend|光の反射','旋转镜面让光从左上射到右下。|旋轉鏡面讓光從左上射到右下。|Flip mirrors to guide light from top left to bottom right.|鏡を返して左上から右下へ光を導こう。'],
 ['⊕','磁极反转|磁極反轉|Pole Flip|磁極反転','点格子反转整行和整列，让全部变正。|點格子反轉整行和整列，讓全部變正。|Flip a row and column together. Make all positive.|行と列を反転し全て正にしよう。'],
 ['⚖','天平谜题|天平謎題|Balance|天びん','挑出同样重量的砝码，数量必须准确。|挑出同樣重量的砝碼，數量必須準確。|Match the weight with exactly the shown number of pieces.|指定個数の重りで釣り合わせよう。'],
 ['☂','水量实验|水量實驗|Water Lab|水の実験','装满、倒空或互倒，量出目标水量。|裝滿、倒空或互倒，量出目標水量。|Fill, empty or pour to measure the target in either jug.|満たす、空にする、移す操作で指定量を作ろう。'],
 ['⚙','齿轮校准|齒輪校準|Gear Sync|歯車合わせ','转动齿轮也会带动右邻，让箭头全朝上。|轉動齒輪也會帶動右鄰，讓箭頭全朝上。|Turn each gear and its right neighbor. Point all up.|右隣も回る歯車を全て上向きに。'],
]
sections.push('观察|觀察|Observation|観察','算术|算術|Numbers|計算','棋盘|棋盤|Boards|盤上','记忆|記憶|Memory|記憶','机关|機關|Machines|仕掛け','派对|派對|Party|パーティー')
expansion.push(
 ['♧','四叶寻踪|四葉尋蹤|Solo Glyph|ひとりぼっち','找到唯一没有同伴的图案。|找到唯一沒有同伴的圖案。|Find the only unpaired symbol.|ペアのない記号を探そう。'],
 ['∑','星群普查|星群普查|Star Census|星の数','数一数星星有几颗。|數一數星星有幾顆。|Count the stars.|星を数えよう。'],
 ['≋','长短之间|長短之間|Long Shot|長さ比べ','选出最长的横条。|選出最長的橫條。|Pick the longest bar.|一番長い棒を選ぼう。'],
 ['◌','静止世界|靜止世界|Still Point|静止点','找出唯一不会变化的格子。|找出唯一不會變化的格子。|Find the only tile that never changes.|変わらないマスを探そう。'],
 ['☷','多数派|多數派|Majority|多数派','点出现次数最多的图案。|點出現次數最多的圖案。|Tap the most frequent symbol.|一番多い記号を選ぼう。'],
 ['◩','面积直觉|面積直覺|Area Eye|面積感覚','估计亮色格子的百分比，选最近值。|估計亮色格子的百分比，選最近值。|Estimate the lit percentage. Choose the closest.|光るマスの割合に近い値を選ぼう。'],
 ['÷','因数猎人|因數獵人|Factor Hunt|約数探し','选出所有能整除目标的数。|選出所有能整除目標的數。|Pick all divisors of the target.|目標の約数を全て選ぼう。'],
 ['±','运算补丁|運算補丁|Operator|演算子','补上缺少的运算符。|補上缺少的運算符。|Supply the missing operator.|演算記号を補おう。'],
 ['⅔','分数擂台|分數擂台|Fraction Fight|分数勝負','选出最大的分数。|選出最大的分數。|Choose the largest fraction.|最大の分数を選ぼう。'],
 ['▦','迷你数方|迷你數方|Latin Square|数の広場','点空格循环数字，每行每列不能重复。|點空格循環數字，每行每列不能重複。|Cycle blanks. No repeats in a row or column.|空欄を押して縦横の数字を重複なく揃えよう。'],
 ['◷','时区旅人|時區旅人|Time Warp|時差旅行','计算经过指定分钟后的时刻。|計算經過指定分鐘後的時刻。|Find the time after the indicated minutes.|指定分後の時刻を選ぼう。'],
 ['▥','二进制灯|二進位燈|Bit Lamps|二進ランプ','按位点灯组成目标数字。|按位點燈組成目標數字。|Switch on binary lamps to make the number.|二進ランプで目標値を作ろう。'],
 ['▣','仓库推箱|倉庫推箱|Crate Push|箱押し','推箱到旗子上。只能推不能拉。|推箱到旗子上。只能推不能拉。|Push the box to the flag. No pulling.|箱を押して旗まで運ぼう。'],
 ['●','跳子归一|跳子歸一|Peg Leap|玉跳び','跳过邻子落入空位，吃到只剩一颗。|跳過鄰子落入空位，吃到只剩一顆。|Jump a neighbor into a hole. Leave one peg.|隣の玉を飛び越えて残り1個に。'],
 ['♜','城堡布防|城堡布防|Rook Watch|城の守り','放置最少的车，照亮所有空格。墙挡视线。|放置最少的車，照亮所有空格。牆擋視線。|Cover all open tiles with as few rooks as possible. Walls block sight.|壁に遮られないよう少ないルークで全域を照らそう。'],
 ['▨','连片消除|連片消除|Cluster Pop|かたまり消し','消除相邻同色块，剩余方块会下落。|消除相鄰同色塊，剩餘方塊會下落。|Pop connected matching groups. Tiles fall down.|同じ色の塊を消すと上から落ちてくる。'],
 ['♙','青蛙过河|青蛙過河|Pond Swap|カエル渡り','两队换边，只能前进一格或跳过一只。|兩隊換邊，只能前進一格或跳過一隻。|Swap sides by stepping forward or jumping one frog.|前進か1匹飛び越しで左右を入れ替えよう。'],
 ['◈','叠星合成|疊星合成|Star Merge|星合成','点相邻同数格合并，达到目标。|點相鄰同數格合併，達到目標。|Merge equal neighbors to reach the target.|隣の同数を合体して目標へ。'],
 ['◍','消失现场|消失現場|Vanishing Act|消失','找出消失的图案。|找出消失的圖案。|Which symbol disappeared?|消えた記号は？'],
 ['↶','倒带机|倒帶機|Rewind|巻き戻し','倒序输入刚才的数字。|倒序輸入剛才的數字。|Enter the digits in reverse.|数字を逆順に入力。'],
 ['♨','杯中宝|杯中寶|Cup Chase|カップ追跡','跟踪藏星星的杯子，停下再选。|追蹤藏星星的杯子，停下再選。|Follow the cup hiding the star. Pick when still.|星のカップを追い止まったら選ぼう。'],
 ['◔','回看挑战|回看挑戰|Look Back|振り返り','当前图案和指定步数前相同吗？|當前圖案和指定步數前相同嗎？|Match the symbol from N steps ago?|指定回数前と同じ？'],
 ['❖','双生坐标|雙生座標|Twin Spots|双子の位置','记住图案，找出指定图案的两个位置。|記住圖案，找出指定圖案的兩個位置。|Remember the board. Find both copies of the target.|配置を覚えて指定記号を2個探そう。'],
 ['☀','记忆购物|記憶購物|Basket List|お買い物','记住清单，再选齐所有物品。|記住清單，再選齊所有物品。|Memorize the list and collect every item.|リストを覚えて全て選ぼう。'],
 ['↔','翻转列车|翻轉列車|Flip Train|逆転列車','点两个位置反转区间，排成升序。|點兩個位置反轉區間，排成升序。|Reverse a range by tapping both ends. Sort ascending.|両端を押し区間を反転して昇順へ。'],
 ['≡','轨道平移|軌道平移|Row Shift|列ずらし','点行向右平移，对齐每列图案。|點列向右平移，對齊每欄圖案。|Shift rows right to align symbols vertically.|行を右へずらして縦を揃えよう。'],
 ['✳','信号路由|訊號路由|Signal Router|信号経路','从亮格沿箭头走到星，点格旋转箭头。|從亮格沿箭頭走到星，點格旋轉箭頭。|Rotate arrows to route the signal to the star.|矢印を回し信号を星へ。'],
 ['⊞','拼板覆盖|拼板覆蓋|Tile Cover|タイル敷き','选相邻两格放骨牌，铺满空地。|選相鄰兩格放骨牌，鋪滿空地。|Cover all open space with adjacent pairs.|隣り合う2マスずつ埋めよう。'],
 ['◴','同步钟摆|同步鐘擺|Clock Sync|時計合わせ','每个按钮推进不同步数，归零所有钟。|每個按鈕推進不同步數，歸零所有鐘。|Advance all clocks with the buttons. Reach zero together.|ボタンで全ての時計を同時に0へ。'],
 ['⌘','绳结解开|繩結解開|Untangle|糸ほどき','交换端点，让上下连线不交叉。|交換端點，讓上下連線不交叉。|Swap lower endpoints until no lines cross.|下端を交換して線の交差をなくそう。'],
 ['☕','咖啡订单|咖啡訂單|Café Rush|喫茶店','按顺序调配订单，多余配料会扣分。|按順序調配訂單，多餘配料會扣分。|Build orders in sequence. Extra toppings cost points.|順番通りにトッピング。余分は減点。'],
 ['★','追光舞台|追光舞台|Spotlight|スポットライト','点亮一整行之前，别让亮格熄灭。|點亮一整列之前，別讓亮格熄滅。|Light up a row before the lights fade.|消える前に横一列を点灯。'],
 ['☯','默契投票|默契投票|Mind Vote|心読み','双人轮流选，猜中对方的图案。|雙人輪流選，猜中對方的圖案。|Two players take turns. Guess the first pick.|2人で交代し最初の人の選択を当てよう。'],
 ['✈','火箭充能|火箭充能|Rocket Fuel|ロケット燃料','连续点按充能，达到目标后停止两秒。|連續點按充能，達到目標後停止兩秒。|Tap to fuel. Hold the target for two seconds.|連打で充電し目標で2秒停止。'],
 ['♬','指尖鼓队|指尖鼓隊|Drum Line|指ドラム','跟着节拍，在闪亮时点鼓。|跟著節拍，在閃亮時點鼓。|Hit the drum on each flash.|光に合わせて叩こう。'],
 ['☃','雪球接力|雪球接力|Snow Relay|雪玉リレー','交替点两边滚雪球，别连点同一边。|交替點兩邊滾雪球，別連點同一邊。|Alternate sides to grow a snowball. Never double tap.|左右交互に押して雪玉を育てよう。']
)
games.push(...expansion.map(([icon,name,rule],i)=>[['play','beat','dice','snap'][Math.floor(i/6)%4],icon,name,rule]))
const isStory=id=>id>=84&&id<96
const cardId=(k,d)=>k>=120?384+4*d+k-120:k<24?12+d*24+k:k<96?96+d*72+k-24:312+d*24+k-96
function allExtra(){
 const cards=Array(72).concat(oddCards())
 games.forEach(([art,icon,title,desc],k)=>levels.forEach((_,d)=>{
  cards[cardId(k,d)-12]=[art,[30,60,120][d],tr(title),tr(desc)]
 }))
 return cards.concat(packCards())
}
let category=-1
function expandedGame(k,d,{grid,board,tools,cells,button,control,done,award,later,refresh,setCue,lock}){
 const n=4+d,N=n*n,A=range(N),x=i=>i%n,y=i=>Math.floor(i/n)
 const dirs=[-n,1,n,-1],arrows=['↑','→','↓','←'], adjacent=i=>dirs.map(v=>i+v).filter(j=>A.includes(j)&&Math.abs(x(j)-x(i))<=1)
 const pool=['★','☀','♣','♥','✿','☂','♦','☾','♫','⚡','✈','▲','■','☁','●','♛']
 const rand=a=>a[pick(a.length)],sample=(a,m)=>shuffle(a).slice(0,m),nums=m=>range(m).map(i=>i+1)
 const cue=v=>{setCue(typeof v==='function'?v:()=>String(v));refresh()}
 const action=(label,fn)=>button(tools,label,fn)
 const answer=(choices,correct)=>choices.forEach(v=>action(v,()=>done(v===correct)))
 const choices=(a,v)=>answer(shuffle([v,...sample(a.filter(j=>j!==v),2+d)]),v)
 const tick=(fn,ms)=>{function run(){if(fn()!==false)later(run,ms)}later(run,ms)}
 const swap=(a,i,j)=>{[a[i],a[j]]=[a[j],a[i]]}
 let tiles=[]
 function render(cols,items,fn=()=>{}){
  grid.replaceChildren()
  tiles=cells(cols,items,fn)
  return tiles
 }
 const mark=(i,on=true)=>tiles[i].classList.toggle('on',on)
 const paint=values=>values.forEach((v,i)=>tiles[i].textContent=v)
 function two(fn){
  let first=null
  return i=>{if(first===null){first=i;mark(i)}else{mark(first,false);fn(first,i);first=null}}
 }
 const restart=()=>control('retry',()=>lock())
 const moves=fn=>arrows.forEach((a,j)=>action(a,()=>fn(dirs[j])))
 const m=k-24
 if(m<6){
  let pos=0,goal=N-1,step=1,fog=false
  const path=A.map(i=>y(i)*n+(y(i)%2?n-1-x(i):x(i)))
  const walls=new Set(sample(A.filter(i=>y(i)>0&&x(i)<n-1),n+d))
  if(m===0||m===5){
   // Carve a randomized route first; obstacles can never seal it off.
   const route=new Set([0])
   if(m===5)goal=rand(A.filter(i=>x(i)+y(i)>=n))
   let at=0
   while(at!==goal){
    at=rand(adjacent(at).filter(j=>j>at&&x(j)<=x(goal)&&y(j)<=y(goal)))
    route.add(at)
   }
   walls.clear()
   sample(A.filter(i=>!route.has(i)),n+2*d).forEach(i=>walls.add(i))
  }
  if(m===1||m===4)walls.clear()
  if(m===3)for(const i of A)if(x(i)%2===0)walls.delete(i)
  if(m===4){for(const v of path.splice(N-2-d))walls.add(v);goal=path.at(-1)}
  const keys=m===3?sample(A.filter(i=>i&&i!==goal&&!walls.has(i)),2+d):[]
  function show(){
   const around=adjacent(pos)
   tiles.forEach((b,i)=>{
    const hidden=fog&&i!==pos&&!around.includes(i)
    b.textContent=hidden?'·':i===pos?(m===1?'♞':'●'):walls.has(i)?'▪':i===goal?'★':keys.includes(i)?keys.indexOf(i)+1:''
    b.disabled=!hidden&&walls.has(i)
    b.classList.toggle('beacon',!hidden&&i===goal&&i!==pos)
    b.classList.toggle('mist',hidden)
    mark(i,i===pos)
   })
   if(m===3)cue(step>keys.length?'★':'→ '+step)
   if(m===4)cue((N-walls.size-1)+' ◇')
  }
  function go(i){
   if(walls.has(i)||i===pos)return
   if(m===1?Math.abs((x(i)-x(pos))*(y(i)-y(pos)))!==2:!adjacent(pos).includes(i))return
   if(m===2){const delta=i-pos;while(adjacent(i).includes(i+delta)&&!walls.has(i+delta))i+=delta}
   if(m===4)walls.add(pos)
   pos=i
   if(keys[step-1]===i)step++
   show()
   if(m===4?walls.size===N-1:i===goal&&step>keys.length)done(true,n)
  }
  render(n,A,go);show()
  if(m===5)later(()=>{fog=true;show()},1400-300*d)
  if(m===2)moves(v=>go(pos+v))
  if(m===4)restart()
 }
 else if(m===6){
  let sum=6+pick(9),target=15+d+pick(4)
  const show=()=>cue(()=>sum+'   /   '+say('bot')+' '+target)
  show()
  action('+ 🂠',()=>{sum+=1+pick(10);show();if(sum>=21)done(sum===21,3)})
  action('✓',()=>done(sum>target,2))
 }else if(m===7){
  let pot=0
  cue('⚄  0')
  action('⚄',()=>{const v=1+pick(6);pot+=v;cue('⚄ '+v+' → '+pot+' / '+(5+d*4));if(v===1)done(false)})
  action('✓',()=>{if(pot>=5+d*4)done(true,pot)})
  cue('⚄  0  →  ≥ '+(5+d*4))
 }else if(m===8){
  let v=pick(13)+1,streak=0
  cue(v)
  for(const sign of [-1,1])action(sign<0?'↓':'↑',()=>{
   const next=rand(nums(13).filter(j=>j!==v))
   if((next-v)*sign<0)return done(false)
   v=next;cue(v+'   ★ '+(++streak)+'/'+n)
   if(streak===n)done(true,n)
  })
 }else if(m===9){
  let rolls=5
  const dice=range(n).map(()=>pick(6))
  if(new Set(dice).size===1)dice[0]=(dice[0]+1)%6
  const show=()=>{paint(dice.map(i=>'⚀⚁⚂⚃⚄⚅'[i]));cue('↻ '+rolls);if(new Set(dice).size===1||!rolls)done(new Set(dice).size===1,n)}
  render(n,dice,i=>tiles[i].classList.toggle('on'))
  action('↻',()=>{rolls--;dice.forEach((_,i)=>{if(!tiles[i].classList.contains('on'))dice[i]=pick(6)});show()})
  show()
 }else if(m===10){
  let wins=0
  const hands=['✊','✋','✌']
  cue('★ 0 / '+(d+2))
  render(3,hands,i=>{
   const r=pick(3)
   if((i-r+3)%3===1)wins++
   cue(hands[i]+' : '+hands[r]+' · ★ '+wins+'/'+(d+2))
   if((r-i+3)%3===1||wins===d+2)laterEnd(wins===d+2)
  })
 }else if(m===11){
  let start=pick(6),v=start
  const parts=shuffle(range(6+3*d).map(()=>{const a=v;v=pick(6);return [a,v]}))
  cue(start)
  render(3,parts.map(([a,b])=>'⚀⚁⚂⚃⚄⚅'[a]+'⚀⚁⚂⚃⚄⚅'[b]),(i,b)=>{
   const [a,c]=parts[i]
   if(!parts[i].includes(start))return
   b.disabled=true;start=a===start?c:a;cue(start)
   if(tiles.every(b=>b.disabled))done(true,n)
  })
  restart()
 }else if(m===12){
  let star,bomb
  const pop=()=>{star=pick(N);bomb=(star+1+pick(N-1))%N;paint(A.map(i=>i===star?'★':i===bomb?'💣':''))}
  render(n,A,i=>{if(i===star){award();pop()}else if(i===bomb)award(-2)})
  pop();tick(pop,950-d*240)
 }else if(m===13){
  let start=0
  const hit=button(board,'…',()=>{
   if(!start)return done(false)
   const ms=Math.round(performance.now()-start)
   cue(ms+' ms');laterEnd(ms<650-d*140)
  },'timerHit')
  later(()=>{start=performance.now();hit.textContent='GO';hit.classList.add('on')},800+pick(2400))
 }else if(m===14){
  const queue=range(n).map(()=>pick(2)),icons=['◆','●']
  const show=()=>{paint(queue.map(i=>icons[i]));mark(0)}
  render(n,queue);show()
  icons.forEach((v,i)=>action(v,()=>{award(queue.shift()===i?1:-1);queue.push(pick(2));show()}))
 }else if(m===15){
  let at=0,target=1+pick(n*2-1),stopped=false
  render(n,range(n*2).map(()=>''),()=>{stopped=true;done(at===target,3)})
  tiles[target].classList.add('sweep');mark(0)
  tick(()=>{if(stopped)return false;mark(at,false);at=(at+1)%tiles.length;mark(at)},240-60*d)
 }else if(m===16){
  let ship=1,rocks=[]
  render(n,A,i=>{ship=x(i);show()})
  function show(){
   paint(A.map(i=>rocks.includes(i)?'☄':i===N-n+ship?'▲':''))
   A.forEach(i=>{
    mark(i,i===N-n+ship)
    tiles[i].classList.toggle('meteor',rocks.includes(i))
   })
  }
  show()
  tick(()=>{
   rocks=[...rocks.map(i=>i+n).filter(i=>i<N),...sample(range(n),1+d)]
   show()
   if(rocks.includes(N-n+ship)){done(false);return false}
   if(rocks.some(i=>i>=N-n))award()
  },650-d*130)
 }else if(m===17){
  const values=sample(pool,n+2),order=sample(values,n)
  let left=8-d
  const show=()=>cue(left+'s  '+order.join(' '))
  render(4,values,(i,b)=>{if(order[0]!==values[i])return done(false);order.shift();b.disabled=true;show();if(!order.length)done(true,n)})
  show();tick(()=>{if(!order.length)return false;if(!--left){done(false);return false}show()},1000)
 }else if(m===18){
  const size=2*(d+2),angles=range(size/2).map(()=>1)
  const show=()=>tiles.forEach((b,i)=>{const a=i%size,r=Math.floor(i/size);mark(i,(a&~1)===(r&~1)&&(a%2^r%2)===angles[r>>1])})
  render(size,range(size*size).map(()=>''),i=>{
   const j=Math.floor(i/size/2)
   if(j!==Math.floor(i%size/2))return
   angles[j]^=1;show();if(angles.every(v=>!v))done()
  });show()
 }else if(m===19){
  const a=pick(10),b=2+pick(7),seq=range(5).map(i=>a+b*i+d*i*i),idx=1+pick(3)
  cue(seq.map((v,i)=>i===idx?'?':v).join('  '))
  choices(nums(12).map(i=>seq[idx]-6+i),seq[idx])
 }else if(m===20){
  const rows=[sample(range(n),n-1),sample(range(n),n-2+(d===0?1:0))]
  const target=rows[0].filter(v=>rows[1].includes(v))
  render(n,range(3*n).map(i=>i>=2*n?'?':''),i=>{if(i<2*n)return;if(!target.includes(i%n))return done(false);mark(i);if(target.every(j=>tiles[j+2*n].classList.contains('on')))done()})
  rows.forEach((r,j)=>r.forEach(i=>{mark(i+j*n);tiles[i+j*n].disabled=true}))
 }else if(m===21){
  const size=d===2?6:4,ids=range(size*size),rows=shuffle(range(size)),cols=shuffle(range(size))
  const on=ids.filter(i=>(rows[i%size]+cols[Math.floor(i/size)])%size<size/2),fixed=sample(on,size-d)
  const lines=range(size).flatMap(r=>[ids.filter(i=>i%size===r),ids.slice(r*size,(r+1)*size)])
  render(size,ids.map(i=>fixed.includes(i)?'•':''),i=>{tiles[i].classList.toggle('on');if(lines.every(l=>l.filter(j=>tiles[j].classList.contains('on')).length===size/2))done(true,n)})
  fixed.forEach(i=>{mark(i);tiles[i].disabled=true})
 }else if(m===22){
  const order=sample(A,n)
  let ready=false
  render(n,A.map(i=>order.includes(i)?order.indexOf(i)+1:''),(i,b)=>{if(!ready)return;if(order.shift()!==i)return done(false);mark(i);if(!order.length)done(true,n)})
  later(()=>{paint(A.map(()=>''));ready=true;cue(()=>say('ready'))},1800)
 }else if(m===23){
  const values=shuffle(range(6+3*d)),h=pick(360)
  if(values.every((v,i)=>v===i))values.reverse()
  const show=()=>tiles.forEach((b,i)=>b.style.background='hsl('+h+' 70% '+(15+75*values[i]/values.length)+'%)')
  render(3,values.map(()=>''),two((i,j)=>{swap(values,i,j);show();if(values.every((v,i)=>i===v))done(true,n)}));show()
 }
 else if(m===24){
  const queens=new Set()
  render(n,A.map(()=>''),(i,b)=>{
   if(queens.delete(i)){b.textContent='';mark(i,false);return}
   if([...queens].some(j=>x(i)===x(j)||y(i)===y(j)||Math.abs(x(i)-x(j))===Math.abs(y(i)-y(j))))return award(-1)
   queens.add(i);b.textContent='♛';mark(i);if(queens.size===n)done(true,n)
  })
 }else if(m===25){
  const size=n-1,line=d?4:3,ids=range(size*size),state=ids.map(()=>''),lines=[]
  for(const i of ids)for(const delta of [1,size,size+1,size-1]){
   const l=range(line).map(j=>i+j*delta)
   if(l.at(-1)<ids.length&&(delta===size||Math.abs(i%size-l.at(-1)%size)===line-1))lines.push(l)
  }
  cue('× '+line)
  const win=v=>lines.some(l=>l.every(i=>state[i]===v))
  const move=v=>ids.find(i=>{if(state[i])return false;state[i]=v;const yes=win(v);state[i]='';return yes})
  render(size,state,i=>{
   if(state[i])return
   state[i]='×';paint(state);mark(i)
   if(win('×'))return done(true,n)
   if(state.every(Boolean))return done(true,1)
   const j=move('○')??(d?move('×'):undefined)??rand(ids.filter(i=>!state[i]))
   state[j]='○';paint(state)
   if(win('○'))done(false)
   else if(state.every(Boolean))done(true,1)
  })
 }else if(m===26){
  const fire=new Set([0,...(d?[1]:[]),...(d===2?[n]:[])]),walls=new Set()
  const draw=()=>paint(A.map(i=>fire.has(i)?'🔥':walls.has(i)?'▩':i===N-1?'🌲':''))
  render(n,A,i=>{
   if(i===N-1||fire.has(i)||walls.has(i))return
   walls.add(i)
   const prev=fire.size
   for(const j of [...fire])for(const v of adjacent(j))if(!walls.has(v))fire.add(v)
   draw()
   if(fire.has(N-1)||fire.size===prev)done(!fire.has(N-1),N-fire.size)
  });draw()
 }else if(m===27){
  let me=0,bot=N-1
  const flag=(n-2)*n+1,dist=i=>Math.abs(x(i)-x(flag))+Math.abs(y(i)-y(flag))
  const show=()=>paint(A.map(i=>i===me?'●':i===bot?'○':i===flag?'⚑':''))
  render(n,A,i=>{
   if(!adjacent(me).includes(i))return
   me=i
   if(me===flag)return done(true,n)
   const opts=adjacent(bot)
   bot=pick(4)>d?rand(opts):opts.sort((a,b)=>dist(a)-dist(b))[0]
   show();if(bot===flag)done(false)
  });show()
 }else if(m===28){
  let first=null
  const stacks=[nums(n-1).reverse(),[],[]]
  function show(){
   stacks.forEach((stack,i)=>{
    tiles[i].replaceChildren()
    tiles[i].setAttribute('aria-label',String.fromCharCode(65+i)+' · '+stack.join(' '))
    for(const size of stack){
     const disk=node('span',tiles[i],'disk')
     disk.style.width=(18+size*74/(n-1))+'%'
     disk.style.setProperty('--disk',['#78f4d0','#ffc672','#ff8fb6','#bdaaff','#89d7ff'][size-1])
    }
   })
  }
  render(3,stacks,i=>{
   if(first===null){if(stacks[i].length){first=i;mark(i)}return}
   if(!stacks[i].length||stacks[first].at(-1)<stacks[i].at(-1))stacks[i].push(stacks[first].pop())
   mark(first,false);first=null;show();if(stacks[2].length===n-1)done(true,n)
  }).forEach(b=>b.classList.add('tower'));show()
 }else if(m===29||m===51){
  const colors=['#ffd388','#a995fe','#80efd7','#ff8fab','#98d6ff'].slice(0,3+d)
  const values=A.map(()=>pick(colors.length))
  const group=i=>{
   const set=new Set([i])
   for(const j of set)for(const v of adjacent(j))if(values[j]===values[i])set.add(v)
   return [...set]
  }
  let turns=n+3+d
  const show=()=>tiles.forEach((b,i)=>{b.style.background=colors[values[i]]||'transparent';b.textContent=values[i]<0?'':pool[values[i]];b.style.color='#1b1539'})
  render(n,A,i=>{
   if(m===29){
    if(values[i]===values[0])return
    group(0).forEach(j=>values[j]=values[i]);cue(--turns)
    if(group(0).length===N||!turns)done(group(0).length===N,n)
   }else{
    if(values[i]<0||group(i).length<2)return
    const hit=group(i);award(hit.length);hit.forEach(j=>values[j]=-1)
    for(const col of range(n)){
     const ids=A.filter(j=>x(j)===col).reverse(),a=ids.map(j=>values[j]).filter(v=>v>=0)
     ids.forEach((j,r)=>values[j]=a[r]??-1)
    }
    if(!A.some(j=>values[j]>=0&&group(j).length>1))done(true,1)
   }
   show()
  });show();if(m===29)cue(turns);else restart()
 }else if(m===30){
  let total=0
  const ops=[n,-(n-1),2*n+1],goal=n*n+pick(n*n)
  cue('0 → '+goal)
  ops.forEach(v=>action((v>0?'+':'')+v,()=>{total+=v;cue(total+' → '+goal);if(total===goal)done(true,n)}))
 }else if(m===31||m===62){
  const mirrors=A.map(()=>pick(m===31?2:4))
  function trace(){
   A.forEach(i=>mark(i,false))
   let pos=0,dir=1
   const seen=new Set()
   while(A.includes(pos)&&!seen.has(pos*4+dir)){
    seen.add(pos*4+dir);mark(pos)
    if(pos===N-1){done(true,n);break}
    dir=m===31?dir^(mirrors[pos]?3:1):mirrors[pos]
    const j=pos+dirs[dir]
    if(!adjacent(pos).includes(j))break
    pos=j
   }
  }
  const icon=i=>i===N-1?'★':m===31?['╱','╲'][mirrors[i]]:arrows[mirrors[i]]
  mirrors[0]=0
  render(n,A.map(icon),(i,b)=>{mirrors[i]=(mirrors[i]+1)%(m===31?2:4);b.textContent=icon(i);trace()});trace()
 }else if(m===32){
  const state=A.map(()=>0)
  const flip=i=>A.forEach(j=>{if(x(i)===x(j)||y(i)===y(j))state[j]^=1})
  sample(A,d+2).forEach(flip)
  const show=()=>A.forEach(i=>{mark(i,!state[i]);tiles[i].textContent=state[i]?'−':'+'})
  render(n,A,i=>{flip(i);show();if(!state.some(Boolean))done(true,n)});show()
 }else if(m===33){
  const vals=sample(nums(20),n*2),sum=a=>a.reduce((a,b)=>a+b,0),goal=sum(sample(vals,2+d)),sel=new Set()
  const show=()=>cue(sum([...sel].map(i=>vals[i]))+' / '+goal+'   × '+(2+d))
  render(n,vals,i=>{if(!sel.delete(i))sel.add(i);mark(i,sel.has(i));show();if(sel.size===d+2&&sum([...sel].map(j=>vals[j]))===goal)done(true,n)});show()
 }else if(m===34){
  const cap=[[3,5],[4,7],[5,9]][d],v=[0,0],goal=[4,2,7][d]
  function show(){cue(v[0]+'/'+cap[0]+'   → '+goal+' ←   '+v[1]+'/'+cap[1]);if(v.includes(goal))done(true,n)}
  render(3,['A+','A→B','A−','B+','B→A','B−'],i=>{
   const j=i<3?0:1,h=1-j
   if(i%3===1){const a=Math.min(v[j],cap[h]-v[h]);v[j]-=a;v[h]+=a}
   else v[j]=i%3===0?cap[j]:0
   show()
  });show()
 }else if(m===35){
  const v=range(n).map(()=>1+pick(3))
  render(n,v.map(i=>arrows[i]),i=>{v[i]=(v[i]+1)%4;if(i+1<n)v[i+1]=(v[i+1]+3)%4;paint(v.map(j=>arrows[j]));if(!v.some(Boolean))done(true,n)})
 }
 else if(m===36){
  const a=sample(pool,n*2),v=a.pop()
  render(n,shuffle([...a,...a,v]),(i,b)=>done(b.textContent===v))
 }else if(m===37||m===40||m===41){
  const count=2+pick(N-4)
  if(m===40){
   const icons=sample(pool,n),values=shuffle(A.map(i=>icons[i<n+2?0:1+i%(n-1)]))
   render(n,values,i=>done(values[i]===icons[0]))
  }else{
   const ids=sample(A,count)
   render(n,A.map(i=>m===41?'':ids.includes(i)?'★':rand(pool.slice(1))))
   if(m===41)ids.forEach(i=>mark(i))
   const v=m===41?Math.round(100*count/N)+'%':count
   choices(nums(N).map(j=>m===41?Math.round(100*j/N)+'%':j),v)
  }
 }else if(m===38){
  const sizes=shuffle(range(n))
  render(1,sizes.map(()=>''),i=>done(sizes[i]===0)).forEach((b,i)=>{
   b.classList.add('bar')
   node('span',b,'measure').style.width=(94-sizes[i]*(6-d*2))+'%'
  })
 }else if(m===39){
  const still=pick(N),values=A.map(()=>pick(8))
  render(n,values.map(v=>pool[v]),i=>done(i===still))
  tick(()=>A.forEach(i=>{if(i!==still&&pick(3)){values[i]=(values[i]+1)%8;tiles[i].textContent=pool[values[i]]}}),650)
 }else if(m===42){
  const values=shuffle(nums(2*n)),target=rand(values.slice(0,n))*(2+pick(n))
  cue(target)
  render(n,values,(i,b)=>{if(target%values[i])return award(-1);mark(i);b.disabled=true;if(values.every((v,j)=>target%v||tiles[j].disabled))done(true,n)})
 }else if(m===43){
  const a=3+pick(n*n),b=2+pick(n),ops=['+','−','×','÷'],j=pick(4)
  cue((j===3?a*b:a)+' ? '+b+' = '+[a+b,a-b,a*b,a][j]);answer(ops,ops[j])
 }else if(m===44){
  const values=range(n).map(()=>[1+pick(n),n+1+pick(n)]),ratio=([a,b])=>a/b
  render(3,values.map(v=>v.join('/')),i=>done(ratio(values[i])===Math.max(...values.map(ratio))))
 }else if(m===45){
  const rows=shuffle(range(n)),cols=shuffle(range(n)),nums=A.map(i=>1+(rows[y(i)]+cols[x(i)])%n)
  const missing=sample(A,n+2*d)
  missing.forEach(i=>nums[i]=0)
  const lines=range(n).flatMap(r=>[A.filter(i=>x(i)===r),A.filter(i=>y(i)===r)])
  render(n,nums.map(v=>v||''),(i,b)=>{
   nums[i]=nums[i]%n+1;b.textContent=nums[i];mark(i)
   if(!nums.includes(0)&&lines.every(l=>new Set(l.map(j=>nums[j])).size===n))done(true,n)
  }).forEach((b,i)=>b.disabled=!missing.includes(i))
 }else if(m===46){
  const start=pick(1440),delta=10+pick(n*60)
  const time=v=>[Math.floor(v/60)%24,v%60].map(a=>String(a).padStart(2,'0')).join(':')
  cue(time(start)+' + '+delta+' min')
  choices(nums(11).map(i=>time(start+delta+1440+(i-6)*5)),time(start+delta))
 }else if(m===47){
  const target=1+pick(2**n-1),values=range(n).reverse().map(i=>2**i)
  let total=0
  cue('0 → '+target)
  render(n,values,i=>{total^=values[i];mark(i,!!(total&values[i]));cue(total+' → '+target);if(total===target)done(true,n)})
 }else if(m===48){
  let box=n+1,pos=n
  const goal=N-n-2
  const show=()=>paint(A.map(i=>pos===i?'●':box===i?'▣':i===goal?'⚑':''))
  function walk(i){
   if(!adjacent(pos).includes(i))return
   if(i===box){if(!adjacent(i).includes(2*i-pos))return;box=2*i-pos}
   pos=i;show();if(box===goal)done(true,n)
  }
  render(n,A,walk);moves(v=>walk(pos+v));restart();show()
 }else if(m===49){
  const occupied=new Set([n+1])
  for(let r=0;r<n+1;r++){
   const possible=[...occupied].flatMap(i=>adjacent(i).filter(j=>!occupied.has(j)&&adjacent(j).includes(2*j-i)&&!occupied.has(2*j-i)).map(j=>[i,j]))
   if(!possible.length)break
   const [i,j]=rand(possible);occupied.delete(i);occupied.add(j);occupied.add(2*j-i)
  }
  const show=()=>paint(A.map(i=>occupied.has(i)?'●':'·'))
  render(n,A,two((i,j)=>{
   const mid=(i+j)/2
   if(!occupied.has(i)||occupied.has(j)||!occupied.has(mid)||!adjacent(i).includes(mid)||!adjacent(j).includes(mid))return
   occupied.delete(i);occupied.delete(mid);occupied.add(j);show()
   if(occupied.size===1)done(true,n)
  }));restart();show()
 }else if(m===50){
  const walls=sample(A,n-1),rooks=new Set()
  render(n,A.map(i=>walls.includes(i)?'▪':''),(i,b)=>{
   if(walls.includes(i))return
   if(!rooks.delete(i))rooks.add(i)
   b.textContent=rooks.has(i)?'♜':''
   const lit=new Set(rooks)
   for(const j of rooks)for(const v of dirs)for(let a=j;adjacent(a).includes(a+v)&&!walls.includes(a+v);a+=v)lit.add(a+v)
   A.forEach(j=>mark(j,lit.has(j)))
   if(lit.size+walls.length===N)done(true,N-rooks.size)
  })
 }else if(m===52){
  const size=2+d,values=[...range(size).map(()=>1),0,...range(size).map(()=>-1)]
  const show=()=>paint(values.map(i=>i===1?'▶':i?'◀':'·'))
  render(values.length,values,i=>{
   const j=values.indexOf(0)
   if(![1,2].includes((j-i)*values[i]))return
   swap(values,i,j);show()
   if(values.every((v,i)=>v===Math.sign(i-size)))done(true,n)
  });restart();show()
 }else if(m===53){
  const values=A.map(()=>1),target=2**(d+2)
  cue('→ '+target)
  render(n,values,two((i,j)=>{
   if(!values[i]||values[i]!==values[j]||!adjacent(i).includes(j))return
   values[j]*=2;values[i]=0;paint(values.map(v=>v||''))
   if(values[j]===target)done(true,n)
  }));restart()
 }else if(m===54||m===55||m===58||m===59){
  const values=sample(pool,n),goal=rand(values),digits=sample(nums(9),n),items=shuffle([...values,...values])
  cue(m===55?digits.join(' '):m===58?'◉':values.join(' '))
  if(m===58)render(n,items)
  later(()=>{
   if(m===54){cue(shuffle(values.filter(v=>v!==goal)).join(' '));render(n,values,i=>done(values[i]===goal))}
   if(m===55){cue('↶');render(3,nums(9),i=>{if(i+1!==digits.pop())return done(false);mark(i);if(!digits.length)done(true,n)})}
   if(m===58){let hits=0;cue(goal);render(n,items.map(()=>'?'),(i,b)=>{if(items[i]!==goal)return done(false);mark(i);b.disabled=true;b.textContent=goal;if(++hits===2)done(true,n)})}
   if(m===59){cue(()=>say('ready'));const options=shuffle([...values,...sample(pool.filter(v=>!values.includes(v)),n)]);let hits=0;render(n,options,(i,b)=>{if(!values.includes(options[i]))return done(false);b.disabled=true;mark(i);if(++hits===n)done(true,n)})}
  },1900)
 }else if(m===56){
  let pos=pick(n),swaps=n,ready=false
  render(n,range(n).map(i=>i===pos?'★':'∩'),i=>{if(ready)done(i===pos,n)})
  later(()=>{
   tiles[pos].textContent='∩'
   tick(()=>{
    if(!swaps--){ready=true;cue(()=>say('ready'));return false}
    const [i,j]=sample(range(n),2)
    cue((i+1)+' ⇄ '+(j+1));mark(i);mark(j)
    if(pos===i)pos=j;else if(pos===j)pos=i
    later(()=>{mark(i,false);mark(j,false)},350)
   },800-d*120)
  },1100)
 }else if(m===57){
  const seq=range(n).map(()=>rand(pool.slice(0,4)))
  let at=0
  const target=seq[n-1-d]
  const next=pick(2)?target:rand(pool.slice(0,4))
  cue('↶ '+(d+1))
  tick(()=>{if(at<n){cue(seq[at++]+'  · '+at);return}cue(next+'  ↶ '+(d+1));answer(['=','≠'],next===target?'=':'≠');return false},750)
 }
 else if(m===60){
  const values=shuffle(nums(n+2))
  if(values.every((v,i)=>v===i+1))values.reverse()
  render(values.length,values,two((i,j)=>{
   const a=Math.min(i,j),size=Math.abs(j-i)+1
   values.splice(a,size,...values.slice(a,a+size).reverse());paint(values)
   if(values.every((v,i)=>v===i+1))done(true,n)
  }))
 }else if(m===61){
  const offsets=range(n).map(i=>i?1+pick(n-1):0)
  const show=()=>paint(A.map(i=>pool[(i+n-offsets[y(i)])%n]))
  render(n,A,i=>{offsets[y(i)]=(offsets[y(i)]+1)%n;show();if(new Set(offsets).size===1)done(true,n)});show()
 }else if(m===63){
  const path=A.map(i=>y(i)*n+(y(i)%2?n-1-x(i):x(i)))
  const blocked=new Set(sample(range(Math.floor(N/2)),d+1).flatMap(i=>path.slice(i*2,i*2+2)))
  if(N%2)blocked.add(path.at(-1))
  render(n,A.map(i=>blocked.has(i)?'▪':''),two((i,j)=>{
   if(!adjacent(i).includes(j))return
   for(const v of [i,j]){tiles[v].disabled=true;mark(v);tiles[v].textContent=arrows[dirs.indexOf(v===i?j-i:i-j)]}
   if(tiles.every(b=>b.disabled))done(true,n)
  }));blocked.forEach(i=>tiles[i].disabled=true);restart()
 }else if(m===64){
  const mod=5+d,values=[0,0,0]
  const show=()=>{paint(values);cue('↻ '+mod+' → 0')}
  render(3,values,i=>{values[i]=(values[i]+1)%mod;values[(i+1)%3]=(values[(i+1)%3]+2)%mod;show();if(!values.some(Boolean))done(true,n)})
  // Generate from the solved state so a backward sequence always exists.
  for(const i of range(n)){const j=pick(3);values[j]=(values[j]+mod-1)%mod;values[(j+1)%3]=(values[(j+1)%3]+mod-2)%mod}
  if(!values.some(Boolean)){values[0]=1;values[1]=2}
  show()
 }else if(m===65){
  const values=shuffle(range(n))
  if(values.every((v,i)=>v===i))values.reverse()
  const canvas=node('canvas',board,'threads');canvas.width=600;canvas.height=220
  const ctx=canvas.getContext('2d')
  function show(){
   ctx.clearRect(0,0,600,220)
   values.forEach((v,i)=>{
    ctx.strokeStyle='hsl('+v*56+' 90% 76%)';ctx.lineWidth=7
    ctx.beginPath();ctx.moveTo((v+.5)*600/n,0);ctx.lineTo((i+.5)*600/n,220);ctx.stroke()
    tiles[i].style.color=ctx.strokeStyle
   })
   paint(values.map(v=>v+1))
  }
  render(n,values,two((i,j)=>{swap(values,i,j);show();if(values.every((v,i)=>i===v))done(true,n)}));show()
 }else if(m===66){
  const menu=['☕','🥛','🍫','🍒','🍯','🧊'].slice(0,n),order=A.slice(0,n+1).map(()=>rand(menu))
  cue(order.join(''))
  render(3,menu,i=>{if(menu[i]!==order[0])return award(-1);order.shift();if(order.length)cue(order.join(''));else done(true,n)})
 }else if(m===67){
  const lit=new Set()
  render(n,A.map(()=>''),i=>{
   if(lit.has(i))return
   mark(i);lit.add(i)
   if(A.filter(j=>y(i)===y(j)).every(j=>lit.has(j)))return done(true,n)
   later(()=>{lit.delete(i);mark(i,false)},1700-100*d)
  })
 }else if(m===68){
  const options=sample(pool,n)
  let secret
  cue('P1')
  render(n,options,i=>{
   if(secret!==undefined)return done(secret===options[i],n)
   secret=options[i];cue('P2');options.splice(0,n,...shuffle(options));paint(options)
  })
 }else if(m===69){
  let fuel=0
  const goal=n*2+pick(8)
  cue('0 / '+goal)
  action('▲',()=>{cue(++fuel+' / '+goal);if(fuel>goal)done(false);if(fuel===goal)later(()=>{if(fuel===goal)done(true,n)},2000)})
 }else if(m===70){
  let active=false
  const drum=button(board,'◎',()=>{award(active?1:-1);active=false;drum.classList.remove('on')},'timerHit')
  tick(()=>{active=true;drum.classList.add('on');later(()=>{active=false;drum.classList.remove('on')},390-d*85)},850-d*120)
 }else if(m===71){
  let last=-1,size=0
  cue('☃ 0 / '+n*3)
  render(2,['←','→'],i=>{
   if(last===i)return done(false)
   last=i;cue('☃ '+(++size)+' / '+n*3);if(size===3*n)done(true,n)
  })
 }
 function laterEnd(ok){lock(ok,n)}
}
