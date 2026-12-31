const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { EventEmitter } = require('node:events')
const vm = require('node:vm')
const raw = readFileSync(path.join(__dirname,'../internal/desktop/adapter.mjs'),'utf8').replaceAll('\r\n','\n')
function fixture(agent){
 const calls=[],listeners={}
 const source=(raw.split('// @')[0]+raw.split('// @'+agent+'\n')[1].split('// @')[0])
  .replace(/^import .*$/gm,'').replace('__EXE__','"AgentFocus.exe"').replace('__AGENT__',agent)
  .replace('export default','module.exports.default =').replace('export function apply','module.exports.apply = function apply').replaceAll('export const','const')
 const module={exports:{}}
 vm.runInNewContext(source,{module,randomUUID,setInterval,clearInterval,AbortController,execFile:(exe,args,opt,cb)=>{calls.push(Array.from(args));cb()}})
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
 const modules={vscode,'node:path':path.win32,'node:crypto':{randomUUID},'node:child_process':{execFile:(exe,args,opt,cb)=>{calls.push(Array.from(args));cb()}}}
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
