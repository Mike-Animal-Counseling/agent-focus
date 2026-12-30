const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')

const ctx=vm.createContext({})
const run=code=>vm.runInContext(code,ctx)
for(const file of ['locale','arcade','oddities','expansion','worlds','universe','spatial']){
  run(readFileSync(path.join(__dirname,'../internal/deck/web',file+'.js'),'utf8'))
}

test('new cards have translated rules and distinct story ingredients',()=>{
 for(const code of ['zh-CN','zh-TW','en','ja']){
  run('lang='+JSON.stringify(code))
  const extra=run('allExtra()')
  assert.equal(extra.length,384)
  assert.equal(new Set(extra.map(c=>c[2])).size,136)
  const odd=run('oddCards()')
  assert.equal(odd.length,12)
  for(const [art,seconds,title,desc] of [...extra,...odd]){
   assert.ok(['beat','play','snap','dice'].includes(art))
   assert.ok([30,60,120].includes(seconds))
   assert.ok(title&&desc)
  }
  for(const pool of run('ingredients.map(pool=>pool.map(tr))')){
   assert.equal(new Set(pool).size,16)
   assert.ok(pool.every(Boolean))
  }
 }
})
test('stable card IDs point to the correct game and level',()=>{
 assert.equal(run('sections.length'),21)
 assert.equal(run('games.length'),124)
 for(let i=12;i<396;i++){
  if(i>=84&&i<96){
   assert.equal(run('allExtra()['+(i-12)+'][2]'),run('oddCards()['+(i-84)+'][2]'))
   continue
  }
  const {kind,d}=run('gameInfo('+i+')')
  if(i<84)assert.equal(12+d*24+kind,i)
  else if(i<312)assert.equal(96+d*72+kind-24,i)
  else if(i<384)assert.equal(312+d*24+kind-96,i)
  else assert.equal(384+d*4+kind-120,i)
  assert.equal(run('cardId('+kind+','+d+')'),i)
  assert.equal(run('allExtra()['+(i-12)+'][2]'),run('tr(games['+kind+'][2])'))
  assert.equal(run('allExtra()['+(i-12)+'][1]'),[30,60,120][d])
 }
})

test('moon shots and orbit brakes distinguish hits from misses at every level',()=>{
 // A fixed clock and a no-op renderer run the real physics loop without a browser.
 const play=(mode,d,hit)=>{
  const noop=()=>{}
  const renderer=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(obj,k)=>obj[k]||noop})
  const canvas={getContext:()=>renderer,getBoundingClientRect:()=>({width:420,height:320,left:0,top:0})}
  const simulate=vm.runInNewContext('('+run('physics').toString()+')',{
   performance:{now:()=>0},node:()=>canvas,range:run('range'),pick:n=>Math.floor(n/2),
   Math:Object.assign(Object.create(Math),{random:()=>.5})
  })
  let step,result
  simulate(mode,d,{},ok=>{result=ok},fn=>{step=fn})
  const speed=2+d*.6
  const start=mode===0?0:(Math.PI-speed*speed/7.4)/speed+(hit?0:.6)
  for(let t=0;t<6&&result===undefined;t+=1/120){
   if(t>=start&&canvas.onpointerdown){
    canvas.onpointerdown({clientX:hit?267:55,clientY:94})
    canvas.onpointerdown=null
   }
   step(t*1000)
  }
  return result
 }
 for(const mode of [0,1])for(const d of [0,1,2])for(const hit of [true,false]){
  assert.equal(play(mode,d,hit),hit)
 }
})
