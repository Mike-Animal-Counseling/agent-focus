// Only game controls are recorded. No typed text, global keys or document selectors.
const journal=(()=>{
 let seed,state,base,events,playing=false,initial=0
 const buttons=()=>Array.from(document.querySelectorAll('#game button,#grid button,#controls button,#board button'))
 const canvas=()=>document.querySelector('#board canvas,#arena canvas')
 function record(type,...args){
  if(!events||playing||timekeeper.paused())return
  if(events.length>=18000){events=null;return}
  events.push([Math.round((timekeeper.now()-base)*10),type,...args])
 }
 function start(cp){
  const saved=cp?.version===2?cp.log:null
  playing=!!saved&&Array.isArray(saved.events)&&saved.events.length<=18000&&Number.isInteger(saved.seed)
  seed=state=playing?saved.seed:Math.floor(Math.random()*4294967296)
  initial=(playing?saved.initial:cp?.score)||0
  events=current>=cosmosStart||lastEvent==='secret'?null:playing?saved.events:[]
  base=timekeeper.now()
  if(playing)timekeeper.pause()
 }
 function random(){
  if(!events)return Math.random()
  state=(Math.imul(1664525,state)+1013904223)>>>0
  return state/4294967296
 }
 function finish(){
  if(!playing)return
  try{
   for(const row of events||[]){
    if(!Array.isArray(row))break
    const [t,type,a,b,c]=row
    if(!Number.isFinite(t)||t<0||t>3600000)break
    timekeeper.step(base+t/10,type)
    if(type==='b'&&Number.isInteger(a)&&a>=0)buttons()[a]?.click()
    const el=canvas()
    if(el&&['pointerdown','pointermove','pointerup'].includes(type)){
     const r=el.getBoundingClientRect()
     el.dispatchEvent(new PointerEvent(type,{clientX:r.left+a*r.width,clientY:r.top+b*r.height,buttons:c,bubbles:true}))
    }
    if(el&&['keydown','keyup'].includes(type)&&allowed(a))el.dispatchEvent(new KeyboardEvent(type,{key:a,bubbles:true}))
   }
  }finally{
   playing=false
   timekeeper.resume()
   end=timekeeper.now()+restore.left*1000
  }
 }
 function allowed(k){return ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(k)}
 if(typeof document!=='undefined'&&document.addEventListener){
  document.addEventListener('click',e=>{
   if(!events||playing)return
   const i=buttons().indexOf(e.target.closest('button'))
   if(i>=0)record('b',i)
  },true)
  for(const type of ['pointerdown','pointermove','pointerup'])document.addEventListener(type,e=>{
   if(!events||playing||e.target!==canvas())return
   const r=e.target.getBoundingClientRect()
   if(r.width&&r.height)record(type,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,e.buttons)
  },true)
  for(const type of ['keydown','keyup'])document.addEventListener(type,e=>{
   if(events&&!playing&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&allowed(e.key)&&canvas()&&!e.target.closest('textarea,input,select,button'))record(type,e.key)
  },true)
 }
 return {start,finish,record,random,stop(){events=null},get playing(){return playing},get initial(){return initial},save:()=>events?{seed,initial,events}:null}
})()
