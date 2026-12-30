// Independent story ingredients. Keep indices stable across languages and releases.
const prompts=[
 ['投诉信|投訴信|Complaint|苦情の手紙','给这个角色写一封投诉信，把道具当作证物。|給這個角色寫一封投訴信，把道具當作證物。|Write a complaint to the character. Use the prop as evidence.|この相手に苦情の手紙を書こう。道具は証拠品。'],
 ['午夜广告|午夜廣告|Midnight Ad|深夜の広告','让角色用一句广告词卖出这件道具。|讓角色用一句廣告詞賣出這件道具。|Give the character one line to sell this object.|この人が道具を売るための宣伝文句を考えよう。'],
 ['密室逃脱|密室逃脫|The Escape|脱出劇','角色被锁在冰箱里。只用这件道具，怎么逃？|角色被鎖在冰箱裡。只用這件道具，怎麼逃？|Your hero is locked in a fridge. Escape with just this prop.|冷蔵庫に閉じ込められた！この道具だけで脱出しよう。'],
 ['辞职现场|辭職現場|I Quit|退職届','替角色写辞职信。罪魁祸首就是道具。|替角色寫辭職信。罪魁禍首就是道具。|Write the character’s resignation letter. Blame the object.|退職の理由を道具のせいにして退職届を書こう。'],
 ['博物馆夜|博物館夜|Night Exhibit|夜の博物館','给未来考古学家写展品说明，解释角色如何使用道具。|給未來考古學家寫展品說明，解釋角色如何使用道具。|Write a museum label explaining how the character used the object.|未来の博物館に飾る道具の使い方を説明しよう。'],
 ['反派宣言|反派宣言|Evil Plan|悪役の計画','用角色的口吻宣布如何用道具统治世界。|用角色的口吻宣布如何用道具統治世界。|As the villain, announce how this object will take over the world.|悪役になり、この道具で世界を征服する計画を語ろう。'],
 ['今日头条|今日頭條|Breaking News|速報','编一个离谱的新闻标题，主角和道具都要出现。|編一個離譜的新聞標題，主角和道具都要出現。|Write a bizarre headline featuring the character and prop.|人物と道具が登場する奇妙なニュース見出しを書こう。'],
 ['暗号接头|暗號接頭|Secret Signal|秘密の合図','设计一句暗号，让角色认出携带道具的你。|設計一句暗號，讓角色認出攜帶道具的你。|Invent a passphrase so this character can identify you and the prop.|道具を持ったあなたを見つけるための合言葉を作ろう。'],
 ['荒诞菜谱|荒誕食譜|Odd Recipe|謎のレシピ','写一道虚构料理，角色是主厨，道具是厨具。|寫一道虛構料理，角色是主廚，道具是廚具。|Invent a fictional dish. The character cooks with this tool.|この道具を使ってシェフが作る架空の料理を考えよう。'],
 ['三行剧场|三行劇場|Three Lines|三行劇場','写三句对话。第一句由角色说，最后一句由道具说。|寫三句對話。第一句由角色說，最後一句由道具說。|Write three lines. The character speaks first, the object last.|三行の会話を書こう。最初は人物、最後は道具のセリフ。'],
 ['离谱发明|離譜發明|Patent Office|発明局','角色用道具解决了一个没人遇到过的问题。写专利名。|角色用道具解決了一個沒人遇到過的問題。寫專利名。|Name a patent for a problem nobody has, solved with this object.|道具で誰も困っていない問題を解決した発明に名前をつけよう。'],
 ['宇宙售后|宇宙售後|Tech Support|宇宙サポート','角色报告道具出了故障。写出最出人意料的客服回复。|角色回報道具出了故障。寫出最出人意料的客服回覆。|This customer reports a broken item. Reply as an unusual support agent.|道具が壊れたと連絡が来た。意外なサポートの返事を書こう。']
]
const ingredients=[
 [
 '失眠的火山|失眠的火山|A sleepless volcano|眠れない火山',
 '怕水的海王|怕水的海王|A sea king afraid of water|水が怖い海の王',
 '退休的黑洞|退休的黑洞|A retired black hole|引退したブラックホール',
 '会害羞的路灯|會害羞的路燈|A shy streetlight|照れ屋の街灯',
 '赶早班车的幽灵|趕早班車的幽靈|A commuting ghost|始発に乗る幽霊',
 '晕车的飞碟|暈車的飛碟|A carsick UFO|乗り物酔いする宇宙船',
 '只活一秒的侦探|只活一秒的偵探|A one-second detective|寿命一秒の探偵',
 '倒着走的国王|倒著走的國王|A king who walks backwards|後ろ歩きの王様',
 '丢了影子的忍者|丟了影子的忍者|A shadowless ninja|影をなくした忍者',
 '被猫收养的龙|被貓收養的龍|A dragon raised by cats|猫に育てられた竜',
 '坚持素食的鲨鱼|堅持素食的鯊魚|A vegetarian shark|菜食主義のサメ',
 '地铁里的雪人|地鐵裡的雪人|A subway snowman|地下鉄の雪だるま',
 '害怕打字的键盘|害怕打字的鍵盤|A keyboard scared of typing|入力が怖いキーボード',
 '月球快递员|月球快遞員|A lunar courier|月の配達員',
 '过敏的春天|過敏的春天|Spring with hay fever|花粉症の春',
 '昨日的你|昨日的你|Yesterday’s you|昨日のあなた'
 ],[
 '会预言的袜子|會預言的襪子|A prophetic sock|予言する靴下',
 '半张明天的车票|半張明天的車票|Half of tomorrow’s ticket|半分の明日の切符',
 '一瓶星期一|一瓶星期一|A bottle of Monday|月曜日の瓶詰め',
 '没有底的茶杯|沒有底的茶杯|A bottomless teacup|底のないカップ',
 '能擦掉声音的橡皮|能擦掉聲音的橡皮|A sound eraser|音を消す消しゴム',
 '拒绝开门的钥匙|拒絕開門的鑰匙|A stubborn key|扉を開けない鍵',
 '一块云味披萨|一塊雲味披薩|A slice of cloud pizza|雲味のピザ',
 '隐形的扩音器|隱形的擴音器|An invisible megaphone|透明な拡声器',
 '只会说不的印章|只會說不的印章|A stamp that says no|断るだけのハンコ',
 '记仇的镜子|記仇的鏡子|A spiteful mirror|根に持つ鏡',
 '一厘米的彩虹|一公分的彩虹|A tiny rainbow|一センチの虹',
 '不会停的电梯|不會停的電梯|An unstoppable elevator|止まらないエレベーター',
 '固体的风|固體的風|Solid wind|固体の風',
 '第十三个月|第十三個月|A thirteenth month|十三番目の月',
 '漏电的魔杖|漏電的魔杖|A sparking wand|火花を散らす杖',
 '最后一个撤销键|最後一個復原鍵|The last undo key|最後の取り消しキー'
 ],[
 '结尾必须道歉|結尾必須道歉|End with an apology|最後に謝る',
 '全程用问句|全程用問句|Use only questions|疑問文だけで',
 '说得像天气预报|說得像天氣預報|Sound like a forecast|天気予報風に',
 '加一个错误代码|加一個錯誤碼|Add an error code|エラー番号を入れる',
 '必须押韵|必須押韻|Make it rhyme|韻を踏む',
 '只用表情符号|只用表情符號|Emoji only|絵文字だけで',
 '模仿体育解说|模仿體育播報|Use sports commentary|スポーツ実況風に',
 '结局突然停电|結局突然停電|End in a blackout|最後に停電する',
 '不要提及主角名字|不要提及主角名字|Never name the hero|名前を明かさない',
 '加入一句悄悄话|加入一句悄悄話|Include a whisper|ささやきを入れる',
 '必须出现数字 42|必須出現數字 42|Include the number 42|数字の42を使う',
 '从结局倒着讲|從結局倒著講|Tell it backwards|結末から語る',
 '让读者以为在做梦|讓讀者以為在做夢|Make it feel like a dream|夢のように',
 '假装时间暂停了|假裝時間暫停了|Time has stopped|時間が止まっている',
 '语气极其严肃|語氣極其嚴肅|Be absurdly serious|とにかく真剣に',
 '加上猫的评价|加上貓的評價|Include a cat’s review|猫の感想を添える'
 ]]
