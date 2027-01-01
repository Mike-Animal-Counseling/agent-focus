// Windows user-level hook registration. No dependencies beyond Node.js.
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const assert = require('node:assert/strict')
const integrations = {
  claude: ['.claude', 'UserPromptSubmit','PermissionRequest', 'Stop', 'StopFailure', 'SessionEnd'],
  gemini: ['.gemini', 'BeforeAgent','BeforeTool', 'AfterAgent', 'SessionEnd']
}

function update(settings, agent, executable, remove, veto) {
  assert(settings && typeof settings === 'object' && !Array.isArray(settings))
  const hooks = settings.hooks ??= {}
  assert(hooks && typeof hooks === 'object' && !Array.isArray(hooks))
  // Keep executable paths literal in cmd.exe and bash.
  const file = executable.replaceAll('\\','/')
  if (/["$%!`\r\n]/.test(file)) throw Error('Move AgentFocus to a path without shell substitutions')
  const command = '"'+file+'" -hook '+agent
  for (const event of integrations[agent].slice(1)) {
    const matcher = {PermissionRequest:'^(Bash|Edit|Write|MultiEdit|NotebookEdit|mcp__[A-Za-z0-9_.-]+__[A-Za-z0-9_.-]+)$',BeforeTool:'^run_shell_command$'}[event]
    const cmd = command + (matcher ? ' review' : '')
    const groups = hooks[event] ?? []
    assert(Array.isArray(groups))
    const rest = groups.filter(group => {
      const entry = group.hooks?.[0]
      return !(group.hooks?.length === 1 && entry.type === 'command' && entry.command === cmd && (group.matcher===matcher || event==='PermissionRequest' && ['^Bash$','^(Bash|Edit|Write|MultiEdit|NotebookEdit|mcp__.+__.+)$'].includes(group.matcher)))
    })
    if (!remove && (event!=='BeforeTool' || veto)) rest.push({...(matcher ? {matcher} : {}),hooks:[{type:'command',command:cmd,timeout:(agent==='gemini'?5000:5)*(matcher?24:1)}]})
    if (rest.length) hooks[event]=rest
    else delete hooks[event]
  }
  return settings
}

function install(agent, remove, home=os.homedir(), exe=path.resolve(__dirname,'../AgentFocus.exe'),veto=false) {
  if (!Object.hasOwn(integrations,agent)) throw Error('Expected claude or gemini')
  if (!remove && !fs.existsSync(exe)) throw Error('Build AgentFocus.exe at repository root first')
  const dir=path.join(home,integrations[agent][0])
  const target=path.join(dir,'settings.json')
  const exists=fs.existsSync(target)
  if (remove && !exists) return
  const original=exists ? fs.readFileSync(target,'utf8') : '{}'
  const settings=JSON.parse(original.replace(/^\uFEFF/,''))
  const before=JSON.stringify(settings)
  const result=update(settings,agent,exe,remove,veto)
  if (JSON.stringify(result)===before) return
  fs.mkdirSync(dir,{recursive:true})
  const temp=target+'.agentfocus-'+process.pid+'.tmp'
  if (exists) fs.copyFileSync(target,target+'.agentfocus-'+Date.now()+'.bak',fs.constants.COPYFILE_EXCL)
  fs.writeFileSync(temp,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600})
  try { fs.renameSync(temp,target) } finally {fs.rmSync(temp,{force:true})}
}

if (require.main===module) {
  const [agent,flag]=process.argv.slice(2)
  if (flag && flag!=='--remove') throw Error('Usage: node scripts/agents.cjs claude|gemini [--remove]')
  let veto=false
  if (agent==='gemini' && process.env.APPDATA) {
    const file=path.join(process.env.APPDATA,'AgentFocus','desktop.json')
    if(fs.existsSync(file)) veto=JSON.parse(fs.readFileSync(file,'utf8')).Rules?.gemini?.ReviewVeto===true
  }
  install(agent,flag==='--remove',undefined,undefined,veto)
  console.log('AgentFocus hooks updated for '+agent)
}
module.exports={install}
