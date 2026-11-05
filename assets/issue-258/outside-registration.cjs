// Frozen HTTP/SSH boundary comparison, only in a disposable directory.
const fs=require('node:fs'),os=require('node:os'),p=require('node:path'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
(async()=>{
 const tmp=fs.mkdtempSync(p.join(os.tmpdir(),'alune-p9-files-'));process.env.ALUNE_DATA_DIR=p.join(tmp,'old');
 const frozen=p.resolve(process.argv[2]);const {startServer}=require(p.join(frozen,'apps/server/dist/bootstrap'));
 const {startSSHServer}=require(p.join(frozen,'packages/ssh-client/tests/helpers/ssh-server.cjs'));
 const ssh=await startSSHServer(),token=randomUUID();let server,host,client;
 try{
  server=await startServer({port:0,host:'127.0.0.1',token,webRoot:tmp});
  const base='http://127.0.0.1:'+server.getHttpServer().address().port+'/api';
  const req=async(route,body)=>{const r=await fetch(base+route,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});assert.ok(r.ok,route+' returned '+r.status);return r.json();};
  const {id:connectionId}=await req('/connections',{...ssh.options,name:'scoped fixture',authType:'password'});
  const folder=p.join(tmp,'outside');fs.mkdirSync(folder);const file=p.join(folder,'example');fs.writeFileSync(file,'before');
  const qs=path=>'?'+new URLSearchParams({connectionId,path});
  const listed=await req('/files/list'+qs(folder));assert.ok(listed.some(f=>f.name==='example'||f.longname==='example'));
  assert.equal((await req('/files/read'+qs(file))).content,'before');
  await req('/files/write',{connectionId,path:file,content:'after'});assert.equal(fs.readFileSync(file,'utf8'),'after');
  const {superviseUiAgent,frameTransport,AgentClient}=require(process.cwd()+'/packages/agent-client/dist/node');
  host=await superviseUiAgent(process.execPath,p.resolve('packages/agent/bin/alune-agent.cjs'),p.join(tmp,'candidate'),require(process.cwd()+'/package.json').version);
  client=new AgentClient(frameTransport(await host.open('workspace')));await client.initialize();
  const {installWorkspaceAgent}=await import('file://'+p.resolve('apps/web/src/api/agent-workspace.ts'));
  const {fileApi}=await import('file://'+p.resolve('apps/web/src/api/index.ts'));
  await installWorkspaceAgent(client);
  for(const [name,args] of [['list',[folder]],['read',[file]],['write',[file,'must not write']]])await assert.rejects(fileApi[name](connectionId,...args),/已登记仓库/);
  assert.equal(fs.readFileSync(file,'utf8'),'after');
  console.log('VERIFIED: all three frozen SSH file routes accessed an unregistered directory; candidate denied all three and retained file bytes.');
 }finally{client?.close();await host?.close();await server?.close();await ssh.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
