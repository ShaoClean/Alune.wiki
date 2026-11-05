// Supplement the packaged RPC/SSH suites with real Git cases at the P8 UI API.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
test('UI executor: author/signing config, history hydration, refs, stashes and managed/unmanaged conflict recovery',async()=>{
 const root=process.cwd(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'alune-extended-git-')),repo=path.join(tmp,'repo');
 const {superviseUiAgent,frameTransport,AgentClient}=require(root+'/packages/agent-client/dist/node');
 const {conflictBlocks}=require(root+'/packages/domain/dist');
 const {installWorkspaceAgent}=await import(pathToFileURL(path.join(root,'apps/web/src/api/agent-workspace.ts')));
 const {gitApi:g,repositoryApi:r}=await import(pathToFileURL(path.join(root,'apps/web/src/api/index.ts')));
 const env={...process.env,GIT_CONFIG_GLOBAL:path.join(tmp,'empty'),GIT_CONFIG_NOSYSTEM:'1'},git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{env,stdio:['ignore','pipe','pipe'],encoding:'utf8'}).trim();
 process.env.GIT_CONFIG_GLOBAL=env.GIT_CONFIG_GLOBAL;process.env.GIT_CONFIG_NOSYSTEM='1';
 const file=(name,value)=>fs.writeFileSync(path.join(repo,name),value);
 const commit=(name,value,title)=>{file(name,value);git(repo,'add','--',name);git(repo,'commit','-qm',title);return git(repo,'rev-parse','HEAD');};
 const host=await superviseUiAgent(process.execPath,path.join(root,'packages/agent/bin/alune-agent.cjs'),path.join(tmp,'state'),require(root+'/package.json').version);
 const client=new AgentClient(frameTransport(await host.open('workspace')));
 try{
  await client.initialize();await installWorkspaceAgent(client);
  fs.mkdirSync(repo);git(repo,'init','-qb','main');
  const {id}=await r.addLocal(repo);
  await g.saveAuthor(id,'Fixture','fixture@example.invalid');assert.equal(git(repo,'config','--local','user.name'),'Fixture');
  await g.saveSigningConfig(id,{enabled:false,format:'ssh',signingKey:''});
  assert.equal((await g.signingConfig(id)).format,'ssh');assert.equal(git(repo,'config','--local','commit.gpgsign'),'false');
  const base=commit('f','base\n','base');
  file('f','dirty\n');await g.checkout(id,['f']);assert.equal(fs.readFileSync(path.join(repo,'f'),'utf8'),'base\n');
  file('f','stashed\n');await g.stash(id,'edge',false);assert.match((await g.stashShow(id,0)).diff,/stashed/);await g.stashApply(id,0);assert.equal(fs.readFileSync(path.join(repo,'f'),'utf8'),'stashed\n');await g.stashDrop(id,0);assert.equal(git(repo,'stash','list'),'');await g.checkout(id,['f']);
  const nested=path.join(repo,'embedded');fs.mkdirSync(nested);git(nested,'init','-qb','main');fs.writeFileSync(path.join(nested,'sample'),'nested');git(nested,'add','.');git(nested,'-c','user.name=Fix','-c','user.email=f@invalid','-c','commit.gpgSign=false','commit','-qm','nested');
  await g.ignoreDirectory(id,'embedded/');assert.equal(git(repo,'check-ignore','embedded/sample'),'embedded/sample');
  git(repo,'checkout','-qb','side');const other=commit('side','side\n','ff merge');git(repo,'checkout','-q','main');await g.merge(id,'side');assert.equal(git(repo,'rev-parse','HEAD'),other);
  git(repo,'branch','base-side');commit('onmain','one\n','ours');git(repo,'checkout','-q','base-side');const ahead=commit('onside','two\n','theirs');git(repo,'checkout','-q','main');await g.rebase(id,'base-side');assert.equal(git(repo,'rev-parse','HEAD^'),ahead);
  git(repo,'checkout','-qb','pick-source');const pick=commit('picked','pick\n','pick me');git(repo,'checkout','-q','main');await g.cherryPick(id,[pick]);assert.equal(git(repo,'show','HEAD:picked'),'pick');
  const bare=path.join(tmp,'bare.git');git(tmp,'init','--bare','-q',bare);git(repo,'remote','add','origin',bare);git(repo,'tag','v-edge');git(repo,'push','-qu','origin','main','--tags');
  assert.equal((await g.remoteTags(id,'origin'))[0].name,'v-edge');const shallow=path.join(tmp,'shallow');git(tmp,'clone','-q','--depth','1','-b','main',pathToFileURL(bare).href,shallow);const copied=await r.addLocal(shallow);
  assert.equal(git(shallow,'rev-parse','--is-shallow-repository'),'true');await g.deepen(copied.id,'origin');assert.equal(git(shallow,'rev-parse','--is-shallow-repository'),'false');assert.equal(git(shallow,'rev-parse','HEAD'),git(repo,'rev-parse','HEAD'));
  git(repo,'checkout','-qb','incoming');commit('f','incoming\n','incoming');git(repo,'checkout','-q','main');commit('f','current\n','current');assert.throws(()=>git(repo,'merge','incoming'));
  const content=(await r.file(id,'f')).content,block=conflictBlocks(content)[0];await g.resolveConflictBlock(id,'f',block.index,'incoming',block.raw);assert.equal(fs.readFileSync(path.join(repo,'f'),'utf8'),'incoming\n');await g.stage(id,['f']);await g.continueOperation(id);assert.equal(git(repo,'show','HEAD:f'),'incoming');
  git(repo,'checkout','-qb','skip-source');commit('f','skip me\n','skip me');git(repo,'checkout','-q','main');const keep=commit('f','keep me\n','keep me');git(repo,'checkout','-q','skip-source');assert.throws(()=>git(repo,'rebase','main'));await g.skipOperation(id);assert.equal(git(repo,'rev-parse','HEAD'),keep);
  // Reordering two patches on the same line intentionally stops twice.
  const a=commit('f','one\n','one'),b=commit('f','two\n','two'),preview=await g.previewRebase(id,keep);
  const started=await g.startRebase(id,{base:keep,token:preview.token,entries:[{hash:b,action:'reword',message:'two first'},{hash:a,action:'pick'}],acknowledgePublished:false});
  assert.deepEqual(started.state.conflicts,['f']);const first=await g.rebaseConflict(id,'f');await g.resolveRebaseConflict(id,{path:'f',token:first.token,choice:'content',content:'two\n'});
  const second=await g.controlRebase(id,'continue');assert.deepEqual(second.state.conflicts,['f']);const next=await g.rebaseConflict(id,'f');await g.resolveRebaseConflict(id,{path:'f',token:next.token,choice:'theirs'});
  const done=await g.controlRebase(id,'continue');assert.equal(done.error,undefined,done.output);assert.equal(done.state.active,false);assert.equal(git(repo,'show','HEAD:f'),'one');assert.equal(git(repo,'rev-parse','main'),keep);assert.ok(base);
 }finally{client.close();await host.close();fs.rmSync(tmp,{recursive:true,force:true,maxRetries:15,retryDelay:100});}
});