function oddCards(){
 return prompts.map(([title,desc],i)=>[['dice','snap','beat','play'][i%4],[60,30,120][i%3],tr(title),tr(desc)])
}
const oddTitle=()=>tr('奇遇卡|奇遇卡|Wild cards|お題カード')
function mountStory(id){
 const root=$('arena')
 const board=$('board')
 const fields=ingredients.map((pool,i)=>{
  const row=node('button',board,'ingredient')
  const label=node('small',row,'')
  const value=node('b',row,'')
  node('span',row,'','↻')
  let index=pick(pool.length)
  function update(){
   label.textContent=tr(['角色|角色|Who|人物','道具|道具|Prop|道具','限制|限制|Twist|条件'][i])
   value.textContent=tr(pool[index])
  }
  row.onclick=()=>{index=(index+1+pick(pool.length-1))%pool.length;update();tone(460+i*90)}
  return update
 })
 const draft=node('textarea',board,'storyText')
 draft.maxLength=800
 draft.oninput=()=>{$('score').textContent=draft.value.length+' / 800'}
 draft.oninput()
 root.hidden=false
 document.body.classList.add('arcading')
 const refresh=()=>{
  $('arcTitle').textContent='✦ '+deck[id][2]
  $('hint').textContent=tr('点击任意一行重抽 · 结束后保留草稿|點任一列重抽 · 結束後保留草稿|Tap a row to reroll · Draft stays after time runs out|行をタップして再抽選 · 終了後も下書きを保持')
  draft.placeholder=tr('在这里写下你的奇思妙想…|在這裡寫下你的靈感…|Write your wild idea here…|アイデアを書こう…')
  draft.setAttribute('aria-label',draft.placeholder)
  fields.forEach(f=>f())
 }
 refresh()
 return {refresh,dispose(){
  $('draft').value=draft.value
  $('score').textContent=''
  $('hint').textContent=''
  board.replaceChildren()
  root.hidden=true
  document.body.classList.remove('arcading')
 }}
}
