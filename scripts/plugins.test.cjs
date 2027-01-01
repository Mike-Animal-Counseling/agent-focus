const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { EventEmitter } = require('node:events')
const vm = require('node:vm')
const raw = readFileSync(path.join(__dirname,'../internal/desktop/adapter.mjs'),'utf8').replaceAll('\r\n','\n')
function fixture(agent,exec,clock=Date){
 const calls=[],listeners={}
 const source=(raw.split('// @')[0]+raw.split('// @'+agent+'\n')[1].split('// @')[0])
  .replace(/^import .*$/gm,'').replace('__EXE__','"AgentFocus.exe"').replace('__AGENT__',agent)
  .replace('export default','module.exports.default =').replace('export function apply','module.exports.apply = function apply').replaceAll('export const','const')
 const module={exports:{}}
 vm.runInNewContext(source,{Date:clock,module,Buffer,randomUUID,setInterval,clearInterval,AbortController,execFile:(exe,args,opt,cb)=>{calls.push(Array.from(args));if(args[2]==="review"&&exec)return exec(args,opt,cb);cb()}})
 return {plugin:module.exports, calls, listeners, ctx:{on:(k,f)=>listeners[k]=f,effect:f=>{listeners.close=f()}}}
}
function verify(calls,id){
 assert.deepEqual(calls.map(a=>a.slice(0,3)),[['-hook',id,'start'],['-hook',id,'stop']])
 assert.equal(calls[0][3],calls[1][3])
 assert.match(calls[0][3],/^[0-9a-f-]{36}$/)
}
const drain=()=>new Promise(resolve=>setImmediate(resolve))
test('DeepSeek Harness turn boundaries only',async()=>{
 const {ctx,plugin,calls,listeners}=fixture('deepseek')
 plugin.apply(ctx)
 for(const type of ['turn/start','step/start','step/end','turn/end'])listeners['session/event']({id:'private'},{type})
 await drain();await listeners.close()
 verify(calls,'deepseek')
})
test('Pi settles once despite retries',async()=>{
 const {ctx,plugin,calls,listeners}=fixture('pi')
 plugin.default(ctx)
 listeners.agent_start();listeners.agent_start();listeners.agent_settled()
 await drain();await listeners.session_shutdown()
 verify(calls,'pi')
})
test('OpenCode v1 and v2, abort on unload',async()=>{
 const {plugin,calls}=fixture('opencode')
 const v1=await plugin.default.server()
 for(const type of ['busy','retry','idle'])await v1.event({event:{type:'session.status',properties:{sessionID:'private',status:{type}}}})
 await v1.event({event:{type:'server.instance.disposed'}})
 await drain();verify(calls,'opencode')
 calls.length=0
 const close=plugin.default.setup({event:{async *subscribe(){
  for(const type of ['started','interrupted'])yield {type:'session.execution.'+type,durable:{aggregateID:'private'}}
 }}})
 await drain();await close()
 verify(calls,'opencode')
})
test('Roo Code extension listens locally and detaches',async()=>{
 const calls=[],api=new EventEmitter(),module={exports:{}}
 const vscode={workspace:{isTrusted:true,getConfiguration:()=>({get:()=>''})},env:{},extensions:{getExtension:()=>({isActive:true,exports:api})}}
 const modules={vscode,'node:path':path.win32,'node:crypto':{randomUUID},'node:child_process':{execFile:(exe,args,opt,cb)=>{calls.push(Array.from(args));if(args[2]==="review"&&exec)return exec(args,opt,cb);cb()}}}
 vm.runInNewContext(readFileSync(path.join(__dirname,'../integrations/roo/extension.cjs'),'utf8'),{exports:module.exports,require:k=>modules[k],process:{platform:'win32',env:{LOCALAPPDATA:'C:\\Fixture'}},setInterval,clearInterval})
 module.exports.activate({})
 api.emit('taskStarted','private');api.emit('taskActive','private');api.emit('taskAborted','private')
 await drain();await module.exports.deactivate()
 verify(calls,'roo')
 assert.equal(api.listenerCount('taskStarted'),0)
})
test('SDK preserves application results and exceptions when tray is unavailable',async()=>{
 const {createAgentFocus}=require('../integrations/agentfocus.cjs')
 const sdk=createAgentFocus({executable:path.join(__dirname,'absent-fixture.exe')})
 assert.equal(await sdk.track(async()=>42),42)
 await assert.rejects(sdk.track(()=>{throw Error('expected')}),/expected/)
 const job=sdk.begin()
 assert.equal(job.stop(),job.stop())
 await job.stop()
})

