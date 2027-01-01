const catalog=model.Catalog
const installed={...p.Connect}
p.Rules??={};p.Repair={}
let live=null,scope='all',filter='',query=''
const managed=a=>['plugin','hook'].includes(a.mode)
function badge(parent,a){
 const m=el(parent,'div','monogram')
 m.setAttribute('aria-hidden','true')
 m.style.setProperty('--color',a.color)
 m.dataset.brand=a.id
 if(a.id==='generic'){icon(m,7);m.querySelector('path').setAttribute('d','M12 5v14M5 12h14');return}
 const img=el(m,'img')
 img.alt=''
 img.width=img.height=28
 img.onerror=()=>m.replaceChildren(document.createTextNode(a.mark))
 img.src=model.Logos[a.id]
}
function transport(a){
 return {hook:'Hook',plugin:t('插件|外掛|Plugin|プラグイン'),acp:'ACP',client:t('ACP 客户端|ACP 用戶端|ACP client|ACP クライアント'),vsix:'VS Code · VSIX',sdk:'Hook SDK',run:t('进程检测|行程偵測|Process|プロセス')}[a.mode]+(a.acp&&a.mode!=='acp'?' + ACP':'')
}
function dirty(){status('待保存|待儲存|Unsaved changes|未保存')}
function showAgent(a){
 const d=el(content,'dialog'),title=el(d,'h2')
 d.onclose=()=>d.remove()
 badge(title,a);el(title,'span','',a.name)
 const close=el(title,'button','','×');close.onclick=()=>d.close()
 close.setAttribute('aria-label',t('关闭|關閉|Close|閉じる'))
 const rule=p.Rules[a.id]??={Delay:0,Limit:0,Stay:false,Quiet:false}
 const say=s=>el(d,'p','',t(s))
 const health=model.Health?.[a.id]
 if(health){
  if(health.Path)el(d,'code','place',health.Path+' · '+(health.Version||t('版本未知|版本未知|Version unknown|バージョン不明')))
  if(health.Config)el(d,'code','place',health.Config)
  if(health.Check)say(health.Check==='ok'?'配置匹配 · 仍需实测|設定相符 · 仍需實測|Configuration matches · verify with a task|設定一致 · 実行確認が必要':'配置有差异，请检查重复项或修复接入|設定有差異，請檢查重複項或修復|Configuration differs. Check for duplicates or repair.|設定の差異や重複を確認してください')
 }
 if(a.acp)say(live?.agents?.[a.name]?.ready?'ACP 本次启动已握手|ACP 本次啟動已握手|ACP handshake observed this session|ACP 接続確認済み':'尚未观察到 ACP 握手|尚未觀察到 ACP 握手|No ACP handshake observed yet|ACP 接続未確認')
 const exe=model.Executable
 const quote=s=>"'"+s.replaceAll("'","''")+"'"
 const cmd='& '+quote(exe)
 function snippet(s){
  const area=el(d,'div','snippet')
  const box=el(area,'textarea');box.readOnly=true;box.value=s;box.rows=Math.min(8,s.split('\n').length+1)
  const copy=el(area,'button','',t('复制|複製|Copy|コピー'))
  copy.onclick=()=>{
   box.focus();box.select()
   let ok=false
   try{ok=document.execCommand('copy')}catch{}
   copy.textContent=ok?t('已复制|已複製|Copied|コピー済み'):'Ctrl+C'
  }
  box.setAttribute('aria-label',a.name+' · '+transport(a));box.onfocus=()=>box.select()
 }
 if(a.id==='claude')say('可审查 Bash、文件编辑和 MCP 工具。完整参数可能显示在屏幕上。|可審查 Bash、檔案編輯和 MCP 工具。完整參數可能顯示在螢幕上。|Review Bash, file edits and MCP calls. Tool inputs may appear on screen.|Bash、ファイル編集、MCP の要求を確認できます。入力内容が画面に表示されます。')
 if(a.id==='gemini')say('Hook 模式可拦截 Shell 命令。继续后仍需通过 Gemini CLI 的权限检查。|Hook 模式可攔截 Shell 指令。繼續後仍需通過 Gemini CLI 的權限檢查。|Hooks can block shell calls. Gemini CLI still checks permissions if you continue.|フックでシェル実行を拒否できます。続行すると Gemini CLI が権限を確認します。')
 if(managed(a))say('在列表启用后保存，重启助手并审核权限。仅移除本安装创建的接入。|在清單啟用後儲存，重新啟動助手並檢查權限。僅移除此安裝建立的連接。|Enable in the list, save, then restart and review permissions. Only this installation’s hooks are removed.|一覧で有効にして保存後、再起動して権限を確認してください。')
 if(a.experimental)say('实验性接入。请先核对客户端版本和 Hook 格式。|實驗性連接。請核對版本與 Hook 格式。|Experimental. Check your client’s hook format first.|試験的な連携です。フック形式を確認してください。')
 if(a.mode==='vsix'){
  say('在 VS Code 中安装随包附带的 AgentFocus-Roo.vsix，启用 Roo Code 后重新加载。只支持本机 Windows。|在 VS Code 安裝隨附的 AgentFocus-Roo.vsix 並重新載入。僅限本機 Windows。|Install AgentFocus-Roo.vsix in VS Code and reload with Roo Code enabled. Local Windows only.|VS Code で同梱の AgentFocus-Roo.vsix をインストールし、Roo Code と一緒に再読み込み。Windows ローカルのみ。')
 }
 if(a.id==='deepseek'){
  say('保存后用以下命令启动 Harness Web，桌面版不会自动加载此插件。|儲存後用以下指令啟動 Harness Web，桌面版不會自動載入。|After saving, start Harness Web with this overlay. Desktop does not load it automatically.|保存後、この設定で Harness Web を起動。デスクトップ版は自動読込しません。')
  say('实验性授权仅适用于网页插件收到且能匹配的工具请求。其他请求仍由网页处理。|實驗性授權僅適用於可配對的網頁工具請求。|Experimental. Only matching requests delivered to the web plugin qualify. Others stay in Harness.|試験機能です。Web プラグインで照合できた要求だけを扱います。')
  snippet('dsh web --patch '+quote(model.Patch))
 }
 if(a.acp||a.mode==='client'){
  say('把以下启动配置填入 ACP 客户端。与原生接入二选一。|將以下啟動設定填入 ACP 用戶端。與原生連接二選一。|Use this launch configuration in an ACP client. Choose one integration per agent.|ACP クライアントの起動設定です。フックとの併用は避けてください。')
  const cfg={command:exe,args:['-acp',a.mode==='client'?'opencode':a.id,'--',...(a.acp||['opencode','acp'])]}
  snippet(a.mode==='client'?JSON.stringify({agent_servers:{'OpenCode via AgentFocus':{type:'custom',...cfg}}},null,2):'{\n  "command": '+JSON.stringify(cfg.command)+',\n  "args": '+JSON.stringify(cfg.args)+'\n}')
 }else if(a.mode==='run'){
  say('只跟踪命令启动与退出。请追加一次性任务参数，常驻进程无法区分每轮对话。|只追蹤指令啟動與退出。請追加單次任務參數。|Append one-shot arguments. Only process start and exit are tracked, not individual chat turns.|単発タスクの引数を追加してください。プロセス開始と終了のみ検出します。')
  snippet(cmd+' -run '+a.id+' -- '+a.bin)
 }else if(a.mode==='sdk'){
  say('需要外部适配。分别在任务开始、心跳与完成事件调用，用同一唯一任务 ID 替换 job-1。|需要外部轉接。分別在開始、心跳、結束呼叫，使用相同唯一任務 ID。|External integration required. Call these separately on start, heartbeat and finish with the same unique job ID.|外部連携が必要です。同一の一意な ID で開始・ハートビート・完了時に個別実行。')
  snippet(['start','heartbeat','stop'].map(k=>cmd+' -hook '+a.id+' '+k+' job-1').join('\n'))
 }
 function field(key,name,values){
  const row=el(d,'label','',t(name))
  if(!values){toggle(row,rule,key);return}
  const menu=el(row,'select')
  for(const n of values)el(menu,'option','',n?n+' s':t(key==='Limit'?'自动|自動|Auto|自動':'立即|立即|Immediately|すぐ')).value=n
  menu.value=rule[key];menu.onchange=()=>{rule[key]=Number(menu.value);dirty()}
 }
 if(a.mode!=='client'){
  if(a.review==='decide'){
   const row=el(d,'label','',t('单次授权弹窗|單次授權彈窗|One-time approval dialogs|単発の承認ダイアログ'))
   toggle(row,{get enabled(){return !rule.NoReview},set enabled(on){rule.NoReview=!on}},'enabled')
  }
  if(a.review==='veto')field('ReviewVeto','每条 Shell 命令执行前检查|每條 Shell 指令執行前檢查|Check every shell call|全シェル操作を確認')
  if(a.acp)say('默认由客户端授权。开启后请重启 ACP 连接。完整工具参数可能显示在屏幕上。|預設由用戶端授權。開啟後請重啟 ACP 連線。工具參數可能顯示在螢幕上。|Off by default. Restart the ACP connection after enabling. Tool inputs may appear on screen.|既定ではオフです。有効化後に ACP 接続を再起動してください。ツールの入力が画面に表示されます。')
  if(a.acp)field('ReviewACP','ACP 单次授权弹窗 · 实验|ACP 單次授權彈窗 · 實驗|ACP one-time decisions · Beta|ACP の単発承認 · ベータ')
  field('Delay','等待多久后弹出|等待多久後彈出|Show deck after|表示まで',[0,3,10,30,60])
  field('Limit','推荐活动时长|推薦活動時長|Activity duration|プレイ時間',[0,30,60,180])
  field('Quiet','仅记录任务|僅記錄任務|Track silently|記録のみ')
  field('Priority','优先回切|優先切換|Return on completion even with other tasks|完了時に優先して戻る')
  field('Stay','结束后不自动回切|結束後不自動切換|Keep current window|自動で戻らない')
  const test=el(d,'button','secondary',t('模拟任务 · 10 秒|模擬任務 · 10 秒|Simulate · 10 s|テスト · 10 秒'))
  test.onclick=async()=>{
   test.disabled=true
   const res=await call('test/'+a.id)
   d.close()
   status(res==='ok'?'已发送模拟事件|已傳送模擬事件|Simulation sent|テスト送信済み':'请先启动托盘|請先啟動托盤|Start the tray first|トレイを起動してください',res!=='ok')
  }
 }
 if(managed(a)&&p.Connect[a.id]){
  const fix=el(d,'button','secondary',t('修复接入|修復連接|Repair|修復'))
  fix.onclick=()=>{p.Repair[a.id]=true;dirty();d.close()}
 }
 const done=el(d,'button','secondary',t('完成|完成|Done|完了'))
 done.onclick=()=>d.close()
 d.showModal()
}
function hub(){
 document.body.classList.add('hub')
 const led=el($('h1'),'span','signal')
 const tools=el(content,'div','tools'),search=el(tools,'label','search')
 icon(search,12)
 const input=el(search,'input');input.type='search';input.placeholder=t('搜索助手|搜尋助手|Search agents|エージェントを検索');input.value=query
 input.setAttribute('aria-label',input.placeholder)
 const types=el(tools,'select');types.setAttribute('aria-label',t('接入方式|連接方式|Integration|接続方法'))
 for(const [key,label] of Object.entries({'':'全部接入方式|全部連接方式|All integrations|すべての接続',hook:'Hook',plugin:'插件|外掛|Plugin|プラグイン',acp:'ACP',run:'进程检测|行程偵測|Process|プロセス',vsix:'VS Code · VSIX',sdk:'Hook SDK'}))el(types,'option','',t(label)).value=key
 types.value=filter
 const tabs=el(content,'div','scope'),list=el(content,'div','hublist')
 const stats=a=>live?.agents?.[a.id==='generic'?'Agent':a.name]
 const scopes={all:()=>true,local:a=>model.Detected[a.id],set:a=>p.Connect[a.id],busy:a=>stats(a)?.active}
 const labels=['全部|全部|All|すべて','已检测|已偵測|Detected|検出','已配置|已設定|Configured|設定済み','运行中|執行中|Active|実行中']
 const tabButtons=Object.keys(scopes).map(k=>{
  const b=el(tabs,'button')
  b.onclick=()=>{scope=k;paint()}
  return b
 })
 function paint(){
  const online=live&&live.enabled
  led.className='signal'+(online?' online':'')
  led.textContent=t(online?'托盘在线|托盤在線|Tray online|トレイ接続中':live?'已暂停|已暫停|Paused|一時停止':'托盘离线|托盤離線|Tray offline|オフライン')
  Object.keys(scopes).forEach((k,i)=>{
   tabButtons[i].textContent=t(labels[i])+'  '+catalog.filter(scopes[k]).length
   tabButtons[i].setAttribute('aria-pressed',scope===k)
  })
  const visible=catalog.filter(a=>scopes[scope](a)&&(!filter||a.mode===filter||filter==='plugin'&&a.mode==='vsix'||filter==='acp'&&(a.acp||a.mode==='client'))&&(a.name+' '+a.id+' '+a.bin).toLowerCase().includes(query.trim().toLowerCase()))
  const old=list.scrollTop,focus=document.activeElement?.dataset.focus
  list.replaceChildren()
  if(!visible.length)el(list,'div','empty',t('没有匹配的助手|沒有符合的助手|No matching agents|該当なし'))
  for(const a of visible){
   const r=el(list,'div','agent'),who=el(r,'button','who')
   badge(who,a)
   const label=el(who,'span','',a.name)
   el(label,'small','',transport(a)+(a.review==='decide'?' · '+t('授权|授權|Approval|承認'):a.review==='veto'?' · '+t('拦截|攔截|Veto|拒否'):'')+(a.experimental?' · Beta':''))
   who.onclick=()=>showAgent(a);who.dataset.focus=a.id
   const s=stats(a),on=p.Connect[a.id]
   let state=s?.waiting?'等待授权|等待授權|Permission|承認待ち':s?.active?'运行中|執行中|Active|実行中':on!==installed[a.id]?'待保存|待儲存|Unsaved|未保存':on?'已配置|已設定|Configured|設定済み':model.Detected[a.id]?'已检测|已偵測|Detected|検出済み':managed(a)?'未检测|未偵測|Not detected|未検出':'手动接入|手動連接|Manual|手動'
   el(r,'div','state '+(s?.waiting?'wait':s?.active?'running':on?'seen':''),t(state)+(s?.active?' · '+s.active:''))
   if(managed(a)){
    toggle(r,p.Connect,a.id)
    const sw=r.lastChild
    sw.setAttribute('aria-label',a.name);sw.dataset.focus=a.id+'-switch'
    sw.onchange=()=>{p.Connect[a.id]=sw.checked;dirty();paint()}
   }else{
    const guide=el(r,'button','secondary',t('接入|連接|Setup|設定'));guide.onclick=who.onclick;guide.dataset.focus=a.id+'-guide'
   }
   const more=el(r,'button','more');more.onclick=who.onclick;more.dataset.focus=a.id+'-more'
   more.setAttribute('aria-label',a.name+' · '+t('设置|設定|Settings|設定'));icon(more,13)
  }
  list.scrollTop=old
  if(focus)list.querySelector('[data-focus="'+focus+'"]')?.focus({preventScroll:true})
 }
 input.oninput=()=>{query=input.value;paint()}
 types.onchange=()=>{filter=types.value;paint()}
 async function refresh(){
  const next=await call('live').catch(()=>null)
  if(!led.isConnected)return
  const state=next?.agents?next:null
  if(JSON.stringify(state)!==JSON.stringify(live)){live=state;paint()}
 }
 paint();refresh();interval=setInterval(refresh,2200)
}
