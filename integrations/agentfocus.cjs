// Dependency-free Node.js SDK. No prompts or application objects cross the bridge.
const { execFile } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const { join, isAbsolute } = require('node:path')

function createAgentFocus(options = {}) {
  const agent = options.agent || 'generic'
  const exe = options.executable || join(process.env.LOCALAPPDATA || '', 'Programs', 'AgentFocus', 'AgentFocus.exe')
  if (!isAbsolute(exe) || !/^[a-z][a-z0-9-]{0,39}$/.test(agent)) throw Error('Expected an absolute AgentFocus path and a catalog ID')
  function begin() {
    const id = randomUUID()
    let done = false
    let pending = Promise.resolve()
    function send(kind) {
      pending = pending.then(() => new Promise(resolve => {
        execFile(exe, ['-hook',agent,kind,id], {windowsHide:true,timeout:4000}, err => resolve(!err))
      })).catch(()=>false)
      return pending
    }
    send('start')
    const beat = setInterval(()=>send('heartbeat'),45000)
    beat.unref()
    return {
      heartbeat:()=>done ? pending : send('heartbeat'),
      stop() {
        if (done) return pending
        done=true
        clearInterval(beat)
        return send('stop')
      }
    }
  }
  async function track(task) {
    const job = begin()
    try { return await task() }
    finally { await job.stop() }
  }
  async function review({tool,detail,signal}={}) {
    if (agent!=='generic'||signal?.aborted||typeof tool!=='string'||typeof detail!=='string'||Buffer.byteLength(detail)>8192||Buffer.byteLength(tool)>128) return 'skip'
    return new Promise(resolve=>{
      const child=execFile(exe,['-hook',agent,'review'],{windowsHide:true,timeout:100000,maxBuffer:4096,signal},(err,out)=>{
        if(err||signal?.aborted) return resolve('skip')
        try {
          const d=JSON.parse(out).decision
          resolve(d==='allow'||d==='deny'?d:'skip')
        } catch {resolve('skip')}
      })
      child.stdin.on('error',()=>resolve('skip'))
      child.stdin.end(JSON.stringify({agent,tool,detail,mode:'decide',transport:'sdk',session_id:randomUUID(),request_id:randomUUID()}))
    }).catch(()=>'skip')
  }
  return {begin,track,review}
}
module.exports = {createAgentFocus}
