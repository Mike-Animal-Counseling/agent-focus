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
export function apply(ctx) {
  const flow = lifecycle()
  ctx.on('session/event', (session, event) => {
    if (event.type === 'turn/start') flow.send(session.id, 'start')
    if (event.type === 'turn/end') flow.send(session.id, 'stop')
  })
  ctx.effect(() => () => flow.close())
}
// @pi
export default function agentFocus(pi) {
  const flow = lifecycle()
  pi.on('agent_start', () => { flow.send('pi', 'start') })
  pi.on('agent_settled', () => { flow.send('pi', 'stop') })
  pi.on('session_shutdown', () => flow.close())
}
