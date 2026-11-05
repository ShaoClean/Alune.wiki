// Arguments: checkout, isolated sshd fixture root, prepared standalone package.
const [checkout,fixture,bundle]=process.argv.slice(2);
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash,randomUUID}=require('node:crypto');
const {launchUiAgent,AgentClient,frameTransport,openRemoteAgent}=require(path.join(checkout,'packages/agent-client/dist/node'));
async function main(){
 const data=path.join(fixture,'local');
 execFileSync(process.execPath,[path.join(checkout,'scripts/agent/ssh-bundle.mjs'),bundle,data]);
 const pub=fs.readFileSync(path.join(fixture,'hostkey.pub'),'utf8').split(' ')[1],hostKey=createHash('sha256').update(Buffer.from(pub,'base64')).digest('hex');
 const host=await launchUiAgent(process.execPath,path.join(checkout,'packages/agent/bin/alune-agent.cjs'),data);
 const local=new AgentClient(frameTransport(await host.open('workspace'))),native=new AgentClient(frameTransport(await host.open('native')));
 try{
 await Promise.all([local.initialize(),native.initialize()]);
 const before=await local.listHostProfiles();
 const existing=before.hosts.find(h=>h.name==='OpenSSH fixture');
 const profile=existing??(await local.saveHostProfile(null,{name:'OpenSSH fixture',port:28755,host:'127.0.0.1',username:require('node:os').userInfo().username,authType:'privateKey',privateKeyPath:path.join(fixture,'client')},before.revision)).hosts[0];
 const remote=await openRemoteAgent(local,{hostId:profile.id,hostKey,install:true});
 try{
 await remote.subscribe(['terminal:state','terminal:output','terminal:removed']);
 const dir=fs.mkdtempSync(path.join(fixture,'home','git-'));execFileSync('git',['init','-q',dir]);fs.writeFileSync(path.join(dir,'actual.txt'),'over OpenSSH\n');
 const r=await remote.registerRepository(dir);await remote.listRepositories();
 const alias=await local.request('hosts.bindRepository',{resource:r.resource});assert.notEqual(r.resource.agentId,alias.resource.agentId);
 const intent={resource:r.resource,kind:'stage',args:[['actual.txt']]};const write={...intent,operationId:randomUUID(),revision:await remote.prepareRepositoryWrite(intent)};
 await remote.writeRepository(write);assert.equal(execFileSync('git',['-C',dir,'show',':actual.txt'],{encoding:'utf8'}),'over OpenSSH\n');await assert.rejects(remote.writeRepository(write),e=>e.kind==='duplicate-request');
 const session=randomUUID();let running=false;remote.onEvent(e=>{if(e.type==='terminal:state'&&e.payload.state==='running')running=true;});
 await remote.request('terminals.create',{resource:r.resource,requestId:session,cols:80,rows:24});
 const end=Date.now()+20000;while(!running){if(Date.now()>end)throw Error('PTY timeout');await new Promise(r=>setTimeout(r,50));}
 const impact=await native.request('desktop.terminals.impact',{});assert.ok(impact.find(t=>t.requestId===session&&t.source==='ssh'));
 await assert.rejects(native.request('desktop.terminals.remove',[]));
 await native.request('desktop.terminals.remove',impact.map(t=>t.id));
 console.log(JSON.stringify({transport:'system OpenSSH loopback, public-key pinned',git:'stage and deduplicate',pty:'remote session visible to native host; incomplete consent rejected; confirmed closure',platform:process.platform,arch:process.arch}));
 }finally{remote.close();}
 }finally{local.close();native.close();await host.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
