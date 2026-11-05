const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),baseline=path.resolve(process.argv[3]);
const current=require(path.join(root,'packages/agent-client/dist/node'));
const old=require(path.join(baseline,'packages/agent-client/dist/node'));
(async()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'alune-p3-binary-compat-'));
 try {
  for(const [name,sdk,agent] of [['P2 SDK -> P3 Agent',old,root],['P3 SDK -> P2 Agent',current,baseline]]) {
   const child=sdk.spawnAgent(process.execPath,[path.join(agent,'packages/agent/bin/alune-agent.cjs'),'serve','--data-dir',path.join(temp,name.startsWith('P2')?'new':'old')]);
   try {
    const init=await child.client.initialize();assert.equal(init.protocol.minor,1);assert(!init.capabilities.includes('repositories.read'));
    assert.equal((await child.client.health()).status,'ok');
    const config=await child.client.getAiSettings();const saved=await child.client.saveCommitPreferences({...config.commit,prompt:'compatible fixture'},config.revision);
    assert.notEqual(saved.revision,config.revision);assert.equal((await child.client.storageStatus()).writer,true);
    await assert.rejects(child.client.request('repositories.read',{}),e=>e.kind==='unknown-method');
    console.log(name+': passed core/settings/storage and hidden 1.2 capability');
   }finally{await child.close();assert.equal((await child.exited).code,0)}
  }
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
