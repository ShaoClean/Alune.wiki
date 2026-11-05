const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
test('dumb Git HTTP, proxy authentication probes, remote directory discovery and registered file writes',async()=>{
 const root=process.cwd(),bundle=process.env.ALUNE_VERIFIED_BUNDLE,tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'alune-p9-proxy-files-')));
 const {superviseUiAgent,frameTransport,AgentClient,openRemoteAgent}=require(root+'/packages/agent-client/dist/node');
 const {forwardingSSH,httpProxy}=require(root+'/packages/ssh-client/tests/helpers/proxy-fixture.cjs');
 const {installWorkspaceAgent}=await import(pathToFileURL(root+'/apps/web/src/api/agent-workspace.ts'));
 const {fileApi,repositoryApi:r}=await import(pathToFileURL(root+'/apps/web/src/api/index.ts'));
 const {proxyApi}=await import(pathToFileURL(root+'/apps/web/src/api/proxy.ts'));
 const data=path.join(tmp,'local'),home=path.join(tmp,'login'),repo=path.join(tmp,'repo'),child=path.join(tmp,'sub-source'),bare=path.join(tmp,'bare.git');
 const env={...process.env,GIT_CONFIG_GLOBAL:path.join(tmp,'empty'),GIT_CONFIG_NOSYSTEM:'1',SSH_AUTH_SOCK:''};for(const k of ['GIT_CONFIG_GLOBAL','GIT_CONFIG_NOSYSTEM','SSH_AUTH_SOCK'])process.env[k]=env[k];
 const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{env,encoding:'utf8',stdio:'pipe'}).trim();
 for(const folder of [home,repo,child])fs.mkdirSync(folder);for(const folder of [repo,child]){
  git(folder,'init','-qb','main');git(folder,'config','user.name','Fixture');git(folder,'config','user.email','f@example.invalid');
  fs.writeFileSync(path.join(folder,'example'),'fixture\n');git(folder,'add','.');git(folder,'-c','commit.gpgSign=false','commit','-qm','base');
 }
 git(repo,'-c','protocol.file.allow=always','submodule','add','-q',child,'module');git(repo,'-c','commit.gpgSign=false','commit','-qm','module');
 git(tmp,'clone','-q','--bare',repo,bare);git(bare,'update-server-info');
 let health=0,refs=0,host,local,remote,proxy,ssh;
 const endpoint=http.createServer((req,res)=>{
  assert.equal(req.headers['proxy-authorization'],undefined);
  const route=new URL(req.url,'http://localhost').pathname;
  if(route==='/health'&&req.method==='HEAD'){health++;return res.writeHead(200).end();}
  if(route==='/repo.git/info/refs'||route==='/repo.git/HEAD'){refs++;return res.writeHead(200,{'content-type':'text/plain'}).end(fs.readFileSync(path.join(bare,route.slice('/repo.git/'.length))));}
  res.writeHead(404).end();
 });
 try{
  await new Promise(resolve=>endpoint.listen(0,'127.0.0.1',resolve));
  proxy=await httpProxy({map:(name,port)=>({host:'127.0.0.1',port:name==='p9-fixture.invalid'?endpoint.address().port:port})});
  git(repo,'remote','add','origin','http://p9-fixture.invalid/repo.git');
  ssh=await forwardingSSH({cwd:home,environment:{...env,ALUNE_AGENT_DATA_DIR:path.join(tmp,'remote')}});
  execFileSync(process.execPath,[path.join(root,'scripts/agent/ssh-bundle.mjs'),bundle,data]);
  host=await superviseUiAgent(process.execPath,path.join(root,'packages/agent/bin/alune-agent.cjs'),data,require(root+'/package.json').version);
  local=new AgentClient(frameTransport(await host.open('workspace')));await local.initialize();
  const profile=(await local.saveHostProfile(null,{name:'fixture',host:'127.0.0.1',port:ssh.port,username:'fixture',authType:'sshAgent',privateKeyPath:null},(await local.listHostProfiles()).revision)).hosts[0];
  const config=await local.saveProxySettings({revision:(await local.getProxySettings()).revision,enabled:true,protocol:'http',host:'127.0.0.1',port:proxy.port,authEnabled:false,credentials:{action:'clear'}});
  remote=await openRemoteAgent(local,{hostId:profile.id,hostKey:createHash('sha256').update(Buffer.from(ssh.publicKey,'base64')).digest('hex'),install:true});
  const owner=await remote.registerRepository(repo);await remote.listRepositories();const alias=await local.request('hosts.bindRepository',{resource:owner.resource});
  remote.close();
  const finish=Date.now()+20000;while(fs.readdirSync(path.join(home,'.alune-ssh')).some(x=>x.startsWith('run-'))){if(Date.now()>finish)throw Error('Route not retired');await new Promise(r=>setTimeout(r,50));}
  await installWorkspaceAgent(local);
  assert.equal((await r.inspectLocal(repo)).name,'repo');assert((await r.scan(profile.id,repo)).some(p=>p===repo));
  assert.equal((await r.context(alias.id)).source,'ssh');
  const sub=await r.openSubmodule(alias.id,'module');assert.equal(sub.connectionId,profile.id);assert.equal((await r.context(sub.id)).source,'ssh');
  assert((await fileApi.list(profile.id,repo)).some(row=>row.name==='example'&&row.isFile));
  assert.equal((await fileApi.read(profile.id,path.join(repo,'example'))).content,'fixture\n');await fileApi.write(profile.id,path.join(repo,'example'),'modified via remote grant\n');
  assert.equal(fs.readFileSync(path.join(repo,'example'),'utf8'),'modified via remote grant\n');assert.equal(git(repo,'show',':example'),'fixture');
  const common={revision:config.revision,url:'http://p9-fixture.invalid/health',connectionId:profile.id,repositoryId:alias.id};
  for(const kind of ['http','ssh','git']){
    const result=await proxyApi.test({...common,kind},AbortSignal.timeout(35000));assert.equal(result.success,true,kind+': '+result.message);
  }
  assert(health>0&&refs>0);assert(proxy.records.some(e=>e.host==='p9-fixture.invalid'));
 }finally{remote?.close();local?.close();await host?.close();ssh?.close();proxy?.close();endpoint.closeAllConnections();await new Promise(resolve=>endpoint.close(resolve));fs.rmSync(tmp,{recursive:true,force:true,maxRetries:10,retryDelay:150});}
});
