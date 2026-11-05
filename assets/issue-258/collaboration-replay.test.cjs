// Real Git and SQLite with the repository's controlled hosting/AI transports.
// All unhandled non-loopback HTTP, including writes, is rejected at the edge.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{randomUUID}=require('node:crypto'),{PassThrough}=require('node:stream'),{pathToFileURL}=require('node:url');
test('workspace frontend routes hosted reads, drafts and de-duplicated platform mutations through the Agent',async()=>{
 const root=process.cwd(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'alune-p9-collab-'));
 const nativeFetch=globalThis.fetch;
 globalThis.fetch=(u,o)=>{if(new URL(u).hostname!=='127.0.0.1')throw Error('unhandled non-loopback request refused');return nativeFetch(u,o);};
 let fixture,client,kernel,session;
 try{
  fixture=await require(root+'/apps/web/tests/pull-request-creation-fixture.cjs').startCreationFixture();
  const hosting=globalThis.fetch;globalThis.fetch=(u,o)=>{
   const parsed=new URL(u);if(parsed.hostname==='ai.fixture.invalid' && parsed.pathname.endsWith('/models'))return Promise.resolve(Response.json({data:[{id:'fixture-model'}]}));
   return hosting(u,o);
  };
  const {AgentSession}=require(root+'/packages/agent/dist');
  const {openStateKernel}=require(root+'/packages/agent/dist/bootstrap/state-kernel');
  const {AgentClient,StdioTransport}=require(root+'/packages/agent-client/dist/node');
  const owner=randomUUID();kernel=await openStateKernel(tmp,owner,undefined,{backend:'file'});
  const up=new PassThrough(),down=new PassThrough();session=new AgentSession(new StdioTransport(up,down),{agentId:owner,version:require(root+'/package.json').version,handlers:kernel.handlers,taskJournal:kernel.taskJournal,onDispose:kernel.close});
  client=new AgentClient(new StdioTransport(down,up));await client.initialize();
  const {installWorkspaceAgent}=await import(pathToFileURL(root+'/apps/web/src/api/agent-workspace.ts'));
  const {repositoryApi:r,accessTokenApi,pullRequestCenterApi:center}=await import(pathToFileURL(root+'/apps/web/src/api/index.ts'));
  const {aiApi}=await import(pathToFileURL(root+'/apps/web/src/api/ai.ts'));
  await installWorkspaceAgent(client);const {id}=await r.addLocal(fixture.fixture.repo);
  const before=fixture.fixture.git('status','--porcelain');
  const current=await aiApi.settings();const cfg=await aiApi.saveProvider(undefined,{name:'Isolated provider',protocol:'openai',baseUrl:'https://ai.fixture.invalid/v1',enabled:true,models:[{id:'fixture-model',name:'Fixture',enabled:true}],apiKey:'fixture-ai-secret'},current.revision);
  const pid=cfg.providers.at(-1).id,sig=new AbortController().signal;
  const models=await aiApi.models(pid,cfg.revision,sig);assert(models.providers.at(-1).models.some(m=>m.id==='fixture-model'));
  assert.match((await aiApi.test(pid,{revision:models.revision,modelId:'fixture-model'},sig)).message,/成功/);
  const settings=await aiApi.saveCommit({providerId:pid,modelId:'fixture-model',language:'zh-CN',format:'conventional',prompt:''},models.revision);
  const remotes=await r.pullRequestRemotes(id);assert(remotes.find(x=>x.name==='upstream'));
  const t=await accessTokenApi.list();const saved=await accessTokenApi.save(null,{revision:t.revision,name:'scope test',value:'fixture-only-token'});
  await r.applyAccessToken(id,{revision:saved.revision,remote:'origin',target:'https://github.com/fixture/alune',provider:'github',tokenId:saved.tokens[0].id});
  for(const [remote,target,provider] of [['origin','https://github.com/fixture/alune','github'],['upstream','https://gitlab.example.com/team/sub/alune','gitlab']]){
   const query={remote,target,provider,token:'fixture-only-token'}, detail={...query,number:98};
   const page=await r.pullRequests(id,{...query,state:'all',page:1});assert(page.items.some(x=>x.number===98));
   assert.equal((await r.pullRequestDetail(id,detail)).number,98);
   assert((await r.pullRequestFiles(id,{...detail,page:1})).items.length>0);
   const discussion=await r.pullRequestDiscussions(id,{...detail,page:1,kind:'comments'});assert(Array.isArray(discussion.items));
   const account=await center.context(id,{...query,state:'all',page:1});assert('account' in account);
   const action=await r.pullRequestActions(id,detail), op=randomUUID();const comment={...detail,revision:action.revision,action:'comment',body:'isolated '+provider,operationId:op};
   const first=await r.mutatePullRequest(id,comment);assert.equal(first.discussion.comments[0].body,comment.body);
   const writes=fixture.control.calls.filter(x=>x.method!=='GET').length;await assert.rejects(r.mutatePullRequest(id,comment));assert.equal(fixture.control.calls.filter(x=>x.method!=='GET').length,writes);
   const preview=await r.previewPullRequest(id,query);assert.equal(preview.sourceBranch,'feature/create-pr');assert.equal(preview.targetBranch,'main');
   const drafted=await aiApi.generatePullRequest(id,{...query,revision:preview.revision,configRevision:settings.revision},sig);assert.match(drafted.description,/验证/);
   assert.doesNotMatch(JSON.stringify(fixture.creation.ai),/UNCOMMITTED_PRIVATE_CONTENT|fixture-only-token/);
   const created=await r.createPullRequest(id,{...query,sourceBranch:preview.sourceBranch,targetBranch:preview.targetBranch,revision:preview.revision,operationId:randomUUID(),title:drafted.title,description:drafted.description,draft:true});assert.equal(created.item.draft,true);
  }
  assert.equal(fixture.creation.created.length,2);assert.equal(fixture.fixture.git('status','--porcelain'),before);
 }finally{client?.close();await session?.close();await kernel?.close();await fixture?.close();globalThis.fetch=nativeFetch;fs.rmSync(tmp,{recursive:true,force:true});}
});
