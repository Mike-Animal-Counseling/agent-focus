const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {install}=require('./agents.cjs')

for (const [agent,event] of [['claude','Stop'],['gemini','AfterAgent']]) {
  test(agent+' preserves user settings, registers once and removes cleanly',t=>{
    const root=fs.mkdtempSync(path.join(__dirname,'test-'))
    t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
    const file=path.join(root,'.'+agent,'settings.json')
    fs.mkdirSync(path.dirname(file))
    const orig={theme:'test',hooks:{[event]:[{hooks:[{type:'command',command:'existing'}]}]}}
    fs.writeFileSync(file,JSON.stringify(orig))
    const run=remove=>install(agent,remove,root,__filename)
    run(false)
    run(false)
    assert.equal(JSON.parse(fs.readFileSync(file)).hooks[event].length,2)
    const claude=agent==='claude'
    if(!claude){
      assert.equal(JSON.parse(fs.readFileSync(file)).hooks.BeforeTool,undefined)
      install(agent,false,root,__filename,true)
    }
    const rules=JSON.parse(fs.readFileSync(file)).hooks[claude?'PermissionRequest':'BeforeTool']
    assert.equal(rules.length,1)
    assert.equal(rules[0].matcher,claude?'^(Bash|Edit|Write|MultiEdit|NotebookEdit|mcp__[A-Za-z0-9_.-]+__[A-Za-z0-9_.-]+)$':'^run_shell_command$')
    assert.equal(rules[0].hooks[0].timeout,claude?120:120000)
    assert.ok(rules[0].hooks[0].command.endsWith(' -hook '+agent+' review'))
    run(true)
    assert.deepEqual(JSON.parse(fs.readFileSync(file)),orig)
    fs.writeFileSync(file,'{invalid')
    assert.throws(()=>run(false))
    assert.equal(fs.readFileSync(file,'utf8'),'{invalid')
  })
}
