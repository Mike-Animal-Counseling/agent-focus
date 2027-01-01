from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parent
def launch(p):
 return p.chromium.launch(executable_path=os.getenv("AF_TEST_CHROMIUM"),args=['--allow-file-access-from-files'])
import json,base64,io
from PIL import Image
web=root.parent/'internal/deck/web'
doc=(web.parents[1]/'desktop/center.html').read_text(encoding='utf-8-sig')
desktop=web.parents[1]/'desktop'
doc=doc.replace('__HUB_JS__',(desktop/'hub.js').read_text(encoding='utf-8-sig')).replace('__HUB_CSS__',(desktop/'hub.css').read_text(encoding='utf-8-sig'))
logos={f.stem:'data:image/'+('svg+xml' if f.suffix=='.svg' else 'png')+';base64,'+base64.b64encode(f.read_bytes()).decode() for f in (desktop/'logos').glob('*') if f.suffix in ['.png','.svg']}
profiles=json.loads((web.parents[1]/'agents/catalog.json').read_text(encoding='utf-8-sig'))
art=base64.b64encode((web/'beat.png').read_bytes()).decode()
with sync_playwright() as p:
 b=launch(p)
 for setup in (True,False):
  page=b.new_page(viewport={'width':1000,'height':696},reduced_motion='reduce')
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.evaluate("""window.desktopAction=async(_,k)=>k==='live'?{enabled:true,agents:{'Claude Code':{active:1},'OpenCode':{active:2,waiting:1}}}:k==='inspect'?{memory:12400000,cpu:.12,cache:3850000}:'ok'""")
  obj=dict(Logos=logos,Catalog=profiles,Executable='AgentFocus.exe',Patch='cordis.yml',Pref=dict(Open=True,Native=True,Return=True,Delay=3,Timeout=120,LowPower=False,Language='zh-CN',Connect={a['id']:a['id'] in ['codex','claude','opencode'] for a in profiles if a['mode'] in ['hook','plugin']}),Detected=dict(codex=True,claude=True,gemini=True),Setup=setup,Version='0.7.1',Path=r'%LOCALAPPDATA%\Programs\AgentFocus')
  page.set_content(doc.replace('__MODEL__',json.dumps(obj)).replace('__ART__',art).replace('__TOKEN__','a'*64))
  assert not errors,errors
  for code in ['zh-CN','en','ja','zh-TW']:
   page.select_option('#lang',code)
   for i in range(1 if setup else 4):
    if not setup:page.locator('nav button').nth(i).click()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if not setup and i==1:
     assert page.locator('.agent').count()==len(profiles)
     for agent in profiles:
      page.click('[data-focus="'+agent['id']+'-more"]')
      expected=(0 if agent['mode']=='client' else 2)+int(bool(agent.get('acp')))+int(agent.get('review') in ('decide','veto'))
      switches=page.locator('dialog input.switch')
      assert switches.count()==expected,(agent['id'],switches.count(),expected)
      if agent.get('review')=='decide':
       assert switches.first.is_checked()
       switches.first.uncheck()
       assert page.evaluate("id=>p.Rules[id].NoReview",agent['id'])
       switches.first.check()
       assert not page.evaluate("id=>p.Rules[id].NoReview",agent['id'])
      assert page.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1')
      page.keyboard.press('Escape')
     page.wait_for_function("n=>document.querySelectorAll('.agent img').length===n&&Array.from(document.querySelectorAll('.agent img')).every(i=>i.complete&&i.naturalWidth>0)",arg=len(profiles)-1,timeout=5000)
     if code=='zh-CN' and os.getenv('AF_PREVIEWS'):
      page.evaluate('''()=>{
       const board=el(document.body,'section','logo-preview')
       board.style.cssText='position:fixed;inset:0;z-index:10;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;background:#f6f5fc;padding:24px'
       for(const a of catalog.filter(a=>a.id!=='generic')){
        const row=el(board,'div')
        row.style.cssText='display:grid;justify-items:center;align-content:center;gap:8px;background:white;border-radius:14px;font-size:14px;font-weight:600'
        badge(row,a);el(row,'span','',a.name)
       }
      }''')
      page.locator('.logo-preview').screenshot(path=str(Path(os.environ['AF_PREVIEWS'])/'all-agents.png'))
      page.evaluate("document.querySelector('.logo-preview').remove()")
     page.fill('.search input','deepseek')
     page.click('.who')
     assert '--patch' in page.locator('dialog textarea').input_value()
     page.keyboard.press('Escape')
     page.fill('.search input','')
     page.select_option('.tools select','acp')
     assert page.locator('.agent').count()==13
     page.click('[data-focus="opencode-more"]')
     assert json.loads(page.locator('dialog textarea').input_value())['args']==['-acp','opencode','--','opencode','acp']
     page.keyboard.press('Escape')
     page.select_option('.tools select','')
     page.evaluate('document.activeElement.blur()')
     if code=='zh-CN' and os.getenv('AF_PREVIEWS'):
      page.click('[data-focus="opencode-more"]')
      page.screenshot(path=str(Path(os.environ['AF_PREVIEWS'])/'agent-options.png'))
      page.keyboard.press('Escape')
      page.evaluate('document.activeElement.blur()')
    if code=='zh-CN':
     print(setup,i,page.evaluate('document.documentElement.scrollHeight'))
     img=Image.open(io.BytesIO(page.screenshot()))
     # Fixed visual anchors for the dark rail, canvas and primary button
     assert img.getpixel((15,60))[0]<110 and img.getpixel((475,10))[0]>230
     r=page.locator('#save').bounding_box()
     assert r['x']>620 and r['y']+r['height']<=696
     assert img.getpixel((int(r['x'])+14,int(r['y'])+20))[2]>160
     if os.getenv('AF_PREVIEWS'):
      img.save(Path(os.environ['AF_PREVIEWS'])/('setup.png' if setup else f'settings-{i}.png'))
   page.set_viewport_size({'width':760,'height':610})
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if not setup:
    page.locator('nav button').nth(1).click()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert page.evaluate('document.querySelector(".hublist").scrollWidth<=document.querySelector(".hublist").clientWidth')
    page.click('[data-focus="deepseek-more"]')
    assert page.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth')
    page.keyboard.press('Escape')
   page.set_viewport_size({'width':1000,'height':696})
  page.click('#save')
  if setup:assert page.locator('.complete').count()==1
  assert not errors,errors
  page.close()
 page=b.new_page(viewport={'width':1280,'height':820},reduced_motion='reduce')
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((web/'index.html').as_uri())
 assert page.evaluate('deck.length')==396
 page.evaluate('''()=>{
   for(let i=0;i<396;i++){
    current=i;begin()
    if(!timer||loadData('checkpoint',{}).id!==i)throw Error('mount '+i)
    clearGame()
   }
 }''')
 for n in [1,3,84,124,384]:
  page.evaluate('id=>{current=id;begin()}',n)
  page.wait_for_timeout(110)
  page.evaluate('''()=>{
   for(let i=0;i<3;i++)document.querySelector('#game .lit,#game button,#board button,#grid button')?.click()
   checkpoint()
  }''')
  snap='''()=>JSON.stringify([current,summary,Array.from(document.querySelectorAll('#game button,#board button,#grid button'),b=>[b.innerText,b.className]),document.querySelector('#game b')?.innerText])'''
  before=page.evaluate(snap)
  page.reload()
  page.evaluate('recover()')
  assert page.evaluate(snap)==before,n
  page.evaluate('clearGame()')
 page.evaluate("saveData('checkpoint',{id:12,left:19,score:7});recover()")
 assert page.evaluate("loadData('checkpoint',{}).version===2&&summary[1]===7")
 assert not errors,errors[:3]
 print('PASS all cards and checkpoint migration')
 b.close()
