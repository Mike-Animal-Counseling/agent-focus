// AgentFocus managed adapter
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
const executable = __EXE__
const agent = '__AGENT__'

// Each session has its own queue. Never serialize a prompt, path or session ID.
function lifecycle() {
  const jobs = new Map()
  function send(key, kind) {
    if (!key) return
    let job = jobs.get(key)
    if (kind === 'start') {
      if (job || jobs.size >= 2048) return
      job = { id: randomUUID(), queue: Promise.resolve() }
      jobs.set(key, job)
    }
    if (!job) return
    if (kind === 'stop') jobs.delete(key)
    job.queue = job.queue.then(() => new Promise(resolve => {
      execFile(executable, ['-hook', agent, kind, job.id],
        { windowsHide: true, timeout: 4500, maxBuffer: 4096 }, () => resolve())
    })).catch(() => {})
    return job.queue
  }
  const beat = setInterval(() => { for (const key of jobs.keys()) send(key, 'heartbeat') }, 45000)
  beat.unref?.()
  return { send, close() {
    clearInterval(beat)
    return Promise.all(Array.from(jobs.keys(), key => send(key, 'stop')))
  } }
}
// @opencode
function handle(flow, event) {
  const data = event.data ?? event.properties ?? {}
  const durable = event.durable ?? {}
  const session = data.sessionID ?? data.sessionId ?? durable.sessionID ?? durable.sessionId ??
    durable.aggregateID ?? durable.aggregateId ?? event.sessionID ?? data.session?.id
  switch (event.type) {
    case 'session.status':
      if (data.status?.type === 'idle') flow.send(session, 'stop')
      else if (['busy','retry'].includes(data.status?.type)) flow.send(session,'start')
      break
    case 'session.execution.started': flow.send(session, 'start'); break
    case 'session.execution.succeeded':
    case 'session.execution.failed':
    case 'session.execution.interrupted':
    case 'session.idle':
    case 'session.error': flow.send(session, 'stop'); break
  }
}
export default {
  id: 'agentfocus',
  async server() {
    const flow = lifecycle()
    return { event: async ({event}) => {
      if (event.type === 'server.instance.disposed') await flow.close()
      else handle(flow, event)
    } }
  },
  setup(ctx) {
    const flow = lifecycle(), abort = new AbortController()
    const types = ['started','succeeded','failed','interrupted'].map(s => 'session.execution.' + s)
    void (async () => {
      try {
        for await (const event of ctx.event.subscribe({types,signal:abort.signal})) handle(flow,event)
      } finally { await flow.close() }
    })().catch(() => {})
    return () => { abort.abort(); return flow.close() }
  }
}
// @deepseek
export const name = 'agentfocus'
export const inject = ['sessions']

// The web overlay owns no credentials. Only match the exact active tool call.
function ask(packet, signal) {
  return new Promise(resolve => {
    const child = execFile(executable, ['-hook', agent, 'review'],
      { windowsHide: true, timeout: 100000, maxBuffer: 4096, signal }, (err, out) => {
        if (err) return resolve('skip')
        try { resolve(JSON.parse(out).decision) } catch { resolve('skip') }
      })
    child.stdin.on('error', () => resolve('skip'))
    child.stdin.end(JSON.stringify(packet))
  }).catch(() => 'skip')
}
export function apply(ctx) {
  const flow = lifecycle(), sessions = new Map()
  function clear(session) {
    const state = sessions.get(session)
    if (!state) return
    for (const call of state.calls.values()) call?.abort?.abort()
    sessions.delete(session)
  }
  // Retire abandoned turns without evicting an active permission dialog.
  function expire() {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000
    for (const [session, state] of sessions) {
      if (state.seen > cutoff || [...state.calls.values()].some(call => call.abort)) continue
      clear(session)
      flow.send(session.id, 'stop')
    }
  }
  const sweep = setInterval(expire, 60000)
  sweep.unref?.()
  ctx.on('session/event', (session, event) => {
    if (event.type === 'turn/start') {
      if (sessions.size >= 256) expire()
      clear(session)
      if (sessions.size >= 256) return
      flow.send(session.id, 'start')
      sessions.set(session, {id:randomUUID(), seen:Date.now(), calls:new Map(), used:new Set()})
    }
    if (event.type === 'turn/end') {
      flow.send(session.id, 'stop')
      clear(session)
    }
    const state = sessions.get(session)
    if (!state) return
    state.seen = Date.now()
    const calls = state.calls, data = event.data
    if (!calls || typeof data?.callId !== 'string' || !data.callId) return
    const key = data.callId
    if (event.type !== 'tool/result' && event.type !== 'tool/call') return
    if (event.type === 'tool/result' || state.used.has(key)) {
      calls.get(key)?.abort?.abort()
      calls.delete(key)
      return
    }
    // Keep only bounded IDs for replay detection, never completed arguments.
    if (state.used.size >= 4096 || Buffer.byteLength(key) > 512) return
    state.used.add(key)
    if (calls.size < 128 && typeof data.arguments === 'string' && Buffer.byteLength(data.arguments, "utf8") <= 8192 &&
        typeof data.name === 'string' && Buffer.byteLength(data.name) <= 128) {
      calls.set(key, {name:data.name, args:data.arguments})
    }
  })
  ctx.on('approval/request', async (req, next) => {
    const signal=req.signal
    if (signal?.aborted) return 'cancelled'
    const state=sessions.get(req.agent?.session), call=state?.calls.get(req.callId)
    if (!call || call.name!==req.toolName || call.abort) return next()
    let detail
    try {
      const args=JSON.parse(call.args)
      if (!args || Array.isArray(args) || typeof args!=='object') return next()
      // Keep exact numbers and escapes from the original request.
      detail=(req.reason ? req.reason+'\n\n' : '')+call.args
    } catch { return next() }
    if (typeof call.name!=='string' || Buffer.byteLength(call.name)>128 || Buffer.byteLength(detail)>8192) return next()
    const controller=call.abort=new AbortController()
    const cancel=()=>controller.abort()
    signal?.addEventListener('abort',cancel,{once:true})
    let decision
    try {
      decision=await ask({agent,transport:'plugin',mode:'decide',session_id:state.id,
        request_id:randomUUID(),tool:call.name,detail},controller.signal)
    } finally {
      signal?.removeEventListener('abort',cancel)
      if (call.abort===controller) delete call.abort
    }
    if (controller.signal.aborted || signal?.aborted) return 'cancelled'
    if (decision==='allow') return 'allowed-once'
    if (decision==='deny') return 'rejected'
    return next()
  }, {prepend:true})
  ctx.effect(() => () => {
    clearInterval(sweep)
    for (const session of sessions.keys()) clear(session)
    return flow.close()
  })
}// @pi
export default function agentFocus(pi) {
  const flow = lifecycle()
  pi.on('agent_start', () => { flow.send('pi', 'start') })
  pi.on('agent_settled', () => { flow.send('pi', 'stop') })
  pi.on('session_shutdown', () => flow.close())
}
