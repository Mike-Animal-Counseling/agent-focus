const vscode = require('vscode')
const path = require('node:path')
const { execFile } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const jobs = new Map()
let api, timer
function signal(task, kind) {
  if (!task) return
  if (kind === 'start' && !jobs.has(task)) {
    const configured = vscode.workspace.getConfiguration('agentfocus').get('executable')
    const exe = configured || path.join(process.env.LOCALAPPDATA || '', 'Programs','AgentFocus','AgentFocus.exe')
    if (!path.isAbsolute(exe) || path.basename(exe).toLowerCase() !== 'agentfocus.exe') return
    jobs.set(task, {exe, id:randomUUID(), chain:Promise.resolve()})
  } else if (kind === 'start') return
  const job = jobs.get(task)
  if (!job) return
  if (kind === 'stop') jobs.delete(task)
  job.chain = job.chain.then(() => new Promise(done => {
    execFile(job.exe, ['-hook','roo',kind,job.id], {windowsHide:true,timeout:4000}, () => done())
  })).catch(()=>{})
  return job.chain
}
const start = id => { signal(id,'start') }
const stop = id => { signal(id,'stop') }
const handlers = {taskStarted:start, taskActive:start, taskUnpaused:start, taskIdle:stop,
  taskCompleted:stop, taskAborted:stop, taskInteractive:stop, taskPaused:stop}
exports.activate = context => {
  if (process.platform !== 'win32' || vscode.env.remoteName || !vscode.workspace.isTrusted) return
  // Never activate a disabled or dormant agent on behalf of the user.
  const connect = () => {
    if (api) return
    const roo = vscode.extensions.getExtension('RooVeterinaryInc.roo-cline')
    if (!roo?.isActive || typeof roo.exports?.on !== 'function') return
    api = roo.exports
    for (const [event, handler] of Object.entries(handlers)) api.on(event,handler)
    clearInterval(timer)
    timer = setInterval(()=>{ for(const key of jobs.keys()) signal(key,'heartbeat') },45000)
  }
  timer=setInterval(connect,2000)
  connect()
}
exports.deactivate = () => {
  clearInterval(timer)
  if(api) for(const [event, handler] of Object.entries(handlers)) api.off(event,handler)
  api = undefined
  return Promise.all(Array.from(jobs.keys(),key=>signal(key,'stop')))
}
