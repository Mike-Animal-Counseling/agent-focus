"""Render the embedded views without a live agent or real permissions."""
import base64,json,os,time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'internal'
desktop=root/'desktop'
logos={p.stem:'data:image/'+('svg+xml' if p.suffix=='.svg' else 'png')+';base64,'+base64.b64encode(p.read_bytes()).decode() for p in (desktop/'logos').glob('*') if p.suffix in ['.png','.svg']}
profiles=json.loads((root/'agents/catalog.json').read_text(encoding='utf-8-sig'))
doc=(desktop/'surface.html').read_text(encoding='utf8').replace('__KEY__','a'*64)
now=int(time.time()*1000)
rows=[dict(Brand=a['id'],Agent=a['name'],ID=101-i,Project=['Orbit','Aurora','Studio','Sandbox'][i%4],Category=['review','test','build','edit'][i%4],Started=now-1000*(9+i*15 if i<4 else 150+i*15),Elapsed=9+i*15,Remaining=45 if i==1 else 0,Samples=5,State='running' if i<4 else 'done',Waiting=i==1,CanReturn=i!=3) for i,a in enumerate(profiles)]
q=dict(Agent='Claude Code',Transport='hook',Tool='Edit',Workspace='Orbit / src',Command="file_path:\n│ src/theme.ts\nold_string:\n│ export const accent = '#30334b'\nnew_string:\n│ export const accent = '#7658ef'\n│ export const radius = 12",Mode='decide',Expires=now+90000,Position=1)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('AF_TEST_CHROMIUM'))
 for lang in ['zh-CN','zh-TW','ja','en']:
  for mode in ['tasks','review','veto']:
   task=mode=='tasks'
   page=browser.new_page(viewport=dict(width=464 if task else 712,height=526 if task else 590))
   seen=[]
   def action(key,a,i):
    seen.append(a)
    return dict(Rows=rows,Active=4,Pending=1,Enabled=True,Port=27182,Preferred=27182) if a=='state' else True
   page.expose_function('surfaceAction',action)
   request=None if task else q if mode=='review' else dict(q,Mode='veto',Command='</pre><script>alert(1)</script>'*200,Tool='Shell')
   obj=dict(review=request,brand='claude',logos=logos,lang=lang)
   page.set_content(doc.replace('__DATA__',json.dumps(obj).replace('<',r'\u003c')))
   page.wait_for_selector('.item' if task else 'pre',timeout=3000)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if os.getenv('AF_PREVIEWS') and lang=='zh-CN' and mode!='veto':page.screenshot(path=str(Path(os.environ['AF_PREVIEWS'])/(mode+'.png')))
   if task:
    page.locator('nav button').last.click()
    assert page.locator('.item').count()==len(rows)-4
    page.locator('.item button').first.click()
    assert 'focus' in seen
   else:
    assert page.evaluate("document.activeElement.textContent.includes('Esc')")
    assert page.locator('.allow').count()==int(mode=='review')
    page.locator('.deny').evaluate('e=>e.click()')
    assert not seen
    if mode=='review':page.locator('.allow').click()
    else:page.keyboard.press('Escape')
    assert seen==(['allow'] if mode=='review' else ['skip']),seen
   page.close()
 browser.close()
print('12 surface cases passed')
