// Exercise the actual Node adapters with a synthetic web host and isolated tray.
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { createAgentFocus } = require('../integrations/agentfocus.cjs')

async function test(exe, agent) {
  if (agent === 'generic') {
    return createAgentFocus({executable: exe}).review({tool:'preview', detail:'example.txt'})
  }
  const raw = readFileSync(join(__dirname, '../internal/desktop/adapter.mjs'), 'utf8').replaceAll('\r\n','\n')
  const source = (raw.split('// @')[0]+raw.split('// @deepseek\n')[1].split('// @')[0])
    .replace('__AGENT__','deepseek').replace('__EXE__',JSON.stringify(exe))
  const plugin = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  const events = {}
  plugin.apply({on:(k,f)=>events[k]=f,effect:f=>{events.close=f()}})
  const session = {id:'demo'}
  try {
    events['session/event'](session,{type:'turn/start'})
    events['session/event'](session,{type:'tool/call',data:{name:'write',callId:'one',arguments:'{"file":"example.txt"}'}})
    const outcome=await events['approval/request']({agent:{session},toolName:'write',callId:'one'},async()=>'native')
    return {'allowed-once':'allow',rejected:'deny',native:'skip'}[outcome]
  } finally { await events.close() }
}
test(...process.argv.slice(2)).then(decision=>console.log(JSON.stringify({decision})))