test('DeepSeek Web correlates tool calls, delegates on skip and cancels pending work',async()=>{
 const packets=[]
 let choice='allow',fallback=0
 const {ctx,plugin,listeners}=fixture('deepseek',(args,opt,cb)=>({
   stdin:{on(){},end(s){
     packets.push(JSON.parse(s))
     if(choice==='wait') opt.signal.addEventListener('abort',()=>cb(Error('aborted')))
     else cb(null,JSON.stringify({decision:choice}))
   }}
 }))
 plugin.apply(ctx)
 const event=listeners['session/event'],ask=listeners['approval/request']
 const session={id:'private'},other={id:'other'}
 const req={agent:{session},toolName:'write',callId:'key'}
 const next=()=>{fallback++;return 'native'}
 try{
   for(const s of [session,other])event(s,{type:'turn/start'})
   event(session,{type:'tool/call',data:{callId:'key',name:'write',arguments:'{"file":"a.txt"}'}})
   assert.equal(await ask({...req,agent:{session:other}},next),'native')
   assert.equal(await ask({...req,toolName:'bash'},next),'native')
   assert.equal(packets.length,0)
   for(const [c,out] of [['allow','allowed-once'],['deny','rejected'],['skip','native']]){
     choice=c
     assert.equal(await ask(req,next),out)
   }
   assert.equal(fallback,3)
   assert.equal(packets[0].transport,'plugin')
   assert.equal(packets[0].detail,'{"file":"a.txt"}')
   assert.ok(!JSON.stringify(packets).includes('private'))
   assert.equal(await ask({...req,reason:'汉'.repeat(2730)},next),'native')
   event(other,{type:'tool/call',data:{callId:'long',name:'write',arguments:JSON.stringify({s:'文'.repeat(2731)})}})
   assert.equal(await ask({...req,agent:{session:other},callId:'long'},next),'native')
   assert.equal(packets.length,3)
   choice='wait'
   const ctrl=new AbortController()
   const pending=ask({...req,signal:ctrl.signal},next)
   ctrl.abort()
   assert.equal(await pending,'cancelled')
   event(session,{type:'tool/result',data:{callId:'key'}})
   assert.equal(await ask(req,next),'native')
 }finally{await listeners.close()}
})


test('DeepSeek releases finished calls, rejects reused IDs and ages out abandoned sessions',async()=>{
 let now=0
 const {ctx,plugin,listeners}=fixture('deepseek',(_args,_opt,cb)=>({stdin:{on(){},end(){cb(null,'{"decision":"allow"}')}}}),{now:()=>now})
 plugin.apply(ctx)
 const send=listeners['session/event'],ask=listeners['approval/request']
 try{
  for(let n=0;n<256;n++)send({id:String(n)},{type:'turn/start'})
  now=7200001
  const session={id:'fresh'}
  send(session,{type:'turn/start'})
  const start=callId=>send(session,{type:'tool/call',data:{callId,name:'run',arguments:'{}'}})
  for(let n=0;n<180;n++){start(String(n));send(session,{type:'tool/result',data:{callId:String(n)}})}
  const check=callId=>ask({agent:{session},toolName:'run',callId},()=> 'native')
  start('0');assert.equal(await check('0'),'native')
  start('fresh');assert.equal(await check('fresh'),'allowed-once')
 }finally{await listeners.close()}
})
